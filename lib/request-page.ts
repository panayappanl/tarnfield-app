// Reads everything the request page shows from the database.

import "server-only";
import delmarEmail from "@/data/samples/delmar-print-works/email.json";
import delmarReply from "@/data/samples/delmar-print-works/broker-reply.json";
import type { Suggestion } from "@/data/company-rules";
import type { Advice } from "./agents/adviser";
import type { BrokerEmail, Problem } from "./agents/checker";
import type { ReaderResult } from "./agents/reader";
import { agentNames, type AgentName, type AgentRecord } from "./agents/run";
import type { RuleResult } from "./agents/rules";
import { sql } from "./db/client";
import type { Role } from "./people";
import { getRunDetails } from "./requests";
import { readSpreadsheet } from "./spreadsheet";
import type { Status } from "./status";

export type Message = { id: number; subject: string; body: string; date: string };
export type PaperInfo = { id: number; file: string; rows: string[][] | null }; // rows: spreadsheets only

export type SavedDecision = {
  id: number;
  choice: Suggestion;
  aiSuggestion: Suggestion; // what the AI suggested when the person decided
  reason: string;
  name: string;
  role: Role;
  date: string;
};

export type RequestPageData = {
  id: number;
  broker: string;
  company: string | null;
  subject: string;
  status: Status;
  emails: Message[]; // from the broker: the request first, then any replies
  papers: PaperInfo[];
  runId: number | null;
  details: ReaderResult | null;
  problems: Problem[];
  draft: BrokerEmail | null;
  sentEmail: Message | null; // the email sent about the latest results
  unreadReply: Message | null; // the broker's reply, until AI has read it
  advice: Advice | null; // null until every required detail is known
  rules: RuleResult[];
  decisions: SavedDecision[]; // oldest first
  policyCopy: { name: string; date: string } | null; // set once these details were sent
  error: string | null;
  isStuck: boolean;
  isDelmar: boolean;
};

export type Progress = { status: Status; agent: AgentName | null; isStuck: boolean };

export function parseId(id: string) {
  return /^\d{1,9}$/.test(id) ? Number(id) : null;
}

// Shows which agent is working. The last history row says who started last.
export async function getProgress(id: number): Promise<Progress | null> {
  const [row] = await sql`
    SELECT status, last.actor_name, last.action, last.created_at < now() - interval '6 minutes' AS is_old
    FROM requests
    LEFT JOIN LATERAL (
      SELECT * FROM history WHERE request_id = requests.id ORDER BY id DESC LIMIT 1
    ) AS last ON true
    WHERE requests.id = ${id}`;
  if (!row) return null;
  return {
    status: row.status,
    agent: (row.action === "started" && agentNames.find((name) => name === row.actor_name)) || null,
    isStuck: row.status === "reading" && row.is_old === true,
  };
}

export async function getRequestPage(id: number): Promise<RequestPageData | null> {
  const [requests, papers, messages, runs, failures, decisions, policyCopies, progress] = await Promise.all([
    sql`SELECT id, broker, company, subject, status FROM requests WHERE id = ${id}`,
    // Only spreadsheets are shown as a table, so only their content is needed here.
    sql`SELECT id, file_name, CASE WHEN file_name LIKE '%.xlsx' THEN file_content END AS content
        FROM papers WHERE request_id = ${id} ORDER BY id`,
    sql`SELECT id, direction, subject, body, created_at FROM messages WHERE request_id = ${id} ORDER BY id`,
    sql`SELECT id, records, created_at FROM agent_runs WHERE request_id = ${id} ORDER BY id DESC LIMIT 1`,
    sql`SELECT details->>'error' AS error FROM history
        WHERE request_id = ${id} AND action = 'failed' ORDER BY id DESC LIMIT 1`,
    sql`SELECT id, human_choice, ai_suggestion, reason, person_name, person_role, created_at
        FROM decisions WHERE request_id = ${id} ORDER BY id`,
    sql`SELECT agent_run_id, sent_by, sent_at FROM policy_records WHERE request_id = ${id}`,
    getProgress(id),
  ]);
  const request = requests[0];
  if (!request) return null;

  const run = runs[0];
  const records: AgentRecord[] = run?.records ?? [];
  const hasDetails = records.some(({ agent }) => agent === "reader" || agent === "corrections");
  const checker = records.find((record) => record.agent === "checker");
  const rules = records.find((record) => record.agent === "rules");
  const adviser = records.find((record) => record.agent === "adviser");

  const toMessage = (row: Record<string, unknown>): Message => ({
    id: row.id as number,
    subject: row.subject as string,
    body: row.body as string,
    date: (row.created_at as Date).toISOString(),
  });
  const sentEmail = messages.findLast(
    ({ direction, created_at }) => direction === "to broker" && run && created_at > run.created_at,
  );

  const unreadReply = messages.findLast(
    ({ direction, created_at }) => direction === "from broker" && run && created_at > run.created_at,
  );

  const policyCopy = policyCopies.find(({ agent_run_id }) => agent_run_id === run?.id);

  return {
    id: request.id,
    broker: request.broker,
    company: request.company,
    subject: request.subject,
    status: request.status,
    emails: messages.filter(({ direction }) => direction === "from broker").map(toMessage),
    papers: await Promise.all(
      papers.map(async ({ id, file_name, content }) => ({
        id,
        file: file_name,
        rows: content ? await readSpreadsheet(content) : null,
      })),
    ),
    runId: run?.id ?? null,
    details: hasDetails ? getRunDetails(records) : null,
    problems: checker?.output.problems ?? [],
    draft: checker?.output.email ?? null,
    sentEmail: sentEmail ? toMessage(sentEmail) : null,
    unreadReply: unreadReply ? toMessage(unreadReply) : null,
    advice: adviser?.output ?? null,
    rules: rules?.output.rules ?? [],
    decisions: decisions.map((row) => ({
      id: row.id,
      choice: row.human_choice,
      aiSuggestion: row.ai_suggestion,
      reason: row.reason,
      name: row.person_name,
      role: row.person_role,
      date: row.created_at.toISOString(),
    })),
    policyCopy: policyCopy ? { name: policyCopy.sent_by, date: policyCopy.sent_at.toISOString() } : null,
    error: request.status === "failed" ? (failures[0]?.error ?? "Something went wrong.") : null,
    isStuck: progress?.isStuck ?? false,
    isDelmar: request.subject === delmarEmail.subject,
  };
}

export async function getPaperFile(requestId: number, paperId: number) {
  const [row] = await sql`
    SELECT file_name, file_type, file_content FROM papers WHERE id = ${paperId} AND request_id = ${requestId}`;
  return row as { file_name: string; file_type: string; file_content: Buffer } | undefined;
}

// The sample reply, only for the Delmar request.
export async function getDelmarReply(requestId: number) {
  const [request] = await sql`SELECT subject FROM requests WHERE id = ${requestId}`;
  if (request?.subject !== delmarEmail.subject) {
    throw new Error("The sample reply is only for the Delmar request.");
  }
  return { subject: delmarReply.subject, message: delmarReply.message };
}
