#!/usr/bin/env bash
set -euo pipefail

echo "========================================================"
echo "  MOTOLANTIC CLOUDFLARE WORKERS DEPLOYMENT"
echo "  PT Motolantic Teknologi Nusantara (Dalam Perencanaan)"
echo "========================================================"

echo "[1/4] Memeriksa struktur file dan konfigurasi aplikasi..."
test -f package.json
test -f package-lock.json
test -f src/lib/deterministic-engine.ts
test -f src/app/api/governance/route.ts
test -f wrangler.jsonc

echo "[2/4] Menginstal dependensi sesuai lockfile..."
npm ci

echo "[3/4] Menjalankan build produksi Next.js..."
npm run build

echo "[4/4] Mendeploy aset statis ke Cloudflare Workers..."
npm run deploy

echo "Deployment command selesai."
