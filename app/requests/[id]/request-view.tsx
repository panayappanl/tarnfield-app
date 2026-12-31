"use client";

// Puts the request page together and runs the actions.

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import {
  addDemoReplyAction,
  correctDetailAction,
  decideAction,
  runAgentsAction,
  sendBrokerEmailAction,
  sendToPolicySystemAction,
  type ActionResult,
} from "@/app/actions";
import { Button } from "@/app/ui/button";
import { StatusBadge } from "@/app/ui/status-badge";
import { permissions, type Role } from "@/lib/people";
import type { RequestPageData } from "@/lib/request-page";
import { AgentProgress } from "./agent-progress";
import { BrokerEmail } from "./broker-email";
import { DecisionArea } from "./decision-area";
import { Details } from "./details";
import { PolicySystem } from "./policy-system";
import { PaperViewer, type Evidence } from "./paper-viewer";

type Action = () => Promise<ActionResult>;

export function RequestView({ request, role }: { request: RequestPageData; role: Role }) {
  const { id, status, runId } = request;
  const allowed = permissions[role];
  const [evidence, setEvidence] = useState<Evidence>({ file: "email.json", quote: null });
  const [isWorking, startWork] = useTransition();
  const [usesAgents, setUsesAgents] = useState(false);
  const [failed, setFailed] = useState<{ message: string; retry: () => void } | null>(null);
  const viewer = useRef<HTMLDivElement>(null);

  // Runs an action on the server. If it fails, "Try again" runs the same action.
  function run(action: Action, options: { agents: boolean; onDone?: () => void }) {
    setFailed(null);
    setUsesAgents(options.agents);
    startWork(async () => {
      let message: string | null;
      try {
        message = (await action()).error;
      } catch {
        message = "The server did not answer. Check your connection and try again.";
      }
      if (message) setFailed({ message, retry: () => run(action, options) });
      else options.onDone?.();
    });
  }

  const prepare = () => run(() => runAgentsAction(id), { agents: true });

  function showEvidence(next: Evidence) {
    setEvidence(next);
    // On a phone the papers are above the details, so bring them into view.
    viewer.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  const agentsWorking = (isWorking && usesAgents) || (status === "reading" && !request.isStuck);
  const isBusy = isWorking || agentsWorking;
  const canChange = ["waiting for broker", "ready for decision", "with senior"].includes(status);
  const runError =
    status === "failed"
      ? (request.error ?? "Something went wrong.")
      : request.isStuck
        ? "The agents stopped before they were finished."
        : null;

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">{request.subject}</h1>
        <StatusBadge status={status} />
      </div>
      <p className="mt-1 text-slate-600">
        {request.company ?? "Company not read yet"}, from {request.broker}
      </p>
      <Link href={`/requests/${id}/history`} className="mt-2 inline-block text-teal-800 underline underline-offset-2">
        See full history
      </Link>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
        <div ref={viewer} className="min-w-0 scroll-mt-4 lg:sticky lg:top-4">
          <PaperViewer request={request} evidence={evidence} onSelect={setEvidence} />
        </div>

        <div className="min-w-0 space-y-4">
          {agentsWorking && <AgentProgress requestId={id} isWaiting={isWorking} />}

          {!isBusy && (failed ?? runError) && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-900">
              <p className="font-medium">{failed ? "This did not work" : "The agents could not finish"}</p>
              <p className="mt-1">{failed?.message ?? runError}</p>
              {(failed || allowed.includes("run agents")) && (
                <Button className="mt-3" onClick={failed?.retry ?? prepare}>
                  Try again
                </Button>
              )}
            </div>
          )}

          {status === "new" && !isBusy && !failed && (
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <h2 className="font-medium">This request has not been prepared yet</h2>
              <p className="mt-1 text-slate-600">
                The AI agents read the papers, find missing details and check the company rules. A person always
                makes the final decision.
              </p>
              {allowed.includes("run agents") ? (
                <Button className="mt-4" onClick={prepare}>
                  Prepare with AI
                </Button>
              ) : (
                <p className="mt-3 text-slate-600">Your role can only read requests.</p>
              )}
            </div>
          )}

          {request.advice && runId !== null && (
            <DecisionArea
              key={`${runId} ${status} ${role}`} // a new suggestion, step or person starts with an empty form
              advice={request.advice}
              rules={request.rules}
              decisions={request.decisions}
              status={status}
              role={role}
              canDecide={allowed.includes("decide")}
              isBusy={isBusy}
              onDecide={(choice, reason) =>
                run(() => decideAction(id, runId, { choice, reason }), { agents: false })
              }
            />
          )}

          {/* A suggestion only exists when no details are missing or in conflict. */}
          {request.advice && runId !== null && (
            <PolicySystem
              copy={request.policyCopy}
              canSend={allowed.includes("send to policy system")}
              isBusy={isBusy}
              onSend={() => run(() => sendToPolicySystemAction(id, runId), { agents: false })}
            />
          )}

          {request.details && (
            <Details
              details={request.details}
              problems={request.problems}
              evidence={evidence}
              onSelect={showEvidence}
              canCorrect={canChange && allowed.includes("correct details")}
              isBusy={isBusy}
              onCorrect={(input, onDone) => run(() => correctDetailAction(id, input), { agents: true, onDone })}
            />
          )}

          {status === "waiting for broker" && request.draft && (
            <BrokerEmail
              key={runId} // a new run starts with its own draft
              broker={request.broker}
              draft={request.draft}
              sentEmail={request.sentEmail}
              canSend={allowed.includes("email broker")}
              canAddReply={request.isDelmar && allowed.includes("add reply")}
              isBusy={isBusy}
              onSend={(email) => run(() => sendBrokerEmailAction(id, email), { agents: false })}
              onAddReply={() => run(() => addDemoReplyAction(id), { agents: true })}
            />
          )}
        </div>
      </div>
    </>
  );
}
