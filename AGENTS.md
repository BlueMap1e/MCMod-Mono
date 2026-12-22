# MCMod-Mono

Clean-room, modular userscript for `mcmod.cn`: minimal essential daily features, clean night readability, optional Matrix skin, and isolated Shadow DOM control panel.

## Commands
- `npm run check` — Biome + TypeScript + `check-styles.mjs` + esbuild bundle
- `npm run dev` — watch + serve `http://127.0.0.1:17321/mcmod-mono.user.js` (no-store)
- `npm run fetch-page -- <name> <url>` — fetch live `mcmod.cn` HTML + linked CSS into `.cache/pages/<name>/` (read-only evidence)

## Guardrails
1. **Live evidence before CSS**: Never guess selectors or copy CSS/colors from `MCModder` / `MCModder-Lite`. Inspect `.cache/pages/<name>/` (or user-provided DevTools output) first, and write minimal rules only for verified elements.
2. **One small unit per turn**: Change one visible block or one `Feature` module at a time. Wait for visual confirmation before expanding scope.
3. **Scoped & isolated styling**: Night tokens live in `src/styles/tokens.css` under `html.dark` (`--mono-*`). Night layers (`night-common.css`, `pages/<page>-night.css`) only adjust readability (no `border-radius`, no hardcoded colors, no new borders, no skin/geometry styling). Keep `src/ui/panel.css` self-contained. Follow [docs/styling-spec.md](docs/styling-spec.md).
4. **No unrequested subsystems**: Do not add runtime style diagnostics, visual judges, new panel tabs, or new dependencies without asking first.
5. **Never mask tool failures**: If a fetch/check/dev script fails, fix or report the script itself—never edit host CSS or business logic to hide the failure, and never claim visual correctness from `npm run check`.
6. **Safety & bundling**: Treat host DOM and remote data as untrusted (`textContent` / `setAttribute`, validated URLs). Bundle all dependencies at build time (no `@require`).
