// The stand-in for Tarnfield's policy system. It is only a table in our own database.
// lib/requests.ts saves the copies, because that also adds a history row.

import type { Detail, ReaderResult } from "./agents/reader";
import { sql } from "./db/client";

// Only the values. The sources stay in the request's history.
export type PolicyDetails = {
  companyName: string | null;
  businessType: string | null;
  startDate: string | null;
  buildings: { address: string | null; value: number | null; yearBuilt: number | null }[];
  totalValue: number | null;
  claimCount: number | null;
  claims: { date: string | null; type: string | null; amount: number | null }[];
};

export type PolicyRecord = {
  id: number;
  requestId: number;
  subject: string;
  details: PolicyDetails;
  sentBy: string;
  sentAt: Date;
};

function getValue<T>(detail: Detail<T>): T | null {
  return detail && "value" in detail ? detail.value : null;
}

export function toPolicyDetails(details: ReaderResult): PolicyDetails {
  return {
    companyName: getValue(details.companyName),
    businessType: getValue(details.businessType),
    startDate: getValue(details.startDate),
    buildings: details.buildings.map(({ address, value, yearBuilt }) => ({
      address: getValue(address),
      value: getValue(value),
      yearBuilt: getValue(yearBuilt),
    })),
    totalValue: details.totalValue,
    // If no paper gives a number, use the number of claims they list.
    claimCount: getValue(details.claimCount) ?? details.claims.length,
    claims: details.claims.map(({ date, type, amount }) => ({
      date: getValue(date),
      type: getValue(type),
      amount: getValue(amount),
    })),
  };
}

// The newest copy comes first.
export async function getPolicyRecords() {
  const rows = await sql`
    SELECT policy_records.id, request_id AS "requestId", subject, details, sent_by AS "sentBy", sent_at AS "sentAt"
    FROM policy_records JOIN requests ON requests.id = request_id
    ORDER BY policy_records.id DESC`;
  return rows as PolicyRecord[];
}
