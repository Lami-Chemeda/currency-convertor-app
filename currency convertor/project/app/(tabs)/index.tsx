import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CurrencyBadge } from '@/components/CurrencyBadge';
import { CurrencyPickerModal } from '@/components/CurrencyPickerModal';
import { HistoryModal } from '@/components/HistoryModal';
import { InstallAppBanner } from '@/components/InstallAppBanner';
import { RateAlertModal } from '@/components/RateAlertModal';
import { RateChartModal } from '@/components/RateChartModal';
import {
  convertCurrency,
  evaluateAmountExpression,
  formatCurrencyAmount,
  getCrossRate,
  getCurrencyInfo,
} from '@/constants/currencies';
import { getPairAlertKey, useCurrencyContext } from '@/hooks/useCurrencyContext';

const QUICK_AMOUNTS = ['10', '50', '100', '500', '1000'];
const FEE_OPTIONS = [0, 1, 2, 3];

const KEYPAD_ROWS = [
  ['7', '8', '9', '+'],
  ['4', '5', '6', '-'],
  ['1', '2', '3', 'BACK'],
  ['.', '0', 'CLEAR', '='],
];

function triggerHaptic(style = Haptics.ImpactFeedbackStyle.Light) {
  if (Platform.OS !== 'web') {
    Haptics.impactAsync(style).catch(() => {});
  }
}

