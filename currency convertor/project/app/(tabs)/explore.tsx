import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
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

type RatesFilter = 'all' | 'favorites' | 'cheatsheet';

const TRAVEL_DENOMINATIONS = [1, 5, 10, 20, 50, 100, 500, 1000];

export default function RatesScreen() {
  const router = useRouter();
  const {
    rates,
    currencyCodes,
    favorites,
    toggleFavorite,
    currencyFrom,
    currencyTo,
    setCurrencyFrom,
    setCurrencyTo,
    refreshRates,
    loading,
    palette,
  } = useCurrencyContext();

  const [baseCurrency, setBaseCurrency] = useState(currencyFrom || 'USD');
  const [cheatTarget, setCheatTarget] = useState(currencyTo || 'EUR');
  const [baseAmount, setBaseAmount] = useState('100');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<RatesFilter>('all');
  const [pickerFor, setPickerFor] = useState<'base' | 'target' | null>(null);

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = currencyCodes.filter((code) => code !== baseCurrency);

    if (filter === 'favorites') {
      list = list.filter((code) => favorites.includes(code));
    }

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
  }, [currencyCodes, baseCurrency, favorites, search, filter]);

  const handleAmountChange = (text: string) => {
    const cleaned = text.replace(/[^0-9.]/g, '');
    if (cleaned.split('.').length > 2) return;
    setBaseAmount(cleaned);
  };

  const handleConvertCurrency = (targetCode: string) => {
    setCurrencyFrom(baseCurrency);
    setCurrencyTo(targetCode);
    router.navigate('/');
  };

  const baseInfo = useMemo(() => getCurrencyInfo(baseCurrency), [baseCurrency]);
  const targetInfo = useMemo(() => getCurrencyInfo(cheatTarget), [cheatTarget]);
  const cheatRate = useMemo(
    () => getCrossRate(baseCurrency, cheatTarget, rates),
    [baseCurrency, cheatTarget, rates]
  );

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
              Tap any currency to open in Converter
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

        {/* Filter Mode Pills */}
        <View style={styles.filterRow}>
          {(
            [
              { key: 'all', label: 'All' },
              { key: 'favorites', label: `Favorites (${favorites.length})` },
              { key: 'cheatsheet', label: 'Travel Sheet' },
            ] as { key: RatesFilter; label: string }[]
          ).map((tab) => {
            const active = filter === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setFilter(tab.key)}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: active ? palette.accentSoft : palette.surface,
                    borderColor: active ? palette.accent : palette.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: active ? palette.accent : palette.textMuted },
                  ]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {filter === 'cheatsheet' ? (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.cheatContent}
          >
            <View
              style={[
                styles.controlsCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.cheatLabel, { color: palette.textMuted }]}>
                QUICK TRAVEL DENOMINATION TABLE
              </Text>
              <View style={styles.cheatPairRow}>
                <Pressable
                  onPress={() => setPickerFor('base')}
                  style={[
                    styles.basePill,
                    {
                      flex: 1,
                      justifyContent: 'space-between',
                      backgroundColor: palette.surfaceAlt,
                      borderColor: palette.border,
                    },
                  ]}
                >
                  <View style={styles.pillInner}>
                    <CurrencyBadge code={baseCurrency} size="sm" />
                    <Text style={[styles.baseCode, { color: palette.text }]}>
                      {baseCurrency}
                    </Text>
                  </View>
                  <Ionicons name="chevron-down" size={15} color={palette.textMuted} />
                </Pressable>

                <Pressable
                  onPress={() => {
                    const prevBase = baseCurrency;
                    setBaseCurrency(cheatTarget);
                    setCheatTarget(prevBase);
                  }}
                  style={[
                    styles.swapMiniBtn,
                    { backgroundColor: palette.accentSoft, borderColor: palette.accent },
                  ]}
                >
                  <Ionicons name="swap-horizontal" size={16} color={palette.accent} />
                </Pressable>

                <Pressable
                  onPress={() => setPickerFor('target')}
                  style={[
                    styles.basePill,
                    {
                      flex: 1,
                      justifyContent: 'space-between',
                      backgroundColor: palette.surfaceAlt,
                      borderColor: palette.border,
                    },
                  ]}
                >
                  <View style={styles.pillInner}>
                    <CurrencyBadge code={cheatTarget} size="sm" />
                    <Text style={[styles.baseCode, { color: palette.text }]}>
                      {cheatTarget}
                    </Text>
                  </View>
                  <Ionicons name="chevron-down" size={15} color={palette.textMuted} />
                </Pressable>
              </View>
            </View>

            <View
              style={[
                styles.cheatTable,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              {TRAVEL_DENOMINATIONS.map((denomination, index) => {
                const converted = cheatRate !== null ? denomination * cheatRate : null;
                return (
                  <View
                    key={denomination}
                    style={[
                      styles.cheatRow,
                      index > 0 && {
                        borderTopWidth: 1,
                        borderTopColor: palette.border,
                      },
                    ]}
                  >
                    <Text style={[styles.cheatLeft, { color: palette.text }]}>
                      {baseInfo.symbol} {denomination.toLocaleString()} {baseCurrency}
                    </Text>
                    <Text style={[styles.cheatRight, { color: palette.accent }]}>
                      {converted !== null
                        ? `${targetInfo.symbol} ${formatCurrencyAmount(converted)} ${cheatTarget}`
                        : '--'}
                    </Text>
                  </View>
                );
              })}
            </View>
          </ScrollView>
        ) : (
          <>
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
                  onPress={() => setPickerFor('base')}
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
              ListEmptyComponent={
                <View style={styles.emptyBox}>
                  <Ionicons name="star-outline" size={28} color={palette.textMuted} />
                  <Text style={[styles.emptyText, { color: palette.textMuted }]}>
                    No matching currencies found.
                  </Text>
                </View>
              }
              renderItem={({ item }) => {
                const info = getCurrencyInfo(item);
                const isFav = favorites.includes(item);
                const converted = convertCurrency(baseAmount || '0', baseCurrency, item, rates);
                const unit = getCrossRate(baseCurrency, item, rates);

                return (
                  <Pressable
                    onPress={() => handleConvertCurrency(item)}
                    style={({ pressed }) => [
                      styles.rateCard,
                      {
                        backgroundColor: pressed ? palette.surfaceAlt : palette.surface,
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
                        onPress={(e) => {
                          e.stopPropagation();
                          toggleFavorite(item);
                        }}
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
                  </Pressable>
                );
              }}
            />
          </>
        )}
      </View>

      <CurrencyPickerModal
        visible={pickerFor !== null}
        selectedCode={pickerFor === 'target' ? cheatTarget : baseCurrency}
        title={
          pickerFor === 'target' ? 'Select Target Currency' : 'Select Base Currency'
        }
        onSelect={(code) => {
          if (pickerFor === 'target') {
            setCheatTarget(code);
          } else {
            setBaseCurrency(code);
          }
        }}
        onClose={() => setPickerFor(null)}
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
    marginBottom: 10,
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
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  filterPill: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
  },
  filterText: {
    fontSize: 12,
    fontWeight: '700',
  },
  controlsCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 10,
    gap: 8,
    marginBottom: 10,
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
  pillInner: {
    flexDirection: 'row',
    alignItems: 'center',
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
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 36,
    gap: 8,
  },
  emptyText: {
    fontSize: 13,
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
  cheatContent: {
    paddingBottom: 24,
  },
  cheatLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  cheatPairRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  swapMiniBtn: {
    width: 38,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cheatTable: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  cheatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  cheatLeft: {
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  cheatRight: {
    fontSize: 14,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
});
