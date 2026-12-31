// Loads the papers of one sample folder, so the test scripts can try the agents
// without changing the database. The app itself loads papers from the database.

import { readFileSync } from "node:fs";
import { replyFile, type Paper, type PaperFile } from "../lib/agents/reader";

export function loadSample(folder: string, withReply = false) {
  const files: PaperFile[] = [
    "email.json",
    "application.pdf",
    "locations.xlsx",
    "claims.pdf",
    "covering-note.pdf",
  ];
  if (withReply) files.push(replyFile);

  const papers: Paper[] = files.map((file) => ({ file, content: readFileSync(`${folder}/${file}`) }));
  const { brokerName } = JSON.parse(papers[0].content.toString("utf8"));
  return { papers, brokerName: brokerName as string };
}
