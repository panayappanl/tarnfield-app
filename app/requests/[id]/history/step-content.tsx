// What happened in one step of the history.

import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";
import { RuleList } from "@/app/ui/rule-list";
import type { BrokerEmail } from "@/lib/agents/checker";
import { choiceLabels, paperLabels } from "@/lib/format";
import type { DetailLine, Step } from "@/lib/history-page";

function SmallText({ children }: { children: ReactNode }) {
  return (
    <Typography variant="body2" sx={{ color: "text.secondary", overflowWrap: "anywhere" }}>
      {children}
    </Typography>
  );
}

function Email({ email }: { email: BrokerEmail }) {
  return (
    <Box sx={{ border: 1, borderColor: "divider", borderRadius: 1, p: 2 }}>
      <Typography variant="h3">{email.subject}</Typography>
      <Typography sx={{ mt: 1, whiteSpace: "pre-wrap" }}>{email.message}</Typography>
    </Box>
  );
}

function DetailTable({ lines }: { lines: DetailLine[] }) {
  return (
    <Table size="small">
      <TableBody>
        {lines.map(({ label, found }) => (
          <TableRow key={label} sx={{ verticalAlign: "top", breakInside: "avoid" }}>
            <TableCell component="th" scope="row" sx={{ pl: 0, width: "35%" }}>
              {label}
            </TableCell>
            <TableCell>
              {found.length === 0 && "Not found"}
              {found.length > 1 && <strong>The papers disagree</strong>}
              {found.map(({ value, source, quote }) => (
                <div key={source}>
                  <strong>{value}</strong>
                  <SmallText>
                    {source}
                    {quote && `: “${quote}”`}
                  </SmallText>
                </div>
              ))}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function getContent(step: Step, requestId: number): ReactNode {
  switch (step.kind) {
    case "received":
      return (
        <>
          {step.email && <Email email={step.email} />}
          <Typography variant="h3">Papers attached</Typography>
          <Stack spacing={0.5} sx={{ alignItems: "flex-start" }}>
            {step.papers.map(({ id, label }) => (
              <Link key={id} href={`/requests/${requestId}/papers/${id}`}>
                {label}
              </Link>
            ))}
          </Stack>
        </>
      );

    case "details":
      return (
        <>
          <Typography>Papers used: {step.papersRead.join(", ")}.</Typography>
          <DetailTable lines={step.lines} />
          {step.usedCorrections && (
            <Typography>The app then applied the earlier corrections made by people.</Typography>
          )}
        </>
      );

    case "problems":
      return (
        <>
          {step.problems.length === 0 && <Typography>All required details are here.</Typography>}
          {step.problems.map(({ detail, building, problem, conflictingValues }) => (
            <Typography key={`${building} ${detail}`}>
              <strong>{problem === "missing" ? "Missing" : "The papers disagree"}:</strong> {detail}
              {building && `, ${building}`}
              {conflictingValues.length > 0 &&
                ` (${conflictingValues.map(({ value, file }) => `${paperLabels[file]}: ${value}`).join("; ")})`}
            </Typography>
          ))}
          {step.draft && (
            <>
              <Typography variant="h3">Draft email, not sent by AI</Typography>
              <Email email={step.draft} />
            </>
          )}
        </>
      );

    case "rules":
      return (
        <>
          <Typography>
            {step.match
              ? `Business type: ${step.match.businessType}, ${step.matchedByAi ? "matched by AI" : "chosen by a person"}. `
              : "The business type was not clear. "}
            The app checked every rule.
          </Typography>
          {step.match && step.matchedByAi && <SmallText>AI&apos;s reason for the match: {step.match.reason}</SmallText>}
          <RuleList rules={step.rules} />
        </>
      );

    case "suggestion":
      return (
        <>
          <Typography>{step.advice.summary}</Typography>
          {step.advice.reasons.map(({ ruleId, text, sources }) => (
            <div key={ruleId}>
              <Typography>{text}</Typography>
              {sources.length > 0 && (
                <SmallText>Source: {sources.map((source) => paperLabels[source]).join(", ")}</SmallText>
              )}
            </div>
          ))}
        </>
      );

    case "correction":
      return (
        <Typography>
          {step.detail}: changed from <strong>{step.oldValue}</strong> to <strong>{step.newValue}</strong>.
        </Typography>
      );

    case "email":
      return (
        <>
          <Email email={step.email} />
          {step.note && <SmallText>{step.note}</SmallText>}
        </>
      );

    case "decision":
      return (
        <>
          <Typography sx={{ whiteSpace: "pre-wrap" }}>Reason: {step.reason}</Typography>
          <SmallText>
            {step.choice === step.aiSuggestion
              ? "Same as the AI suggestion."
              : `Different from the AI suggestion, which was ${choiceLabels[step.aiSuggestion]}.`}
          </SmallText>
        </>
      );

    case "note":
      return step.text && <Typography>{step.text}</Typography>;
  }
}

export function StepContent({ step, requestId }: { step: Step; requestId: number }) {
  return <Stack spacing={2}>{getContent(step, requestId)}</Stack>;
}
