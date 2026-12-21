export type LogLevel = "debug" | "info" | "warn" | "error";

export interface LogEntry {
  id: number;
  time: string;
  level: LogLevel;
  scope: string;
  message: string;
}

const MAX_LOGS = 300;
let nextId = 1;
const entries: LogEntry[] = [];
const listeners = new Set<() => void>();

function formatTime(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function emit(): void {
  for (const fn of listeners) fn();
}

export function log(level: LogLevel, scope: string, message: string): void {
  entries.push({
    id: nextId++,
    time: formatTime(new Date()),
    level,
    scope,
    message,
  });
  if (entries.length > MAX_LOGS) {
    entries.splice(0, entries.length - MAX_LOGS);
  }
  emit();
}

export const logger = {
  debug: (scope: string, msg: string) => log("debug", scope, msg),
  info: (scope: string, msg: string) => log("info", scope, msg),
  warn: (scope: string, msg: string) => log("warn", scope, msg),
  error: (scope: string, msg: string) => log("error", scope, msg),
};

export function getLogs(): readonly LogEntry[] {
  return entries;
}

export function clearLogs(): void {
  entries.length = 0;
  emit();
}

export function subscribeLogs(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
