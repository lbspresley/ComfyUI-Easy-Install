import fs from "node:fs";
import { findGifByN } from "@/lib/storage";
import { logInfo, requestId } from "@/lib/logger";
import {
  ApiError,
  assertValidTaskId,
  errorJson,
  parsePositiveIntParam,
} from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ taskId: string; n: string }> };

export async function GET(req: Request, context: RouteContext) {
  const rid = requestId();
  const { taskId, n: nRaw } = await context.params;

  try {
    assertValidTaskId(taskId);
    const n = parsePositiveIntParam(nRaw);
    if (n === null) {
      throw new ApiError(400, "INVALID_FILE", "n must be a positive integer");
    }

    const entry = await findGifByN(taskId, n);
    if (!entry) {
      throw new ApiError(404, "NOT_FOUND", `GIF ${n} not found for task ${taskId}`);
    }

    const url = new URL(req.url);
    const asDownload = url.searchParams.get("download") === "1";
    const disposition = asDownload
      ? `attachment; filename="${entry.filename}"`
      : `inline; filename="${entry.filename}"`;

    const stream = fs.createReadStream(entry.absolutePath);
    const webStream = new ReadableStream({
      start(controller) {
        stream.on("data", (chunk: Buffer | string) => {
          controller.enqueue(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
        });
        stream.on("end", () => controller.close());
        stream.on("error", (e) => controller.error(e));
      },
      cancel() {
        stream.destroy();
      },
    });

    logInfo("file.serve", { requestId: rid, taskId, n, download: asDownload });

    return new Response(webStream, {
      status: 200,
      headers: {
        "Content-Type": "image/gif",
        "Content-Disposition": disposition,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (err) {
    return errorJson(err);
  }
}
