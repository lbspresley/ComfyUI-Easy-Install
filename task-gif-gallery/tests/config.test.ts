import { afterEach, describe, expect, it } from "vitest";
import { getConfig, resetConfigCache } from "@/lib/config";

describe("config", () => {
  afterEach(() => {
    delete process.env.MIN_FILES;
    delete process.env.MAX_FILES;
    delete process.env.DATA_ROOT;
    delete process.env.PUBLIC_BASE_URL;
    delete process.env.RETENTION_DAYS;
    resetConfigCache();
  });

  it("strips trailing slash from PUBLIC_BASE_URL", () => {
    process.env.DATA_ROOT = "/tmp/tgg-cfg";
    process.env.PUBLIC_BASE_URL = "http://localhost:3000/";
    resetConfigCache();
    expect(getConfig().publicBaseUrl).toBe("http://localhost:3000");
  });

  it("fail-fast when MAX_FILES < MIN_FILES", () => {
    process.env.DATA_ROOT = "/tmp/tgg-cfg";
    process.env.MIN_FILES = "20";
    process.env.MAX_FILES = "12";
    resetConfigCache();
    expect(() => getConfig()).toThrow(/MAX_FILES/);
  });

  it("fail-fast when DATA_ROOT is relative", () => {
    process.env.DATA_ROOT = "relative/gifs";
    resetConfigCache();
    expect(() => getConfig()).toThrow(/absolute/);
  });
});
