// Takes Delmar through the whole process in the real database, then prints its history.
// Each run adds a new Delmar request, because history can never be deleted.
// Run it with: npm run test:delmar

import { readFileSync } from "node:fs";

const PAUSE_MS = 5000; // at most 12 AI calls a minute

let failed = false;

function report(name: string, passed: boolean, note = "") {
  console.log(`${passed ? "PASS" : "FAIL"}  ${name}${note && ` (${note})`}`);
  if (!passed) failed = true;
}

// Checks that something is refused, and for the right reason.
async function reportRefused(name: string, run: () => Promise<unknown>, expectedMessage: string) {
  try {
    await run();
    report(name, false, "it was allowed");
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown error";
    report(name, message.includes(expectedMessage), message);
  }
}

async function main() {
  // Imported here so a missing DATABASE_URL is caught below.
  const { withTransaction } = await import("../lib/db/client");
  const { addBrokerReply, decide, getHistory, runAgents, sendBrokerEmail } = await import("../lib/requests");
  const { addDelmar } = await import("../lib/samples");

  const id = await withTransaction(addDelmar);
  console.log(`Added Delmar as request ${id}\n`);

  // 1. The first run should find missing details and draft an email.
  const first = await runAgents(id, PAUSE_MS);
  report("agents ask the broker first", first.status === "waiting for broker", first.error ?? first.status);
  const checker = (await getHistory(id)).agentRuns.at(-1)?.records.find(
    (record: { agent: string }) => record.agent === "checker",
  );
  if (!checker?.output.email) throw new Error("There is no draft email, so the test cannot go on.");

  // 2. Send the drafted email, add the broker's reply, then let the agents read it.
  await sendBrokerEmail(id, checker.output.email, "Priya");
  const reply = JSON.parse(readFileSync("data/samples/delmar-print-works/broker-reply.json", "utf8"));
  await addBrokerReply(id, reply);
  const second = await runAgents(id, PAUSE_MS);
  report("ready for a decision after the reply", second.status === "ready for decision", second.error ?? second.status);

  // 3. A decision without a reason must be refused, then the real one is saved.
  const decision = { choice: "quote", name: "Priya", role: "underwriter" } as const;
  await reportRefused(
    "a decision without a reason is refused",
    () => decide(id, second.agentRunId, { ...decision, reason: "" }),
    "A reason is needed",
  );
  report("the refused decision was not saved", (await getHistory(id)).decisions.length === 0);

  const reason = "The broker confirmed the year built for all three buildings, and every rule passes.";
  const { status } = await decide(id, second.agentRunId, { ...decision, reason });
  report("the decision is saved", status === "decided", status);

  // 4. Try to change a history row. It sets the same value, so nothing is lost if it is not blocked.
  await reportRefused(
    "changing a history row is blocked",
    () => withTransaction((client) => client.query("UPDATE history SET action = action WHERE request_id = $1", [id])),
    "History can only be added to",
  );

  const { request, decisions, history } = await getHistory(id);
  console.log(`\nRequest ${id}: ${request.company}, ${request.broker}, status "${request.status}"`);
  for (const { ai_suggestion, human_choice, person_name, person_role } of decisions) {
    console.log(`AI suggested ${ai_suggestion}. ${person_name} (${person_role}) chose ${human_choice}.`);
  }
  console.log("\nFull history, oldest first:");
  for (const { created_at, actor_type, actor_name, action, details } of history) {
    console.log(`\n${created_at.toISOString()}  ${actor_name} (${actor_type}): ${action}`);
    for (const [name, value] of Object.entries(details)) {
      console.log(`    ${name}: ${String(value).replaceAll("\n", "\n      ")}`);
    }
  }
}

main()
  .catch((error) => {
    // Print only the message. The full error could include connection details.
    report("the test finished", false, error instanceof Error ? error.message : "unknown error");
  })
  .finally(() => {
    process.exitCode = failed ? 1 : 0;
  });
