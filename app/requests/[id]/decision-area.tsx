"use client";

// The AI suggestion, the company rules and the person's decision.
// This only shows or hides the form. The server checks the role again in lib/requests.ts.

import { useState } from "react";
import { Button, inputStyle } from "@/app/ui/button";
import { RuleList } from "@/app/ui/rule-list";
import type { Suggestion } from "@/data/company-rules";
import type { Advice } from "@/lib/agents/adviser";
import type { RuleResult } from "@/lib/agents/rules";
import { choiceLabels, formatDate, paperLabels } from "@/lib/format";
import { people, type Role } from "@/lib/people";
import type { SavedDecision } from "@/lib/request-page";
import type { Status } from "@/lib/status";

const choices: Suggestion[] = ["quote", "decline", "refer"];

function AiSuggestion({ advice }: { advice: Advice }) {
  return (
    <div className="rounded-md border border-sky-200 bg-sky-50 p-4">
      <h2 className="text-sm font-medium text-sky-900">AI suggestion</h2>
      <p className="mt-1 text-xl font-semibold">{choiceLabels[advice.suggestion]}</p>
      <p className="mt-2">{advice.summary}</p>
      <h3 className="mt-4 font-medium">Reasons</h3>
      <ul className="mt-1 list-disc space-y-2 pl-5">
        {advice.reasons.map(({ ruleId, text, sources }) => (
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
    </div>
  );
}

function SavedDecisions({ decisions }: { decisions: SavedDecision[] }) {
  return (
    <ul className="mt-5 space-y-3">
      {decisions.map(({ id, choice, aiSuggestion, reason, name, role, date }) => (
        <li key={id} className="rounded-md border border-slate-300 p-4">
          <p className="font-medium">
            {choice === "refer" ? "Referred to the senior" : `Decision: ${choiceLabels[choice]}`}
          </p>
          <p className="text-sm text-slate-600">
            {name}, {people.find((person) => person.role === role)?.title}, {formatDate(date)}
          </p>
          <p className="mt-2 whitespace-pre-wrap">{reason}</p>
          {choice !== aiSuggestion && (
            <p className="mt-2 text-sm text-slate-600">
              Different from the AI suggestion, which was {choiceLabels[aiSuggestion]}.
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

type OnDecide = (choice: Suggestion, reason: string) => void;

type DecisionFormProps = { suggestion: Suggestion; isWithSenior: boolean; isBusy: boolean; onDecide: OnDecide };

function DecisionForm({ suggestion, isWithSenior, isBusy, onDecide }: DecisionFormProps) {
  const [choice, setChoice] = useState<Suggestion | null>(null); // nothing is selected at first
  const [reason, setReason] = useState("");

  return (
    <form
      className="mt-5 border-t border-slate-300 pt-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (choice) onDecide(choice, reason);
      }}
    >
      <h3 className="font-medium">Your decision</h3>
      <div role="group" aria-label="Your decision" className="mt-2 flex flex-wrap gap-2">
        {choices.map((value) => (
          <Button
            key={value}
            look={choice === value ? "main" : "plain"}
            aria-pressed={choice === value}
            disabled={isBusy || (value === "refer" && isWithSenior)}
            onClick={() => setChoice(value)}
          >
            {choiceLabels[value]}
          </Button>
        ))}
      </div>
      {isWithSenior && (
        <p className="mt-2 text-sm text-slate-600">This was already referred to you, so choose Quote or Decline.</p>
      )}

      {choice && (
        <>
          <label className="mt-4 block">
            {choice === suggestion
              ? "Reason (required)"
              : `The AI suggested ${choiceLabels[suggestion]}. Why did you choose ${choiceLabels[choice]}? (required)`}
            <textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              required
              rows={3}
              className={`mt-1 ${inputStyle}`}
            />
          </label>
          <Button type="submit" className="mt-3" disabled={isBusy || reason.trim() === ""}>
            {choice === "refer" ? "Send to the senior" : "Save decision"}
          </Button>
        </>
      )}
    </form>
  );
}

type DecisionAreaProps = {
  advice: Advice;
  rules: RuleResult[];
  decisions: SavedDecision[];
  status: Status;
  role: Role;
  canDecide: boolean;
  isBusy: boolean;
  onDecide: OnDecide;
};

export function DecisionArea(props: DecisionAreaProps) {
  const { advice, rules, decisions, status, role, canDecide, isBusy, onDecide } = props;
  const isWithSenior = status === "with senior";
  const isOpen = isWithSenior || status === "ready for decision";
  const showForm = isOpen && canDecide && (!isWithSenior || role === "senior");

  return (
    <section aria-label="Decision" className="rounded-lg border border-slate-200 bg-white p-5">
      <AiSuggestion advice={advice} />
      <h3 className="mt-5 font-medium">Company rules</h3>
      <p className="mt-1 text-sm text-slate-600">The app checks every rule. AI only matches the type of business.</p>
      <RuleList rules={rules} />
      {decisions.length > 0 && <SavedDecisions decisions={decisions} />}
      {showForm && (
        <DecisionForm
          suggestion={advice.suggestion}
          isWithSenior={isWithSenior}
          isBusy={isBusy}
          onDecide={onDecide}
        />
      )}
      {isOpen && !showForm && (
        <p className="mt-5 rounded-md bg-slate-100 px-3 py-2 text-slate-700">
          {isWithSenior
            ? "This is with the senior underwriter. Only the senior can decide."
            : "Only an underwriter or the senior underwriter can decide."}
        </p>
      )}
    </section>
  );
}
