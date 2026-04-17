#!/usr/bin/env bash
set -e

echo "🛡️ Safe Deploy Script (Next.js)"
echo "--------------------------------"

# 0️⃣ 基本防呆
if [ ! -f "package.json" ]; then
  echo "❌ ERROR: package.json not found. Abort."
  exit 1
fi

ROOT_ENV="$(cd .. && cd .. && pwd)/.env"

if [ ! -f "$ROOT_ENV" ]; then
  echo "⚠️ WARNING: root .env not found at $ROOT_ENV"
  echo "   Build may not include NEXT_PUBLIC_* variables"
fi

# 1️⃣ 顯示目前位置
echo "📍 Working directory:"
pwd

# 2️⃣ 清理 cache（只刪安全的）
echo "🧹 Cleaning build cache..."
rm -rf .next
rm -rf node_modules/.cache 2>/dev/null || true

# ❗ 保命確認
if [ ! -f "package.json" ]; then
  echo "❌ package.json was removed unexpectedly. Abort."
  exit 1
fi

# 3️⃣ 安裝依賴（legacy peer deps）
echo "📦 Installing dependencies..."
pnpm install --legacy-peer-deps

# 4️⃣ DEV smoke test（10 秒）
echo "🚦 Starting DEV smoke test (10s)..."
pnpm run dev > /tmp/next-dev.log 2>&1 &
DEV_PID=$!

sleep 10

if ! ps -p $DEV_PID > /dev/null; then
  echo "❌ DEV server failed to start"
  echo "---- dev log ----"
  cat /tmp/next-dev.log
  exit 1
fi

echo "✅ DEV server started successfully"
kill $DEV_PID
sleep 2

# 5️⃣ Production build
echo "🏗️ Running production build..."
pnpm run build

# 6️⃣ 驗證 env 是否 bake 成功
echo "🔍 Verifying NEXT_PUBLIC_BACKEND_URL in bundle..."
if ! grep -R "http://localhost:5001" .next > /dev/null; then
  echo "❌ BACKEND URL not found in .next bundle"
  echo "   Possible env/build issue"
  exit 1
fi

echo "✅ Environment variables baked correctly"

# 7️⃣ 完成
echo "🎉 Safe deploy completed successfully"
echo "👉 You can now run: pnpm run start / pm2 restart"
