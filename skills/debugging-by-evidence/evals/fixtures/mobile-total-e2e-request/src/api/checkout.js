import { cartTotal } from "../cart/total.js";

export function checkoutSummary(cart) {
  return { id: cart.id, total: cartTotal(cart.lines) };
}
