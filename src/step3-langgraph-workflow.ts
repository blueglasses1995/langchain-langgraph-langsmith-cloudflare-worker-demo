/**
 * Step 3: LangGraphでの複雑なワークフロー
 *
 * このステップで学ぶこと:
 * - LangGraphの基本概念（ノード、エッジ、状態）
 * - ステートマシンの実装
 * - 条件分岐とループ
 * - マルチエージェントシステム
 * - 複雑なワークフローの管理
 */

import type { Env } from './types';
import { handleOptions, addCorsHeaders } from './lib/utils/cors';
import { createErrorResponse, APIError } from './lib/utils/error-handler';
import { validateEnv, validateRequestBody, chatRequestSchema } from './lib/utils/validation';
import { runResearchAgent } from './lib/graphs/research-agent';
import { runMultiAgent } from './lib/graphs/multi-agent';
import { z } from 'zod';

/**
 * ワークフローリクエストのスキーマ
 */
const workflowRequestSchema = chatRequestSchema.extend({
  workflowType: z.enum(['research', 'multi-agent']).default('research'),
});

/**
 * ワークフローAPIハンドラー
 */
async function handleWorkflow(request: Request, env: Env): Promise<Response> {
  const body = await validateRequestBody(request, workflowRequestSchema);

  let response: string;
  const startTime = Date.now();

  try {
    switch (body.workflowType) {
      case 'research':
        response = await runResearchAgent(env, body.message);
        break;
      case 'multi-agent':
        response = await runMultiAgent(env, body.message);
        break;
      default:
        throw new APIError('Invalid workflow type', 400);
    }

    const endTime = Date.now();
    const executionTime = endTime - startTime;

    return new Response(
      JSON.stringify(
        {
          response,
          workflowType: body.workflowType,
          executionTimeMs: executionTime,
          conversationId: body.conversationId || crypto.randomUUID(),
        },
        null,
        2
      ),
      {
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (error) {
    console.error('Workflow execution error:', error);
    throw error;
  }
}

/**
 * ワークフロー情報の取得
 */
async function handleWorkflowInfo(): Promise<Response> {
  const info = {
    availableWorkflows: [
      {
        type: 'research',
        description: 'タスク分析、情報収集、回答生成、品質チェックのワークフロー',
        features: [
          'タスクの自動分析',
          '必要に応じた情報収集',
          '反復的な品質改善',
        ],
      },
      {
        type: 'multi-agent',
        description: '複数の専門エージェントが協調して問題を解決',
        agents: [
          'プランナー: 実行計画の立案',
          'リサーチャー: 情報収集',
          'ライター: 回答の作成',
          'レビュワー: 品質チェック',
        ],
      },
    ],
    usage: {
      endpoint: '/api/workflow',
      method: 'POST',
      body: {
        message: 'あなたの質問',
        workflowType: 'research | multi-agent',
      },
    },
  };

  return new Response(JSON.stringify(info, null, 2), {
    headers: {
      'Content-Type': 'application/json',
    },
  });
}

/**
 * メインのfetch関数
 */
export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    try {
      validateEnv(env);

      const url = new URL(request.url);
      const { pathname } = url;

      if (request.method === 'OPTIONS') {
        return handleOptions();
      }

      let response: Response;

      if (pathname === '/api/workflow' && request.method === 'POST') {
        response = await handleWorkflow(request, env);
      } else if (pathname === '/api/workflow' && request.method === 'GET') {
        response = await handleWorkflowInfo();
      } else if (pathname === '/health' && request.method === 'GET') {
        response = new Response(
          JSON.stringify({
            status: 'healthy',
            step: 3,
            features: ['langgraph', 'multi-agent', 'state-machine'],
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
 * 1. ステートマシンの設計
 *    - 明確な状態定義
 *    - 状態遷移のルール
 *    - 終了条件の設定
 *    - ループの制御
 *
 * 2. ノードの設計
 *    - 単一責任の原則
 *    - 疎結合な実装
 *    - エラーハンドリング
 *    - ログ出力
 *
 * 3. エッジとルーティング
 *    - 条件分岐の明確化
 *    - デフォルトルートの設定
 *    - 無限ループの防止
 *
 * 4. パフォーマンス
 *    - 不要なノード実行の回避
 *    - 並列処理の活用（可能な場合）
 *    - CPU時間制限の考慮
 *
 * 5. デバッグとモニタリング
 *    - 各ノードでのログ出力
 *    - 実行時間の計測
 *    - 状態の追跡
 *
 * 6. エラーハンドリング
 *    - グレースフルデグラデーション
 *    - リトライロジック
 *    - フォールバック処理
 *
 * 使用例:
 *
 * // リサーチエージェント
 * curl -X POST https://your-worker.workers.dev/api/workflow \
 *   -H "Content-Type: application/json" \
 *   -d '{
 *     "message": "機械学習の基本について教えてください",
 *     "workflowType": "research"
 *   }'
 *
 * // マルチエージェント
 * curl -X POST https://your-worker.workers.dev/api/workflow \
 *   -H "Content-Type: application/json" \
 *   -d '{
 *     "message": "効果的なプレゼンテーションの方法",
 *     "workflowType": "multi-agent"
 *   }'
 *
 * // ワークフロー情報の取得
 * curl https://your-worker.workers.dev/api/workflow
 */
