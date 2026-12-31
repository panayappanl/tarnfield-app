// The home page: the requests from brokers. The ones waiting for you come first.

import AddIcon from "@mui/icons-material/Add";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { Suspense } from "react";
import { getInbox, type InboxRequest } from "@/lib/inbox";
import { permissions } from "@/lib/people";
import { getCurrentPerson } from "@/lib/session";
import { isYourTurn } from "@/lib/status";
import { AddExample } from "./ui/add-example";
import NextLink from "./ui/link";
import { HandOver } from "./ui/person-switch";
import { StatusChip } from "./ui/status-chip";

function formatWaiting(minutes: number) {
  const format = (count: number, unit: string) => `${count} ${unit}${count === 1 ? "" : "s"} ago`;
  if (minutes < 1) return "just now";
  if (minutes < 60) return format(minutes, "minute");
  if (minutes < 60 * 24) return format(Math.floor(minutes / 60), "hour");
  return format(Math.floor(minutes / 60 / 24), "day");
}

function RequestList({ title, requests }: { title: string; requests: InboxRequest[] }) {
  if (requests.length === 0) return null;
  return (
    <section>
      <Typography variant="h2" sx={{ mb: 1 }}>
        {title}
      </Typography>
      <Card>
        <List disablePadding>
          {requests.map(({ id, broker, company, subject, status, waitingMinutes }, index) => (
            <ListItem key={id} disablePadding divider={index < requests.length - 1}>
              <ListItemButton component={NextLink} href={`/requests/${id}`} sx={{ gap: 1.5, py: 2 }}>
                <ListItemText
                  primary={company ?? subject}
                  secondary={`From ${broker}, ${formatWaiting(waitingMinutes)}`}
                  slotProps={{ primary: { sx: { fontWeight: 500 } } }}
                />
                <StatusChip status={status} />
                <ChevronRightIcon color="action" />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
      </Card>
    </section>
  );
}

async function Requests() {
  const [{ role }, requests] = await Promise.all([getCurrentPerson(), getInbox()]);
  const canAdd = permissions[role].includes("add request");
  const yours = requests.filter(({ status, isSaved }) => isYourTurn(role, status, isSaved));
  const others = requests.filter((request) => !yours.includes(request));

  if (requests.length === 0) {
    return (
      <Card>
        <CardContent sx={{ textAlign: "center", py: 6 }}>
          <Typography variant="h2" gutterBottom>
            No requests yet
          </Typography>
          <Typography sx={{ color: "text.secondary", mb: 3 }}>
            Start with the example: Delmar Print Works, a printing company with 3 buildings.
          </Typography>
          {canAdd ? <AddExample isFirst /> : <HandOver to="meera" text="Meera adds the requests." />}
        </CardContent>
      </Card>
    );
  }

  return (
    <Stack spacing={4}>
      <RequestList title="Your turn" requests={yours} />
      <RequestList title={yours.length > 0 ? "Other requests" : "Nothing is waiting for you"} requests={others} />
      {canAdd && (
        <Stack direction="row" sx={{ flexWrap: "wrap", justifyContent: "center", alignItems: "flex-start", gap: 1 }}>
          <AddExample isFirst={false} />
          <Button component={NextLink} href="/new" startIcon={<AddIcon />}>
            Add your own request
          </Button>
        </Stack>
      )}
    </Stack>
  );
}

export default function HomePage() {
  return (
    <>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h1" gutterBottom>
          Insurance requests
        </Typography>
        <Typography sx={{ color: "text.secondary" }}>
          Brokers ask Tarnfield to insure a business. AI reads the papers, and a person decides. This is a stand-in
          inbox, not a real mailbox.
        </Typography>
      </Box>
      <Suspense fallback={<Skeleton variant="rounded" height={90} />}>
        <Requests />
      </Suspense>
    </>
  );
}
