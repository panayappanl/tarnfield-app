"use client";

// Shown when a page cannot load, for example when the database cannot be reached.

import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import Button from "@mui/material/Button";

export default function PageError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <Alert
      severity="error"
      action={
        <Button color="inherit" onClick={() => retry()}>
          Try again
        </Button>
      }
    >
      <AlertTitle>This page could not be loaded</AlertTitle>
      The database may be busy or offline. Nothing was changed.
    </Alert>
  );
}
