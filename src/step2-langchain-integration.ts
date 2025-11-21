/**
 * Step 2: LangChainの統合
 *
 * このステップで学ぶこと:
 * - LangChainの基本的な使い方
 * - プロンプトテンプレートの活用
 * - チェーンの構築と実行
 * - ストリーミングレスポンス
 * - キャッシング戦略
 * - レスポンスの最適化
 */

import type { Env, ChatRequest, ChatResponse } from './types';
import { handleOptions, addCorsHeaders } from './lib/utils/cors';
import { createErrorResponse, APIError } from './lib/utils/error-handler';
import { validateEnv, validateRequestBody, chatRequestSchema } from './lib/utils/validation';
import { runSimpleChat, runStreamingChat } from './lib/chains/simple-chain';
import { KVCache, withCache, hashString } from './lib/utils/cache';

/**
 * チャットAPIハンドラー（非ストリーミング）
 */
async function handleChat(request: Request, env: Env): Promise<Response> {
  // リクエストボディの検証
  const body = await validateRequestBody(request, chatRequestSchema);

  // キャッシュの初期化
  const cache = env.CACHE ? new KVCache(env.CACHE) : undefined;

  // キャッシュキーの生成（メッセージのハッシュを使用）
  const cacheKey = `chat:${await hashString(body.message)}:${body.model}`;

  // キャッシュを使用してチャットを実行
  const response = await withCache(
    cache,
    cacheKey,
    async () => {
      return await runSimpleChat(env, body.message);
    },
    3600 // 1時間キャッシュ
  );

  // レスポンスの作成
  const chatResponse: ChatResponse = {
    response,
    conversationId: body.conversationId || crypto.randomUUID(),
    model: body.model || 'gpt-4o-mini',
  };

  return new Response(JSON.stringify(chatResponse, null, 2), {
    headers: {
      'Content-Type': 'application/json',
    },
  });
}

/**
 * チャットAPIハンドラー（ストリーミング）
 */
async function handleStreamingChat(request: Request, env: Env): Promise<Response> {
  // リクエストボディの検証
  const body = await validateRequestBody(request, chatRequestSchema);

  // ストリーミングレスポンスの取得
  const stream = await runStreamingChat(env, body.message);

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}

/**
 * メインのfetch関数
 */
export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    try {
      // 環境変数の検証
      validateEnv(env);

      const url = new URL(request.url);
      const { pathname } = url;

      // OPTIONSリクエストの処理
      if (request.method === 'OPTIONS') {
        return handleOptions();
      }

      let response: Response;

      if (pathname === '/api/chat' && request.method === 'POST') {
        // リクエストボディを一度読み取って解析
        const body = await request.json();
        const parsedBody = chatRequestSchema.parse(body);

        // ストリーミングかどうかで処理を分岐
        if (parsedBody.stream) {
          // 新しいRequestオブジェクトを作成（ボディを再設定）
          const newRequest = new Request(request.url, {
            method: request.method,
            headers: request.headers,
            body: JSON.stringify(parsedBody),
          });
          response = await handleStreamingChat(newRequest, env);
        } else {
          const newRequest = new Request(request.url, {
            method: request.method,
            headers: request.headers,
            body: JSON.stringify(parsedBody),
          });
          response = await handleChat(newRequest, env);
        }
      } else if (pathname === '/health' && request.method === 'GET') {
        // ヘルスチェック
        response = new Response(
          JSON.stringify({
            status: 'healthy',
            step: 2,
            features: ['langchain', 'streaming', 'caching'],
          }),
          {
            headers: { 'Content-Type': 'application/json' },
          }
        );
      } else {
        throw new APIError('Endpoint not found', 404, 'NOT_FOUND');
      }

      return addCorsHeaders(response);
    } catch (error) {
      console.error('Error handling request:', error);
      const isDevelopment = env.ENVIRONMENT === 'development';
      const errorResponse = createErrorResponse(error as Error, isDevelopment);
      return addCorsHeaders(errorResponse);
    }
  },
};

/**
 * ベストプラクティスのポイント:
 *
 * 1. LangChainの効率的な使用
 *    - RunnableSequenceでチェーンを構築
 *    - プロンプトテンプレートの再利用
 *    - 適切なモデルパラメータ設定
 *
 * 2. パフォーマンス最適化
 *    - KVストアによるレスポンスキャッシュ
 *    - ストリーミングレスポンスで初期応答時間を短縮
 *    - タイムアウト設定で無限待機を防止
 *
 * 3. ストリーミング実装
 *    - ReadableStreamの活用
 *    - Server-Sent Events形式
 *    - 適切なContent-Typeヘッダー
 *
 * 4. キャッシング戦略
 *    - メッセージのハッシュをキーとして使用
 *    - TTL（Time To Live）の設定
 *    - キャッシュミス時のフォールバック
 *
 * 5. エラーハンドリング
 *    - Zodによる入力検証
 *    - 詳細なエラーメッセージ
 *    - グレースフルデグラデーション
 *
 * 6. セキュリティ
 *    - APIキーの適切な管理
 *    - 入力サニタイゼーション
 *    - レート制限（次のステップで実装）
 *
 * 使用例:
 *
 * // 非ストリーミング
 * curl -X POST https://your-worker.workers.dev/api/chat \
 *   -H "Content-Type: application/json" \
 *   -d '{"message": "TypeScriptとは何ですか？"}'
 *
 * // ストリーミング
 * curl -X POST https://your-worker.workers.dev/api/chat \
 *   -H "Content-Type: application/json" \
 *   -d '{"message": "TypeScriptの利点を教えてください", "stream": true}'
 */
