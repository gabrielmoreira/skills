export function formatAmount(amount, currency) {
  return amount.toFixed(2) + " " + currency.code;
}
