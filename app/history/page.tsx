// All requests with their AI suggestion and human decision. Only compliance can open it.

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PrintButton } from "@/app/ui/print-button";
import { StatusBadge } from "@/app/ui/status-badge";
import { choiceLabels, formatDateTime } from "@/lib/format";
import { getAllRequests, type RequestSummary } from "@/lib/history-page";
import { people, permissions } from "@/lib/people";
import { getCurrentPerson } from "@/lib/session";

export const metadata: Metadata = { title: "All requests - Tarnfield Submissions" };

function RequestRow({ request }: { request: RequestSummary }) {
  const { id, broker, company, subject, status, receivedAt, suggestion } = request;
  const { choice, reason, personName, personRole, decidedAt } = request;
  return (
    <tr className="break-inside-avoid border-t border-slate-200 align-top">
      <td className="px-4 py-3">
        <Link href={`/requests/${id}/history`} className="font-medium text-teal-800 underline underline-offset-2">
          {subject}
        </Link>
        <p className="text-slate-600">
          Request {id}, {company ?? "company not read yet"}
        </p>
      </td>
      <td className="px-4 py-3">
        {broker}
        <p className="text-slate-600">{formatDateTime(receivedAt)}</p>
      </td>
      <td className="px-4 py-3">
        <StatusBadge status={status} />
      </td>
      <td className="px-4 py-3">{suggestion ? choiceLabels[suggestion] : "None yet"}</td>
      <td className="px-4 py-3">
        {choice && decidedAt ? (
          <>
            <p className="font-medium">{choice === "refer" ? "Referred to the senior" : choiceLabels[choice]}</p>
            <p className="text-slate-600">
              {personName}, {people.find(({ role }) => role === personRole)?.title}, {formatDateTime(decidedAt)}
            </p>
            <p className="mt-1">{reason}</p>
          </>
        ) : (
          "None yet"
        )}
      </td>
    </tr>
  );
}

async function AllRequests() {
  const { role } = await getCurrentPerson();
  if (!permissions[role].includes("see all history")) {
    return <p className="mt-6">Only compliance can see this page. You can still open the history of each request.</p>;
  }

  const requests = await getAllRequests();
  if (requests.length === 0) return <p className="mt-6 text-slate-600">There are no requests yet.</p>;
  return (
    <>
      <div className="mt-4">
        <PrintButton />
      </div>
      <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200 bg-white print:overflow-visible">
        <table className="w-full min-w-3xl text-left text-sm print:min-w-0">
          <thead className="text-slate-600">
            <tr>
              {["Request", "Broker and arrival", "Status", "AI suggestion", "Person's decision"].map((title) => (
                <th key={title} scope="col" className="px-4 py-2 font-normal">
                  {title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {requests.map((request) => (
              <RequestRow key={request.id} request={request} />
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function AllRequestsPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">All requests</h1>
      <p className="mt-1 text-slate-600">What the AI suggested and what a person decided. Open one to see every step.</p>
      <Suspense fallback={<p className="mt-6 text-slate-600">Loading requests…</p>}>
        <AllRequests />
      </Suspense>
    </>
  );
}
