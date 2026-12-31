"use client";

// Step 2: what is missing, the email that asks the broker for it, and the broker's reply.

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { HandOver } from "@/app/ui/person-switch";
import type { BrokerEmail as Email } from "@/lib/agents/checker";
import type { RequestPageData } from "@/lib/request-page";

type BrokerEmailProps = {
  request: RequestPageData;
  draft: Email;
  canSend: boolean;
  isBusy: boolean;
  onSend: (email: Email) => void;
  onAddReply: () => void;
  onReadReply: () => void;
};

export function BrokerEmail({ request, draft, canSend, isBusy, onSend, onAddReply, onReadReply }: BrokerEmailProps) {
  const { broker, problems, sentEmail, unreadReply, isDelmar } = request;

  if (unreadReply) {
    return (
      <Stack spacing={2}>
        <Typography variant="h2">{broker} replied</Typography>
        <Box component="article" sx={{ border: 1, borderColor: "divider", borderRadius: 1, p: 2 }}>
          <Typography variant="h3">{unreadReply.subject}</Typography>
          <Typography sx={{ mt: 1, whiteSpace: "pre-wrap" }}>{unreadReply.body}</Typography>
        </Box>
        {isDelmar && (
          <Typography variant="body2" sx={{ color: "text.secondary" }}>
            This is a sample reply for the demo.
          </Typography>
        )}
        {canSend ? (
          <>
            <Typography>Read the reply. Then AI reads it too, and checks everything again.</Typography>
            <div>
              <Button variant="contained" size="large" onClick={onReadReply} disabled={isBusy}>
                Read the reply with AI
              </Button>
            </div>
          </>
        ) : (
          <HandOver to="meera" text="Meera, the assistant, lets AI read the reply." />
        )}
      </Stack>
    );
  }

  if (sentEmail) {
    return (
      <Stack spacing={2}>
        <Typography variant="h2">Waiting for {broker} to answer</Typography>
        <Alert severity="success">Saved as sent. No real email was sent.</Alert>
        {isDelmar && canSend && (
          <>
            <Typography>In this demo you do not have to wait. You can show the broker&apos;s reply now.</Typography>
            <div>
              <Button variant="contained" size="large" onClick={onAddReply} disabled={isBusy}>
                Show broker&apos;s reply (demo)
              </Button>
            </div>
          </>
        )}
        {!canSend && <HandOver to="meera" text="Meera, the assistant, waits for the answer." />}
      </Stack>
    );
  }

  const missing = problems.filter(({ problem }) => problem === "missing").length;
  const conflicts = problems.length - missing;
  const title = [missing > 0 && `${missing} missing`, conflicts > 0 && `${conflicts} conflicting`]
    .filter(Boolean)
    .join(" and ");

  return (
    <Stack
      component="form"
      spacing={2}
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        onSend({ subject: String(form.get("subject")), message: String(form.get("message")) });
      }}
    >
      <Typography variant="h2">
        AI found {title} detail{problems.length === 1 ? "" : "s"}
      </Typography>
      <Alert severity="warning" icon={false}>
        {problems.map(({ detail, building, problem }) => (
          <div key={`${building} ${detail}`}>
            {problem === "missing" ? "Missing" : "The papers disagree"}: {detail}
            {building && `, ${building}`}
          </div>
        ))}
      </Alert>
      {canSend ? (
        <>
          <Typography>AI wrote this email to {broker}. Check it, change anything you like, then send it.</Typography>
          <TextField name="subject" label="Subject" defaultValue={draft.subject} required fullWidth />
          <TextField name="message" label="Message" defaultValue={draft.message} required fullWidth multiline maxRows={10} />
          <div>
            <Button type="submit" variant="contained" size="large" disabled={isBusy}>
              Send
            </Button>
          </div>
        </>
      ) : (
        <HandOver to="meera" text="Meera, the assistant, asks the broker." />
      )}
    </Stack>
  );
}
