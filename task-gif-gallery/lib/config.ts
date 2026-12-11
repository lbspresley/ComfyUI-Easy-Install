import fs from "node:fs";
import path from "node:path";

export type AppConfig = {
  dataRoot: string;
  publicBaseUrl: string;
  minFiles: number;
  maxFiles: number;
  retentionDays: number;
  maxFileBytes: number;
  maxUploadBytes: number;
  port: number;
  nodeEnv: string;
};

function parseIntEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n)) {
    throw new Error(`Invalid ${name}: expected integer, got "${raw}"`);
  }
  return n;
}

function loadConfig(): AppConfig {
  const dataRoot = process.env.DATA_ROOT || "/data/gifs";
  if (!path.isAbsolute(dataRoot)) {
    throw new Error(`DATA_ROOT must be an absolute path, got "${dataRoot}"`);
  }

  const publicBaseUrl = (process.env.PUBLIC_BASE_URL || "http://localhost:3000").replace(
    /\/+$/,
    "",
  );

  const minFiles = parseIntEnv("MIN_FILES", 12);
  const maxFiles = parseIntEnv("MAX_FILES", 20);
  const retentionDays = parseIntEnv("RETENTION_DAYS", 30);
  const maxFileBytes = parseIntEnv("MAX_FILE_BYTES", 20 * 1024 * 1024);
  const maxUploadBytes = parseIntEnv("MAX_UPLOAD_BYTES", 400 * 1024 * 1024);
  const port = parseIntEnv("PORT", 3000);
  const nodeEnv = process.env.NODE_ENV || "production";

  if (minFiles < 1) {
    throw new Error(`MIN_FILES must be >= 1, got ${minFiles}`);
  }
  if (maxFiles < minFiles) {
    throw new Error(`MAX_FILES (${maxFiles}) must be >= MIN_FILES (${minFiles})`);
  }
  if (maxFiles > 100) {
    throw new Error(`MAX_FILES must be <= 100, got ${maxFiles}`);
  }
  if (retentionDays < 1) {
    throw new Error(`RETENTION_DAYS must be >= 1, got ${retentionDays}`);
  }
  if (maxFileBytes < 1) {
    throw new Error(`MAX_FILE_BYTES must be >= 1, got ${maxFileBytes}`);
  }
  if (maxUploadBytes < maxFileBytes) {
    throw new Error(
      `MAX_UPLOAD_BYTES (${maxUploadBytes}) must be >= MAX_FILE_BYTES (${maxFileBytes})`,
    );
  }

  return {
    dataRoot,
    publicBaseUrl,
    minFiles,
    maxFiles,
    retentionDays,
    maxFileBytes,
    maxUploadBytes,
    port,
    nodeEnv,
  };
}

let cached: AppConfig | null = null;

/** Load and validate config (fail-fast). Cached after first success. */
export function getConfig(): AppConfig {
  if (!cached) {
    cached = loadConfig();
  }
  return cached;
}

/** Reset cache (tests only). */
export function resetConfigCache(): void {
  cached = null;
}

/** Ensure DATA_ROOT exists and is writable. */
export function ensureDataRoot(config: AppConfig = getConfig()): void {
  fs.mkdirSync(config.dataRoot, { recursive: true });
  fs.accessSync(config.dataRoot, fs.constants.W_OK);
}

export function viewUrlForTask(taskId: string, config: AppConfig = getConfig()): string {
  return `${config.publicBaseUrl}/t/${encodeURIComponent(taskId)}`;
}
