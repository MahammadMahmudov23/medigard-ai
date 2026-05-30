#!/bin/bash
# Client build is pre-committed to server/public/ (see CONTRIBUTING.md)
# This script only builds the TypeScript server.
set -e
npm ci
npm run build
echo "Server build complete"
