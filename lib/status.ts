// The statuses of a request, their names on the screen, and whose turn it is.

import type { Role } from "./people";

export type Status =
  | "new"
  | "reading"
  | "waiting for broker"
  | "ready for decision"
  | "with senior"
  | "decided"
  | "failed";

export const statusLabels: Record<Status, string> = {
  new: "New",
  reading: "AI is reading",
  "waiting for broker": "Details missing",
  "ready for decision": "Ready to decide",
  "with senior": "With the senior",
  decided: "Decided",
  failed: "AI stopped",
};

// The statuses where each role has something to do.
const turns: Record<Role, Status[]> = {
  assistant: ["new", "waiting for broker", "failed"],
  underwriter: ["ready for decision"],
  senior: ["ready for decision", "with senior"],
  compliance: [],
};

// The last step, saving to the policy system, is also for the assistant.
export function isYourTurn(role: Role, status: Status, isSaved: boolean) {
  return turns[role].includes(status) || (role === "assistant" && status === "decided" && !isSaved);
}
