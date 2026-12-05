import {getCurrencyMetadata} from '../../utils/globalLocales';
import {toMinorUnits,decimalSeparator} from '../../utils/moneyUnits';
import {todayISO} from '../../utils/dateHelpers';
import {useLanguage as useCopyLanguage} from '../../i18n/LanguageContext';
import React, { useState, useCallback, useRef } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, Modal, TextInput,
  RefreshControl, KeyboardAvoidingView, Platform, Alert, StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ScreenShell from '../../components/ScreenShell';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import Icon from '../../components/ui/Icon';
import type { IconName } from '../../components/ui/Icon';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import ErrorBanner from '../../components/ui/ErrorBanner';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import DeleteConfirmSheet from '../../components/DeleteConfirmSheet';
import AnimatedEntry from '../../components/ui/AnimatedEntry';
import { color, font } from '../../theme/tokens';
import { usePrivacy } from '../../context/PrivacyContext';
import { useHaptics } from '../../hooks/useHaptics';
import { useLocale } from '../../hooks/useLocale';
import { parseAmountInput } from '../../utils/locale';
import * as goalsApi from '../../api/savingsGoals';
import type { SavingsGoal } from '../../types';
import { requestAccountId, requestSessionRevision } from '../../lib/requestSession';

const GOAL_ICONS: { icon: IconName; label: string; color: string }[] = [
  { icon: 'home-cat', label: 'Home', color: '#4ECDC4' },
  { icon: 'truck', label: 'Car', color: '#FFD93D' },
  { icon: 'briefcase', label: 'Business', color: '#FF6B35' },
  { icon: 'book-open', label: 'Education', color: '#7C5CBF' },
  { icon: 'heart', label: 'Wedding', color: '#FF4757' },
  { icon: 'shield', label: 'Emergency', color: '#00C896' },
  { icon: 'gift', label: 'Vacation', color: '#45B7D1' },
  { icon: 'star', label: 'Other', color: '#FFD93D' },
];

