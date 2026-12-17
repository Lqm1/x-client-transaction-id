# x-client-transaction-id

用于X（前身为Twitter）API请求的客户端交易ID生成库

[![jsr](https://jsr.io/badges/@lami/x-client-transaction-id)](https://jsr.io/@lami/x-client-transaction-id)
[![npm](https://img.shields.io/npm/v/x-client-transaction-id)](https://www.npmjs.com/package/x-client-transaction-id)
[![Live](https://github.com/Lqm1/x-client-transaction-id/actions/workflows/live.yml/badge.svg)](https://github.com/Lqm1/x-client-transaction-id/actions/workflows/live.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

[English](README.md) | [日本語](README_JA.md) | [中文](README_CN.md)

## 概述

该库提供了生成X（前身为Twitter）API请求所需的`x-client-transaction-id`头部值的功能。在向X
API发送验证请求时，此交易ID是必需的。

## 安装

### npm

```bash
npm i x-client-transaction-id
pnpm i x-client-transaction-id
yarn add x-client-transaction-id
bun add x-client-transaction-id
```

### JSR

```bash
deno add jsr:@lami/x-client-transaction-id
npx jsr add @lami/x-client-transaction-id
bunx jsr add @lami/x-client-transaction-id
```

从JSR安装时，请以`@lami/x-client-transaction-id`导入。Deno也可以无需安装直接导入：

```ts
import { ClientTransaction } from "jsr:@lami/x-client-transaction-id";
```

## 运行时兼容性

该库已在以下运行时环境中测试并确认可用：

- Node.js
- Deno
- Bun
- Cloudflare Workers

## 使用方法

### 基本示例

```ts
import { ClientTransaction, fetchXDocument } from "x-client-transaction-id";

// 获取 X 响应式 Web 应用的 HTML 文档（使用实用函数）
const document = await fetchXDocument();

// 创建并初始化ClientTransaction实例
const transaction = await ClientTransaction.create(document);

// 生成交易ID
const transactionId = await transaction.generateTransactionId(
  "GET", // HTTP方法
  "/1.1/jot/client_event.json", // API路径
);

console.log("Transaction ID:", transactionId);

// 在API请求中用作头部
const headers = {
  "x-client-transaction-id": transactionId,
  // 其他必需的头部
};

const apiResponse = await fetch(
  "https://api.twitter.com/1.1/jot/client_event.json",
  {
    method: "GET",
    headers,
  },
);
```

### 手动获取文档

```ts
import { ClientTransaction } from "x-client-transaction-id";

// 获取 X 响应式 Web 应用的 HTML 文档
const response = await fetch("https://x.com/i/jf/");
const html = await response.text();
const parser = new DOMParser();
const document = parser.parseFromString(html, "text/html");

// 创建并初始化ClientTransaction实例
const transaction = new ClientTransaction(document);
await transaction.initialize();

// 生成交易ID
const transactionId = await transaction.generateTransactionId(
  "POST", // HTTP方法
  "/graphql/abcdefg/TweetDetail", // API路径
);
```

## 主要功能

- `ClientTransaction`：用于生成X API请求交易ID的主类
- `fetchXDocument`：从 X 响应式 Web 应用检索 DOM 文档的实用函数
- `handleXMigration` *（已弃用）*：`fetchXDocument` 的别名，仅为向后兼容而保留
- `Cubic`：用于动画键生成的三次插值计算类
- `interpolate`/`interpolateNum`：值插值的实用函数
- `convertRotationToMatrix`：将旋转值转换为矩阵的函数
- 其他实用函数：`floatToHex`, `isOdd`, `matrixNumbers`, `encodeBase64`, `decodeBase64`

## API参考

### `ClientTransaction`

处理X客户端交易的主类。

#### 构造函数

```ts
constructor(homePageDocument: Document)
```

- `homePageDocument`：X 响应式 Web 应用的 DOM 文档

#### 方法

- `async initialize()`：初始化实例（必须在构造函数之后调用）
- `static async create(homePageDocument: Document): Promise<ClientTransaction>`：创建已初始化实例的静态工厂方法
- `async generateTransactionId(method: string, path: string, ...): Promise<string>`：为指定的HTTP方法和API路径生成交易ID

### `fetchXDocument`

```ts
async function fetchXDocument(): Promise<Document>;
```

检索 X 响应式 Web 应用并返回 DOM 解析的 Document 对象。这使得获取 ClientTransaction 初始化所需的文档变得容易。

> [!NOTE]
> `handleXMigration` 是 `fetchXDocument` 的已弃用别名，仅为向后兼容而保留。请在新代码中使用 `fetchXDocument`。

## 开发

本仓库使用[Bun](https://bun.sh)。

```bash
bun install
bun run test:unit  # 单元测试
bun test           # 单元测试以及针对X API的在线测试
bun run lint       # Biome
bun run typecheck
bun run build      # 将npm包构建到dist/
```

发布时运行`bun pm version <patch|minor|major>`。它会同时更新`package.json`和`jsr.json`中的版本，并创建提交和`v1.2.3`格式的标签。新版本进入`main`后，JSR工作流会发布它；推送`v*`格式的标签后会发布到npm。

## 免责声明

本库按"原样"提供，不提供任何形式的明示或暗示的保证，包括但不限于对适销性、特定目的的适用性和非侵权性的保证。在任何情况下，作者或版权所有者均不对任何索赔、损害或其他责任负责，无论是在合同诉讼、侵权行为或其他方面，由库或库的使用或其他交易引起或与之相关。

这是一个非官方库，未与X Corp.（前身为Twitter,
Inc.）关联、认可或赞助。所有与X/Twitter相关的商标和版权均归X
Corp.所有。本项目仅供教育和个人使用。本库的用户有责任确保其使用符合X的服务条款和开发者政策。

## 许可证

MIT
