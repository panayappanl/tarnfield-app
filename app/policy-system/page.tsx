// The stand-in policy system: every copy of checked details that was sent. Everyone can read it.

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardActions from "@mui/material/CardActions";
import CardContent from "@mui/material/CardContent";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemText from "@mui/material/ListItemText";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { Metadata } from "next";
import { Suspense } from "react";
import NextLink from "@/app/ui/link";
import { formatDate, formatDateTime, formatDollars } from "@/lib/format";
import { getPolicyRecords, type PolicyRecord } from "@/lib/policy-system";

export const metadata: Metadata = { title: "Stand-in policy system - Tarnfield Submissions" };

const showDate = (date: string | null) => (date ? formatDate(date) : "Not given");
const showMoney = (amount: number | null) => (amount === null ? "Not given" : formatDollars(amount));

function RecordCard({ record }: { record: PolicyRecord }) {
  const { requestId, details, sentBy, sentAt } = record;
  const facts = [
    ["Business", details.businessType ?? "Not given"],
    ["Start date", showDate(details.startDate)],
    ["Total value", showMoney(details.totalValue)],
    ["Past claims", details.claimCount ?? "Not given"],
  ];

  return (
    <Card>
      <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
        <Typography variant="h2">{details.companyName}</Typography>
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          Saved by {sentBy} on {formatDateTime(sentAt)}
        </Typography>

        <Stack direction="row" sx={{ flexWrap: "wrap", columnGap: 5, rowGap: 2, my: 3 }}>
          {facts.map(([label, value]) => (
            <div key={label}>
              <Typography variant="body2" sx={{ color: "text.secondary" }}>
                {label}
              </Typography>
              <Typography>{value}</Typography>
            </div>
          ))}
        </Stack>

        <Typography variant="h3">Buildings</Typography>
        <List dense disablePadding>
          {details.buildings.map(({ address, value, yearBuilt }, index) => (
            <ListItem key={index} disableGutters>
              <ListItemText primary={address} secondary={`${showMoney(value)}, built in ${yearBuilt}`} />
            </ListItem>
          ))}
        </List>

        {details.claims.length > 0 && (
          <>
            <Typography variant="h3" sx={{ mt: 2 }}>
              Past claims
            </Typography>
            <List dense disablePadding>
              {details.claims.map(({ date, type, amount }, index) => (
                <ListItem key={index} disableGutters>
                  <ListItemText
                    primary={type ?? "Type not given"}
                    secondary={`${showMoney(amount)}, ${showDate(date)}`}
                  />
                </ListItem>
              ))}
            </List>
          </>
        )}
      </CardContent>
      <CardActions>
        <Button component={NextLink} href={`/requests/${requestId}`}>
          Open the request
        </Button>
      </CardActions>
    </Card>
  );
}

async function Records() {
  const records = await getPolicyRecords();
  if (records.length === 0) {
    return <Alert severity="info">Nothing is saved yet. Saving is the last step of a request.</Alert>;
  }
  return (
    <Stack spacing={2}>
      {records.map((record) => (
        <RecordCard key={record.id} record={record} />
      ))}
    </Stack>
  );
}

export default function PolicySystemPage() {
  return (
    <>
      <Typography variant="h1" gutterBottom>
        Stand-in policy system
      </Typography>
      <Typography sx={{ color: "text.secondary", mb: 3 }}>
        This stands in for Tarnfield&apos;s real policy system. It only shows copies saved in this demo.
      </Typography>
      <Suspense fallback={<Skeleton variant="rounded" height={200} />}>
        <Records />
      </Suspense>
    </>
  );
}
