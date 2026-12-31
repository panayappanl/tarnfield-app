// Turns values and file names into words that people can read.

import type { Suggestion } from "../data/company-rules";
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

export const paperLabels: Record<Source, string> = {
  "email.json": "Email",
  "application.pdf": "Application",
  "locations.xlsx": "List of locations",
  "claims.pdf": "Claims history",
  "covering-note.pdf": "Covering note",
  "broker-reply.json": "Broker's reply",
  "person's correction": "Corrected by a person",
};

export const choiceLabels: Record<Suggestion, string> = { quote: "Quote", decline: "Decline", refer: "Refer" };

export function formatDollars(amount: number) {
  return `$${amount.toLocaleString("en-US")}`;
}

// Turns 2027-03-01 into March 1, 2027.
export function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" });
}

// Shows the date and time in UTC, so everyone sees the same time.
export function formatDateTime(date: string | Date) {
  const text = new Date(date).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "medium", timeZone: "UTC" });
  return `${text} UTC`;
}
