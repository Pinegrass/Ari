
import { useLanguage } from '../i18n/LanguageContext';
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Switch,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ScreenShell from '../components/ScreenShell';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';

import Icon from '../components/ui/Icon';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import AnimatedEntry from '../components/ui/AnimatedEntry';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import DeleteConfirmSheet from '../components/DeleteConfirmSheet';
import { useHaptics } from '../hooks/useHaptics';
import { useLocale } from '../hooks/useLocale';
import { useAuth } from '../context/AuthContext';
import { isMoneyProfileReady } from '../utils/moneyProfile';
import { getCurrencyMetadata } from '../utils/globalLocales';
import { requestSessionRevision } from '../lib/requestSession';
import { color, font, type as typeScale } from '../theme/tokens';
import { track } from '../lib/analytics';
import {
  getBills,
  saveBill,
  deleteBill,
  ensureNotificationPermission,
  billTimeZone,
  currentBillAccount, verifiedBillCurrency, parseBillAmount, formatBillAmount,
  type Bill,
} from '../lib/bills';
import { nextMonthlyOccurrence, toISODate } from '../lib/billSchedule';
import type { MainStackParamList } from '../navigation/navigationTypes';

// Bill-friendly expense categories (must match backend EXPENSE_CATEGORIES so the
// deep-linked fast-entry prefill validates). emoji is display-only.
const BILL_CATEGORIES: { key: string; emoji: string; label: string }[] = [
  { key: 'housing', emoji: '🏠', label: 'Rent/EMI' },
  { key: 'health', emoji: '💊', label: 'Insurance' },
  { key: 'entertainment', emoji: '📺', label: 'Subscriptions' },
  { key: 'education', emoji: '📚', label: 'Fees' },
  { key: 'transport', emoji: '🚗', label: 'Transport' },
  { key: 'other', emoji: '📦', label: 'Other' },
];
const billMoneyCopy = {
  en:{unverified:'Currency unverified',legacy:'This saved bill’s currency is unverified. Its amount is preserved. Add a new bill to record a new amount with an explicit currency.',invalid:'Check the amount and the decimal places allowed by this currency.'},
  hi:{unverified:'मुद्रा की पुष्टि नहीं हुई',legacy:'इस सेव किए गए बिल की मुद्रा की पुष्टि नहीं हुई है। इसकी रकम सुरक्षित रखी गई है। स्पष्ट मुद्रा में नई रकम दर्ज करने के लिए नया बिल जोड़ें।',invalid:'रकम और इस मुद्रा में दशमलव के बाद के अंकों की जाँच करें।'},
  es:{unverified:'Moneda sin verificar',legacy:'La moneda de este recibo guardado no está verificada. Su importe se conserva. Añade un recibo nuevo para registrar un importe nuevo con una moneda explícita.',invalid:'Comprueba el importe y los decimales permitidos por esta moneda.'},
  fr:{unverified:'Devise non vérifiée',legacy:'La devise de cette facture enregistrée n’est pas vérifiée. Son montant est conservé. Ajoutez une nouvelle facture pour saisir un nouveau montant avec une devise explicite.',invalid:'Vérifiez le montant et les décimales autorisées pour cette devise.'},
  'pt-BR':{unverified:'Moeda não verificada',legacy:'A moeda desta conta salva não foi verificada. O valor foi preservado. Adicione uma nova conta para registrar um novo valor com uma moeda explícita.',invalid:'Verifique o valor e as casas decimais permitidas para esta moeda.'},
  ar:{unverified:'العملة غير مؤكدة',legacy:'عملة هذه الفاتورة المحفوظة غير مؤكدة. تم الاحتفاظ بمبلغها. أضف فاتورة جديدة لتسجيل مبلغ جديد بعملة محددة.',invalid:'تحقق من المبلغ والمنازل العشرية المسموح بها لهذه العملة.'},
};

function genId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Next due date label for a bill (independent of the 7-day window). */
function nextDueLabel(bill: Bill, localeTag: string): string {
  let iso: string;
  if (bill.repeatMonthly) {
    iso = toISODate(nextMonthlyOccurrence(bill.dueDay, new Date(), billTimeZone()));
  } else {
    iso = bill.oneTimeDate ?? '';
  }
  if (!iso) return 'No upcoming date';
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString(localeTag, { day: 'numeric', month: 'short' });
}

