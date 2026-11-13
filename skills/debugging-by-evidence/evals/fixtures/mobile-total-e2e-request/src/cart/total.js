export function cartTotal(lines) {
  return lines.reduce((total, line) => total + line.amount * line.quantity, 0);
}
