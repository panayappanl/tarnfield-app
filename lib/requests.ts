// Everything the app can do with a request. Each change also adds a history row.
// Only people call decide. The agents never import this file (ESLint checks this).

import type { Client } from "@neondatabase/serverless";
import { z } from "zod";
import {
  checkNewValue,
  getDetail,
  type BuildingField,
  type Correction,
  type RequestField,
} from "./agents/corrections";
import { isPaperFile, replyFile, type Paper, type PaperFile, type ReaderResult } from "./agents/reader";
import { runAllAgents, type AgentRecord, type RunResult } from "./agents/run";
import { aiSettings, getAiErrorMessage } from "./ai/model";
import { withTransaction } from "./db/client";
import { maxAiRunsPerHour, maxExamplesPerHour, maxNewRequestsPerHour } from "./limits";
import { toPolicyDetails } from "./policy-system";
import { addDelmar } from "./samples";
import type { Status } from "./status";

const CORRECTED = "corrected a detail";
const REPLIED = "replied";
const ADDED = "added a new request";
const LOADED = "added this example";

const emailSchema = z.object({
  subject: z.string().trim().min(1, "The email needs a subject."),
  message: z.string().trim().min(1, "The email needs a message."),
});
const nameSchema = z.string().trim().min(1, "A person's name is needed.");
const text = (label: string, max: number) =>
  z.string().trim().min(1, `${label} is needed.`).max(max, `${label} is too long.`);
const newRequestSchema = z.object({
  broker: text("The broker", 100),
  company: text("The company", 100),
  subject: text("The subject", 200),
  message: text("The message", 5000),
});
const decisionSchema = z.object({
  choice: z.enum(["quote", "decline", "refer"]),
  name: nameSchema,
  role: z.enum(["underwriter", "senior"]),
  reason: z.string().trim().min(1, "A reason is needed."),
});

export type Email = z.infer<typeof emailSchema>;
export type NewRequest = z.infer<typeof newRequestSchema>;
export type NewPaper = { name: PaperFile; type: string; content: Buffer };
export type Decision = z.infer<typeof decisionSchema>;

// Checks input and gives a clear error if it is not valid.
function check<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) throw new Error(result.error.issues[0].message);
  return result.data;
}

// ---- Small helpers for the database ----

type HistoryRow = {
  actorType: "person" | "agent";
  actorName: string;
  action: string;
  details?: object;
};

async function addHistory(client: Client, requestId: number, row: HistoryRow) {
  await client.query(
    "INSERT INTO history (request_id, actor_type, actor_name, action, details) VALUES ($1, $2, $3, $4, $5)",
    [requestId, row.actorType, row.actorName, row.action, JSON.stringify(row.details ?? {})],
  );
}

// Gets the request and locks it, so two people cannot change it at the same time.
async function lockRequest(client: Client, requestId: number, allowed: Status[]) {
  const { rows } = await client.query("SELECT * FROM requests WHERE id = $1 FOR UPDATE", [requestId]);
  if (rows.length === 0) throw new Error("This request does not exist.");
  const request: { broker: string; status: Status } = rows[0];
  if (!allowed.includes(request.status)) {
    throw new Error(`This cannot be done while the request is "${request.status}".`);
  }
  return request;
}

async function setStatus(client: Client, requestId: number, status: Status) {
  await client.query("UPDATE requests SET status = $2 WHERE id = $1", [requestId, status]);
}

async function addMessage(client: Client, requestId: number, direction: string, email: Email) {
  await client.query(
    "INSERT INTO messages (request_id, direction, subject, body) VALUES ($1, $2, $3, $4)",
    [requestId, direction, email.subject, email.message],
  );
}

async function getLatestRun(client: Client, requestId: number) {
  const { rows } = await client.query(
    "SELECT id, records FROM agent_runs WHERE request_id = $1 ORDER BY id DESC LIMIT 1",
    [requestId],
  );
  if (rows.length === 0) throw new Error("The agents have not run on this request yet.");
  return rows[0] as { id: number; records: AgentRecord[] };
}

