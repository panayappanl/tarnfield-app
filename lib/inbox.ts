// Reads requests from the database for the inbox.

import "server-only";
import { sql } from "./db/client";
import type { Status } from "./status";

export type InboxRequest = {
  id: number;
  broker: string;
  company: string | null; // null until the reader agent finds it
  subject: string;
  status: Status;
  paperCount: number;
  waitingMinutes: number; // since the request arrived
};

// The longest waiting request comes first.
export async function getInbox() {
  const rows = await sql`
    SELECT id, broker, company, subject, status,
      (SELECT count(*)::int FROM papers WHERE request_id = requests.id) AS "paperCount",
      (extract(epoch FROM now() - received_at) / 60)::int AS "waitingMinutes"
    FROM requests
    ORDER BY received_at, id`;
  return rows as InboxRequest[];
}
