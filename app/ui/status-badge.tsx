import type { Status } from "@/lib/status";

const colors: Record<Status, string> = {
  new: "bg-sky-100 text-sky-900",
  reading: "bg-slate-200 text-slate-800",
  "waiting for broker": "bg-amber-100 text-amber-900",
  "ready for decision": "bg-teal-100 text-teal-900",
  "with senior": "bg-violet-100 text-violet-900",
  decided: "bg-slate-100 text-slate-700",
  failed: "bg-red-100 text-red-900",
};

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-sm first-letter:uppercase ${colors[status]}`}>
      {status}
    </span>
  );
}
