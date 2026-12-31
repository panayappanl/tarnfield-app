// Turns the saved history into steps the history pages can show.
// Nothing is changed here. Steps are in the order they were saved.

import "server-only";
import type { Suggestion } from "@/data/company-rules";
import type { Advice } from "./agents/adviser";
import type { BrokerEmail, Problem } from "./agents/checker";
import type { Detail, ReaderResult, Source } from "./agents/reader";
import type { AgentRecord } from "./agents/run";
import type { BusinessMatch, RuleResult } from "./agents/rules";
import { sql } from "./db/client";
import { formatDate, formatDollars, paperLabels } from "./format";
import { people, type Role } from "./people";
import { getHistory } from "./requests";
import type { Status } from "./status";

// "app" means normal code did the step, without AI.
export type DoneBy = "ai" | "person" | "app";

export type DetailLine = { label: string; found: { value: string; source: string; quote: string | null }[] };

export type Step = {
  id: number;
  time: string;
  doneBy: DoneBy;
  name: string;
  model: string | null; // only for AI steps
  title: string;
} & (
  | { kind: "received"; email: BrokerEmail | null; papers: { id: number; label: string }[] }
  | { kind: "details"; papersRead: string[]; lines: DetailLine[]; usedCorrections: boolean }
  | { kind: "problems"; problems: Problem[]; draft: BrokerEmail | null }
  | { kind: "rules"; match: BusinessMatch | null; matchedByAi: boolean; rules: RuleResult[] }
  | { kind: "suggestion"; advice: Advice }
  | { kind: "correction"; detail: string; oldValue: string; newValue: string }
  | { kind: "email"; email: BrokerEmail; note: string | null }
  | { kind: "decision"; choice: Suggestion; aiSuggestion: Suggestion; reason: string }
  | { kind: "note"; text: string | null }
);

export type RequestHistory = {
  id: number;
  broker: string;
  company: string | null;
  subject: string;
  status: Status;
  steps: Step[];
};

type Kind = "text" | "money" | "date";

function formatValue(value: string | number, kind: Kind) {
  if (kind === "money") return formatDollars(Number(value));
  if (kind === "date") return formatDate(String(value));
  return String(value);
}

// ---- Details the reader found ----

function toLine(label: string, detail: Detail<string | number>, kind: Kind = "text"): DetailLine {
  const found = detail === null ? [] : "conflict" in detail ? detail.conflict : [detail];
  return {
    label,
    found: found.map(({ value, file, quote }) => ({
      value: formatValue(value, kind),
      source: paperLabels[file],
      quote,
    })),
  };
}

function getDetailLines(details: ReaderResult): DetailLine[] {
  const { companyName, businessType, startDate, buildings, totalValue, claimCount, claims } = details;
  const total = totalValue === null ? [] : [{ value: formatDollars(totalValue), source: "Added up by the app", quote: null }];
  return [
    toLine("Company", companyName),
    toLine("Business", businessType),
    toLine("Start date", startDate, "date"),
    ...buildings.flatMap(({ address, value, yearBuilt }, index) => [
      toLine(`Building ${index + 1} address`, address),
      toLine(`Building ${index + 1} value`, value, "money"),
      toLine(`Building ${index + 1} year built`, yearBuilt),
    ]),
    { label: "Total value", found: total },
    toLine("Number of claims", claimCount),
    ...claims.flatMap(({ date, type, amount }, index) => [
      toLine(`Claim ${index + 1} date`, date, "date"),
      toLine(`Claim ${index + 1} type`, type),
      toLine(`Claim ${index + 1} amount`, amount, "money"),
    ]),
  ];
}

// ---- A person's correction ----

const fields: Record<string, { label: string; kind: Kind }> = {
  companyName: { label: "Company", kind: "text" },
  businessType: { label: "Business", kind: "text" },
  startDate: { label: "Start date", kind: "date" },
  claimCount: { label: "Number of claims", kind: "text" },
  address: { label: "Address", kind: "text" },
  value: { label: "Value", kind: "money" },
  yearBuilt: { label: "Year built", kind: "text" },
};

type SavedCorrection = {
  field: string;
  building: { index: number; address: string | null } | null;
  oldValue: string | number | (string | number)[] | null; // a list if the papers disagreed
  newValue: string | number;
};

function describeCorrection({ field, building, oldValue, newValue }: SavedCorrection) {
  const { label, kind } = fields[field] ?? { label: field, kind: "text" };
  const place = building && ` of building ${building.index + 1}${building.address ? ` (${building.address})` : ""}`;
  const oldValues = oldValue === null ? [] : [oldValue].flat();
  return {
    detail: `${label}${place ?? ""}`,
    oldValue: oldValues.map((value) => formatValue(value, kind)).join(" or ") || "Missing",
    newValue: formatValue(newValue, kind),
  };
}

// ---- One agent's work ----

function describeAgent(record: AgentRecord, records: AgentRecord[], papersRead: string[]) {
  switch (record.agent) {
    case "reader":
      return {
        kind: "details" as const,
        title: "Read the papers and found details",
        papersRead,
        lines: getDetailLines(record.output),
        usedCorrections: records.some(({ agent }) => agent === "corrections"),
      };
    case "checker": {
      const { problems, email } = record.output;
      return {
        kind: "problems" as const,
        title: email ? "Looked for missing details and drafted an email" : "Looked for missing details",
        problems,
        draft: email,
      };
    }
    case "rules":
      return {
        kind: "rules" as const,
        title: record.output.matchedByAi
          ? "Matched the type of business, then the app checked the company rules"
          : "Checked the company rules",
        ...record.output,
      };
    case "adviser":
      return { kind: "suggestion" as const, title: "Made a suggestion", advice: record.output };
    case "corrections":
      return null; // the person's correction is already its own step
  }
}

