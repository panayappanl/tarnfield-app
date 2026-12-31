"use client";

// Shows which agent is working, by asking the server every second and a half.

import LinearProgress from "@mui/material/LinearProgress";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemText from "@mui/material/ListItemText";
import Typography from "@mui/material/Typography";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { AgentName } from "@/lib/agents/run";
import type { Progress } from "@/lib/request-page";

const steps: { agent: AgentName; text: string }[] = [
  { agent: "reader", text: "Reading the papers" },
  { agent: "checker", text: "Looking for missing details" },
  { agent: "rules", text: "Checking the company rules" },
  { agent: "adviser", text: "Writing a suggestion, if nothing is missing" },
];

// isWaiting is true if this page started the run, so it updates by itself at the end.
export function AgentProgress({ requestId, isWaiting }: { requestId: number; isWaiting: boolean }) {
  const router = useRouter();
  const [agent, setAgent] = useState<AgentName | null>(null);

  useEffect(() => {
    const timer = setInterval(async () => {
      try {
        const response = await fetch(`/requests/${requestId}/progress`);
        if (!response.ok) return;
        const progress: Progress = await response.json();
        if (progress.status === "reading" && !progress.isStuck) setAgent(progress.agent);
        else if (!isWaiting) router.refresh();
      } catch {
        // A missed update is fine. The next one comes soon.
      }
    }, 1500);
    return () => clearInterval(timer);
  }, [requestId, isWaiting, router]);

  const current = steps.findIndex((step) => step.agent === agent);

  return (
    <div role="status">
      <Typography variant="h2" gutterBottom>
        AI is working
      </Typography>
      <Typography sx={{ color: "text.secondary" }}>
        This often takes less than a minute, but can take up to 5.
      </Typography>
      <LinearProgress aria-label="AI is working" sx={{ my: 2 }} />
      <List dense disablePadding>
        {steps.map(({ agent, text }, index) => {
          const state = index < current ? "Done" : index === current ? "Working…" : "Waiting";
          return (
            <ListItem key={agent} disableGutters secondaryAction={state}>
              <ListItemText
                primary={text}
                slotProps={{ primary: { sx: { fontWeight: index === current ? 500 : 400 } } }}
              />
            </ListItem>
          );
        })}
      </List>
    </div>
  );
}
