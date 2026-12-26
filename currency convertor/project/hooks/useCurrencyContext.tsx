import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';

import { FALLBACK_RATES, detectLocalCurrency } from '@/constants/currencies';
import { readStoredJson, writeStoredJson } from '@/utils/storage';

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

export interface ConversionRecord {
  id: string;
  amount: string;
  from: string;
  to: string;
  result: string;
  rate: number;
  feePercent: number;
  timestamp: string;
}

interface CachedRatesPayload {
  rates: Record<string, number>;
  savedAt: string;
}

const STORAGE_KEYS = {
  RATES: 'fx_cached_rates_v1',
  FAVORITES: 'fx_favorites_v1',
  THEME: 'fx_theme_v1',
  PAIR: 'fx_selected_pair_v1',
  FEE: 'fx_fee_percent_v1',
  HISTORY: 'fx_conversion_history_v1',
  ALERTS: 'fx_rate_alerts_v1',
};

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

export function getPairAlertKey(from: string, to: string): string {
  return `${from}_${to}`;
}

interface CurrencyContextValue {
  rates: Record<string, number>;
  currencyCodes: string[];
  loading: boolean;
  error: string | null;
  lastUpdated: string | null;
  usingSavedCache: boolean;
  detectedLocalCurrency: string;
  refreshRates: () => Promise<void>;
  favorites: string[];
  toggleFavorite: (code: string) => void;
  currencyFrom: string;
  currencyTo: string;
  setCurrencyFrom: (code: string) => void;
  setCurrencyTo: (code: string) => void;
  swapCurrencies: () => void;
  feePercent: number;
  setFeePercent: (fee: number) => void;
  rateAlerts: Record<string, number>;
  setRateAlert: (from: string, to: string, targetRate: number) => void;
  removeRateAlert: (from: string, to: string) => void;
  history: ConversionRecord[];
  addHistoryEntry: (entry: Omit<ConversionRecord, 'id' | 'timestamp'>) => void;
  clearHistory: () => void;
  palette: ThemePalette;
  toggleTheme: () => void;
}

const CurrencyContext = createContext<CurrencyContextValue | undefined>(undefined);

