// The page for one request: the broker's papers next to the details the AI found.

import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getRequestPage, parseId } from "@/lib/request-page";
import { getCurrentPerson } from "@/lib/session";
import { RequestView } from "./request-view";

// The agents may take a while, so the server allows up to 300 seconds.
export const maxDuration = 300;

async function RequestContent({ params }: Pick<PageProps<"/requests/[id]">, "params">) {
  const id = parseId((await params).id);
  const [person, request] = await Promise.all([getCurrentPerson(), id === null ? null : getRequestPage(id)]);
  if (!request) notFound();
  return <RequestView request={request} role={person.role} />;
}

export default function RequestPage({ params }: PageProps<"/requests/[id]">) {
  return (
    <>
      <Link href="/" className="mb-4 inline-block text-teal-800 underline underline-offset-2">
        Back to inbox
      </Link>
      <Suspense fallback={<p className="text-slate-600">Loading request…</p>}>
        <RequestContent params={params} />
      </Suspense>
    </>
  );
}
