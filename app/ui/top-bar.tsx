// The bar at the top of every page, with the demo note below it.

import Link from "next/link";
import { Suspense } from "react";
import { permissions } from "@/lib/people";
import { getCurrentPerson } from "@/lib/session";
import { PersonSwitch } from "./person-switch";

async function CurrentPerson() {
  const person = await getCurrentPerson();
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
      {permissions[person.role].includes("add request") && (
        <Link href="/new" className="text-sm text-teal-800 underline underline-offset-2">
          New request
        </Link>
      )}
      <Link href="/policy-system" className="text-sm text-teal-800 underline underline-offset-2">
        Stand-in policy system
      </Link>
      {permissions[person.role].includes("see all history") && (
        <Link href="/history" className="text-sm text-teal-800 underline underline-offset-2">
          All requests
        </Link>
      )}
      <PersonSwitch currentId={person.id} />
    </div>
  );
}

export function TopBar() {
  return (
    <header>
      <div className="border-b border-slate-200 bg-white print:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
          <Link href="/" className="text-lg font-semibold tracking-tight text-teal-900">
            Tarnfield Submissions
          </Link>
          {/* The person is only known per visit, so this part loads on its own. */}
          <Suspense fallback={<div className="h-11 w-64 rounded-md bg-slate-100" />}>
            <CurrentPerson />
          </Suspense>
        </div>
      </div>
      <p className="border-b border-amber-200 bg-amber-50 text-sm text-amber-900">
        <span className="mx-auto block max-w-6xl px-4 py-2 sm:px-6">
          Demo: sample data and stand-in systems. Do not upload real customer papers.
        </span>
      </p>
    </header>
  );
}
