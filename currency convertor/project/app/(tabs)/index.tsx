import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CurrencyBadge } from '@/components/CurrencyBadge';
import { CurrencyPickerModal } from '@/components/CurrencyPickerModal';
import { InstallAppBanner } from '@/components/InstallAppBanner';
import {
  convertCurrency,
  formatCurrencyAmount,
  getCrossRate,
  getCurrencyInfo,
} from '@/constants/currencies';
import { useCurrencyContext } from '@/hooks/useCurrencyContext';

const QUICK_AMOUNTS = ['10', '50', '100', '500', '1000'];

const KEYPAD_ROWS = [
  ['7', '8', '9'],
  ['4', '5', '6'],
  ['1', '2', '3'],
  ['.', '0', 'BACK'],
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
    refreshRates,
    favorites,
    palette,
    toggleTheme,
  } = useCurrencyContext();

  const { height } = useWindowDimensions();
  const isCompact = height < 740;

  const [amount, setAmount] = useState('100');
  const [currencyFrom, setCurrencyFrom] = useState('USD');
  const [currencyTo, setCurrencyTo] = useState('EUR');
  const [pickerTarget, setPickerTarget] = useState<'from' | 'to' | null>(null);

  const fromInfo = useMemo(() => getCurrencyInfo(currencyFrom), [currencyFrom]);
  const toInfo = useMemo(() => getCurrencyInfo(currencyTo), [currencyTo]);

  const unitRate = useMemo(
    () => getCrossRate(currencyFrom, currencyTo, rates),
    [currencyFrom, currencyTo, rates]
  );

  const convertedValue = useMemo(
    () => convertCurrency(amount || '0', currencyFrom, currencyTo, rates),
    [amount, currencyFrom, currencyTo, rates]
  );

  const handleTextChange = (text: string) => {
    const cleaned = text.replace(/[^0-9.]/g, '');
    const parts = cleaned.split('.');
    if (parts.length > 2) return;
    if (parts[1] && parts[1].length > 4) return;
    setAmount(cleaned);
  };

  const handleKeypadPress = (key: string) => {
    triggerHaptic();
    if (key === 'BACK') {
      setAmount((prev) => (prev.length <= 1 ? '' : prev.slice(0, -1)));
      return;
    }
    setAmount((prev) => {
      if (key === '.') {
        if (prev.includes('.')) return prev;
        return prev === '' ? '0.' : prev + '.';
      }
      if (prev === '0') return key;
      if (prev.length >= 12) return prev;
      const [, decimals] = prev.split('.');
      if (decimals && decimals.length >= 4) return prev;
      return prev + key;
    });
  };

  const handleClear = () => {
    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
    setAmount('');
  };

  const handleSwap = () => {
    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
    setCurrencyFrom(currencyTo);
    setCurrencyTo(currencyFrom);
  };

  const quickCompareCodes = useMemo(
    () => favorites.filter((c) => c !== currencyFrom && rates[c]).slice(0, 3),
    [favorites, currencyFrom, rates]
  );

  const cardPadding = isCompact ? 10 : 14;
  const keyHeight = isCompact ? 36 : 44;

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
                    ? 'Offline snapshot'
                    : `Live • ${lastUpdated ?? 'now'}`}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.headerActions}>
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
        <View style={styles.cardsBlock}>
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
            <View style={[styles.cardTopRow, { marginBottom: isCompact ? 6 : 8 }]}>
              <Text style={[styles.cardLabel, { color: palette.textMuted }]}>
                YOU SEND
              </Text>
              <Text style={[styles.currencySubName, { color: palette.textMuted }]}>
                {fromInfo.name}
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
                  { color: palette.text, fontSize: isCompact ? 24 : 28 },
                ]}
                selectTextOnFocus
              />
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[
                styles.quickChipRow,
                { marginTop: isCompact ? 8 : 10 },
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
            <View style={[styles.cardTopRow, { marginBottom: isCompact ? 6 : 8 }]}>
              <Text style={[styles.cardLabel, { color: palette.textMuted }]}>
                RECIPIENT GETS
              </Text>
              <Text style={[styles.currencySubName, { color: palette.textMuted }]}>
                {toInfo.name}
              </Text>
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

              <View style={styles.resultBox}>
                <Text
                  style={[
                    styles.resultText,
                    { color: palette.accent, fontSize: isCompact ? 22 : 26 },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {convertedValue !== null
                    ? `${toInfo.symbol} ${formatCurrencyAmount(convertedValue)}`
                    : `${toInfo.symbol} 0.00`}
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.rateStrip,
                {
                  borderTopColor: palette.border,
                  marginTop: isCompact ? 8 : 10,
                  paddingTop: isCompact ? 6 : 8,
                },
              ]}
            >
              <View style={styles.rateBadge}>
                <Ionicons name="trending-up" size={13} color={palette.accent} />
                <Text style={[styles.rateLabel, { color: palette.textMuted }]}>
                  Mid-market rate
                </Text>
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
              const val = convertCurrency(amount || '0', currencyFrom, code, rates);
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
                      padding: isCompact ? 7 : 9,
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

        {/* Tactile Numeric Keypad */}
        <View
          style={[
            styles.keypadCard,
            {
              backgroundColor: palette.surface,
              borderColor: palette.border,
              padding: isCompact ? 9 : 12,
            },
          ]}
        >
          <View style={[styles.keypadHeader, { marginBottom: isCompact ? 6 : 8 }]}>
            <Text style={[styles.cardLabel, { color: palette.textMuted }]}>
              KEYPAD
            </Text>
            <Pressable
              onPress={handleClear}
              style={({ pressed }) => [
                styles.clearPill,
                {
                  backgroundColor: palette.dangerSoft,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <Text style={[styles.clearPillText, { color: palette.danger }]}>
                Clear
              </Text>
            </Pressable>
          </View>

          <View style={[styles.keypadGrid, { gap: isCompact ? 6 : 8 }]}>
            {KEYPAD_ROWS.map((row, rowIndex) => (
              <View
                key={rowIndex}
                style={[styles.keypadRow, { gap: isCompact ? 6 : 8 }]}
              >
                {row.map((key) => (
                  <Pressable
                    key={key}
                    onPress={() => handleKeypadPress(key)}
                    style={({ pressed }) => [
                      styles.keypadKey,
                      {
                        height: keyHeight,
                        backgroundColor: pressed
                          ? palette.keypadPress
                          : palette.keypadBg,
                        borderColor: palette.border,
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
                          { color: palette.text, fontSize: isCompact ? 18 : 20 },
                        ]}
                      >
                        {key}
                      </Text>
                    )}
                  </Pressable>
                ))}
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
    gap: 10,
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
    fontSize: 17,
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
    gap: 7,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  errorText: {
    fontSize: 11,
    fontWeight: '500',
    flex: 1,
  },
  cardsBlock: {
    gap: 0,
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
    width: 36,
    height: 36,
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
  },
  rateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  rateLabel: {
    fontSize: 11,
    fontWeight: '500',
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
  keypadHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  clearPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 9,
  },
  clearPillText: {
    fontSize: 11,
    fontWeight: '700',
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
