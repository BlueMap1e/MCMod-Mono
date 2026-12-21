import { BUILD_MODE, BUILD_TIME } from "mono:build-info";
import { useEffect, useState } from "preact/hooks";
import { type LogEntry, type LogLevel, clearLogs, getLogs, subscribeLogs } from "../core/logger";
import { isNightAdaptedPage } from "../core/page";
import { formatShortcut, isModifierOnlyCode, matchesShortcut } from "../core/shortcut";
import {
  DEFAULT_PANEL_SHORTCUT,
  getSettings,
  subscribeSettings,
  updateSettings,
} from "../settings";
import type { DarkModePreference, MonoSettings } from "../types";

type TabId = "settings" | "logs";

interface ControlPanelProps {
  open: boolean;
  onToggle: (next?: boolean) => void;
}

const DARK_MODE_OPTIONS: { value: DarkModePreference; label: string }[] = [
  { value: "dark", label: "夜间" },
  { value: "light", label: "日间" },
  { value: "auto", label: "跟随系统" },
];

export function ControlPanel({ open, onToggle }: ControlPanelProps) {
  const [tab, setTab] = useState<TabId>("settings");
  const [settings, setSettings] = useState<MonoSettings>(() => getSettings());
  const [logs, setLogs] = useState<readonly LogEntry[]>(() => [...getLogs()]);
  const [levelFilter, setLevelFilter] = useState<LogLevel | "all">("all");
  const [recording, setRecording] = useState(false);

  useEffect(() => {
    const unsubSettings = subscribeSettings((next) => setSettings(next));
    const unsubLogs = subscribeLogs(() => setLogs([...getLogs()]));
    return () => {
      unsubSettings();
      unsubLogs();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (recording) {
        e.preventDefault();
        e.stopPropagation();
        if (e.code === "Escape") {
          setRecording(false);
          return;
        }
        if (isModifierOnlyCode(e.code)) return;
        if (!e.ctrlKey && !e.altKey && !e.shiftKey && !e.metaKey && !e.code.startsWith("F")) {
          return;
        }
        updateSettings({
          panelShortcut: {
            code: e.code,
            ctrlKey: e.ctrlKey || undefined,
            altKey: e.altKey || undefined,
            shiftKey: e.shiftKey || undefined,
            metaKey: e.metaKey || undefined,
          },
        });
        setRecording(false);
        return;
      }

      if (matchesShortcut(e, settings.panelShortcut)) {
        e.preventDefault();
        onToggle();
      } else if (e.key === "Escape" && open) {
        onToggle(false);
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [open, onToggle, recording, settings.panelShortcut]);

  const shortcutLabel = formatShortcut(settings.panelShortcut);
  const pageTag = document.documentElement.dataset.page ?? "unknown";
  const pageAdapted = isNightAdaptedPage(pageTag);

  const filteredLogs =
    levelFilter === "all" ? logs : logs.filter((entry) => entry.level === levelFilter);

  const handleCopyLogs = () => {
    const text = filteredLogs
      .map((l) => `[${l.time}] [${l.level.toUpperCase()}] [${l.scope}] ${l.message}`)
      .join("\n");
    void navigator.clipboard?.writeText(text);
  };

  return (
    <>
      <button
        type="button"
        class="mm-fab"
        title={`打开 MCMod-Mono 控制台 (${shortcutLabel})`}
        onClick={() => onToggle()}
      >
        <span class="mm-fab-dot" />
        <span>MONO</span>
      </button>

      {open && (
        <div
          class="mm-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) onToggle(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") onToggle(false);
          }}
        >
          <section class="mm-modal" aria-label="MCMod-Mono 控制台">
            <div class="mm-header">
              <div class="mm-title">
                <span>MCMod-Mono 控制台</span>
                <span class="mm-badge">
                  page: {pageTag}
                  {pageAdapted ? "" : " (未适配夜间)"}
                </span>
                <span class="mm-badge">
                  {BUILD_MODE} · {BUILD_TIME}
                </span>
              </div>
              <button
                type="button"
                class="mm-close"
                title="关闭 (Esc)"
                onClick={() => onToggle(false)}
              >
                ✕
              </button>
            </div>

            <div class="mm-tabs">
              <button
                type="button"
                class={`mm-tab ${tab === "settings" ? "active" : ""}`}
                onClick={() => setTab("settings")}
              >
                设置
              </button>
              <button
                type="button"
                class={`mm-tab ${tab === "logs" ? "active" : ""}`}
                onClick={() => setTab("logs")}
              >
                日志 ({logs.length})
              </button>
            </div>

            <div class="mm-body">
              {tab === "settings" && (
                <>
                  <h3 class="mm-section-title">外观与主题</h3>
                  <div class="mm-card">
                    <div class="mm-row">
                      <div>
                        <div class="mm-row-label">显示模式</div>
                        <div class="mm-row-desc">控制全站夜间可读性层（html.dark）</div>
                      </div>
                      <div class="mm-seg">
                        {DARK_MODE_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            class={`mm-seg-btn ${settings.darkMode === opt.value ? "active" : ""}`}
                            onClick={() => updateSettings({ darkMode: opt.value })}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div class="mm-row">
                      <div>
                        <div class="mm-row-label">未适配页面强制夜间</div>
                        <div class="mm-row-desc">
                          默认关闭以防止未适配页面出现白底浅字；调试新页面时可临时开启
                        </div>
                      </div>
                      <button
                        type="button"
                        class={`mm-btn ${settings.forceNightOnUnadapted ? "mm-btn-primary" : ""}`}
                        onClick={() =>
                          updateSettings({ forceNightOnUnadapted: !settings.forceNightOnUnadapted })
                        }
                      >
                        {settings.forceNightOnUnadapted ? "已开启" : "已关闭"}
                      </button>
                    </div>

                    <div class="mm-row">
                      <div>
                        <div class="mm-row-label">Matrix 皮肤</div>
                        <div class="mm-row-desc">独立皮肤门控（mm-matrix），与夜间模式解耦</div>
                      </div>
                      <button
                        type="button"
                        class={`mm-btn ${settings.matrixSkin ? "mm-btn-primary" : ""}`}
                        onClick={() => updateSettings({ matrixSkin: !settings.matrixSkin })}
                      >
                        {settings.matrixSkin ? "已开启" : "已关闭"}
                      </button>
                    </div>

                    <div class="mm-row">
                      <div>
                        <div class="mm-row-label">控制台快捷键</div>
                        <div class="mm-row-desc">
                          基于物理键位（e.code）匹配，中文输入法下同样生效
                        </div>
                      </div>
                      <div class="mm-toolbar-group">
                        <button
                          type="button"
                          class={`mm-btn ${recording ? "mm-btn-primary" : ""}`}
                          onClick={() => setRecording((prev) => !prev)}
                        >
                          {recording ? "请按下组合键 (Esc 取消)" : shortcutLabel}
                        </button>
                        <button
                          type="button"
                          class="mm-btn"
                          onClick={() => {
                            setRecording(false);
                            updateSettings({ panelShortcut: { ...DEFAULT_PANEL_SHORTCUT } });
                          }}
                        >
                          默认
                        </button>
                      </div>
                    </div>
                  </div>

                  <p class="mm-hint">
                    提示：按 {shortcutLabel}{" "}
                    可随时呼出或关闭此面板。后续迁移或新增的功能模块将按分组自动接入此处。
                  </p>
                </>
              )}

              {tab === "logs" && (
                <>
                  <div class="mm-toolbar">
                    <div class="mm-toolbar-group">
                      {(["all", "info", "warn", "error", "debug"] as const).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          class={`mm-btn ${levelFilter === lvl ? "mm-btn-primary" : ""}`}
                          onClick={() => setLevelFilter(lvl)}
                        >
                          {lvl === "all" ? "全部" : lvl.toUpperCase()}
                        </button>
                      ))}
                    </div>
                    <div class="mm-toolbar-group">
                      <button type="button" class="mm-btn" onClick={handleCopyLogs}>
                        复制
                      </button>
                      <button type="button" class="mm-btn" onClick={() => clearLogs()}>
                        清空
                      </button>
                    </div>
                  </div>

                  {filteredLogs.length === 0 ? (
                    <div class="mm-empty">暂无日志记录</div>
                  ) : (
                    <div class="mm-list">
                      {[...filteredLogs].reverse().map((entry) => (
                        <div key={entry.id} class="mm-log-item">
                          <span class="mm-hint">{entry.time}</span>
                          <span class={`mm-lvl-${entry.level}`}>{entry.level.toUpperCase()}</span>
                          <span>[{entry.scope}]</span>
                          <span>{entry.message}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </section>
        </div>
      )}
    </>
  );
}
