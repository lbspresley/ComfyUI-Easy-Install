import { Readable } from "node:stream";
import { listGifs, taskExists } from "@/lib/storage";
import { createGifZipStream } from "@/lib/zip";
import { logInfo, requestId } from "@/lib/logger";
import { ApiError, assertValidTaskId, errorJson } from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ taskId: string }> };

export async function GET(_req: Request, context: RouteContext) {
  const rid = requestId();
  const { taskId } = await context.params;

  try {
    assertValidTaskId(taskId);
    if (!(await taskExists(taskId))) {
      throw new ApiError(404, "NOT_FOUND", `Task ${taskId} not found`);
    }

    const entries = await listGifs(taskId);
    if (entries.length === 0) {
      throw new ApiError(404, "NOT_FOUND", `No GIFs for task ${taskId}`);
    }

    const { stream } = createGifZipStream(entries);
    const webStream = Readable.toWeb(stream) as unknown as ReadableStream;

    logInfo("zip.serve", { requestId: rid, taskId, fileCount: entries.length });

    return new Response(webStream, {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${taskId}.zip"`,
      },
    });
  } catch (err) {
    return errorJson(err);
  }
}
