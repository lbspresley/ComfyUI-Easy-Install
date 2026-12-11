import { createRequire } from "node:module";
import { PassThrough, type Readable } from "node:stream";
import type { GifEntry } from "./storage";

const require = createRequire(import.meta.url);
// archiver v7 CJS factory
const archiver = require("archiver") as (
  format: string,
  options?: { zlib?: { level?: number } },
) => import("archiver").Archiver;

/**
 * Stream a ZIP of GIF entries. Caller should pipe/return the readable.
 * Does not buffer the full archive in memory.
 */
export function createGifZipStream(
  entries: GifEntry[],
): { stream: Readable; promise: Promise<void> } {
  const pass = new PassThrough();
  const archive = archiver("zip", { zlib: { level: 1 } });

  const promise = new Promise<void>((resolve, reject) => {
    archive.on("error", reject);
    pass.on("error", reject);
    archive.on("end", () => resolve());
  });

  archive.pipe(pass);

  for (const entry of entries) {
    archive.file(entry.absolutePath, { name: entry.filename });
  }

  void archive.finalize();

  return { stream: pass, promise };
}
