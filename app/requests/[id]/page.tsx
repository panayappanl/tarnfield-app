// The page for one request: what to do now, and below it the details and papers.

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import Button from "@mui/material/Button";
import Skeleton from "@mui/material/Skeleton";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import NextLink from "@/app/ui/link";
import { getRequestPage, parseId } from "@/lib/request-page";
import { getCurrentPerson } from "@/lib/session";
import { RequestView } from "./request-view";

// The agents may take a while, so the server allows up to 300 seconds.
export const maxDuration = 300;

async function RequestContent({ params }: Pick<PageProps<"/requests/[id]">, "params">) {
  const id = parseId((await params).id);
  const [person, request] = await Promise.all([getCurrentPerson(), id === null ? null : getRequestPage(id)]);
  if (!request) notFound();
  return <RequestView request={request} role={person.role} />;
}

export default function RequestPage({ params }: PageProps<"/requests/[id]">) {
  return (
    <>
      <Button component={NextLink} href="/" startIcon={<ArrowBackIcon />} sx={{ mb: 2 }}>
        All requests
      </Button>
      <Suspense fallback={<Skeleton variant="rounded" height={320} />}>
        <RequestContent params={params} />
      </Suspense>
    </>
  );
}
