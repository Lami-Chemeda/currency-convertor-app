import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { getCurrencyInfo } from '@/constants/currencies';

const BADGE_PALETTE = [
  '#2563EB',
  '#059669',
  '#7C3AED',
  '#DC2626',
  '#D97706',
  '#0891B2',
  '#4F46E5',
  '#DB2777',
  '#0D9488',
  '#EA580C',
];

const CURRENCY_COLORS: Record<string, string> = {
  USD: '#10B981',
  EUR: '#2563EB',
  GBP: '#6366F1',
  JPY: '#E11D48',
  AED: '#0D9488',
  CAD: '#DC2626',
  AUD: '#0284C7',
  CHF: '#B91C1C',
  CNY: '#EA580C',
  INR: '#D97706',
  SAR: '#059669',
  SGD: '#EF4444',
  MYR: '#1D4ED8',
  KRW: '#4338CA',
  TRY: '#E11D48',
};

function getBadgeColor(code: string): string {
  const upper = code.toUpperCase();
  if (CURRENCY_COLORS[upper]) return CURRENCY_COLORS[upper];
  let hash = 0;
  for (let i = 0; i < upper.length; i += 1) {
    hash = upper.charCodeAt(i) + ((hash << 5) - hash);
  }
  return BADGE_PALETTE[Math.abs(hash) % BADGE_PALETTE.length];
}

interface CurrencyBadgeProps {
  code: string;
  size?: 'sm' | 'md' | 'lg';
}

export function CurrencyBadge({ code, size = 'md' }: CurrencyBadgeProps) {
  const info = getCurrencyInfo(code);
  const bgColor = getBadgeColor(code);
  const dimensions =
    size === 'sm'
      ? { width: 26, height: 26, borderRadius: 8, fontSize: 11 }
      : size === 'lg'
      ? { width: 40, height: 40, borderRadius: 12, fontSize: 14 }
      : { width: 32, height: 32, borderRadius: 10, fontSize: 12 };

  const label = info.symbol.length <= 2 ? info.symbol : code.slice(0, 2);

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: bgColor,
          width: dimensions.width,
          height: dimensions.height,
          borderRadius: dimensions.borderRadius,
        },
      ]}
    >
      <Text
        style={[styles.badgeText, { fontSize: dimensions.fontSize }]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontWeight: '800',
    letterSpacing: -0.2,
  },
});
