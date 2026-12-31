"use client";

// The form for a new request. The server checks everything again.

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useState, useTransition, type FormEvent } from "react";
import { createRequestAction } from "@/app/actions";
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
    <Card>
      <CardContent component="form" onSubmit={submit} sx={{ p: { xs: 2, sm: 3 } }}>
        <Stack spacing={3}>
          <TextField name="broker" label="Broker" required slotProps={{ htmlInput: { maxLength: 100 } }} />
          <TextField
            name="company"
            label="Company"
            required
            helperText="Shown in the inbox. The AI still looks for the company name in the email and papers."
            slotProps={{ htmlInput: { maxLength: 100 } }}
          />
          <TextField name="subject" label="Subject" required slotProps={{ htmlInput: { maxLength: 200 } }} />
          <TextField
            name="message"
            label="Message"
            required
            multiline
            minRows={4}
            slotProps={{ htmlInput: { maxLength: 5000 } }}
          />

          <div>
            <Typography variant="h2" gutterBottom>
              Papers
            </Typography>
            <Typography variant="body2" sx={{ color: "text.secondary", mb: 2 }}>
              Add at least one, up to {maxUploadMb} MB in total. The AI will ask about anything that is missing.
            </Typography>
            <Stack spacing={2}>
              {uploadSlots.map(({ file, label, kind }) => (
                <TextField
                  key={file}
                  type="file"
                  name={file}
                  label={`${label} (${kind})`}
                  size="small"
                  slotProps={{ htmlInput: { accept: `.${kind.toLowerCase()}` }, inputLabel: { shrink: true } }}
                />
              ))}
            </Stack>
          </div>

          {error && <Alert severity="error">{error}</Alert>}
          <div>
            <Button type="submit" variant="contained" size="large" disabled={isSaving}>
              {isSaving ? "Saving…" : "Add request"}
            </Button>
          </div>
          <Typography variant="body2" sx={{ color: "text.secondary" }}>
            This demo allows {maxNewRequestsPerHour} new requests and {maxAiRunsPerHour} AI runs an hour, for all
            visitors together.
          </Typography>
        </Stack>
      </CardContent>
    </Card>
  );
}
