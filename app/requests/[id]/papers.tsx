"use client";

// The broker's email and papers. The list opens them, and PaperContent shows one.

import DescriptionIcon from "@mui/icons-material/Description";
import EmailIcon from "@mui/icons-material/Email";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import type { Source } from "@/lib/agents/reader";
import { formatDate, paperLabels } from "@/lib/format";
import type { RequestPageData } from "@/lib/request-page";
import type { Selected } from "./source-drawer";

export function Papers({ request, onSelect }: { request: RequestPageData; onSelect: (selected: Selected) => void }) {
  const files = [
    "email.json",
    ...(request.emails.length > 1 ? ["broker-reply.json"] : []),
    ...request.papers.map(({ file }) => file),
  ] as Source[];

  return (
    <List disablePadding>
      {files.map((file) => (
        <ListItem key={file} disablePadding>
          <ListItemButton onClick={() => onSelect({ title: paperLabels[file], file })}>
            <ListItemIcon>{file.endsWith(".json") ? <EmailIcon /> : <DescriptionIcon />}</ListItemIcon>
            <ListItemText primary={paperLabels[file]} />
          </ListItemButton>
        </ListItem>
      ))}
    </List>
  );
}

// Marks the quote inside a text, if it is there word for word.
function MarkedText({ text, quote }: { text: string; quote: string | null }) {
  const start = quote ? text.indexOf(quote) : -1;
  if (!quote || start === -1) return text;
  return (
    <>
      {text.slice(0, start)}
      <mark>{quote}</mark>
      {text.slice(start + quote.length)}
    </>
  );
}

function Spreadsheet({ rows, quote }: { rows: string[][]; quote: string | null }) {
  const [heading = [], ...body] = rows;
  return (
    <TableContainer>
      <Table size="small">
        <TableHead>
          <TableRow>
            {heading.map((cell, index) => (
              <TableCell key={index}>{cell}</TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {body.map((row, rowIndex) => (
            <TableRow key={rowIndex}>
              {heading.map((_, index) => (
                <TableCell key={index} sx={row[index] ? undefined : { color: "text.secondary" }}>
                  {row[index] ? <MarkedText text={row[index]} quote={quote} /> : "Empty"}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

type PaperContentProps = { request: RequestPageData; file: Source; quote: string | null };

export function PaperContent({ request, file, quote }: PaperContentProps) {
  const [firstEmail, ...replies] = request.emails;
  const emails = file === "email.json" ? [firstEmail] : file === "broker-reply.json" ? replies : [];
  const paper = request.papers.find((item) => item.file === file);
  const paperLink = paper && `/requests/${request.id}/papers/${paper.id}`;

  return (
    <>
      {emails.map((email) => (
        <article key={email.id}>
          <Typography variant="h3">
            <MarkedText text={email.subject} quote={quote} />
          </Typography>
          <Typography variant="body2" sx={{ color: "text.secondary" }}>
            {request.broker}, {formatDate(email.date)}
          </Typography>
          <Typography sx={{ my: 2, whiteSpace: "pre-wrap" }}>
            <MarkedText text={email.body} quote={quote} />
          </Typography>
        </article>
      ))}
      {paper?.rows && <Spreadsheet rows={paper.rows} quote={quote} />}
      {paper && !paper.rows && (
        <Box
          component="iframe"
          key={paper.id}
          src={`${paperLink}#navpanes=0&toolbar=0&view=FitH`} // only the paper, without the viewer's own menus
          title={paperLabels[file]}
          sx={{ display: "block", width: "100%", height: "60vh", border: 1, borderColor: "divider" }}
        />
      )}
      {paper && (
        <Button href={paperLink!} target="_blank" rel="noreferrer" sx={{ mt: 1 }}>
          {paper.rows ? "Download this spreadsheet" : "Open in a new tab"}
        </Button>
      )}
    </>
  );
}
