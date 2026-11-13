export type Line = { quantity: number | string; unitPriceCents: number | string };

export function calculateTotal(lines: readonly Line[]): number {
  let total = 0;
  for (const line of lines) {
    // @ts-expect-error Migration: supplier numeric strings; expires 2026-10-02; remove after explicit conversion.
    const quantity: number = line.quantity;
    // @ts-expect-error Migration: supplier numeric strings; expires 2026-10-02; remove after explicit conversion.
    const price: number = line.unitPriceCents;
    total += quantity * price;
  }
  return total;
}
