// Creates the database tables from lib/db/schema.sql, then lists them.
// Run it with: npm run db:setup (this also loads .env.local)

import { readFileSync } from "node:fs";

async function main() {
  try {
    // Imported here so a missing DATABASE_URL is also caught below.
    const { createClient } = await import("../lib/db/client");
    const client = createClient();
    await client.connect();
    try {
      // The whole file runs together: if one part fails, nothing is changed.
      await client.query(readFileSync("lib/db/schema.sql", "utf8"));

      const { rows } = await client.query(`
        SELECT table_name, string_agg(column_name, ', ' ORDER BY ordinal_position) AS columns
        FROM information_schema.columns
        WHERE table_schema = 'public'
        GROUP BY table_name
        ORDER BY table_name
      `);
      console.log("Tables:");
      for (const { table_name, columns } of rows) console.log(`- ${table_name}: ${columns}`);
    } finally {
      await client.end();
    }
  } catch (error) {
    // Print only the message. The full error could include connection details.
    console.error(`Database setup failed: ${error instanceof Error ? error.message : "unknown error"}`);
    process.exitCode = 1;
  }
}

main();
