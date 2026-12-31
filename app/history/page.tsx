// All requests with their AI suggestion and human decision. Only compliance can open it.

import Alert from "@mui/material/Alert";
import Card from "@mui/material/Card";
import Link from "@mui/material/Link";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import type { Metadata } from "next";
import { Suspense } from "react";
import NextLink from "@/app/ui/link";
import { PrintButton } from "@/app/ui/print-button";
import { StatusChip } from "@/app/ui/status-chip";
import { choiceLabels, formatDateTime } from "@/lib/format";
import { getAllRequests, type RequestSummary } from "@/lib/history-page";
import { people, permissions } from "@/lib/people";
import { getCurrentPerson } from "@/lib/session";

export const metadata: Metadata = { title: "All decisions - Tarnfield Submissions" };

function RequestRow({ request }: { request: RequestSummary }) {
  const { id, broker, company, subject, status, receivedAt, suggestion } = request;
  const { choice, reason, personName, personRole, decidedAt } = request;
  return (
    <TableRow sx={{ verticalAlign: "top", breakInside: "avoid" }}>
      <TableCell>
        <Link component={NextLink} href={`/requests/${id}/history`}>
          {company ?? subject}
        </Link>
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          Request {id}, from {broker}, {formatDateTime(receivedAt)}
        </Typography>
      </TableCell>
      <TableCell>
        <StatusChip status={status} />
      </TableCell>
      <TableCell>{suggestion ? choiceLabels[suggestion] : "None yet"}</TableCell>
      <TableCell>
        {choice && decidedAt ? (
          <>
            <strong>{choice === "refer" ? "Referred to the senior" : choiceLabels[choice]}</strong>
            <Typography variant="body2" sx={{ color: "text.secondary" }}>
              {personName}, {people.find(({ role }) => role === personRole)?.title}, {formatDateTime(decidedAt)}
            </Typography>
            <Typography variant="body2">{reason}</Typography>
          </>
        ) : (
          "None yet"
        )}
      </TableCell>
    </TableRow>
  );
}

async function AllRequests() {
  const { role } = await getCurrentPerson();
  if (!permissions[role].includes("see all history")) {
    return (
      <Alert severity="info">
        Only compliance can see this page. You can still open the history of each request.
      </Alert>
    );
  }

  const requests = await getAllRequests();
  if (requests.length === 0) return <Alert severity="info">There are no requests yet.</Alert>;
  return (
    <Stack spacing={2} sx={{ alignItems: "flex-start" }}>
      <PrintButton />
      <TableContainer component={Card}>
        <Table>
          <TableHead>
            <TableRow>
              {["Request", "Status", "AI suggestion", "Person's decision"].map((title) => (
                <TableCell key={title}>{title}</TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {requests.map((request) => (
              <RequestRow key={request.id} request={request} />
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Stack>
  );
}

export default function AllRequestsPage() {
  return (
    <>
      <Typography variant="h1" gutterBottom>
        All decisions
      </Typography>
      <Typography sx={{ color: "text.secondary", mb: 3 }}>
        What the AI suggested and what a person decided. Open one to see every step.
      </Typography>
      <Suspense fallback={<Skeleton variant="rounded" height={200} />}>
        <AllRequests />
      </Suspense>
    </>
  );
}
