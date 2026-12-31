"use client";

// The side panel. It shows one paper, or where a detail came from and a form to correct it.

import CloseIcon from "@mui/icons-material/Close";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useState } from "react";
import { businessTypes } from "@/data/company-rules";
import type { BuildingField, RequestField } from "@/lib/agents/corrections";
import type { Detail, Source } from "@/lib/agents/reader";
import { formatDate, formatDollars, paperLabels } from "@/lib/format";
import type { RequestPageData } from "@/lib/request-page";
import { PaperContent } from "./papers";

type Kind = "text" | "money" | "number" | "date" | "business";

// Either a paper (file) or a detail. A detail without a field cannot be corrected here.
export type Selected = {
  title: string;
  file?: Source;
  detail?: Detail<string | number>;
  kind?: Kind;
  field?: RequestField | BuildingField;
  buildingIndex?: number;
};

type Correction = { field: RequestField | BuildingField; buildingIndex?: number; newValue: string | number };

export function formatValue(value: string | number, kind?: Kind) {
  if (kind === "money") return formatDollars(Number(value));
  if (kind === "date") return formatDate(String(value));
  return String(value);
}

function CorrectionForm({ selected, onCorrect }: { selected: Selected; onCorrect: (input: Correction) => void }) {
  const { detail, kind, field, buildingIndex } = selected;
  const [isOpen, setIsOpen] = useState(false);
  if (!field) return null;
  if (!isOpen) {
    return (
      <div>
        <Button variant="outlined" onClick={() => setIsOpen(true)}>
          {detail ? "Correct this" : "Fill this in"}
        </Button>
      </div>
    );
  }

  const isNumber = kind === "money" || kind === "number";
  const first = detail && ("conflict" in detail ? detail.conflict[0] : detail);
  return (
    <Stack
      component="form"
      direction="row"
      spacing={1}
      onSubmit={(event) => {
        event.preventDefault();
        const value = String(new FormData(event.currentTarget).get("value"));
        onCorrect({ field, buildingIndex, newValue: isNumber ? Number(value) : value });
      }}
    >
      <TextField
        name="value"
        label="Correct value"
        size="small"
        required
        fullWidth
        autoFocus
        select={kind === "business"}
        type={isNumber ? "number" : kind === "date" ? "date" : "text"}
        defaultValue={first ? String(first.value) : ""}
        slotProps={{ htmlInput: isNumber ? { step: "any" } : {}, inputLabel: kind === "date" ? { shrink: true } : {} }}
      >
        {businessTypes.map((type) => (
          <MenuItem key={type} value={type}>
            {type}
          </MenuItem>
        ))}
      </TextField>
      <Button type="submit" variant="contained">
        Save
      </Button>
    </Stack>
  );
}

type SourceDrawerProps = {
  request: RequestPageData;
  selected: Selected | null;
  canCorrect: boolean;
  onClose: () => void;
  onCorrect: (input: Correction) => void;
};

function Content({ request, selected, canCorrect, onClose, onCorrect }: SourceDrawerProps & { selected: Selected }) {
  const { title, file, detail, kind } = selected;
  const found = !detail ? [] : "conflict" in detail ? detail.conflict : [detail];

  return (
    <Stack spacing={2} sx={{ p: { xs: 2, sm: 3 } }}>
      <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between" }}>
        <Typography variant="h2" id="drawer-title">
          {title}
        </Typography>
        <IconButton onClick={onClose} aria-label="Close">
          <CloseIcon />
        </IconButton>
      </Stack>

      {file && <PaperContent request={request} file={file} quote={null} />}
      {!file && found.length === 0 && <Alert severity="error">No paper gives this detail.</Alert>}
      {found.length > 1 && <Alert severity="warning">The papers disagree. Compare them below.</Alert>}

      {found.length > 0 && (
        <Typography variant="h1" component="p">
          {found.map(({ value }) => formatValue(value, kind)).join(" or ")}
        </Typography>
      )}
      {!file && canCorrect && <CorrectionForm selected={selected} onCorrect={onCorrect} />}

      {found.map(({ value, file, quote }) => (
        <Stack key={file} spacing={1}>
          <Typography>
            {file === "person's correction" ? "Corrected by a person" : `${paperLabels[file]} says:`}{" "}
            {found.length > 1 && <strong>{formatValue(value, kind)}</strong>}
          </Typography>
          {quote && (
            <Alert severity="info" icon={false}>
              “{quote}”
            </Alert>
          )}
          {file !== "person's correction" && <PaperContent request={request} file={file} quote={quote} />}
        </Stack>
      ))}
    </Stack>
  );
}

export function SourceDrawer(props: SourceDrawerProps) {
  const { selected, onClose } = props;
  return (
    <Drawer
      anchor="right"
      open={selected !== null}
      onClose={onClose}
      slotProps={{ paper: { sx: { width: { xs: "100%", sm: 560 } }, "aria-labelledby": "drawer-title" } }}
    >
      {selected && <Content key={selected.title} {...props} selected={selected} />}
    </Drawer>
  );
}
