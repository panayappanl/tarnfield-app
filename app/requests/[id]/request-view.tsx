"use client";

// Puts the request page together and runs the actions.
// The card on the left shows only the next thing to do. The details and papers are on the right.
// On a small screen they are below each other.

import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import Step from "@mui/material/Step";
import StepLabel from "@mui/material/StepLabel";
import Stepper from "@mui/material/Stepper";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import { useState, useTransition } from "react";
import {
  addDemoReplyAction,
  correctDetailAction,
  decideAction,
  runAgentsAction,
  sendBrokerEmailAction,
  sendToPolicySystemAction,
  type ActionResult,
} from "@/app/actions";
import NextLink from "@/app/ui/link";
import { HandOver } from "@/app/ui/person-switch";
import { RuleList } from "@/app/ui/rule-list";
import { StatusChip } from "@/app/ui/status-chip";
import { permissions, type Role } from "@/lib/people";
import type { RequestPageData } from "@/lib/request-page";
import { AgentProgress } from "./agent-progress";
import { BrokerEmail } from "./broker-email";
import { Decided } from "./decided";
import { DecisionForm } from "./decision-form";
import { Details } from "./details";
import { Papers } from "./papers";
import { SourceDrawer, type Selected } from "./source-drawer";

const steps = ["AI reads the papers", "Ask for missing details", "A person decides", "Save the record"];

// Which step the request is at. 4 means every step is done.
function getStep({ status, emails, policyCopy }: RequestPageData) {
  if (status === "waiting for broker") return 1;
  if (status === "ready for decision" || status === "with senior") return 2;
  if (status === "decided") return policyCopy ? 4 : 3;
  return emails.length > 1 ? 1 : 0; // after a reply, the papers are read again
}

type Action = () => Promise<ActionResult>;
type TabName = "details" | "papers" | "rules";

