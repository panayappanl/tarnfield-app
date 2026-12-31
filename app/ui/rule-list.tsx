// Every company rule with its result and the detail it used.

import type { RuleResult } from "@/lib/agents/rules";

const outcomeStyles: Record<RuleResult["outcome"], { label: string; color: string }> = {
  pass: { label: "Pass", color: "bg-teal-100 text-teal-900" },
  refer: { label: "Refer", color: "bg-amber-100 text-amber-950" },
  decline: { label: "Decline", color: "bg-red-100 text-red-900" },
  "ask-broker": { label: "Ask broker", color: "bg-slate-200 text-slate-800" },
};

export function RuleList({ rules }: { rules: RuleResult[] }) {
  return (
    <ul className="mt-2">
      {rules.map(({ id, title, outcome, detail }) => (
        <li key={id} className="flex break-inside-avoid items-start justify-between gap-3 border-t border-slate-100 py-2.5">
          <div className="min-w-0">
            <p>{title}</p>
            <p className="text-sm text-slate-600">{detail}</p>
          </div>
          <span className={`shrink-0 rounded px-2 py-0.5 text-sm font-medium ${outcomeStyles[outcome].color}`}>
            {outcomeStyles[outcome].label}
          </span>
        </li>
      ))}
    </ul>
  );
}
