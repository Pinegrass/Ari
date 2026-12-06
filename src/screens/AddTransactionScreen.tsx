
import { useLanguage } from '../i18n/LanguageContext';
import {toMinorUnits,fromMinorUnits,decimalSeparator} from '../utils/moneyUnits';
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Animated,
  Modal,
  Platform,
  StyleSheet,
  Switch,
  ScrollView,
  KeyboardAvoidingView,
  Keyboard,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DateTimePicker from '@react-native-community/datetimepicker';
import type { StackScreenProps } from '@react-navigation/stack';
import type { MainStackParamList } from '../navigation/navigationTypes';
import { useData } from '../context/DataContext';
import { ApiError } from '../api/client';
import DeleteConfirmSheet from '../components/DeleteConfirmSheet';
import CategoryPicker from '../components/CategoryPicker';
import Icon from '../components/ui/Icon';
import { font, type as ftype } from '../theme/tokens';
import { useColors } from '../context/ThemeContext';
import type { Palette } from '../theme/palettes';
import { getCategoryDef, categoryDisplayLabel } from '../constants/categories';
import { autoDetectCategory } from '../utils/autoDetectCategory';
import { parseMerchant } from '../utils/merchantParser';
import { parseExpenseAI, type AiParseResult } from '../api/parse';
import { AiPermissionError } from '../lib/aiPermission';
import { requestAccountId, requestSessionRevision } from '../lib/requestSession';
import { getAiPermissionCopy } from '../i18n/aiPermissionCopy';
import ConfidenceConfirmSheet from '../components/ConfidenceConfirmSheet';
import { todayISO, toLocalISODate, formatSectionDate } from '../utils/dateHelpers';
import { useHaptics } from '../hooks/useHaptics';
import { useLocale } from '../hooks/useLocale';
import { useVoiceInput } from '../hooks/useVoiceInput';
import type { Transaction, TransactionType } from '../types';

type Props = StackScreenProps<MainStackParamList, 'AddTransaction'>;

const MAX_AMOUNT = 10_000_000; // 1 crore / $10M in major currency units (D5)
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'] as const;
// Supported minor-unit currencies (including INR paise) expose a decimal key.
const KEYS_DECIMAL = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'] as const;

/**
 * Fast Entry (Sprint 2, Commit 3). Keypad-first, amount-and-direction-only
 * happy path: a Spent/Received toggle, a big Fraunces amount with a blinking
 * caret, an in-app numeric keypad (decimal point only for cents-based
 * locales — INR stays whole-rupee, D5), and Save.
 * Everything else is an optional chip. Local merchant/keyword parsing can
 * suggest a category; provider parsing requires a separate action and permission.
 * Writes go through DataContext, which is
 * local-first (Commit 2), so Save returns instantly and works offline.
 */