function getPersonName(name: string, role?: Role) {
  const person = people.find((person) => (role ? person.role === role : person.name === name));
  return person ? `${name}, ${person.title}` : name;
}

const getPaperLabel = (file: string) => paperLabels[file as Source] ?? file;

// ---- The history of one request ----

export async function getRequestHistory(id: number): Promise<RequestHistory | null> {
  const [found] = await sql`SELECT id FROM requests WHERE id = ${id}`;
  if (!found) return null;
  const { request, papers, messages, agentRuns, history } = await getHistory(id);

  const broker = `${request.broker} (broker)`;
  const firstEmail = messages.find(({ direction }) => direction === "from broker");
  const steps: Step[] = [
    {
      id: 0,
      time: request.received_at.toISOString(),
      doneBy: "person",
      name: broker,
      model: null,
      title: "Emailed the request with papers",
      kind: "received",
      email: firstEmail ? { subject: firstEmail.subject, message: firstEmail.body } : null,
      papers: papers.map((paper) => ({ id: paper.id, label: getPaperLabel(paper.file_name) })),
    },
  ];

  const papersRead = ["Email", ...papers.map(({ file_name }) => getPaperLabel(file_name))];

  for (const { id: rowId, actor_type, actor_name, action, details, created_at } of history) {
    const base = { id: rowId, time: created_at.toISOString(), model: null };
    const person = { ...base, doneBy: "person" as const, name: getPersonName(actor_name) };
    const app = { ...base, doneBy: "app" as const, name: "Tarnfield app" };

    if (actor_type === "agent") {
      if (action === "finished") {
        const records: AgentRecord[] = agentRuns.find((run) => run.id === details.agentRunId)?.records ?? [];
        const record = records.find(({ agent }) => agent === actor_name);
        const work = record && describeAgent(record, records, [...papersRead]);
        if (record && work) {
          // All agents are saved together at the end, so use the time each one started.
          steps.push({
            ...base,
            ...work,
            time: record.startedAt,
            doneBy: record.model ? "ai" : "app",
            name: `${actor_name} agent`,
            model: record.model,
          });
          continue;
        }
      }
      if (action === "failed") {
        steps.push({ ...app, title: "The agents could not finish", kind: "note", text: details?.error ?? null });
        continue;
      }
      // These rows only repeat what the steps above already show.
      const isRepeat =
        (action === "started" && actor_name !== "agents") ||
        action.startsWith("suggested ") ||
        action === "found details to ask the broker about";
      if (!isRepeat) steps.push({ ...app, title: `The agents ${action}`, kind: "note", text: null });
    } else if (action === "replied") {
      const label = paperLabels["broker-reply.json"];
      if (!papersRead.includes(label)) papersRead.push(label);
      steps.push({ ...person, name: broker, title: "Replied by email", kind: "email", email: details, note: null });
    } else if (action === "sent an email to the broker") {
      steps.push({ ...person, title: "Sent an email to the broker", kind: "email", email: details, note: details.note });
    } else if (action === "corrected a detail") {
      steps.push({ ...person, title: "Corrected a detail", kind: "correction", ...describeCorrection(details) });
    } else if (action === "sent details to the policy system") {
      steps.push({ ...person, title: "Sent the checked details to the policy system", kind: "note", text: details.note });
    } else if (details?.decisionId) {
      const { choice, aiSuggestion, reason, role } = details;
      const title = choice === "refer" ? "Referred the request to the senior" : "Made the final decision";
      steps.push({ ...person, name: getPersonName(actor_name, role), title, kind: "decision", choice, aiSuggestion, reason });
    } else {
      // Show anything unknown as it was saved, so nothing is hidden.
      steps.push({ ...person, title: action, kind: "note", text: null });
    }
  }

  return {
    id: request.id,
    broker: request.broker,
    company: request.company,
    subject: request.subject,
    status: request.status,
    steps,
  };
}

// ---- All requests, for compliance ----

export type RequestSummary = {
  id: number;
  broker: string;
  company: string | null;
  subject: string;
  status: Status;
  receivedAt: Date;
  suggestion: Suggestion | null; // from the latest run
  choice: Suggestion | null; // the latest decision
  reason: string | null;
  personName: string | null;
  personRole: Role | null;
  decidedAt: Date | null;
};

// The newest request comes first.
export async function getAllRequests() {
  const rows = await sql`
    SELECT requests.id, broker, company, subject, status, received_at AS "receivedAt",
      (SELECT record->'output'->>'suggestion'
       FROM jsonb_array_elements(run.records) AS record
       WHERE record->>'agent' = 'adviser') AS suggestion,
      decision.human_choice AS choice, decision.reason, decision.person_name AS "personName",
      decision.person_role AS "personRole", decision.created_at AS "decidedAt"
    FROM requests
    LEFT JOIN LATERAL (
      SELECT records FROM agent_runs WHERE request_id = requests.id ORDER BY id DESC LIMIT 1
    ) AS run ON true
    LEFT JOIN LATERAL (
      SELECT * FROM decisions WHERE request_id = requests.id ORDER BY id DESC LIMIT 1
    ) AS decision ON true
    ORDER BY received_at DESC, requests.id DESC`;
  return rows as RequestSummary[];
}
