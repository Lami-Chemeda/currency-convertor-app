import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import { CurrencyBadge } from '@/components/CurrencyBadge';
import { ConversionRecord, useCurrencyContext } from '@/hooks/useCurrencyContext';

interface HistoryModalProps {
  visible: boolean;
  onSelectEntry: (entry: ConversionRecord) => void;
  onClose: () => void;
}

export function HistoryModal({
  visible,
  onSelectEntry,
  onClose,
}: HistoryModalProps) {
  const { history, clearHistory, palette } = useCurrencyContext();
  const { width, height } = useWindowDimensions();
  const isWide = width >= 560;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.backdrop, { justifyContent: isWide ? 'center' : 'flex-end' }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: palette.surface,
              borderColor: palette.border,
              width: isWide ? Math.min(420, width - 32) : '100%',
              maxHeight: isWide ? Math.min(580, height - 64) : height * 0.78,
              borderRadius: isWide ? 24 : 0,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
            },
          ]}
        >
          <View style={[styles.header, { borderBottomColor: palette.border }]}>
            <View style={styles.titleRow}>
              <Ionicons name="time-outline" size={20} color={palette.accent} />
              <Text style={[styles.title, { color: palette.text }]}>
                Conversion History
              </Text>
            </View>
            <View style={styles.headerActions}>
              {history.length > 0 && (
                <Pressable
                  onPress={clearHistory}
                  style={[
                    styles.clearBtn,
                    { backgroundColor: palette.dangerSoft },
                  ]}
                >
                  <Text style={[styles.clearText, { color: palette.danger }]}>
                    Clear
                  </Text>
                </Pressable>
              )}
              <Pressable
                onPress={onClose}
                style={({ pressed }) => [
                  styles.closeButton,
                  { backgroundColor: palette.surfaceAlt, opacity: pressed ? 0.7 : 1 },
                ]}
              >
                <Ionicons name="close" size={18} color={palette.text} />
              </Pressable>
            </View>
          </View>

          <FlatList
            data={history}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <View style={styles.emptyBox}>
                <Ionicons name="receipt-outline" size={32} color={palette.textMuted} />
                <Text style={[styles.emptyTitle, { color: palette.text }]}>
                  No conversions saved yet
                </Text>
                <Text style={[styles.emptyBody, { color: palette.textMuted }]}>
                  Tap =, Copy, Share, or Swap to save a conversion here.
                </Text>
              </View>
            }
            renderItem={({ item }) => (
              <Pressable
                onPress={() => {
                  onSelectEntry(item);
                  onClose();
                }}
                style={({ pressed }) => [
                  styles.row,
                  {
                    backgroundColor: pressed ? palette.surfaceAlt : 'transparent',
                    borderColor: palette.border,
                  },
                ]}
              >
                <View style={styles.rowLeft}>
                  <CurrencyBadge code={item.from} size="sm" />
                  <Ionicons name="arrow-forward" size={12} color={palette.textMuted} />
                  <CurrencyBadge code={item.to} size="sm" />
                  <View style={styles.textWrap}>
                    <Text style={[styles.mainText, { color: palette.text }]}>
                      {item.amount} {item.from} →{' '}
                      <Text style={{ color: palette.accent }}>
                        {item.result} {item.to}
                      </Text>
                    </Text>
                    <Text style={[styles.subText, { color: palette.textMuted }]}>
                      1 {item.from} = {item.rate.toFixed(4)} {item.to}
                      {item.feePercent > 0 ? ` • ${item.feePercent}% fee` : ''}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.timeText, { color: palette.textMuted }]}>
                  {item.timestamp}
                </Text>
              </Pressable>
            )}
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
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  clearBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  clearText: {
    fontSize: 12,
    fontWeight: '700',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    padding: 14,
    gap: 8,
    paddingBottom: 24,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 38,
    paddingHorizontal: 20,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  emptyBody: {
    fontSize: 12,
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    borderWidth: 1,
    padding: 11,
    gap: 8,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    minWidth: 0,
  },
  textWrap: {
    flex: 1,
    marginLeft: 4,
    minWidth: 0,
  },
  mainText: {
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  subText: {
    fontSize: 11,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  timeText: {
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
});
