import type { ErrorResponse } from '../../types';

/**
 * カスタムエラークラス
 */
export class APIError extends Error {
  constructor(
    message: string,
    public statusCode: number = 500,
    public code?: string,
    public details?: string
  ) {
    super(message);
    this.name = 'APIError';
  }
}

/**
 * エラーレスポンスの作成
 */
export function createErrorResponse(
  error: Error | APIError,
  includeDetails: boolean = false
): Response {
  const statusCode = error instanceof APIError ? error.statusCode : 500;
  const code = error instanceof APIError ? error.code : 'INTERNAL_ERROR';

  const errorResponse: ErrorResponse = {
    error: error.message,
    code,
  };

  // 開発環境のみ詳細を含める
  if (includeDetails && error instanceof APIError && error.details) {
    errorResponse.details = error.details;
  }

  return new Response(JSON.stringify(errorResponse), {
    status: statusCode,
    headers: {
      'Content-Type': 'application/json',
    },
  });
}

/**
 * エラーハンドリングのラッパー関数
 */
export async function withErrorHandling<T>(
  fn: () => Promise<T>,
  onError?: (error: Error) => void
): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (onError) {
      onError(error as Error);
    }
    throw error;
  }
}

/**
 * 入力検証エラー
 */
export class ValidationError extends APIError {
  constructor(message: string, details?: string) {
    super(message, 400, 'VALIDATION_ERROR', details);
    this.name = 'ValidationError';
  }
}

/**
 * 認証エラー
 */
export class AuthenticationError extends APIError {
  constructor(message: string = 'Authentication required') {
    super(message, 401, 'AUTHENTICATION_ERROR');
    this.name = 'AuthenticationError';
  }
}

/**
 * レート制限エラー
 */
export class RateLimitError extends APIError {
  constructor(message: string = 'Rate limit exceeded') {
    super(message, 429, 'RATE_LIMIT_ERROR');
    this.name = 'RateLimitError';
  }
}
