// Opens one paper. PDFs are shown in the browser, anything else is downloaded.

import { getPaperFile, parseId } from "@/lib/request-page";

export async function GET(_request: Request, { params }: RouteContext<"/requests/[id]/papers/[paperId]">) {
  const { id, paperId } = await params;
  const requestId = parseId(id);
  const fileId = parseId(paperId);
  const paper = requestId !== null && fileId !== null ? await getPaperFile(requestId, fileId) : undefined;
  if (!paper) return new Response("This paper does not exist.", { status: 404 });

  const isPdf = paper.file_type === "application/pdf";
  return new Response(new Uint8Array(paper.file_content), {
    headers: {
      "Content-Type": isPdf ? "application/pdf" : "application/octet-stream",
      "Content-Disposition": `${isPdf ? "inline" : "attachment"}; filename="${encodeURIComponent(paper.file_name)}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
