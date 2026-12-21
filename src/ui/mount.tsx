import { render } from "preact";
import { logger } from "../core/logger";
import { ControlPanel } from "./ControlPanel";
import panelCss from "./panel.css";

const HOST_ID = "mcmod-mono-panel-host";

let isOpen = false;
let shadowRoot: ShadowRoot | null = null;

function renderPanel(): void {
  if (!shadowRoot) return;
  const mountNode = shadowRoot.getElementById("mm-app");
  if (!mountNode) return;
  render(<ControlPanel open={isOpen} onToggle={togglePanel} />, mountNode);
}

export function togglePanel(force?: boolean): void {
  isOpen = force === undefined ? !isOpen : force;
  renderPanel();
}

export function mountControlPanel(): void {
  if (!document.body || document.getElementById(HOST_ID)) return;

  const host = document.createElement("div");
  host.id = HOST_ID;
  shadowRoot = host.attachShadow({ mode: "open" });

  const style = document.createElement("style");
  style.textContent = panelCss;

  const app = document.createElement("div");
  app.id = "mm-app";

  shadowRoot.append(style, app);
  document.body.appendChild(host);

  renderPanel();
  logger.info("ui", "Shadow DOM 控制台已挂载");
}
