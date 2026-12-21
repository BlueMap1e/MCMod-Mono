import { logger } from "./core/logger";
import { detectPage } from "./core/page";
import { formatShortcut } from "./core/shortcut";
import { themeFeature } from "./features/theme";
import { getSettings } from "./settings";
import type { Feature } from "./types";
import { mountControlPanel, togglePanel } from "./ui/mount";

function withRoot(fn: (root: HTMLElement) => void): void {
  if (document.documentElement) {
    fn(document.documentElement);
    return;
  }
  const observer = new MutationObserver(() => {
    if (document.documentElement) {
      observer.disconnect();
      fn(document.documentElement);
    }
  });
  observer.observe(document, { childList: true });
}

const pageTag = detectPage(new URL(window.location.href));
withRoot((root) => {
  root.dataset.page = pageTag;
});

const panelFeature: Feature = {
  id: "control-panel",
  name: "Shadow DOM 控制台",
  runAt: "ready",
  match: () => true,
  run: () => {
    mountControlPanel();
    if (typeof GM_registerMenuCommand === "function") {
      const shortcut = formatShortcut(getSettings().panelShortcut);
      GM_registerMenuCommand(`打开 MCMod-Mono 控制台 (${shortcut})`, () => togglePanel(true));
    }
  },
};

const features: Feature[] = [themeFeature, panelFeature];

function runFeatures(phase: "start" | "ready"): void {
  const url = new URL(window.location.href);

  for (const feature of features) {
    const targetPhase = feature.runAt ?? "ready";
    if (targetPhase !== phase) continue;
    if (!feature.match(url)) continue;

    try {
      void feature.run();
    } catch (error) {
      logger.error(feature.id, String(error));
      console.error(`[MCMod-Mono] Feature "${feature.id}" failed:`, error);
    }
  }
}

runFeatures("start");

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => runFeatures("ready"), {
    once: true,
  });
} else {
  runFeatures("ready");
}
