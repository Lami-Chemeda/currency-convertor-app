import {
  convertCurrency,
  detectLocalCurrency,
  evaluateAmountExpression,
  formatCurrencyAmount,
} from '@/constants/currencies';

describe('currency helpers', () => {
  const sampleRates = {
    USD: 1,
    EUR: 0.9,
    JPY: 150,
  };

  it('evaluates + and - math expressions safely', () => {
    expect(evaluateAmountExpression('45+18.5')).toBeCloseTo(63.5);
    expect(evaluateAmountExpression('100-25+10')).toBeCloseTo(85);
    expect(evaluateAmountExpression('45+')).toBeCloseTo(45);
    expect(evaluateAmountExpression('')).toBeNull();
  });

  it('converts across currencies and applies optional fee', () => {
    expect(convertCurrency('100', 'USD', 'EUR', sampleRates)).toBeCloseTo(90);
    expect(convertCurrency('100', 'USD', 'EUR', sampleRates, 2)).toBeCloseTo(88.2);
    expect(convertCurrency('150', 'JPY', 'EUR', sampleRates)).toBeCloseTo(0.9);
  });

  it('formats small values with smart decimal precision', () => {
    expect(formatCurrencyAmount(935.935)).toBe('935.94');
    expect(formatCurrencyAmount(0.006667)).toBe('0.006667');
    expect(formatCurrencyAmount(0.65)).toBe('0.65');
  });

  it('detects local currency from timezone or locale without GPS', () => {
    expect(detectLocalCurrency('Africa/Addis_Ababa')).toBe('ETB');
    expect(detectLocalCurrency('Asia/Dubai')).toBe('AED');
    expect(detectLocalCurrency('Unknown/Zone', 'en-GB')).toBe('GBP');
    expect(detectLocalCurrency('Unknown/Zone', 'fr-FR')).toBe('EUR');
  });
});
