# x-client-transaction-id

X（旧Twitter）APIリクエスト用のクライアントトランザクションID生成ライブラリ

[![jsr](https://jsr.io/badges/@lami/x-client-transaction-id)](https://jsr.io/@lami/x-client-transaction-id)
[![npm](https://img.shields.io/npm/v/x-client-transaction-id)](https://www.npmjs.com/package/x-client-transaction-id)
[![Live](https://github.com/Lqm1/x-client-transaction-id/actions/workflows/live.yml/badge.svg)](https://github.com/Lqm1/x-client-transaction-id/actions/workflows/live.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

[English](README.md) | [日本語](README_JA.md) | [中文](README_CN.md)

## 概要

このライブラリは、X（旧Twitter）のAPIリクエストで必要となる`x-client-transaction-id`ヘッダーの値を生成するための機能を提供します。このトランザクションIDは、X
APIに対する認証済みリクエストを行う際に必要となります。

## インストール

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

JSRからインストールした場合は、`@lami/x-client-transaction-id`としてインポートします。Denoではインストールせずに直接インポートすることもできます。

```ts
import { ClientTransaction } from "jsr:@lami/x-client-transaction-id";
```

## ランタイム互換性

このライブラリは以下のランタイムでの動作が確認されています：

- Node.js
- Deno
- Bun
- Cloudflare Workers

## 使用方法

### 基本的な使用例

```ts
import { ClientTransaction, fetchXDocument } from "x-client-transaction-id";

// XのレスポンシブWebアプリのHTMLドキュメントを取得（ユーティリティ関数を使用）
const document = await fetchXDocument();

// ClientTransactionのインスタンスを作成と初期化
const transaction = await ClientTransaction.create(document);

// トランザクションIDを生成
const transactionId = await transaction.generateTransactionId(
  "GET", // HTTPメソッド
  "/1.1/jot/client_event.json", // APIパス
);

console.log("Transaction ID:", transactionId);

// APIリクエスト時にヘッダーとして使用
const headers = {
  "x-client-transaction-id": transactionId,
  // その他の必要なヘッダー
};

const apiResponse = await fetch(
  "https://api.twitter.com/1.1/jot/client_event.json",
  {
    method: "GET",
    headers,
  },
);
```

### 手動でのドキュメント取得

```ts
import { ClientTransaction } from "x-client-transaction-id";

// XのレスポンシブWebアプリのHTMLドキュメントを取得
const response = await fetch("https://x.com/i/jf/");
const html = await response.text();
const parser = new DOMParser();
const document = parser.parseFromString(html, "text/html");

// ClientTransactionのインスタンスを作成と初期化
const transaction = new ClientTransaction(document);
await transaction.initialize();

// トランザクションIDを生成
const transactionId = await transaction.generateTransactionId(
  "POST", // HTTPメソッド
  "/graphql/abcdefg/TweetDetail", // APIパス
);
```

## 主要な機能

- `ClientTransaction`: X
  APIリクエスト用のトランザクションIDを生成するメインクラス
- `fetchXDocument`:
  XのレスポンシブWebアプリのDOMドキュメントを取得するユーティリティ関数
- `handleXMigration` *（非推奨）*:
  `fetchXDocument` のエイリアスで、後方互換性のために残されています
- `Cubic`: アニメーションキー生成のための3次補間計算を行うクラス
- `interpolate`/`interpolateNum`: 値の補間を行うユーティリティ関数
- `convertRotationToMatrix`: 回転値を行列に変換する関数
- その他ユーティリティ関数: `floatToHex`, `isOdd`, `matrixNumbers`,
  `encodeBase64`, `decodeBase64`

## APIリファレンス

### `ClientTransaction`

Xのクライアントトランザクションを処理するメインクラスです。

#### コンストラクタ

```ts
constructor(homePageDocument: Document)
```

- `homePageDocument`: XのレスポンシブWebアプリのDOMドキュメント

#### メソッド

- `async initialize()`:
  インスタンスを初期化します（コンストラクタ後に必ず呼び出す必要があります）
- `static async create(homePageDocument: Document): Promise<ClientTransaction>`:
  初期化済みのインスタンスを作成する静的ファクトリメソッド
- `async generateTransactionId(method: string, path: string, ...): Promise<string>`:
  指定されたHTTPメソッドとAPIパスに対するトランザクションIDを生成

### `fetchXDocument`

```ts
async function fetchXDocument(): Promise<Document>;
```

XのレスポンシブWebアプリを取得し、DOMパースしたDocumentオブジェクトを返します。ClientTransactionの初期化に必要なドキュメントを簡単に取得できます。

> [!NOTE]
> `handleXMigration` は `fetchXDocument` の非推奨エイリアスであり、後方互換性のためだけに残されています。新規コードでは `fetchXDocument` を使用してください。

## 開発

このリポジトリは[Bun](https://bun.sh)を使用しています。

```bash
bun install
bun run test:unit  # ユニットテスト
bun test           # ユニットテストに加え、XのAPIに対するライブテストも実行
bun run lint       # Biome
bun run typecheck
bun run build      # npmパッケージをdist/にビルド
```

リリースするには`bun pm version <patch|minor|major>`を実行します。`package.json`と`jsr.json`の両方のバージョンが更新され、コミットと`v1.2.3`形式のタグが作成されます。新しいバージョンが`main`に入るとJSRのワークフローが公開し、`v*`形式のタグをプッシュするとnpmに公開されます。

## 免責事項

このライブラリは、明示または黙示を問わず、商品性、特定目的への適合性、および非侵害性の保証を含むがこれに限定されない、いかなる種類の保証もなく「現状のまま」提供されています。著者または著作権所有者は、契約行為、不法行為、またはそれ以外であっても、ライブラリまたはライブラリの使用またはその他の取引から生じる、いかなるクレーム、損害、またはその他の責任について責任を負いません。

これは非公式のライブラリであり、X Corp.（旧Twitter,
Inc.）と提携、承認、またはスポンサーされているものではありません。X/Twitterに関連するすべての商標および著作権はX
Corp.に帰属します。このプロジェクトは教育および個人使用のみを目的としています。このライブラリのユーザーは、使用がXの利用規約および開発者ポリシーに準拠していることを確認する責任があります。

## ライセンス

MIT
