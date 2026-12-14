import { fileResponse } from "@/lib/file-response";
import { submittedFile } from "@/lib/v2/admin";

/** A screenshot from a learner's submitted record, for a signed-in admin only. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string; file: string }> }) {
  const { id, file } = await params;
  const found = await submittedFile(id, file);
  if (!found) return new Response("Not found", { status: 404 });
  return fileResponse(found.ref, found.bytes);
}
