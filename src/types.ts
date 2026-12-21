export interface Feature {
  id: string;
  name: string;
  /** 'start' runs immediately at document-start; 'ready' waits for DOMContentLoaded. */
  runAt?: "start" | "ready";
  match: (url: URL) => boolean;
  run: () => void | Promise<void>;
}

export type DarkModePreference = "auto" | "dark" | "light";

export interface ShortcutBinding {
  code: string;
  ctrlKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
  metaKey?: boolean;
}

export interface MonoSettings {
  darkMode: DarkModePreference;
  matrixSkin: boolean;
  forceNightOnUnadapted: boolean;
  panelShortcut: ShortcutBinding;
}
