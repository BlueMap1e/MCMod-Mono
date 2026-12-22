export type LogLevel = "debug" | "info" | "warn" | "error";

export function log(level: LogLevel, scope: string, message: string): void {
  console[level](`[MCMod-Mono][${scope}] ${message}`);
}

export const logger = {
  debug: (scope: string, msg: string) => log("debug", scope, msg),
  info: (scope: string, msg: string) => log("info", scope, msg),
  warn: (scope: string, msg: string) => log("warn", scope, msg),
  error: (scope: string, msg: string) => log("error", scope, msg),
};
