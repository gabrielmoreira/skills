export function discountFor(tier, subtotal) {
  if (tier === "gold") return subtotal * 0.2;
  if (tier === "silver") return subtotal * 0.1;
  return 0;
}
