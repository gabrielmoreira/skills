export function checkout(flags, cart) {
  if (flags.legacyCheckout) return legacyCheckout(cart);
  return newCheckout(cart);
}
