// Feature flags, read once at process start.
export const flags = {
  newCheckout: true,
};

export function newCheckoutEnabled() {
  return flags.newCheckout;
}
