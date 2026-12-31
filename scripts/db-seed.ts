// Adds the 4 sample requests to the database, as if brokers had just emailed them.
// Each run adds fresh copies. It never changes or deletes anything.
// Run it with: npm run db:seed (this also loads .env.local)

import { addSample } from "./add-sample";

const samples = ["delmar-print-works", "tolland-furniture", "orrin-cold-storage", "benning-hotels"];

async function main() {
  try {
    // Imported here so a missing DATABASE_URL is also caught below.
    const { createClient } = await import("../lib/db/client");
    const client = createClient();
    await client.connect();
    try {
      // Everything is saved together. If one part fails, nothing is added.
      await client.query("BEGIN");
      const newIds: number[] = [];

      for (const sample of samples) {
        newIds.push(await addSample(client, sample));
      }
      await client.query("COMMIT");

      const { rows } = await client.query(
        `SELECT id, broker, subject, status, received_at,
           (SELECT count(*)::int FROM messages WHERE request_id = requests.id) AS emails,
           (SELECT count(*)::int FROM papers WHERE request_id = requests.id) AS papers
         FROM requests WHERE id = ANY($1) ORDER BY id`,
        [newIds],
      );
      console.log("Requests added:");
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
