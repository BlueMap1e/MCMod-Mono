export const NIGHT_ADAPTED_PAGES = new Set<string>(["home"]);

export function detectPage(url: URL): string {
  const { hostname, pathname } = url;
  if (hostname.startsWith("bbs.")) return "bbs";
  if (hostname.startsWith("center.") || pathname.startsWith("/center")) return "center";
  if (pathname === "/" || pathname === "/index.html") return "home";
  if (pathname.startsWith("/item/add") || pathname.startsWith("/item/edit")) return "edit";
  if (pathname.startsWith("/item/")) return "item";
  if (pathname.startsWith("/class/")) return "class";
  if (pathname.startsWith("/modpack/")) return "modpack";
  return "other";
}

export function isNightAdaptedPage(page: string): boolean {
  return NIGHT_ADAPTED_PAGES.has(page);
}
