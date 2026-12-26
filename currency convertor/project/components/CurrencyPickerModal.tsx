import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';

import { CurrencyBadge } from '@/components/CurrencyBadge';
import { POPULAR_CURRENCIES, getCurrencyInfo } from '@/constants/currencies';
import { useCurrencyContext } from '@/hooks/useCurrencyContext';

interface CurrencyPickerModalProps {
  visible: boolean;
  selectedCode: string;
  title: string;
  onSelect: (code: string) => void;
  onClose: () => void;
}

export function CurrencyPickerModal({
  visible,
  selectedCode,
  title,
  onSelect,
  onClose,
}: CurrencyPickerModalProps) {
  const { currencyCodes, rates, favorites, toggleFavorite, palette } = useCurrencyContext();
  const [query, setQuery] = useState('');
  const { width, height } = useWindowDimensions();
  const isWide = width >= 560;

  const filteredCodes = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    const sorted = [...currencyCodes].sort((a, b) => {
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

    if (!trimmed) return sorted;

    return sorted.filter((code) => {
      const info = getCurrencyInfo(code);
      return (
        info.code.toLowerCase().includes(trimmed) ||
        info.name.toLowerCase().includes(trimmed)
      );
    });
  }, [currencyCodes, favorites, query]);

  const handleSelect = (code: string) => {
    setQuery('');
    onSelect(code);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.backdrop,
          { justifyContent: isWide ? 'center' : 'flex-end' },
        ]}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: palette.surface,
              borderColor: palette.border,
              width: isWide ? Math.min(420, width - 32) : '100%',
              maxHeight: isWide ? Math.min(640, height - 64) : height * 0.85,
              borderRadius: isWide ? 24 : 0,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
            },
          ]}
        >
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: palette.border }]}>
            <Text style={[styles.title, { color: palette.text }]}>{title}</Text>
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [
                styles.closeButton,
                {
                  backgroundColor: palette.surfaceAlt,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
              accessibilityLabel="Close currency picker"
            >
              <Ionicons name="close" size={20} color={palette.text} />
            </Pressable>
          </View>

          {/* Search Bar */}
          <View
            style={[
              styles.searchBox,
              {
                backgroundColor: palette.surfaceAlt,
                borderColor: palette.border,
              },
            ]}
          >
            <Ionicons name="search" size={18} color={palette.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search code or currency (e.g. EUR, Yen)"
              placeholderTextColor={palette.textMuted}
              style={[styles.searchInput, { color: palette.text }]}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {query.length > 0 && (
              <Pressable onPress={() => setQuery('')} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color={palette.textMuted} />
              </Pressable>
            )}
          </View>

          {/* Popular Chips */}
          {query.length === 0 && (
            <View style={styles.popularSection}>
              <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>
                POPULAR
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}
              >
                {POPULAR_CURRENCIES.filter((c) => rates[c]).map((code) => {
                  const active = code === selectedCode;
                  return (
                    <Pressable
                      key={code}
                      onPress={() => handleSelect(code)}
                      style={({ pressed }) => [
                        styles.chip,
                        {
                          backgroundColor: active
                            ? palette.accentSoft
                            : palette.surfaceAlt,
                          borderColor: active ? palette.accent : palette.border,
                          opacity: pressed ? 0.8 : 1,
                        },
                      ]}
                    >
                      <CurrencyBadge code={code} size="sm" />
                      <Text
                        style={[
                          styles.chipCode,
                          { color: active ? palette.accent : palette.text },
                        ]}
                      >
                        {code}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {/* Currency List */}
          <FlatList
            data={filteredCodes}
            keyExtractor={(item) => item}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Ionicons name="search-outline" size={32} color={palette.textMuted} />
                <Text style={[styles.emptyText, { color: palette.textMuted }]}>
                  No currencies match "{query}"
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const info = getCurrencyInfo(item);
              const isSelected = item === selectedCode;
              const isFav = favorites.includes(item);
              return (
                <Pressable
                  onPress={() => handleSelect(item)}
                  style={({ pressed }) => [
                    styles.row,
                    {
                      backgroundColor: isSelected
                        ? palette.accentSoft
                        : pressed
                        ? palette.surfaceAlt
                        : 'transparent',
                      borderColor: isSelected ? palette.accent : 'transparent',
                    },
                  ]}
                >
                  <View style={styles.rowLeft}>
                    <CurrencyBadge code={item} size="md" />
                    <View style={styles.rowTextGroup}>
                      <Text style={[styles.code, { color: palette.text }]}>
                        {info.code}
                      </Text>
                      <Text
                        style={[styles.name, { color: palette.textMuted }]}
                        numberOfLines={1}
                      >
                        {info.name}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.rowRight}>
                    <Text style={[styles.usdRate, { color: palette.textMuted }]}>
                      {rates[item] ? `${rates[item].toFixed(2)} / USD` : ''}
                    </Text>
                    <Pressable
                      onPress={() => toggleFavorite(item)}
                      hitSlop={10}
                      accessibilityLabel={`Toggle favorite for ${item}`}
                    >
                      <Ionicons
                        name={isFav ? 'star' : 'star-outline'}
                        size={18}
                        color={isFav ? '#F59E0B' : palette.textMuted}
                      />
                    </Pressable>
                    {isSelected && (
                      <Ionicons name="checkmark-circle" size={20} color={palette.accent} />
                    )}
                  </View>
                </Pressable>
              );
            }}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.72)',
    alignItems: 'center',
  },
  sheet: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  closeButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 14,
    paddingHorizontal: 12,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 6,
  },
  popularSection: {
    marginTop: 14,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  chipRow: {
    paddingHorizontal: 16,
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 18,
    borderWidth: 1,
    gap: 6,
  },
  chipCode: {
    fontSize: 13,
    fontWeight: '700',
  },
  listContent: {
    padding: 12,
    paddingBottom: 28,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 4,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  rowTextGroup: {
    flex: 1,
  },
  code: {
    fontSize: 15,
    fontWeight: '700',
  },
  name: {
    fontSize: 12,
    marginTop: 1,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  usdRate: {
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 10,
  },
  emptyText: {
    fontSize: 14,
  },
});
