// Tells the page which agent is working. The page asks every second and a half.

import { getProgress, parseId } from "@/lib/request-page";

export async function GET(_request: Request, { params }: RouteContext<"/requests/[id]/progress">) {
  const id = parseId((await params).id);
  const progress = id === null ? null : await getProgress(id);
  if (!progress) return Response.json({ error: "This request does not exist." }, { status: 404 });
  return Response.json(progress);
}
