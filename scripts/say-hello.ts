// Checks that the AI works by asking it to say hello.
// Run it with: npm run hello (this also loads .env.local)

import { generateText } from "ai";
import { aiSettings, getAiErrorMessage } from "../lib/ai/model";

async function main() {
  try {
    const { text } = await generateText({
      ...aiSettings,
      prompt: "Say hello in one short sentence.",
    });
    console.log(text);
  } catch (error) {
    console.error(getAiErrorMessage(error));
    process.exitCode = 1;
  }
}

main();
