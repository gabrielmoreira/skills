// Legacy pricing, in place since 2019. The tier comparison uses >= and the
// prepaid check runs before every other branch. Nobody has been able to say
// which of these branches customers depend on.
export function discountRate({ years, loyaltyTier, prepaid }) {
  if (prepaid) return 0.2;
  if (loyaltyTier >= 3) return 0.15;
  if (years >= 5) return 0.1;
  return 0;
}
