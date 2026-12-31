// The home page: an inbox with all requests, filtered by status.

import Link from "next/link";
import { Suspense } from "react";
import { permissions } from "@/lib/people";
import { getInbox, type InboxRequest } from "@/lib/inbox";
import { getCurrentPerson } from "@/lib/session";
import { firstFilter, isInFilter, statuses, type Filter } from "@/lib/status";
import { DemoGuide } from "./ui/demo-guide";
import { LoadSamples } from "./ui/load-samples";
import { StatusBadge } from "./ui/status-badge";

const filters: Filter[] = ["needs action", "all", ...statuses];

function formatWaiting(minutes: number) {
  const format = (count: number, unit: string) => `${count} ${unit}${count === 1 ? "" : "s"}`;
  if (minutes < 60) return format(Math.max(minutes, 0), "minute");
  if (minutes < 60 * 24) return format(Math.floor(minutes / 60), "hour");
  return format(Math.floor(minutes / 60 / 24), "day");
}

// The columns line up with the heading row on wide screens.
const columns = "md:grid md:grid-cols-[1fr_1fr_2fr_4rem_11rem_6rem] md:items-center md:gap-4";

function RequestRow({ request }: { request: InboxRequest }) {
  const { id, broker, company, subject, status, paperCount, waitingMinutes } = request;
  return (
    <Link
      href={`/requests/${id}`}
      className={`flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-teal-700 ${columns}`}
    >
      <span className="w-full min-w-0 text-slate-600 md:w-auto">{broker}</span>
      <span className={`w-full min-w-0 md:w-auto ${company ? "font-medium" : "text-slate-500"}`}>
        {company ?? "Company not read yet"}
      </span>
      <span className="w-full min-w-0 md:w-auto">{subject}</span>
      <span className="text-slate-600">
        {paperCount}
        <span className="md:sr-only"> {paperCount === 1 ? "paper" : "papers"}</span>
      </span>
      <span>
        <StatusBadge status={status} />
      </span>
      <span className="text-slate-600">{status === "decided" ? "Done" : formatWaiting(waitingMinutes)}</span>
    </Link>
  );
}

async function Inbox({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const [{ role }, { status }, requests] = await Promise.all([
    getCurrentPerson(),
    searchParams,
    getInbox(),
  ]);

  // Without a filter in the address, each role starts with its own work.
  const current = filters.find((filter) => filter === status) ?? firstFilter[role];
  const shown = requests.filter((request) => isInFilter(request.status, current));

  return (
    <>
      {permissions[role].includes("add request") && <LoadSamples />}
      <nav aria-label="Filter by status" className="mt-6 flex flex-wrap gap-2">
        {filters.map((filter) => (
          <Link
            key={filter}
            href={{ pathname: "/", query: { status: filter } }}
            aria-current={filter === current ? "page" : undefined}
            className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
              filter === current
                ? "border-teal-800 bg-teal-800 text-white"
                : "border-slate-300 bg-white text-slate-700 hover:border-slate-400"
            }`}
          >
            <span className="first-letter:uppercase">{filter}</span>
            <span>{requests.filter((request) => isInFilter(request.status, filter)).length}</span>
          </Link>
        ))}
      </nav>

      <div className="mt-4 rounded-lg border border-slate-200 bg-white">
        {shown.length === 0 ? (
          <p className="px-4 py-10 text-center text-slate-600">
            No requests here right now.{" "}
            {current !== "all" && (
              <Link href="/?status=all" className="text-teal-800 underline underline-offset-2">
                See all requests
              </Link>
            )}
          </p>
        ) : (
          <>
            <div aria-hidden className={`hidden border-b border-slate-200 px-4 py-2 text-sm text-slate-600 ${columns}`}>
              <span>Broker</span>
              <span>Company</span>
              <span>Subject</span>
              <span>Papers</span>
              <span>Status</span>
              <span>Waiting</span>
            </div>
            <ul className="divide-y divide-slate-200">
              {shown.map((request) => (
                <li key={request.id}>
                  <RequestRow request={request} />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </>
  );
}

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Stand-in inbox</h1>
      <p className="mt-1 text-slate-600">Sample requests from brokers. This is not a real mailbox.</p>
      <DemoGuide />
      <Suspense fallback={<p className="mt-6 text-slate-600">Loading requests…</p>}>
        <Inbox searchParams={searchParams} />
      </Suspense>
    </>
  );
}
