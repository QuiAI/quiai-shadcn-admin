# QuiAI Shadcn Admin

[Vercel 正式站](https://quiteer-shadcn-admin.vercel.app/login/pwd-login) · [GitHub Pages 演示](https://quiai.github.io/quiai-shadcn-admin/#/login/pwd-login) · [Pages 部署版本](https://quiai.github.io/quiai-shadcn-admin/version.json) · [Actions](https://github.com/QuiAI/quiai-shadcn-admin/actions/workflows/pages.yml)

这是基于 quiai-react-template 的公开演示。使用快捷身份和模拟数据，请勿输入真实凭据。公开预览环境保持 `VITE_API_BASE` 未设置。

## 本地开发

使用 Node 24 LTS 和 package.json 指定的 pnpm。运行 `pnpm install --frozen-lockfile` 后用 `pnpm dev` 开发，提交前运行 `pnpm verify`。

## 部署

- GitHub Pages 使用 Hash 路由。PR 执行类型、Lint、Knip 和构建检查。main 通过后发布同一份构建产物，`version.json` 记录提交和 Actions 链接。测验页填写站点根地址并选择 Hash。
- 本地复现 Pages 时，运行 `pnpm build --mode pages --base /quiai-shadcn-admin/` 和 `pnpm preview --base /quiai-shadcn-admin/`。
- [Vercel 生产站](https://quiteer-shadcn-admin.vercel.app/login/pwd-login) 关联 `QuiAI/quiai-shadcn-admin` 的 `main` 分支，保留原域名。`vercel.json` 使用默认 Vite 构建和 SPA 回退，登录路径为 `/login/pwd-login`。
