// What people may upload, and how often the app can be used.
// This file has no secrets, so the form can use it too. The real checks are on the server.

import type { PaperFile } from "./agents/reader";

// For everyone together, because all visitors share one AI limit.
export const maxNewRequestsPerHour = 10;
export const maxSampleLoadsPerHour = 3; // one load adds all 4 samples
export const maxAiRunsPerHour = 20; // one run is all four agents, about 3 AI calls

export const maxUploadMb = 4;
export const maxUploadBytes = maxUploadMb * 1024 * 1024;
export const maxSpreadsheetLength = 50_000; // characters of text, so one file cannot use too much AI

// The papers the agents know. Each upload is saved under this fixed name.
export const uploadSlots: { file: PaperFile; label: string; kind: "PDF" | "XLSX" }[] = [
  { file: "application.pdf", label: "Application", kind: "PDF" },
  { file: "locations.xlsx", label: "List of locations", kind: "XLSX" },
  { file: "claims.pdf", label: "Claims history", kind: "PDF" },
  { file: "covering-note.pdf", label: "Covering note", kind: "PDF" },
];
