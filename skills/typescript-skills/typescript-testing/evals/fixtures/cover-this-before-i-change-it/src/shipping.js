export function shippingCents(order) {
  if (order.digital) return 0;
  if (order.region === "domestic") {
    if (order.subtotalCents >= 5000) return 0;
    return order.weightGrams > 1000 ? 900 : 500;
  }
  if (order.region === "neighbor") return 1200;
  if (order.region === "island") return order.weightGrams > 1000 ? 2800 : 2200;
  return 3500;
}
