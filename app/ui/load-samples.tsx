"use client";

// The "Load fresh samples" button. It adds new copies and never changes old requests.

import Link from "next/link";
import { useState, useTransition } from "react";
import { loadSamplesAction } from "@/app/actions";
import { Button } from "./button";

export function LoadSamples() {
  const [isLoading, startLoading] = useTransition();
  const [result, setResult] = useState<{ error: string | null; delmarId: number | null } | null>(null);

  function load() {
    setResult(null);
    startLoading(async () => {
      try {
        setResult(await loadSamplesAction());
      } catch {
        setResult({ error: "The server did not answer. Check your connection and try again.", delmarId: null });
      }
    });
  }

  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
      <Button onClick={load} disabled={isLoading}>
        {isLoading ? "Loading samples…" : "Load fresh samples"}
      </Button>
      {result?.error && (
        <p role="alert" className="text-red-900">
          {result.error}
        </p>
      )}
      {result && !result.error && (
        <p role="status" className="text-teal-950">
          4 new samples were added.{" "}
          <Link href={`/requests/${result.delmarId}`} className="text-teal-800 underline underline-offset-2">
            Open the new Delmar request
          </Link>
        </p>
      )}
    </div>
  );
}
