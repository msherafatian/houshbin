#!/usr/bin/env bash

set -euo pipefail
umask 077

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TARGET="$ROOT/.deploy-vercel"

cd "$ROOT"

echo "Building React frontend..."

cd frontend
npm ci
npm run build
cd "$ROOT"

mkdir -p "$TARGET"

echo "Copying backend..."

rsync -a --delete \
  --exclude '__pycache__' \
  --exclude '*.pyc' \
  "$ROOT/api/" "$TARGET/api/"

echo "Copying trained model..."

mkdir -p "$TARGET/models/artifacts"

cp models/artifacts/smile_ridge_preoperative_1.0.0.joblib \
   "$TARGET/models/artifacts/"

echo "Copying frontend..."

mkdir -p "$TARGET/public"

rsync -a --delete \
  "$ROOT/frontend/dist/" "$TARGET/public/"

echo "Copying deployment configuration..."

cp deployment/vercel/app.py "$TARGET/app.py"
cp deployment/vercel/vercel.json "$TARGET/vercel.json"
cp deployment/vercel/.vercelignore "$TARGET/.vercelignore"

cp requirements-vercel.txt "$TARGET/requirements.txt"

printf '3.14\n' > "$TARGET/.python-version"

echo "Checking deployment files..."

for FILE in \
  app.py \
  vercel.json \
  .vercelignore \
  requirements.txt \
  public/index.html \
  models/artifacts/smile_ridge_preoperative_1.0.0.joblib
do
  test -s "$TARGET/$FILE"
  echo "PASS: $FILE"
done

echo "Deployment package prepared successfully."

du -sh "$TARGET"
