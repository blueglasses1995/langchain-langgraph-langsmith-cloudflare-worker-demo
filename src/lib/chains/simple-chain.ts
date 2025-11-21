/**
 * シンプルなLangChainチェーンの実装
 */

import { ChatOpenAI } from '@langchain/openai';
import { StringOutputParser } from '@langchain/core/output_parsers';
import { RunnableSequence } from '@langchain/core/runnables';
import type { Env } from '../../types';
import { basicChatPrompt } from '../prompts/templates';

/**
 * 基本的なチャットチェーンの作成
 */
export function createSimpleChatChain(env: Env) {
  // ChatOpenAIモデルの初期化
  const model = new ChatOpenAI({
    modelName: 'gpt-4o-mini',
    temperature: 0.7,
    openAIApiKey: env.OPENAI_API_KEY,
    configuration: {
      // Cloudflare Workers環境での最適化
      timeout: 30000, // 30秒
    },
  });

  // チェーンの構築
  const chain = RunnableSequence.from([
    basicChatPrompt,
    model,
    new StringOutputParser(),
  ]);

  return chain;
}

/**
 * ストリーミング対応のチャットチェーン
 */
export function createStreamingChatChain(env: Env) {
  const model = new ChatOpenAI({
    modelName: 'gpt-4o-mini',
    temperature: 0.7,
    openAIApiKey: env.OPENAI_API_KEY,
    streaming: true,
  });

  const chain = RunnableSequence.from([
    basicChatPrompt,
    model,
    new StringOutputParser(),
  ]);

  return chain;
}

/**
 * チェーンの実行（非ストリーミング）
 */
export async function runSimpleChat(
  env: Env,
  message: string
): Promise<string> {
  const chain = createSimpleChatChain(env);

  const response = await chain.invoke({
    input: message,
  });

  return response;
}

/**
 * チェーンの実行（ストリーミング）
 */
export async function runStreamingChat(
  env: Env,
  message: string
): Promise<ReadableStream> {
  const chain = createStreamingChatChain(env);

  // ストリーミングレスポンスの作成
  const stream = await chain.stream({
    input: message,
  });

  // ReadableStreamに変換
  return new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of stream) {
          // Server-Sent Events形式でエンコード
          const data = `data: ${JSON.stringify({ content: chunk })}\n\n`;
          controller.enqueue(new TextEncoder().encode(data));
        }
        // ストリーム終了のシグナル
        controller.enqueue(new TextEncoder().encode('data: [DONE]\n\n'));
        controller.close();
      } catch (error) {
        controller.error(error);
      }
    },
  });
}
