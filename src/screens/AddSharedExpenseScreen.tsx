import {useLanguage} from '../i18n/LanguageContext';
import {groupCopy} from '../i18n/groupFlowCopy';
import { randomUUID } from 'expo-crypto';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, Text, ScrollView, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native';
import ScreenShell from '../components/ScreenShell';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import Button from '../components/ui/Button';
import Icon from '../components/ui/Icon';
import ErrorBanner from '../components/ui/ErrorBanner';
import { color, font } from '../theme/tokens';
import { useHaptics } from '../hooks/useHaptics';
import { useAuth } from '../context/AuthContext';
import { getGroupDetail, logSharedExpense, type GroupDetail } from '../api/groups';
import { todayISO } from '../utils/dateHelpers';
import type { MainStackParamList } from '../navigation/navigationTypes';
import {currencyMinorUnit,getCurrencyMetadata} from '../utils/globalLocales';
import {parseLocalizedMoneyInput,splitMoneyEqually} from '../utils/moneyUnits';
import {assertGroupCurrency,formatGroupAmount,groupCurrencyUpdateCopy,isGroupCurrencyUnavailable} from '../utils/groupCurrency';

type Nav = StackNavigationProp<MainStackParamList>;
type Rt = RouteProp<MainStackParamList, 'AddSharedExpense'>;