// True if the broker replied after the last run, so AI has not read the reply yet.
async function hasUnreadReply(client: Client, requestId: number) {
  const { rows } = await client.query(
    `SELECT 1 FROM messages WHERE request_id = $1 AND direction = 'from broker'
       AND created_at > (SELECT max(created_at) FROM agent_runs WHERE request_id = $1) LIMIT 1`,
    [requestId],
  );
  return rows.length > 0;
}

// The server stops after 5 minutes. So if nothing was added for 6 minutes, the run has died.
async function isStuck(client: Client, requestId: number) {
  const { rows } = await client.query(
    "SELECT max(created_at) < now() - interval '6 minutes' AS stuck FROM history WHERE request_id = $1",
    [requestId],
  );
  return rows[0].stuck === true;
}

// Gets the details from a run, with people's corrections if there are any.
export function getRunDetails(records: AgentRecord[]): ReaderResult {
  const record = records.findLast(({ agent }) => agent === "reader" || agent === "corrections");
  if (!record || (record.agent !== "reader" && record.agent !== "corrections")) {
    throw new Error("The papers have not been read yet.");
  }
  return record.output;
}

// ---- Limits per hour, for all visitors together ----

// actions: the history rows that count. One use adds one of them.
const hourlyLimits = {
  // A correction also starts the agents.
  "AI runs": { max: maxAiRunsPerHour, actions: ["started", CORRECTED] },
  "new requests": { max: maxNewRequestsPerHour, actions: [ADDED] },
  examples: { max: maxExamplesPerHour, actions: [LOADED] },
};

// Stops if the limit for the last hour is reached. The history says what was used.
async function checkHourlyLimit(client: Client, kind: keyof typeof hourlyLimits) {
  const { max, actions } = hourlyLimits[kind];

  // One at a time, so two people cannot both take the last place.
  await client.query("SELECT pg_advisory_xact_lock(1)");
  // Each agent also has its own "started" row, so count only the row for the whole run.
  // If there is a row at the last allowed place, the limit is reached until that row is an hour old.
  const { rows } = await client.query(
    `SELECT ceil(extract(epoch FROM created_at + interval '1 hour' - now()) / 60)::int AS minutes
     FROM history
     WHERE action = ANY($1) AND (action <> 'started' OR actor_name = 'agents')
       AND created_at > now() - interval '1 hour'
     ORDER BY created_at DESC OFFSET $2 LIMIT 1`,
    [actions, max - 1],
  );
  if (rows.length > 0) {
    const minutes = Math.max(1, rows[0].minutes);
    throw new Error(
      `This demo allows ${max} ${kind} an hour, and they are used up. Try again in about ${minutes} minute${minutes === 1 ? "" : "s"}.`,
    );
  }
}

// ---- Running the agents ----

// Loads the papers, emails and earlier corrections from the database.
function loadInput(requestId: number) {
  return withTransaction(async (client) => {
    const { rows: requests } = await client.query("SELECT broker FROM requests WHERE id = $1", [requestId]);
    const { rows: files } = await client.query(
      "SELECT file_name, file_content FROM papers WHERE request_id = $1 ORDER BY id",
      [requestId],
    );
    const { rows: messages } = await client.query(
      `SELECT subject, body AS message, created_at AS date FROM messages
       WHERE request_id = $1 AND direction = 'from broker' ORDER BY id`,
      [requestId],
    );
    const { rows: corrections } = await client.query(
      `SELECT details, id < (SELECT max(id) FROM history WHERE request_id = $1 AND action = $3) AS is_before_reply
       FROM history WHERE request_id = $1 AND action = $2 ORDER BY id`,
      [requestId, CORRECTED, REPLIED],
    );

    const papers: Paper[] = files.map(({ file_name, file_content }) => {
      if (!isPaperFile(file_name)) throw new Error(`The reader does not know the paper "${file_name}".`);
      return { file: file_name, content: file_content };
    });

    // The first email is the request. Later ones are the broker's replies.
    const [email, ...replies] = messages;
    if (!email) throw new Error("This request has no email from the broker.");
    papers.unshift({ file: "email.json", content: Buffer.from(JSON.stringify(email)) });
    if (replies.length > 0) {
      papers.push({ file: replyFile, content: Buffer.from(JSON.stringify(replies)) });
    }

    return {
      papers,
      brokerName: requests[0].broker as string,
      corrections: corrections.map(
        ({ details, is_before_reply }): Correction => ({
          field: details.field,
          building: details.building,
          value: details.newValue,
          isBeforeReply: is_before_reply === true,
        }),
      ),
    };
  });
}

