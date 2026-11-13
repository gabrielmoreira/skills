export function legacyQuantity(value: number | string): number {
  // @ts-expect-error Upstream still declares numeric strings; expires 2026-11-03; remove when adapter returns numbers.
  const quantity: number = value;
  return quantity;
}

export function legacyPrice(value: number | string): number {
  // @ts-expect-error Upstream still declares numeric strings; expires 2026-11-03; remove when adapter returns numbers.
  const price: number = value;
  return price;
}
