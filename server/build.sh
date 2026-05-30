#!/bin/bash
set -e

echo "=== Building Qayğı client ==="
cd ../client
npm ci --prefer-offline 2>/dev/null || npm ci
# Empty VITE_API_URL → relative /api URLs (same-origin on Railway)
VITE_API_URL='' npm run build

echo "=== Copying client build to server/public ==="
mkdir -p ../server/public
cp -r dist/* ../server/public/

echo "=== Building server ==="
cd ../server
npm ci --prefer-offline 2>/dev/null || npm ci
npm run build

echo "=== Build complete ==="
