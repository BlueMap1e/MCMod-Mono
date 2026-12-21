import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, join } from "node:path";

const errors = [];

function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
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

function checkNightFile(filePath, requiredPrefix) {
  if (!existsSync(filePath)) return;
  const raw = readFileSync(filePath, "utf8");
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
    if (/\bborder-radius\s*:/.test(body)) {
      errors.push(`${filePath}: 夜间层禁止出现 border-radius（留给 Matrix 层）`);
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
checkNightFile("src/styles/night-common.css", "html.dark");

// 3. Check pages/*-night.css
const pagesDir = "src/styles/pages";
if (existsSync(pagesDir)) {
  for (const file of readdirSync(pagesDir)) {
    if (!file.endsWith("-night.css")) continue;
    const pageName = basename(file, "-night.css");
    checkNightFile(join(pagesDir, file), `html.dark[data-page="${pageName}"]`);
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

if (errors.length > 0) {
  console.error(`CSS 静态护栏检查失败:\n${errors.map((e) => `  - ${e}`).join("\n")}`);
  process.exit(1);
}

console.log("CSS guardrails check passed.");
