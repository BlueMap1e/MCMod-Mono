import type { MonoSettings } from "./types";

const STORAGE_KEY = "mcmod_mono_settings";

export const DEFAULT_PANEL_SHORTCUT = {
  altKey: true,
  code: "Backquote",
} as const;

const DEFAULTS: MonoSettings = {
  darkMode: "dark",
  matrixSkin: false,
  forceNightOnUnadapted: false,
  panelShortcut: { ...DEFAULT_PANEL_SHORTCUT },
};

type SettingsListener = (settings: MonoSettings) => void;
const listeners = new Set<SettingsListener>();

export function getSettings(): MonoSettings {
  try {
    const raw =
      typeof GM_getValue === "function"
        ? GM_getValue<string>(STORAGE_KEY, "")
        : (localStorage.getItem(STORAGE_KEY) ?? "");

    if (!raw) return { ...DEFAULTS, panelShortcut: { ...DEFAULT_PANEL_SHORTCUT } };
    const parsed = JSON.parse(raw) as Partial<MonoSettings>;
    return {
      ...DEFAULTS,
      ...parsed,
      panelShortcut: parsed.panelShortcut?.code
        ? parsed.panelShortcut
        : { ...DEFAULT_PANEL_SHORTCUT },
    };
  } catch {
    return { ...DEFAULTS };
  }
}

export function updateSettings(patch: Partial<MonoSettings>): MonoSettings {
  const next = { ...getSettings(), ...patch };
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

  return next;
}

export function subscribeSettings(listener: SettingsListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
