"use client";

// The form for a new request. The server checks everything again.

import { useState, useTransition, type FormEvent } from "react";
import { createRequestAction } from "@/app/actions";
import { Button, inputStyle } from "@/app/ui/button";
import { maxAiRunsPerHour, maxNewRequestsPerHour, maxUploadBytes, maxUploadMb, uploadSlots } from "@/lib/limits";

export function NewRequestForm() {
  const [error, setError] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();

  // Not a form action, because React would then clear the form after an error.
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const files = uploadSlots.flatMap(({ file }) => {
      const upload = form.get(file);
      if (upload instanceof File && upload.name !== "") return [upload];
      form.delete(file); // a place left empty is not sent
      return [];
    });
    if (files.length === 0) return setError("Add at least one paper.");
    // Checked here too, because the server refuses to receive anything much larger.
    if (files.reduce((total, { size }) => total + size, 0) > maxUploadBytes) {
      return setError(`The papers are larger than ${maxUploadMb} MB in total.`);
    }

    setError(null);
    startSaving(async () => {
      try {
        // If it works, the server opens the new request and nothing comes back.
        const result = await createRequestAction(form);
        if (result?.error) setError(result.error);
      } catch {
        setError("The server did not answer. Check your connection and try again.");
      }
    });
  }

  return (
    <form onSubmit={submit} className="mt-6 max-w-2xl space-y-4 rounded-lg border border-slate-200 bg-white p-5">
      <label className="block">
        Broker
        <input name="broker" required maxLength={100} className={`mt-1 ${inputStyle}`} />
      </label>
      <label className="block">
        Company
        <input name="company" required maxLength={100} aria-describedby="company-help" className={`mt-1 ${inputStyle}`} />
      </label>
      <p id="company-help" className="-mt-2 text-sm text-slate-600">
        Shown in the inbox. The AI still looks for the company name in the email and papers.
      </p>
      <label className="block">
        Subject
        <input name="subject" required maxLength={200} className={`mt-1 ${inputStyle}`} />
      </label>
      <label className="block">
        Message
        <textarea name="message" required maxLength={5000} rows={7} className={`mt-1 ${inputStyle}`} />
      </label>

      <fieldset>
        <legend className="font-medium">Papers</legend>
        <p className="mt-1 text-sm text-slate-600">
          Add at least one, up to {maxUploadMb} MB in total. The AI will ask about anything that is missing.
        </p>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {uploadSlots.map(({ file, label, kind }) => (
            <label key={file} className="block min-w-0">
              {label} ({kind})
              <input
                type="file"
                name={file}
                accept={`.${kind.toLowerCase()}`}
                className="mt-1 block w-full text-sm text-slate-600 file:mr-3 file:min-h-10 file:rounded-md file:border file:border-solid file:border-slate-300 file:bg-white file:px-3 file:text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
              />
            </label>
          ))}
        </div>
      </fieldset>

      {error && (
        <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-red-900">
          {error}
        </p>
      )}
      <Button type="submit" disabled={isSaving}>
        {isSaving ? "Saving…" : "Add request"}
      </Button>
      <p className="text-sm text-slate-600">
        This demo allows {maxNewRequestsPerHour} new requests and {maxAiRunsPerHour} AI runs an hour, for all visitors
        together.
      </p>
    </form>
  );
}
