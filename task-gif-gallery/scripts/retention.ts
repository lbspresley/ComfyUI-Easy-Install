/**
 * Retention job: delete task directories older than RETENTION_DAYS.
 *
 * Usage:
 *   DATA_ROOT=/data/gifs RETENTION_DAYS=30 npx tsx scripts/retention.ts
 *   RETENTION_DRY_RUN=1 npx tsx scripts/retention.ts
 *
 * Docker (bundled):
 *   node scripts/retention.js
 */

import path from "node:path";
import { getConfig, resetConfigCache } from "../lib/config";
import {
  deleteTaskDir,
  ensureStorageLayout,
  getTaskCreatedAt,
  listTaskDirs,
} from "../lib/storage";
import { TASK_ID_RE } from "../lib/validate";

export async function runRetention(): Promise<{
  deleted: string[];
  kept: number;
  errors: { taskId: string; error: string }[];
}> {
  resetConfigCache();
  const config = getConfig();
  ensureStorageLayout(config);

  const dryRun =
    process.env.RETENTION_DRY_RUN === "1" || process.env.RETENTION_DRY_RUN === "true";
  const cutoffMs = config.retentionDays * 86_400_000;
  const now = Date.now();

  const deleted: string[] = [];
  const kept: string[] = [];
  const errors: { taskId: string; error: string }[] = [];

  const taskIds = await listTaskDirs(config);
  const dataRootResolved = path.resolve(config.dataRoot);

  for (const taskId of taskIds) {
    if (!TASK_ID_RE.test(taskId)) {
      console.warn(
        JSON.stringify({
          level: "warn",
          event: "retention.odd_dirname",
          taskId,
          message: "Directory name does not match taskId pattern; still evaluating age",
        }),
      );
    }

    try {
      const resolved = path.resolve(config.dataRoot, taskId);
      if (resolved !== dataRootResolved && !resolved.startsWith(dataRootResolved + path.sep)) {
        throw new Error("path escape blocked");
      }

      const createdAt = await getTaskCreatedAt(taskId, config);
      const ageDays = (now - createdAt.getTime()) / 86_400_000;

      if (now - createdAt.getTime() < cutoffMs) {
        kept.push(taskId);
        console.log(
          JSON.stringify({
            level: "info",
            event: "retention.keep",
            taskId,
            createdAt: createdAt.toISOString(),
            ageDays: Number(ageDays.toFixed(2)),
          }),
        );
        continue;
      }

      if (dryRun) {
        deleted.push(taskId);
        console.log(
          JSON.stringify({
            level: "info",
            event: "retention.dry_run_delete",
            taskId,
            createdAt: createdAt.toISOString(),
            ageDays: Number(ageDays.toFixed(2)),
          }),
        );
        continue;
      }

      await deleteTaskDir(taskId, config);
      deleted.push(taskId);
      console.log(
        JSON.stringify({
          level: "info",
          event: "retention.deleted",
          taskId,
          createdAt: createdAt.toISOString(),
          ageDays: Number(ageDays.toFixed(2)),
        }),
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      errors.push({ taskId, error: message });
      console.error(
        JSON.stringify({
          level: "error",
          event: "retention.error",
          taskId,
          message,
        }),
      );
    }
  }

  console.log(
    JSON.stringify({
      level: "info",
      event: "retention.summary",
      dryRun,
      deleted,
      kept: kept.length,
      errors,
      retentionDays: config.retentionDays,
      dataRoot: config.dataRoot,
    }),
  );

  return { deleted, kept: kept.length, errors };
}

async function main(): Promise<void> {
  const result = await runRetention();
  if (result.errors.length > 0) {
    process.exitCode = 1;
  }
}

const entry = process.argv[1] ?? "";
const invokedAsCli = /retention\.(ts|js)$/.test(entry);

if (invokedAsCli) {
  void main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
