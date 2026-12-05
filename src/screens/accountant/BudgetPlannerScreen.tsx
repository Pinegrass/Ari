import {assertReportCurrency,assertMoneyValues,type ReportMoneyMetadata} from '../../utils/reportMoney';
import {decimalSeparator} from '../../utils/moneyUnits';
import {getCurrentMonth} from '../../utils/dateHelpers';
import {useLanguage as useCopyLanguage} from '../../i18n/LanguageContext';
import React, { useState, useCallback, useRef } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, Modal, TextInput,
  RefreshControl, KeyboardAvoidingView, Platform, StyleSheet, Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ScreenShell from '../../components/ScreenShell';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import Icon, { CATEGORY_ICONS } from '../../components/ui/Icon';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import ErrorBanner from '../../components/ui/ErrorBanner';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import CategoryPicker from '../../components/CategoryPicker';
import DeleteConfirmSheet from '../../components/DeleteConfirmSheet';
import AnimatedEntry from '../../components/ui/AnimatedEntry';
import { color, font } from '../../theme/tokens';
import { usePrivacy } from '../../context/PrivacyContext';
import { useHaptics } from '../../hooks/useHaptics';
import { useLocale } from '../../hooks/useLocale';
import { parseAmountInput } from '../../utils/locale';
import { useData } from '../../context/DataContext';
import * as budgetApi from '../../api/budgets';
import { effectiveProgress, hasRollover } from '../../utils/budgetRollover';
import type { Budget, OverallBudget } from '../../types';

