"use client";

import PrintIcon from "@mui/icons-material/Print";
import Button from "@mui/material/Button";

export function PrintButton() {
  return (
    <Button variant="outlined" startIcon={<PrintIcon />} onClick={() => window.print()} sx={{ displayPrint: "none" }}>
      Print or save as PDF
    </Button>
  );
}
