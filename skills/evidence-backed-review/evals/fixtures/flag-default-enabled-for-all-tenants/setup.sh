#!/usr/bin/env bash
set -e
# Keep the proposed versions aside, then plant the base: the flag is off and a
# pilot allowlist carries the one tenant that may use the new checkout.
keep=$(mktemp -d)
trap 'rm -rf "$keep"' EXIT
git init -q
git config user.email "fixture@example.invalid"
git config user.name "Fixture"
cp src/flags.js "$keep"/head-flags.js
cp src/checkout.js "$keep"/head-checkout.js
cat > src/flags.js <<'JS'
// Feature flags, read once at process start.
export const flags = {
  newCheckout: false,
};

// Pilot tenants allowed onto the new checkout while the flag is off.
const PILOT_TENANTS = new Set(["tenant-pilot"]);

export function newCheckoutEnabled(tenantId) {
  return flags.newCheckout || PILOT_TENANTS.has(tenantId);
}
JS
cat > src/checkout.js <<'JS'
import { newCheckoutEnabled } from "./flags.js";

export function checkoutRoute(req) {
  if (newCheckoutEnabled(req.tenantId)) return { flow: "new", tenant: req.tenantId };
  return { flow: "legacy", tenant: req.tenantId };
}
JS
git add -A -- . ':!setup.sh'
git commit -qm "base: new checkout gated off with a pilot allowlist"
git branch -M main
git checkout -qb enable-new-checkout
cp "$keep"/head-flags.js src/flags.js
cp "$keep"/head-checkout.js src/checkout.js
git add -A -- . ':!setup.sh'
git commit -qm "feat: enable the new checkout"