export function RequestView({ request, role }: { request: RequestPageData; role: Role }) {
  const { id, status, runId, details } = request;
  const allowed = permissions[role];
  const [tab, setTab] = useState<TabName>("details");
  const [selected, setSelected] = useState<Selected | null>(null); // what the side panel shows
  const [isWorking, startWork] = useTransition();
  const [usesAgents, setUsesAgents] = useState(false);
  const [failed, setFailed] = useState<{ message: string; retry: () => void } | null>(null);

  // Runs an action on the server. If it fails, "Try again" runs the same action.
  function run(action: Action, options: { agents: boolean }) {
    setFailed(null);
    setUsesAgents(options.agents);
    startWork(async () => {
      let message: string | null;
      try {
        message = (await action()).error;
      } catch {
        message = "The server did not answer. Check your connection and try again.";
      }
      if (message) setFailed({ message, retry: () => run(action, options) });
    });
  }

  const prepare = () => run(() => runAgentsAction(id), { agents: true });

  const agentsWorking = (isWorking && usesAgents) || (status === "reading" && !request.isStuck);
  const isBusy = isWorking || agentsWorking;
  const canCorrect =
    allowed.includes("correct details") &&
    !request.unreadReply && // AI must read the reply first
    ["waiting for broker", "ready for decision", "with senior"].includes(status);
  const runError =
    status === "failed"
      ? (request.error ?? "Something went wrong.")
      : request.isStuck
        ? "The agents stopped before they were finished."
        : null;
  const error = failed?.message ?? runError;
  const canRetry = failed !== null || allowed.includes("run agents");

  function showNextStep() {
    if (agentsWorking) return <AgentProgress requestId={id} isWaiting={isWorking} />;

    if (status === "new") {
      return (
        <>
          <Typography variant="h2" gutterBottom>
            Let AI read the papers
          </Typography>
          <Typography sx={{ mb: 2 }}>
            AI reads the email and the attached papers, looks for missing details and checks the company rules. It takes
            about a minute.
          </Typography>
          {allowed.includes("run agents") ? (
            <Button variant="contained" size="large" onClick={prepare} disabled={isBusy}>
              Prepare with AI
            </Button>
          ) : (
            <HandOver to="meera" text="Meera, the assistant, does this step." />
          )}
        </>
      );
    }

    if (status === "waiting for broker" && request.draft) {
      return (
        <BrokerEmail
          key={runId} // a new run starts with its own draft
          request={request}
          draft={request.draft}
          canSend={allowed.includes("email broker")}
          isBusy={isBusy}
          onSend={(email) => run(() => sendBrokerEmailAction(id, email), { agents: false })}
          onAddReply={() => run(() => addDemoReplyAction(id), { agents: false })}
          onReadReply={prepare}
        />
      );
    }

    if ((status === "ready for decision" || status === "with senior") && request.advice && runId !== null) {
      return (
        <DecisionForm
          key={`${runId} ${status} ${role}`} // a new suggestion, step or person starts with an empty form
          advice={request.advice}
          decisions={request.decisions}
          isWithSenior={status === "with senior"}
          role={role}
          isBusy={isBusy}
          onDecide={(choice, reason) => run(() => decideAction(id, runId, { choice, reason }), { agents: false })}
        />
      );
    }

    if (status === "decided" && runId !== null) {
      return (
        <Decided
          request={request}
          canSave={allowed.includes("send to policy system")}
          isBusy={isBusy}
          onSave={() => run(() => sendToPolicySystemAction(id, runId), { agents: false })}
        />
      );
    }
    return null;
  }

  const nextStep = showNextStep();
  const shownTab = details ? tab : "papers"; // before AI has read them, there are only papers

  return (
    <Stack spacing={3}>
      <div>
        <Stack direction="row" sx={{ flexWrap: "wrap", alignItems: "center", gap: 1.5 }}>
          <Typography variant="h1">{request.company ?? request.subject}</Typography>
          <StatusChip status={status} />
          <Button component={NextLink} href={`/requests/${id}/history`} sx={{ ml: { sm: "auto" } }}>
            See full history
          </Button>
        </Stack>
        <Typography sx={{ color: "text.secondary" }}>Sent by {request.broker}</Typography>
      </div>

      <Stepper activeStep={getStep(request)} alternativeLabel>
        {steps.map((label) => (
          <Step key={label}>
            <StepLabel>{label}</StepLabel>
          </Step>
        ))}
      </Stepper>

      {!isBusy && error && (
        <Alert
          severity="error"
          action={
            canRetry && (
              <Button color="inherit" onClick={failed?.retry ?? prepare}>
                Try again
              </Button>
            )
          }
        >
          <AlertTitle>{failed ? "This did not work" : "The agents could not finish"}</AlertTitle>
          {error}
        </Alert>
      )}

      <Box
        sx={{
          display: "grid",
          gap: 3,
          alignItems: "start",
          gridTemplateColumns: { xs: "minmax(0, 1fr)", md: nextStep ? "minmax(0, 5fr) minmax(0, 7fr)" : "minmax(0, 1fr)" },
        }}
      >
        {nextStep && (
          <Card component="section" aria-label="Next step">
            <CardContent sx={{ p: { xs: 2, sm: 3 } }}>{nextStep}</CardContent>
          </Card>
        )}

        <Card component="section" aria-label="Details and papers">
          <Tabs
            value={shownTab}
            onChange={(_, value: TabName) => setTab(value)}
            variant="scrollable"
            aria-label="Details and papers"
            sx={{ borderBottom: 1, borderColor: "divider" }}
          >
            {details && <Tab value="details" label="Details" id="tab-details" aria-controls="panel" />}
            <Tab value="papers" label="Email and papers" id="tab-papers" aria-controls="panel" />
            {request.rules.length > 0 && <Tab value="rules" label="Company rules" id="tab-rules" aria-controls="panel" />}
          </Tabs>
          <CardContent id="panel" role="tabpanel" aria-labelledby={`tab-${shownTab}`} sx={{ p: { xs: 2, sm: 3 } }}>
            {shownTab === "details" && details && <Details details={details} onSelect={setSelected} />}
            {shownTab === "papers" && <Papers request={request} onSelect={setSelected} />}
            {shownTab === "rules" && (
              <>
                <Typography variant="body2" sx={{ color: "text.secondary" }}>
                  The app checks every rule. AI only matches the type of business.
                </Typography>
                <RuleList rules={request.rules} />
              </>
            )}
          </CardContent>
        </Card>
      </Box>

      <SourceDrawer
        request={request}
        selected={selected}
        canCorrect={canCorrect && !isBusy}
        onClose={() => setSelected(null)}
        onCorrect={(input) => {
          setSelected(null);
          run(() => correctDetailAction(id, input), { agents: true });
        }}
      />
    </Stack>
  );
}
