// The database connection used by the whole app.
// The connection string is read from DATABASE_URL in .env.local.
//
// Use it with plain SQL: const rows = await sql`SELECT * FROM requests WHERE id = ${id}`;
// Values inside ${} are sent separately from the SQL, so they are safe from SQL injection.

import { Client, neon } from "@neondatabase/serverless";

// Neon's own error for a broken connection string prints the whole string,
// password included. So check the format here first and show a safe message.
function isValidUrl(url: string) {
  if (!URL.canParse(url)) return false;
  const { protocol, username, hostname, pathname } = new URL(url);
  return /^postgres(ql)?:$/.test(protocol) && username !== "" && hostname !== "" && pathname.length > 1;
}

function getUrl() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is missing. Add it to .env.local.");
  if (!isValidUrl(url)) throw new Error("DATABASE_URL is not a valid Neon connection string.");
  return url;
}

// For normal queries. Each query is sent on its own.
export const sql = neon(getUrl());

// For several queries that belong together: all are saved, or none are.
export async function withTransaction<T>(run: (client: Client) => Promise<T>): Promise<T> {
  const client = createClient();
  await client.connect();
  try {
    await client.query("BEGIN");
    const result = await run(client);
    await client.query("COMMIT");
    return result;
  } finally {
    // Closing the connection also cancels anything that was not committed.
    await client.end();
  }
}

// For running a whole SQL file at once. Call connect() before and end() after.
export function createClient() {
  return new Client(getUrl());
}
