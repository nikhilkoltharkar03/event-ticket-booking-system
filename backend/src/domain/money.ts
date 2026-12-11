/**
 * Rounds a monetary value cleanly to 2 decimal places using integer-cent arithmetic
 * to avoid IEEE-754 floating-point drift (e.g., 19.99 * 3 === 59.97).
 */
export function roundCurrency(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

/**
 * Calculates total price in exact 2-decimal currency precision via integer cents.
 */
export function calculateTotalPrice(unitPrice: number, quantity: number): number {
  const unitCents = Math.round((unitPrice + Number.EPSILON) * 100);
  return (unitCents * quantity) / 100;
}
