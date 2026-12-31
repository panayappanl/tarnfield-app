// Finds out who is using the app, on the server.
// This is a demo without a login: anyone can choose any person.

import "server-only";
import { cookies } from "next/headers";
import { people, permissions, type Permission, type Person } from "./people";

export const PERSON_COOKIE = "person";

// The cookie only holds an id. The name and role always come from our own list.
export async function getCurrentPerson(): Promise<Person> {
  const id = (await cookies()).get(PERSON_COOKIE)?.value;
  return people.find((person) => person.id === id) ?? people[0];
}

// Every action calls this first. It stops anyone whose role is not allowed.
export async function requirePermission(permission: Permission): Promise<Person> {
  const person = await getCurrentPerson();
  if (!permissions[person.role].includes(permission)) {
    throw new Error(`${person.name} (${person.title}) is not allowed to do this.`);
  }
  return person;
}
