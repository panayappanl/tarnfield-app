// Adds a new request by hand, as if a broker had emailed it.

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import Button from "@mui/material/Button";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import type { Metadata } from "next";
import { Suspense } from "react";
import NextLink from "@/app/ui/link";
import { HandOver } from "@/app/ui/person-switch";
import { permissions } from "@/lib/people";
import { getCurrentPerson } from "@/lib/session";
import { NewRequestForm } from "./new-request-form";

export const metadata: Metadata = { title: "New request - Tarnfield Submissions" };

async function NewRequest() {
  const { role } = await getCurrentPerson();
  if (!permissions[role].includes("add request")) {
    return <HandOver to="meera" text="Your role can only read requests, not add them." />;
  }
  return <NewRequestForm />;
}

export default function NewRequestPage() {
  return (
    <>
      <Button component={NextLink} href="/" startIcon={<ArrowBackIcon />} sx={{ mb: 2 }}>
        All requests
      </Button>
      <Typography variant="h1" gutterBottom>
        New request
      </Typography>
      <Typography sx={{ color: "text.secondary", mb: 3 }}>
        This adds a request to the stand-in inbox, as if a broker had emailed it. Use made-up papers only.
      </Typography>
      <Suspense fallback={<Skeleton variant="rounded" height={500} />}>
        <NewRequest />
      </Suspense>
    </>
  );
}