export default function AddSharedExpenseScreen() {
 const {language}=useLanguage();
 const c = (text: string, values?: Record<string, string | number>) => groupCopy(language, text, values);
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<Rt>();
  const haptics = useHaptics();
  const { user } = useAuth();

  const [group, setGroup] = useState<GroupDetail | null>(null);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  // Feature-flag gated; both vars intentionally unused until group splitting ships.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [_splitType, _setSplitType] = useState<'equal' | 'me_only'>('equal');
  // selected = members included in the equal split
  const [included, setIncluded] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState(false);
  const [currencyError,setCurrencyError]=useState(false);
  const [locked, setLocked] = useState(false);
  const busy = useRef(false);
  const scope = user?.id ? `${user.id}:${params.groupId}` : undefined;
  const account = useRef(scope);
  account.current = scope;
  const revision = useRef(0);
  const owner = useRef<string | undefined>(undefined);
  const pending = useRef<Parameters<typeof logSharedExpense>[1] | null>(null);

  useEffect(() => {
    account.current = scope; busy.current = false; setSaving(false);
    return () => { account.current = undefined; revision.current += 1; };
  }, [scope]);

  const load = useCallback(async () => {
    const uid = scope;
    const requestRevision = ++revision.current;
    setLoadError(false);
    setCurrencyError(false);
    if (owner.current !== uid) {
      setGroup(null); setAmount(''); setDescription(''); setIncluded(new Set());
      pending.current = null; setLocked(false); setError('');
    }
    try {
      const g = await getGroupDetail(params.groupId);
      if (account.current !== uid || requestRevision !== revision.current) return;
      assertGroupCurrency(g.currency);
      owner.current = uid; setGroup(g);
      if (!pending.current) setIncluded(new Set(g.members.map((m) => m.id)));
    } catch (error) { if (account.current === uid && requestRevision === revision.current) {setCurrencyError(isGroupCurrencyUnavailable(error));setLoadError(true);} }
  }, [params.groupId, scope]);

  useEffect(() => { void load(); }, [load]);

  const toggleIncluded = (uid: string) => {
    haptics.light();
    setIncluded((prev) => {
      const next = new Set(prev);
      if (next.has(uid)) next.delete(uid); else next.add(uid);
      return next;
    });
  };

  const handleSave = async () => {
    if (!user || !group?.currency || !getCurrencyMetadata(group.currency) || busy.current) return;
    const uid = account.current;
    setError('');
    const exponent=currencyMinorUnit(group.currency);
    const amt = parseLocalizedMoneyInput(amount,exponent,language);
    if (amt===null || amt > 10_000_000) {
      setError(c('Enter a valid amount'));
      return;
    }
    if (included.size === 0) {
      setError(c('Pick at least one person to split with'));
      return;
    }
    if (!description.trim()) {
      setError(c('Add a short description'));
      return;
    }

    // The recorded group unit controls every split, not the viewer's account.
    const ids = [...included];
    const portions=splitMoneyEqually(amt,ids.length,exponent);
    const splits = ids.map((id, idx) => ({
      userId: id,
      amount: portions[idx],
    }));

    busy.current = true; setSaving(true);
    try {
      if (!pending.current) pending.current = {
        id: randomUUID(),
        currency: group.currency,
        amount: amt,
        description: description.trim(),
        category: 'other',
        date: todayISO(user?.reportTimezone),
        splits,
      };
      setLocked(true);
      const result = await logSharedExpense(params.groupId, pending.current);
      if (account.current !== uid) return;
      if (result.id !== pending.current.id || result.currency!==pending.current.currency) throw new Error('Unconfirmed');
      haptics.success();
      navigation.goBack();
    } catch {
      if (account.current !== uid) return;
      haptics.error();
      setError(c('Save is unconfirmed. Your draft is kept. Retry the same draft safely, or go back to check the group.'));
    } finally {
      if (account.current === uid) { busy.current = false; setSaving(false); }
    }
  };

  const backButton = <Button variant="ghost" accessibilityLabel={c('Back')} onPress={() => navigation.goBack()} style={{ alignSelf: 'flex-start' }}>{c('Back')}</Button>;
  if (loadError) return <ScreenShell edges={['top']}>{backButton}<Text>{currencyError?groupCurrencyUpdateCopy(language):c('Could not load group')}</Text><TouchableOpacity accessibilityRole="button" onPress={() => { void load(); }}><Text>{c('Retry')}</Text></TouchableOpacity></ScreenShell>;
  if (!group || owner.current !== scope) {
    return (
      <ScreenShell edges={['top']}>
        {backButton}
        <ActivityIndicator color={color.forest} style={{ marginTop: 40 }} />
      </ScreenShell>
    );
  }

  if (!group.currency) return <ScreenShell edges={['top']}>{backButton}<Text>{c('Recorded currency unknown')}</Text><Text>{c('The group creator must confirm the original currency before adding expenses or recording payments.')}</Text></ScreenShell>;
  if(!getCurrencyMetadata(group.currency))return <ScreenShell edges={['top']}>{backButton}<Text>{groupCurrencyUpdateCopy(language)}</Text></ScreenShell>;
  const previewAmount=parseLocalizedMoneyInput(amount,currencyMinorUnit(group.currency),language);
  const previewIds=[...included];
  const preview=previewAmount!==null&&previewAmount<=10_000_000&&included.size>0?splitMoneyEqually(previewAmount,included.size,currencyMinorUnit(group.currency)):[];
  return (
    <ScreenShell edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.header}>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={c('Cancel')} onPress={() => navigation.goBack()} style={{ minHeight: 48, minWidth: 48, justifyContent: 'center' }}>
            <Text style={styles.cancel}>{c("Cancel")}</Text>
          </TouchableOpacity>
          <Text style={styles.title}>{c('Add to {name}', {name: group.name})}</Text>
          <View style={{ width: 60 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <ErrorBanner message={error} />

          <View style={styles.amountRow}>
            <Text style={styles.rupee}>{group.currency} </Text>
            <TextInput
              style={styles.amount}
              accessibilityLabel={c('Amount')}
              editable={!locked}
              value={amount}
              onChangeText={setAmount}
              placeholder="0"
              placeholderTextColor={color.inkFaint}
              keyboardType={currencyMinorUnit(group.currency)===0?'number-pad':'decimal-pad'}
              returnKeyType="next"
            />
          </View>

          <Text style={styles.label}>{c('What was it for?')}</Text>
          <TextInput
            style={styles.input}
            accessibilityLabel={c('Description')}
            editable={!locked}
            maxLength={500}
            value={description}
            onChangeText={setDescription}
            placeholder={c('Hotel, dinner, cab…')}
            placeholderTextColor={color.inkFaint}
          />

          <Text style={styles.label}>{c('Split equally between')}</Text>
          {group.members.map((m) => {
            const checked = included.has(m.id);
            const isYou = m.id === user?.id;
            return (
              <TouchableOpacity
                key={m.id}
                style={styles.memberRow}
                activeOpacity={0.8}
                accessibilityRole="checkbox"
                accessibilityState={{checked, disabled: locked}}
                disabled={locked}
                onPress={() => toggleIncluded(m.id)}
              >
                <View style={[styles.checkbox, checked && styles.checkboxOn]}>
                  {checked && <Icon name="check-circle" size={14} color={color.cream} />}
                </View>
                <Text style={styles.memberName}>
                  {m.name}{isYou ? c(' (you)') : ''}
                </Text>
                {checked && preview.length>0 && (
                  <Text style={styles.share}>
                    {formatGroupAmount(preview[previewIds.indexOf(m.id)],group.currency,language)}
                  </Text>
                )}
              </TouchableOpacity>
            );
          })}

          <Button onPress={handleSave} loading={saving} fullWidth style={{ marginTop: 24 }}>
            {c(locked ? "Retry" : "Save")}</Button>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: color.cream },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 14,
    borderBottomWidth: 1, borderColor: color.line,
  },
  cancel: { fontSize: 15, color: color.inkSoft },
  title: { fontSize: 16, fontFamily: font.displayBold, color: color.ink, flex: 1, textAlign: 'center' },
  scroll: { padding: 20, paddingBottom: 40 },
  amountRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, marginVertical: 8,
  },
  rupee: { fontSize: 36, color: color.inkFaint, fontFamily: font.displayBold },
  amount: {
    fontSize: 48, fontFamily: font.displayBold, color: color.ink,
    minWidth: 100, textAlign: 'center',
  },
  label: {
    fontSize: 12, color: color.inkSoft, fontFamily: font.bodySemi,
    marginTop: 16, marginBottom: 8,
  },
  input: {
    backgroundColor: color.cream2, borderRadius: 10,
    borderWidth: 1, borderColor: color.line,
    paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 15, color: color.ink,
  },
  memberRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 12, paddingHorizontal: 12,
    backgroundColor: color.card, borderRadius: 10,
    borderWidth: 1, borderColor: color.line, marginBottom: 6,
  },
  checkbox: {
    width: 22, height: 22, borderRadius: 6,
    borderWidth: 2, borderColor: color.line,
    alignItems: 'center', justifyContent: 'center',
  },
  checkboxOn: { backgroundColor: color.forest, borderColor: color.forest },
  memberName: { flex: 1, fontSize: 14, color: color.ink, fontFamily: font.bodyMed },
  share: { fontSize: 13, color: color.inkSoft, fontFamily: font.bodySemi },
});
