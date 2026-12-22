import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, join } from "node:path";

const errors = [];
const warnings = [];

const DISALLOWED_BORDER_SHORTHANDS = new Set([
  "border",
  "border-top",
  "border-right",
  "border-bottom",
  "border-left",
  "border-inline",
  "border-inline-start",
  "border-inline-end",
  "border-block",
  "border-block-start",
  "border-block-end",
  "border-width",
  "border-style",
]);

const HARDCODED_COLOR_RE = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|color-mix)\s*\(/i;

function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

function stripUrlArgs(value) {
  return value.replace(/url\((?:[^)(]+|\([^)(]*\))*\)/gi, "url()");
}

function extractBlocks(css) {
  const clean = stripComments(css);
  const blocks = [];
  let depth = 0;
  let selectorStart = 0;
  let blockStart = -1;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (ch === "{") {
      if (depth === 0) blockStart = i;
      depth++;
    } else if (ch === "}") {
      depth--;
      if (depth === 0 && blockStart !== -1) {
        blocks.push({
          selector: clean.slice(selectorStart, blockStart).trim(),
          body: clean.slice(blockStart + 1, i).trim(),
        });
        selectorStart = i + 1;
        blockStart = -1;
      }
    }
  }
  return blocks;
}

function parseDeclarations(body) {
  const declarations = [];
  let current = "";
  let parenDepth = 0;
  let quote = "";

  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (quote) {
      if (ch === quote && body[i - 1] !== "\\") quote = "";
      current += ch;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === "(") parenDepth++;
    else if (ch === ")" && parenDepth > 0) parenDepth--;

    if (ch === ";" && parenDepth === 0) {
      const colonIdx = current.indexOf(":");
      if (colonIdx !== -1) {
        declarations.push({
          prop: current.slice(0, colonIdx).trim().toLowerCase(),
          value: current.slice(colonIdx + 1).trim(),
        });
      }
      current = "";
      continue;
    }
    current += ch;
  }

  const colonIdx = current.indexOf(":");
  if (colonIdx !== -1) {
    declarations.push({
      prop: current.slice(0, colonIdx).trim().toLowerCase(),
      value: current.slice(colonIdx + 1).trim(),
    });
  }

  return declarations;
}

function isBorderClearValue(value) {
  return /^(?:0(?:px)?|none)(?:\s+!important)?$/i.test(value.trim());
}

function checkNightFile(filePath, requiredPrefix, maxLines) {
  if (!existsSync(filePath)) return;
  const raw = readFileSync(filePath, "utf8");
  const lineCount = raw.split(/\r?\n/).length;
  if (lineCount > maxLines) {
    warnings.push(
      `${filePath}: 当前 ${lineCount} 行，已超过建议上限 ${maxLines} 行，请检查是否出现职责膨胀`,
    );
  }

  const blocks = extractBlocks(raw);

  for (const { selector, body } of blocks) {
    if (!selector || selector.startsWith("@")) continue;
    for (const part of selector.split(",")) {
      const s = part.trim();
      if (!s) continue;
      if (!s.startsWith(requiredPrefix)) {
        errors.push(`${filePath}: 选择器必须以 "${requiredPrefix}" 开头 -> "${s}"`);
      }
    }

    for (const { prop, value } of parseDeclarations(body)) {
      if (prop.includes("radius")) {
        errors.push(`${filePath}: 夜间层禁止出现圆角属性 "${prop}"（几何改造应放在独立皮肤层）`);
      }

      if (DISALLOWED_BORDER_SHORTHANDS.has(prop) && !isBorderClearValue(value)) {
        errors.push(
          `${filePath}: 夜间层禁止使用 "${prop}: ${value}" 新增或重设边框（请改用 border-*-color 压暗既有边框，或仅用 0/none 去边）`,
        );
      }

      const sanitizedValue = stripUrlArgs(value);
      if (HARDCODED_COLOR_RE.test(sanitizedValue)) {
        errors.push(
          `${filePath}: 夜间层禁止硬编码颜色字面量 "${prop}: ${value}"（请统一引用 tokens.css 的 var(--mono-*)）`,
        );
      }
    }
  }
}

// 1. Check tokens.css
const tokensPath = "src/styles/tokens.css";
if (existsSync(tokensPath)) {
  const blocks = extractBlocks(readFileSync(tokensPath, "utf8"));
  for (const { selector, body } of blocks) {
    if (selector !== "html.dark") {
      errors.push(`${tokensPath}: 变量仅允许定义在 "html.dark" 下 -> "${selector}"`);
    }
    for (const match of body.matchAll(/(--[a-zA-Z0-9_-]+)\s*:/g)) {
      const name = match[1];
      if (!name.startsWith("--mono-") || name.includes("radius")) {
        errors.push(`${tokensPath}: 变量必须以 "--mono-" 开头且不含 radius -> "${name}"`);
      }
    }
  }
}

// 2. Check night-common.css
checkNightFile("src/styles/night-common.css", "html.dark", 80);

// 3. Check pages/*-night.css
const pagesDir = "src/styles/pages";
if (existsSync(pagesDir)) {
  for (const file of readdirSync(pagesDir)) {
    if (!file.endsWith("-night.css")) continue;
    const pageName = basename(file, "-night.css");
    checkNightFile(join(pagesDir, file), `html.dark[data-page="${pageName}"]`, 180);
  }
}

// 4. Check Shadow DOM panel.css stays self-contained
const panelCssPath = "src/ui/panel.css";
if (existsSync(panelCssPath)) {
  const raw = stripComments(readFileSync(panelCssPath, "utf8"));
  if (/--(?:mm|mono)-/.test(raw)) {
    errors.push(`${panelCssPath}: Shadow DOM 样式禁止引用宿主 --mm-* / --mono-* 变量`);
  }
}

for (const warning of warnings) {
  console.warn(`CSS 提示: ${warning}`);
}

if (errors.length > 0) {
  console.error(`CSS 静态护栏检查失败:\n${errors.map((e) => `  - ${e}`).join("\n")}`);
  process.exit(1);
}

console.log("CSS guardrails check passed.");
