import { shippingCents } from "./shipping.js";

export function quote(order) {
  const shipping = shippingCents(order);
  return { shippingCents: shipping, totalCents: order.subtotalCents + shipping };
}
