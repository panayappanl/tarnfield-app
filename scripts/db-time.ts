// Checks that the database works by asking it for the time.
// Run it with: npm run db:time (this also loads .env.local)

async function main() {
  try {
    // Imported here so a missing DATABASE_URL is also caught below.
    const { sql } = await import("../lib/db/client");
    const [row] = await sql`SELECT now() AS time`;
    console.log(`Connected. Database time: ${row.time.toISOString()}`);
  } catch (error) {
    // Print only the message. The full error could include connection details.
    console.error(`Database check failed: ${error instanceof Error ? error.message : "unknown error"}`);
    process.exitCode = 1;
  }
}

main();