export default function AddTransactionScreen({ navigation, route }: Props) {
  const { phrase, language } = useLanguage();
  const params = route.params as
    | { type?: 'expense' | 'income'; prefill?: { amount?: number; description?: string; category?: string } }
    | { editTransaction: { id: string; type: 'expense' | 'income'; amount: number; category: string; description: string; note: string; date: string; isRecurring?: boolean; recurrenceRule?: Transaction['recurrenceRule'] } }
    | undefined;
  const editTxn = params && 'editTransaction' in params ? params.editTransaction : null;
  const prefill = params && !('editTransaction' in params) ? (params as { prefill?: { amount?: number; description?: string; category?: string } }).prefill : undefined;
  const isEdit = !!editTxn;
  const initialType: TransactionType = editTxn?.type ?? (params as { type?: 'expense' | 'income' } | undefined)?.type ?? 'expense';

  const { addTransaction, updateTransaction, deleteTransaction, userCategories, fetchUserCategories } = useData();
  const { locale } = useLocale();
  const haptics = useHaptics();
  const insets = useSafeAreaInsets();
  const c = useColors();
  const styles = useMemo(() => makeStyles(c), [c]);

  useEffect(() => {
    if (userCategories.length === 0) fetchUserCategories();
  }, [userCategories.length, fetchUserCategories]);

  const [type, setType] = useState<TransactionType>(initialType);
  const [amount, setAmount] = useState(
    editTxn ? String(editTxn.amount) : prefill?.amount != null ? String(prefill.amount) : ''
  );
  const [description, setDescription] = useState(editTxn?.description ?? prefill?.description ?? '');
  const [note, setNote] = useState(editTxn?.note ?? '');
  const [category, setCategory] = useState(
    editTxn?.category ?? prefill?.category ?? (initialType === 'expense' ? 'food' : 'salary')
  );
  const [date, setDate] = useState(editTxn?.date ?? todayISO(locale.timezone));
  // Recurring — applies to new entries; in edit mode only recurring TEMPLATES
  // (opened from Recurring Payments) expose their schedule, as rule pills
  // without the toggle (stopping a series happens on that screen instead).
  const editingTemplate = !!editTxn?.isRecurring;
  const [isRecurring, setIsRecurring] = React.useState(false);
  const [recurrenceRule, setRecurrenceRule] = React.useState<Transaction['recurrenceRule']>(
    editTxn?.recurrenceRule ?? 'monthly'
  );
  const [saving, setSaving] = useState(false);
  const [confirmDelete,setConfirmDelete]=useState(false);
  const handleDelete=async()=>{
    if(!editTxn || saving)return;
    setSaving(true);
    try{await deleteTransaction(editTxn.id);setConfirmDelete(false);navigation.goBack();}
    catch{setConfirmDelete(false);setError('Could not delete transaction.');}
    finally{setSaving(false);}
  };
  const [error, setError] = useState('');

  // Sheets
  const [showNote, setShowNote] = useState(false);
  const [showCategory, setShowCategory] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [toast, setToast] = useState(false);

  // Parse provenance (kept from the previous screen — D1).
  const [parseSource, setParseSource] = useState<'local' | 'fuzzy' | 'ai' | undefined>();
  const [confidence, setConfidence] = useState<number | undefined>();
  const [merchantName, setMerchantName] = useState<string | null>(null);
  const [rawInput, setRawInput] = useState<string | undefined>();
  const [pendingAi, setPendingAi] = useState<AiParseResult | null>(null);
  const [aiConfirmVisible, setAiConfirmVisible] = useState(false);
  const [entryType, setEntryType] = useState<'manual' | 'voice'>('manual');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiPermissionVisible, setAiPermissionVisible] = useState(false);
  const [aiApplied, setAiApplied] = useState(false);
  const aiGeneration = useRef(0);
  const aiController = useRef<AbortController | null>(null);
  const permissionDecision = useRef<((allowed: boolean) => void) | null>(null);
  const pendingAiCurrent = useRef<(() => boolean) | null>(null);
  const savedNavigationRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveMountedRef = useRef(true);
  useEffect(() => { saveMountedRef.current = true; return () => { saveMountedRef.current = false; if (savedNavigationRef.current) clearTimeout(savedNavigationRef.current); }; }, []);
  const latestTextRef = useRef(description);

  // Invalidate first, then settle permission/transport. A late result or old
  // finally block must never change a newer request or a manually edited draft.
  const cancelAi = useCallback(() => {
    aiGeneration.current += 1;
    const controller = aiController.current;
    aiController.current = null;
    controller?.abort();
    permissionDecision.current?.(false);
    permissionDecision.current = null;
    pendingAiCurrent.current = null;
    if (!saveMountedRef.current) return;
    setAiBusy(false);
    setAiPermissionVisible(false);
    setPendingAi(null);
    setAiConfirmVisible(false);
    setAiApplied(false);
    setAiError(null);
  }, []);
  const closeNote = () => { cancelAi(); setShowNote(false); };

  const caretOpacity = useRef(new Animated.Value(1)).current;
  const toastY = useRef(new Animated.Value(20)).current;

  // Blinking caret on the amount display.
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(caretOpacity, { toValue: 0, duration: 500, useNativeDriver: true }),
        Animated.timing(caretOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [caretOpacity]);

  useEffect(() => {
    return () => {
      cancelAi();
    };
  }, [cancelAi]);

  // Old demos had no recorded denomination or owner. Discard that obsolete
  // sample instead of reinterpreting it in the newly confirmed account unit.
  useEffect(() => {
    void AsyncStorage.removeItem('ari_onboarding_demo_amount').catch(() => {});
  }, []);

  const handleTypeChange = (next: TransactionType) => {
    cancelAi();
    haptics.light();
    setType(next);
    setCategory(next === 'expense' ? 'food' : 'salary');
  };

  const applyAiResult = useCallback(
    (r: AiParseResult) => {
      setCategory(r.category);
      if (r.type !== type) setType(r.type);
      setMerchantName(r.merchant ?? null);
      const units=toMinorUnits(r.amount,locale.minorUnit??2);
      if (units!==null && units>0 && r.amount<=MAX_AMOUNT) setAmount(current => current || String(r.amount));
      setParseSource('ai');
      setConfidence(r.confidence);
      setRawInput(r.rawInput);
    },
    [type, setParseSource,locale.minorUnit]
  );

  // Typing and voice transcription stay local. Provider parsing is a separate
  // explicit action with permission before any description leaves the device.
  const handleDescriptionChange = useCallback(
    (text: string) => {
      setDescription(text);
      latestTextRef.current = text;
      cancelAi();

      const merchant = parseMerchant(text);
      if (merchant) {
        setCategory(merchant.category);
        if (merchant.type !== type) setType(merchant.type);
        setMerchantName(merchant.merchant);
        setParseSource(merchant.source);
        setConfidence(merchant.confidence);
        setRawInput(undefined);
        return;
      }

      const detected = autoDetectCategory(text, type);
      if (detected) {
        setCategory(detected.category);
        if (detected.type !== type) setType(detected.type);
        setMerchantName(null);
        setParseSource('local');
        setConfidence(1.0);
        setRawInput(undefined);
        return;
      }

      setParseSource(undefined);
      setConfidence(undefined);
      setRawInput(undefined);
      setMerchantName(null);
    },
    [type, setParseSource, cancelAi]
  );

  const suggestWithAi = async () => {
    if (aiController.current || description.trim().length < 4) return;
    cancelAi();
    const text = description, generation = ++aiGeneration.current;
    const owner = requestAccountId(), revision = requestSessionRevision();
    const controller = new AbortController();
    aiController.current = controller;
    const current = () => saveMountedRef.current && !controller.signal.aborted
      && aiGeneration.current === generation && latestTextRef.current === text
      && owner === requestAccountId() && revision === requestSessionRevision();
    Keyboard.dismiss();
    setAiBusy(true);
    setAiError(null);
    try {
      const r = await parseExpenseAI(text, language, current, {
        signal: controller.signal,
        presentPermission: decide => {
          if (!current()) { decide(false); return; }
          permissionDecision.current = decide;
          setAiPermissionVisible(true);
          return () => {
            if (permissionDecision.current === decide) permissionDecision.current = null;
            if (saveMountedRef.current && aiController.current === controller) setAiPermissionVisible(false);
          };
        },
      });
      if (!current()) return;
      if (r.confidence >= 0.7) { applyAiResult(r); setAiApplied(true); }
      else { pendingAiCurrent.current = current; setPendingAi(r); setAiConfirmVisible(true); }
    } catch (error) {
      if (current() && !(error instanceof AiPermissionError)) setAiError(getAiPermissionCopy(language).failed);
    } finally {
      if (aiController.current === controller) {
        aiController.current = null;
        if (saveMountedRef.current) setAiBusy(false);
      }
    }
  };

  // Voice input streams into the description (D1 differentiator).
  const voice = useVoiceInput();
  useEffect(() => {
    if (!voice.transcript) return;
    setEntryType('voice');
    handleDescriptionChange(voice.transcript);
  }, [voice.transcript, handleDescriptionChange]);

  const handleAiConfirm = () => {
    if (pendingAi && pendingAiCurrent.current?.()) { applyAiResult(pendingAi); setAiApplied(true); }
    pendingAiCurrent.current = null;
    setAiConfirmVisible(false);
    setPendingAi(null);
  };
  const handleAiCancel = () => {
    pendingAiCurrent.current = null;
    setAiConfirmVisible(false);
    setPendingAi(null);
  };

  const press = (k: string) => {
    cancelAi();
    setError('');
    haptics.light();
    if (k === 'del') {
      setAmount((a) => a.slice(0, -1));
      return;
    }
    if (k === '') return;
    if (k === '.') {
      // One decimal separator; start sub-unit amounts at 0.
      if (!locale.usesDecimalAmounts) return;
      setAmount((a) => a.includes('.') ? a : (a || '0') + '.');
      return;
    }
    setAmount((a) => {
      if (a === '' && k === '0') return a; // no leading zero
      const dot = a.indexOf('.');
      if (dot >= 0 && a.length - dot > (locale.minorUnit??2)) return a;
      const next = a + k;
      if (Number(next) > MAX_AMOUNT) return a;
      if (next.length > 8 + (dot >= 0 ? (locale.minorUnit??2)+1 : 0)) return a;
      return next;
    });
  };

  const handleDateChange = (_: unknown, selected?: Date) => {
    if (Platform.OS === 'android') setShowDatePicker(false);
    if (selected) { cancelAi(); setDate(toLocalISODate(selected)); }
  };

  const amountUnits=toMinorUnits(amount,locale.minorUnit??2);
  const numericAmount = amountUnits===null ? 0 : fromMinorUnits(amountUnits,locale.minorUnit??2);
  const canSave = numericAmount > 0 && !saving;

  const handleSave = async () => {
    cancelAi();
    if (numericAmount <= 0) {
      setError('Enter an amount');
      return;
    }
    setSaving(true);
    try {
      if (isEdit && editTxn) {
        const outcome = await updateTransaction(editTxn.id, {
          type,
          amount: numericAmount,
          category,
          description: description.trim(),
          note: note.trim(),
          date,
          // Template edits may also change the schedule (rule pills shown).
          ...(editingTemplate && recurrenceRule && { recurrenceRule }),
        });
        if (!saveMountedRef.current) return;
        if (!outcome.ok) {
          haptics.error();
          setError(outcome.message);
          setSaving(false);
          return;
        }
      } else {
        const outcome = await addTransaction({
          type,
          amount: numericAmount,
          category,
          description: description.trim(),
          note: note.trim(),
          date,
          parseSource,
          confidence,
          merchant: merchantName,
          rawInput,
          entryType,
          ...(isRecurring && { isRecurring: true, recurrenceRule }),
        });
        // A genuine failure (local write failed or server permanently rejected
        // it) must never look like a save — surface it instead of the toast.
        if (!saveMountedRef.current) return;
        if (!outcome.ok) {
          haptics.error();
          setError(outcome.message);
          setSaving(false);
          return;
        }
      }
      haptics.success();
      // Toast, then auto-return. DataContext write is local-first so this
      // is instant even offline.
      setToast(true);
      Animated.timing(toastY, { toValue: 0, duration: 220, useNativeDriver: true }).start();
      savedNavigationRef.current = setTimeout(() => { if (saveMountedRef.current) navigation.goBack(); }, 850);
    } catch (err) {
      if (!saveMountedRef.current) return;
      haptics.error();
      setError(err instanceof ApiError ? err.message : 'Could not save. Try again.');
      setSaving(false);
    }
  };

  // Chip display uses the built-in defs; a custom category falls back to a
  // generic emoji + its capitalized name, which reads fine on the chip.
  const cat = getCategoryDef(category);
  const [wholeAmount,fractionAmount]=amount.split('.');
  const displayAmount = Number(wholeAmount||0).toLocaleString(locale.localeTag)+(fractionAmount!==undefined?decimalSeparator(locale.localeTag)+fractionAmount.replace(/\d/g,digit=>Number(digit).toLocaleString(locale.localeTag,{useGrouping:false})):'' );
  const dateLabel = formatSectionDate(date, language);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <DeleteConfirmSheet visible={confirmDelete} title={phrase('Delete entry?')} message={phrase('This action cannot be undone.')} loading={saving} onConfirm={()=>void handleDelete()} onCancel={()=>{if(!saving)setConfirmDelete(false);}} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior="padding"
        keyboardVerticalOffset={insets.top}
      >
      <ScrollView
        contentContainerStyle={styles.formContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.close}
          onPress={() => { cancelAi(); navigation.goBack(); }}
          accessibilityLabel={phrase("Cancel")}
          accessibilityRole="button"
        >
          <Text style={styles.closeText}>✕</Text>
        </TouchableOpacity>
        <Text style={styles.title}>{phrase(isEdit ? 'Edit entry' : 'New entry')}</Text>
        {isEdit && !editingTemplate ? <TouchableOpacity accessibilityRole="button" accessibilityLabel={phrase('Delete entry')} disabled={saving} onPress={()=>setConfirmDelete(true)} style={{padding:12}}><Text style={{color:c.clay}}>{phrase('Delete')}</Text></TouchableOpacity> : <View style={{ width: 38 }} />}
      </View>

      {/* Spent / Received toggle */}
      <View style={styles.toggle}>
        <TouchableOpacity
          style={[styles.toggleBtn, type === 'expense' && styles.toggleOut]}
          onPress={() => handleTypeChange('expense')}
          accessibilityRole="button"
        >
          <Text style={[styles.toggleLabel, type === 'expense' && styles.toggleLabelOn]}>{phrase("Spent")}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleBtn, type === 'income' && styles.toggleIn]}
          onPress={() => handleTypeChange('income')}
          accessibilityRole="button"
        >
          <Text style={[styles.toggleLabel, type === 'income' && styles.toggleLabelOn]}>{phrase("Received")}</Text>
        </TouchableOpacity>
      </View>

      {/* Amount */}
      <View style={styles.amountBox}>
        <Text style={styles.amountLabel}>
          {phrase(type === 'expense' ? 'Amount spent' : 'Amount received')}
        </Text>
        <View style={styles.amountRow}>
          <Text style={[styles.amountValue, type === 'income' && { color: c.forest2 }]}>
            <Text style={styles.rupee}>{locale.symbol}</Text>
            {displayAmount}
          </Text>
          <Animated.View style={[styles.caret, { opacity: caretOpacity }]} />
        </View>
        {!!error && <Text style={styles.error}>{phrase(error)}</Text>}
      </View>

      {/* Optional chips */}
      <View style={styles.chips}>
        <TouchableOpacity
          style={[styles.chip, styles.chipAuto]}
          onPress={() => {
            haptics.light();
            setShowCategory(true);
          }}
          accessibilityLabel={phrase("Category")}
          accessibilityRole="button"
        >
          {parseSource && <Text style={styles.chipAi}>✦</Text>}
          <Text style={styles.chipAutoText}>
            {cat.emoji} {categoryDisplayLabel(cat, phrase)}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.chip}
          onPress={() => {
            haptics.light();
            setShowNote(true);
          }}
          accessibilityLabel={phrase("Add a note")}
          accessibilityRole="button"
        >
          <Text style={styles.chipText}>{description ? '✎ ' : '＋ '}{phrase('Note')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.chip}
          onPress={() => {
            haptics.light();
            setShowDatePicker(true);
          }}
          accessibilityLabel={phrase('Date')}
          accessibilityRole="button"
        >
          <Text style={styles.chipText}>{dateLabel}</Text>
        </TouchableOpacity>
      </View>

      {/* Recurring toggle — new entries; schedule pills — template edits */}
      {(!isEdit || editingTemplate) && (
        <View>
          {!isEdit && (
            <View style={styles.recurringRow}>
              <Text style={styles.recurringLabel}>{phrase("Repeat")}</Text>
              <Switch
                value={isRecurring}
                onValueChange={(v) => { cancelAi(); haptics.light(); setIsRecurring(v); }}
                trackColor={{ false: c.line, true: c.forest2 }}
                thumbColor={c.cream}
                accessibilityLabel={phrase("Repeat this transaction")}
              />
            </View>
          )}
          {editingTemplate && (
            <Text style={styles.recurringLabelRow}>{phrase("Repeats")}</Text>
          )}
          {((!isEdit && isRecurring) || editingTemplate) && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.rulePills}
            >
              {([
                { value: 'monthly', label: phrase("Monthly") },
                { value: 'weekly', label: phrase("Weekly") },
                { value: 'biweekly', label: phrase("Biweekly") },
                { value: 'quarterly', label: phrase("Quarterly") },
                { value: 'yearly', label: phrase("Yearly") },
              ] as const).map((opt) => {
                const active = recurrenceRule === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    style={[styles.rulePill, active && styles.rulePillActive]}
                    onPress={() => { cancelAi(); haptics.light(); setRecurrenceRule(opt.value); }}
                    accessibilityRole="button"
                    accessibilityLabel={opt.label}
                  >
                    <Text style={[styles.rulePillText, active && styles.rulePillTextActive]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}
        </View>
      )}

      {/* Keypad */}
      <View style={styles.keypad}>
        {(locale.usesDecimalAmounts ? KEYS_DECIMAL : KEYS).map((k, i) => (
          <TouchableOpacity
            key={i}
            style={[styles.key, k === '' && styles.keyEmpty]}
            activeOpacity={k === '' ? 1 : 0.7}
            onPress={() => press(k)}
            disabled={k === ''}
            accessibilityLabel={k === 'del' ? phrase("Delete") : k === '.' ? decimalSeparator(locale.localeTag) : k || undefined}
            accessibilityRole={k === '' ? undefined : 'button'}
          >
            <Text style={[styles.keyText, k === 'del' && styles.keyFn]}>
              {k === 'del' ? '⌫' : k === '.' ? decimalSeparator(locale.localeTag) : k}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity
        style={[styles.save, !canSave && styles.saveDisabled]}
        onPress={handleSave}
        disabled={!canSave}
        accessibilityRole="button"
        accessibilityLabel={phrase(isEdit ? 'Update entry' : 'Save entry')}
      >
        <Text style={styles.saveText}>{phrase(isEdit ? 'Update entry' : 'Save entry')}</Text>
      </TouchableOpacity>
      </ScrollView>
      </KeyboardAvoidingView>

      {/* Toast */}
      {toast && (
        <Animated.View style={[styles.toast, { transform: [{ translateX: -70 }, { translateY: toastY }] }]}>
          <Text style={styles.toastText}>✓ {phrase(isEdit ? 'Entry updated' : 'Entry saved')}</Text>
        </Animated.View>
      )}

      {/* Note sheet — also carries the voice mic (D1) */}
      <Modal visible={showNote} transparent animationType="slide" onRequestClose={closeNote}>
        <View style={styles.sheetBackdrop}>
          <KeyboardAvoidingView
            style={styles.sheetWrapper}
            behavior="padding"
            keyboardVerticalOffset={insets.top}
          >
            <ScrollView
              contentContainerStyle={styles.sheetScroll}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.sheet}>
                <Text style={styles.sheetTitle}>{phrase("What was this for?")}</Text>
                <View style={styles.noteRow}>
                  <TextInput
                    style={styles.noteInput}
                    value={description}
                    onChangeText={(t) => {
                      setEntryType('manual');
                      handleDescriptionChange(t);
                    }}
                    placeholder={voice.isListening ? phrase("Listening…") : phrase("e.g. groceries, auto, electricity")}
                    placeholderTextColor={c.inkFaint}
                    autoFocus
                    editable={!voice.isListening}
                    returnKeyType="next"
                  />
                  {voice.isAvailable && (
                    <TouchableOpacity
                      style={[styles.mic, voice.isListening && styles.micActive]}
                      onPress={() => {
                        cancelAi();
                        haptics.light();
                        if (voice.isListening) voice.stop();
                        else voice.start();
                      }}
                      accessibilityLabel={phrase(voice.isListening ? 'Stop voice' : 'Start voice')}
                      accessibilityRole="button"
                    >
                      <Icon
                        name={voice.isListening ? 'mic-off' : 'mic'}
                        size={18}
                        color={voice.isListening ? c.card : c.forest}
                      />
                    </TouchableOpacity>
                  )}
                </View>
                {!!voice.error && <Text style={styles.error}>{voice.error}</Text>}
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={getAiPermissionCopy(language).categorize}
                  disabled={aiBusy || description.trim().length < 4 || voice.isListening}
                  onPress={() => { void suggestWithAi(); }}
                  style={styles.sheetDone}
                >
                  <Text style={styles.sheetDoneText}>{getAiPermissionCopy(language)[aiBusy ? 'busy' : 'categorize']}</Text>
                </TouchableOpacity>
                {!!aiError && <Text style={styles.error}>{aiError}</Text>}
                {aiPermissionVisible && (
                  <View accessibilityLiveRegion="polite">
                    <Text style={styles.sheetTitle}>{getAiPermissionCopy(language).title}</Text>
                    <Text style={{ color: c.inkSoft }}>{getAiPermissionCopy(language).parse}</Text>
                    <TouchableOpacity accessibilityRole="button" accessibilityLabel={getAiPermissionCopy(language).allow} style={styles.sheetDone} onPress={() => permissionDecision.current?.(true)}>
                      <Text style={styles.sheetDoneText}>{getAiPermissionCopy(language).allow}</Text>
                    </TouchableOpacity>
                  </View>
                )}
                {aiBusy && (
                  <TouchableOpacity accessibilityRole="button" accessibilityLabel={getAiPermissionCopy(language).cancel} style={styles.sheetDone} onPress={cancelAi}>
                    <Text style={styles.sheetDoneText}>{getAiPermissionCopy(language).cancel}</Text>
                  </TouchableOpacity>
                )}
                {pendingAi && <ConfidenceConfirmSheet inline visible={aiConfirmVisible}
                  confidence={pendingAi.confidence} amount={pendingAi.amount}
                  category={pendingAi.category} type={pendingAi.type} merchant={pendingAi.merchant}
                  onConfirm={handleAiConfirm} onCancel={handleAiCancel} />}
                {aiApplied && <Text accessibilityLiveRegion="polite" style={{ color: c.inkSoft }}>
                  {phrase('AI suggested these details. Check them before saving.')}{'\n'}
                  {categoryDisplayLabel(getCategoryDef(category), phrase)} · {phrase(type === 'income' ? 'Income' : 'Expense')}
                </Text>}
                <TextInput
                  style={[styles.noteInput, styles.noteInputExtra]}
                  value={note}
                  onChangeText={text => { cancelAi(); setNote(text); }}
                  placeholder={phrase("Extra note (optional)")}
                  placeholderTextColor={c.inkFaint}
                  returnKeyType="done"
                  onSubmitEditing={closeNote}
                />
                <TouchableOpacity style={styles.sheetDone} onPress={closeNote}>
                  <Text style={styles.sheetDoneText}>{phrase("Done")}</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* Category sheet */}
      <Modal visible={showCategory} transparent animationType="slide" onRequestClose={() => setShowCategory(false)}>
        <View style={styles.sheetBackdrop}>
          <KeyboardAvoidingView
            style={styles.sheetWrapper}
            behavior="padding"
            keyboardVerticalOffset={insets.top}
          >
            <ScrollView
              contentContainerStyle={styles.sheetScroll}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.sheet}>
                <Text style={styles.sheetTitle}>{phrase("Category")}</Text>
                <CategoryPicker
                  selected={category}
                  type={type}
                  onSelect={(c) => {
                    cancelAi();
                    setCategory(c);
                    setParseSource(undefined); // user override clears the AI guess mark
                    setShowCategory(false);
                  }}
                  customCategories={userCategories}
                />
                <TouchableOpacity style={styles.sheetDone} onPress={() => setShowCategory(false)}>
                  <Text style={styles.sheetDoneText}>{phrase("Done")}</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {showDatePicker && (
        <DateTimePicker
          value={new Date(date + 'T00:00:00')}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          maximumDate={new Date(todayISO(locale.timezone) + 'T23:59:59')}
          onChange={handleDateChange}
        />
      )}

    </SafeAreaView>
  );
}

const makeStyles = (c: Palette) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.cream, paddingHorizontal: 22 },
  formContent: { flexGrow: 1, paddingBottom: 12 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
  },
  close: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.lineStrong,
    backgroundColor: c.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { fontSize: 17, color: c.inkSoft },
  title: { fontFamily: font.displaySemi, fontSize: ftype.screenTitle, color: c.forestDeep },
  toggle: {
    flexDirection: 'row',
    backgroundColor: c.cream2,
    borderRadius: 16,
    padding: 5,
    marginTop: 22,
    gap: 5,
    borderWidth: 1,
    borderColor: c.line,
  },
  toggleBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  toggleOut: { backgroundColor: c.clay },
  toggleIn: { backgroundColor: c.forest },
  toggleLabel: { fontFamily: font.bodySemi, fontSize: 14.5, color: c.inkSoft },
  toggleLabelOn: { color: c.card },
  amountBox: { alignItems: 'center', paddingTop: 28, paddingBottom: 4 },
  amountLabel: {
    fontFamily: font.bodyBold,
    fontSize: ftype.eyebrow,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    color: c.inkFaint,
  },
  amountRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  amountValue: {
    fontFamily: font.display,
    fontSize: ftype.addAmount,
    letterSpacing: -1,
    color: c.ink,
  },
  rupee: { fontFamily: font.display, fontSize: 32, color: c.inkFaint },
  caret: { width: 2, height: 44, backgroundColor: c.clay, marginLeft: 3 },
  error: { fontFamily: font.bodyMed, fontSize: 12.5, color: c.clay, marginTop: 8 },
  chips: { flexDirection: 'row', gap: 9, justifyContent: 'center', flexWrap: 'wrap', marginVertical: 6 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: 999,
    paddingVertical: 9,
    paddingHorizontal: 14,
  },
  chipText: { fontFamily: font.bodySemi, fontSize: 12.5, color: c.inkSoft },
  chipAuto: { backgroundColor: c.cream2, borderColor: c.lineStrong },
  chipAutoText: { fontFamily: font.bodySemi, fontSize: 12.5, color: c.forest },
  chipAi: { fontSize: 11, color: c.gold },
  keypad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  key: {
    width: '31.5%',
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 9,
  },
  keyEmpty: { backgroundColor: 'transparent', borderColor: 'transparent' },
  keyText: { fontFamily: font.display, fontSize: 23, color: c.ink },
  keyFn: { fontFamily: font.body, fontSize: 18, color: c.inkSoft },
  save: {
    backgroundColor: c.forest,
    borderRadius: 18,
    paddingVertical: 18,
    alignItems: 'center',
    marginTop: 4,
  },
  saveDisabled: { opacity: 0.45 },
  saveText: { fontFamily: font.bodySemi, fontSize: ftype.screenTitle, color: c.cream },
  toast: {
    position: 'absolute',
    bottom: 96,
    left: '50%',
    backgroundColor: c.forestDeep,
    paddingVertical: 13,
    paddingHorizontal: 22,
    borderRadius: 13,
  },
  toastText: { fontFamily: font.bodySemi, fontSize: 13.5, color: c.cream },
  sheetBackdrop: { flex: 1, backgroundColor: 'rgba(21,42,30,0.35)', justifyContent: 'flex-end' },
  sheetWrapper: { width: '100%' },
  sheetScroll: { flexGrow: 1, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: c.cream,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 22,
    paddingBottom: 34,
  },
  sheetTitle: { fontFamily: font.displaySemi, fontSize: ftype.sectionHead, color: c.forestDeep, marginBottom: 14 },
  noteRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  noteInput: {
    flex: 1,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: font.body,
    fontSize: 14,
    color: c.ink,
  },
  noteInputExtra: {
    flex: 0,
    marginTop: 10,
  },
  mic: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.line,
  },
  micActive: { backgroundColor: c.forest, borderColor: c.forest },
  sheetDone: {
    marginTop: 18,
    backgroundColor: c.forest,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  sheetDoneText: { fontFamily: font.bodySemi, fontSize: 15, color: c.cream },
  recurringRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 6,
  },
  recurringLabel: { fontFamily: font.bodyMed, fontSize: 14, color: c.ink },
  recurringLabelRow: {
    fontFamily: font.bodyBold,
    fontSize: ftype.eyebrow,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    color: c.inkFaint,
    marginBottom: 8,
  },
  rulePills: { paddingHorizontal: 2, gap: 8, paddingBottom: 6 },
  rulePill: {
    borderWidth: 1,
    borderColor: c.line,
    backgroundColor: c.cream2,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  rulePillActive: { backgroundColor: c.forest, borderColor: c.forest },
  rulePillText: { fontFamily: font.bodyMed, fontSize: 13, color: c.ink },
  rulePillTextActive: { color: c.cream },
});
