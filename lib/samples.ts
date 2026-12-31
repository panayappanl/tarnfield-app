// Adds one sample to the database as a new request, with its email and papers.
// Used by the "Load fresh samples" button, and by db-seed.ts and test-delmar.ts.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Client } from "@neondatabase/serverless";

export const samples = ["delmar-print-works", "tolland-furniture", "orrin-cold-storage", "benning-hotels"] as const;
export type Sample = (typeof samples)[number];

// Only these files are stored, together with email.json.
const papers = [
  { name: "application.pdf", type: "application/pdf" },
  { name: "locations.xlsx", type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
  { name: "claims.pdf", type: "application/pdf" },
  { name: "covering-note.pdf", type: "application/pdf" },
];

// Without a date, the request arrives on the date in the sample email.
export async function addSample(client: Client, sample: Sample, receivedAt?: Date): Promise<number> {
  const folder = join(process.cwd(), "data", "samples", sample);
  const email = JSON.parse(readFileSync(`${folder}/email.json`, "utf8"));
  const date = receivedAt ?? email.date;

  // The company stays empty, because the reader agent has to find it.
  const { rows } = await client.query(
    "INSERT INTO requests (broker, subject, status, received_at) VALUES ($1, $2, 'new', $3) RETURNING id",
    [email.brokerName, email.subject, date],
  );
  const requestId: number = rows[0].id;

  await client.query(
    "INSERT INTO messages (request_id, direction, subject, body, created_at) VALUES ($1, 'from broker', $2, $3, $4)",
    [requestId, email.subject, email.message, date],
  );

  for (const { name, type } of papers) {
    await client.query(
      "INSERT INTO papers (request_id, file_name, file_type, file_content) VALUES ($1, $2, $3, $4)",
      [requestId, name, type, readFileSync(`${folder}/${name}`)],
    );
  }
  return requestId;
}
