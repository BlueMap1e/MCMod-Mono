# mcmod.cn Host Quirks & CSS Reference

Practical notes on `mcmod.cn` host DOM and CSS behavior to avoid repeated trial-and-error.

## 1. `document-start` Injection & Dark Mode

- **`documentElement` / `head` may be `null` at `document-start`**: Wait with a `MutationObserver` before setting `dataset` or classes on `document.documentElement` or appending `<style>`.
- **Keep injected `<style>` at the end of `<head>`**: Re-append your `<style>` on `DOMContentLoaded` so it wins source-order ties against site `<link>` stylesheets.
- **`color-scheme: dark` trap**: The host `body` does not always declare an explicit background color. Applying `color-scheme: dark` before dark background/text rules are active turns the UA canvas dark while leaving unstyled dark text unreadable.

## 2. Homepage (`www.mcmod.cn/`)

- **Pagination buttons**: `.pages_system .Pbtn, .pages_system .Pbtn_on` carry `background-color: rgb(255, 255, 255) !important;`, requiring `!important` in dark mode.
- **Lazy category cards**: The white background is on `.class_block .left .list .name a` itself (`position: absolute`), not `.name`; outer light borders sit on `.frame` and `.block img`.
- **Hover & inline styles**: `#random_refresh:hover`, `#new_more:hover`, `#edit_more:hover` hardcode `rgb(249, 249, 249)` via ID selectors; `.un_links li` uses inline `border-top: 1px solid #EEE`.
- **Top sub-nav (`.m_menu .m_center`)**: `.m_menu` carries inline `opacity: 0.77`, so a semi-transparent surface lets the bright banner bleed through; `li` items also have light vertical borders.
- **Tag cloud (`.tag_block`)**: Tag links carry inline `style="color:..."` that overrides non-`!important` dark rules.
- **Float-collapsed containers**: Legacy float wrappers can have `height: 0px` while still reporting `background-color: #ffffff` in `getComputedStyle`.
- **Left-column tabs**: `.news_block` uses a 250ms hover-to-click state machine driven by `attr("i")`—custom tabs must not collide with reserved `i` values.

## 3. Item / Class / Modpack Pages

- **Right-floating `.item-data` avoidance**: `.itemname`, `.item-give`, `.common-text-menu:not(.style-vertical)`, `.quote_text`, `.common-text-title-1~3`, and `.common-text .figure` should use BFC (`display: flow-root` or `flex` + `width: auto`) to wrap cleanly beside `.item-data` instead of hardcoding `calc(100% - 260px)`.
- **AdSense placeholders**: Broad card selectors under `.center .main > div` should exclude `:has(> ins.adsbygoogle)` so empty ad containers do not get padded boxes.

## 4. Server-Rendered `<style>` & UEditor

- **Page-level `<style>`**: Wallpaper styles and `.item-list-table` theme rules can share a single server `<style>` block. Strip/restore rules via CSSOM (`sheet.cssRules`) rather than setting `style.disabled = true`.
- **UEditor iframe**: The editor lives inside an asynchronously loaded iframe. To prevent white flash in dark mode, hide unstyled iframes (`html.dark .edui-editor-iframeholder iframe:not([data-mm-styled]) { visibility: hidden; }`) and mark them once themed (with a timeout fallback).

## 5. Tampermonkey Sandbox (Firefox)

- Firefox Tampermonkey Xray wrappers block reading top-level page `var` globals directly from content script scope. Mirror needed state on the userscript side or attach native capture-phase listeners.
