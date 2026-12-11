import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getConfig, resetConfigCache } from "@/lib/config";
import { listGifs, replaceTaskGifs, taskDir } from "@/lib/storage";
import { ApiError } from "@/lib/validate";

function tinyGif(): Buffer {
  // Minimal GIF89a 1x1
  return Buffer.from(
    "47494638396101000100800000000000ffffff21f90401000001002c000000000100010000020144003b",
    "hex",
  );
}

describe("storage", () => {
  let root: string;

  beforeEach(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), "tgg-storage-"));
    process.env.DATA_ROOT = root;
    process.env.MIN_FILES = "2";
    process.env.MAX_FILES = "20";
    resetConfigCache();
  });

  afterEach(async () => {
    resetConfigCache();
    await fs.rm(root, { recursive: true, force: true });
  });

  it("rejects path escape via taskDir", () => {
    expect(() => taskDir("../escape")).toThrow(ApiError);
  });

  it("atomically writes and lists gifs", async () => {
    const files = [
      { buffer: tinyGif(), originalName: "a.gif" },
      { buffer: tinyGif(), originalName: "b.gif" },
    ];
    const result = await replaceTaskGifs("demo-task", files, getConfig());
    expect(result.fileCount).toBe(2);
    const listed = await listGifs("demo-task", getConfig());
    expect(listed.map((g) => g.n)).toEqual([1, 2]);
    expect(listed[0].filename).toMatch(/^1-\d{8}\.gif$/);
  });

  it("replaces existing task directory", async () => {
    const cfg = getConfig();
    await replaceTaskGifs(
      "demo-task",
      [
        { buffer: tinyGif(), originalName: "a.gif" },
        { buffer: tinyGif(), originalName: "b.gif" },
      ],
      cfg,
    );
    await replaceTaskGifs(
      "demo-task",
      [
        { buffer: tinyGif(), originalName: "c.gif" },
        { buffer: tinyGif(), originalName: "d.gif" },
        { buffer: tinyGif(), originalName: "e.gif" },
      ],
      cfg,
    );
    const listed = await listGifs("demo-task", cfg);
    expect(listed).toHaveLength(3);
  });
});