export default function BillsScreen() {
 const {phrase:localizeCopy}=useLanguage();
  const { phrase, language } = useLanguage();
  const { locale } = useLocale();
  const { user } = useAuth();
  const moneyCopy = billMoneyCopy[language] ?? billMoneyCopy.en;
  const ownerReady = Boolean(user?.id && isMoneyProfileReady(user) && currentBillAccount() === user.id);
  const navigation = useNavigation<StackNavigationProp<MainStackParamList>>();
  const haptics = useHaptics();
  const insets = useSafeAreaInsets();

  const [bills, setBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal + form state
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Bill | null>(null);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDay, setDueDay] = useState('1');
  const [repeatMonthly, setRepeatMonthly] = useState(true);
  const [category, setCategory] = useState('housing');
  const [saving, setSaving] = useState(false);
  const [formOwner, setFormOwner] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Bill | null>(null);
  const [deleting, setDeleting] = useState(false);
  const visibleBills = bills.filter(bill => ownerReady && bill.ownerId === user?.id);
  const formCurrency = editing ? verifiedBillCurrency(editing) : getCurrencyMetadata(locale.currency)?.code ?? null;
  const unverifiedEdit = Boolean(editing && !formCurrency);
  const parsedAmount = unverifiedEdit ? editing!.amount : parseBillAmount(amount, formCurrency, locale.localeTag);
  const formCurrent = ownerReady && formOwner === user?.id;

  const load = useCallback(async () => {
    const owner = currentBillAccount(), revision = requestSessionRevision();
    const active = () => owner === currentBillAccount() && owner === user?.id && revision === requestSessionRevision();
    try { const rows = await getBills(true); if (active()) setBills(rows); }
    catch { if (active()) Alert.alert(language === 'hi' ? 'बिल लोड नहीं हुए' : 'Could not load bills', language === 'hi' ? 'बिल पढ़े नहीं जा सके। फिर कोशिश करें।' : 'Bills could not be read. Please try again.'); }
    finally { if (active()) setLoading(false); }
  }, [language, user?.id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const openAdd = () => {
    if (!ownerReady || !user?.id) return;
    haptics.light();
    setEditing(null);
    setFormOwner(user.id);
    setName('');
    setAmount('');
    setDueDay('1');
    setRepeatMonthly(true);
    setCategory('housing');
    setShowModal(true);
  };

  const openEdit = (bill: Bill) => {
    if (!ownerReady || !user?.id || bill.ownerId !== user.id) return;
    haptics.light();
    setEditing(bill);
    setFormOwner(user.id);
    setName(bill.name);
    const currency = verifiedBillCurrency(bill);
    setAmount(currency ? new Intl.NumberFormat(locale.localeTag,{useGrouping:false,maximumFractionDigits:getCurrencyMetadata(currency)!.minorUnit}).format(bill.amount) : String(bill.amount));
    setDueDay(String(bill.dueDay));
    setRepeatMonthly(bill.repeatMonthly);
    setCategory(bill.category);
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!formCurrent || saving || !formOwner) return;
    const owner = formOwner, revision = requestSessionRevision();
    const active = () => owner === currentBillAccount() && revision === requestSessionRevision();
    const trimmedName = name.trim();
    const amt = parsedAmount;
    const day = parseInt(dueDay, 10);

    if (!trimmedName) {
      Alert.alert(phrase('Name required'), phrase('Give this bill a name, e.g. "Rent" or "Credit card".'));
      return;
    }
    if (amt === null || !Number.isFinite(amt) || amt <= 0) {
      Alert.alert(phrase('Amount required'), moneyCopy.invalid);
      return;
    }
    if (!Number.isFinite(day) || day < 1 || day > 31) {
      Alert.alert(phrase('Due day'), phrase('Enter a due day between 1 and 31.'));
      return;
    }

    setSaving(true);
    try {
      const granted = await ensureNotificationPermission();
      if (!active()) throw new Error('Bill account changed');
      if (!granted) {
        Alert.alert(
          phrase('Notifications off'),
          phrase('Reminders need notification permission. Enable notifications in Settings to receive bill reminders.')
        );
      }

      const bill: Bill = {
        ...editing,
        id: editing?.id ?? genId(),
        ownerId: owner,
        name: trimmedName,
        amount: amt,
        category,
        dueDay: day,
        repeatMonthly,
        // One-time bills resolve to the next occurrence of the chosen day.
        oneTimeDate: repeatMonthly ? undefined : toISODate(nextMonthlyOccurrence(day, new Date(), billTimeZone())),
        createdAt: editing?.createdAt ?? new Date().toISOString(),
        ...(!editing && formCurrency ? {currency:formCurrency,currencyMinorUnit:getCurrencyMetadata(formCurrency)!.minorUnit,amountUnit:'major' as const} : {}),
      };

      await saveBill(bill);
      if (!active()) return;
      track(editing ? 'bill_updated' : 'bill_created', {
        repeat_monthly: repeatMonthly,
        has_permission: granted,
      });
      haptics.success();
      setShowModal(false);
      await load();
    } catch {
      if (active()) { haptics.error(); Alert.alert(phrase('Could not save'), phrase('Something went wrong saving this bill. Please try again.')); }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!ownerReady || !deleteTarget || deleteTarget.ownerId !== user?.id) return;
    setDeleting(true);
    try {
      await deleteBill(deleteTarget.id);
      track('bill_deleted', {});
      haptics.success();
      setDeleteTarget(null);
      await load();
    } catch {
      Alert.alert(language === 'hi' ? 'बिल हटाया नहीं गया' : 'Could not delete', language === 'hi' ? 'बिल हटाया नहीं जा सका। फिर कोशिश करें।' : 'The bill could not be deleted. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <ScreenShell edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} accessibilityRole="button" accessibilityLabel={phrase("Go back")} hitSlop={8}>
          <Icon name="arrow-left" size={22} color={color.ink} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>{phrase("Bills & reminders")}</Text>
          <Text style={styles.headerSub}>{phrase("Plan for rent, EMI and bills")}</Text>
        </View>
        <TouchableOpacity onPress={openAdd} disabled={!ownerReady} style={styles.addBtnHeader} accessibilityRole="button" accessibilityLabel={phrase("Add bill")}>
          <Icon name="plus" size={18} color={color.cream} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {loading ? (
          <LoadingSpinner />
        ) : visibleBills.length === 0 ? (
          <EmptyState
            emoji="🔔"
            title={phrase("No bills yet")}
            subtitle="Add a bill and Ari will remind you the day before and the day it's due — so nothing slips."
            actionLabel="Add your first bill"
            onAction={openAdd}
          />
        ) : (
          visibleBills.map((bill, i) => (
            <AnimatedEntry key={bill.id} delay={60 + i * 60}>
              <View style={styles.card}>
                <View style={styles.cardIcon}>
                  <Icon name="bell" size={20} color={color.clay} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardName}>{bill.name}</Text>
                  <Text style={styles.cardMeta}>
                    {formatBillAmount(bill, locale.localeTag) ?? `${bill.amount} · ${moneyCopy.unverified}`} · {language === 'hi' ? 'देय' : 'due'} {nextDueLabel(bill, locale.localeTag)}
                    {bill.repeatMonthly ? ' · monthly' : ''}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => openEdit(bill)} style={styles.cardAction} accessibilityLabel={`Edit ${bill.name}`}>
                  <Icon name="edit" size={18} color={color.moss} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    haptics.warning();
                    setDeleteTarget(bill);
                  }}
                  style={styles.cardAction}
                  accessibilityLabel={`${language === 'hi' ? 'हटाएँ' : 'Delete'} ${bill.name}`}
                >
                  <Icon name="trash" size={18} color={color.clay} />
                </TouchableOpacity>
              </View>
            </AnimatedEntry>
          ))
        )}
      </ScrollView>

      {/* Add / edit bottom-sheet */}
      <Modal visible={showModal && formCurrent} transparent animationType="slide" onRequestClose={() => setShowModal(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={() => setShowModal(false)} />
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 24) + 8 }]}>
            <View style={styles.handle} />
            <Text style={styles.sheetTitle}>{editing ? phrase("Edit bill") : phrase("New bill")}</Text>

            <Input label={phrase("Name")} placeholder={phrase("Rent, Credit card, Netflix…")} value={name} onChangeText={setName} />
            <Input
              label={`${phrase('Amount')} (${formCurrency ?? moneyCopy.unverified})`}
              placeholder="0"
              value={amount}
              onChangeText={setAmount}
              editable={!unverifiedEdit && !saving}
              keyboardType={formCurrency && getCurrencyMetadata(formCurrency)?.minorUnit === 0 ? 'number-pad' : 'decimal-pad'}
              error={!unverifiedEdit && amount.length > 0 && parsedAmount === null ? moneyCopy.invalid : undefined}
            />
            {unverifiedEdit && <Text style={{color:color.inkSoft,fontFamily:font.body,marginBottom:16}}>{moneyCopy.legacy}</Text>}
            <Input
              label={phrase("Due day of month (1–31)")}
              placeholder="1"
              value={dueDay}
              onChangeText={(t) => setDueDay(t.replace(/[^0-9]/g, '').slice(0, 2))}
              keyboardType="number-pad"
            />

            <Text style={styles.fieldLabel}>{phrase("Category")}</Text>
            <View style={styles.chips}>
              {BILL_CATEGORIES.map((c) => {
                const active = c.key === category;
                return (
                  <TouchableOpacity
                    key={c.key}
                    onPress={() => {
                      haptics.light();
                      setCategory(c.key);
                    }}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {c.emoji} {phrase(c.label)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.repeatRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.repeatTitle}>{phrase("Repeat monthly")}</Text>
                <Text style={styles.repeatSub}>
                  {repeatMonthly ? 'Reminds you every month' : 'One-time reminder only'}
                </Text>
              </View>
              <Switch
                value={repeatMonthly}
                onValueChange={(v) => {
                  haptics.light();
                  setRepeatMonthly(v);
                }}
                trackColor={{ false: color.line, true: color.forest }}
                thumbColor={color.cream}
              />
            </View>

            <Button onPress={handleSave} loading={saving} disabled={!formCurrent || !name.trim() || parsedAmount === null || parsedAmount <= 0} fullWidth>
              {editing ? localizeCopy("Save changes") : phrase("Add bill")}
            </Button>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <DeleteConfirmSheet
        visible={!!deleteTarget && deleteTarget.ownerId === user?.id && ownerReady}
        title={phrase("Delete bill?")}
        message={language === 'hi' ? `इससे "${deleteTarget?.name}" हट जाएगा और उसके रिमाइंडर बंद हो जाएँगे।` : `This removes "${deleteTarget?.name}" and cancels its reminders.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 12,
    borderBottomWidth: 1,
    borderColor: color.line,
    backgroundColor: color.card,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: typeScale.screenTitle, fontFamily: font.bodySemi, color: color.ink },
  headerSub: { fontSize: typeScale.caption, fontFamily: font.body, color: color.inkSoft, marginTop: 2 },
  addBtnHeader: {
    backgroundColor: color.forest,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: color.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: color.line,
    padding: 14,
    marginBottom: 12,
  },
  cardIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: color.clayTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardName: { fontSize: 15, fontFamily: font.bodySemi, color: color.ink },
  cardMeta: { fontSize: typeScale.caption, fontFamily: font.body, color: color.inkSoft, marginTop: 2 },
  cardAction: { padding: 6 },

  overlay: { flex: 1, backgroundColor: 'rgba(3,18,18,0.45)' },
  sheet: {
    backgroundColor: color.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    borderTopWidth: 1,
    borderColor: color.line,
    maxHeight: '92%',
  },
  handle: { width: 40, height: 4, backgroundColor: color.line, borderRadius: 2, alignSelf: 'center', marginBottom: 18 },
  sheetTitle: { fontSize: 18, fontFamily: font.displaySemi, color: color.forestDeep, marginBottom: 14 },
  fieldLabel: { fontSize: typeScale.caption, fontFamily: font.bodyMed, color: color.inkSoft, marginBottom: 8, marginTop: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: color.line,
    backgroundColor: color.cream2,
  },
  chipActive: { backgroundColor: color.forest, borderColor: color.forest },
  chipText: { fontSize: 12.5, fontFamily: font.bodyMed, color: color.inkSoft },
  chipTextActive: { color: color.cream },
  repeatRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  repeatTitle: { fontSize: 14, fontFamily: font.bodySemi, color: color.ink },
  repeatSub: { fontSize: typeScale.caption, fontFamily: font.body, color: color.inkSoft, marginTop: 2 },
});
