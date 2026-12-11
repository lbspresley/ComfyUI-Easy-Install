import { getConfig } from "./config";

export const TASK_ID_RE = /^[a-zA-Z0-9_-]{1,64}$/;

export type ApiErrorCode =
  | "INVALID_TASK_ID"
  | "FILE_COUNT"
  | "INVALID_FILE"
  | "FILE_TOO_LARGE"
  | "UPLOAD_TOO_LARGE"
  | "STORAGE_ERROR"
  | "NOT_FOUND";

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;

  constructor(status: number, code: ApiErrorCode, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export function assertValidTaskId(taskId: string): void {
  if (!TASK_ID_RE.test(taskId)) {
    throw new ApiError(400, "INVALID_TASK_ID", "taskId must match [a-zA-Z0-9_-]{1,64}");
  }
  if (taskId.includes("..") || taskId.includes("/") || taskId.includes("\\")) {
    throw new ApiError(400, "INVALID_TASK_ID", "taskId must not contain path separators");
  }
}

export function assertFileCount(count: number): void {
  const { minFiles, maxFiles } = getConfig();
  if (count < minFiles || count > maxFiles) {
    throw new ApiError(
      400,
      "FILE_COUNT",
      `Expected between ${minFiles} and ${maxFiles} GIF files, got ${count}`,
    );
  }
}

export function assertFileSize(size: number): void {
  const { maxFileBytes } = getConfig();
  if (size > maxFileBytes) {
    throw new ApiError(
      400,
      "FILE_TOO_LARGE",
      `File exceeds MAX_FILE_BYTES (${maxFileBytes})`,
    );
  }
}

const GIF87A = Buffer.from("GIF87a");
const GIF89A = Buffer.from("GIF89a");

/** Validate GIF by magic bytes (GIF87a / GIF89a). */
export function assertGifMagic(buf: Buffer, filename?: string): void {
  if (buf.length < 6) {
    throw new ApiError(400, "INVALID_FILE", `Not a GIF${filename ? `: ${filename}` : ""}`);
  }
  const header = buf.subarray(0, 6);
  if (!header.equals(GIF87A) && !header.equals(GIF89A)) {
    throw new ApiError(400, "INVALID_FILE", `Not a GIF${filename ? `: ${filename}` : ""}`);
  }
}

export function isGifMimeOrExt(mime: string | null | undefined, filename: string): boolean {
  const lowerMime = (mime || "").toLowerCase();
  if (lowerMime === "image/gif") return true;
  return filename.toLowerCase().endsWith(".gif");
}

export function parsePositiveIntParam(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const n = Number.parseInt(raw, 10);
  if (!Number.isInteger(n) || n < 1) return null;
  return n;
}

export function errorJson(err: unknown): Response {
  if (err instanceof ApiError) {
    return Response.json(
      { error: { code: err.code, message: err.message } },
      {
        status: err.status,
        headers: { "Content-Type": "application/json; charset=utf-8" },
      },
    );
  }
  console.error("[api]", err);
  return Response.json(
    { error: { code: "STORAGE_ERROR", message: "Internal storage error" } },
    {
      status: 500,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    },
  );
}
