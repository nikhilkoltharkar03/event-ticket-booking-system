import { describe, expect, it } from 'vitest';
import { calculateTotalPrice, roundCurrency } from '../../src/domain/money';

describe('Currency math utilities (unit)', () => {
  it('rounds floating-point amounts cleanly to 2 decimal places', () => {
    expect(roundCurrency(19.99)).toBe(19.99);
    expect(roundCurrency(1.005)).toBe(1.01);
    expect(roundCurrency(0.1 + 0.2)).toBe(0.3);
  });

  it('calculates exact ticket totals without IEEE-754 drift', () => {
    expect(calculateTotalPrice(19.99, 3)).toBe(59.97);
    expect(calculateTotalPrice(0.1, 3)).toBe(0.3);
    expect(calculateTotalPrice(49.95, 4)).toBe(199.8);
    expect(calculateTotalPrice(0, 5)).toBe(0);
  });
});
