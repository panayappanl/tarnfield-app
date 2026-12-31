// Runs the reader and then the checker on one sample.
// Run it with: npm run check -- delmar-print-works

import { existsSync } from "node:fs";
import { checkDetails } from "../lib/agents/checker";
import { readPapers } from "../lib/agents/reader";
import { getAiErrorMessage } from "../lib/ai/model";
import { loadSample } from "./load-sample";

async function main() {
  const sample = process.argv[2];
  const folder = `data/samples/${sample}`;
  if (!sample || !existsSync(folder)) {
    console.error("Give a folder name from data/samples, for example: npm run check -- delmar-print-works");
    process.exitCode = 1;
    return;
  }

  try {
    const { brokerName, papers } = loadSample(folder);
    const { problems, email } = await checkDetails(await readPapers(papers), brokerName);

    if (!email) {
      console.log("All required details are there. No email needed.");
      return;
    }
    console.log("Problems found:");
    for (const { detail, building, problem } of problems) {
      console.log(`- ${detail} ${problem}${building ? `: ${building}` : ""}`);
    }
    console.log(`\nDraft email (not sent)\nTo: ${brokerName}\nSubject: ${email.subject}\n\n${email.message}`);
  } catch (error) {
    console.error(getAiErrorMessage(error));
    process.exitCode = 1;
  }
}

main();
