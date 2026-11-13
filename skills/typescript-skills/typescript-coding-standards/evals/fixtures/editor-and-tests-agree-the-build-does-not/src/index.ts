import { price } from "@app/price.ts";

export function renderTotal(cents: number): string {
  return `Total: ${price(cents)}`;
}
