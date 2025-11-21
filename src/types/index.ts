/**
 * 環境変数の型定義
 */
export interface Env {
  // API キー
  OPENAI_API_KEY: string;
  LANGSMITH_API_KEY?: string;
  LANGSMITH_PROJECT?: string;

  // オプショナルなバインディング
  CACHE?: KVNamespace;
  RATE_LIMITER?: DurableObjectNamespace;

  // 環境設定
  ENVIRONMENT?: 'development' | 'production';
}

/**
 * APIリクエストの型定義
 */
export interface ChatRequest {
  message: string;
  conversationId?: string;
  stream?: boolean;
  model?: string;
}

/**
 * APIレスポンスの型定義
 */
export interface ChatResponse {
  response: string;
  conversationId: string;
  model: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

/**
 * エラーレスポンスの型定義
 */
export interface ErrorResponse {
  error: string;
  details?: string;
  code?: string;
}

/**
 * レート制限の設定
 */
export interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
}

/**
 * キャッシュキーの生成に使用
 */
export interface CacheKey {
  prefix: string;
  identifier: string;
  version?: string;
}
