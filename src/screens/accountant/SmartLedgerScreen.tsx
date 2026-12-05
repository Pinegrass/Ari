import {assertMoneyValues} from '../../utils/reportMoney';
import {getCurrentMonth} from '../../utils/dateHelpers';
import {useLanguage as useCopyLanguage} from '../../i18n/LanguageContext';
import React, { useState, useCallback, useMemo, useRef } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  StyleSheet, ActivityIndicator, FlatList, Alert, RefreshControl,
} from 'react-native';
import ScreenShell from '../../components/ScreenShell';
import { useNavigation, useFocusEffect, useRoute, type RouteProp } from '@react-navigation/native';
import type {StackNavigationProp} from '@react-navigation/stack';
import type {MainStackParamList} from '../../navigation/navigationTypes';
import {loadReportTransactions} from '../../utils/reportTransactions';
import Icon, { CATEGORY_ICONS } from '../../components/ui/Icon';
import type { IconName } from '../../components/ui/Icon';
import AnimatedEntry from '../../components/ui/AnimatedEntry';
import EmptyState from '../../components/ui/EmptyState';
import { color, font } from '../../theme/tokens';
import { usePrivacy } from '../../context/PrivacyContext';
import { useHaptics } from '../../hooks/useHaptics';
import { useLocale } from '../../hooks/useLocale';
import { formatCurrencyFull } from '../../utils/locale';
import * as txnApi from '../../api/transactions';
import type { Transaction } from '../../types';

// ── Month helpers ────────────────────────────────────────────────────



