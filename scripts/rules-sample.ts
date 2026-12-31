// Runs the reader and then the rules agent on one sample.
// Run it with: npm run rules -- orrin-cold-storage

import { existsSync } from "node:fs";
import { findProblems } from "../lib/agents/checker";
import { readPapers } from "../lib/agents/reader";
import { checkRules } from "../lib/agents/rules";
import { getAiErrorMessage } from "../lib/ai/model";
import { loadSample } from "./load-sample";

async function main() {
  const sample = process.argv[2];
  const folder = `data/samples/${sample}`;
  if (!sample || !existsSync(folder)) {
    console.error("Give a folder name from data/samples, for example: npm run rules -- orrin-cold-storage");
    process.exitCode = 1;
    return;
  }

  try {
    const result = await readPapers(loadSample(folder).papers);
    const { match, rules } = await checkRules(result, findProblems(result));
    console.log(`Business type: ${match?.businessType ?? "not known"}\nReason: ${match?.reason ?? "-"}\n`);
    for (const { title, outcome, detail } of rules) {
      console.log(`${outcome.toUpperCase().padEnd(10)} ${title} (${detail})`);
    }
  } catch (error) {
    console.error(getAiErrorMessage(error));
    process.exitCode = 1;
  }
}

main();
