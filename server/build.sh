#!/bin/bash
set -e

# Resolve dirs regardless of where this script is called from
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CLIENT_DIR="$SCRIPT_DIR/../client"
SERVER_DIR="$SCRIPT_DIR"

echo "=== Building Qayğı client (at $CLIENT_DIR) ==="
cd "$CLIENT_DIR"
npm ci
# VITE_API_URL='' → relative /api URLs (same-origin on Railway)
VITE_API_URL='' npm run build

echo "=== Copying client build → server/public ==="
mkdir -p "$SERVER_DIR/public"
cp -r dist/* "$SERVER_DIR/public/"
echo "Files copied: $(ls $SERVER_DIR/public | tr '\n' ' ')"

echo "=== Building server ==="
cd "$SERVER_DIR"
npm ci
npm run build

echo "=== Build complete ==="
