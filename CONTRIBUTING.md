# コントリビューションガイド

このプロジェクトへの貢献を歓迎します！以下のガイドラインに従ってください。

## 開発環境のセットアップ

1. リポジトリをフォーク
2. ローカルにクローン

```bash
git clone https://github.com/your-username/langchain-langgraph-langsmith-cloudflare-worker-demo.git
cd langchain-langgraph-langsmith-cloudflare-worker-demo
```

3. 依存関係をインストール

```bash
npm install
```

4. 環境変数を設定

```bash
cp .dev.vars.example .dev.vars
# .dev.varsファイルを編集して、APIキーを設定
```

5. 開発サーバーを起動

```bash
npm run dev
```

## 開発ワークフロー

### ブランチ戦略

- `main`: 本番環境の安定版
- `develop`: 開発中の機能
- `feature/*`: 新機能の開発
- `fix/*`: バグフィックス
- `docs/*`: ドキュメントの更新

### 新機能の追加

1. developブランチから新しいブランチを作成

```bash
git checkout develop
git checkout -b feature/your-feature-name
```

2. コードを書く

3. テストを書く

```bash
npm test
```

4. 型チェックとLintを実行

```bash
npm run type-check
npm run lint
npm run format
```

5. コミット

```bash
git add .
git commit -m "feat: add new feature"
```

コミットメッセージは[Conventional Commits](https://www.conventionalcommits.org/)に従ってください。

### コミットメッセージのフォーマット

```
<type>(<scope>): <subject>

<body>

<footer>
```

**タイプ:**
- `feat`: 新機能
- `fix`: バグフィックス
- `docs`: ドキュメントのみの変更
- `style`: コードの意味に影響しない変更（フォーマットなど）
- `refactor`: バグフィックスや機能追加ではないコード変更
- `perf`: パフォーマンス改善
- `test`: テストの追加や修正
- `chore`: ビルドプロセスやツールの変更

**例:**

```
feat(chains): add custom prompt template

Added a new prompt template for code generation tasks.
This template includes better formatting and examples.

Closes #123
```

## コーディング規約

### TypeScript

- 厳格な型定義を使用
- `any`の使用を避ける
- 適切なインターフェースと型を定義

```typescript
// ✅ 良い例
interface ChatRequest {
  message: string;
  model?: string;
}

// ❌ 悪い例
function handleRequest(data: any) {
  // ...
}
```

### 命名規則

- 変数・関数: `camelCase`
- クラス・インターフェース・型: `PascalCase`
- 定数: `UPPER_SNAKE_CASE`
- ファイル: `kebab-case.ts`

### コメント

- 複雑なロジックには説明を追加
- JSDocコメントで関数を文書化
- TODOコメントにはGitHub issueを紐付ける

```typescript
/**
 * ユーザーメッセージを処理し、AI応答を生成します
 *
 * @param message - ユーザーからのメッセージ
 * @param options - オプション設定
 * @returns AI生成された応答
 */
async function processMessage(
  message: string,
  options?: ChatOptions
): Promise<string> {
  // TODO(#456): キャッシング機能を追加
  // ...
}
```

## テスト

### テストの書き方

すべての新機能にはテストが必要です。

```typescript
import { describe, it, expect } from 'vitest';

describe('Feature Name', () => {
  it('should do something', () => {
    const result = myFunction();
    expect(result).toBe(expected);
  });

  it('should handle errors', () => {
    expect(() => myFunction()).toThrow();
  });
});
```

### テストの実行

```bash
# すべてのテスト
npm test

# ウォッチモード
npm test -- --watch

# カバレッジ
npm run test:coverage
```

## プルリクエスト

1. フォークしたリポジトリにプッシュ

```bash
git push origin feature/your-feature-name
```

2. GitHubでプルリクエストを作成

3. プルリクエストのテンプレートに従って記入

4. CIが通ることを確認

5. レビューを待つ

### プルリクエストのチェックリスト

- [ ] テストが追加されている
- [ ] すべてのテストがパスする
- [ ] 型チェックがエラーなし
- [ ] Lintがエラーなし
- [ ] ドキュメントが更新されている
- [ ] コミットメッセージが規約に従っている
- [ ] 破壊的変更がある場合は明記されている

## ドキュメント

ドキュメントの改善も大歓迎です！

- README.md: プロジェクト概要とクイックスタート
- docs/BEST_PRACTICES.md: ベストプラクティス
- docs/ARCHITECTURE.md: アーキテクチャ説明
- docs/DEPLOYMENT.md: デプロイメント手順

## 質問やサポート

- GitHub Issuesで質問を投稿
- ディスカッションで議論

## ライセンス

このプロジェクトに貢献することで、あなたの貢献がMITライセンスの下でライセンスされることに同意したものとみなされます。

## 行動規範

このプロジェクトは[Contributor Covenant](https://www.contributor-covenant.org/)行動規範を採用しています。プロジェクトに参加することで、この規範を遵守することに同意したものとみなされます。

---

貢献してくださってありがとうございます！🎉
