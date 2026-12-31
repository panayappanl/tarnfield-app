"use client";

// The email to the broker: a draft that can be edited, then the sent email.

import { Button, inputStyle } from "@/app/ui/button";
import type { BrokerEmail as Email } from "@/lib/agents/checker";
import type { Message } from "@/lib/request-page";

type BrokerEmailProps = {
  broker: string;
  draft: Email;
  sentEmail: Message | null;
  canSend: boolean;
  canAddReply: boolean;
  isBusy: boolean;
  onSend: (email: Email) => void;
  onAddReply: () => void;
};

export function BrokerEmail(props: BrokerEmailProps) {
  const { broker, draft, sentEmail, canSend, canAddReply, isBusy, onSend, onAddReply } = props;

  if (sentEmail) {
    return (
      <section aria-label="Email to the broker" className="rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="font-medium">Email to {broker}</h2>
        <p role="status" className="mt-3 rounded-md bg-teal-50 px-3 py-2 text-teal-950">
          Saved as sent. No real email was sent.
        </p>
        <p className="mt-4 font-medium">{sentEmail.subject}</p>
        <p className="mt-2 whitespace-pre-wrap">{sentEmail.body}</p>
        {canAddReply && (
          <Button className="mt-4" onClick={onAddReply} disabled={isBusy}>
            Show broker&apos;s reply (demo)
          </Button>
        )}
      </section>
    );
  }

  return (
    <section aria-label="Email to the broker" className="rounded-lg border border-slate-200 bg-white p-5">
      <h2 className="font-medium">Draft email to {broker}</h2>
      <p className="mt-1 text-sm text-slate-600">
        Written by AI. {canSend ? "Check it and change anything you like before sending." : "Not sent yet."}
      </p>
      <form
        className="mt-4 space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          onSend({ subject: String(form.get("subject")), message: String(form.get("message")) });
        }}
      >
        <label className="block text-sm text-slate-600">
          Subject
          <input name="subject" defaultValue={draft.subject} required readOnly={!canSend} className={`mt-1 ${inputStyle}`} />
        </label>
        <label className="block text-sm text-slate-600">
          Message
          <textarea
            name="message"
            defaultValue={draft.message}
            required
            readOnly={!canSend}
            rows={14}
            className={`mt-1 ${inputStyle}`}
          />
        </label>
        {canSend && (
          <Button type="submit" disabled={isBusy}>
            Send
          </Button>
        )}
      </form>
    </section>
  );
}
