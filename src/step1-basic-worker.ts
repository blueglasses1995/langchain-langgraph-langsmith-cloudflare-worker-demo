/**
 * Step 1: 基本的なCloudflare Workerの実装
 *
 * このステップで学ぶこと:
 * - Cloudflare Workersの基本構造
 * - リクエスト/レスポンスの処理
 * - 環境変数の扱い方
 * - エラーハンドリング
 * - CORS設定
 * - ルーティング
 */

import type { Env } from './types';
import { handleOptions, addCorsHeaders } from './lib/utils/cors';
import { createErrorResponse, APIError } from './lib/utils/error-handler';
import { validateEnv } from './lib/utils/validation';

/**
 * ルートハンドラー
 */
async function handleRoot(): Promise<Response> {
  const html = `
<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>LangChain on Cloudflare Workers</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      max-width: 800px;
      margin: 50px auto;
      padding: 20px;
      line-height: 1.6;
    }
    h1 { color: #f38020; }
    code {
      background: #f4f4f4;
      padding: 2px 6px;
      border-radius: 3px;
    }
    pre {
      background: #f4f4f4;
      padding: 15px;
      border-radius: 5px;
      overflow-x: auto;
    }
  </style>
</head>
<body>
  <h1>LangChain on Cloudflare Workers</h1>
  <p>このWorkerは正常に動作しています！</p>

  <h2>利用可能なエンドポイント</h2>
  <ul>
    <li><code>GET /</code> - このページ</li>
    <li><code>GET /health</code> - ヘルスチェック</li>
    <li><code>POST /api/chat</code> - チャットAPI (次のステップで実装)</li>
  </ul>

  <h2>サンプルリクエスト</h2>
  <pre><code>curl -X POST https://your-worker.workers.dev/api/chat \\
  -H "Content-Type: application/json" \\
  -d '{"message": "Hello, AI!"}'</code></pre>
</body>
</html>
  `;

  return new Response(html, {
    headers: {
      'Content-Type': 'text/html;charset=UTF-8',
    },
  });
}

/**
 * ヘルスチェックハンドラー
 */
async function handleHealth(env: Env): Promise<Response> {
  const health = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    environment: env.ENVIRONMENT || 'unknown',
    version: '1.0.0',
    checks: {
      openai: !!env.OPENAI_API_KEY,
      langsmith: !!env.LANGSMITH_API_KEY,
      cache: !!env.CACHE,
    },
  };

  return new Response(JSON.stringify(health, null, 2), {
    headers: {
      'Content-Type': 'application/json',
    },
  });
}

/**
 * メインのfetch関数
 * Cloudflare Workersのエントリーポイント
 */
export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    try {
      // 環境変数の検証
      validateEnv(env);

      const url = new URL(request.url);
      const { pathname, searchParams } = url;

      // OPTIONSリクエスト（プリフライト）の処理
      if (request.method === 'OPTIONS') {
        return handleOptions();
      }

      // ルーティング
      let response: Response;

      if (pathname === '/' && request.method === 'GET') {
        // ルートパス
        response = await handleRoot();
      } else if (pathname === '/health' && request.method === 'GET') {
        // ヘルスチェック
        response = await handleHealth(env);
      } else if (pathname === '/api/chat' && request.method === 'POST') {
        // チャットAPI（次のステップで実装）
        response = new Response(
          JSON.stringify({
            error: 'Not implemented yet',
            message: 'このエンドポイントはStep 2で実装されます',
          }),
          {
            status: 501,
            headers: { 'Content-Type': 'application/json' },
          }
        );
      } else {
        // 404 Not Found
        throw new APIError('Endpoint not found', 404, 'NOT_FOUND');
      }

      // CORSヘッダーの追加
      return addCorsHeaders(response);
    } catch (error) {
      console.error('Error handling request:', error);

      // エラーレスポンスの作成
      const isDevelopment = env.ENVIRONMENT === 'development';
      const errorResponse = createErrorResponse(error as Error, isDevelopment);

      return addCorsHeaders(errorResponse);
    }
  },
};

/**
 * ベストプラクティスのポイント:
 *
 * 1. 型安全性
 *    - TypeScriptの型を活用
 *    - 環境変数の型定義（Env interface）
 *    - 厳格な型チェック
 *
 * 2. エラーハンドリング
 *    - try-catchによる包括的なエラー処理
 *    - カスタムエラークラスの使用
 *    - 適切なHTTPステータスコード
 *    - 開発環境と本番環境でのエラー情報の出し分け
 *
 * 3. CORS設定
 *    - プリフライトリクエストの処理
 *    - 適切なCORSヘッダーの設定
 *    - セキュリティを考慮したオリジン設定
 *
 * 4. セキュリティ
 *    - 環境変数の検証
 *    - APIキーの保護
 *    - 入力検証（次のステップで詳細実装）
 *
 * 5. パフォーマンス
 *    - 非同期処理の活用
 *    - 不要な処理の削減
 *    - 効率的なルーティング
 *
 * 6. 開発者体験
 *    - わかりやすいエンドポイント名
 *    - ヘルスチェックエンドポイント
 *    - 詳細なコメント
 *    - HTMLレスポンスによるドキュメント
 */
