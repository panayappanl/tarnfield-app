// Runs the reader, rules and adviser agents on one sample.
// Run it with: npm run advise -- tolland-furniture

import { existsSync } from "node:fs";
import { getAdvice } from "../lib/agents/adviser";
import { findProblems } from "../lib/agents/checker";
import { readPapers } from "../lib/agents/reader";
import { checkRules } from "../lib/agents/rules";
import { getAiErrorMessage } from "../lib/ai/model";
import { loadSample } from "./load-sample";

async function main() {
  const sample = process.argv[2];
  const folder = `data/samples/${sample}`;
  if (!sample || !existsSync(folder)) {
    console.error("Give a folder name from data/samples, for example: npm run advise -- tolland-furniture");
    process.exitCode = 1;
    return;
  }

  try {
    const result = await readPapers(loadSample(folder).papers);
    const problems = findProblems(result);
    const { match, rules } = await checkRules(result, problems);
    if (problems.length > 0 || !match) {
      console.log("Some details are missing or in conflict. Ask the broker first.");
      return;
    }
    const { suggestion, summary, reasons } = await getAdvice(result, match, rules);

    console.log(`Suggestion: ${suggestion} (a human makes the final decision)\n\n${summary}\n\nReasons:`);
    for (const { text, sources } of reasons) {
      console.log(`- ${text} [${sources.join(", ")}]`);
    }
  } catch (error) {
    console.error(getAiErrorMessage(error));
    process.exitCode = 1;
  }
}

main();
