// Adds a new request by hand, as if a broker had emailed it.

import type { Metadata } from "next";
import { Suspense } from "react";
import { permissions } from "@/lib/people";
import { getCurrentPerson } from "@/lib/session";
import { NewRequestForm } from "./new-request-form";

export const metadata: Metadata = { title: "New request - Tarnfield Submissions" };

async function NewRequest() {
  const { role } = await getCurrentPerson();
  if (!permissions[role].includes("add request")) {
    return <p className="mt-6">Your role can only read requests, not add them.</p>;
  }
  return <NewRequestForm />;
}

export default function NewRequestPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">New request</h1>
      <p className="mt-1 text-slate-600">
        This adds a request to the stand-in inbox, as if a broker had emailed it. Use made-up papers only.
      </p>
      <Suspense fallback={<p className="mt-6 text-slate-600">Loading form…</p>}>
        <NewRequest />
      </Suspense>
    </>
  );
}
