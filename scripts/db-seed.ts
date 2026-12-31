// Adds the Delmar example to the database, as if the broker had just emailed it.
// Each run adds a fresh copy. It never changes or deletes anything.
// Run it with: npm run db:seed (this also loads .env.local)

import { addDelmar } from "../lib/samples";

async function main() {
  try {
    // Imported here so a missing DATABASE_URL is also caught below.
    const { createClient } = await import("../lib/db/client");
    const client = createClient();
    await client.connect();
    try {
      // Everything is saved together. If one part fails, nothing is added.
      await client.query("BEGIN");
      const newId = await addDelmar(client);
      await client.query("COMMIT");

      const { rows } = await client.query(
        `SELECT id, broker, subject, status, received_at,
           (SELECT count(*)::int FROM messages WHERE request_id = requests.id) AS emails,
           (SELECT count(*)::int FROM papers WHERE request_id = requests.id) AS papers
         FROM requests WHERE id = $1`,
        [newId],
      );
      console.log("Request added:");
      console.table(rows.map((row) => ({ ...row, received_at: row.received_at.toISOString() })));
    } finally {
      // Closing the connection also cancels anything that was not committed.
      await client.end();
    }
  } catch (error) {
    // Print only the message. The full error could include connection details.
    console.error(`Seeding failed: ${error instanceof Error ? error.message : "unknown error"}`);
    process.exitCode = 1;
  }
}

main();