export default function BudgetPlannerScreen() {
 const {phrase:localizeCopy}=useCopyLanguage();
  const navigation = useNavigation();
  const haptics = useHaptics();
  const insets = useSafeAreaInsets();
  const { saveBudget, deleteBudget, saveOverallBudget } = useData();
  const { locale } = useLocale();
  const { formatAmount } = usePrivacy();

  const request=useRef(0);
  const [month, setMonth] = useState(getCurrentMonth(locale.timezone));
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [overallBudget, setOverallBudget] = useState<OverallBudget | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Add/Edit modal
  const [showModal, setShowModal] = useState(false);
  const [editBudget, setEditBudget] = useState<Budget | null>(null);
  const [category, setCategory] = useState('food');
  const [limit, setLimit] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Overall monthly budget modal
  const [showOverallModal, setShowOverallModal] = useState(false);
  const [overallLimit, setOverallLimit] = useState('');
  const [savingOverall, setSavingOverall] = useState(false);
  const [overallError, setOverallError] = useState('');

  // Delete
  const [deleteTarget, setDeleteTarget] = useState<Budget | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchBudgets = useCallback(async () => {
    const id=++request.current;
    setLoadError(false);
    try {
      const [data, overall] = await Promise.all([
        budgetApi.getBudgets(month),
        budgetApi.getOverallBudget(month),
      ]);
      if(id!==request.current)return;
      data.forEach(row=>{assertReportCurrency(row as Budget & ReportMoneyMetadata,locale.currency);assertMoneyValues([row.limit,row.spent,row.remaining,...(row.available!==undefined?[row.available]:[])],locale.currency);});
      assertReportCurrency(overall as OverallBudget & ReportMoneyMetadata,locale.currency);
      assertMoneyValues([overall.spent,...(overall.limit!==null?[overall.limit]:[])],locale.currency);
      setBudgets(data);
      setOverallBudget(overall);
    } catch {
      if(id===request.current){setBudgets([]);setOverallBudget(null);setLoadError(true);}
    } finally {
      if(id===request.current)setLoading(false);
    }
  }, [month,locale.currency]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void fetchBudgets();
      return()=>{request.current++;};
    }, [fetchBudgets])
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchBudgets();
    setRefreshing(false);
  };

  // Month navigation
  const changeMonth = (direction: -1 | 1) => {
    haptics.light();
    const [y, m] = month.split('-').map(Number);
    let newM = m + direction;
    let newY = y;
    if (newM < 1) { newM = 12; newY--; }
    if (newM > 12) { newM = 1; newY++; }
    setMonth(`${newY}-${String(newM).padStart(2, '0')}`);
  };

  const monthLabel = formatMonthLabel(month, locale.localeTag);
  const isCurrentMonth = month === getCurrentMonth(locale.timezone);

  // Summary — progress is measured against the rollover-adjusted available
  // amounts (available = limit + carry from last month).
  const totalBudget = budgets.reduce((s, b) => s + b.limit, 0);
  const totalSpent = budgets.reduce((s, b) => s + b.spent, 0);
  const totalAvailable = budgets.reduce((s, b) => s + (b.available ?? b.limit), 0);
  const totalRemaining = totalAvailable - totalSpent;
  const overBudgetCount = budgets.filter(
    b => effectiveProgress(b.spent, b.available ?? b.limit).isOver
  ).length;
  const overallPct = totalAvailable > 0 ? Math.round((totalSpent / totalAvailable) * 100) : 0;
  const overallSet = overallBudget?.limit != null && overallBudget.limit > 0;
  const overallProgress = overallSet
    ? effectiveProgress(overallBudget!.spent, overallBudget!.limit!)
    : null;

  const openOverallEdit = () => {
    setOverallLimit(overallBudget?.limit != null ? String(overallBudget.limit).replace('.',decimalSeparator(locale.localeTag)) : '');
    setOverallError('');
    setShowOverallModal(true);
  };

  const handleSaveOverall = async () => {
    setOverallError('');
    const amount = parseAmountInput(overallLimit, locale);
    if (amount === null) {
      setOverallError('Enter a valid overall budget amount');
      return;
    }
    setSavingOverall(true);
    try {
      const saved = await saveOverallBudget({ month, limit: amount });
      assertReportCurrency(saved as OverallBudget & ReportMoneyMetadata,locale.currency);
      assertMoneyValues([saved.spent,...(saved.limit!==null?[saved.limit]:[])],locale.currency);
      setOverallBudget(saved);
      haptics.medium();
      setShowOverallModal(false);
    } catch {
      setOverallError('Failed to save overall budget');
    } finally {
      setSavingOverall(false);
    }
  };

  const handleClearOverall = async () => {
    setOverallError('');
    setSavingOverall(true);
    try {
      const cleared = await saveOverallBudget({ month, limit: null });
      assertReportCurrency(cleared as OverallBudget & ReportMoneyMetadata,locale.currency);
      assertMoneyValues([cleared.spent,...(cleared.limit!==null?[cleared.limit]:[])],locale.currency);
      setOverallBudget(cleared);
      haptics.medium();
      setShowOverallModal(false);
    } catch {
      setOverallError('Failed to clear overall budget');
    } finally {
      setSavingOverall(false);
    }
  };

  // Add/Edit handlers
  const openAdd = () => {
    setEditBudget(null);
    setCategory('food');
    setLimit('');
    setFormError('');
    setShowModal(true);
  };

  const openEdit = (budget: Budget) => {
    setEditBudget(budget);
    setCategory(budget.category);
    setLimit(String(budget.limit).replace('.',decimalSeparator(locale.localeTag)));
    setFormError('');
    setShowModal(true);
  };

  const handleSave = async () => {
    setFormError('');
    const lmt = parseAmountInput(limit, locale);
    if (lmt === null) {
      setFormError('Enter a valid budget amount');
      return;
    }
    setSaving(true);
    try {
      await saveBudget({ category, limit: lmt, month });
      haptics.medium();
      setShowModal(false);
      await fetchBudgets();
    } catch {
      setFormError('Failed to save budget');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteBudget(deleteTarget.id);
      setBudgets(prev => prev.filter(b => b.id !== deleteTarget.id));
      haptics.success();
    } catch {
      haptics.error();
      Alert.alert(localizeCopy("Error"), localizeCopy("Could not delete budget. Try again."));
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  return (
    <ScreenShell edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={localizeCopy("Go back")} onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Icon name="arrow-left" size={22} color={color.ink} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>{localizeCopy("Budget Planner")}</Text>
          <Text style={styles.headerSub}>{localizeCopy("Monthly targets & tracking")}</Text>
        </View>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={localizeCopy("Create Budget")} onPress={openAdd} style={styles.addBtnHeader}>
          <Icon name="plus" size={18} color={color.cream} />
        </TouchableOpacity>
      </View>

      {/* Month Navigator */}
      <View style={styles.monthNav}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={localizeCopy("Previous month")} onPress={() => changeMonth(-1)} style={styles.monthArrow}>
          <Icon name="chevron-left" size={22} color={color.ink} />
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={localizeCopy("Current month")} onPress={() => setMonth(getCurrentMonth(locale.timezone))} activeOpacity={0.7}>
          <Text style={styles.monthLabel}>{monthLabel}</Text>
          {!isCurrentMonth && <Text style={styles.monthHint}>{localizeCopy("Tap to go to current")}</Text>}
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={localizeCopy("Next month")} onPress={() => changeMonth(1)} style={styles.monthArrow}>
          <Icon name="chevron-right" size={22} color={color.ink} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh}
            tintColor={color.forest} colors={[color.forest]} />
        }
      >
        {loading ? <LoadingSpinner /> : loadError ? (
          <EmptyState emoji="📡" title={localizeCopy("Could not load budgets.")} actionLabel={localizeCopy("Retry")} onAction={() => { setLoading(true); void fetchBudgets(); }} />
        ) : (
          <>
            {/* Overall monthly limit — intentionally lives in this navigable
                planner instead of the retired, unreachable BudgetScreen. */}
            {overallSet && overallProgress ? (
              <TouchableOpacity
                style={styles.overallBudgetCard}
                onPress={openOverallEdit}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel={localizeCopy("Edit overall monthly budget")}
              >
                <View style={styles.overallBudgetHeader}>
                  <View>
                    <Text style={styles.overallBudgetTitle}>{localizeCopy("Overall monthly budget")}</Text>
                    <Text style={styles.overallBudgetMeta}>
                      {formatAmount(overallBudget!.spent)} {localizeCopy("of")}{formatAmount(overallBudget!.limit!)}
                    </Text>
                  </View>
                  <Icon name="edit" size={16} color={color.inkSoft} />
                </View>
                <View style={styles.overallBarBg}>
                  <View style={[
                    styles.overallBarFill,
                    { width: `${Math.min(overallProgress.percentage, 100)}%` },
                    overallProgress.isOver && { backgroundColor: color.clay },
                  ]} />
                </View>
                <Text style={[
                  styles.overallBudgetRemaining,
                  overallProgress.isOver && { color: color.clay },
                ]}>
                  {overallProgress.isOver
                    ? localizeCopy("{amount} over").replace("{amount}", formatAmount(Math.abs(overallProgress.remaining)))
                    : localizeCopy("{amount} left").replace("{amount}", formatAmount(overallProgress.remaining))}
                </Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.overallBudgetSetCard}
                onPress={openOverallEdit}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel={localizeCopy("Set an overall monthly budget")}
              >
                <Icon name="target" size={18} color={color.forest} />
                <Text style={styles.overallBudgetSetText}>{localizeCopy("Set an overall monthly budget")}</Text>
                <Icon name="chevron-right" size={16} color={color.inkFaint} />
              </TouchableOpacity>
            )}

            {/* Summary Card */}
            {budgets.length > 0 && (
              <AnimatedEntry delay={0}>
                <View style={styles.summaryCard}>
                  <View style={styles.summaryRow}>
                    <View style={styles.summaryItem}>
                      <Text style={styles.summaryLabel}>{localizeCopy("Budgeted")}</Text>
                      <Text style={styles.summaryValue}>{formatAmount(totalAvailable)}</Text>
                    </View>
                    <View style={styles.summaryDivider} />
                    <View style={styles.summaryItem}>
                      <Text style={styles.summaryLabel}>{localizeCopy("Spent")}</Text>
                      <Text style={[styles.summaryValue, totalSpent > totalAvailable && { color: color.clay }]}>
                        {formatAmount(totalSpent)}
                      </Text>
                    </View>
                    <View style={styles.summaryDivider} />
                    <View style={styles.summaryItem}>
                      <Text style={styles.summaryLabel}>{localizeCopy("Remaining")}</Text>
                      <Text style={[styles.summaryValue, { color: totalRemaining >= 0 ? color.forest : color.clay }]}>
                        {formatAmount(Math.abs(totalRemaining))}
                      </Text>
                    </View>
                  </View>

                  {totalAvailable !== totalBudget && (
                    <Text style={styles.carriedHint}>
                      {localizeCopy("Includes")}{formatAmount(Math.abs(totalAvailable - totalBudget))}{' '}
                      {localizeCopy(totalAvailable > totalBudget ? 'carried from last month' : 'overspend carried from last month')}
                    </Text>
                  )}

                  {/* Overall progress */}
                  <View style={styles.overallBarBg}>
                    <View style={[
                      styles.overallBarFill,
                      { width: `${Math.min(overallPct, 100)}%` },
                      overallPct > 100 && { backgroundColor: color.clay },
                    ]} />
                  </View>

                  {overBudgetCount > 0 && (
                    <View style={styles.overWarning}>
                      <Text style={styles.overWarningText}>
                        {overBudgetCount} {localizeCopy(overBudgetCount === 1 ? 'category' : 'categories')} {localizeCopy("over budget")}</Text>
                    </View>
                  )}
                </View>
              </AnimatedEntry>
            )}

            {/* Budget Cards */}
            {budgets.length === 0 ? (
              <EmptyState
                emoji="🎯"
                title={localizeCopy("No budgets for {month}").replace("{month}", monthLabel)}
                subtitle={localizeCopy("Set spending limits for each category to stay on track")}
                actionLabel={localizeCopy("Create Budget")}
                onAction={openAdd}
              />
            ) : (
              budgets.map((b, i) => (
                <AnimatedEntry key={b.id} delay={80 + i * 50}>
                  <BudgetCard
                    budget={b}
                    onEdit={() => openEdit(b)}
                    onDelete={() => { haptics.warning(); setDeleteTarget(b); }}
                  />
                </AnimatedEntry>
              ))
            )}
          </>
        )}
      </ScrollView>

      {/* Add/Edit Modal */}
      <Modal visible={showModal} transparent animationType="slide" onRequestClose={() => setShowModal(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <TouchableOpacity style={styles.modalOverlay} onPress={() => setShowModal(false)} activeOpacity={1} />
          <View style={[styles.modalSheet, { paddingBottom: Math.max(insets.bottom, 24) + 16 }]}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>{localizeCopy(editBudget ? 'Edit Budget' : 'New Budget')}</Text>
            <ErrorBanner message={localizeCopy(formError)} />

            <Text style={styles.fieldLabel}>{localizeCopy("Category")}</Text>
            <CategoryPicker selected={category} type="expense" onSelect={setCategory} />

            <Text style={[styles.fieldLabel, { marginTop: 20 }]}>{localizeCopy("Monthly Limit")}</Text>
            <View style={styles.amountRow}>
              <Text style={styles.rupee}>{locale.symbol}</Text>
              <TextInput
                style={styles.amountInput}
                accessibilityLabel={localizeCopy("Monthly Limit")}
                  value={limit}
                onChangeText={setLimit}
                placeholder="5000"
                placeholderTextColor={color.inkFaint}
                keyboardType={locale.usesDecimalAmounts ? 'decimal-pad' : 'numeric'}
                selectionColor={color.forest}
                returnKeyType="done"
                onSubmitEditing={handleSave}
              />
            </View>

            <Button onPress={handleSave} loading={saving} fullWidth style={{ marginTop: 24 }}>
              {localizeCopy(editBudget ? 'Update Budget' : 'Set Budget')}
            </Button>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Overall Budget Modal */}
      <Modal visible={showOverallModal} transparent animationType="slide" onRequestClose={() => setShowOverallModal(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <TouchableOpacity style={styles.modalOverlay} onPress={() => setShowOverallModal(false)} activeOpacity={1} />
          <View style={[styles.modalSheet, { paddingBottom: Math.max(insets.bottom, 24) + 16 }]}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>{localizeCopy("Overall Monthly Budget")}</Text>
            <ErrorBanner message={localizeCopy(overallError)} />

            <Text style={styles.fieldLabel}>{localizeCopy("Total spending limit")}</Text>
            <View style={styles.amountRow}>
              <Text style={styles.rupee}>{locale.symbol}</Text>
              <TextInput
                style={styles.amountInput}
                value={overallLimit}
                onChangeText={setOverallLimit}
                placeholder="30000"
                placeholderTextColor={color.inkFaint}
                keyboardType={locale.usesDecimalAmounts ? 'decimal-pad' : 'numeric'}
                selectionColor={color.forest}
                returnKeyType="done"
                onSubmitEditing={handleSaveOverall}
                accessibilityLabel={localizeCopy("Overall monthly budget amount")}
              />
            </View>

            <Button onPress={handleSaveOverall} loading={savingOverall} fullWidth style={{ marginTop: 24 }}>
              {localizeCopy(overallSet ? 'Update Overall Budget' : 'Set Overall Budget')}
            </Button>
            {overallSet && (
              <TouchableOpacity
                onPress={handleClearOverall}
                style={styles.clearOverallBtn}
                disabled={savingOverall}
                accessibilityRole="button"
              >
                <Text style={styles.clearOverallText}>{localizeCopy("Clear overall budget")}</Text>
              </TouchableOpacity>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <DeleteConfirmSheet
        visible={!!deleteTarget}
        title={localizeCopy("Delete Budget?")}
        message={localizeCopy("This will remove the budget limit for this category.")}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />
    </ScreenShell>
  );
}

// ---------------------------------------------------------------------------
// BudgetCard Component
// ---------------------------------------------------------------------------
function BudgetCard({ budget, onEdit, onDelete }: { budget: Budget; onEdit: () => void; onDelete: () => void }) {
 const {phrase:localizeCopy}=useCopyLanguage();
  const { formatAmount } = usePrivacy();
  const catInfo = CATEGORY_ICONS[budget.category] || { icon: 'package' as const, color: color.inkFaint };
  const available = budget.available ?? budget.limit;
  const progress = effectiveProgress(budget.spent, available);
  const isOver = progress.isOver;
  const isWarning = progress.percentage > 80 && progress.percentage <= 100;
  const barColor = isOver ? color.clay : isWarning ? color.gold : color.forest;
  const carried = hasRollover(budget.rollover);

  return (
    <View style={styles.budgetCard}>
      <View style={styles.budgetTopRow}>
        <View style={[styles.catIconWrap, { backgroundColor: `${catInfo.color}20` }]}>
          <Icon name={catInfo.icon} size={20} color={catInfo.color} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.catName}>{budget.category.charAt(0).toUpperCase() + budget.category.slice(1)}</Text>
          <Text style={styles.budgetLimit}>{localizeCopy("Limit:")}{formatAmount(budget.limit)}</Text>
          {carried && (
            <Text style={[styles.carried, { color: budget.rollover > 0 ? color.forest : color.clay }]}>
              {budget.rollover > 0
                ? localizeCopy("{amount} carried").replace("{amount}", `+${formatAmount(budget.rollover)}`)
                : localizeCopy("{amount} over carried").replace("{amount}", `−${formatAmount(Math.abs(budget.rollover))}`)}
            </Text>
          )}
        </View>
        <View style={styles.budgetActions}>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={localizeCopy("Edit Budget")} onPress={onEdit} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Icon name="edit" size={16} color={color.inkFaint} />
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={localizeCopy("Delete budget")} onPress={onDelete} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Icon name="trash" size={16} color={color.inkFaint} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Spending progress (against rollover-adjusted available) */}
      <View style={styles.budgetProgressRow}>
        <Text style={styles.budgetSpent}>{formatAmount(budget.spent)} {localizeCopy("spent")}</Text>
        <Text style={[styles.budgetPct, { color: barColor }]}>{progress.percentage}%</Text>
      </View>

      <View style={styles.progressBg}>
        <View style={[styles.progressFill, { width: `${Math.min(progress.percentage, 100)}%`, backgroundColor: barColor }]} />
      </View>

      <Text style={[styles.budgetRemaining, isOver && { color: color.clay }]}>
        {isOver
          ? localizeCopy("Over by {amount}").replace("{amount}", formatAmount(Math.abs(progress.remaining)))
          : localizeCopy("{amount} remaining").replace("{amount}", formatAmount(progress.remaining))}
      </Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------


function formatMonthLabel(month: string, localeTag: string): string {
  const [year, number] = month.split('-').map(Number);
  return new Date(year, number - 1, 1).toLocaleDateString(localeTag, {month:'short', year:'numeric'});
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------
const styles = StyleSheet.create({
  header: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20,
    paddingVertical: 14, gap: 12, borderBottomWidth: 1,
    borderColor: color.line, backgroundColor: color.card,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontFamily: font.bodyBold, color: color.ink },
  headerSub: { fontSize: 12, color: color.inkSoft, marginTop: 2, fontFamily: font.body },
  addBtnHeader: {
    backgroundColor: color.forest, width: 36, height: 36,
    borderRadius: 18, alignItems: 'center', justifyContent: 'center',
  },

  // Month Nav
  monthNav: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 12,
    backgroundColor: color.card, borderBottomWidth: 1, borderColor: color.line,
  },
  monthArrow: { padding: 8 },
  monthLabel: { fontSize: 17, fontFamily: font.bodyBold, color: color.ink, textAlign: 'center' },
  monthHint: { fontSize: 10, color: color.forest, textAlign: 'center', marginTop: 2, fontFamily: font.body },

  container: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40 },

  // Summary
  summaryCard: {
    backgroundColor: color.card, borderRadius: 16, borderWidth: 1,
    borderColor: color.line, padding: 16, marginBottom: 20,
  },
  overallBudgetCard: {
    backgroundColor: color.card, borderRadius: 16, borderWidth: 1,
    borderColor: color.line, padding: 16, marginBottom: 14,
  },
  overallBudgetHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  overallBudgetTitle: { fontSize: 14, fontFamily: font.bodySemi, color: color.ink },
  overallBudgetMeta: { fontSize: 12, fontFamily: font.body, color: color.inkSoft, marginTop: 4 },
  overallBudgetRemaining: { fontSize: 12, fontFamily: font.body, color: color.inkSoft, marginTop: 8 },
  overallBudgetSetCard: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: color.card, borderRadius: 16, borderWidth: 1,
    borderColor: color.line, padding: 16, marginBottom: 14,
  },
  overallBudgetSetText: { flex: 1, fontSize: 14, fontFamily: font.bodySemi, color: color.ink },
  summaryRow: { flexDirection: 'row', alignItems: 'center' },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryDivider: { width: 1, height: 36, backgroundColor: color.line },
  summaryLabel: { fontSize: 11, color: color.inkSoft, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5, fontFamily: font.body },
  summaryValue: { fontSize: 16, fontFamily: font.bodyBold, color: color.ink },
  overallBarBg: {
    height: 6, backgroundColor: color.cream2, borderRadius: 3, marginTop: 14, overflow: 'hidden',
  },
  overallBarFill: { height: '100%', backgroundColor: color.forest, borderRadius: 3 },
  overWarning: {
    marginTop: 10, backgroundColor: color.clayTint, borderRadius: 8,
    padding: 8, borderWidth: 1, borderColor: color.clay,
  },
  overWarningText: { fontSize: 12, color: color.clay, textAlign: 'center', fontFamily: font.bodySemi },
  carriedHint: {
    fontSize: 11, color: color.inkSoft, textAlign: 'center',
    marginTop: 10, fontFamily: font.body,
  },

  // Budget Card
  budgetCard: {
    backgroundColor: color.card, borderRadius: 16, borderWidth: 1,
    borderColor: color.line, padding: 16, marginBottom: 12,
  },
  budgetTopRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  catIconWrap: {
    width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center',
  },
  catName: { fontSize: 15, fontFamily: font.bodyBold, color: color.ink },
  budgetLimit: { fontSize: 12, color: color.inkSoft, marginTop: 2, fontFamily: font.body },
  carried: { fontSize: 11, marginTop: 2, fontFamily: font.bodySemi },
  budgetActions: { flexDirection: 'row', gap: 14 },
  budgetProgressRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 14,
  },
  budgetSpent: { fontSize: 14, fontFamily: font.bodySemi, color: color.ink },
  budgetPct: { fontSize: 13, fontFamily: font.bodyBold },
  progressBg: {
    height: 8, backgroundColor: color.cream2, borderRadius: 4, marginTop: 8, overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: 4 },
  budgetRemaining: {
    fontSize: 12, color: color.inkSoft, marginTop: 8, fontFamily: font.body,
  },
  clearOverallBtn: { alignItems: 'center', paddingVertical: 14, marginTop: 4 },
  clearOverallText: { color: color.clay, fontFamily: font.bodySemi, fontSize: 13 },

  // Modals
  modalOverlay: { flex: 1, backgroundColor: 'rgba(35,41,31,0.55)' },
  modalSheet: {
    backgroundColor: color.card, borderTopLeftRadius: 24,
    borderTopRightRadius: 24, padding: 24, paddingBottom: 40,
    borderTopWidth: 1, borderColor: color.line,
  },
  modalHandle: {
    width: 40, height: 4, backgroundColor: color.line,
    borderRadius: 2, alignSelf: 'center', marginBottom: 20,
  },
  modalTitle: { fontSize: 20, fontFamily: font.bodyBold, color: color.ink, marginBottom: 20 },
  fieldLabel: { fontSize: 13, color: color.inkSoft, fontFamily: font.bodySemi, marginBottom: 10 },
  amountRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: color.cream2, borderRadius: 12,
    borderWidth: 1, borderColor: color.line, paddingHorizontal: 14,
  },
  rupee: { fontSize: 22, fontFamily: font.bodyBold, color: color.inkFaint },
  amountInput: { flex: 1, fontSize: 24, fontFamily: font.bodyBold, color: color.ink, paddingVertical: 12 },
});
