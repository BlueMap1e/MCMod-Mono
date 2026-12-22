import { installConsoleBridge } from "./core/console";
import { logger } from "./core/logger";
import { detectPage } from "./core/page";
import { themeFeature } from "./features/theme";
import type { Feature } from "./types";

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

installConsoleBridge();

const features: Feature[] = [themeFeature];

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