function offsetMonth(m: string, delta: number): string {
  const [y, mo] = m.split('-').map(Number);
  const d = new Date(y, mo - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonth(month: string, localeTag: string): string {
  const [year, number] = month.split('-').map(Number);
  return new Date(year, number - 1, 1).toLocaleDateString(localeTag, {month:'long', year:'numeric'});
}

function fmtTxnDate(d: string, localeTag: string): string {
  try {
    const dt = new Date(/^\d{4}-\d{2}-\d{2}$/.test(d)?d+'T12:00:00':d);
    return dt.toLocaleDateString(localeTag, { day: 'numeric', month: 'short' });
  } catch {
    return d;
  }
}

// ── Filter types ─────────────────────────────────────────────────────

type FilterType = 'all' | 'income' | 'expense';
type SortBy = 'date' | 'amount';

export default function SmartLedgerScreen() {
 const {phrase:localizeCopy, language}=useCopyLanguage();
  const { locale } = useLocale();
  const navigation = useNavigation<StackNavigationProp<MainStackParamList>>();
  const route=useRoute<RouteProp<MainStackParamList,'SmartLedger'>>();
  const range=route.params?.start&&route.params?.end?route.params:undefined;
  const request=useRef(0);
  const [loadError,setLoadError]=useState(false);
  const haptics = useHaptics();
  const { formatAmount, isPrivate } = usePrivacy();

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [month, setMonth] = useState(getCurrentMonth(locale.timezone));

  // Filters
  const [typeFilter, setTypeFilter] = useState<FilterType>('all');
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortBy>('date');
  const [showRecurringOnly, setShowRecurringOnly] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  // ── Fetch ──────────────────────────────────────────────────────────

  const fetchTxns = useCallback(async () => {
    const id=++request.current;setLoadError(false);setTransactions([]);
    try {
      const data = range?await loadReportTransactions(range.start,range.end,txnApi.getTransactions):await txnApi.getTransactions(month);
      if(id!==request.current)return;
      assertMoneyValues(data.map(row=>row.amount),locale.currency);
      setTransactions(data);
    } catch {
      if(id===request.current)setLoadError(true);
    } finally {
      if(id===request.current){setLoading(false);setRefreshing(false);}
    }
  }, [month,range,locale.currency]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void fetchTxns();
      return()=>{request.current++;};
    }, [fetchTxns])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchTxns();
  };

  // ── Compute filtered + sorted list ─────────────────────────────────

  const filteredTxns = useMemo(() => {
    let list = [...transactions];

    // Type filter
    if (typeFilter !== 'all') {
      list = list.filter((t) => t.type === typeFilter);
    }

    // Category filter
    if (categoryFilter) {
      list = list.filter((t) => t.category === categoryFilter);
    }

    // Recurring only
    if (showRecurringOnly) {
      list = list.filter((t) => t.isRecurring);
    }

    // Search
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (t) =>
          t.description.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          t.note?.toLowerCase().includes(q) ||
          (t.tags && t.tags.some((tag) => tag.toLowerCase().includes(q)))
      );
    }

    // Sort
    if (sortBy === 'amount') {
      list.sort((a, b) => b.amount - a.amount);
    } else {
      list.sort((a, b) => b.date.localeCompare(a.date));
    }

    return list;
  }, [transactions, typeFilter, categoryFilter, searchQuery, sortBy, showRecurringOnly]);

  // ── Stats ──────────────────────────────────────────────────────────

  const stats = useMemo(() => {
    const income = filteredTxns.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = filteredTxns.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    return { income, expense, net: income - expense, count: filteredTxns.length };
  }, [filteredTxns]);

  // ── Category list for filter ───────────────────────────────────────

  const categories = useMemo(() => {
    const catSet = new Set(transactions.map((t) => t.category));
    return Array.from(catSet).sort();
  }, [transactions]);

  // ── Delete handler ─────────────────────────────────────────────────

  const handleDelete = (txn: Transaction) => {
    haptics.medium();
    Alert.alert(
      localizeCopy('Delete Transaction'),
      `${localizeCopy("Delete this entry?")} ${txn.description} (${formatAmount(txn.amount)})`,
      [
        { text: localizeCopy('Cancel'), style: 'cancel' },
        {
          text: localizeCopy('Delete'),
          style: 'destructive',
          onPress: async () => {
            try {
              await txnApi.deleteTransaction(txn.id);
              setTransactions((prev) => prev.filter((t) => t.id !== txn.id));
              haptics.success();
            } catch {
              Alert.alert(localizeCopy('Error'), localizeCopy('Could not delete transaction.'));
            }
          },
        },
      ]
    );
  };

  // ── Month Navigation ───────────────────────────────────────────────

  const goMonth = (delta: number) => {
    haptics.light();
    setMonth((m) => offsetMonth(m, delta));
  };

  // ── Render ─────────────────────────────────────────────────────────

  return (
    <ScreenShell edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={localizeCopy("Go back")} onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Icon name="arrow-left" size={22} color={color.ink} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>{localizeCopy("Smart Ledger")}</Text>
          <Text style={styles.headerSub}>{localizeCopy("Detailed transaction analysis")}</Text>
        </View>
        <TouchableOpacity
          onPress={() => { haptics.light(); setShowFilters(!showFilters); }}
          accessibilityRole="button" accessibilityLabel={localizeCopy(showFilters ? "Hide filters" : "Show filters")} accessibilityState={{ expanded: showFilters }}
          style={[styles.filterToggle, showFilters && styles.filterToggleActive]}
        >
          <Icon name="search" size={18} color={showFilters ? color.forest : color.inkFaint} />
        </TouchableOpacity>
      </View>

      {/* Month Navigator */}
      {range?<View style={styles.monthNav}><Text style={styles.monthText}>{range.start} – {range.end}</Text><TouchableOpacity accessibilityRole="button" onPress={()=>{navigation.replace('SmartLedger');}}><Text>{localizeCopy('Clear date filter')}</Text></TouchableOpacity></View>:<View style={styles.monthNav}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={localizeCopy("Previous month")} onPress={() => goMonth(-1)} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
          <Icon name="chevron-left" size={22} color={color.ink} />
        </TouchableOpacity>
        <Text style={styles.monthText}>{formatMonth(month, locale.localeTag)}</Text>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={localizeCopy("Next month")} onPress={() => goMonth(1)} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
          <Icon name="chevron-right" size={22} color={color.ink} />
        </TouchableOpacity>
      </View>

      }
      {/* Filters panel */}
      {showFilters && (
        <View style={styles.filterPanel}>
          {/* Search */}
          <View style={styles.searchRow}>
            <Icon name="search" size={16} color={color.inkFaint} />
            <TextInput
              style={styles.searchInput}
              placeholder={localizeCopy("Search by name, category, tags...")}
              placeholderTextColor={color.inkFaint}
              accessibilityLabel={localizeCopy("Search by name, category, tags...")}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="none"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity accessibilityRole="button" accessibilityLabel={localizeCopy("Clear search")} onPress={() => setSearchQuery('')}>
                <Icon name="x" size={16} color={color.inkFaint} />
              </TouchableOpacity>
            )}
          </View>

          {/* Type tabs */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {(['all', 'income', 'expense'] as const).map((f) => (
              <TouchableOpacity
                accessibilityRole="radio" accessibilityState={{ selected: typeFilter === f }}
                key={f}
                style={[styles.chip, typeFilter === f && styles.chipActive]}
                onPress={() => { haptics.light(); setTypeFilter(f); }}
              >
                <Text style={[styles.chipText, typeFilter === f && styles.chipTextActive]}>
                  {f === 'all' ? localizeCopy('All') : f === 'income' ? `↑ ${localizeCopy('Income')}` : `↓ ${localizeCopy('Expense')}`}
                </Text>
              </TouchableOpacity>
            ))}
            <View style={styles.chipDivider} />
            <TouchableOpacity
              accessibilityRole="checkbox" accessibilityState={{ checked: showRecurringOnly }}
              style={[styles.chip, showRecurringOnly && styles.chipActive]}
              onPress={() => { haptics.light(); setShowRecurringOnly(!showRecurringOnly); }}
            >
              <Icon name="refresh-cw" size={12} color={showRecurringOnly ? color.cream : color.inkFaint} />
              <Text style={[styles.chipText, showRecurringOnly && styles.chipTextActive]}>{localizeCopy("Recurring")}</Text>
            </TouchableOpacity>
            {/* Manage recurring templates (pause/edit/stop) */}
            <TouchableOpacity
              style={styles.chip}
              onPress={() => {
                haptics.light();
                (navigation as { navigate: (screen: string) => void }).navigate('RecurringPayments');
              }}
              accessibilityRole="button"
              accessibilityLabel={localizeCopy("Manage recurring payments")}
            >
              <Text style={styles.chipText}>{localizeCopy("Manage →")}</Text>
            </TouchableOpacity>
            <View style={styles.chipDivider} />
            <TouchableOpacity
              accessibilityRole="button" accessibilityLabel={localizeCopy(sortBy === 'amount' ? 'Sort by date' : 'Sort by amount')}
              style={[styles.chip, sortBy === 'amount' && styles.chipActive]}
              onPress={() => { haptics.light(); setSortBy(sortBy === 'date' ? 'amount' : 'date'); }}
            >
              <Text style={[styles.chipText, sortBy === 'amount' && styles.chipTextActive]}>
                {sortBy === 'amount' ? `${locale.symbol} ${localizeCopy('Amount')}` : `📅 ${localizeCopy('Date')}`}
              </Text>
            </TouchableOpacity>
          </ScrollView>

          {/* Category chips */}
          {categories.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              <TouchableOpacity
                style={[styles.chip, !categoryFilter && styles.chipActive]}
                onPress={() => { haptics.light(); setCategoryFilter(null); }}
              >
                <Text style={[styles.chipText, !categoryFilter && styles.chipTextActive]}>{localizeCopy("All Categories")}</Text>
              </TouchableOpacity>
              {categories.map((cat) => {
                const ci = CATEGORY_ICONS[cat];
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.chip, categoryFilter === cat && { backgroundColor: ci?.color || color.forest, borderColor: ci?.color || color.forest }]}
                    onPress={() => { haptics.light(); setCategoryFilter(categoryFilter === cat ? null : cat); }}
                  >
                    <Text style={[styles.chipText, categoryFilter === cat && styles.chipTextActive]}>
                      {cat.charAt(0).toUpperCase() + cat.slice(1)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}
        </View>
      )}

      {/* Stats bar */}
      {!loading&&!loadError&&<View style={styles.statsBar}>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>{stats.count} {localizeCopy("txns")}</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={[styles.statVal, { color: color.forest }]}>↑ {formatAmount(stats.income)}</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={[styles.statVal, { color: color.clay }]}>↓ {formatAmount(stats.expense)}</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={[styles.statVal, { color: isPrivate ? color.ink : stats.net >= 0 ? color.forest : color.clay, fontFamily: font.bodyBold }]}>
            = {isPrivate ? formatAmount(stats.net) : formatCurrencyFull(stats.net, locale)}
          </Text>
        </View>
      </View>}

      {/* Transaction list */}
      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={color.forest} />
        </View>
      ) : loadError ? <View style={{padding:20}}><Text>{localizeCopy('Could not load transactions.')}</Text><TouchableOpacity accessibilityRole="button" onPress={()=>{setLoading(true);void fetchTxns();}} style={{padding:16}}><Text>{localizeCopy('Try again')}</Text></TouchableOpacity></View> : filteredTxns.length === 0 ? (
        <EmptyState
          emoji={searchQuery || categoryFilter || typeFilter !== 'all' ? '🔍' : '📝'}
          title={localizeCopy(searchQuery || categoryFilter || typeFilter !== 'all' ? 'No matches' : 'No transactions')}
          subtitle={localizeCopy(searchQuery || categoryFilter || typeFilter !== 'all' ? 'Try adjusting your filters' : 'Add transactions to see them here')}
        />
      ) : (
        <FlatList
          data={filteredTxns}
          keyExtractor={(t) => t.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={color.forest} />}
          renderItem={({ item: txn, index }) => {
            const ci = CATEGORY_ICONS[txn.category];
            const isIncome = txn.type === 'income';
            return (
              <AnimatedEntry delay={Math.min(index * 30, 300)}>
                <TouchableOpacity
                  style={styles.txnCard}
                  onLongPress={() => handleDelete(txn)}
                  activeOpacity={0.8}
                  delayLongPress={500}
                >
                  {/* Left icon */}
                  <View style={[styles.txnIcon, { backgroundColor: (ci?.color || color.inkFaint) + '20' }]}>
                    <Icon name={(ci?.icon || 'package') as IconName} size={18} color={ci?.color || color.inkFaint} />
                  </View>

                  {/* Middle */}
                  <View style={styles.txnInfo}>
                    <View style={styles.txnTitleRow}>
                      <Text style={styles.txnDesc} numberOfLines={1}>{txn.description}</Text>
                      {txn.isRecurring && (
                        <View style={styles.recurBadge}>
                          <Icon name="refresh-cw" size={10} color={color.gold} />
                        </View>
                      )}
                    </View>
                    <View style={styles.txnMeta}>
                      <Text style={styles.txnCategory}>
                        {txn.category.charAt(0).toUpperCase() + txn.category.slice(1)}
                      </Text>
                      <Text style={styles.txnDot}>·</Text>
                      <Text style={styles.txnDate}>{fmtTxnDate(txn.date, language === 'hi' ? 'hi-IN' : locale.localeTag)}</Text>
                      {txn.incomeSource && (
                        <>
                          <Text style={styles.txnDot}>·</Text>
                          <Text style={styles.txnSource}>{txn.incomeSource}</Text>
                        </>
                      )}
                    </View>
                    {/* Tags */}
                    {txn.tags && txn.tags.length > 0 && (
                      <View style={styles.tagsRow}>
                        {txn.tags.slice(0, 3).map((tag) => (
                          <View key={tag} style={styles.tagPill}>
                            <Text style={styles.tagText}>#{tag}</Text>
                          </View>
                        ))}
                        {txn.tags.length > 3 && (
                          <Text style={styles.tagMore}>+{txn.tags.length - 3}</Text>
                        )}
                      </View>
                    )}
                    {/* Note */}
                    {txn.note ? (
                      <Text style={styles.txnNote} numberOfLines={1}>{txn.note}</Text>
                    ) : null}
                  </View>

                  {/* Right amount */}
                  <Text style={[styles.txnAmount, { color: isIncome ? color.forest : color.clay }]}>
                    {isIncome ? '+' : '-'}{formatAmount(txn.amount)}
                  </Text>
                </TouchableOpacity>
              </AnimatedEntry>
            );
          }}
        />
      )}
    </ScreenShell>
  );
}

