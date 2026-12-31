// Shows the broker's email and papers, one at a time, with the exact text of a detail.

import { formatDate, paperLabels } from "@/lib/format";
import type { Source } from "@/lib/agents/reader";
import type { RequestPageData } from "@/lib/request-page";

export type Evidence = { file: Source; quote: string | null };

// Marks the quote inside a text, if it is there word for word.
function MarkedText({ text, quote }: { text: string; quote: string | null }) {
  const start = quote ? text.indexOf(quote) : -1;
  if (!quote || start === -1) return text;
  return (
    <>
      {text.slice(0, start)}
      <mark className="rounded bg-amber-200 px-0.5">{quote}</mark>
      {text.slice(start + quote.length)}
    </>
  );
}

function Spreadsheet({ rows, quote }: { rows: string[][]; quote: string | null }) {
  const [heading = [], ...body] = rows;
  return (
    <div className="overflow-x-auto p-4">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-slate-300">
            {heading.map((cell, index) => (
              <th key={index} className="py-2 pr-4 font-medium">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {body.map((row, rowIndex) => (
            <tr key={rowIndex} className="border-b border-slate-100">
              {heading.map((_, index) => (
                <td key={index} className="py-2 pr-4">
                  {row[index] ? (
                    <MarkedText text={row[index]} quote={quote} />
                  ) : (
                    <span className="text-slate-500">Empty</span>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

type PaperViewerProps = {
  request: RequestPageData;
  evidence: Evidence;
  onSelect: (evidence: Evidence) => void;
};

export function PaperViewer({ request, evidence, onSelect }: PaperViewerProps) {
  const { file, quote } = evidence;
  const [firstEmail, ...replies] = request.emails;
  const files = [
    "email.json",
    ...(replies.length > 0 ? ["broker-reply.json"] : []),
    ...request.papers.map((paper) => paper.file),
  ] as Source[];
  const emails = file === "email.json" ? [firstEmail] : file === "broker-reply.json" ? replies : [];
  const paper = request.papers.find((item) => item.file === file);
  const paperLink = paper && `/requests/${request.id}/papers/${paper.id}`;

  return (
    <section aria-label="Email and papers" className="rounded-lg border border-slate-200 bg-white">
      <div className="flex flex-wrap gap-1 border-b border-slate-200 p-2">
        {files.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={item === file}
            onClick={() => onSelect({ file: item, quote: null })}
            className={`min-h-10 rounded-md px-3 text-sm focus-visible:outline-2 focus-visible:outline-teal-700 ${
              item === file ? "bg-teal-800 text-white" : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            {paperLabels[item]}
          </button>
        ))}
      </div>

      {quote && (
        <p className="border-b border-amber-200 bg-amber-50 px-4 py-3 text-amber-950">
          <span className="text-sm">Exact text in this paper:</span>
          <br />
          <span className="font-medium">“{quote}”</span>
        </p>
      )}

      {emails.map((email) => (
        <article key={email.id} className="border-b border-slate-100 p-4 last:border-0">
          <h2 className="font-medium">
            <MarkedText text={email.subject} quote={quote} />
          </h2>
          <p className="text-sm text-slate-600">
            {request.broker}, {formatDate(email.date)}
          </p>
          <p className="mt-3 whitespace-pre-wrap">
            <MarkedText text={email.body} quote={quote} />
          </p>
        </article>
      ))}

      {paper?.rows && <Spreadsheet rows={paper.rows} quote={quote} />}
      {paper && !paper.rows && (
        <iframe key={paper.id} src={paperLink} title={paperLabels[file]} className="h-[34rem] w-full" />
      )}
      {paper && (
        <a
          href={paperLink}
          target="_blank"
          rel="noreferrer"
          className="block border-t border-slate-200 px-4 py-3 text-sm text-teal-800 underline underline-offset-2"
        >
          {paper.rows ? "Download this spreadsheet" : "Open in a new tab"}
        </a>
      )}
    </section>
  );
}
