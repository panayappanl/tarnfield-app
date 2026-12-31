// Turns values and file names into words that people can read.

import type { Source } from "./agents/reader";

export const paperNames: Record<Source, string> = {
  "email.json": "the email",
  "application.pdf": "the application",
  "locations.xlsx": "the list of locations",
  "claims.pdf": "the claims history",
  "covering-note.pdf": "the covering note",
  "broker-reply.json": "the broker's reply",
  "person's correction": "our own correction",
};

export function formatDollars(amount: number) {
  return `$${amount.toLocaleString("en-US")}`;
}

// Turns 2027-03-01 into March 1, 2027.
export function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" });
}
