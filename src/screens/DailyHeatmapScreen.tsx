import {currencyMinorUnit} from '../utils/globalLocales';
import {todayISO} from '../utils/dateHelpers';
import { cacheScope, isCacheScopeCurrent } from '../lib/offlineCache';
import { useLanguage } from '../i18n/LanguageContext';
import React, { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator,
} from 'react-native';
import ScreenShell from '../components/ScreenShell';
import { useNavigation } from '@react-navigation/native';
import Icon from '../components/ui/Icon';
import { color, font } from '../theme/tokens';
import { usePrivacy } from '../context/PrivacyContext';
import { useLocale } from '../hooks/useLocale';
import { getDailyHeatmap, validateDailyMoney, getStreakDays, type DailyHeatmap } from '../api/analytics';
import { computeStreaks, writeStreakCache, type StreakInfo } from '../lib/streaks';

/**
 * Daily spending heatmap — spec §6 "/api/analytics/daily ... daily spend
 * calendar data for heat map". A 7-column grid, one cell per day of the
 * month; intensity = amount relative to the highest-spend day. Dim cells
 * for zero-spend days, dotted outline for today.
 */

const DOW = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const DOW_HI = ['सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि', 'रवि'];

function offsetMonth(m: string, delta: number): string {
  const [y, mo] = m.split('-').map(Number);
  const d = new Date(y, mo - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function monthLabel(m: string, localeTag: string): string {
  const [y, mo] = m.split('-').map(Number);
  return new Date(y, mo - 1, 1).toLocaleDateString(localeTag, { month: 'long', year: 'numeric' });
}



export default function DailyHeatmapScreen() {
  const navigation = useNavigation();
  const { ownerId, revision } = cacheScope();
  const { formatAmount, isPrivate } = usePrivacy();
  const { language, phrase: localizeCopy } = useLanguage();
  const { locale } = useLocale();
  const todayIso=()=>todayISO(locale.timezone);
  const request=useRef(0);

  const [month, setMonth] = useState(() => todayIso().slice(0, 7));
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<DailyHeatmap | null>(null);
  const [streak, setStreak] = useState<StreakInfo | null>(null);

  const load = useCallback(async (m: string) => {
    const id=++request.current;
    setLoading(true);setData(null);
    try {
      const result = await getDailyHeatmap(m,locale.currency);
      if(id!==request.current)return;
      validateDailyMoney(result,locale.currency);
      if (isCacheScopeCurrent({ ownerId, revision })) setData(result);
    } catch {
      if(id===request.current)setData(null);
    } finally {
      if(id===request.current)setLoading(false);
    }
  }, [ownerId, revision,locale.currency]);

  const cancelLoad=useCallback(()=>{request.current++;},[]);
  useEffect(() => { void load(month);return cancelLoad; }, [month, load,cancelLoad]);

  // Streak history is month-independent — fetch once. Also snapshot it to
  // `ari_streak_cache` so streak state remains available across app sessions.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const history = await getStreakDays();
        const info = computeStreaks(history.days, todayISO(locale.timezone));
        await writeStreakCache(info, { ownerId, revision });
        if (active && isCacheScopeCurrent({ ownerId, revision })) setStreak(info);
      } catch {
        // offline — header just stays hidden
      }
    })();
    return () => {
      active = false;
    };
  }, [ownerId, revision,locale.timezone]);

  const sortedEntries = useMemo(() => {
    if (!data) return [] as [string, number][];
    return Object.entries(data.days).sort(([a], [b]) => a.localeCompare(b));
  }, [data]);

  // Compute leading empty cells so the first day lines up to Monday-start columns.
  const leadingPad = useMemo(() => {
    if (sortedEntries.length === 0) return 0;
    const first = new Date(sortedEntries[0][0] + 'T00:00:00');
    // getDay: 0 Sun, 1 Mon ... shift so Mon=0, Sun=6
    return (first.getDay() + 6) % 7;
  }, [sortedEntries]);

  const heaviest = useMemo(() => {
    if (!data || sortedEntries.length === 0) return null;
    return sortedEntries.reduce((a, b) => (b[1] > a[1] ? b : a));
  }, [data, sortedEntries]);

  return (
    <ScreenShell edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={localizeCopy("Go back")} onPress={() => navigation.goBack()} hitSlop={8}>
          <Icon name="chevron-left" size={22} color={color.ink} />
        </TouchableOpacity>
        <Text style={styles.title}>{localizeCopy("Daily heatmap")}</Text>
        <View style={{ width: 22 }} />
      </View>

      <View style={styles.monthRow}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={localizeCopy("Previous month")} onPress={() => setMonth(offsetMonth(month, -1))} hitSlop={8}>
          <Icon name="chevron-left" size={18} color={color.inkSoft} />
        </TouchableOpacity>
        <Text style={styles.monthLabel}>{monthLabel(month, language === 'hi' ? 'hi-IN' : locale.localeTag)}</Text>
        <TouchableOpacity
          accessibilityRole="button" accessibilityLabel={localizeCopy("Next month")}
          onPress={() => setMonth(offsetMonth(month, 1))}
          hitSlop={8}
          disabled={month >= todayIso().slice(0, 7)}
        >
          <Icon
            name="chevron-right"
            size={18}
            color={month >= todayIso().slice(0, 7) ? color.inkFaint : color.inkSoft}
          />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {streak && (
          <View style={styles.streakCard}>
            <View style={styles.streakRow}>
              <View style={styles.streakCell}>
                <View style={styles.streakValueRow}>
                  <Icon
                    name="zap"
                    size={17}
                    color={streak.current > 0 ? color.clay : color.inkFaint}
                  />
                  <Text style={styles.streakValue}>{streak.current}</Text>
                </View>
                <Text style={styles.summaryLabel}>{localizeCopy("Current streak")}</Text>
              </View>
              <View style={styles.streakCell}>
                <Text style={styles.streakValue}>{streak.longest}</Text>
                <Text style={styles.summaryLabel}>{localizeCopy("Longest streak")}</Text>
              </View>
            </View>
            {!streak.loggedToday && (
              <Text style={styles.streakHint}>
                {localizeCopy("Add an entry when something changed. Skipping today is fine.")}
              </Text>
            )}
          </View>
        )}
        {loading ? (
          <ActivityIndicator color={color.forest} style={{ marginTop: 40 }} />
        ) : data ? (
          <>
            <View style={styles.summary}>
              <View style={styles.summaryCell}>
                <Text style={styles.summaryLabel}>{localizeCopy("Month total")}</Text>
                <Text style={styles.summaryAmount}>{formatAmount(data.total)}</Text>
              </View>
              <View style={styles.summaryCell}>
                <Text style={styles.summaryLabel}>{localizeCopy("Heaviest day")}</Text>
                <Text style={styles.summaryAmount}>
                  {heaviest ? formatAmount(heaviest[1]) : '—'}
                </Text>
                {heaviest && (
                  <Text style={styles.summarySub}>
                    {new Date(heaviest[0] + 'T00:00:00').toLocaleDateString(language === 'hi' ? 'hi-IN' : locale.localeTag, {
                      day: 'numeric', month: 'short',
                    })}
                  </Text>
                )}
              </View>
            </View>

            <View style={styles.dowRow}>
              {(language === 'hi' ? DOW_HI : DOW).map((d, i) => (
                <Text key={`${d}-${i}`} style={styles.dow}>{d}</Text>
              ))}
            </View>

            <View style={styles.grid}>
              {Array.from({ length: leadingPad }).map((_, i) => (
                <View key={`pad-${i}`} style={styles.cell} />
              ))}
              {sortedEntries.map(([date, amount]) => {
                const intensity = data.max > 0 ? amount / data.max : 0;
                const isToday = date === todayIso();
                const day = parseInt(date.slice(-2), 10);
                return (
                  <View
                    key={date}
                    accessible accessibilityLabel={`${date}: ${formatAmount(amount)}`}
                    style={[
                      styles.cell,
                      styles.cellFilled,
                      { backgroundColor: intensityColor(intensity) },
                      isToday && styles.cellToday,
                    ]}
                  >
                    <Text style={[styles.cellDay, intensity > 0.5 && { color: color.cream }]}>
                      {day}
                    </Text>
                    {amount > 0 && (
                      <Text style={[styles.cellAmount, intensity > 0.5 && { color: color.cream }]}>
                        {isPrivate ? formatAmount(amount) : new Intl.NumberFormat(language === 'hi' ? 'hi-IN' : locale.localeTag, {maximumFractionDigits:currencyMinorUnit(locale.currency)}).format(amount)}
                      </Text>
                    )}
                  </View>
                );
              })}
            </View>
          </>
        ) : (
          <View><Text accessibilityRole="alert" style={styles.error}>{localizeCopy("Couldn't load heatmap.")}</Text><TouchableOpacity accessibilityRole="button" onPress={() => void load(month)} style={{ padding: 16 }}><Text>{localizeCopy("Retry")}</Text></TouchableOpacity></View>
        )}
      </ScrollView>
    </ScreenShell>
  );
}

