# AGENTS.md — quiteer-react-template

> React 19 后台管理端起手模板（与 `quiteer-forge` / `quiteer-registry` 配套）。
> 本文件只做路由与高频红线速查；**确定性检查与完整权威白名单以 `qforge` CLI（`qforge catalog --json`）为唯一权威**。
> **单一写入权**：本文件与 `CLAUDE.md` 仅限用户本人 + 架构端（经拍板后）维护，所有本地 Coding Harness 与业务 Agent 一律只读禁改（发现过时仅口头提建议）。

## 1. 定位与边界
- **严禁外部 Coding Harness 直接手改业务源码（铁律）**：本仓库所有业务需求开发与 Bug 热修（`src/**`、`vite.config.ts`、`index.html` 等）**必须通过 `qforge` 完整编排流程（`plan → approve → implement → gates → score`）执行并留存独立 Trace**；Codex / Claude Code / Antigravity 等宿主会话仅负责下发需求、门禁监督、验收与 Git 合并，**严禁绕过 `qforge` 直接修改业务源码**（除非用户本人在当轮明确书面特批「允许手改」）。
- 严禁将 `quiteer-forge` 装进 `package.json`；门禁由外部 `qforge --repo <path>` 零侵入挂载。
- 业务代码与公司私有数据严格隔离，严禁写入内部域名、接口原文或密钥。

## 2. 受保护只读路径（业务 AI 禁止修改）
- `AGENTS.md`、`CLAUDE.md`
- `tsconfig.json`、`lefthook.yml`、`components.json`、`oxlint.json` / `.oxlintrc.json`、`oxfmt.json` / `.oxfmtrc.json`
- `src/components/ui/`（私有 shadcn 区块，来源见 `components.json` 的 `@quiteer` Registry；受控安装回执例外）
- `src/sdk/`（统一导出见 `src/sdk/index.ts`：`auth.tsx` / `http.ts` / `telemetry.ts` / `cn.ts` / `schema.d.ts`）

> 若确需调整底座或配置，请走人工确认并在模板/底座仓独立提交，不要夹带在业务需求 PR 中。

## 3. 目录与模块约定
- 新增业务模块放 `src/features/<module>/`：
  - 纯计算、联动校验、状态转换收敛到 `src/features/<module>/logic.ts`（便于黑盒 Vitest 单测）。
  - **严禁跨 feature 引用**（含 `@/features/<other>/...` 与 `../<other>/...`）；共享逻辑下沉到 `src/sdk/` 或 `quiteer-registry`。
- 路由统一维护在 `src/router.tsx`（TanStack Router）；API 类型来自 `src/sdk/schema.d.ts`。
- 联调 mock 放 `src/mocks/`；样式语义 Token 维护在 `src/styles/`。

## 4. 技术栈红线速查（以 `qforge catalog --json` 为准）
- **禁止新增/导入**：`axios`、`react-router` / `react-router-dom`、`dayjs` / `moment`、`lodash` / `lodash-es`、`ahooks`、`xlsx`（`i18next` / `react-i18next` 按需准入）。
- **统一替代**：请求走 `@/sdk`（`openapi-fetch` + TanStack Query）；日期用 `date-fns`；工具用 `es-toolkit`；Hooks 用 `usehooks-ts`；导出用 `exceljs`；状态持久化用 Zustand `persist`。
- **业务层禁区**（`src/sdk/**`、`src/mocks/**`、`*.test.ts(x)` 豁免）：
  - 禁裸 `fetch()`、禁直接读写 `localStorage`、禁直接引入 `@sentry/react`。
  - 禁手写内联 `<svg>`（改用 `lucide-react` 或 `vite-plugin-svgr`）。
  - 禁裸写原生 `<select>` / `<dialog>`（优先复用 `src/components/ui/` 受控 shadcn / `@quiteer` 区块）。
  - 禁在 Tailwind 任意值 `[...]` 内硬编码 `#hex`、`rgb()`/`rgba()`、`hsl()`/`hsla()`、`oklch()`（含渐变与阴影），改用语义 Token。
  - **严禁新增逃生注释**：`oxlint-disable`、`ast-grep-ignore`、`@ts-expect-error`。

## 5. 常用命令与提交前自检
```bash
pnpm dev       # 本地开发
pnpm fmt       # oxfmt --write .
pnpm verify    # typecheck && lint && knip && build
```
- 动工前查权威白名单：`qforge catalog --json`（如本机已安装 `qforge`）。
- 交付前由外部执行 `qforge verify --spec <spec.json> --level <L1|L2>`。
- 若使用 CodeGraph，严禁在临时 Worktree 中执行 `init` / `sync` 或提交 `.codegraph/`。
