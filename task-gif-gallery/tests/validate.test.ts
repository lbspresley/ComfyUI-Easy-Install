import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resetConfigCache } from "@/lib/config";
import {
  ApiError,
  assertFileCount,
  assertGifMagic,
  assertValidTaskId,
} from "@/lib/validate";

describe("validate", () => {
  beforeEach(() => {
    process.env.MIN_FILES = "12";
    process.env.MAX_FILES = "20";
    process.env.DATA_ROOT = "/tmp/tgg-test-data";
    resetConfigCache();
  });

  afterEach(() => {
    resetConfigCache();
  });

  it("accepts valid task ids", () => {
    expect(() => assertValidTaskId("demo-task_01")).not.toThrow();
  });

  it("rejects path traversal task ids", () => {
    expect(() => assertValidTaskId("../etc")).toThrow(ApiError);
    expect(() => assertValidTaskId("a/b")).toThrow(ApiError);
    expect(() => assertValidTaskId("a\\b")).toThrow(ApiError);
    expect(() => assertValidTaskId("")).toThrow(ApiError);
    expect(() => assertValidTaskId("x".repeat(65))).toThrow(ApiError);
  });

  it("enforces file count boundaries 11/12/20/21", () => {
    expect(() => assertFileCount(11)).toThrow(ApiError);
    expect(() => assertFileCount(12)).not.toThrow();
    expect(() => assertFileCount(20)).not.toThrow();
    expect(() => assertFileCount(21)).toThrow(ApiError);
  });

  it("checks GIF magic bytes", () => {
    expect(() => assertGifMagic(Buffer.from("GIF89a......"))).not.toThrow();
    expect(() => assertGifMagic(Buffer.from("GIF87a......"))).not.toThrow();
    expect(() => assertGifMagic(Buffer.from("PNG....."))).toThrow(ApiError);
  });
});