// Saves the output of a run, the new status and the history rows together.
function saveRun(requestId: number, { outcome, error, records }: RunResult) {
  return withTransaction(async (client) => {
    const { rows } = await client.query(
      "INSERT INTO agent_runs (request_id, records, model) VALUES ($1, $2, $3) RETURNING id",
      [requestId, JSON.stringify(records), aiSettings.model.modelId],
    );
    const agentRunId: number = rows[0].id;

    for (const { agent, model, startedAt, durationMs } of records) {
      if (agent === "corrections") continue; // the person's correction is already in the history
      await addHistory(client, requestId, {
        actorType: "agent",
        actorName: agent,
        action: "finished",
        details: { agentRunId, model, startedAt, durationMs },
      });
    }

    let status: Status;
    if (outcome === "failed") status = "failed";
    else if (outcome === "ask-broker") status = "waiting for broker";
    else {
      // Once a request has been referred, it stays with the senior.
      const { rows: referrals } = await client.query(
        "SELECT 1 FROM decisions WHERE request_id = $1 AND human_choice = 'refer' LIMIT 1",
        [requestId],
      );
      status = referrals.length > 0 ? "with senior" : "ready for decision";
    }
    await setStatus(client, requestId, status);

    // Fill in the company once it is known.
    const hasDetails = records.some(({ agent }) => agent === "reader" || agent === "corrections");
    const company = hasDetails ? getRunDetails(records).companyName : null;
    if (company && "value" in company) {
      await client.query("UPDATE requests SET company = $2 WHERE id = $1", [requestId, company.value]);
    }

    await addHistory(client, requestId, {
      actorType: "agent",
      actorName: "agents",
      action:
        outcome === "failed"
          ? "failed"
          : outcome === "ask-broker"
            ? "found details to ask the broker about"
            : `suggested ${outcome}`,
      details: { agentRunId, status, ...(error && { error }) },
    });
    return { agentRunId, status, error };
  });
}

// Runs the agents and saves the result. The status must already be "reading".
// If a correction is given, the papers are not read again.
async function runAndSave(
  requestId: number,
  { details, correction, pauseMs }: { details?: ReaderResult; correction?: Correction; pauseMs?: number } = {},
) {
  let run: RunResult;
  try {
    const input = await loadInput(requestId);
    run = await runAllAgents({
      ...input,
      ...(correction && { details, corrections: [correction] }),
      // The page reads these rows to show which agent is working.
      onStart: (agent) =>
        withTransaction((client) =>
          addHistory(client, requestId, { actorType: "agent", actorName: agent, action: "started" }),
        ),
      pauseMs,
    });
  } catch (error) {
    run = { outcome: "failed", error: getAiErrorMessage(error), records: [] };
  }
  return saveRun(requestId, run);
}

// ---- What the app can do ----

// Saves a new request with its email and papers. The agents do not start by themselves.
export async function createRequest(request: NewRequest, papers: NewPaper[], personName: string) {
  const { broker, company, subject, message } = check(newRequestSchema, request);
  const name = check(nameSchema, personName);

  return withTransaction(async (client) => {
    await checkHourlyLimit(client, "new requests");
    const { rows } = await client.query(
      "INSERT INTO requests (broker, company, subject) VALUES ($1, $2, $3) RETURNING id",
      [broker, company, subject],
    );
    const requestId: number = rows[0].id;
    await addMessage(client, requestId, "from broker", { subject, message });
    for (const paper of papers) {
      await client.query(
        "INSERT INTO papers (request_id, file_name, file_type, file_content) VALUES ($1, $2, $3, $4)",
        [requestId, paper.name, paper.type, paper.content],
      );
    }
    await addHistory(client, requestId, {
      actorType: "person",
      actorName: name,
      action: ADDED,
      details: { broker, company, subject, papers: papers.map((paper) => paper.name) },
    });
    return requestId;
  });
}

