import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';

import { FALLBACK_RATES } from '@/constants/currencies';

export interface ThemePalette {
  isDark: boolean;
  background: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  accentText: string;
  secondary: string;
  danger: string;
  dangerSoft: string;
  keypadBg: string;
  keypadPress: string;
  tabBarBg: string;
}

const DARK_PALETTE: ThemePalette = {
  isDark: true,
  background: '#090E1A',
  surface: '#111827',
  surfaceAlt: '#1A2438',
  border: '#23304A',
  text: '#F8FAFC',
  textMuted: '#94A3B8',
  accent: '#10B981',
  accentSoft: 'rgba(16, 185, 129, 0.14)',
  accentText: '#FFFFFF',
  secondary: '#6366F1',
  danger: '#F43F5E',
  dangerSoft: 'rgba(244, 63, 94, 0.14)',
  keypadBg: '#162033',
  keypadPress: '#24324D',
  tabBarBg: '#0D1424',
};

const LIGHT_PALETTE: ThemePalette = {
  isDark: false,
  background: '#F1F5F9',
  surface: '#FFFFFF',
  surfaceAlt: '#F8FAFC',
  border: '#E2E8F0',
  text: '#0F172A',
  textMuted: '#64748B',
  accent: '#059669',
  accentSoft: 'rgba(5, 150, 105, 0.1)',
  accentText: '#FFFFFF',
  secondary: '#4F46E5',
  danger: '#E11D48',
  dangerSoft: 'rgba(225, 29, 72, 0.1)',
  keypadBg: '#F8FAFC',
  keypadPress: '#E2E8F0',
  tabBarBg: '#FFFFFF',
};

interface CurrencyContextValue {
  rates: Record<string, number>;
  currencyCodes: string[];
  loading: boolean;
  error: string | null;
  lastUpdated: string | null;
  refreshRates: () => Promise<void>;
  favorites: string[];
  toggleFavorite: (code: string) => void;
  palette: ThemePalette;
  toggleTheme: () => void;
}

const CurrencyContext = createContext<CurrencyContextValue | undefined>(undefined);

const API_URL = 'https://api.exchangerate-api.com/v4/latest/USD';

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [themeOverride, setThemeOverride] = useState<'dark' | 'light' | null>(null);
  const [rates, setRates] = useState<Record<string, number>>(FALLBACK_RATES);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<string[]>(['USD', 'EUR', 'GBP', 'JPY', 'AED']);

  const refreshRates = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(API_URL);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      if (data && data.rates && typeof data.rates === 'object') {
        setRates(data.rates);
        const now = new Date();
        setLastUpdated(
          now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        );
      } else {
        throw new Error('Invalid rates payload');
      }
    } catch {
      setError('Using offline rates. Check your connection and tap refresh.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshRates();
  }, [refreshRates]);

  const toggleFavorite = useCallback((code: string) => {
    setFavorites((prev) =>
      prev.includes(code) ? prev.filter((item) => item !== code) : [...prev, code]
    );
  }, []);

  const isDark = themeOverride ? themeOverride === 'dark' : systemScheme !== 'light';
  const palette = isDark ? DARK_PALETTE : LIGHT_PALETTE;

  const toggleTheme = useCallback(() => {
    setThemeOverride((prev) => {
      const currentDark = prev ? prev === 'dark' : systemScheme !== 'light';
      return currentDark ? 'light' : 'dark';
    });
  }, [systemScheme]);

  const currencyCodes = useMemo(() => Object.keys(rates).sort(), [rates]);

  const value = useMemo(
    () => ({
      rates,
      currencyCodes,
      loading,
      error,
      lastUpdated,
      refreshRates,
      favorites,
      toggleFavorite,
      palette,
      toggleTheme,
    }),
    [
      rates,
      currencyCodes,
      loading,
      error,
      lastUpdated,
      refreshRates,
      favorites,
      toggleFavorite,
      palette,
      toggleTheme,
    ]
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrencyContext(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    throw new Error('useCurrencyContext must be used inside CurrencyProvider');
  }
  return ctx;
}
