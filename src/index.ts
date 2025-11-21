/**
 * メインエントリーポイント
 *
 * このファイルは、すべてのステップを統合したフル機能版のWorkerです。
 * 各ステップの実装を学習した後、このファイルを使用して本番環境にデプロイできます。
 */

// Step 4の実装を使用（最も完全な機能を持つ）
export { default } from './step4-langsmith-monitoring';

/**
 * デプロイ時のステップ選択:
 *
 * 学習の進行に応じて、使用するステップを変更できます:
 *
 * Step 1のみ:
 * export { default } from './step1-basic-worker';
 *
 * Step 2まで:
 * export { default } from './step2-langchain-integration';
 *
 * Step 3まで:
 * export { default } from './step3-langgraph-workflow';
 *
 * Step 4（フル機能）:
 * export { default } from './step4-langsmith-monitoring';
 */
