"use client";

// Sends a copy of the checked details to the stand-in policy system.

import Link from "next/link";
import { Button } from "@/app/ui/button";
import { formatDateTime } from "@/lib/format";
import type { RequestPageData } from "@/lib/request-page";

type PolicySystemProps = {
  copy: RequestPageData["policyCopy"];
  canSend: boolean;
  isBusy: boolean;
  onSend: () => void;
};

export function PolicySystem({ copy, canSend, isBusy, onSend }: PolicySystemProps) {
  if (!copy && !canSend) return null;

  return (
    <section aria-label="Policy system" className="rounded-lg border border-slate-200 bg-white p-5">
      <h2 className="font-medium">Stand-in policy system</h2>
      {copy ? (
        <p role="status" className="mt-3 rounded-md bg-teal-50 px-3 py-2 text-teal-950">
          {copy.name} sent these details on {formatDateTime(copy.date)}. No real system was used.{" "}
          <Link href="/policy-system" className="underline underline-offset-2">
            See the saved copy
          </Link>
        </p>
      ) : (
        <>
          <p className="mt-1 text-slate-600">
            No details are missing. This saves a copy of them in our own database, not in a real system.
          </p>
          <Button className="mt-4" onClick={onSend} disabled={isBusy}>
            Send details to policy system
          </Button>
        </>
      )}
    </section>
  );
}
