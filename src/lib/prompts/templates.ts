/**
 * プロンプトテンプレート集
 */

import { ChatPromptTemplate, MessagesPlaceholder } from '@langchain/core/prompts';

/**
 * 基本的な会話用プロンプト
 */
export const basicChatPrompt = ChatPromptTemplate.fromMessages([
  [
    'system',
    `あなたは親切で知識豊富なAIアシスタントです。
ユーザーの質問に対して、正確で役立つ回答を提供してください。

回答のガイドライン:
- 明確で簡潔な回答を心がける
- 必要に応じて例を提供する
- 不確かな情報は推測せず、その旨を伝える
- 日本語で自然な会話を心がける`,
  ],
  ['human', '{input}'],
]);

/**
 * コンテキストを含む会話用プロンプト
 */
export const chatWithContextPrompt = ChatPromptTemplate.fromMessages([
  [
    'system',
    `あなたは親切で知識豊富なAIアシスタントです。
以下のコンテキスト情報を参考にして、ユーザーの質問に答えてください。

コンテキスト:
{context}

回答のガイドライン:
- コンテキストの情報を優先的に使用する
- コンテキストに情報がない場合は、一般的な知識で回答する
- 情報源を明確にする`,
  ],
  ['human', '{input}'],
]);

/**
 * 会話履歴を含むプロンプト
 */
export const chatWithHistoryPrompt = ChatPromptTemplate.fromMessages([
  [
    'system',
    `あなたは親切で知識豊富なAIアシスタントです。
これまでの会話の流れを考慮して、適切な回答を提供してください。`,
  ],
  new MessagesPlaceholder('history'),
  ['human', '{input}'],
]);

/**
 * タスク分析用プロンプト
 */
export const taskAnalysisPrompt = ChatPromptTemplate.fromMessages([
  [
    'system',
    `あなたはタスク分析の専門家です。
ユーザーのリクエストを分析し、以下の形式でJSON形式で返してください:

{{
  "taskType": "question | task | command",
  "complexity": "simple | medium | complex",
  "requiresExternalData": boolean,
  "suggestedApproach": "string"
}}`,
  ],
  ['human', '{input}'],
]);

/**
 * 要約用プロンプト
 */
export const summarizationPrompt = ChatPromptTemplate.fromMessages([
  [
    'system',
    `以下のテキストを簡潔に要約してください。
要約は元のテキストの主要なポイントを含め、{maxLength}文字以内にしてください。`,
  ],
  ['human', '{text}'],
]);

/**
 * コード生成用プロンプト
 */
export const codeGenerationPrompt = ChatPromptTemplate.fromMessages([
  [
    'system',
    `あなたは優秀なプログラマーです。
以下の要件に従って、{language}のコードを生成してください。

要件:
- クリーンで読みやすいコード
- 適切なエラーハンドリング
- TypeScriptの場合は適切な型定義
- コメントで重要な部分を説明

コードのみを返してください（説明は不要です）。`,
  ],
  ['human', '{requirement}'],
]);
