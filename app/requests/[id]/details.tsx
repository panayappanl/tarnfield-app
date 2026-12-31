"use client";

// Lists the details the AI found, with their source, and lets people correct them.

import { useState } from "react";
import { Button, inputStyle } from "@/app/ui/button";
import { businessTypes } from "@/data/company-rules";
import type { Problem } from "@/lib/agents/checker";
import type { BuildingField, RequestField } from "@/lib/agents/corrections";
import type { Detail, ReaderResult } from "@/lib/agents/reader";
import { formatDate, formatDollars, paperLabels } from "@/lib/format";
import type { Evidence } from "./paper-viewer";

type Field = RequestField | BuildingField;
type Kind = "text" | "money" | "number" | "date" | "business";
type CorrectionInput = { field: Field; buildingIndex?: number; newValue: string | number };

type DetailsProps = {
  details: ReaderResult;
  problems: Problem[];
  evidence: Evidence;
  onSelect: (evidence: Evidence) => void;
  canCorrect: boolean;
  isBusy: boolean;
  onCorrect: (input: CorrectionInput, onDone: () => void) => void;
};

function formatValue(value: string | number, kind: Kind) {
  if (kind === "money") return formatDollars(Number(value));
  if (kind === "date") return formatDate(String(value));
  return String(value);
}

type CorrectionFormProps = {
  label: string;
  kind: Kind;
  startValue: string;
  isBusy: boolean;
  onSave: (value: string | number) => void;
  onCancel: () => void;
};

function CorrectionForm({ label, kind, startValue, isBusy, onSave, onCancel }: CorrectionFormProps) {
  const isNumber = kind === "money" || kind === "number";
  const inputProps = { name: "value", defaultValue: startValue, required: true, "aria-label": label, className: inputStyle };

  return (
    <form
      className="mt-2 flex flex-wrap items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        const value = String(new FormData(event.currentTarget).get("value"));
        onSave(isNumber ? Number(value) : value);
      }}
    >
      <div className="min-w-40 flex-1">
        {kind === "business" ? (
          <select {...inputProps}>
            {businessTypes.map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>
        ) : (
          <input {...inputProps} type={isNumber ? "number" : kind === "date" ? "date" : "text"} step="any" autoFocus />
        )}
      </div>
      <Button type="submit" disabled={isBusy}>
        Save
      </Button>
      <Button look="plain" onClick={onCancel} disabled={isBusy}>
        Cancel
      </Button>
    </form>
  );
}

type DetailRowProps = Omit<DetailsProps, "details" | "problems"> & {
  label: string;
  detail: Detail<string | number>;
  kind: Kind;
  isRequired?: boolean;
  field?: Field; // left out if this detail cannot be corrected here
  buildingIndex?: number;
};

function DetailRow(props: DetailRowProps) {
  const { label, detail, kind, isRequired = true, field, buildingIndex } = props;
  const { evidence, onSelect, canCorrect, isBusy, onCorrect } = props;
  const [isEditing, setIsEditing] = useState(false);

  const isConflict = detail !== null && "conflict" in detail;
  const found = detail === null ? [] : "conflict" in detail ? detail.conflict : [detail];

  return (
    <div className="border-t border-slate-100 py-2.5">
      <div className="flex items-start gap-3">
        <span className="w-22 shrink-0 sm:w-28 pt-1 text-slate-600">{label}</span>
        <div className="min-w-0 flex-1 space-y-1">
          {isConflict && (
            <p className="inline-block rounded bg-amber-100 px-2 py-0.5 text-sm font-medium text-amber-950">
              The papers disagree
            </p>
          )}
          {found.length === 0 &&
            (isRequired ? (
              <p className="inline-block rounded bg-red-100 px-2 py-1 text-sm font-medium text-red-900">Missing</p>
            ) : (
              <p className="pt-1 text-slate-500">Not given</p>
            ))}
          {found.map(({ value, file, quote }) => {
            const content = (
              <>
                <span className="font-medium">{formatValue(value, kind)}</span>
                <span className="block text-sm text-slate-600">{paperLabels[file]}</span>
              </>
            );
            // A person's correction has no paper to open.
            if (file === "person's correction") {
              return (
                <div key={file} className="px-2 py-1">
                  {content}
                </div>
              );
            }
            const isShown = evidence.file === file && evidence.quote === quote;
            return (
              <button
                key={file}
                type="button"
                title="Show the exact text in the paper"
                onClick={() => onSelect({ file, quote })}
                className={`block w-full rounded px-2 py-1 text-left hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-teal-700 ${isShown ? "bg-amber-50" : ""}`}
              >
                {content}
              </button>
            );
          })}
        </div>
        {canCorrect && field && !isEditing && (
          <button
            type="button"
            disabled={isBusy}
            aria-label={`Correct ${label}`}
            onClick={() => setIsEditing(true)}
            className="min-h-8 shrink-0 rounded px-2 text-sm text-teal-800 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-teal-700 disabled:opacity-50"
          >
            Correct
          </button>
        )}
      </div>
      {canCorrect && field && isEditing && (
        <CorrectionForm
          label={label}
          kind={kind}
          startValue={found[0] ? String(found[0].value) : ""}
          isBusy={isBusy}
          onCancel={() => setIsEditing(false)}
          onSave={(newValue) => onCorrect({ field, buildingIndex, newValue }, () => setIsEditing(false))}
        />
      )}
    </div>
  );
}