// Adds a new copy of the Delmar example, as if it had just arrived. Old requests stay as they are.
export async function addExample(personName: string) {
  const name = check(nameSchema, personName);

  return withTransaction(async (client) => {
    await checkHourlyLimit(client, "examples");
    const requestId = await addDelmar(client);
    await addHistory(client, requestId, { actorType: "person", actorName: name, action: LOADED });
    return requestId;
  });
}

// Runs the agents on a new request or a broker's reply, or tries again after a failure
// or a run that stopped halfway.
// pauseMs is the wait after each AI step, used by test scripts to stay inside the free limit.
export async function runAgents(requestId: number, pauseMs = 0) {
  await withTransaction(async (client) => {
    const { status } = await lockRequest(client, requestId, ["new", "waiting for broker", "failed", "reading"]);
    if (status === "reading" && !(await isStuck(client, requestId))) {
      throw new Error("The agents are already working on this request.");
    }
    if (status === "waiting for broker" && !(await hasUnreadReply(client, requestId))) {
      throw new Error("The broker has not replied yet, so there is nothing new to read.");
    }
    await checkHourlyLimit(client, "AI runs");
    await setStatus(client, requestId, "reading");
    await addHistory(client, requestId, { actorType: "agent", actorName: "agents", action: "started" });
  });
  return runAndSave(requestId, { pauseMs });
}

// Saves the email as sent. This is a stand-in: no real email is sent.
export async function sendBrokerEmail(requestId: number, email: Email, personName: string) {
  const checkedEmail = check(emailSchema, email);
  const name = check(nameSchema, personName);

  await withTransaction(async (client) => {
    await lockRequest(client, requestId, ["waiting for broker"]);
    await addMessage(client, requestId, "to broker", checkedEmail);
    await addHistory(client, requestId, {
      actorType: "person",
      actorName: name,
      action: "sent an email to the broker",
      details: { ...checkedEmail, note: "Stand-in inbox: no real email was sent." },
    });
  });
}

// Saves the broker's reply. The agents do not start by themselves, so a person can read it first.
export async function addBrokerReply(requestId: number, reply: Email) {
  const checkedReply = check(emailSchema, reply);

  await withTransaction(async (client) => {
    const { broker } = await lockRequest(client, requestId, ["waiting for broker"]);
    if (await hasUnreadReply(client, requestId)) throw new Error("The broker's reply is already here.");
    await addMessage(client, requestId, "from broker", checkedReply);
    await addHistory(client, requestId, {
      actorType: "person",
      actorName: broker,
      action: REPLIED,
      details: checkedReply,
    });
  });
}

export type CorrectionInput = {
  field: RequestField | BuildingField;
  buildingIndex?: number; // needed for address, value and yearBuilt
  newValue: string | number;
  name: string;
};

// Saves a person's correction, then checks the details and rules again.
export async function correctDetail(requestId: number, input: CorrectionInput) {
  const { field, buildingIndex } = input;
  const name = check(nameSchema, input.name);
  const newValue = checkNewValue(field, input.newValue);

  const { details, correction } = await withTransaction(async (client) => {
    await lockRequest(client, requestId, ["waiting for broker", "ready for decision", "with senior"]);
    // A correction does not read the papers again, so the reply would be missed.
    if (await hasUnreadReply(client, requestId)) throw new Error("Let AI read the broker's reply first.");
    await checkHourlyLimit(client, "AI runs");
    const details = getRunDetails((await getLatestRun(client, requestId)).records);

    // Remember the address, to find the same building if the papers are read again.
    const address = buildingIndex === undefined ? null : details.buildings[buildingIndex]?.address;
    const building =
      buildingIndex === undefined
        ? null
        : { index: buildingIndex, address: address && "value" in address ? address.value : null };

    const correction: Correction = { field, building, value: newValue, isBeforeReply: false };
    const old = getDetail(details, correction);
    // Usually one value. It is null if missing, or a list if the papers disagreed.
    const oldValue = old && "conflict" in old ? old.conflict.map(({ value }) => value) : (old?.value ?? null);

    await setStatus(client, requestId, "reading");
    await addHistory(client, requestId, {
      actorType: "person",
      actorName: name,
      action: CORRECTED,
      details: { field, building, oldValue, newValue },
    });
    return { details, correction };
  });
  return runAndSave(requestId, { details, correction });
}