// ── Styles ────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  header: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20,
    paddingVertical: 14, gap: 12, borderBottomWidth: 1,
    borderColor: color.line, backgroundColor: color.card,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontFamily: font.bodyBold, color: color.ink },
  headerSub: { fontSize: 12, color: color.inkSoft, marginTop: 2, fontFamily: font.body },
  filterToggle: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: color.cream2, alignItems: 'center', justifyContent: 'center',
  },
  filterToggleActive: { backgroundColor: color.cream2 },

  // Month nav
  monthNav: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 20, paddingVertical: 12, backgroundColor: color.card,
    borderBottomWidth: 1, borderColor: color.line,
  },
  monthText: { fontSize: 16, fontFamily: font.bodyBold, color: color.ink, minWidth: 140, textAlign: 'center' },

  // Filter panel
  filterPanel: {
    backgroundColor: color.card, paddingHorizontal: 16, paddingBottom: 12,
    borderBottomWidth: 1, borderColor: color.line,
  },
  searchRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: color.cream2, borderRadius: 10, paddingHorizontal: 12,
    marginBottom: 10,
  },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 14, color: color.ink, fontFamily: font.body },

  chipRow: { flexDirection: 'row', gap: 8, paddingBottom: 8 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20,
    backgroundColor: color.cream2, borderWidth: 1, borderColor: color.line,
  },
  chipActive: { backgroundColor: color.forest, borderColor: color.forest },
  chipText: { fontSize: 12, fontFamily: font.bodySemi, color: color.inkFaint },
  chipTextActive: { color: color.cream },
  chipDivider: { width: 1, height: 24, backgroundColor: color.line, marginHorizontal: 2 },

  // Stats bar
  statsBar: {
    flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 10,
    backgroundColor: color.card, borderBottomWidth: 1, borderColor: color.line,
  },
  statItem: { flex: 1, alignItems: 'center' },
  statLabel: { fontSize: 12, color: color.inkFaint, fontFamily: font.bodySemi },
  statVal: { fontSize: 12, fontFamily: font.bodyBold },

  // List
  listContent: { padding: 16, paddingBottom: 40 },

  // Transaction card
  txnCard: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 12,
    backgroundColor: color.card, borderRadius: 14,
    borderWidth: 1, borderColor: color.line,
    padding: 14, marginBottom: 8,
  },
  txnIcon: {
    width: 40, height: 40, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center', marginTop: 2,
  },
  txnInfo: { flex: 1 },
  txnTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  txnDesc: { fontSize: 15, fontFamily: font.bodySemi, color: color.ink, flex: 1 },
  recurBadge: {
    width: 20, height: 20, borderRadius: 10,
    backgroundColor: color.gold + '20',
    alignItems: 'center', justifyContent: 'center',
  },
  txnMeta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 },
  txnCategory: { fontSize: 12, color: color.inkSoft, fontFamily: font.body },
  txnDot: { fontSize: 12, color: color.inkFaint },
  txnDate: { fontSize: 12, color: color.inkFaint, fontFamily: font.body },
  txnSource: { fontSize: 12, color: color.gold, fontFamily: font.bodyMed },

  tagsRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  tagPill: {
    backgroundColor: color.cream2, borderRadius: 6,
    paddingHorizontal: 8, paddingVertical: 2,
  },
  tagText: { fontSize: 10, fontFamily: font.bodySemi, color: color.forest },
  tagMore: { fontSize: 10, color: color.inkFaint, marginLeft: 2, fontFamily: font.body },

  txnNote: { fontSize: 12, color: color.inkFaint, marginTop: 4, fontStyle: 'italic', fontFamily: font.body },

  txnAmount: { fontSize: 15, fontFamily: font.displayBold, marginTop: 2 },
});
