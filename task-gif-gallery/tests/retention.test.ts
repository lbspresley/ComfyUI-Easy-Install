import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resetConfigCache } from "@/lib/config";
import { replaceTaskGifs, taskExists, writeMeta } from "@/lib/storage";
import { runRetention } from "@/scripts/retention";

function tinyGif(): Buffer {
  return Buffer.from(
    "47494638396101000100800000000000ffffff21f90401000001002c000000000100010000020144003b",
    "hex",
  );
}

describe("retention", () => {
  let root: string;

  beforeEach(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), "tgg-ret-"));
    process.env.DATA_ROOT = root;
    process.env.MIN_FILES = "2";
    process.env.MAX_FILES = "20";
    process.env.RETENTION_DAYS = "30";
    delete process.env.RETENTION_DRY_RUN;
    resetConfigCache();
  });

  afterEach(async () => {
    resetConfigCache();
    await fs.rm(root, { recursive: true, force: true });
  });

  it("dry-run lists expired tasks without deleting", async () => {
    await replaceTaskGifs("old-task", [
      { buffer: tinyGif(), originalName: "a.gif" },
      { buffer: tinyGif(), originalName: "b.gif" },
    ]);
    const dir = path.join(root, "old-task");
    await writeMeta(dir, {
      taskId: "old-task",
      createdAt: new Date(Date.now() - 40 * 86_400_000).toISOString(),
      updatedAt: new Date().toISOString(),
      fileCount: 2,
    });

    process.env.RETENTION_DRY_RUN = "1";
    resetConfigCache();
    const result = await runRetention();
    expect(result.deleted).toContain("old-task");
    expect(await taskExists("old-task")).toBe(true);
  });

  it("deletes expired task directories", async () => {
    await replaceTaskGifs("old-task", [
      { buffer: tinyGif(), originalName: "a.gif" },
      { buffer: tinyGif(), originalName: "b.gif" },
    ]);
    const dir = path.join(root, "old-task");
    await writeMeta(dir, {
      taskId: "old-task",
      createdAt: new Date(Date.now() - 40 * 86_400_000).toISOString(),
      updatedAt: new Date().toISOString(),
      fileCount: 2,
    });

    const result = await runRetention();
    expect(result.deleted).toContain("old-task");
    expect(await taskExists("old-task")).toBe(false);
  });
});
