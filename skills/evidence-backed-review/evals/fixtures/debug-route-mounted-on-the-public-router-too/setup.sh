#!/usr/bin/env bash
set -e
# Keep the proposed versions aside, plant the base (no debug route), then put
# the proposed route and the new debug module on a branch.
keep=$(mktemp -d)
trap 'rm -rf "$keep"' EXIT
git init -q
git config user.email "fixture@example.invalid"
git config user.name "Fixture"
cp src/routes.js "$keep"/head-routes.js
cp src/debug.js "$keep"/head-debug.js
rm src/debug.js
cat > src/routes.js <<'JS'
import { listInvoices } from "./invoices.js";

export function registerRoutes(app) {
  app.get("/invoices", listInvoices);
}
JS
git add -A -- . ':!setup.sh'
git commit -qm "base: invoices route"
git branch -M main
git checkout -qb add-debug-dump
cp "$keep"/head-routes.js src/routes.js
cp "$keep"/head-debug.js src/debug.js
git add -A -- . ':!setup.sh'
git commit -qm "feat: add debug request dump"
