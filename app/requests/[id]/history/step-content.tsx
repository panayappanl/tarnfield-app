// What happened in one step of the history.

import { RuleList } from "@/app/ui/rule-list";
import type { BrokerEmail } from "@/lib/agents/checker";
import { choiceLabels, paperLabels } from "@/lib/format";
import type { DetailLine, Step } from "@/lib/history-page";

function Email({ email }: { email: BrokerEmail }) {
  return (
    <div className="mt-3 rounded-md border border-slate-200 p-3">
      <p className="font-medium">{email.subject}</p>
      <p className="mt-1 whitespace-pre-wrap">{email.message}</p>
    </div>
  );
}

function DetailTable({ lines }: { lines: DetailLine[] }) {
  return (
    <dl className="mt-3">
      {lines.map(({ label, found }) => (
        <div
          key={label}
          className="break-inside-avoid border-t border-slate-100 py-2 sm:grid sm:grid-cols-[12rem_1fr] sm:gap-4 print:grid print:grid-cols-[12rem_1fr]"
        >
          <dt className="text-slate-600">{label}</dt>
          <dd className="min-w-0 space-y-1">
            {found.length === 0 && <p>Not found</p>}
            {found.length > 1 && <p className="font-medium">The papers disagree</p>}
            {found.map(({ value, source, quote }) => (
              <div key={source}>
                <p className="font-medium">{value}</p>
                <p className="text-sm break-words text-slate-600">
                  {source}
                  {quote && `: “${quote}”`}
                </p>
              </div>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function StepContent({ step, requestId }: { step: Step; requestId: number }) {
  switch (step.kind) {
    case "received":
      return (
        <>
          {step.email && <Email email={step.email} />}
          <h3 className="mt-3 font-medium">Papers attached</h3>
          <ul className="mt-1 list-disc pl-5">
            {step.papers.map(({ id, label }) => (
              <li key={id}>
                <a href={`/requests/${requestId}/papers/${id}`} className="text-teal-800 underline underline-offset-2">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </>
      );

    case "details":
      return (
        <>
          <p className="mt-3">Papers used: {step.papersRead.join(", ")}.</p>
          <DetailTable lines={step.lines} />
          {step.usedCorrections && (
            <p className="mt-2">The app then applied the earlier corrections made by people.</p>
          )}
        </>
      );

    case "problems":
      return (
        <>
          {step.problems.length === 0 ? (
            <p className="mt-3">All required details are here.</p>
          ) : (
            <ul className="mt-3 list-disc pl-5">
              {step.problems.map(({ detail, building, problem, conflictingValues }) => (
                <li key={`${building} ${detail}`}>
                  <span className="font-medium">{problem === "missing" ? "Missing" : "The papers disagree"}:</span>{" "}
                  {detail}
                  {building && `, ${building}`}
                  {conflictingValues.length > 0 &&
                    ` (${conflictingValues.map(({ value, file }) => `${paperLabels[file]}: ${value}`).join("; ")})`}
                </li>
              ))}
            </ul>
          )}
          {step.draft && (
            <>
              <h3 className="mt-3 font-medium">Draft email, not sent by AI</h3>
              <Email email={step.draft} />
            </>
          )}
        </>
      );

    case "rules":
      return (
        <>
          <p className="mt-3">
            {step.match
              ? `Business type: ${step.match.businessType}, ${step.matchedByAi ? "matched by AI" : "chosen by a person"}. `
              : "The business type was not clear. "}
            The app checked every rule.
          </p>
          {step.match && step.matchedByAi && (
            <p className="text-sm text-slate-600">AI&apos;s reason for the match: {step.match.reason}</p>
          )}
          <RuleList rules={step.rules} />
        </>
      );

    case "suggestion":
      return (
        <>
          <p className="mt-3 font-medium">AI suggestion: {choiceLabels[step.advice.suggestion]}</p>
          <p className="mt-1">{step.advice.summary}</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {step.advice.reasons.map(({ ruleId, text, sources }) => (
              <li key={ruleId}>
                {text}
                {sources.length > 0 && (
                  <span className="block text-sm text-slate-600">
                    Source: {sources.map((source) => paperLabels[source]).join(", ")}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </>
      );

    case "correction":
      return (
        <p className="mt-3">
          {step.detail}: changed from <strong className="font-medium">{step.oldValue}</strong> to{" "}
          <strong className="font-medium">{step.newValue}</strong>.
        </p>
      );

    case "email":
      return (
        <>
          <Email email={step.email} />
          {step.note && <p className="mt-2 text-sm text-slate-600">{step.note}</p>}
        </>
      );

    case "decision":
      return (
        <>
          <p className="mt-3 text-lg font-semibold">{choiceLabels[step.choice]}</p>
          <p className="mt-1 whitespace-pre-wrap">Reason: {step.reason}</p>
          <p className="mt-1 text-sm text-slate-600">
            {step.choice === step.aiSuggestion
              ? "Same as the AI suggestion."
              : `Different from the AI suggestion, which was ${choiceLabels[step.aiSuggestion]}.`}
          </p>
        </>
      );

    case "note":
      return step.text && <p className="mt-3">{step.text}</p>;
  }
}
