// Every company rule with its result and the detail it used.

import Chip, { type ChipProps } from "@mui/material/Chip";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemText from "@mui/material/ListItemText";
import type { RuleResult } from "@/lib/agents/rules";

const outcomes: Record<RuleResult["outcome"], { label: string; color: ChipProps["color"] }> = {
  pass: { label: "Pass", color: "success" },
  refer: { label: "Refer", color: "warning" },
  decline: { label: "Decline", color: "error" },
  "ask-broker": { label: "Ask broker", color: "default" },
};

export function RuleList({ rules }: { rules: RuleResult[] }) {
  return (
    <List disablePadding>
      {rules.map(({ id, title, outcome, detail }) => (
        <ListItem key={id} divider disableGutters sx={{ gap: 2, breakInside: "avoid" }}>
          <ListItemText primary={title} secondary={detail} />
          <Chip size="small" variant="outlined" {...outcomes[outcome]} />
        </ListItem>
      ))}
    </List>
  );
}
