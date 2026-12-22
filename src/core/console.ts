import { getSettings, isValidDarkMode, resetSettings, updateSettings } from "../settings";
import { logger } from "./logger";
import { detectPage, isNightAdaptedPage } from "./page";

function toPageValue<T>(value: T, targetWindow: object): T {
  return typeof cloneInto === "function" ? cloneInto(value, targetWindow) : value;
}

/**
 * Expose minimal validated night-mode controls on the page window for F12 Console use.
 * Never exposes raw GM storage or privileged APIs.
 */
export function installConsoleBridge(): void {
  const targetWindow = (typeof unsafeWindow !== "undefined"
    ? unsafeWindow
    : window) as unknown as Record<string, unknown>;

  const mode = (next?: unknown) => {
    if (next === undefined) {
      const current = getSettings().darkMode;
      logger.info("console", `当前模式: ${current}（可选: "dark" | "light" | "auto"）`);
      return current;
    }
    if (!isValidDarkMode(next)) {
      logger.warn("console", '无效模式，请传入 "dark"、"light" 或 "auto"');
      return getSettings().darkMode;
    }
    const updated = updateSettings({ darkMode: next });
    return updated.darkMode;
  };

  const force = (next?: unknown) => {
    if (next === undefined) {
      const current = getSettings().forceNightOnUnadapted;
      logger.info("console", `未适配页面强开夜间: ${current}（传入 true / false 切换）`);
      return current;
    }
    if (typeof next !== "boolean") {
      logger.warn("console", "无效参数，请传入 true 或 false");
      return getSettings().forceNightOnUnadapted;
    }
    const updated = updateSettings({ forceNightOnUnadapted: next });
    return updated.forceNightOnUnadapted;
  };

  const status = () => {
    const page = detectPage(new URL(window.location.href));
    const adapted = isNightAdaptedPage(page);
    const settings = getSettings();
    const darkActive = document.documentElement?.classList.contains("dark") ?? false;
    const summary = {
      page,
      adapted,
      darkActive,
      darkMode: settings.darkMode,
      forceNightOnUnadapted: settings.forceNightOnUnadapted,
    };
    logger.info("console", JSON.stringify(summary));
    return toPageValue(summary, targetWindow);
  };

  const reset = () => {
    const updated = resetSettings();
    logger.info("console", "已恢复默认夜间设置");
    return toPageValue(updated, targetWindow);
  };

  if (typeof exportFunction === "function" && typeof cloneInto === "function") {
    const api = cloneInto({}, targetWindow);
    exportFunction(mode, api, { defineAs: "mode" });
    exportFunction(force, api, { defineAs: "force" });
    exportFunction(status, api, { defineAs: "status" });
    exportFunction(reset, api, { defineAs: "reset" });
    targetWindow.mcmodMono = api;
    return;
  }

  targetWindow.mcmodMono = { mode, force, status, reset };
}
