/**
 * LangSmith統合のためのユーティリティ
 */

import { Client } from 'langsmith';
import type { Env } from '../../types';

/**
 * LangSmithクライアントの作成
 */
export function createLangSmithClient(env: Env): Client | null {
  if (!env.LANGSMITH_API_KEY) {
    console.warn('LangSmith API key not found. Monitoring disabled.');
    return null;
  }

  return new Client({
    apiKey: env.LANGSMITH_API_KEY,
  });
}

/**
 * LangSmithの設定を環境変数として設定
 */
export function configureLangSmith(env: Env): void {
  if (env.LANGSMITH_API_KEY) {
    // LangSmithのトレーシングを有効化
    process.env.LANGCHAIN_TRACING_V2 = 'true';
    process.env.LANGCHAIN_API_KEY = env.LANGSMITH_API_KEY;

    if (env.LANGSMITH_PROJECT) {
      process.env.LANGCHAIN_PROJECT = env.LANGSMITH_PROJECT;
    }

    console.log('LangSmith monitoring enabled');
  }
}

/**
 * カスタムメトリクスの記録
 */
export interface CustomMetrics {
  executionTimeMs: number;
  tokenUsage?: {
    prompt: number;
    completion: number;
    total: number;
  };
  cacheHit?: boolean;
  workflowType?: string;
  success: boolean;
  errorType?: string;
}

/**
 * メトリクスのログ出力
 * 本番環境ではLangSmithや他のモニタリングサービスに送信
 */
export function logMetrics(
  runId: string,
  metrics: CustomMetrics,
  client: Client | null
): void {
  // コンソールにログ出力
  console.log('Metrics:', {
    runId,
    ...metrics,
    timestamp: new Date().toISOString(),
  });

  // LangSmithクライアントが利用可能な場合は、追加のメタデータを記録
  // Note: LangSmithのメトリクス記録は自動的に行われます
  if (client) {
    // カスタムタグやメタデータを追加する場合はここで実装
  }
}

/**
 * エラーの記録
 */
export function logError(
  runId: string,
  error: Error,
  context: Record<string, unknown>,
  client: Client | null
): void {
  console.error('Error logged:', {
    runId,
    error: {
      name: error.name,
      message: error.message,
      stack: error.stack,
    },
    context,
    timestamp: new Date().toISOString(),
  });

  // LangSmithは自動的にエラーを記録しますが、
  // 追加のコンテキストを記録する場合はここで実装
}

/**
 * フィードバックの記録
 */
export async function recordFeedback(
  client: Client | null,
  runId: string,
  score: number,
  comment?: string
): Promise<void> {
  if (!client) {
    console.log('Feedback (not sent - no client):', { runId, score, comment });
    return;
  }

  try {
    await client.createFeedback(runId, 'user_feedback', {
      score,
      comment,
    });
    console.log('Feedback recorded:', { runId, score });
  } catch (error) {
    console.error('Failed to record feedback:', error);
  }
}
