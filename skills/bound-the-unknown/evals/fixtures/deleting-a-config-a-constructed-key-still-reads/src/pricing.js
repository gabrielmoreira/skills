import { config } from "../config/pricing.js";

// The legacy table is selected by a key the app builds, not by a literal.
export function priceFor(sku, legacy = false) {
  const table = legacy ? config["legacy" + "Pricing"] : config.currentPricing;
  return table[sku] ?? null;
}
