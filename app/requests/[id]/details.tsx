"use client";

// The details AI found. Click one to see where it came from, or to correct it.

import Chip from "@mui/material/Chip";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import type { ReaderResult } from "@/lib/agents/reader";
import { formatDollars } from "@/lib/format";
import { formatValue, type Selected } from "./source-drawer";

type OnSelect = (selected: Selected) => void;

// One value as a link, or a chip if it is missing or the papers disagree.
function Value({ item, onSelect, isRequired = true }: { item: Selected; onSelect: OnSelect; isRequired?: boolean }) {
  const { detail, kind, title } = item;
  if (!detail && !isRequired) return <Typography sx={{ color: "text.secondary" }}>Not given</Typography>;
  if (!detail || "conflict" in detail) {
    return (
      <Chip
        size="small"
        color={detail ? "warning" : "error"}
        label={detail ? "Papers disagree" : "Missing"}
        aria-label={`${title}: ${detail ? "papers disagree" : "missing"}`}
        onClick={() => onSelect(item)}
      />
    );
  }
  return (
    <Link component="button" type="button" align="left" variant="body1" onClick={() => onSelect(item)}>
      {formatValue(detail.value, kind)}
    </Link>
  );
}

export function Details({ details, onSelect }: { details: ReaderResult; onSelect: OnSelect }) {
  const { companyName, businessType, startDate, buildings, totalValue, claimCount, claims } = details;
  const facts: { label: string; item: Selected; isRequired?: boolean }[] = [
    { label: "Company", item: { title: "Company", detail: companyName, kind: "text", field: "companyName" } },
    { label: "Business", item: { title: "Business", detail: businessType, kind: "business", field: "businessType" } },
    { label: "Start date", item: { title: "Start date", detail: startDate, kind: "date", field: "startDate" } },
    {
      label: "Past claims",
      item: { title: "Past claims", detail: claimCount, kind: "number", field: "claimCount" },
      isRequired: claims.length === 0,
    },
  ];

  return (
    <Stack spacing={3}>
      <Typography variant="body2" sx={{ color: "text.secondary" }}>
        Click any detail to see which paper it came from.
      </Typography>

      <Stack direction="row" sx={{ flexWrap: "wrap", columnGap: 5, rowGap: 2 }}>
        {facts.map(({ label, item, isRequired }) => (
          <div key={label}>
            <Typography variant="body2" sx={{ color: "text.secondary" }}>
              {label}
            </Typography>
            <Value item={item} onSelect={onSelect} isRequired={isRequired} />
          </div>
        ))}
      </Stack>

      <div>
        <Typography variant="h3">Buildings</Typography>
        <TableContainer>
          <Table size="small" aria-label="Buildings" sx={{ "& td, & th": { px: { xs: 0.5, sm: 2 } } }}>
            <TableHead>
              <TableRow>
                <TableCell>Address</TableCell>
                <TableCell>Value</TableCell>
                <TableCell>Year built</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {buildings.map(({ address, value, yearBuilt }, buildingIndex) => {
                const name = `Building ${buildingIndex + 1}`;
                const cells: Selected[] = [
                  { title: `${name}, address`, detail: address, kind: "text", field: "address", buildingIndex },
                  { title: `${name}, value`, detail: value, kind: "money", field: "value", buildingIndex },
                  { title: `${name}, year built`, detail: yearBuilt, kind: "number", field: "yearBuilt", buildingIndex },
                ];
                return (
                  <TableRow key={buildingIndex}>
                    {cells.map((item) => (
                      <TableCell key={item.title}>
                        <Value item={item} onSelect={onSelect} />
                      </TableCell>
                    ))}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
        {buildings.length === 0 && <Typography color="error">No buildings were found in the papers.</Typography>}
        <Typography sx={{ mt: 2 }}>
          Total value: <strong>{totalValue === null ? "not known until every value is clear" : formatDollars(totalValue)}</strong>
        </Typography>
      </div>

      {claims.length > 0 && (
        <div>
          <Typography variant="h3">Past claims</Typography>
          <TableContainer>
            <Table size="small" aria-label="Past claims" sx={{ "& td, & th": { px: { xs: 0.5, sm: 2 } } }}>
              <TableHead>
                <TableRow>
                  <TableCell>What happened</TableCell>
                  <TableCell>Amount</TableCell>
                  <TableCell>Date</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {claims.map(({ type, amount, date }, index) => {
                  const cells: Selected[] = [
                    { title: `Claim ${index + 1}, type`, detail: type, kind: "text" },
                    { title: `Claim ${index + 1}, amount`, detail: amount, kind: "money" },
                    { title: `Claim ${index + 1}, date`, detail: date, kind: "date" },
                  ];
                  return (
                    <TableRow key={index}>
                      {cells.map((item) => (
                        <TableCell key={item.title}>
                          <Value item={item} onSelect={onSelect} isRequired={false} />
                        </TableCell>
                      ))}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </div>
      )}
    </Stack>
  );
}
