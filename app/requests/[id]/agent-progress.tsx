"use client";

// Shows which agent is working, by asking the server every second and a half.

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { AgentName } from "@/lib/agents/run";
import type { Progress } from "@/lib/request-page";

const steps: { agent: AgentName; text: string }[] = [
  { agent: "reader", text: "Reading the papers" },
  { agent: "checker", text: "Looking for missing details" },
  { agent: "rules", text: "Checking the company rules" },
  { agent: "adviser", text: "Writing a suggestion, if nothing is missing" },
];

// isWaiting is true if this page started the run, so it updates by itself at the end.
export function AgentProgress({ requestId, isWaiting }: { requestId: number; isWaiting: boolean }) {
  const router = useRouter();
  const [agent, setAgent] = useState<AgentName | null>(null);

  useEffect(() => {
    const timer = setInterval(async () => {
      try {
        const response = await fetch(`/requests/${requestId}/progress`);
        if (!response.ok) return;
        const progress: Progress = await response.json();
        if (progress.status === "reading" && !progress.isStuck) setAgent(progress.agent);
        else if (!isWaiting) router.refresh();
      } catch {
        // A missed update is fine. The next one comes soon.
      }
    }, 1500);
    return () => clearInterval(timer);
  }, [requestId, isWaiting, router]);

  const current = steps.findIndex((step) => step.agent === agent);

  return (
    <div role="status" className="rounded-lg border border-teal-200 bg-teal-50 p-5">
      <h2 className="font-medium text-teal-950">The agents are working</h2>
      <p className="mt-1 text-sm text-teal-900">This often takes less than a minute, but can take up to 5.</p>
      <ol className="mt-3 space-y-2">
        {steps.map(({ agent, text }, index) => {
          const state = index < current ? "Done" : index === current ? "Working" : "Waiting";
          return (
            <li key={agent} className="flex items-center gap-3">
              <span
                aria-hidden
                className={`size-3 shrink-0 rounded-full ${
                  state === "Done"
                    ? "bg-teal-700"
                    : state === "Working"
                      ? "animate-pulse bg-amber-500 motion-reduce:animate-none"
                      : "border border-slate-400"
                }`}
              />
              <span className={state === "Working" ? "font-medium" : "text-slate-700"}>{text}</span>
              <span className="ml-auto text-sm text-slate-600">{state}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