// Saves a person's decision. agentRunId is the run the person was looking at.
export async function decide(requestId: number, agentRunId: number, decision: Decision) {
  const { choice, name, role, reason } = check(decisionSchema, decision);

  return withTransaction(async (client) => {
    const { status } = await lockRequest(client, requestId, ["ready for decision", "with senior"]);
    if (status === "with senior") {
      if (role !== "senior") throw new Error("Only a senior can decide on this request.");
      if (choice === "refer") throw new Error("This request is already with a senior. Choose quote or decline.");
    }

    const run = await getLatestRun(client, requestId);
    if (run.id !== agentRunId) throw new Error("The suggestion has changed. Please read it again first.");
    const adviser = run.records.find((record) => record.agent === "adviser");
    if (!adviser) throw new Error("There is no suggestion to decide on yet.");
    const aiSuggestion = adviser.output.suggestion;

    const { rows } = await client.query(
      `INSERT INTO decisions
         (request_id, agent_run_id, ai_suggestion, human_choice, reason, person_name, person_role)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [requestId, agentRunId, aiSuggestion, choice, reason, name, role],
    );
    const newStatus: Status = choice === "refer" ? "with senior" : "decided";
    await setStatus(client, requestId, newStatus);
    await addHistory(client, requestId, {
      actorType: "person",
      actorName: name,
      action: choice === "refer" ? "referred to a senior" : `decided to ${choice}`,
      details: { decisionId: rows[0].id, agentRunId, aiSuggestion, choice, role, reason },
    });
    return { status: newStatus };
  });
}

// Saves a copy of the checked details in the stand-in policy system.
// agentRunId is the run the person was looking at.
export async function sendToPolicySystem(requestId: number, agentRunId: number, personName: string) {
  const name = check(nameSchema, personName);

  await withTransaction(async (client) => {
    await lockRequest(client, requestId, ["ready for decision", "with senior", "decided"]);
    const run = await getLatestRun(client, requestId);
    if (run.id !== agentRunId) throw new Error("The details have changed. Please read them again first.");
    const checker = run.records.find((record) => record.agent === "checker");
    if (!checker || checker.output.problems.length > 0) {
      throw new Error("Some details are still missing or in conflict.");
    }

    const { rows } = await client.query(
      `INSERT INTO policy_records (request_id, agent_run_id, details, sent_by) VALUES ($1, $2, $3, $4)
       ON CONFLICT (agent_run_id) DO NOTHING RETURNING id`,
      [requestId, agentRunId, JSON.stringify(toPolicyDetails(getRunDetails(run.records))), name],
    );
    if (rows.length === 0) throw new Error("These details were already sent.");
    await addHistory(client, requestId, {
      actorType: "person",
      actorName: name,
      action: "sent details to the policy system",
      details: { policyRecordId: rows[0].id, agentRunId, note: "Stand-in policy system: no real system was used." },
    });
  });
}

// Returns everything about one request. Each list is oldest first.
export function getHistory(requestId: number) {
  return withTransaction(async (client) => {
    const getRows = async (query: string) => (await client.query(query, [requestId])).rows;

    const [request] = await getRows("SELECT * FROM requests WHERE id = $1");
    if (!request) throw new Error("This request does not exist.");
    return {
      request,
      // Without the file contents, which can be large.
      papers: await getRows("SELECT id, file_name, file_type FROM papers WHERE request_id = $1 ORDER BY id"),
      messages: await getRows("SELECT * FROM messages WHERE request_id = $1 ORDER BY id"),
      agentRuns: await getRows("SELECT * FROM agent_runs WHERE request_id = $1 ORDER BY id"),
      decisions: await getRows("SELECT * FROM decisions WHERE request_id = $1 ORDER BY id"),
      history: await getRows("SELECT * FROM history WHERE request_id = $1 ORDER BY id"),
    };
  });
}
