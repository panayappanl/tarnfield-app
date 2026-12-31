"use client";

// Two ways to change the person: the "View as" list, and a button that hands the work over.
// The choice is saved in a cookie on the server.

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import { startTransition, useOptimistic, useTransition } from "react";
import { choosePersonAction } from "@/app/actions";
import { people } from "@/lib/people";

export function PersonSwitch({ currentId }: { currentId: string }) {
  // Shows the new person right away, while the server saves the choice.
  const [shownId, setShownId] = useOptimistic(currentId);

  function choose(id: string) {
    startTransition(async () => {
      setShownId(id);
      await choosePersonAction(id);
    });
  }

  return (
    <TextField
      select
      size="small"
      id="person"
      label="View as"
      value={shownId}
      onChange={(event) => choose(event.target.value)}
      sx={{ minWidth: 210 }}
    >
      {people.map(({ id, name, title }) => (
        <MenuItem key={id} value={id}>
          {name}, {title}
        </MenuItem>
      ))}
    </TextField>
  );
}

// Says whose turn it is, and lets a visitor of the demo continue as that person.
export function HandOver({ to, text }: { to: "meera" | "priya" | "david"; text: string }) {
  const [isSwitching, startSwitch] = useTransition();
  const person = people.find(({ id }) => id === to);

  return (
    <Alert
      severity="info"
      action={
        <Button
          color="inherit"
          size="small"
          disabled={isSwitching}
          onClick={() => startSwitch(() => choosePersonAction(to))}
          sx={{ whiteSpace: "nowrap" }}
        >
          Continue as {person?.name}
        </Button>
      }
    >
      {text}
    </Alert>
  );
}