function intensityColor(i: number): string {
  // Green ramp matching forest brand — light bg for zero days, forest at peak.
  if (i === 0) return color.cream2;
  if (i < 0.2) return 'rgba(44,78,49,0.2)';
  if (i < 0.5) return 'rgba(44,78,49,0.4)';
  if (i < 0.8) return 'rgba(44,78,49,0.65)';
  return color.forest;
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 14,
    borderBottomWidth: 1, borderColor: color.line,
  },
  title: { fontSize: 17, fontFamily: font.displayBold, color: color.ink },
  monthRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 14, gap: 24,
  },
  monthLabel: { fontSize: 15, fontFamily: font.bodySemi, color: color.ink },
  scroll: { paddingHorizontal: 20, paddingBottom: 40 },
  summary: {
    flexDirection: 'row', gap: 12, marginBottom: 20,
  },
  streakCard: {
    padding: 14, borderRadius: 12, marginBottom: 20,
    backgroundColor: color.card, borderWidth: 1, borderColor: color.line,
  },
  streakRow: { flexDirection: 'row', gap: 12 },
  streakCell: { flex: 1 },
  streakValueRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  streakValue: { fontSize: 22, fontFamily: font.displayBold, color: color.ink },
  streakHint: { fontSize: 12, color: color.clay, marginTop: 10 },
  summaryCell: {
    flex: 1, padding: 14, borderRadius: 12,
    backgroundColor: color.card, borderWidth: 1, borderColor: color.line,
  },
  summaryLabel: { fontSize: 11, color: color.inkSoft, marginBottom: 4 },
  summaryAmount: { fontSize: 18, fontFamily: font.displayBold, color: color.ink },
  summarySub: { fontSize: 11, color: color.inkSoft, marginTop: 2 },
  dowRow: { flexDirection: 'row', marginBottom: 6 },
  dow: {
    flex: 1, textAlign: 'center', fontSize: 11, color: color.inkFaint,
    fontFamily: font.bodySemi,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: {
    width: '14.28%',
    aspectRatio: 1,
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellFilled: {
    borderRadius: 8,
    margin: 2,
    width: '12.5%',
  },
  cellToday: { borderWidth: 2, borderColor: color.gold },
  cellDay: { fontSize: 10, fontFamily: font.bodySemi, color: color.ink },
  cellAmount: { fontSize: 9, color: color.inkSoft, marginTop: 2 },
  error: { textAlign: 'center', marginTop: 40, color: color.inkFaint },
});
