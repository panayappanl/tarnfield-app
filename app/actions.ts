"use server";

// The actions the screen can call. Each one checks the person's role on the server
// first. The name and role come from the session, never from the screen.

import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { people, type Permission, type Person } from "@/lib/people";
import {
  addBrokerReply,
  correctDetail,
  createRequest,
  decide,
  loadSamples,
  runAgents,
  sendBrokerEmail,
  sendToPolicySystem,
  type CorrectionInput,
  type Decision,
  type Email,
} from "@/lib/requests";
import { getDelmarReply } from "@/lib/request-page";
import { PERSON_COOKIE, requirePermission } from "@/lib/session";
import { getUploadedPapers } from "@/lib/uploads";

export type ActionResult = { error: string | null };

export async function choosePersonAction(id: string) {
  if (!people.some((person) => person.id === id)) throw new Error("This person does not exist.");
  (await cookies()).set(PERSON_COOKIE, id, {
    httpOnly: true, // code in the browser cannot read or change it
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });
}

// Checks the role, does the work, then shows the latest data.
// Errors are returned, because Next.js hides the message of a thrown error.
async function runAction(
  permission: Permission,
  requestId: number,
  work: (person: Person) => Promise<unknown>,
): Promise<ActionResult> {
  try {
    const person = await requirePermission(permission);
    if (!Number.isInteger(requestId)) throw new Error("This request does not exist.");
    await work(person);
    refresh();
    return { error: null };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Something went wrong." };
  }
}

// Saves a new request with its papers, then opens it.
export async function createRequestAction(form: FormData): Promise<ActionResult> {
  let id: number;
  try {
    const { name } = await requirePermission("add request");
    const getText = (field: string) => String(form.get(field) ?? "").replaceAll("\r\n", "\n");
    const request = {
      broker: getText("broker"),
      company: getText("company"),
      subject: getText("subject"),
      message: getText("message"),
    };
    id = await createRequest(request, await getUploadedPapers(form), name);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Something went wrong." };
  }
  redirect(`/requests/${id}`); // outside "try", because Next.js redirects by throwing
}

// Adds new copies of the samples to the inbox.
export async function loadSamplesAction(): Promise<ActionResult & { delmarId: number | null }> {
  try {
    const { name } = await requirePermission("add request");
    const delmarId = await loadSamples(name);
    refresh();
    return { error: null, delmarId };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Something went wrong.", delmarId: null };
  }
}

export async function runAgentsAction(requestId: number) {
  return runAction("run agents", requestId, () => runAgents(requestId));
}

export async function sendBrokerEmailAction(requestId: number, email: Email) {
  return runAction("email broker", requestId, ({ name }) => sendBrokerEmail(requestId, email, name));
}

// Demo only: adds the sample reply, as if the broker had answered by email.
export async function addDemoReplyAction(requestId: number) {
  return runAction("add reply", requestId, async () =>
    addBrokerReply(requestId, await getDelmarReply(requestId)),
  );
}

export async function correctDetailAction(requestId: number, input: Omit<CorrectionInput, "name">) {
  return runAction("correct details", requestId, ({ name }) =>
    correctDetail(requestId, {
      field: input.field,
      buildingIndex: input.buildingIndex,
      newValue: input.newValue,
      name,
    }),
  );
}

export async function sendToPolicySystemAction(requestId: number, agentRunId: number) {
  return runAction("send to policy system", requestId, ({ name }) =>
    sendToPolicySystem(requestId, agentRunId, name),
  );
}

export async function decideAction(
  requestId: number,
  agentRunId: number,
  { choice, reason }: Pick<Decision, "choice" | "reason">,
) {
  return runAction("decide", requestId, ({ name, role }) => {
    if (role !== "underwriter" && role !== "senior") throw new Error("This role cannot decide.");
    return decide(requestId, agentRunId, { choice, reason, name, role });
  });
}
