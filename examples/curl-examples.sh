#!/bin/bash

# LangChain Cloudflare Workers API サンプルリクエスト集

# 環境変数の設定
WORKER_URL="http://localhost:8787"  # 開発環境
# WORKER_URL="https://your-worker.workers.dev"  # 本番環境

echo "=== LangChain Cloudflare Workers サンプルリクエスト ==="
echo ""

# 1. ヘルスチェック
echo "1. ヘルスチェック"
curl -X GET "${WORKER_URL}/health" | jq .
echo -e "\n"

# 2. シンプルなチャット
echo "2. シンプルなチャット"
curl -X POST "${WORKER_URL}/api/chat" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "TypeScriptとは何ですか？",
    "model": "gpt-4o-mini"
  }' | jq .
echo -e "\n"

# 3. ストリーミングチャット
echo "3. ストリーミングチャット"
curl -X POST "${WORKER_URL}/api/chat" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Cloudflare Workersの利点を3つ教えてください",
    "stream": true
  }'
echo -e "\n"

# 4. リサーチエージェントワークフロー
echo "4. リサーチエージェントワークフロー"
curl -X POST "${WORKER_URL}/api/workflow" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "LangGraphの主な機能について教えてください",
    "workflowType": "research"
  }' | jq .
echo -e "\n"

# 5. マルチエージェントワークフロー
echo "5. マルチエージェントワークフロー"
curl -X POST "${WORKER_URL}/api/workflow" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "効果的なプレゼンテーションを行うためのコツを教えてください",
    "workflowType": "multi-agent"
  }' | jq .
echo -e "\n"

# 6. ワークフロー情報の取得
echo "6. ワークフロー情報の取得"
curl -X GET "${WORKER_URL}/api/workflow" | jq .
echo -e "\n"

# 7. メトリクス付きリクエスト
echo "7. メトリクス付きリクエスト"
curl -X POST "${WORKER_URL}/api/chat" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "こんにちは",
    "includeMetrics": true
  }' | jq .
echo -e "\n"

# 8. フィードバックの送信（runIdは実際のリクエストから取得）
echo "8. フィードバックの送信"
# まず、チャットリクエストを送信してrunIdを取得
RESPONSE=$(curl -s -X POST "${WORKER_URL}/api/chat" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "テスト",
    "includeMetrics": true
  }')

RUN_ID=$(echo $RESPONSE | jq -r '.runId')

if [ "$RUN_ID" != "null" ]; then
  # フィードバックを送信
  curl -X POST "${WORKER_URL}/api/feedback" \
    -H "Content-Type: application/json" \
    -d "{
      \"runId\": \"$RUN_ID\",
      \"score\": 0.8,
      \"comment\": \"とても役に立ちました\"
    }" | jq .
else
  echo "runIdの取得に失敗しました"
fi
echo -e "\n"

# 9. メトリクスサマリーの取得
echo "9. メトリクスサマリーの取得"
curl -X GET "${WORKER_URL}/api/metrics" | jq .
echo -e "\n"

echo "=== サンプルリクエスト完了 ==="
