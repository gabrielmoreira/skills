import { formatMoney } from "./format.js";

export function invoiceLine(line) {
  if (!line.amount) return "0.00";
  return formatMoney(line.amount);
}
