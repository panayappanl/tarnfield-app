// The full history of one request, oldest first. Everyone can read it.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PrintButton } from "@/app/ui/print-button";
import { StatusBadge } from "@/app/ui/status-badge";
import { formatDateTime } from "@/lib/format";
import { getRequestHistory, type DoneBy, type Step } from "@/lib/history-page";
import { parseId } from "@/lib/request-page";
import { StepContent } from "./step-content";

export const metadata: Metadata = { title: "Request history - Tarnfield Submissions" };

// The words matter most: colors may be lost in print.
const doneByStyles: Record<DoneBy, { label: string; badge: string; line: string }> = {
  ai: { label: "Done by AI", badge: "border-sky-300 bg-sky-100 text-sky-950", line: "border-l-sky-500" },
  person: { label: "Done by a person", badge: "border-amber-300 bg-amber-100 text-amber-950", line: "border-l-amber-500" },
  app: { label: "Done by the app, no AI", badge: "border-slate-300 bg-slate-100 text-slate-800", line: "border-l-slate-400" },
};

function StepCard({ step, requestId }: { step: Step; requestId: number }) {
  const { label, badge, line } = doneByStyles[step.doneBy];
  return (
    <li className={`rounded-lg border border-l-4 border-slate-200 bg-white p-5 print:p-3 ${line}`}>
      <div className="break-inside-avoid break-after-avoid">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className={`rounded border px-2 py-0.5 text-sm font-medium ${badge}`}>{label}</span>
          <time dateTime={step.time} className="text-sm text-slate-600">
            {formatDateTime(step.time)}
          </time>
        </div>
        <h2 className="mt-2 font-medium first-letter:uppercase">{step.title}</h2>
        <p className="text-sm text-slate-600">
          <span className="inline-block first-letter:uppercase">{step.name}</span>
          {step.model && `, using the AI model ${step.model}`}
        </p>
      </div>
      <StepContent step={step} requestId={requestId} />
    </li>
  );
}

async function History({ params }: Pick<PageProps<"/requests/[id]/history">, "params">) {
  const id = parseId((await params).id);
  const request = id === null ? null : await getRequestHistory(id);
  if (!request) notFound();

  return (
    <>
      <Link
        href={`/requests/${request.id}`}
        className="mb-4 inline-block text-teal-800 underline underline-offset-2 print:hidden"
      >
        Back to request
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">History: {request.subject}</h1>
          <p className="mt-1 text-slate-600">
            Request {request.id}, {request.company ?? "company not read yet"}, from {request.broker}
          </p>
          <p className="mt-2">
            <StatusBadge status={request.status} />
          </p>
        </div>
        <PrintButton />
      </div>
      <ol className="mt-6 space-y-4">
        {request.steps.map((step) => (
          <StepCard key={step.id} step={step} requestId={request.id} />
        ))}
      </ol>
    </>
  );
}

export default function HistoryPage({ params }: PageProps<"/requests/[id]/history">) {
  return (
    <Suspense fallback={<p className="text-slate-600">Loading history…</p>}>
      <History params={params} />
    </Suspense>
  );
}
