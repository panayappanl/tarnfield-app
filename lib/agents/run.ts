// Runs the four agents in order: reader, checker, rules, then adviser.
// It keeps a record of each one, so the full history can be saved.

import { readFile } from "node:fs/promises";
import path from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import type { Suggestion } from "../../data/company-rules";
import { aiSettings } from "../ai/model";
import { getAdvice, type Advice } from "./adviser";
import { checkDetails, type BrokerEmail, type Problem } from "./checker";
import { readPapers, type ReaderResult } from "./reader";
import { checkRules, type BusinessMatch, type RuleResult } from "./rules";

export type AgentRecord = {
  startedAt: string;
  durationMs: number;
  model: string | null; // null if this agent did not need AI
} & (
  | { agent: "reader"; output: ReaderResult }
  | { agent: "checker"; output: { problems: Problem[]; email: BrokerEmail | null } }
  | { agent: "rules"; output: { match: BusinessMatch | null; rules: RuleResult[] } }
  | { agent: "adviser"; output: Advice }
);

export type RunResult = {
  outcome: Suggestion | "ask-broker"; // a suggestion, never the final decision
  records: AgentRecord[];
};

type RunOptions = {
  folder: string;
  brokerReply?: string; // the text of the broker's reply, if there is one
  pauseMs?: number; // how long to wait after each agent that used AI
};

export async function runAgents({ folder, brokerReply, pauseMs = 0 }: RunOptions): Promise<RunResult> {
  const records: AgentRecord[] = [];

  // Runs one agent and notes when it started and how long it took.
  async function time<T>(run: () => Promise<T>) {
    const start = Date.now();
    const output = await run();
    return { output, startedAt: new Date(start).toISOString(), durationMs: Date.now() - start };
  }

  async function save(record: AgentRecord) {
    records.push(record);
    if (record.model) await wait(pauseMs);
  }

  const model = aiSettings.model.modelId;
  const email = JSON.parse(await readFile(path.join(folder, "email.json"), "utf8"));

  const reader = await time(() => readPapers(folder, brokerReply));
  await save({ agent: "reader", model, ...reader });

  const checker = await time(() => checkDetails(reader.output, email.brokerName));
  await save({ agent: "checker", model: checker.output.email ? model : null, ...checker });

  const { problems } = checker.output;
  const rules = await time(() => checkRules(reader.output, problems));
  const { match } = rules.output;
  await save({ agent: "rules", model: match ? model : null, ...rules });

  if (problems.length > 0 || !match) return { outcome: "ask-broker", records };

  const adviser = await time(() => getAdvice(reader.output, match, rules.output.rules));
  await save({ agent: "adviser", model, ...adviser });
  return { outcome: adviser.output.suggestion, records };
}
