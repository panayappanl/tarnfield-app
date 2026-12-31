// Runs the reader agent on one sample and prints what it found.
// Run it with: npm run read -- delmar-print-works

import { existsSync } from "node:fs";
import { readPapers } from "../lib/agents/reader";
import { getAiErrorMessage } from "../lib/ai/model";
import { loadSample } from "./load-sample";

async function main() {
  const sample = process.argv[2];
  const folder = `data/samples/${sample}`;
  if (!sample || !existsSync(folder)) {
    console.error("Give a folder name from data/samples, for example: npm run read -- delmar-print-works");
    process.exitCode = 1;
    return;
  }

  try {
    console.log(JSON.stringify(await readPapers(loadSample(folder).papers), null, 2));
  } catch (error) {
    console.error(getAiErrorMessage(error));
    process.exitCode = 1;
  }
}

main();
