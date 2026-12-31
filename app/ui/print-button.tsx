"use client";

import { Button } from "./button";

export function PrintButton() {
  return (
    <Button look="plain" className="print:hidden" onClick={() => window.print()}>
      Print or save as PDF
    </Button>
  );
}
