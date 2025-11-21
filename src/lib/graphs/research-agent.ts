/**
 * LangGraphを使用したリサーチエージェントの実装
 *
 * このエージェントは以下のフローで動作します:
 * 1. タスクの分析
 * 2. 必要に応じて追加情報の収集
 * 3. 回答の生成
 * 4. 品質チェック
 * 5. 必要に応じて再生成
 */

import { StateGraph, END, START } from '@langchain/langgraph';
import { ChatOpenAI } from '@langchain/openai';
import { StringOutputParser } from '@langchain/core/output_parsers';
import type { Env } from '../../types';
import { taskAnalysisPrompt, basicChatPrompt } from '../prompts/templates';

/**
 * エージェントの状態定義
 */
export interface ResearchAgentState {
  input: string;
  taskAnalysis?: {
    taskType: string;
    complexity: string;
    requiresExternalData: boolean;
    suggestedApproach: string;
  };
  context?: string;
  response?: string;
  iterations: number;
  isComplete: boolean;
}

/**
 * タスク分析ノード
 */
async function analyzeTask(
  state: ResearchAgentState,
  env: Env
): Promise<Partial<ResearchAgentState>> {
  console.log('Analyzing task...');

  const model = new ChatOpenAI({
    modelName: 'gpt-4o-mini',
    temperature: 0,
    openAIApiKey: env.OPENAI_API_KEY,
  });

  const chain = taskAnalysisPrompt.pipe(model).pipe(new StringOutputParser());

  try {
    const analysis = await chain.invoke({ input: state.input });
    const taskAnalysis = JSON.parse(analysis);

    return {
      taskAnalysis,
      iterations: state.iterations + 1,
    };
  } catch (error) {
    // パースエラーの場合はデフォルト値を使用
    return {
      taskAnalysis: {
        taskType: 'question',
        complexity: 'simple',
        requiresExternalData: false,
        suggestedApproach: 'Direct answer',
      },
      iterations: state.iterations + 1,
    };
  }
}

/**
 * コンテキスト収集ノード
 */
async function gatherContext(
  state: ResearchAgentState,
  env: Env
): Promise<Partial<ResearchAgentState>> {
  console.log('Gathering context...');

  // 実際のアプリケーションでは、ここで外部APIやデータベースから情報を取得
  // このデモでは、タスク分析の結果をコンテキストとして使用
  const context = `Task type: ${state.taskAnalysis?.taskType}\nComplexity: ${state.taskAnalysis?.complexity}`;

  return {
    context,
    iterations: state.iterations + 1,
  };
}

/**
 * 回答生成ノード
 */
async function generateResponse(
  state: ResearchAgentState,
  env: Env
): Promise<Partial<ResearchAgentState>> {
  console.log('Generating response...');

  const model = new ChatOpenAI({
    modelName: 'gpt-4o-mini',
    temperature: 0.7,
    openAIApiKey: env.OPENAI_API_KEY,
  });

  const chain = basicChatPrompt.pipe(model).pipe(new StringOutputParser());

  const response = await chain.invoke({
    input: state.context
      ? `${state.context}\n\nユーザーの質問: ${state.input}`
      : state.input,
  });

  return {
    response,
    iterations: state.iterations + 1,
  };
}

/**
 * 品質チェックノード
 */
async function checkQuality(
  state: ResearchAgentState
): Promise<Partial<ResearchAgentState>> {
  console.log('Checking quality...');

  // シンプルな品質チェック（実際にはより高度なチェックを実装可能）
  const isComplete =
    (state.response?.length || 0) > 10 && state.iterations < 5;

  return {
    isComplete,
    iterations: state.iterations + 1,
  };
}

/**
 * ルーティング関数: タスク分析後の分岐
 */
function routeAfterAnalysis(state: ResearchAgentState): string {
  if (state.taskAnalysis?.requiresExternalData) {
    return 'gatherContext';
  }
  return 'generateResponse';
}

/**
 * ルーティング関数: 品質チェック後の分岐
 */
function routeAfterQualityCheck(state: ResearchAgentState): string {
  if (state.isComplete) {
    return END;
  }
  // 最大イテレーション数に達した場合も終了
  if (state.iterations >= 5) {
    return END;
  }
  return 'generateResponse';
}

/**
 * リサーチエージェントグラフの作成
 */
export function createResearchAgentGraph(env: Env) {
  // グラフの初期化
  const workflow = new StateGraph<ResearchAgentState>({
    channels: {
      input: null,
      taskAnalysis: null,
      context: null,
      response: null,
      iterations: null,
      isComplete: null,
    },
  });

  // ノードの追加
  workflow.addNode('analyzeTask', (state) => analyzeTask(state, env));
  workflow.addNode('gatherContext', (state) => gatherContext(state, env));
  workflow.addNode('generateResponse', (state) => generateResponse(state, env));
  workflow.addNode('checkQuality', checkQuality);

  // エッジの追加
  workflow.addEdge(START, 'analyzeTask');
  workflow.addConditionalEdges('analyzeTask', routeAfterAnalysis, [
    'gatherContext',
    'generateResponse',
  ]);
  workflow.addEdge('gatherContext', 'generateResponse');
  workflow.addEdge('generateResponse', 'checkQuality');
  workflow.addConditionalEdges('checkQuality', routeAfterQualityCheck, [
    'generateResponse',
    END,
  ]);

  return workflow.compile();
}

/**
 * エージェントの実行
 */
export async function runResearchAgent(
  env: Env,
  input: string
): Promise<string> {
  const graph = createResearchAgentGraph(env);

  const initialState: ResearchAgentState = {
    input,
    iterations: 0,
    isComplete: false,
  };

  const result = await graph.invoke(initialState);

  return result.response || 'Unable to generate response';
}