const API_URL = 'https://api.exchangerate-api.com/v4/latest/USD';

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const detectedLocalCurrency = useMemo(() => detectLocalCurrency(), []);

  const initialCache = useMemo(
    () => readStoredJson<CachedRatesPayload | null>(STORAGE_KEYS.RATES, null),
    []
  );

  const initialPair = useMemo(() => {
    const saved = readStoredJson<{ from: string; to: string } | null>(STORAGE_KEYS.PAIR, null);
    if (saved) return saved;
    const target = detectedLocalCurrency !== 'USD' ? detectedLocalCurrency : 'EUR';
    return { from: 'USD', to: target };
  }, [detectedLocalCurrency]);

  const initialFavorites = useMemo(() => {
    const saved = readStoredJson<string[] | null>(STORAGE_KEYS.FAVORITES, null);
    if (saved) return saved;
    const base = ['USD', 'EUR', 'GBP', 'JPY', 'AED'];
    return base.includes(detectedLocalCurrency) ? base : [detectedLocalCurrency, ...base];
  }, [detectedLocalCurrency]);

  const [themeOverride, setThemeOverride] = useState<'dark' | 'light' | null>(() =>
    readStoredJson<'dark' | 'light' | null>(STORAGE_KEYS.THEME, null)
  );
  const [rates, setRates] = useState<Record<string, number>>(
    initialCache?.rates ?? FALLBACK_RATES
  );
  const [usingSavedCache, setUsingSavedCache] = useState<boolean>(Boolean(initialCache));
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(
    initialCache?.savedAt ?? null
  );
  const [favorites, setFavorites] = useState<string[]>(initialFavorites);
  const [currencyFrom, setCurrencyFromState] = useState<string>(initialPair.from);
  const [currencyTo, setCurrencyToState] = useState<string>(initialPair.to);
  const [feePercent, setFeePercentState] = useState<number>(() =>
    readStoredJson<number>(STORAGE_KEYS.FEE, 0)
  );
  const [rateAlerts, setRateAlerts] = useState<Record<string, number>>(() =>
    readStoredJson<Record<string, number>>(STORAGE_KEYS.ALERTS, {})
  );
  const [history, setHistory] = useState<ConversionRecord[]>(() =>
    readStoredJson<ConversionRecord[]>(STORAGE_KEYS.HISTORY, [])
  );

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
        const nowLabel = new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        });
        setRates(data.rates);
        setLastUpdated(nowLabel);
        setUsingSavedCache(true);
        writeStoredJson<CachedRatesPayload>(STORAGE_KEYS.RATES, {
          rates: data.rates,
          savedAt: nowLabel,
        });
      } else {
        throw new Error('Invalid rates payload');
      }
    } catch {
      const cached = readStoredJson<CachedRatesPayload | null>(STORAGE_KEYS.RATES, null);
      if (cached) {
        setRates(cached.rates);
        setLastUpdated(cached.savedAt);
        setUsingSavedCache(true);
        setError(`Offline • Using saved rates (${cached.savedAt})`);
      } else {
        setUsingSavedCache(false);
        setError('Offline • Using built-in snapshot rates.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshRates();
  }, [refreshRates]);

  const toggleFavorite = useCallback((code: string) => {
    setFavorites((prev) => {
      const next = prev.includes(code)
        ? prev.filter((item) => item !== code)
        : [...prev, code];
      writeStoredJson(STORAGE_KEYS.FAVORITES, next);
      return next;
    });
  }, []);

  const setCurrencyFrom = useCallback((code: string) => {
    setCurrencyFromState((prevFrom) => {
      setCurrencyToState((currTo) => {
        writeStoredJson(STORAGE_KEYS.PAIR, { from: code, to: currTo });
        return currTo;
      });
      return code || prevFrom;
    });
  }, []);

  const setCurrencyTo = useCallback((code: string) => {
    setCurrencyToState((prevTo) => {
      setCurrencyFromState((currFrom) => {
        writeStoredJson(STORAGE_KEYS.PAIR, { from: currFrom, to: code });
        return currFrom;
      });
      return code || prevTo;
    });
  }, []);

  const swapCurrencies = useCallback(() => {
    setCurrencyFromState((prevFrom) => {
      setCurrencyToState((prevTo) => {
        writeStoredJson(STORAGE_KEYS.PAIR, { from: prevTo, to: prevFrom });
        return prevFrom;
      });
      return currencyTo;
    });
  }, [currencyTo]);

  const setFeePercent = useCallback((fee: number) => {
    setFeePercentState(fee);
    writeStoredJson(STORAGE_KEYS.FEE, fee);
  }, []);

  const setRateAlert = useCallback((from: string, to: string, targetRate: number) => {
    if (!Number.isFinite(targetRate) || targetRate <= 0) return;
    const key = getPairAlertKey(from, to);
    setRateAlerts((prev) => {
      const next = { ...prev, [key]: targetRate };
      writeStoredJson(STORAGE_KEYS.ALERTS, next);
      return next;
    });
  }, []);

  const removeRateAlert = useCallback((from: string, to: string) => {
    const key = getPairAlertKey(from, to);
    setRateAlerts((prev) => {
      const next = { ...prev };
      delete next[key];
      writeStoredJson(STORAGE_KEYS.ALERTS, next);
      return next;
    });
  }, []);

  const addHistoryEntry = useCallback(
    (entry: Omit<ConversionRecord, 'id' | 'timestamp'>) => {
      const now = new Date();
      const timestamp = now.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      setHistory((prev) => {
        const latest = prev[0];
        if (
          latest &&
          latest.amount === entry.amount &&
          latest.from === entry.from &&
          latest.to === entry.to &&
          latest.feePercent === entry.feePercent
        ) {
          return prev;
        }
        const record: ConversionRecord = {
          ...entry,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp,
        };
        const next = [record, ...prev].slice(0, 20);
        writeStoredJson(STORAGE_KEYS.HISTORY, next);
        return next;
      });
    },
    []
  );

  const clearHistory = useCallback(() => {
    setHistory([]);
    writeStoredJson(STORAGE_KEYS.HISTORY, []);
  }, []);

  const isDark = themeOverride ? themeOverride === 'dark' : systemScheme !== 'light';
  const palette = isDark ? DARK_PALETTE : LIGHT_PALETTE;

  const toggleTheme = useCallback(() => {
    setThemeOverride((prev) => {
      const currentDark = prev ? prev === 'dark' : systemScheme !== 'light';
      const next = currentDark ? 'light' : 'dark';
      writeStoredJson(STORAGE_KEYS.THEME, next);
      return next;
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
      usingSavedCache,
      detectedLocalCurrency,
      refreshRates,
      favorites,
      toggleFavorite,
      currencyFrom,
      currencyTo,
      setCurrencyFrom,
      setCurrencyTo,
      swapCurrencies,
      feePercent,
      setFeePercent,
      rateAlerts,
      setRateAlert,
      removeRateAlert,
      history,
      addHistoryEntry,
      clearHistory,
      palette,
      toggleTheme,
    }),
    [
      rates,
      currencyCodes,
      loading,
      error,
      lastUpdated,
      usingSavedCache,
      detectedLocalCurrency,
      refreshRates,
      favorites,
      toggleFavorite,
      currencyFrom,
      currencyTo,
      setCurrencyFrom,
      setCurrencyTo,
      swapCurrencies,
      feePercent,
      setFeePercent,
      rateAlerts,
      setRateAlert,
      removeRateAlert,
      history,
      addHistoryEntry,
      clearHistory,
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
