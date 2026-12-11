import { randomUUID } from "node:crypto";

export type LogFields = Record<string, string | number | boolean | null | undefined>;

export function requestId(): string {
  return randomUUID();
}

export function logInfo(event: string, fields: LogFields = {}): void {
  console.log(
    JSON.stringify({
      level: "info",
      event,
      ts: new Date().toISOString(),
      ...fields,
    }),
  );
}

export function logError(event: string, fields: LogFields = {}): void {
  console.error(
    JSON.stringify({
      level: "error",
      event,
      ts: new Date().toISOString(),
      ...fields,
    }),
  );
}
