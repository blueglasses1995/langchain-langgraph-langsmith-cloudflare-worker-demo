/**
 * バリデーションのテスト
 */

import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import { chatRequestSchema } from '../src/lib/utils/validation';

describe('Validation Schemas', () => {
  describe('chatRequestSchema', () => {
    it('should validate a valid chat request', () => {
      const validRequest = {
        message: 'Hello, AI!',
      };

      const result = chatRequestSchema.parse(validRequest);
      expect(result.message).toBe('Hello, AI!');
      expect(result.stream).toBe(false); // デフォルト値
      expect(result.model).toBe('gpt-4o-mini'); // デフォルト値
    });

    it('should validate with optional fields', () => {
      const request = {
        message: 'Test message',
        conversationId: 'conv-123',
        stream: true,
        model: 'gpt-4o',
      };

      const result = chatRequestSchema.parse(request);
      expect(result.conversationId).toBe('conv-123');
      expect(result.stream).toBe(true);
      expect(result.model).toBe('gpt-4o');
    });

    it('should reject empty message', () => {
      const invalidRequest = {
        message: '',
      };

      expect(() => chatRequestSchema.parse(invalidRequest)).toThrow();
    });

    it('should reject message that is too long', () => {
      const invalidRequest = {
        message: 'a'.repeat(10001), // 10,000文字を超える
      };

      expect(() => chatRequestSchema.parse(invalidRequest)).toThrow();
    });

    it('should reject missing message', () => {
      const invalidRequest = {};

      expect(() => chatRequestSchema.parse(invalidRequest)).toThrow();
    });
  });
});
