/**
 * CORS設定のユーティリティ
 */

/**
 * CORS設定のオプション
 */
interface CorsOptions {
  allowedOrigins?: string[];
  allowedMethods?: string[];
  allowedHeaders?: string[];
  maxAge?: number;
}

/**
 * デフォルトのCORS設定
 */
const defaultOptions: CorsOptions = {
  allowedOrigins: ['*'],
  allowedMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 86400, // 24時間
};

/**
 * CORSヘッダーを追加
 */
export function addCorsHeaders(
  response: Response,
  options: CorsOptions = {}
): Response {
  const opts = { ...defaultOptions, ...options };
  const headers = new Headers(response.headers);

  // オリジンの設定
  const origin = opts.allowedOrigins?.join(', ') || '*';
  headers.set('Access-Control-Allow-Origin', origin);

  // メソッドの設定
  if (opts.allowedMethods) {
    headers.set('Access-Control-Allow-Methods', opts.allowedMethods.join(', '));
  }

  // ヘッダーの設定
  if (opts.allowedHeaders) {
    headers.set('Access-Control-Allow-Headers', opts.allowedHeaders.join(', '));
  }

  // キャッシュ時間の設定
  if (opts.maxAge) {
    headers.set('Access-Control-Max-Age', opts.maxAge.toString());
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

/**
 * OPTIONSリクエストの処理
 */
export function handleOptions(options: CorsOptions = {}): Response {
  const response = new Response(null, { status: 204 });
  return addCorsHeaders(response, options);
}
