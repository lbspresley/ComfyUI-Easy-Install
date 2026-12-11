import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { getConfig, type AppConfig } from "./config";
import { buildGifName, compareByN, parseGifName, type ParsedGifName } from "./naming";
import { ApiError, assertValidTaskId } from "./validate";

export type GifEntry = ParsedGifName & {
  filename: string;
  absolutePath: string;
};

export type TaskMeta = {
  taskId: string;
  createdAt: string;
  updatedAt: string;
  fileCount: number;
};

function ensureUnderRoot(resolved: string, root: string): void {
  const normalizedRoot = root.endsWith(path.sep) ? root : root + path.sep;
  if (resolved !== root && !resolved.startsWith(normalizedRoot)) {
    throw new ApiError(400, "INVALID_TASK_ID", "Resolved path escapes DATA_ROOT");
  }
}

export function taskDir(taskId: string, config: AppConfig = getConfig()): string {
  assertValidTaskId(taskId);
  const resolved = path.resolve(config.dataRoot, taskId);
  ensureUnderRoot(resolved, path.resolve(config.dataRoot));
  return resolved;
}

export function tmpRoot(config: AppConfig = getConfig()): string {
  return path.join(config.dataRoot, ".tmp");
}

export async function taskExists(taskId: string, config?: AppConfig): Promise<boolean> {
  try {
    const st = await fsp.stat(taskDir(taskId, config));
    return st.isDirectory();
  } catch {
    return false;
  }
}

export async function listGifs(taskId: string, config?: AppConfig): Promise<GifEntry[]> {
  const dir = taskDir(taskId, config);
  let names: string[];
  try {
    names = await fsp.readdir(dir);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === "ENOENT") return [];
    throw err;
  }

  const entries: GifEntry[] = [];
  for (const name of names) {
    const parsed = parseGifName(name);
    if (!parsed) continue;
    entries.push({
      ...parsed,
      filename: name,
      absolutePath: path.join(dir, name),
    });
  }
  entries.sort(compareByN);
  return entries;
}

export async function findGifByN(
  taskId: string,
  n: number,
  config?: AppConfig,
): Promise<GifEntry | null> {
  const all = await listGifs(taskId, config);
  return all.find((e) => e.n === n) ?? null;
}

export async function readMeta(
  taskId: string,
  config?: AppConfig,
): Promise<TaskMeta | null> {
  const metaPath = path.join(taskDir(taskId, config), ".meta.json");
  try {
    const raw = await fsp.readFile(metaPath, "utf8");
    return JSON.parse(raw) as TaskMeta;
  } catch {
    return null;
  }
}

export async function writeMeta(dir: string, meta: TaskMeta): Promise<void> {
  await fsp.writeFile(path.join(dir, ".meta.json"), JSON.stringify(meta, null, 2), "utf8");
}

export type UploadFile = {
  buffer: Buffer;
  originalName: string;
};

/**
 * Atomically replace task directory with new GIF set.
 * Writes to DATA_ROOT/.tmp/{taskId}-{uuid}/ then renames into place.
 */
export async function replaceTaskGifs(
  taskId: string,
  files: UploadFile[],
  config: AppConfig = getConfig(),
): Promise<{ fileCount: number; filenames: string[] }> {
  assertValidTaskId(taskId);
  const finalDir = taskDir(taskId, config);
  const stagingParent = tmpRoot(config);
  await fsp.mkdir(stagingParent, { recursive: true });
  await fsp.mkdir(config.dataRoot, { recursive: true });

  const stagingDir = path.join(stagingParent, `${taskId}-${randomUUID()}`);
  const backupDir = path.join(stagingParent, `${taskId}-backup-${randomUUID()}`);
  const uploadDate = new Date();
  const filenames: string[] = [];

  try {
    await fsp.mkdir(stagingDir, { recursive: true });

    for (let i = 0; i < files.length; i++) {
      const name = buildGifName(i + 1, uploadDate);
      filenames.push(name);
      await fsp.writeFile(path.join(stagingDir, name), files[i].buffer);
    }

    const now = new Date().toISOString();
    let createdAt = now;
    const existingMeta = await readMeta(taskId, config);
    if (existingMeta?.createdAt) {
      createdAt = existingMeta.createdAt;
    } else if (await taskExists(taskId, config)) {
      try {
        const st = await fsp.stat(finalDir);
        createdAt = (st.birthtimeMs > 0 ? st.birthtime : st.mtime).toISOString();
      } catch {
        // keep now
      }
    }

    await writeMeta(stagingDir, {
      taskId,
      createdAt,
      updatedAt: now,
      fileCount: files.length,
    });

    const hadExisting = await taskExists(taskId, config);
    if (hadExisting) {
      await fsp.rename(finalDir, backupDir);
    }

    try {
      await fsp.rename(stagingDir, finalDir);
    } catch (err) {
      if (hadExisting) {
        try {
          await fsp.rename(backupDir, finalDir);
        } catch (rollbackErr) {
          console.error("[storage] rollback failed", rollbackErr);
        }
      }
      throw err;
    }

    if (hadExisting) {
      await fsp.rm(backupDir, { recursive: true, force: true });
    }

    return { fileCount: files.length, filenames };
  } catch (err) {
    await fsp.rm(stagingDir, { recursive: true, force: true }).catch(() => undefined);
    throw err;
  }
}

export async function listTaskDirs(config: AppConfig = getConfig()): Promise<string[]> {
  await fsp.mkdir(config.dataRoot, { recursive: true });
  const entries = await fsp.readdir(config.dataRoot, { withFileTypes: true });
  return entries
    .filter((e) => e.isDirectory() && e.name !== ".tmp")
    .map((e) => e.name);
}

export async function getTaskCreatedAt(
  taskId: string,
  config: AppConfig = getConfig(),
): Promise<Date> {
  const meta = await readMeta(taskId, config);
  if (meta?.createdAt) {
    const d = new Date(meta.createdAt);
    if (!Number.isNaN(d.getTime())) return d;
  }
  const dir = taskDir(taskId, config);
  const st = await fsp.stat(dir);
  return st.birthtimeMs > 0 ? st.birthtime : st.mtime;
}

export async function deleteTaskDir(
  taskId: string,
  config: AppConfig = getConfig(),
): Promise<void> {
  const dir = taskDir(taskId, config);
  // Re-stat before delete to reduce race with upload rename
  await fsp.stat(dir);
  await fsp.rm(dir, { recursive: true, force: true });
}

/** Sync mkdir for cold start (scripts / health). */
export function ensureStorageLayout(config: AppConfig = getConfig()): void {
  fs.mkdirSync(config.dataRoot, { recursive: true });
  fs.mkdirSync(tmpRoot(config), { recursive: true });
  fs.accessSync(config.dataRoot, fs.constants.W_OK);
}