export function Details({ details, problems, ...shared }: DetailsProps) {
  const missing = problems.filter(({ problem }) => problem === "missing").length;
  const conflicts = problems.length - missing;
  const { companyName, businessType, startDate, buildings, totalValue, claimCount, claims } = details;

  return (
    <section aria-label="Details" className="rounded-lg border border-slate-200 bg-white p-5">
      <h2 className="font-medium">Details found by AI</h2>
      <p className="mt-1 text-sm text-slate-600">Click a detail to see the exact text in its paper.</p>

      {problems.length > 0 ? (
        <p className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-red-900">
          {[missing > 0 && `${missing} missing`, conflicts > 0 && `${conflicts} conflicting`]
            .filter(Boolean)
            .join(" and ")}
          . These are marked below.
        </p>
      ) : (
        <p className="mt-3 rounded-md bg-teal-50 px-3 py-2 text-teal-950">All required details are here.</p>
      )}

      <div className="mt-4">
        <DetailRow {...shared} label="Company" detail={companyName} kind="text" field="companyName" />
        <DetailRow {...shared} label="Business" detail={businessType} kind="business" field="businessType" />
        <DetailRow {...shared} label="Start date" detail={startDate} kind="date" field="startDate" />
      </div>

      {buildings.map((building, index) => (
        <div key={index} className="mt-5">
          <h3 className="mb-1 font-medium">Building {index + 1}</h3>
          <DetailRow {...shared} label="Address" detail={building.address} kind="text" field="address" buildingIndex={index} />
          <DetailRow {...shared} label="Value" detail={building.value} kind="money" field="value" buildingIndex={index} />
          <DetailRow {...shared} label="Year built" detail={building.yearBuilt} kind="number" field="yearBuilt" buildingIndex={index} />
        </div>
      ))}
      {buildings.length === 0 && <p className="mt-5 text-red-900">No buildings were found in the papers.</p>}

      <p className="mt-5 flex gap-3 border-t border-slate-300 py-2.5">
        <span className="w-22 shrink-0 sm:w-28 text-slate-600">Total value</span>
        <span className="px-2">
          <span className="font-medium">
            {totalValue === null ? "Not known until every value is clear" : formatDollars(totalValue)}
          </span>
          <span className="block text-sm text-slate-600">Added up by the app</span>
        </span>
      </p>

      <h3 className="mb-1 mt-5 font-medium">Claims history</h3>
      <DetailRow
        {...shared}
        label="Claims"
        detail={claimCount}
        kind="number"
        field="claimCount"
        isRequired={claims.length === 0}
      />
      {claims.map((claim, index) => (
        <div key={index} className="mt-3">
          <h4 className="mb-1 text-sm font-medium text-slate-700">Claim {index + 1}</h4>
          <DetailRow {...shared} label="Date" detail={claim.date} kind="date" isRequired={false} />
          <DetailRow {...shared} label="Type" detail={claim.type} kind="text" isRequired={false} />
          <DetailRow {...shared} label="Amount" detail={claim.amount} kind="money" isRequired={false} />
        </div>
      ))}
    </section>
  );
}
