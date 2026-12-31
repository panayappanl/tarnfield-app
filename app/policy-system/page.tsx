// The stand-in policy system: every copy of checked details that was sent. Everyone can read it.

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { formatDate, formatDateTime, formatDollars } from "@/lib/format";
import { getPolicyRecords, type PolicyRecord } from "@/lib/policy-system";

export const metadata: Metadata = { title: "Stand-in policy system - Tarnfield Submissions" };

const showDate = (date: string | null) => (date ? formatDate(date) : "Not given");
const showMoney = (amount: number | null) => (amount === null ? "Not given" : formatDollars(amount));

function RecordCard({ record }: { record: PolicyRecord }) {
  const { id, requestId, subject, details, sentBy, sentAt } = record;
  const facts = [
    ["Business", details.businessType ?? "Not given"],
    ["Start date", showDate(details.startDate)],
    ["Total value", showMoney(details.totalValue)],
    ["Claims", details.claimCount ?? "Not given"],
  ];

  return (
    <li className="rounded-lg border border-slate-200 bg-white p-5">
      <h2 className="font-medium">{details.companyName}</h2>
      <p className="text-sm text-slate-600">
        Copy {id}, sent by {sentBy} on {formatDateTime(sentAt)}, from{" "}
        <Link href={`/requests/${requestId}`} className="text-teal-800 underline underline-offset-2">
          request {requestId}: {subject}
        </Link>
      </p>

      <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-slate-600">{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      <h3 className="mt-4 font-medium">Buildings</h3>
      <ul className="mt-1 list-disc pl-5">
        {details.buildings.map(({ address, value, yearBuilt }, index) => (
          <li key={index}>
            {address}: {showMoney(value)}, built in {yearBuilt}
          </li>
        ))}
      </ul>

      {details.claims.length > 0 && (
        <>
          <h3 className="mt-4 font-medium">Past claims</h3>
          <ul className="mt-1 list-disc pl-5">
            {details.claims.map(({ date, type, amount }, index) => (
              <li key={index}>
                {type ?? "Type not given"}: {showMoney(amount)}, {showDate(date)}
              </li>
            ))}
          </ul>
        </>
      )}
    </li>
  );
}

async function Records() {
  const records = await getPolicyRecords();
  if (records.length === 0) {
    return (
      <p className="mt-6 rounded-lg border border-slate-200 bg-white px-4 py-10 text-center text-slate-600">
        Nothing has been sent yet. An assistant can send details from a request once none are missing.
      </p>
    );
  }
  return (
    <ul className="mt-6 space-y-4">
      {records.map((record) => (
        <RecordCard key={record.id} record={record} />
      ))}
    </ul>
  );
}

export default function PolicySystemPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Stand-in policy system</h1>
      <p className="mt-1 text-slate-600">
        This stands in for Tarnfield&apos;s real policy system. It only shows copies saved in this demo.
      </p>
      <Suspense fallback={<p className="mt-6 text-slate-600">Loading saved copies…</p>}>
        <Records />
      </Suspense>
    </>
  );
}
