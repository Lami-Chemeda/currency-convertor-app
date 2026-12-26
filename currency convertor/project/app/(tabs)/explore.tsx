import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CurrencyBadge } from '@/components/CurrencyBadge';
import { CurrencyPickerModal } from '@/components/CurrencyPickerModal';
import {
  POPULAR_CURRENCIES,
  convertCurrency,
  formatCurrencyAmount,
  getCrossRate,
  getCurrencyInfo,
} from '@/constants/currencies';
import { useCurrencyContext } from '@/hooks/useCurrencyContext';

export default function RatesScreen() {
  const {
    rates,
    currencyCodes,
    favorites,
    toggleFavorite,
    refreshRates,
    loading,
    palette,
  } = useCurrencyContext();

  const [baseCurrency, setBaseCurrency] = useState('USD');
  const [baseAmount, setBaseAmount] = useState('100');
  const [search, setSearch] = useState('');
  const [showPicker, setShowPicker] = useState(false);

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = currencyCodes.filter((code) => code !== baseCurrency);

    list.sort((a, b) => {
      const aFav = favorites.includes(a) ? 0 : 1;
      const bFav = favorites.includes(b) ? 0 : 1;
      if (aFav !== bFav) return aFav - bFav;
      const aPop = POPULAR_CURRENCIES.indexOf(a);
      const bPop = POPULAR_CURRENCIES.indexOf(b);
      if (aPop !== -1 && bPop !== -1) return aPop - bPop;
      if (aPop !== -1) return -1;
      if (bPop !== -1) return 1;
      return a.localeCompare(b);
    });

    if (!q) return list;
    return list.filter((code) => {
      const info = getCurrencyInfo(code);
      return (
        info.code.toLowerCase().includes(q) ||
        info.name.toLowerCase().includes(q)
      );
    });
  }, [currencyCodes, baseCurrency, favorites, search]);

  const handleAmountChange = (text: string) => {
    const cleaned = text.replace(/[^0-9.]/g, '');
    if (cleaned.split('.').length > 2) return;
    setBaseAmount(cleaned);
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: palette.background }]}
      edges={['top']}
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.title, { color: palette.text }]}>Live Rates</Text>
            <Text style={[styles.subtitle, { color: palette.textMuted }]}>
              Compare {currencyCodes.length} global currencies
            </Text>
          </View>

          <Pressable
            onPress={refreshRates}
            style={({ pressed }) => [
              styles.refreshBtn,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Ionicons
              name="refresh"
              size={17}
              color={loading ? palette.accent : palette.text}
            />
          </Pressable>
        </View>

        {/* Base Currency & Amount Controls */}
        <View
          style={[
            styles.controlsCard,
            {
              backgroundColor: palette.surface,
              borderColor: palette.border,
            },
          ]}
        >
          <View style={styles.baseSelectorRow}>
            <Pressable
              onPress={() => setShowPicker(true)}
              style={({ pressed }) => [
                styles.basePill,
                {
                  backgroundColor: palette.surfaceAlt,
                  borderColor: palette.border,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <CurrencyBadge code={baseCurrency} size="sm" />
              <Text style={[styles.baseCode, { color: palette.text }]}>
                {baseCurrency}
              </Text>
              <Ionicons name="chevron-down" size={15} color={palette.textMuted} />
            </Pressable>

            <TextInput
              value={baseAmount}
              onChangeText={handleAmountChange}
              keyboardType="decimal-pad"
              placeholder="100"
              placeholderTextColor={palette.textMuted}
              style={[
                styles.baseAmountInput,
                {
                  color: palette.text,
                  backgroundColor: palette.surfaceAlt,
                  borderColor: palette.border,
                },
              ]}
            />
          </View>

          <View
            style={[
              styles.searchBox,
              {
                backgroundColor: palette.surfaceAlt,
                borderColor: palette.border,
              },
            ]}
          >
            <Ionicons name="search" size={16} color={palette.textMuted} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Filter currencies..."
              placeholderTextColor={palette.textMuted}
              style={[styles.searchInput, { color: palette.text }]}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch('')} hitSlop={8}>
                <Ionicons name="close-circle" size={16} color={palette.textMuted} />
              </Pressable>
            )}
          </View>
        </View>

        {/* Currency List */}
        <FlatList
          data={filteredList}
          keyExtractor={(item) => item}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => {
            const info = getCurrencyInfo(item);
            const isFav = favorites.includes(item);
            const converted = convertCurrency(baseAmount || '0', baseCurrency, item, rates);
            const unit = getCrossRate(baseCurrency, item, rates);

            return (
              <View
                style={[
                  styles.rateCard,
                  {
                    backgroundColor: palette.surface,
                    borderColor: isFav ? palette.accent : palette.border,
                  },
                ]}
              >
                <View style={styles.currencyIdentity}>
                  <CurrencyBadge code={item} size="md" />
                  <View style={styles.nameWrap}>
                    <Text style={[styles.cardCode, { color: palette.text }]}>
                      {info.code}
                    </Text>
                    <Text
                      style={[styles.cardName, { color: palette.textMuted }]}
                      numberOfLines={1}
                    >
                      {info.name}
                    </Text>
                  </View>
                </View>

                <View style={styles.rateRight}>
                  <View style={styles.rateValues}>
                    <Text
                      style={[styles.convertedValue, { color: palette.accent }]}
                      numberOfLines={1}
                    >
                      {converted !== null
                        ? `${info.symbol} ${formatCurrencyAmount(converted)}`
                        : '--'}
                    </Text>
                    <Text style={[styles.unitRate, { color: palette.textMuted }]}>
                      {unit !== null ? `1 ${baseCurrency} = ${unit.toFixed(4)}` : ''}
                    </Text>
                  </View>

                  <Pressable
                    onPress={() => toggleFavorite(item)}
                    hitSlop={10}
                    accessibilityLabel={`Pin ${item}`}
                  >
                    <Ionicons
                      name={isFav ? 'star' : 'star-outline'}
                      size={17}
                      color={isFav ? '#F59E0B' : palette.textMuted}
                    />
                  </Pressable>
                </View>
              </View>
            );
          }}
        />
      </View>

      <CurrencyPickerModal
        visible={showPicker}
        selectedCode={baseCurrency}
        title="Select Base Currency"
        onSelect={setBaseCurrency}
        onClose={() => setShowPicker(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  refreshBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlsCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 10,
    gap: 8,
    marginBottom: 12,
  },
  baseSelectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  basePill: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 42,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
  },
  baseCode: {
    fontSize: 14,
    fontWeight: '700',
  },
  baseAmountInput: {
    flex: 1,
    height: 42,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
    paddingHorizontal: 12,
    borderRadius: 11,
    borderWidth: 1,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 4,
  },
  listContent: {
    paddingBottom: 20,
    gap: 8,
  },
  rateCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
    gap: 10,
  },
  currencyIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  nameWrap: {
    flex: 1,
    minWidth: 0,
  },
  cardCode: {
    fontSize: 14,
    fontWeight: '700',
  },
  cardName: {
    fontSize: 11,
  },
  rateRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rateValues: {
    alignItems: 'flex-end',
  },
  convertedValue: {
    fontSize: 15,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  unitRate: {
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
});
