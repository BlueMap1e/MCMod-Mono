import { logger } from "../core/logger";
import { detectPage, isNightAdaptedPage } from "../core/page";
import { getSettings, subscribeSettings } from "../settings";
import nightCommonCss from "../styles/night-common.css";
import homeNightCss from "../styles/pages/home-night.css";
import tokensCss from "../styles/tokens.css";
import type { DarkModePreference, Feature, MonoSettings } from "../types";

const DARK_CLASS = "dark";
const MATRIX_CLASS = "mm-matrix";
const STYLE_ID = "mcmod-mono-theme";

function resolveIsDark(pref: DarkModePreference): boolean {
  if (pref === "dark") return true;
  if (pref === "light") return false;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? true;
}

function toggleRootClass(className: string, force: boolean): void {
  if (document.documentElement) {
    document.documentElement.classList.toggle(className, force);
    return;
  }
  const observer = new MutationObserver(() => {
    if (document.documentElement) {
      observer.disconnect();
      document.documentElement.classList.toggle(className, force);
    }
  });
  observer.observe(document, { childList: true });
}

function injectStyle(css: string): void {
  if (!css.trim()) return;
  const attach = () => {
    if (document.getElementById(STYLE_ID)) return;
    const target = document.head ?? document.documentElement;
    if (!target) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = css;
    target.appendChild(style);
  };

  if (document.head ?? document.documentElement) {
    attach();
  } else {
    const observer = new MutationObserver(() => {
      if (document.head ?? document.documentElement) {
        observer.disconnect();
        attach();
      }
    });
    observer.observe(document, { childList: true, subtree: true });
  }

  document.addEventListener(
    "DOMContentLoaded",
    () => {
      const el = document.getElementById(STYLE_ID);
      if (el && document.head && document.head.lastElementChild !== el) {
        document.head.appendChild(el);
      }
    },
    { once: true },
  );
}

export const themeFeature: Feature = {
  id: "theme",
  name: "夜间模式与 Matrix 皮肤门控",
  runAt: "start",
  match: () => true,
  run: () => {
    const page = detectPage(new URL(window.location.href));
    const adapted = isNightAdaptedPage(page);

    const shouldEnableDark = (s: MonoSettings) =>
      (adapted || s.forceNightOnUnadapted) && resolveIsDark(s.darkMode);

    const applyTheme = (s: MonoSettings) => {
      toggleRootClass(DARK_CLASS, shouldEnableDark(s));
      toggleRootClass(MATRIX_CLASS, s.matrixSkin);
    };

    const settings = getSettings();
    applyTheme(settings);
    injectStyle([tokensCss, nightCommonCss, homeNightCss].filter((s) => s.trim()).join("\n"));
    logger.info(
      "theme",
      adapted
        ? `已应用主题 (page=${page}, mode=${settings.darkMode}, matrix=${settings.matrixSkin})`
        : `当前页未适配夜间 (${page})，已跳过暗色以防破版 (force=${settings.forceNightOnUnadapted})`,
    );

    subscribeSettings((next) => {
      applyTheme(next);
      logger.info(
        "theme",
        `主题已更新 (page=${page}, dark=${shouldEnableDark(next)}, matrix=${next.matrixSkin})`,
      );
    });

    window.matchMedia?.("(prefers-color-scheme: dark)").addEventListener("change", () => {
      const latest = getSettings();
      if (latest.darkMode === "auto") {
        toggleRootClass(DARK_CLASS, shouldEnableDark(latest));
        logger.info("theme", "系统配色变化，已同步夜间状态");
      }
    });
  },
};
