// The statuses of a request, and which ones each role sees first in the inbox.

import type { Role } from "./people";

export const statuses = [
  "new",
  "reading",
  "waiting for broker",
  "ready for decision",
  "with senior",
  "decided",
  "failed",
] as const;

export type Status = (typeof statuses)[number];

// The statuses where an assistant has something to do.
export const needsAction: Status[] = ["new", "waiting for broker", "failed"];

// "all" and "needs action" are extra filters, next to the statuses.
export type Filter = Status | "all" | "needs action";

export const firstFilter: Record<Role, Filter> = {
  assistant: "needs action",
  underwriter: "ready for decision",
  senior: "with senior",
  compliance: "all",
};

export function isInFilter(status: Status, filter: Filter) {
  if (filter === "all") return true;
  if (filter === "needs action") return needsAction.includes(status);
  return status === filter;
}
