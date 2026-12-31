// The people in the demo and what each role may do.
// This file has no secrets, so the screen can use it too. The real check is in lib/session.ts.

export type Role = "assistant" | "underwriter" | "senior" | "compliance";

export type Person = { id: string; name: string; role: Role; title: string };

// The first person is used until someone chooses another.
export const people: Person[] = [
  { id: "meera", name: "Meera", role: "assistant", title: "Assistant" },
  { id: "priya", name: "Priya", role: "underwriter", title: "Underwriter" },
  { id: "david", name: "David", role: "senior", title: "Senior Underwriter" },
  { id: "anita", name: "Anita", role: "compliance", title: "Compliance" },
];

export type Permission = "add request" | "run agents" | "email broker" | "add reply" | "correct details" | "send to policy system" | "decide" | "see all history";

const prepare: Permission[] = ["add request", "run agents", "email broker", "add reply", "correct details"];

export const permissions: Record<Role, Permission[]> = {
  assistant: [...prepare, "send to policy system"],
  underwriter: [...prepare, "decide"],
  senior: [...prepare, "decide"],
  compliance: ["see all history"], // can read everything, but change nothing
};
