import { getConfig, viewUrlForTask } from "@/lib/config";
import { qrCodeDataUrl } from "@/lib/qr";
import { ensureStorageLayout, replaceTaskGifs } from "@/lib/storage";
import { logError, logInfo, requestId } from "@/lib/logger";
import {
  ApiError,
  assertFileCount,
  assertFileSize,
  assertGifMagic,
  assertValidTaskId,
  errorJson,
  isGifMimeOrExt,
} from "@/lib/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ taskId: string }> };

export async function POST(req: Request, context: RouteContext) {
  const rid = requestId();
  const started = Date.now();
  const { taskId } = await context.params;

  try {
    assertValidTaskId(taskId);
    ensureStorageLayout();

    const contentLength = req.headers.get("content-length");
    const { maxUploadBytes } = getConfig();
    if (contentLength) {
      const len = Number.parseInt(contentLength, 10);
      if (Number.isFinite(len) && len > maxUploadBytes) {
        throw new ApiError(413, "UPLOAD_TOO_LARGE", `Upload exceeds MAX_UPLOAD_BYTES (${maxUploadBytes})`);
      }
    }

    const form = await req.formData();
    const raw = form.getAll("files");
    const blobs = raw.filter((v): v is File => typeof File !== "undefined" && v instanceof File);

    assertFileCount(blobs.length);

    const uploads: { buffer: Buffer; originalName: string }[] = [];
    for (const file of blobs) {
      assertFileSize(file.size);
      if (!isGifMimeOrExt(file.type, file.name)) {
        throw new ApiError(400, "INVALID_FILE", `Expected GIF: ${file.name || "unnamed"}`);
      }
      const ab = await file.arrayBuffer();
      const buffer = Buffer.from(ab);
      assertFileSize(buffer.byteLength);
      assertGifMagic(buffer, file.name);
      uploads.push({ buffer, originalName: file.name || "upload.gif" });
    }

    const result = await replaceTaskGifs(taskId, uploads);
    const viewUrl = viewUrlForTask(taskId);
    const qr = await qrCodeDataUrl(viewUrl);

    logInfo("upload.ok", {
      requestId: rid,
      taskId,
      fileCount: result.fileCount,
      ms: Date.now() - started,
    });

    return Response.json(
      {
        taskId,
        fileCount: result.fileCount,
        viewUrl,
        qrCodeDataUrl: qr,
      },
      {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8" },
      },
    );
  } catch (err) {
    logError("upload.fail", {
      requestId: rid,
      taskId,
      ms: Date.now() - started,
      message: err instanceof Error ? err.message : String(err),
    });
    return errorJson(err);
  }
}
