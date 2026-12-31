// Checks the uploaded papers on the server, before anything is saved.

import "server-only";
import { maxSpreadsheetLength, maxUploadBytes, maxUploadMb, uploadSlots } from "./limits";
import type { NewPaper } from "./requests";
import { readSpreadsheet } from "./spreadsheet";

const kinds = {
  // start: the first bytes every real file of this kind has.
  PDF: { ending: ".pdf", start: "%PDF-", type: "application/pdf" },
  XLSX: { ending: ".xlsx", start: "PK\x03\x04", type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
};

async function checkSpreadsheet(label: string, content: Buffer) {
  let rows: string[][];
  try {
    rows = await readSpreadsheet(content);
  } catch {
    throw new Error(`${label}: this spreadsheet could not be opened.`);
  }
  if (rows.length === 0) throw new Error(`${label}: the first sheet is empty.`);
  if (rows.flat().join("").length > maxSpreadsheetLength) throw new Error(`${label}: this spreadsheet has too much text.`);
}

export async function getUploadedPapers(form: FormData): Promise<NewPaper[]> {
  const uploads = uploadSlots.flatMap((slot) => {
    const upload = form.get(slot.file);
    return upload instanceof File ? [{ ...slot, upload }] : []; // places left empty are not sent
  });
  if (uploads.length === 0) throw new Error("Add at least one paper.");

  const totalBytes = uploads.reduce((total, { upload }) => total + upload.size, 0);
  if (totalBytes > maxUploadBytes) throw new Error(`The papers are larger than ${maxUploadMb} MB in total.`);

  const papers: NewPaper[] = [];
  for (const { file, label, kind, upload } of uploads) {
    const { ending, start, type } = kinds[kind];
    const content = Buffer.from(await upload.arrayBuffer());
    // The name alone proves nothing, so also look at how the file starts.
    const isRightKind = upload.name.toLowerCase().endsWith(ending) && content.toString("latin1", 0, start.length) === start;
    if (!isRightKind) throw new Error(`${label}: only a real ${kind} file is allowed here.`);
    if (kind === "XLSX") await checkSpreadsheet(label, content);
    papers.push({ name: file, type, content });
  }
  return papers;
}
