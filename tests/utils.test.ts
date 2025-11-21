/**
 * ユーティリティ関数のテスト
 */

import { describe, it, expect } from 'vitest';
import { generateCacheKey, hashString } from '../src/lib/utils/cache';
import { APIError, ValidationError, AuthenticationError } from '../src/lib/utils/error-handler';

describe('Cache Utils', () => {
  describe('generateCacheKey', () => {
    it('should generate a cache key with prefix and identifier', () => {
      const key = generateCacheKey({
        prefix: 'chat',
        identifier: 'test-123',
      });
      expect(key).toBe('chat:test-123');
    });

    it('should include version when provided', () => {
      const key = generateCacheKey({
        prefix: 'chat',
        identifier: 'test-123',
        version: 'v1',
      });
      expect(key).toBe('chat:test-123:v1');
    });
  });

  describe('hashString', () => {
    it('should generate a consistent hash for the same input', async () => {
      const input = 'test string';
      const hash1 = await hashString(input);
      const hash2 = await hashString(input);
      expect(hash1).toBe(hash2);
    });

    it('should generate different hashes for different inputs', async () => {
      const hash1 = await hashString('test1');
      const hash2 = await hashString('test2');
      expect(hash1).not.toBe(hash2);
    });

    it('should generate a 64-character hex string', async () => {
      const hash = await hashString('test');
      expect(hash).toMatch(/^[a-f0-9]{64}$/);
    });
  });
});

describe('Error Classes', () => {
  describe('APIError', () => {
    it('should create an error with default status code', () => {
      const error = new APIError('Test error');
      expect(error.message).toBe('Test error');
      expect(error.statusCode).toBe(500);
      expect(error.name).toBe('APIError');
    });

    it('should create an error with custom status code', () => {
      const error = new APIError('Not found', 404, 'NOT_FOUND');
      expect(error.statusCode).toBe(404);
      expect(error.code).toBe('NOT_FOUND');
    });
  });

  describe('ValidationError', () => {
    it('should create a validation error', () => {
      const error = new ValidationError('Invalid input');
      expect(error.message).toBe('Invalid input');
      expect(error.statusCode).toBe(400);
      expect(error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('AuthenticationError', () => {
    it('should create an authentication error', () => {
      const error = new AuthenticationError();
      expect(error.statusCode).toBe(401);
      expect(error.code).toBe('AUTHENTICATION_ERROR');
    });
  });
});
