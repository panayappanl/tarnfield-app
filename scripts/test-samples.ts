// Runs all the samples and compares the results with data/expected-results.json.
// This is the only file that may read the expected results.
// Run it with: npm run test:samples

import { readFileSync } from "node:fs";
import { runAgents, type RunResult } from "../lib/agents/run";
import { getAiErrorMessage } from "../lib/ai/model";

const PAUSE_MS = 5000; // at most 12 AI calls a minute

type Expected = { first: string; afterReply?: string };

const expectedResults: Record<string, Expected> = JSON.parse(
  readFileSync("data/expected-results.json", "utf8"),
).results;

// Lists what led to the outcome, to explain a failed test.
function explain({ records }: RunResult) {
  const lines: string[] = [];
  for (const record of records) {
    if (record.agent === "checker") {
      for (const { detail, building, problem, conflictingValues } of record.output.problems) {
        const values = conflictingValues.map(({ value, file }) => `${value} in ${file}`).join(", ");
        lines.push(`${detail} ${problem} ${building ?? ""} ${values}`.trim());
      }
    }
    if (record.agent === "rules") {
      lines.push(`business matched to: ${record.output.match?.businessType ?? "not known"}`);
      for (const { title, outcome, detail } of record.output.rules) {
        if (outcome !== "pass") lines.push(`${outcome}: ${title} (${detail})`);
      }
    }
  }
  return lines;
}

async function main() {
  const tests = Object.entries(expectedResults).flatMap(([sample, { first, afterReply }]) => {
    const folder = `data/samples/${sample}`;
    const firstTest = { name: sample, folder, expected: first, brokerReply: undefined };
    if (!afterReply) return [firstTest];
    const brokerReply = readFileSync(`${folder}/broker-reply.json`, "utf8");
    return [firstTest, { name: `${sample} + reply`, folder, expected: afterReply, brokerReply }];
  });

  const table = [];
  const failures: string[] = [];

  // One at a time, to stay inside the free limit.
  for (const { name, folder, expected, brokerReply } of tests) {
    let actual = "error";
    let why: string[] = [];
    try {
      // The expected result is never passed to the agents.
      const run = await runAgents({ folder, brokerReply, pauseMs: PAUSE_MS });
      actual = run.outcome;
      why = explain(run);
      console.log(name);
      for (const { agent, startedAt, durationMs, model } of run.records) {
        console.log(`  ${agent.padEnd(8)} ${startedAt} ${String(durationMs).padStart(6)}ms  ${model ?? "no AI needed"}`);
      }
    } catch (error) {
      why = [getAiErrorMessage(error)];
    }

    const passed = actual === expected;
    table.push({ sample: name, expected, actual, result: passed ? "PASS" : "FAIL" });
    if (!passed) failures.push(`${name}:\n  - ${why.join("\n  - ")}`);
  }

  console.table(table);
  if (failures.length > 0) {
    console.log(`Why it failed:\n${failures.join("\n")}`);
    process.exitCode = 1;
  }
}

main();
