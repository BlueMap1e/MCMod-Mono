import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import * as esbuild from "esbuild";

const pkg = JSON.parse(readFileSync("./package.json", "utf8"));
const iconSvg = readFileSync("./assets/icon.svg", "utf8").replace(/>\s+</g, "><").trim();
const iconDataUri = `data:image/svg+xml;base64,${Buffer.from(iconSvg, "utf8").toString("base64")}`;
const isWatch = process.argv.includes("--watch");
const isDev = process.argv.includes("--dev");
const isCopy = process.argv.includes("--copy");
const DEV_PORT = 17321;

const banner = `// ==UserScript==
// @name         MCMod-Mono
// @namespace    https://github.com/BlueMap1e/MCMod-Mono
// @version      ${pkg.version}
// @description  ${pkg.description}
// @author       BlueMap1e
// @icon         ${iconDataUri}
// @match        *://*.mcmod.cn/*
// @exclude      *://help.mcmod.cn/*
// @run-at       document-start
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        unsafeWindow
// ==/UserScript==
`;

/** @type {esbuild.BuildOptions} */
const buildOptions = {
  entryPoints: ["src/main.ts"],
  bundle: true,
  format: "iife",
  target: ["firefox115", "chrome115"],
  outfile: "dist/mcmod-mono.user.js",
  loader: {
    ".css": "text",
  },
  banner: {
    js: banner,
  },
  logLevel: "info",
};

if (isDev) {
  const ctx = await esbuild.context(buildOptions);
  await ctx.watch();

  const server = createServer((req, res) => {
    if (req.url?.startsWith("/mcmod-mono.user.js")) {
      try {
        const content = readFileSync("dist/mcmod-mono.user.js", "utf8");
        res.writeHead(200, {
          "Content-Type": "application/javascript; charset=utf-8",
          "Cache-Control": "no-store, no-cache, must-revalidate",
          "Access-Control-Allow-Origin": "*",
        });
        res.end(content);
      } catch {
        res.writeHead(503, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Bundle not ready yet.");
      }
      return;
    }
    res.writeHead(404);
    res.end("Not Found");
  });

  server.listen(DEV_PORT, "127.0.0.1", () => {
    console.log(`[dev] Serving http://127.0.0.1:${DEV_PORT}/mcmod-mono.user.js`);
  });
} else if (isWatch) {
  const ctx = await esbuild.context(buildOptions);
  await ctx.watch();
  console.log("Watching for changes...");
} else {
  await esbuild.build(buildOptions);
  if (isCopy) {
    execFileSync("pwsh", [
      "-NoProfile",
      "-Command",
      "Set-Clipboard -Value ([IO.File]::ReadAllText('dist/mcmod-mono.user.js', [Text.Encoding]::UTF8))",
    ]);
    console.log("Copied dist/mcmod-mono.user.js to clipboard.");
  }
}
