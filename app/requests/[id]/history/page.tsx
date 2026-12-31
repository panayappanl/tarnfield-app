// The full history of one request, oldest first. Everyone can read it.

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import PersonIcon from "@mui/icons-material/Person";
import SettingsIcon from "@mui/icons-material/Settings";
import Accordion from "@mui/material/Accordion";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import Button from "@mui/material/Button";
import Chip, { type ChipProps } from "@mui/material/Chip";
import Paper from "@mui/material/Paper";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import NextLink from "@/app/ui/link";
import { PrintButton } from "@/app/ui/print-button";
import { StatusChip } from "@/app/ui/status-chip";
import { choiceLabels, formatDateTime } from "@/lib/format";
import { getRequestHistory, type DoneBy, type Step } from "@/lib/history-page";
import { parseId } from "@/lib/request-page";
import { StepContent } from "./step-content";

export const metadata: Metadata = { title: "Request history - Tarnfield Submissions" };

const doneBy: Record<DoneBy, Pick<ChipProps, "label" | "color" | "icon">> = {
  ai: { label: "AI", color: "primary", icon: <AutoAwesomeIcon /> },
  person: { label: "Person", color: "warning", icon: <PersonIcon /> },
  app: { label: "App, no AI", color: "default", icon: <SettingsIcon /> },
};

// The result of a step in a few words, so most steps do not have to be opened.
function getResult(step: Step) {
  if (step.kind === "decision") return choiceLabels[step.choice];
  if (step.kind === "suggestion") return choiceLabels[step.advice.suggestion];
  if (step.kind !== "problems") return null;
  const count = step.problems.length;
  return count === 0 ? "nothing missing" : `${count} missing or conflicting`;
}

// Printing opens every step, so the paper copy is complete.
const openInPrint = {
  "@media print": {
    "& .MuiCollapse-root": { height: "auto !important", visibility: "visible !important" },
    "& .MuiAccordionSummary-expandIconWrapper": { display: "none" },
  },
};

function StepRow({ step, requestId }: { step: Step; requestId: number }) {
  const result = getResult(step);
  const heading = (
    <Stack direction={{ xs: "column", sm: "row" }} sx={{ gap: { xs: 1, sm: 2 }, alignItems: { sm: "center" } }}>
      <Chip size="small" variant="outlined" {...doneBy[step.doneBy]} sx={{ width: 110, flexShrink: 0 }} />
      <div>
        <Typography component="div" sx={{ fontWeight: 500, "&::first-letter": { textTransform: "uppercase" } }}>
          {step.title}
          {result && `: ${result}`}
        </Typography>
        <Typography variant="body2" sx={{ color: "text.secondary", "&::first-letter": { textTransform: "uppercase" } }}>
          {step.name}
          {step.model && `, using ${step.model}`}, <time dateTime={step.time}>{formatDateTime(step.time)}</time>
        </Typography>
      </div>
    </Stack>
  );

  // Nothing more to show, so there is nothing to open.
  if (step.kind === "note" && !step.text) {
    return (
      <Paper variant="outlined" square sx={{ px: 2, py: 1.5 }}>
        {heading}
      </Paper>
    );
  }
  return (
    <Accordion variant="outlined" disableGutters>
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>{heading}</AccordionSummary>
      <AccordionDetails>
        <StepContent step={step} requestId={requestId} />
      </AccordionDetails>
    </Accordion>
  );
}

async function History({ params }: Pick<PageProps<"/requests/[id]/history">, "params">) {
  const id = parseId((await params).id);
  const request = id === null ? null : await getRequestHistory(id);
  if (!request) notFound();

  return (
    <Stack spacing={3}>
      <div>
        <Button
          component={NextLink}
          href={`/requests/${request.id}`}
          startIcon={<ArrowBackIcon />}
          sx={{ mb: 2, displayPrint: "none" }}
        >
          Back to request
        </Button>
        <Stack direction="row" sx={{ flexWrap: "wrap", alignItems: "center", gap: 1.5 }}>
          <Typography variant="h1">History of {request.company ?? request.subject}</Typography>
          <StatusChip status={request.status} />
        </Stack>
        <Typography sx={{ color: "text.secondary" }}>
          Request {request.id}, sent by {request.broker}. Click a step to see what was used and why.
        </Typography>
      </div>
      <Stack sx={openInPrint}>
        {request.steps.map((step) => (
          <StepRow key={step.id} step={step} requestId={request.id} />
        ))}
      </Stack>
      <div>
        <PrintButton />
      </div>
    </Stack>
  );
}

export default function HistoryPage({ params }: PageProps<"/requests/[id]/history">) {
  return (
    <Suspense fallback={<Skeleton variant="rounded" height={320} />}>
      <History params={params} />
    </Suspense>
  );
}
