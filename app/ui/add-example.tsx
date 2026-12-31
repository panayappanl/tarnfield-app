"use client";

// Adds a new copy of the Delmar example and opens it. Old requests are never changed.

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import { useState, useTransition } from "react";
import { addExampleAction } from "@/app/actions";

export function AddExample({ isFirst }: { isFirst: boolean }) {
  const [isAdding, startAdding] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function add() {
    setError(null);
    startAdding(async () => {
      try {
        // If it works, the server opens the new request and nothing comes back.
        const result = await addExampleAction();
        if (result?.error) setError(result.error);
      } catch {
        setError("The server did not answer. Check your connection and try again.");
      }
    });
  }

  return (
    <Stack spacing={2} sx={{ alignItems: "center" }}>
      <Button variant={isFirst ? "contained" : "text"} onClick={add} disabled={isAdding}>
        {isAdding ? "Adding…" : isFirst ? "Add the example request" : "Try the example again from the start"}
      </Button>
      {error && <Alert severity="error">{error}</Alert>}
    </Stack>
  );
}
