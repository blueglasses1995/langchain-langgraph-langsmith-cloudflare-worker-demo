/**
 * マルチエージェントシステムの実装
 *
 * 複数の専門エージェントが協調して問題を解決します:
 * - プランナー: タスクを分析し、実行計画を立てる
 * - リサーチャー: 情報を収集する
 * - ライター: 最終的な回答を生成する
 * - レビュワー: 品質をチェックする
 */

import { StateGraph, END, START } from '@langchain/langgraph';
import { ChatOpenAI } from '@langchain/openai';
import { StringOutputParser } from '@langchain/core/output_parsers';
import { ChatPromptTemplate } from '@langchain/core/prompts';
import type { Env } from '../../types';

/**
 * マルチエージェントの状態定義
 */
export interface MultiAgentState {
  input: string;
  plan?: string;
  research?: string;
  draft?: string;
  review?: {
    isApproved: boolean;
    feedback?: string;
  };
  finalResponse?: string;
  iterations: number;
}

/**
 * プランナーエージェント
 */
async function plannerAgent(
  state: MultiAgentState,
  env: Env
): Promise<Partial<MultiAgentState>> {
  console.log('Planner: Creating execution plan...');

  const prompt = ChatPromptTemplate.fromMessages([
    [
      'system',
      `あなたは優秀なプランナーです。
ユーザーのリクエストを分析し、以下の形式で実行計画を立ててください:

1. 目的の明確化
2. 必要な情報
3. 実行ステップ
4. 期待される成果

計画は簡潔に、箇条書きで記述してください。`,
    ],
    ['human', '{input}'],
  ]);

  const model = new ChatOpenAI({
    modelName: 'gpt-4o-mini',
    temperature: 0.3,
    openAIApiKey: env.OPENAI_API_KEY,
  });

  const chain = prompt.pipe(model).pipe(new StringOutputParser());
  const plan = await chain.invoke({ input: state.input });

  return {
    plan,
    iterations: state.iterations + 1,
  };
}

/**
 * リサーチャーエージェント
 */
async function researcherAgent(
  state: MultiAgentState,
  env: Env
): Promise<Partial<MultiAgentState>> {
  console.log('Researcher: Gathering information...');

  const prompt = ChatPromptTemplate.fromMessages([
    [
      'system',
      `あなたは情報収集の専門家です。
以下の計画に基づいて、必要な情報を収集してください。

計画:
{plan}

収集した情報は、事実に基づき、信頼できるものにしてください。`,
    ],
    ['human', '{input}'],
  ]);

  const model = new ChatOpenAI({
    modelName: 'gpt-4o-mini',
    temperature: 0.2,
    openAIApiKey: env.OPENAI_API_KEY,
  });

  const chain = prompt.pipe(model).pipe(new StringOutputParser());
  const research = await chain.invoke({
    input: state.input,
    plan: state.plan || '',
  });

  return {
    research,
    iterations: state.iterations + 1,
  };
}

/**
 * ライターエージェント
 */
async function writerAgent(
  state: MultiAgentState,
  env: Env
): Promise<Partial<MultiAgentState>> {
  console.log('Writer: Creating response...');

  const prompt = ChatPromptTemplate.fromMessages([
    [
      'system',
      `あなたは優秀なライターです。
以下の情報に基づいて、ユーザーへの回答を作成してください。

計画:
{plan}

収集した情報:
{research}

回答の要件:
- 明確で理解しやすい
- 論理的な構成
- 適切な例や具体例を含む
- 日本語で自然な表現`,
    ],
    ['human', '{input}'],
  ]);

  const model = new ChatOpenAI({
    modelName: 'gpt-4o-mini',
    temperature: 0.7,
    openAIApiKey: env.OPENAI_API_KEY,
  });

  const chain = prompt.pipe(model).pipe(new StringOutputParser());
  const draft = await chain.invoke({
    input: state.input,
    plan: state.plan || '',
    research: state.research || '',
  });

  return {
    draft,
    iterations: state.iterations + 1,
  };
}

/**
 * レビュワーエージェント
 */
async function reviewerAgent(
  state: MultiAgentState,
  env: Env
): Promise<Partial<MultiAgentState>> {
  console.log('Reviewer: Checking quality...');

  const prompt = ChatPromptTemplate.fromMessages([
    [
      'system',
      `あなたは品質管理の専門家です。
以下の回答をレビューし、品質をチェックしてください。

評価基準:
- 正確性: 情報が正確か
- 完全性: 質問に十分答えているか
- 明確性: わかりやすいか
- 構成: 論理的か

以下のJSON形式で返してください:
{
  "isApproved": true/false,
  "feedback": "改善点や良い点"
}`,
    ],
    ['human', '元の質問: {input}\n\n回答: {draft}'],
  ]);

  const model = new ChatOpenAI({
    modelName: 'gpt-4o-mini',
    temperature: 0,
    openAIApiKey: env.OPENAI_API_KEY,
  });

  const chain = prompt.pipe(model).pipe(new StringOutputParser());
  const reviewText = await chain.invoke({
    input: state.input,
    draft: state.draft || '',
  });

  try {
    const review = JSON.parse(reviewText);
    return {
      review,
      iterations: state.iterations + 1,
    };
  } catch {
    // パースエラーの場合は承認とする
    return {
      review: {
        isApproved: true,
        feedback: 'Review completed',
      },
      iterations: state.iterations + 1,
    };
  }
}

/**
 * ルーティング: レビュー後の分岐
 */
function routeAfterReview(state: MultiAgentState): string {
  if (state.review?.isApproved || state.iterations >= 3) {
    return 'finalize';
  }
  return 'writer';
}

/**
 * 最終化ノード
 */
function finalizeResponse(
  state: MultiAgentState
): Partial<MultiAgentState> {
  return {
    finalResponse: state.draft,
  };
}

/**
 * マルチエージェントグラフの作成
 */
export function createMultiAgentGraph(env: Env) {
  const workflow = new StateGraph<MultiAgentState>({
    channels: {
      input: null,
      plan: null,
      research: null,
      draft: null,
      review: null,
      finalResponse: null,
      iterations: null,
    },
  });

  // ノードの追加
  workflow.addNode('planner', (state) => plannerAgent(state, env));
  workflow.addNode('researcher', (state) => researcherAgent(state, env));
  workflow.addNode('writer', (state) => writerAgent(state, env));
  workflow.addNode('reviewer', (state) => reviewerAgent(state, env));
  workflow.addNode('finalize', finalizeResponse);

  // エッジの追加
  workflow.addEdge(START, 'planner');
  workflow.addEdge('planner', 'researcher');
  workflow.addEdge('researcher', 'writer');
  workflow.addEdge('writer', 'reviewer');
  workflow.addConditionalEdges('reviewer', routeAfterReview, [
    'writer',
    'finalize',
  ]);
  workflow.addEdge('finalize', END);

  return workflow.compile();
}

/**
 * マルチエージェントの実行
 */
export async function runMultiAgent(
  env: Env,
  input: string
): Promise<string> {
  const graph = createMultiAgentGraph(env);

  const initialState: MultiAgentState = {
    input,
    iterations: 0,
  };

  const result = await graph.invoke(initialState);

  return result.finalResponse || 'Unable to generate response';
}
