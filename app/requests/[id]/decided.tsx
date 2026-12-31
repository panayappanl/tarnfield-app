"use client";

// Step 4: the decision that was made, and saving a copy in the stand-in policy system.

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import NextLink from "@/app/ui/link";
import { HandOver } from "@/app/ui/person-switch";
import { choiceLabels, formatDate } from "@/lib/format";
import { people } from "@/lib/people";
import type { RequestPageData, SavedDecision } from "@/lib/request-page";

export function SavedDecisions({ decisions }: { decisions: SavedDecision[] }) {
  return decisions.map(({ id, choice, aiSuggestion, reason, name, role, date }) => (
    <div key={id}>
      <Typography variant="h2">
        {choice === "refer" ? "Referred to the senior" : `Decision: ${choiceLabels[choice]}`}
      </Typography>
      <Typography variant="body2" sx={{ color: "text.secondary" }}>
        {name}, {people.find((person) => person.role === role)?.title}, {formatDate(date)}
      </Typography>
      <Typography sx={{ mt: 1, whiteSpace: "pre-wrap" }}>{reason}</Typography>
      {choice !== aiSuggestion && (
        <Typography variant="body2" sx={{ mt: 1, color: "text.secondary" }}>
          Different from the AI suggestion, which was {choiceLabels[aiSuggestion]}.
        </Typography>
      )}
    </div>
  ));
}

type DecidedProps = { request: RequestPageData; canSave: boolean; isBusy: boolean; onSave: () => void };

export function Decided({ request, canSave, isBusy, onSave }: DecidedProps) {
  const { id, decisions, policyCopy } = request;

  return (
    <Stack spacing={3}>
      <SavedDecisions decisions={decisions} />

      {policyCopy && (
        <>
          <Alert severity="success">
            All done. {policyCopy.name} saved the details in the stand-in policy system.
          </Alert>
          <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1 }}>
            <Button variant="contained" component={NextLink} href={`/requests/${id}/history`}>
              See everything that happened
            </Button>
            <Button component={NextLink} href="/policy-system">
              See the saved copy
            </Button>
          </Stack>
        </>
      )}

      {!policyCopy && canSave && (
        <div>
          <Typography sx={{ mb: 2 }}>
            Last step: save the checked details in the policy system. It is a stand-in, not a real system.
          </Typography>
          <Button variant="contained" size="large" onClick={onSave} disabled={isBusy}>
            Save to policy system
          </Button>
        </div>
      )}
      {!policyCopy && !canSave && <HandOver to="meera" text="Last step: Meera saves the details in the policy system." />}
    </Stack>
  );
}
