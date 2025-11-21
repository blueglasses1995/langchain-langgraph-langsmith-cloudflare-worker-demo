/**
 * キャッシング関連のユーティリティ
 */

import type { CacheKey } from '../../types';

/**
 * キャッシュキーの生成
 */
export function generateCacheKey(config: CacheKey): string {
  const parts = [config.prefix, config.identifier];
  if (config.version) {
    parts.push(config.version);
  }
  return parts.join(':');
}

/**
 * ハッシュ関数（シンプルな文字列ハッシュ）
 */
export async function hashString(str: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(str);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * KVキャッシュのラッパー
 */
export class KVCache {
  constructor(private kv: KVNamespace) {}

  /**
   * キャッシュから取得
   */
  async get<T>(key: string): Promise<T | null> {
    try {
      const value = await this.kv.get(key, 'json');
      return value as T | null;
    } catch (error) {
      console.error('Cache get error:', error);
      return null;
    }
  }

  /**
   * キャッシュに保存
   */
  async set<T>(
    key: string,
    value: T,
    options?: {
      expirationTtl?: number;
      expiration?: number;
    }
  ): Promise<void> {
    try {
      await this.kv.put(key, JSON.stringify(value), options);
    } catch (error) {
      console.error('Cache set error:', error);
    }
  }

  /**
   * キャッシュから削除
   */
  async delete(key: string): Promise<void> {
    try {
      await this.kv.delete(key);
    } catch (error) {
      console.error('Cache delete error:', error);
    }
  }

  /**
   * キャッシュの存在確認
   */
  async has(key: string): Promise<boolean> {
    const value = await this.get(key);
    return value !== null;
  }
}

/**
 * キャッシュを使用した関数実行
 */
export async function withCache<T>(
  cache: KVCache | undefined,
  key: string,
  fn: () => Promise<T>,
  ttl: number = 3600 // デフォルト1時間
): Promise<T> {
  // キャッシュが利用できない場合は直接実行
  if (!cache) {
    return await fn();
  }

  // キャッシュから取得を試みる
  const cached = await cache.get<T>(key);
  if (cached !== null) {
    console.log('Cache hit:', key);
    return cached;
  }

  // キャッシュミスの場合は関数を実行
  console.log('Cache miss:', key);
  const result = await fn();

  // 結果をキャッシュに保存
  await cache.set(key, result, { expirationTtl: ttl });

  return result;
}