export default function SavingsGoalsScreen() {
 const {phrase:localizeCopy}=useCopyLanguage();
  const navigation = useNavigation();
  const haptics = useHaptics();
  const insets = useSafeAreaInsets();
  const { formatAmount } = usePrivacy();
  const { locale } = useLocale();

  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // Add/Edit modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [editGoal, setEditGoal] = useState<SavingsGoal | null>(null);
  const [goalName, setGoalName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [selectedIcon, setSelectedIcon] = useState(0);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Contribute modal
  const [contributeGoal, setContributeGoal] = useState<SavingsGoal | null>(null);
  const [contributeAmount, setContributeAmount] = useState('');
  const [contributing, setContributing] = useState(false);
  const contributionInFlight = useRef(false);

  // Delete
  const [deleteTarget, setDeleteTarget] = useState<SavingsGoal | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchGoals = useCallback(async () => {
    setError('');
    try {
      const data = await goalsApi.getSavingsGoals();
      setGoals(data);
    } catch {
      setError('Failed to load goals');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchGoals();
    }, [fetchGoals])
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchGoals();
    setRefreshing(false);
  };

  // Summary
  const activeGoals = goals.filter(g => !g.isCompleted);
  const completedGoals = goals.filter(g => g.isCompleted);
  const confirmedGoals = goals.filter(g => g.currency === locale.currency);
  const totalSaved = confirmedGoals.reduce((s, g) => s + g.currentAmount, 0);
  const totalTarget = confirmedGoals.reduce((s, g) => s + g.targetAmount, 0);
  const overallPct = totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0;

  // --- Add/Edit ---
  const openAdd = () => {
    setEditGoal(null);
    setGoalName('');
    setTargetAmount('');
    setTargetDate('');
    setSelectedIcon(0);
    setFormError('');
    setShowAddModal(true);
  };

  const openEdit = (goal: SavingsGoal) => {
    if(goal.currency!==locale.currency){Alert.alert(localizeCopy('Different currency'),localizeCopy('Confirm goal currency'));return;}
    setEditGoal(goal);
    setGoalName(goal.name);
    setTargetAmount(String(goal.targetAmount).replace('.',decimalSeparator(locale.localeTag)));
    setTargetDate(goal.targetDate || '');
    const idx = GOAL_ICONS.findIndex(i => i.icon === goal.icon);
    setSelectedIcon(idx >= 0 ? idx : 7);
    setFormError('');
    setShowAddModal(true);
  };

  const handleSaveGoal = async () => {
    setFormError('');
    if (!goalName.trim()) { setFormError('Give your goal a name'); return; }
    const amt = parseAmountInput(targetAmount, locale);
    if (amt === null) { setFormError('Enter a valid target amount'); return; }

    // Validate date format if provided
    if (targetDate && !/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) {
      setFormError('Date must be YYYY-MM-DD format'); return;
    }

    setSaving(true);
    try {
      const payload = {
        name: goalName.trim(),
        targetAmount: amt,
        targetDate: targetDate || undefined,
        icon: GOAL_ICONS[selectedIcon].icon,
        color: GOAL_ICONS[selectedIcon].color,
      };

      if (editGoal) {
        const updated = await goalsApi.updateSavingsGoal(editGoal.id, payload);
        setGoals(prev => prev.map(g => g.id === updated.id ? updated : g));
      } else {
        const created = await goalsApi.createSavingsGoal(payload);
        setGoals(prev => [created, ...prev]);
      }
      haptics.success();
      setShowAddModal(false);
    } catch {
      setFormError('Failed to save goal');
    } finally {
      setSaving(false);
    }
  };

  // --- Contribute ---
  const openContribute = (goal: SavingsGoal) => {
    const account = requestAccountId();
    const revision = requestSessionRevision();
    if (goal.currency && goal.currency !== locale.currency) {
      Alert.alert(localizeCopy('Different currency'), localizeCopy('This goal uses a different currency. Its amounts will not be converted.'));
      return;
    }
    if (!goal.currency) {
      Alert.alert(localizeCopy('Confirm goal currency'),
        localizeCopy("Confirm that this goal's existing amounts are in {currency}. Cancel if you are unsure.").replace('{currency}', locale.currency), [
          { text: localizeCopy('Cancel'), style: 'cancel' },
          { text: localizeCopy('Confirm'), onPress: () => {
            if (requestAccountId() !== account || requestSessionRevision() !== revision) return;
            void goalsApi.confirmGoalCurrency(goal.id, locale.currency).then(confirmed => {
              if (requestAccountId() !== account || requestSessionRevision() !== revision) return;
              setGoals(prev => prev.map(g => g.id === confirmed.id ? confirmed : g));
              setContributeGoal(confirmed); setContributeAmount('');
            }).catch(() => Alert.alert(localizeCopy('Error'), localizeCopy('Could not confirm this goal currency.')));
          } },
        ]);
      return;
    }
    setContributeGoal(goal); setContributeAmount(''); haptics.light();
  };

  const submitContribution = async (id: string, amount: number, retry?: goalsApi.PendingGoalContribution): Promise<void> => {
    if (contributionInFlight.current) return;
    contributionInFlight.current = true;
    const account = requestAccountId();
    const revision = requestSessionRevision();
    setContributing(true);
    try {
      if (retry) await goalsApi.contributeToGoal(id, amount, retry);
      else await goalsApi.contributeToGoal(id, amount);
      // A replay returns its original receipt. Reload the current balance so
      // a later contribution or deletion is never overwritten by that snapshot.
      setContributeGoal(null);
      haptics.success();
      await fetchGoals(); // A refresh error offers reload, never another contribution.
    } catch (failure) {
      haptics.error();
      if (failure instanceof goalsApi.PendingGoalContributionError) {
        const pending = failure.pending;
        Alert.alert(localizeCopy('Previous contribution'), localizeCopy('Retry the saved contribution before starting another.'), [
          { text: localizeCopy('Cancel'), style: 'cancel' },
          { text: localizeCopy('Retry saved contribution'), onPress: () => {
            if (requestAccountId() === account && requestSessionRevision() === revision) {
              void submitContribution(pending.goalId, pending.amount, pending);
            }
          } },
        ]);
      } else if (requestAccountId() === account && requestSessionRevision() === revision) {
        Alert.alert(localizeCopy('Error'), localizeCopy('Could not add contribution. Try again.'));
      }
    } finally {
      contributionInFlight.current = false;
      if (requestAccountId() === account && requestSessionRevision() === revision) setContributing(false);
    }
  };
  const handleContribute = async () => {
    if (!contributeGoal || contributing) return;
    const amount = parseAmountInput(contributeAmount, locale);
    if (amount !== null) await submitContribution(contributeGoal.id, amount);
  };

  // --- Delete ---
  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await goalsApi.deleteSavingsGoal(deleteTarget.id);
      setGoals(prev => prev.filter(g => g.id !== deleteTarget.id));
      haptics.success();
    } catch {
      haptics.error();
      Alert.alert(localizeCopy('Error'), localizeCopy('Could not delete goal. Try again.'));
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  const quickAmounts = [1000, 2000, 5000, 10000];

  return (
    <ScreenShell edges={['top']}>
      {confirmedGoals.length !== goals.length && !loading ? <Text accessibilityRole="alert" style={{ color: color.inkSoft, paddingHorizontal: 20 }}>
        {localizeCopy('Totals include only goals confirmed in {currency}.').replace('{currency}', locale.currency)}
      </Text> : null}
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={localizeCopy("Go back")} onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Icon name="arrow-left" size={22} color={color.ink} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>{localizeCopy("Savings Goals")}</Text>
          <Text style={styles.headerSub}>{localizeCopy("Track your financial dreams")}</Text>
        </View>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={localizeCopy("Create Goal")} onPress={openAdd} style={styles.addBtnHeader}>
          <Icon name="plus" size={18} color={color.cream} />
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
        {loading ? <LoadingSpinner /> : error ? (
          <View><ErrorBanner message={localizeCopy(error)} /><Button onPress={() => { setLoading(true); void fetchGoals(); }}>{localizeCopy("Retry")}</Button></View>
        ) : (
          <>
            {/* Summary Card */}
            {goals.length > 0 && (
              <AnimatedEntry delay={0}>
                <View style={styles.summaryCard}>
                  <View style={styles.summaryRow}>
                    <View style={styles.summaryItem}>
                      <Text style={styles.summaryLabel}>{localizeCopy("Total Saved")}</Text>
                      <Text style={[styles.summaryValue, { color: color.forest }]}>
                        {formatAmount(totalSaved)}
                      </Text>
                    </View>
                    <View style={styles.summaryDivider} />
                    <View style={styles.summaryItem}>
                      <Text style={styles.summaryLabel}>{localizeCopy("Total Target")}</Text>
                      <Text style={styles.summaryValue}>{formatAmount(totalTarget)}</Text>
                    </View>
                    <View style={styles.summaryDivider} />
                    <View style={styles.summaryItem}>
                      <Text style={styles.summaryLabel}>{localizeCopy("Progress")}</Text>
                      <Text style={[styles.summaryValue, { color: color.gold }]}>{overallPct}%</Text>
                    </View>
                  </View>
                  {/* Overall progress bar */}
                  <View style={styles.overallBarBg}>
                    <View style={[styles.overallBarFill, { width: `${Math.min(overallPct, 100)}%` }]} />
                  </View>
                  {completedGoals.length > 0 && (
                    <Text style={styles.completedCount}>
                      {localizeCopy("{count} goals achieved").replace("{count}", String(completedGoals.length))}</Text>
                  )}
                </View>
              </AnimatedEntry>
            )}

            {/* Active Goals */}
            {activeGoals.length === 0 && completedGoals.length === 0 ? (
              <EmptyState
                emoji="🎯"
                title={localizeCopy("No savings goals yet")}
                subtitle={localizeCopy("Set a goal — dream car, vacation, emergency fund — and watch your savings grow!")}
                actionLabel="Create Your First Goal"
                onAction={openAdd}
              />
            ) : (
              <>
                {activeGoals.map((goal, i) => (
                  <AnimatedEntry key={goal.id} delay={80 + i * 60}>
                    <GoalCard
                      goal={goal}
                      onContribute={() => openContribute(goal)}
                      onEdit={() => openEdit(goal)}
                      onDelete={() => { haptics.warning(); setDeleteTarget(goal); }}
                    />
                  </AnimatedEntry>
                ))}

                {/* Completed Goals */}
                {completedGoals.length > 0 && (
                  <>
                    <Text style={styles.sectionTitle}>{localizeCopy("Achieved Goals")}</Text>
                    {completedGoals.map((goal, i) => (
                      <AnimatedEntry key={goal.id} delay={80 + (activeGoals.length + i) * 60}>
                        <GoalCard
                          goal={goal}
                          onContribute={() => {}}
                          onEdit={() => {}}
                          onDelete={() => { haptics.warning(); setDeleteTarget(goal); }}
                          completed
                        />
                      </AnimatedEntry>
                    ))}
                  </>
                )}
              </>
            )}
          </>
        )}
      </ScrollView>

      {/* Add/Edit Goal Modal */}
      <Modal visible={showAddModal} transparent animationType="slide" onRequestClose={() => setShowAddModal(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={localizeCopy("Close")} style={styles.modalOverlay} onPress={() => setShowAddModal(false)} activeOpacity={1} />
          <View style={[styles.modalSheet, { paddingBottom: Math.max(insets.bottom, 24) }]}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>{localizeCopy(editGoal ? 'Edit Goal' : 'New Savings Goal')}</Text>
            <ScrollView showsVerticalScrollIndicator={false} bounces={false} keyboardShouldPersistTaps="handled">
              <ErrorBanner message={localizeCopy(formError)} />

              <Text style={styles.fieldLabel}>{localizeCopy("Goal Name")}</Text>
              <TextInput
                style={styles.textInput}
                accessibilityLabel={localizeCopy("Goal Name")}
                value={goalName}
                onChangeText={setGoalName}
                placeholder={localizeCopy("e.g., Dream Car, Emergency Fund")}
                placeholderTextColor={color.inkFaint}
                selectionColor={color.forest}
              />

              <Text style={styles.fieldLabel}>{localizeCopy("Target Amount")}</Text>
              <View style={styles.amountRow}>
                <Text style={styles.rupee}>{locale.symbol}</Text>
                <TextInput
                  style={styles.amountInput}
                  accessibilityLabel={localizeCopy("Target Amount")}
                value={targetAmount}
                  onChangeText={setTargetAmount}
                  placeholder="5,00,000"
                  placeholderTextColor={color.inkFaint}
                  keyboardType={locale.usesDecimalAmounts ? 'decimal-pad' : 'numeric'}
                  selectionColor={color.forest}
                />
              </View>

              <Text style={styles.fieldLabel}>{localizeCopy("Target Date (Optional)")}</Text>
              <TextInput
                style={styles.textInput}
                accessibilityLabel={localizeCopy("Target Date (Optional)")}
                value={targetDate}
                onChangeText={setTargetDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={color.inkFaint}
                selectionColor={color.forest}
              />

              <Text style={styles.fieldLabel}>{localizeCopy("Icon")}</Text>
              <View style={styles.iconGrid}>
                {GOAL_ICONS.map((item, i) => (
                  <TouchableOpacity
                    accessibilityRole="radio" accessibilityLabel={localizeCopy(item.label)} accessibilityState={{ selected: selectedIcon === i }}
                    key={item.icon}
                    style={[styles.iconOption, selectedIcon === i && { borderColor: item.color, backgroundColor: `${item.color}20` }]}
                    onPress={() => setSelectedIcon(i)}
                  >
                    <Icon name={item.icon} size={22} color={selectedIcon === i ? item.color : color.inkFaint} />
                    <Text style={[styles.iconLabel, selectedIcon === i && { color: item.color }]}>{localizeCopy(item.label)}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Button onPress={handleSaveGoal} loading={saving} fullWidth style={{ marginTop: 20, marginBottom: 20 }}>
                {localizeCopy(editGoal ? 'Update Goal' : 'Create Goal')}
              </Button>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Contribute Modal */}
      <Modal visible={!!contributeGoal} transparent animationType="slide" onRequestClose={() => setContributeGoal(null)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={localizeCopy("Close")} style={styles.modalOverlay} onPress={() => setContributeGoal(null)} activeOpacity={1} />
          <View style={[styles.modalSheet, { paddingBottom: Math.max(insets.bottom, 24) }]}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>{localizeCopy("Add to goal")}: {contributeGoal?.name}</Text>
            {contributeGoal && (
              <Text style={styles.contributeStatus}>
                {formatAmount(contributeGoal.currentAmount)} {localizeCopy("of")}{formatAmount(contributeGoal.targetAmount)} {localizeCopy("saved")}</Text>
            )}

            <View style={[styles.amountRow, { marginTop: 16 }]}>
              <Text style={styles.rupee}>{locale.symbol}</Text>
              <TextInput
                style={styles.amountInput}
                accessibilityLabel={localizeCopy("Contribution amount")}
                value={contributeAmount}
                onChangeText={setContributeAmount}
                placeholder="1,000"
                placeholderTextColor={color.inkFaint}
                keyboardType={locale.usesDecimalAmounts ? 'decimal-pad' : 'numeric'}
                selectionColor={color.forest}
                autoFocus
              />
            </View>

            {/* Quick amount buttons */}
            <View style={styles.quickAmounts}>
              {quickAmounts.map(amt => (
                <TouchableOpacity
                  key={amt}
                  style={[styles.quickBtn, contributeAmount === String(amt) && styles.quickBtnActive]}
                  onPress={() => setContributeAmount(String(amt))}
                >
                  <Text style={[styles.quickBtnText, contributeAmount === String(amt) && styles.quickBtnTextActive]}>
                    {formatAmount(amt)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Button onPress={handleContribute} loading={contributing} fullWidth style={{ marginTop: 20 }}>
              {localizeCopy("Add Savings")}</Button>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Delete Confirmation */}
      <DeleteConfirmSheet
        visible={!!deleteTarget}
        title={localizeCopy("Delete Goal?")}
        message={localizeCopy("This will permanently remove this goal and its progress.")}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />
    </ScreenShell>
  );
}

// ---------------------------------------------------------------------------
// GoalCard Component
// ---------------------------------------------------------------------------
function GoalCard({
  goal, onContribute, onEdit, onDelete, completed = false,
}: {
  goal: SavingsGoal;
  onContribute: () => void;
  onEdit: () => void;
  onDelete: () => void;
  completed?: boolean;
}) {
 const {phrase:localizeCopy}=useCopyLanguage();
  const {locale}=useLocale();
  const { isPrivate } = usePrivacy();
  const metadata=getCurrencyMetadata(goal.currency);
  const invalid=goal.currency&&(!metadata||[goal.currentAmount,goal.targetAmount,goal.remainingAmount,goal.monthlyRequired].some(value=>toMinorUnits(value,metadata.minorUnit)===null));
  if(invalid)return <View style={styles.goalCard}><Text>{goal.name}</Text><Text accessibilityRole="alert">{localizeCopy('Could not load goals')}</Text></View>;
  const formatAmount = (amount: number) => isPrivate ? '••••'
    : `${metadata?new Intl.NumberFormat(locale.localeTag, {maximumFractionDigits: metadata.minorUnit}).format(amount):String(amount)} ${goal.currency || localizeCopy('Currency unconfirmed')}`;
  const progressColor = completed
    ? color.forest
    : goal.percentage >= 75 ? color.forest
    : goal.percentage >= 40 ? color.gold
    : color.clay;

  const daysLeft = goal.targetDate
    ? Math.max(Math.ceil((Date.parse(goal.targetDate+'T00:00:00Z') - Date.parse(todayISO(locale.timezone)+'T00:00:00Z')) / 86400000), 0)
    : null;

  return (
    <View style={[styles.goalCard, completed && styles.goalCardCompleted]}>
      {/* Top row: icon + name + menu */}
      <View style={styles.goalTopRow}>
        <View style={[styles.goalIconWrap, { backgroundColor: `${goal.color || color.forest}20` }]}>
          <Icon name={(goal.icon as IconName) || 'flag'} size={24} color={goal.color || color.forest} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.goalName}>{goal.name}</Text>
          <View style={styles.goalMetaRow}>
            {daysLeft !== null && !completed && (
              <Text style={styles.goalMeta}>
                {daysLeft > 0 ? localizeCopy('{count} days left').replace('{count}', String(daysLeft)) : localizeCopy('Past due')}
              </Text>
            )}
            {completed && <Text style={[styles.goalMeta, { color: color.forest }]}>{localizeCopy("Achieved!")}</Text>}
          </View>
        </View>
        {!completed && (
          <View style={styles.goalActions}>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={`${localizeCopy("Edit Goal")}: ${goal.name}`} onPress={onEdit} style={styles.goalActionBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Icon name="edit" size={16} color={color.inkFaint} />
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={`${localizeCopy("Delete goal")}: ${goal.name}`} onPress={onDelete} style={styles.goalActionBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Icon name="trash" size={16} color={color.inkFaint} />
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Amount display */}
      <View style={styles.goalAmountRow}>
        <Text style={styles.goalCurrentAmt}>{formatAmount(goal.currentAmount)}</Text>
        <Text style={styles.goalTargetAmt}> / {formatAmount(goal.targetAmount)}</Text>
        <Text style={[styles.goalPct, { color: progressColor }]}>{goal.percentage}%</Text>
      </View>

      {/* Progress bar */}
      <View style={styles.progressBg}>
        <View style={[styles.progressFill, { width: `${Math.min(goal.percentage, 100)}%`, backgroundColor: progressColor }]} />
      </View>

      {/* Bottom row: monthly needed + contribute */}
      {!completed && (
        <View style={styles.goalBottomRow}>
          <View>
            {goal.monthlyRequired > 0 && (
              <Text style={styles.goalMonthly}>
                {formatAmount(goal.monthlyRequired)}{localizeCopy("/mo needed")}</Text>
            )}
            {goal.remainingAmount > 0 && (
              <Text style={styles.goalRemaining}>{formatAmount(goal.remainingAmount)} {localizeCopy("to go")}</Text>
            )}
          </View>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={`${localizeCopy("Add to goal")}: ${goal.name}`} style={styles.contributeBtn} onPress={onContribute} activeOpacity={0.8}>
            <Icon name="plus" size={14} color={color.cream} />
            <Text style={styles.contributeBtnText}>{localizeCopy("Add")}</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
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
  headerTitle: { fontSize: 18, fontFamily: font.bodySemi, color: color.ink },
  headerSub: { fontSize: 12, color: color.inkSoft, fontFamily: font.body, marginTop: 2 },
  addBtnHeader: {
    backgroundColor: color.forest, width: 36, height: 36,
    borderRadius: 18, alignItems: 'center', justifyContent: 'center',
  },
  container: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40 },
  sectionTitle: {
    fontSize: 16, fontFamily: font.bodySemi, color: color.inkSoft,
    marginTop: 24, marginBottom: 12,
  },

  // Summary Card
  summaryCard: {
    backgroundColor: color.card, borderRadius: 16, borderWidth: 1,
    borderColor: color.line, padding: 16, marginBottom: 20,
  },
  summaryRow: { flexDirection: 'row', alignItems: 'center' },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryDivider: { width: 1, height: 36, backgroundColor: color.line },
  summaryLabel: { fontSize: 11, color: color.inkSoft, fontFamily: font.body, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5 },
  summaryValue: { fontSize: 17, fontFamily: font.bodySemi, color: color.ink },
  overallBarBg: {
    height: 6, backgroundColor: color.cream2, borderRadius: 3, marginTop: 14,
    overflow: 'hidden',
  },
  overallBarFill: {
    height: '100%', backgroundColor: color.forest, borderRadius: 3,
  },
  completedCount: {
    fontSize: 12, color: color.forest, fontFamily: font.bodySemi,
    textAlign: 'center', marginTop: 10,
  },

  // Goal Card
  goalCard: {
    backgroundColor: color.card, borderRadius: 16, borderWidth: 1,
    borderColor: color.line, padding: 16, marginBottom: 12,
  },
  goalCardCompleted: { opacity: 0.7, borderColor: color.forest },
  goalTopRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  goalIconWrap: {
    width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
  },
  goalName: { fontSize: 16, fontFamily: font.bodySemi, color: color.ink },
  goalMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
  goalMeta: { fontSize: 12, color: color.inkSoft, fontFamily: font.body },
  goalActions: { flexDirection: 'row', gap: 12 },
  goalActionBtn: { padding: 4 },
  goalAmountRow: {
    flexDirection: 'row', alignItems: 'baseline', marginTop: 14,
  },
  goalCurrentAmt: { fontSize: 20, fontFamily: font.displayBold, color: color.ink },
  goalTargetAmt: { fontSize: 14, color: color.inkSoft, fontFamily: font.body },
  goalPct: { fontSize: 14, fontFamily: font.bodySemi, marginLeft: 'auto' },
  progressBg: {
    height: 8, backgroundColor: color.cream2, borderRadius: 4,
    marginTop: 10, overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: 4 },
  goalBottomRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginTop: 14,
  },
  goalMonthly: { fontSize: 12, color: color.inkSoft, fontFamily: font.body },
  goalRemaining: { fontSize: 11, color: color.inkFaint, fontFamily: font.body, marginTop: 2 },
  contributeBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: color.forest, paddingHorizontal: 14,
    paddingVertical: 8, borderRadius: 20,
  },
  contributeBtnText: { fontSize: 13, fontFamily: font.bodySemi, color: color.cream },

  // Modals
  modalOverlay: { flex: 1, backgroundColor: 'rgba(35,41,31,0.55)' },
  modalSheet: {
    backgroundColor: color.card, borderTopLeftRadius: 24,
    borderTopRightRadius: 24, padding: 24,
    borderTopWidth: 1, borderColor: color.line,
    maxHeight: '90%',
  },
  modalHandle: {
    width: 40, height: 4, backgroundColor: color.line,
    borderRadius: 2, alignSelf: 'center', marginBottom: 20,
  },
  modalTitle: { fontSize: 20, fontFamily: font.bodySemi, color: color.ink, marginBottom: 20 },
  fieldLabel: { fontSize: 13, color: color.inkSoft, fontFamily: font.bodySemi, marginBottom: 8, marginTop: 12 },
  textInput: {
    backgroundColor: color.cream2, borderRadius: 12, borderWidth: 1,
    borderColor: color.line, paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 16, color: color.ink, fontFamily: font.body,
  },
  amountRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: color.cream2, borderRadius: 12,
    borderWidth: 1, borderColor: color.line, paddingHorizontal: 14,
  },
  rupee: { fontSize: 22, fontFamily: font.bodySemi, color: color.inkFaint },
  amountInput: { flex: 1, fontSize: 24, fontFamily: font.displayBold, color: color.ink, paddingVertical: 12 },
  iconGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 10,
  },
  iconOption: {
    alignItems: 'center', gap: 4, paddingVertical: 10, paddingHorizontal: 12,
    borderRadius: 12, borderWidth: 1.5, borderColor: color.line,
    minWidth: 68,
  },
  iconLabel: { fontSize: 10, color: color.inkFaint, fontFamily: font.bodySemi },
  contributeStatus: {
    fontSize: 14, color: color.inkSoft, fontFamily: font.body, marginTop: -8, marginBottom: 4,
  },
  quickAmounts: { flexDirection: 'row', gap: 8, marginTop: 16, flexWrap: 'wrap' },
  quickBtn: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20,
    borderWidth: 1, borderColor: color.line,
  },
  quickBtnActive: { borderColor: color.forest, backgroundColor: color.cream2 },
  quickBtnText: { fontSize: 13, fontFamily: font.bodySemi, color: color.inkSoft },
  quickBtnTextActive: { color: color.forest },
});
