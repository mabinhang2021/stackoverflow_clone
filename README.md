This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

---

## Bug Fix Log (2026-07-07)

环境：Next.js 16.2.4 (Turbopack) + React 19 + MongoDB (Mongoose) + Vercel AI SDK。
本机需经 HTTP(S) 代理 (`HTTP_PROXY`/`HTTPS_PROXY`) 才能访问外网（OpenAI）。

### 1. `useForm` 导出不存在 / RSC 构建报错
- **现象**：`components/forms/AnswerForm.tsx:5` 报 `Export useForm doesn't exist in target module`。
- **原因**：`AnswerForm` 使用了 `useForm`、`useState` 等客户端 Hook，却没有 `"use client"` 指令，被当成 Server Component，从而解析到 `react-hook-form` 的 RSC 构建（不含 `useForm`）。
- **修复**：在 `AnswerForm.tsx` 顶部添加 `"use client";`。

### 2. 客户端打包 `Module not found: Can't resolve 'net'/'tls'`
- **现象**：`global-agent` 依赖 Node 内置模块 `net`/`tls`，被打包进浏览器 bundle 报错。
- **原因**：`lib/proxy.ts` 顶层静态 `import { bootstrap } from "global-agent"`，经由 `fetch.ts → api.ts → AnswerForm`（客户端组件）进入客户端依赖图；`global-agent` 只能在 Node 端运行。
- **修复**：
  - 把 `proxy.ts` 改为 `typeof window === "undefined"` 守卫内的动态 `import("global-agent")`，使其不进入客户端静态依赖图。
  - 在 `next.config.ts` 增加 `turbopack.resolveAlias`，仅对浏览器端把 `net`/`tls` 别名到空模块 `lib/stubs/empty.ts`（服务端仍使用真实 Node 模块）。

### 3. Turbopack 与 webpack 配置冲突
- **现象**：启动即报 `This build is using Turbopack, with a 'webpack' config and no 'turbopack' config`。
- **原因**：Next 16 默认用 Turbopack，不读取 `webpack` 字段。
- **修复**：移除 `webpack` 配置，改用 `turbopack.resolveAlias`（见 #2）。

### 4. AI 接口 500：AI Gateway 鉴权缺失
- **现象**：`POST /api/ai/answers` 返回 500，日志 `Unauthenticated request to AI Gateway ... set the AI_GATEWAY_API_KEY`。
- **原因**：`app/api/ai/answers/route.ts` 使用 `model: "openai/gpt-4-turbo"` 这种字符串写法，会走 AI SDK 的 AI Gateway，需 `AI_GATEWAY_API_KEY`；而文件里已 `import { openai }` 却没用上。
- **修复**：改为 `model: openai("gpt-4-turbo")`，直接使用已配置的 `OPENAI_API_KEY`。

### 5. 代理未作用于 `fetch`（undici），OpenAI 直连超时
- **现象**：`Connect Timeout Error (api.openai.com:443)`，OpenAI 平台无调用记录。
- **原因**：`global-agent` 只 patch Node 的 `http`/`https` 全局 agent；OpenAI SDK 底层走现代 `fetch`（undici），不走该 agent，于是请求直连外网超时。且 `proxy.ts` 未被 AI 路由加载，服务端根本没设置 dispatcher。
- **修复**：
  - `npm install undici`。
  - `proxy.ts` 在守卫内额外 `setGlobalDispatcher(new ProxyAgent(proxy))`，让所有 `fetch` 走代理。
  - 在 `route.ts` 顶部 `import "@/lib/proxy";`，确保该路由处理前已设置 dispatcher。

### 6. AI 答案不显示：Editor 未转发 ref
- **现象**：OpenAI 成功扣费，但编辑器/表单里没有任何内容，也不弹 toast。
- **原因**：`components/editor/index.tsx` 的 `<MDXEditor>` 没有接收 `editorRef` 这个 prop，导致 `AnswerForm` 里 `editorRef.current` 恒为 `null`，`if (editorRef.current) { setMarkdown(...); setValue(...) }` 整块被跳过。
- **修复**：在 `<MDXEditor>` 上加上 `ref={editorRef}`。

### 7. 任何 toast 都不弹：toast 系统不匹配
- **现象**：成功/失败均不弹提示。
- **原因**：`AnswerForm` 使用 `@/hooks/use-toast`（本地自建 store），但 `app/layout.tsx` 只挂载了 sonner 的 `<Toaster/>`，本地 toast 无人渲染。
- **修复**：`AnswerForm` 的 `toast` 改为从 `sonner` 导入，并用 `toast.success(...)` / `toast.error(...)` 替换原来的 `title/description/variant` 写法。

### 8. 答案“提交成功”但数据库查不到：事务未提交
- **现象**：终端显示答案创建成功，但 MongoDB 中没有记录，问题回答数也不增加。
- **原因**：`lib/actions/answer.action.ts` 的 `createAnswer` 用了 MongoDB 事务（`startSession` + `startTransaction`），但 `try` 块从未调用 `session.commitTransaction()`，函数返回后 `finally` 的 `session.endSession()` 把事务回滚了；返回 `success:true` 只是内存里的对象，与落库无关。
- **修复**：在 `return` 前增加 `await session.commitTransaction();`（位于 `question.save` 之后、`revalidatePath` 之前）。

### 后续检查项
- 排查其它使用了 `startTransaction()` 的 action（如 `createQuestion`、投票、浏览量等），确认都有对应的 `commitTransaction()`，避免同类“假成功”问题。
- 页面 `<Image>` 的 `quality={100}` 与宽高被 CSS 单独改写会触发告警，可在 `next.config.ts` 的 `images.qualities` 增加 `100`，并补上 `style={{ width: "auto" }}` 之类保持比例。
- `app/api/ai/answers/route.ts` 当前无鉴权，任何人都能触发计费 OpenAI 调用，建议加上登录校验。

### ⚠️ 安全提醒（已清理明文凭据）
本文件早年误入了 MongoDB 连接串与密码（明文）。已将其删除并替换为本说明。
- 凭据只应出现在 `.env.local`（需确保已被 `.gitignore` 忽略），切勿提交到仓库。
- **建议立即修改该数据库账号密码并轮换**，因为历史明文可能已泄露。
