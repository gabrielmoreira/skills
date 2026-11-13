export function formatMoney(amount) {
  return (amount.cents / 100).toFixed(2);
}
