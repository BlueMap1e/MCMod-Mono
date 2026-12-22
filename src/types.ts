export interface Feature {
  id: string;
  name: string;
  /** 'start' runs immediately at document-start; 'ready' waits for DOMContentLoaded. */
  runAt?: "start" | "ready";
  match: (url: URL) => boolean;
  run: () => void | Promise<void>;
}

export type DarkModePreference = "auto" | "dark" | "light";

export interface MonoSettings {
  darkMode: DarkModePreference;
  forceNightOnUnadapted: boolean;
}
