// Runs the four agents in order: reader, checker, rules, then adviser.
// It keeps a record of each one, so the full history can be saved.

import { setTimeout as wait } from "node:timers/promises";
import type { Suggestion } from "../../data/company-rules";
import { aiSettings, getAiErrorMessage } from "../ai/model";
import { getAdvice, type Advice } from "./adviser";
import { checkDetails, type BrokerEmail, type Problem } from "./checker";
import { applyCorrection, type Correction } from "./corrections";
import { readPapers, type Paper, type ReaderResult } from "./reader";
import { checkRules, type BusinessMatch, type RuleResult } from "./rules";

export type AgentRecord = {
  startedAt: string;
  durationMs: number;
  model: string | null; // null if this step did not need AI
} & (
  | { agent: "reader"; output: ReaderResult }
  // Not an agent: the reader's details after people's corrections.
  | { agent: "corrections"; output: ReaderResult }
  | { agent: "checker"; output: { problems: Problem[]; email: BrokerEmail | null } }
  | { agent: "rules"; output: { match: BusinessMatch | null; matchedByAi: boolean; rules: RuleResult[] } }
  | { agent: "adviser"; output: Advice }
);

export const agentNames = ["reader", "checker", "rules", "adviser"] as const;
export type AgentName = (typeof agentNames)[number];

export type RunResult = {
  outcome: Suggestion | "ask-broker" | "failed"; // never the final decision
  error: string | null;
  records: AgentRecord[]; // if a step fails, the steps before it are still here
};

type RunOptions = {
  papers: Paper[];
  brokerName: string;
  corrections?: Correction[];
  details?: ReaderResult; // if given, the reader is skipped and these are used
  onStart?: (agent: AgentName) => Promise<void>; // called when each agent starts
  pauseMs?: number; // how long to wait after each step that used AI
};

export async function runAllAgents(options: RunOptions): Promise<RunResult> {
  const records: AgentRecord[] = [];
  try {
    return { outcome: await runSteps(options, records), error: null, records };
  } catch (error) {
    return { outcome: "failed", error: getAiErrorMessage(error), records };
  }
}

async function runSteps(
  { papers, brokerName, corrections = [], details, onStart, pauseMs = 0 }: RunOptions,
  records: AgentRecord[],
): Promise<Suggestion | "ask-broker"> {
  // Runs one step and notes when it started and how long it took.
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

  let current = details;
  if (!current) {
    await onStart?.("reader");
    const reader = await time(() => readPapers(papers));
    await save({ agent: "reader", model, ...reader });
    current = reader.output;
  }

  if (corrections.length > 0) {
    const before = current;
    const corrected = await time(async () => corrections.reduce(applyCorrection, before));
    await save({ agent: "corrections", model: null, ...corrected });
    current = corrected.output;
  }

  const result = current;
  await onStart?.("checker");
  const checker = await time(() => checkDetails(result, brokerName));
  await save({ agent: "checker", model: checker.output.email ? model : null, ...checker });

  const { problems } = checker.output;
  await onStart?.("rules");
  const rules = await time(() => checkRules(result, problems));
  const { match, matchedByAi } = rules.output;
  await save({ agent: "rules", model: matchedByAi ? model : null, ...rules });

  if (problems.length > 0 || !match) return "ask-broker";

  await onStart?.("adviser");
  const adviser = await time(() => getAdvice(result, match, rules.output.rules));
  await save({ agent: "adviser", model, ...adviser });
  return adviser.output.suggestion;
}
