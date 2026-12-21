import { mkdirSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

const [pageName, targetUrl] = process.argv.slice(2);

if (!pageName || !targetUrl) {
  console.error("Usage: npm run fetch-page -- <name> <url>");
  console.error("Example: npm run fetch-page -- home https://www.mcmod.cn/");
  process.exit(1);
}

if (!/^[a-z0-9_-]+$/i.test(pageName)) {
  console.error(`Invalid page name "${pageName}": use letters, digits, "-" or "_".`);
  process.exit(1);
}

let parsedUrl;
try {
  parsedUrl = new URL(targetUrl);
} catch {
  console.error(`Invalid URL: ${targetUrl}`);
  process.exit(1);
}

if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
  console.error(`Unsupported protocol: ${parsedUrl.protocol}`);
  process.exit(1);
}

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "zh-CN,zh;q=0.9",
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const res = await fetch(parsedUrl.href, { headers: HEADERS, redirect: "follow" });
const html = await res.text();
const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
const title = titleMatch ? titleMatch[1].trim() : "";

if (!res.ok) {
  console.error(`Fetch failed: HTTP ${res.status} (${res.statusText}) for ${parsedUrl.href}`);
  process.exit(1);
}

if (title.includes("安全验证") || html.slice(0, 4000).includes("安全验证")) {
  console.error(`Blocked by site verification ("安全验证") for ${parsedUrl.href}. Stop here.`);
  process.exit(1);
}

const outDir = join(".cache", "pages", pageName);
const cssDir = join(outDir, "css");
mkdirSync(cssDir, { recursive: true });
writeFileSync(join(outDir, "page.html"), html, "utf8");

// Extract stylesheet hrefs from <link> tags
const linkRegex = /<link\b[^>]*>/gi;
const seenUrls = new Set();
const cssUrls = [];

for (const match of html.matchAll(linkRegex)) {
  const tag = match[0];
  const isStylesheet = /\brel\s*=\s*["']?stylesheet["']?/i.test(tag);
  const hrefMatch = tag.match(/\bhref\s*=\s*["']([^"']+)["']/i);
  if (!hrefMatch) continue;
  const rawHref = hrefMatch[1].trim();
  if (!isStylesheet && !/\.css(\?|$)/i.test(rawHref)) continue;

  let resolved;
  try {
    resolved = new URL(rawHref, parsedUrl).href;
  } catch {
    continue;
  }
  if (seenUrls.has(resolved)) continue;
  seenUrls.add(resolved);
  cssUrls.push(resolved);
}

const stylesheets = [];
const usedFilenames = new Set();

for (const cssUrl of cssUrls) {
  await sleep(150);
  const u = new URL(cssUrl);
  let baseName = basename(u.pathname) || "style.css";
  if (!baseName.endsWith(".css")) baseName += ".css";
  baseName = baseName.replace(/[^a-zA-Z0-9._-]/g, "_");

  let fileName = baseName;
  let counter = 2;
  while (usedFilenames.has(fileName)) {
    fileName = baseName.replace(/\.css$/, `-${counter++}.css`);
  }
  usedFilenames.add(fileName);

  try {
    const cssRes = await fetch(cssUrl, {
      headers: { ...HEADERS, Accept: "text/css,*/*;q=0.1", Referer: parsedUrl.href },
      redirect: "follow",
    });
    if (!cssRes.ok) {
      stylesheets.push({ url: cssUrl, file: null, status: cssRes.status, bytes: 0 });
      continue;
    }
    const cssText = await cssRes.text();
    writeFileSync(join(cssDir, fileName), cssText, "utf8");
    stylesheets.push({
      url: cssUrl,
      file: `css/${fileName}`,
      status: cssRes.status,
      bytes: Buffer.byteLength(cssText, "utf8"),
    });
  } catch (err) {
    stylesheets.push({
      url: cssUrl,
      file: null,
      status: 0,
      bytes: 0,
      error: String(err),
    });
  }
}

const manifest = {
  name: pageName,
  url: parsedUrl.href,
  fetchedAt: new Date().toISOString(),
  status: res.status,
  title,
  htmlBytes: Buffer.byteLength(html, "utf8"),
  stylesheets,
};

writeFileSync(join(outDir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");

const okCss = stylesheets.filter((s) => s.file !== null).length;
console.log(`Fetched "${pageName}" (${res.status}, ${manifest.htmlBytes} B) -> ${outDir}`);
console.log(`Title: ${title}`);
console.log(`Stylesheets: ${okCss}/${stylesheets.length} saved to ${cssDir}`);
