import type { DarkModePreference, MonoSettings } from "./types";

const STORAGE_KEY = "mcmod_mono_settings";

const DEFAULTS: MonoSettings = {
  darkMode: "dark",
  forceNightOnUnadapted: false,
};

type SettingsListener = (settings: MonoSettings) => void;
const listeners = new Set<SettingsListener>();

export function isValidDarkMode(value: unknown): value is DarkModePreference {
  return value === "dark" || value === "light" || value === "auto";
}

function saveSettings(next: MonoSettings): void {
  const serialized = JSON.stringify(next);
  try {
    if (typeof GM_setValue === "function") {
      GM_setValue(STORAGE_KEY, serialized);
    } else {
      localStorage.setItem(STORAGE_KEY, serialized);
    }
  } catch {
    // Ignore storage errors in restricted contexts
  }

  for (const listener of listeners) {
    listener(next);
  }
}

export function getSettings(): MonoSettings {
  try {
    const raw =
      typeof GM_getValue === "function"
        ? GM_getValue<string>(STORAGE_KEY, "")
        : (localStorage.getItem(STORAGE_KEY) ?? "");

    if (!raw) return { ...DEFAULTS };
    const parsed = JSON.parse(raw) as Partial<MonoSettings>;
    return {
      darkMode: isValidDarkMode(parsed.darkMode) ? parsed.darkMode : DEFAULTS.darkMode,
      forceNightOnUnadapted:
        typeof parsed.forceNightOnUnadapted === "boolean"
          ? parsed.forceNightOnUnadapted
          : DEFAULTS.forceNightOnUnadapted,
    };
  } catch {
    return { ...DEFAULTS };
  }
}

export function updateSettings(patch: Partial<MonoSettings>): MonoSettings {
  const current = getSettings();
  const next: MonoSettings = {
    darkMode: isValidDarkMode(patch.darkMode) ? patch.darkMode : current.darkMode,
    forceNightOnUnadapted:
      typeof patch.forceNightOnUnadapted === "boolean"
        ? patch.forceNightOnUnadapted
        : current.forceNightOnUnadapted,
  };
  saveSettings(next);
  return next;
}

export function resetSettings(): MonoSettings {
  const next = { ...DEFAULTS };
  saveSettings(next);
  return next;
}

export function subscribeSettings(listener: SettingsListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
