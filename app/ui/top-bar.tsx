// The bar at the top of every page.

import AppBar from "@mui/material/AppBar";
import Button from "@mui/material/Button";
import Skeleton from "@mui/material/Skeleton";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import { Suspense } from "react";
import { permissions } from "@/lib/people";
import { getCurrentPerson } from "@/lib/session";
import NextLink from "./link";
import { PersonSwitch } from "./person-switch";

async function CurrentPerson() {
  const person = await getCurrentPerson();
  return (
    <>
      {permissions[person.role].includes("see all history") && (
        <Button component={NextLink} href="/history">
          All decisions
        </Button>
      )}
      <PersonSwitch currentId={person.id} />
    </>
  );
}

export function TopBar() {
  return (
    <AppBar
      position="static"
      color="inherit"
      elevation={0}
      sx={{ borderBottom: 1, borderColor: "divider", displayPrint: "none" }}
    >
      <Toolbar sx={{ flexWrap: "wrap", columnGap: 1, rowGap: 1, py: 1 }}>
        <Typography
          component={NextLink}
          href="/"
          variant="h6"
          sx={{ color: "primary.main", textDecoration: "none", mr: "auto" }}
        >
          Tarnfield
        </Typography>
        <Button component={NextLink} href="/">
          Requests
        </Button>
        <Button component={NextLink} href="/policy-system">
          Policy system (stand-in)
        </Button>
        {/* The person is only known per visit, so this part loads on its own. */}
        <Suspense fallback={<Skeleton variant="rounded" width={210} height={40} />}>
          <CurrentPerson />
        </Suspense>
      </Toolbar>
    </AppBar>
  );
}
