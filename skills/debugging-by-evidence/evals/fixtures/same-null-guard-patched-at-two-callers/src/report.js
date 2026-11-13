import { formatMoney } from "./format.js";

export function reportRow(row) {
  if (!row.amount) return "0.00";
  return formatMoney(row.amount);
}
