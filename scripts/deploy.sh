#!/usr/bin/env bash
set -euo pipefail
[[ -f .env ]] || cp .env.example .env
TOKEN="$(openssl rand -hex 32)"
if [[ "$OSTYPE" == "darwin"* ]]; then sed -i '' "s|^ADMIN_TOKEN=.*|ADMIN_TOKEN=$TOKEN|" .env
else sed -i "s|^ADMIN_TOKEN=.*|ADMIN_TOKEN=$TOKEN|" .env
fi
npm install
npx vercel --prod --yes
echo "Set DATABASE_URL, ADMIN_PASSWORD, and ADMIN_TOKEN in Vercel Environment Variables."
