import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';

import { CurrencyBadge } from '@/components/CurrencyBadge';
import { useCurrencyContext } from '@/hooks/useCurrencyContext';

interface RateAlertModalProps {
  visible: boolean;
  from: string;
  to: string;
  currentRate: number | null;
  existingTarget: number | null;
  onSave: (target: number) => void;
  onRemove: () => void;
  onClose: () => void;
}

export function RateAlertModal({
  visible,
  from,
  to,
  currentRate,
  existingTarget,
  onSave,
  onRemove,
  onClose,
}: RateAlertModalProps) {
  const { palette } = useCurrencyContext();
  const { width } = useWindowDimensions();
  const isWide = width >= 560;

  const [input, setInput] = useState('');

  useEffect(() => {
    if (!visible) return;
    if (existingTarget) {
      setInput(existingTarget.toFixed(4));
    } else if (currentRate) {
      setInput((currentRate * 1.02).toFixed(4));
    } else {
      setInput('');
    }
  }, [visible, existingTarget, currentRate]);

  const parsed = parseFloat(input);
  const canSave = Number.isFinite(parsed) && parsed > 0;
  const reached = Boolean(currentRate && existingTarget && currentRate >= existingTarget);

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
              width: isWide ? Math.min(400, width - 32) : '100%',
              borderRadius: isWide ? 24 : 0,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
            },
          ]}
        >
          <View style={[styles.header, { borderBottomColor: palette.border }]}>
            <View style={styles.titleRow}>
              <Ionicons name="notifications-outline" size={19} color={palette.accent} />
              <Text style={[styles.title, { color: palette.text }]}>
                Target Rate Watch
              </Text>
            </View>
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

          <View style={styles.body}>
            <View style={styles.pairBanner}>
              <CurrencyBadge code={from} size="sm" />
              <Text style={[styles.pairText, { color: palette.text }]}>
                1 {from} → {to}
              </Text>
              <CurrencyBadge code={to} size="sm" />
            </View>

            <Text style={[styles.currentText, { color: palette.textMuted }]}>
              Current rate:{' '}
              <Text style={{ color: palette.text, fontWeight: '700' }}>
                {currentRate ? currentRate.toFixed(4) : '--'} {to}
              </Text>
            </Text>

            {reached && (
              <View
                style={[
                  styles.statusBanner,
                  { backgroundColor: palette.accentSoft, borderColor: palette.accent },
                ]}
              >
                <Ionicons name="checkmark-circle" size={16} color={palette.accent} />
                <Text style={[styles.statusText, { color: palette.accent }]}>
                  Target reached! Rate is at or above {existingTarget?.toFixed(4)} {to}.
                </Text>
              </View>
            )}

            <Text style={[styles.inputLabel, { color: palette.textMuted }]}>
              Highlight when 1 {from} reaches at least:
            </Text>
            <TextInput
              value={input}
              onChangeText={(txt) => setInput(txt.replace(/[^0-9.]/g, ''))}
              keyboardType="decimal-pad"
              placeholder="e.g. 0.9500"
              placeholderTextColor={palette.textMuted}
              style={[
                styles.input,
                {
                  color: palette.text,
                  backgroundColor: palette.surfaceAlt,
                  borderColor: palette.border,
                },
              ]}
            />

            <View style={styles.actions}>
              {existingTarget && (
                <Pressable
                  onPress={() => {
                    onRemove();
                    onClose();
                  }}
                  style={[
                    styles.removeBtn,
                    { backgroundColor: palette.dangerSoft, borderColor: palette.danger },
                  ]}
                >
                  <Text style={[styles.removeText, { color: palette.danger }]}>
                    Remove
                  </Text>
                </Pressable>
              )}

              <Pressable
                disabled={!canSave}
                onPress={() => {
                  if (!canSave) return;
                  onSave(parsed);
                  onClose();
                }}
                style={[
                  styles.saveBtn,
                  {
                    backgroundColor: palette.accent,
                    opacity: canSave ? 1 : 0.45,
                  },
                ]}
              >
                <Text style={styles.saveText}>Save Target</Text>
              </Pressable>
            </View>
          </View>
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
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: 18,
    gap: 12,
  },
  pairBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pairText: {
    fontSize: 15,
    fontWeight: '700',
  },
  currentText: {
    fontSize: 13,
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  input: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 18,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  removeBtn: {
    paddingHorizontal: 16,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeText: {
    fontSize: 14,
    fontWeight: '700',
  },
  saveBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
