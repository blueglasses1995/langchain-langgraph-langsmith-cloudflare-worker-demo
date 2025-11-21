import { z } from 'zod';
import { ValidationError } from './error-handler';

/**
 * チャットリクエストのスキーマ
 */
export const chatRequestSchema = z.object({
  message: z.string().min(1, 'Message cannot be empty').max(10000, 'Message too long'),
  conversationId: z.string().optional(),
  stream: z.boolean().optional().default(false),
  model: z.string().optional().default('gpt-4o-mini'),
});

/**
 * リクエストボディの検証
 */
export async function validateRequestBody<T>(
  request: Request,
  schema: z.ZodSchema<T>
): Promise<T> {
  try {
    const body = await request.json();
    return schema.parse(body);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const messages = error.errors.map((e) => `${e.path.join('.')}: ${e.message}`);
      throw new ValidationError('Invalid request body', messages.join(', '));
    }
    throw new ValidationError('Failed to parse request body');
  }
}

/**
 * 環境変数の検証
 */
export function validateEnv(env: unknown): void {
  const envSchema = z.object({
    OPENAI_API_KEY: z.string().min(1, 'OPENAI_API_KEY is required'),
    LANGSMITH_API_KEY: z.string().optional(),
    LANGSMITH_PROJECT: z.string().optional(),
    ENVIRONMENT: z.enum(['development', 'production']).optional(),
  });

  try {
    envSchema.parse(env);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const messages = error.errors.map((e) => `${e.path.join('.')}: ${e.message}`);
      throw new Error(`Environment validation failed: ${messages.join(', ')}`);
    }
    throw error;
  }
}
