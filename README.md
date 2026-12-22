# MCMod-Mono

面向 `mcmod.cn` 的净室模块化用户脚本：去除历史样式与代码堆积，只保留最小必要的日常功能，并通过独立 `Feature` 模块保留清晰扩展性。

## 开发命令

```bash
npm install
npm run dev      # 启动监听并在 127.0.0.1:17321 提供无缓存本地脚本
npm run build    # 构建 dist/mcmod-mono.user.js
npm run check    # Biome + TypeScript + CSS 作用域静态检查 + 构建
npm run format   # 格式化代码
npm run fetch-page -- home https://www.mcmod.cn/  # 抓取原站页面 HTML/CSS 到 .cache/ 供本地查阅
```

## 目录结构

```text
src/
├── main.ts                  # 启动入口、页面标记 (data-page) 与 Feature 调度
├── settings.ts              # GM_getValue / GM_setValue 配置封装
├── types.ts                 # Feature 与设置类型定义
├── core/                    # console / logger / page 基础工具
├── features/                # 独立功能模块（每个功能单文件、可插拔）
└── styles/
    ├── tokens.css           # html.dark 夜间语义变量 (--mono-*)
    ├── night-common.css     # 全站最小夜间外壳
    └── pages/               # 按 data-page 严格隔离的页面夜间样式
```

## 浏览器控制台指令

按 `F12` 打开控制台（Console），可直接输入：

- `mcmodMono.status()` — 查看当前页面标记与夜间状态
- `mcmodMono.mode("dark" | "light" | "auto")` — 切换显示模式并持久化
- `mcmodMono.force(true | false)` — 临时强开/关闭未适配页面夜间模式
- `mcmodMono.reset()` — 恢复默认设置
