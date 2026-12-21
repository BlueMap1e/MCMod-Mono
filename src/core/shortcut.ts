import type { ShortcutBinding } from "../types";

const MODIFIER_CODES = new Set([
  "AltLeft",
  "AltRight",
  "ControlLeft",
  "ControlRight",
  "ShiftLeft",
  "ShiftRight",
  "MetaLeft",
  "MetaRight",
]);

const CODE_LABELS: Record<string, string> = {
  Backquote: "`",
  Minus: "-",
  Equal: "=",
  BracketLeft: "[",
  BracketRight: "]",
  Backslash: "\\",
  Semicolon: ";",
  Quote: "'",
  Comma: ",",
  Period: ".",
  Slash: "/",
  Space: "Space",
};

export function isModifierOnlyCode(code: string): boolean {
  return MODIFIER_CODES.has(code);
}

export function formatCodeLabel(code: string): string {
  if (CODE_LABELS[code]) return CODE_LABELS[code];
  if (code.startsWith("Key")) return code.slice(3);
  if (code.startsWith("Digit")) return code.slice(5);
  return code;
}

export function formatShortcut(binding: ShortcutBinding): string {
  const parts: string[] = [];
  if (binding.ctrlKey) parts.push("Ctrl");
  if (binding.altKey) parts.push("Alt");
  if (binding.shiftKey) parts.push("Shift");
  if (binding.metaKey) parts.push("Meta");
  parts.push(formatCodeLabel(binding.code));
  return parts.join("+");
}

export function matchesShortcut(e: KeyboardEvent, binding: ShortcutBinding): boolean {
  return (
    e.code === binding.code &&
    Boolean(binding.ctrlKey) === e.ctrlKey &&
    Boolean(binding.altKey) === e.altKey &&
    Boolean(binding.shiftKey) === e.shiftKey &&
    Boolean(binding.metaKey) === e.metaKey
  );
}