export default function ConverterScreen() {
  const {
    rates,
    loading,
    error,
    lastUpdated,
    usingSavedCache,
    refreshRates,
    favorites,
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
    palette,
    toggleTheme,
  } = useCurrencyContext();

  const { height } = useWindowDimensions();
  const isCompact = height < 740;

  const [amount, setAmount] = useState('100');
  const [pickerTarget, setPickerTarget] = useState<'from' | 'to' | null>(null);
  const [showChart, setShowChart] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showAlertModal, setShowAlertModal] = useState(false);
  const [copied, setCopied] = useState(false);

  const fromInfo = useMemo(() => getCurrencyInfo(currencyFrom), [currencyFrom]);
  const toInfo = useMemo(() => getCurrencyInfo(currencyTo), [currencyTo]);

  const unitRate = useMemo(
    () => getCrossRate(currencyFrom, currencyTo, rates),
    [currencyFrom, currencyTo, rates]
  );

  const activeTargetRate = rateAlerts[getPairAlertKey(currencyFrom, currencyTo)] ?? null;
  const isTargetReached = Boolean(
    unitRate !== null && activeTargetRate !== null && unitRate >= activeTargetRate
  );

  const evaluatedInput = useMemo(
    () => evaluateAmountExpression(amount || '0'),
    [amount]
  );

  const hasExpression = /[+-]/.test(amount.replace(/^-/, ''));

  const convertedValue = useMemo(
    () => convertCurrency(amount || '0', currencyFrom, currencyTo, rates, feePercent),
    [amount, currencyFrom, currencyTo, rates, feePercent]
  );

  const saveCurrentToHistory = (inputText = amount) => {
    const val = convertCurrency(inputText || '0', currencyFrom, currencyTo, rates, feePercent);
    const evalNum = evaluateAmountExpression(inputText || '0');
    if (val === null || evalNum === null || evalNum <= 0 || unitRate === null) return;
    addHistoryEntry({
      amount: formatCurrencyAmount(evalNum),
      from: currencyFrom,
      to: currencyTo,
      result: formatCurrencyAmount(val),
      rate: unitRate,
      feePercent,
    });
  };

  const handleTextChange = (text: string) => {
    const cleaned = text.replace(/[^0-9.+-]/g, '');
    setAmount(cleaned);
  };

  const handleKeypadPress = (key: string) => {
    triggerHaptic();
    if (key === 'CLEAR') {
      setAmount('');
      return;
    }
    if (key === 'BACK') {
      setAmount((prev) => (prev.length <= 1 ? '' : prev.slice(0, -1)));
      return;
    }
    if (key === '=') {
      const evaluated = evaluateAmountExpression(amount);
      if (evaluated !== null) {
        const formatted = String(Number(evaluated.toFixed(4)));
        setAmount(formatted);
        saveCurrentToHistory(formatted);
      }
      return;
    }
    setAmount((prev) => {
      if (key === '+' || key === '-') {
        if (!prev) return key === '-' ? '-' : prev;
        const lastChar = prev[prev.length - 1];
        if (lastChar === '+' || lastChar === '-') {
          return prev.slice(0, -1) + key;
        }
        return prev + key;
      }
      if (key === '.') {
        const lastSegment = prev.split(/[+-]/).pop() ?? '';
        if (lastSegment.includes('.')) return prev;
        return prev === '' || /[+-]$/.test(prev) ? prev + '0.' : prev + '.';
      }
      if (prev === '0') return key;
      if (prev.length >= 16) return prev;
      return prev + key;
    });
  };

  const handleSwap = () => {
    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
    swapCurrencies();
  };

  const cycleFee = () => {
    triggerHaptic();
    const idx = FEE_OPTIONS.indexOf(feePercent);
    const next = FEE_OPTIONS[(idx + 1) % FEE_OPTIONS.length];
    setFeePercent(next);
  };

  const buildSummaryText = () => {
    const inVal = evaluatedInput ?? 0;
    const outVal = convertedValue ?? 0;
    const ratePart = unitRate ? ` (1 ${currencyFrom} = ${unitRate.toFixed(4)} ${currencyTo})` : '';
    const feePart = feePercent > 0 ? ` [${feePercent}% fee applied]` : '';
    return `${formatCurrencyAmount(inVal)} ${currencyFrom} = ${formatCurrencyAmount(outVal)} ${currencyTo}${ratePart}${feePart}`;
  };

  const handleCopy = async () => {
    triggerHaptic();
    const text = buildSummaryText();
    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(text);
      }
      saveCurrentToHistory();
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleShare = async () => {
    triggerHaptic();
    const text = buildSummaryText();
    try {
      saveCurrentToHistory();
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title: 'Currency Conversion', text });
      } else {
        await Share.share({ message: text });
      }
    } catch {
      // User dismissed share sheet
    }
  };

  const quickCompareCodes = useMemo(
    () => favorites.filter((c) => c !== currencyFrom && rates[c]).slice(0, 3),
    [favorites, currencyFrom, rates]
  );

  const handleShortcutKey = useCallback(
    (key: string) => {
      if (key === 'Enter') {
        handleKeypadPress('=');
      } else if (key === 'Escape') {
        handleKeypadPress('CLEAR');
      } else if (key === 'Backspace') {
        handleKeypadPress('BACK');
      } else if (key === 's' || key === 'S') {
        handleSwap();
      } else if (/^[0-9.+-]$/.test(key)) {
        handleKeypadPress(key);
      }
    },
    [amount, currencyFrom, currencyTo, unitRate, feePercent]
  );

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (pickerTarget !== null || showChart || showHistory || showAlertModal) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        if (event.key === 'Enter') {
          event.preventDefault();
          handleShortcutKey('Enter');
        } else if (event.key === 'Escape') {
          event.preventDefault();
          handleShortcutKey('Escape');
        }
        return;
      }
      if (
        event.key === 'Enter' ||
        event.key === 'Escape' ||
        event.key === 'Backspace' ||
        event.key === 's' ||
        event.key === 'S' ||
        /^[0-9.+-]$/.test(event.key)
      ) {
        event.preventDefault();
        handleShortcutKey(event.key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleShortcutKey, pickerTarget, showChart, showHistory, showAlertModal]);

  const cardPadding = isCompact ? 10 : 13;
  const keyHeight = isCompact ? 35 : 42;

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: palette.background }]}
      edges={['top']}
    >
      <ScrollView
        style={styles.flexOne}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingVertical: isCompact ? 6 : 10, gap: isCompact ? 6 : 8 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Top App Header */}
        <View style={styles.topBar}>
          <View style={styles.brandRow}>
            <View style={[styles.logoBadge, { borderColor: palette.border }]}>
              <Image
                source={require('@/assets/images/icon.png')}
                style={styles.logoImage}
                resizeMode="cover"
              />
            </View>
            <View>
              <Text style={[styles.appTitle, { color: palette.text }]}>
                Currency Converter
              </Text>
              <View style={styles.statusRow}>
                <View
                  style={[
                    styles.statusDot,
                    { backgroundColor: error ? '#F59E0B' : palette.accent },
                  ]}
                />
                <Text style={[styles.statusText, { color: palette.textMuted }]}>
                  {loading
                    ? 'Updating rates...'
                    : error
                    ? usingSavedCache
                      ? `Offline • Saved ${lastUpdated ?? ''}`
                      : 'Offline snapshot'
                    : `Live • ${lastUpdated ?? 'now'}`}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              onPress={() => {
                triggerHaptic();
                setShowHistory(true);
              }}
              style={({ pressed }) => [
                styles.iconBtn,
                {
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
              accessibilityLabel="Open conversion history"
            >
              <Ionicons name="time-outline" size={16} color={palette.text} />
              {history.length > 0 && (
                <View style={[styles.historyDot, { backgroundColor: palette.accent }]} />
              )}
            </Pressable>

            <Pressable
              onPress={() => {
                triggerHaptic();
                refreshRates();
              }}
              style={({ pressed }) => [
                styles.iconBtn,
                {
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
              accessibilityLabel="Refresh exchange rates"
            >
              {loading ? (
                <ActivityIndicator size="small" color={palette.accent} />
              ) : (
                <Ionicons name="refresh" size={16} color={palette.text} />
              )}
            </Pressable>

            <Pressable
              onPress={() => {
                triggerHaptic();
                toggleTheme();
              }}
              style={({ pressed }) => [
                styles.iconBtn,
                {
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
              accessibilityLabel="Toggle light or dark theme"
            >
              <Ionicons
                name={palette.isDark ? 'sunny-outline' : 'moon-outline'}
                size={16}
                color={palette.text}
              />
            </Pressable>
          </View>
        </View>

        <InstallAppBanner />

        {error && (
          <Pressable
            onPress={refreshRates}
            style={[
              styles.errorBanner,
              {
                backgroundColor: palette.dangerSoft,
                borderColor: palette.danger,
              },
            ]}
          >
            <Ionicons name="cloud-offline-outline" size={14} color={palette.danger} />
            <Text style={[styles.errorText, { color: palette.danger }]} numberOfLines={1}>
              {error}
            </Text>
          </Pressable>
        )}

        {/* Converter Cards */}
        <View>
          {/* FROM Card */}
          <View
            style={[
              styles.card,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
                padding: cardPadding,
              },
            ]}
          >
            <View style={[styles.cardTopRow, { marginBottom: isCompact ? 5 : 7 }]}>
              <Text style={[styles.cardLabel, { color: palette.textMuted }]}>
                YOU SEND
              </Text>
              <Text style={[styles.currencySubName, { color: palette.textMuted }]}>
                {hasExpression && evaluatedInput !== null
                  ? `= ${formatCurrencyAmount(evaluatedInput)} ${currencyFrom}`
                  : fromInfo.name}
              </Text>
            </View>

            <View style={styles.cardInputRow}>
              <Pressable
                onPress={() => setPickerTarget('from')}
                style={({ pressed }) => [
                  styles.currencyPill,
                  {
                    backgroundColor: palette.surfaceAlt,
                    borderColor: palette.border,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <CurrencyBadge code={currencyFrom} size="sm" />
                <Text style={[styles.pillCode, { color: palette.text }]}>
                  {currencyFrom}
                </Text>
                <Ionicons name="chevron-down" size={14} color={palette.textMuted} />
              </Pressable>

              <TextInput
                value={amount}
                onChangeText={handleTextChange}
                placeholder="0"
                placeholderTextColor={palette.textMuted}
                keyboardType="decimal-pad"
                style={[
                  styles.amountInput,
                  { color: palette.text, fontSize: isCompact ? 23 : 27 },
                ]}
                selectTextOnFocus
              />
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[
                styles.quickChipRow,
                { marginTop: isCompact ? 7 : 9 },
              ]}
            >
              {QUICK_AMOUNTS.map((preset) => {
                const isActive = amount === preset;
                return (
                  <Pressable
                    key={preset}
                    onPress={() => {
                      triggerHaptic();
                      setAmount(preset);
                    }}
                    style={({ pressed }) => [
                      styles.quickChip,
                      {
                        backgroundColor: isActive
                          ? palette.accentSoft
                          : palette.surfaceAlt,
                        borderColor: isActive ? palette.accent : palette.border,
                        opacity: pressed ? 0.8 : 1,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.quickChipText,
                        { color: isActive ? palette.accent : palette.textMuted },
                      ]}
                    >
                      {fromInfo.symbol}
                      {Number(preset).toLocaleString()}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Floating Swap Button */}
          <View style={styles.swapWrapper}>
            <Pressable
              onPress={handleSwap}
              style={({ pressed }) => [
                styles.swapButton,
                {
                  backgroundColor: palette.accent,
                  borderColor: palette.background,
                  transform: [{ scale: pressed ? 0.92 : 1 }],
                },
              ]}
              accessibilityLabel="Swap currencies"
            >
              <Ionicons name="swap-vertical" size={18} color="#FFFFFF" />
            </Pressable>
          </View>

          {/* TO Card */}
          <View
            style={[
              styles.card,
              {
                backgroundColor: palette.surface,
                borderColor: palette.accent,
                padding: cardPadding,
              },
            ]}
          >
            <View style={[styles.cardTopRow, { marginBottom: isCompact ? 5 : 7 }]}>
              <Text style={[styles.cardLabel, { color: palette.textMuted }]}>
                {feePercent > 0 ? `AFTER ${feePercent}% FEE` : 'RECIPIENT GETS'}
              </Text>
              <View style={styles.resultActions}>
                <Pressable
                  onPress={handleCopy}
                  style={({ pressed }) => [
                    styles.miniActionBtn,
                    {
                      backgroundColor: copied ? palette.accentSoft : palette.surfaceAlt,
                      borderColor: copied ? palette.accent : palette.border,
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}
                  accessibilityLabel="Copy conversion result"
                >
                  <Ionicons
                    name={copied ? 'checkmark' : 'copy-outline'}
                    size={12}
                    color={copied ? palette.accent : palette.textMuted}
                  />
                  <Text
                    style={[
                      styles.miniActionText,
                      { color: copied ? palette.accent : palette.textMuted },
                    ]}
                  >
                    {copied ? 'Copied' : 'Copy'}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={handleShare}
                  style={({ pressed }) => [
                    styles.miniActionBtn,
                    {
                      backgroundColor: palette.surfaceAlt,
                      borderColor: palette.border,
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}
                  accessibilityLabel="Share conversion result"
                >
                  <Ionicons name="share-social-outline" size={12} color={palette.textMuted} />
                </Pressable>
              </View>
            </View>

            <View style={styles.cardInputRow}>
              <Pressable
                onPress={() => setPickerTarget('to')}
                style={({ pressed }) => [
                  styles.currencyPill,
                  {
                    backgroundColor: palette.surfaceAlt,
                    borderColor: palette.border,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <CurrencyBadge code={currencyTo} size="sm" />
                <Text style={[styles.pillCode, { color: palette.text }]}>
                  {currencyTo}
                </Text>
                <Ionicons name="chevron-down" size={14} color={palette.textMuted} />
              </Pressable>

              <Pressable onPress={handleCopy} style={styles.resultBox}>
                <Text
                  style={[
                    styles.resultText,
                    { color: palette.accent, fontSize: isCompact ? 22 : 25 },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {convertedValue !== null
                    ? `${toInfo.symbol} ${formatCurrencyAmount(convertedValue)}`
                    : `${toInfo.symbol} 0.00`}
                </Text>
              </Pressable>
            </View>

            <View
              style={[
                styles.rateStrip,
                {
                  borderTopColor: palette.border,
                  marginTop: isCompact ? 7 : 9,
                  paddingTop: isCompact ? 6 : 8,
                },
              ]}
            >
              <View style={styles.rateLeftActions}>
                <Pressable
                  onPress={cycleFee}
                  style={({ pressed }) => [
                    styles.ratePillBtn,
                    {
                      backgroundColor:
                        feePercent > 0 ? palette.accentSoft : palette.surfaceAlt,
                      borderColor: feePercent > 0 ? palette.accent : palette.border,
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.ratePillText,
                      { color: feePercent > 0 ? palette.accent : palette.textMuted },
                    ]}
                  >
                    Fee: {feePercent}%
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    triggerHaptic();
                    setShowChart(true);
                  }}
                  style={({ pressed }) => [
                    styles.ratePillBtn,
                    {
                      backgroundColor: palette.surfaceAlt,
                      borderColor: palette.border,
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}
                >
                  <Ionicons name="trending-up" size={12} color={palette.accent} />
                  <Text style={[styles.ratePillText, { color: palette.text }]}>
                    Chart
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    triggerHaptic();
                    setShowAlertModal(true);
                  }}
                  style={({ pressed }) => [
                    styles.ratePillBtn,
                    {
                      backgroundColor: isTargetReached
                        ? palette.accentSoft
                        : activeTargetRate
                        ? palette.surfaceAlt
                        : palette.surfaceAlt,
                      borderColor: isTargetReached
                        ? palette.accent
                        : activeTargetRate
                        ? palette.secondary
                        : palette.border,
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}
                  accessibilityLabel="Set target rate alert"
                >
                  <Ionicons
                    name={isTargetReached ? 'notifications' : 'notifications-outline'}
                    size={12}
                    color={
                      isTargetReached
                        ? palette.accent
                        : activeTargetRate
                        ? palette.secondary
                        : palette.textMuted
                    }
                  />
                  {activeTargetRate !== null && (
                    <Text
                      style={[
                        styles.ratePillText,
                        { color: isTargetReached ? palette.accent : palette.text },
                      ]}
                    >
                      {isTargetReached ? 'Hit!' : activeTargetRate.toFixed(2)}
                    </Text>
                  )}
                </Pressable>
              </View>

              <Text style={[styles.rateValue, { color: palette.text }]}>
                {unitRate !== null
                  ? `1 ${currencyFrom} = ${unitRate.toFixed(4)} ${currencyTo}`
                  : '--'}
              </Text>
            </View>
          </View>
        </View>

        {/* Pinned Quick-Compare Strip */}
        {quickCompareCodes.length > 0 && (
          <View style={styles.compareRow}>
            {quickCompareCodes.map((code) => {
              const val = convertCurrency(
                amount || '0',
                currencyFrom,
                code,
                rates,
                feePercent
              );
              const isTarget = code === currencyTo;
              return (
                <Pressable
                  key={code}
                  onPress={() => {
                    triggerHaptic();
                    setCurrencyTo(code);
                  }}
                  style={({ pressed }) => [
                    styles.compareChip,
                    {
                      backgroundColor: isTarget ? palette.accentSoft : palette.surface,
                      borderColor: isTarget ? palette.accent : palette.border,
                      padding: isCompact ? 6 : 8,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <View style={styles.compareChipTop}>
                    <CurrencyBadge code={code} size="sm" />
                    <Text style={[styles.compareCode, { color: palette.text }]}>
                      {code}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.compareVal,
                      { color: isTarget ? palette.accent : palette.textMuted },
                    ]}
                    numberOfLines={1}
                  >
                    {val !== null ? formatCurrencyAmount(val) : '--'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* 4x4 Tactile Calculator Keypad (+, -, =, Clear, Backspace) */}
        <View
          style={[
            styles.keypadCard,
            {
              backgroundColor: palette.surface,
              borderColor: palette.border,
              padding: isCompact ? 8 : 10,
            },
          ]}
        >
          <View style={[styles.keypadGrid, { gap: isCompact ? 5 : 7 }]}>
            {KEYPAD_ROWS.map((row, rowIndex) => (
              <View
                key={rowIndex}
                style={[styles.keypadRow, { gap: isCompact ? 5 : 7 }]}
              >
                {row.map((key) => {
                  const isEqual = key === '=';
                  const isClear = key === 'CLEAR';
                  const isOp = key === '+' || key === '-';
                  return (
                    <Pressable
                      key={key}
                      onPress={() => handleKeypadPress(key)}
                      style={({ pressed }) => [
                        styles.keypadKey,
                        {
                          height: keyHeight,
                          backgroundColor: isEqual
                            ? palette.accent
                            : isClear
                            ? palette.dangerSoft
                            : isOp
                            ? palette.accentSoft
                            : pressed
                            ? palette.keypadPress
                            : palette.keypadBg,
                          borderColor: isEqual
                            ? palette.accent
                            : isClear
                            ? palette.danger
                            : isOp
                            ? palette.accent
                            : palette.border,
                          opacity: pressed ? 0.82 : 1,
                        },
                      ]}
                    >
                      {key === 'BACK' ? (
                        <Ionicons
                          name="backspace-outline"
                          size={isCompact ? 18 : 20}
                          color={palette.text}
                        />
                      ) : (
                        <Text
                          style={[
                            styles.keypadKeyText,
                            {
                              color: isEqual
                                ? '#FFFFFF'
                                : isClear
                                ? palette.danger
                                : isOp
                                ? palette.accent
                                : palette.text,
                              fontSize: isClear
                                ? 12
                                : isCompact
                                ? 18
                                : 20,
                            },
                          ]}
                        >
                          {isClear ? 'C' : key}
                        </Text>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
        </View>

        {/* Always-Visible Developer Attribution */}
        <View style={styles.developedRow}>
          <Ionicons name="code-slash" size={12} color={palette.accent} />
          <Text style={[styles.developedText, { color: palette.textMuted }]}>
            Developed by{' '}
            <Text style={{ color: palette.text, fontWeight: '700' }}>Lami</Text>
          </Text>
        </View>
      </ScrollView>

      <CurrencyPickerModal
        visible={pickerTarget !== null}
        selectedCode={pickerTarget === 'from' ? currencyFrom : currencyTo}
        title={pickerTarget === 'from' ? 'Select Base Currency' : 'Select Target Currency'}
        onSelect={(code) => {
          if (pickerTarget === 'from') setCurrencyFrom(code);
          if (pickerTarget === 'to') setCurrencyTo(code);
        }}
        onClose={() => setPickerTarget(null)}
      />

      <RateChartModal
        visible={showChart}
        from={currencyFrom}
        to={currencyTo}
        onClose={() => setShowChart(false)}
      />

      <HistoryModal
        visible={showHistory}
        onSelectEntry={(entry) => {
          setCurrencyFrom(entry.from);
          setCurrencyTo(entry.to);
          setFeePercent(entry.feePercent);
          setAmount(entry.amount.replace(/,/g, ''));
        }}
        onClose={() => setShowHistory(false)}
      />

      <RateAlertModal
        visible={showAlertModal}
        from={currencyFrom}
        to={currencyTo}
        currentRate={unitRate}
        existingTarget={activeTargetRate}
        onSave={(target) => setRateAlert(currencyFrom, currencyTo, target)}
        onRemove={() => removeRateAlert(currencyFrom, currencyTo)}
        onClose={() => setShowAlertModal(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flexOne: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 14,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  logoBadge: {
    width: 36,
    height: 36,
    borderRadius: 11,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  appTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 1,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '500',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 6,
  },
  iconBtn: {
    width: 33,
    height: 33,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyDot: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  errorText: {
    fontSize: 11,
    fontWeight: '500',
    flex: 1,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  currencySubName: {
    fontSize: 11,
    fontWeight: '500',
  },
  resultActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  miniActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  miniActionText: {
    fontSize: 10,
    fontWeight: '700',
  },
  cardInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  currencyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
  },
  pillCode: {
    fontSize: 14,
    fontWeight: '700',
  },
  amountInput: {
    flex: 1,
    fontWeight: '700',
    textAlign: 'right',
    paddingVertical: 0,
    fontVariant: ['tabular-nums'],
    minWidth: 0,
  },
  resultBox: {
    flex: 1,
    alignItems: 'flex-end',
    justifyContent: 'center',
    minWidth: 0,
  },
  resultText: {
    fontWeight: '800',
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  quickChipRow: {
    gap: 6,
  },
  quickChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  quickChipText: {
    fontSize: 11,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  swapWrapper: {
    alignItems: 'center',
    marginVertical: -15,
    zIndex: 10,
  },
  swapButton: {
    width: 35,
    height: 35,
    borderRadius: 18,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 6,
  },
  rateStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    gap: 6,
  },
  rateLeftActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ratePillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  ratePillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  rateValue: {
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  compareRow: {
    flexDirection: 'row',
    gap: 7,
  },
  compareChip: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    gap: 2,
  },
  compareChipTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  compareCode: {
    fontSize: 11,
    fontWeight: '700',
  },
  compareVal: {
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  keypadCard: {
    borderRadius: 16,
    borderWidth: 1,
  },
  keypadGrid: {},
  keypadRow: {
    flexDirection: 'row',
  },
  keypadKey: {
    flex: 1,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keypadKeyText: {
    fontWeight: '700',
  },
  developedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 2,
  },
  developedText: {
    fontSize: 11,
    fontWeight: '500',
  },
});
