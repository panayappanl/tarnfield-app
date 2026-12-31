"use client";

// Step 3: the AI suggestion, then the person's own decision.
// This only shows or hides the form. The server checks the role again in lib/requests.ts.

import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import Accordion from "@mui/material/Accordion";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import { useState } from "react";
import { HandOver } from "@/app/ui/person-switch";
import type { Suggestion } from "@/data/company-rules";
import type { Advice } from "@/lib/agents/adviser";
import { choiceLabels, paperLabels } from "@/lib/format";
import { permissions, type Role } from "@/lib/people";
import type { SavedDecision } from "@/lib/request-page";
import { SavedDecisions } from "./decided";

const choices: { value: Suggestion; meaning: string }[] = [
  { value: "quote", meaning: "Yes, make an offer" },
  { value: "decline", meaning: "No, do not insure" },
  { value: "refer", meaning: "Ask the senior" },
];

type DecisionFormProps = {
  advice: Advice;
  decisions: SavedDecision[];
  isWithSenior: boolean;
  role: Role;
  isBusy: boolean;
  onDecide: (choice: Suggestion, reason: string) => void;
};

export function DecisionForm({ advice, decisions, isWithSenior, role, isBusy, onDecide }: DecisionFormProps) {
  const { suggestion, summary, reasons } = advice;
  const [choice, setChoice] = useState<Suggestion | null>(null); // nothing is selected at first
  const [reason, setReason] = useState("");
  const canDecide = permissions[role].includes("decide") && (!isWithSenior || role === "senior");

  return (
    <Stack spacing={3}>
      <div>
        <Alert severity="info" icon={<AutoAwesomeIcon />}>
          <AlertTitle>AI suggestion: {choiceLabels[suggestion]}</AlertTitle>
          {summary}
        </Alert>
        <Accordion variant="outlined" disableGutters>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>Why does AI suggest this?</AccordionSummary>
          <AccordionDetails>
            <Stack component="ul" spacing={1} sx={{ m: 0, pl: 2.5 }}>
              {reasons.map(({ ruleId, text, sources }) => (
                <li key={ruleId}>
                  {text}
                  {sources.length > 0 && (
                    <Typography variant="body2" sx={{ color: "text.secondary" }}>
                      Source: {sources.map((source) => paperLabels[source]).join(", ")}
                    </Typography>
                  )}
                </li>
              ))}
            </Stack>
          </AccordionDetails>
        </Accordion>
      </div>

      <SavedDecisions decisions={decisions} />

      {!canDecide &&
        (isWithSenior ? (
          <HandOver to="david" text="This is with David. Only the senior underwriter can decide." />
        ) : (
          <HandOver to="priya" text="AI only suggests. Priya, the underwriter, makes the decision." />
        ))}

      {canDecide && (
        <Stack
          component="form"
          spacing={2}
          onSubmit={(event) => {
            event.preventDefault();
            if (choice) onDecide(choice, reason);
          }}
        >
          <Typography variant="h2" id="decision-title">
            Your decision
          </Typography>
          <ToggleButtonGroup
            exclusive
            fullWidth
            color="primary"
            aria-labelledby="decision-title"
            value={choice}
            onChange={(_, value: Suggestion | null) => setChoice(value)}
            disabled={isBusy}
          >
            {choices.map(({ value, meaning }) => (
              <ToggleButton
                key={value}
                value={value}
                disabled={isBusy || (value === "refer" && isWithSenior)}
                sx={{ flexDirection: "column", textTransform: "none" }}
              >
                <strong>{choiceLabels[value]}</strong>
                <span>{meaning}</span>
              </ToggleButton>
            ))}
          </ToggleButtonGroup>

          {choice && (
            <>
              <TextField
                label={choice === suggestion ? "Your reason" : `Why ${choiceLabels[choice]}, and not ${choiceLabels[suggestion]}?`}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                required
                fullWidth
                multiline
                minRows={2}
              />
              <div>
                <Button type="submit" variant="contained" size="large" disabled={isBusy || reason.trim() === ""}>
                  {choice === "refer" ? "Send to the senior" : "Save decision"}
                </Button>
              </div>
            </>
          )}
        </Stack>
      )}
    </Stack>
  );
}
