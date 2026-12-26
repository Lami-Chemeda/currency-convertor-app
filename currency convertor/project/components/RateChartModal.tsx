import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import { CurrencyBadge } from '@/components/CurrencyBadge';
import { useCurrencyContext } from '@/hooks/useCurrencyContext';

type RangeKey = '7D' | '30D' | '1Y';

const RANGE_DAYS: Record<RangeKey, number> = {
  '7D': 7,
  '30D': 30,
  '1Y': 365,
};

interface RatePoint {
  date: string;
  rate: number;
}

interface RateChartModalProps {
  visible: boolean;
  from: string;
  to: string;
  onClose: () => void;
}

function formatDateIso(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function RateChartModal({
  visible,
  from,
  to,
  onClose,
}: RateChartModalProps) {
  const { palette } = useCurrencyContext();
  const { width } = useWindowDimensions();
  const isWide = width >= 560;

  const [range, setRange] = useState<RangeKey>('7D');
  const [points, setPoints] = useState<RatePoint[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    if (from === to) {
      setPoints([]);
      setErrorMsg('Select two different currencies to view rate history.');
      return;
    }

    let cancelled = false;
    const loadSeries = async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const end = new Date();
        const start = new Date();
        start.setDate(end.getDate() - RANGE_DAYS[range]);
        const url = `https://api.frankfurter.app/${formatDateIso(start)}..${formatDateIso(
          end
        )}?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;

        const res = await fetch(url);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = await res.json();
        const rawRates = data?.rates ?? {};
        const parsed: RatePoint[] = Object.keys(rawRates)
          .sort()
          .map((date) => ({
            date,
            rate: Number(rawRates[date]?.[to]),
          }))
          .filter((pt) => Number.isFinite(pt.rate));

        if (!cancelled) {
          if (parsed.length === 0) {
            setErrorMsg(`Historical trend is not available for ${from} / ${to}.`);
          }
          setPoints(parsed);
        }
      } catch {
        if (!cancelled) {
          setPoints([]);
          setErrorMsg(
            `Historical chart unavailable for ${from} → ${to} (requires internet & ECB-supported currencies).`
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadSeries();
    return () => {
      cancelled = true;
    };
  }, [visible, from, to, range]);

  const sampledPoints = useMemo(() => {
    if (points.length <= 24) return points;
    const step = Math.ceil(points.length / 24);
    return points.filter((_, idx) => idx % step === 0 || idx === points.length - 1);
  }, [points]);

  const stats = useMemo(() => {
    if (points.length === 0) return null;
    const values = points.map((p) => p.rate);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    const first = values[0];
    const last = values[values.length - 1];
    const pctChange = first > 0 ? ((last - first) / first) * 100 : 0;
    return { min, max, avg, first, last, pctChange };
  }, [points]);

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
              borderRadius: isWide ? 24 : 0,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
            },
          ]}
        >
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: palette.border }]}>
            <View style={styles.pairTitleRow}>
              <CurrencyBadge code={from} size="sm" />
              <Ionicons name="arrow-forward" size={14} color={palette.textMuted} />
              <CurrencyBadge code={to} size="sm" />
              <Text style={[styles.title, { color: palette.text }]}>
                {from} / {to} Trend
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

          {/* Timeframe Selector */}
          <View style={styles.rangeRow}>
            {(['7D', '30D', '1Y'] as RangeKey[]).map((key) => {
              const active = range === key;
              return (
                <Pressable
                  key={key}
                  onPress={() => setRange(key)}
                  style={[
                    styles.rangeBtn,
                    {
                      backgroundColor: active ? palette.accentSoft : palette.surfaceAlt,
                      borderColor: active ? palette.accent : palette.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.rangeText,
                      { color: active ? palette.accent : palette.textMuted },
                    ]}
                  >
                    {key}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Content */}
          <View style={styles.body}>
            {loading ? (
              <View style={styles.centerBox}>
                <ActivityIndicator size="small" color={palette.accent} />
                <Text style={[styles.infoText, { color: palette.textMuted }]}>
                  Loading {range} rate history...
                </Text>
              </View>
            ) : errorMsg ? (
              <View style={styles.centerBox}>
                <Ionicons name="analytics-outline" size={28} color={palette.textMuted} />
                <Text style={[styles.infoText, { color: palette.textMuted }]}>
                  {errorMsg}
                </Text>
              </View>
            ) : stats ? (
              <>
                <View style={styles.summaryRow}>
                  <View>
                    <Text style={[styles.currentLabel, { color: palette.textMuted }]}>
                      Latest ECB rate
                    </Text>
                    <Text style={[styles.currentRate, { color: palette.text }]}>
                      1 {from} = {stats.last.toFixed(4)} {to}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.changeBadge,
                      {
                        backgroundColor:
                          stats.pctChange >= 0 ? palette.accentSoft : palette.dangerSoft,
                      },
                    ]}
                  >
                    <Ionicons
                      name={stats.pctChange >= 0 ? 'trending-up' : 'trending-down'}
                      size={14}
                      color={stats.pctChange >= 0 ? palette.accent : palette.danger}
                    />
                    <Text
                      style={[
                        styles.changeText,
                        {
                          color:
                            stats.pctChange >= 0 ? palette.accent : palette.danger,
                        },
                      ]}
                    >
                      {stats.pctChange >= 0 ? '+' : ''}
                      {stats.pctChange.toFixed(2)}%
                    </Text>
                  </View>
                </View>

                {/* Sparkline Bars */}
                <View
                  style={[
                    styles.chartBox,
                    {
                      backgroundColor: palette.surfaceAlt,
                      borderColor: palette.border,
                    },
                  ]}
                >
                  <View style={styles.barsRow}>
                    {sampledPoints.map((pt, idx) => {
                      const span = stats.max - stats.min;
                      const normalized =
                        span > 0 ? (pt.rate - stats.min) / span : 0.5;
                      const heightPct = 22 + normalized * 78;
                      const isLast = idx === sampledPoints.length - 1;
                      return (
                        <View key={pt.date} style={styles.barSlot}>
                          <View
                            style={[
                              styles.bar,
                              {
                                height: `${heightPct}%`,
                                backgroundColor: isLast
                                  ? palette.accent
                                  : palette.secondary,
                                opacity: isLast ? 1 : 0.72,
                              },
                            ]}
                          />
                        </View>
                      );
                    })}
                  </View>
                  <View style={styles.dateAxis}>
                    <Text style={[styles.dateLabel, { color: palette.textMuted }]}>
                      {points[0]?.date}
                    </Text>
                    <Text style={[styles.dateLabel, { color: palette.textMuted }]}>
                      {points[points.length - 1]?.date}
                    </Text>
                  </View>
                </View>

                {/* High / Low / Average */}
                <View style={styles.statsGrid}>
                  <View
                    style={[
                      styles.statCard,
                      {
                        backgroundColor: palette.surfaceAlt,
                        borderColor: palette.border,
                      },
                    ]}
                  >
                    <Text style={[styles.statLabel, { color: palette.textMuted }]}>
                      LOW
                    </Text>
                    <Text style={[styles.statVal, { color: palette.text }]}>
                      {stats.min.toFixed(4)}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.statCard,
                      {
                        backgroundColor: palette.surfaceAlt,
                        borderColor: palette.border,
                      },
                    ]}
                  >
                    <Text style={[styles.statLabel, { color: palette.textMuted }]}>
                      AVERAGE
                    </Text>
                    <Text style={[styles.statVal, { color: palette.text }]}>
                      {stats.avg.toFixed(4)}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.statCard,
                      {
                        backgroundColor: palette.surfaceAlt,
                        borderColor: palette.border,
                      },
                    ]}
                  >
                    <Text style={[styles.statLabel, { color: palette.textMuted }]}>
                      HIGH
                    </Text>
                    <Text style={[styles.statVal, { color: palette.text }]}>
                      {stats.max.toFixed(4)}
                    </Text>
                  </View>
                </View>
              </>
            ) : null}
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
    paddingBottom: 22,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  pairTitleRow: {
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
  rangeRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  rangeBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
  },
  rangeText: {
    fontSize: 13,
    fontWeight: '700',
  },
  body: {
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  centerBox: {
    height: 190,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 16,
  },
  infoText: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  currentLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  currentRate: {
    fontSize: 16,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  changeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  changeText: {
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  chartBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    marginBottom: 12,
  },
  barsRow: {
    height: 115,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
  },
  barSlot: {
    flex: 1,
    height: '100%',
    justifyContent: 'flex-end',
  },
  bar: {
    width: '100%',
    borderRadius: 4,
    minHeight: 6,
  },
  dateAxis: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  dateLabel: {
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  statCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  statVal: {
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    marginTop: 3,
  },
});
