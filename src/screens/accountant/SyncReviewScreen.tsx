import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import ScreenShell from '../../components/ScreenShell';
import Button from '../../components/ui/Button';
import { useLanguage } from '../../i18n/LanguageContext';
import { usePrivacy } from '../../context/PrivacyContext';
import { color, font } from '../../theme/tokens';
import { localStore, type LocalTxn } from '../../lib/localStore';
import { ledgerStorage, type LegacyRecoveryStatus } from '../../lib/ledgerStorage';
import { flushPending } from '../../lib/syncEngine';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { getMe } from '../../api/auth';
import { requestAccountId, requestSessionRevision } from '../../lib/requestSession';
import { buildLegacyRecoveryCsv, saveOrShareFile } from '../../utils/exportFiles';

function describe(amount: number, date: string, category: string | null, format: (amount: number) => string) {
  return `${format(amount)} · ${date} · ${category ?? 'uncategorized'}`;
}

export default function SyncReviewScreen() {
  const navigation = useNavigation();
  const { phrase } = useLanguage();
  const { formatAmount } = usePrivacy();
  const [loading, setLoading] = useState(true);
  const { fetchTransactions } = useData();
  const { user } = useAuth();
  const userId = user?.id;
  const [rows, setRows] = useState<LocalTxn[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [recovery, setRecovery] = useState<LegacyRecoveryStatus | null>(null);
  const [recoveryError, setRecoveryError] = useState('');
  const loadEpoch = useRef(0);
  const visibleAccount = useRef<string | null>(null);

  const load = useCallback(async () => {
    const epoch = ++loadEpoch.current;
    const session = requestSessionRevision();
    const account = requestAccountId();
    const active = () => epoch === loadEpoch.current && session === requestSessionRevision()
      && account === requestAccountId() && account === userId;
    if (visibleAccount.current !== account) {
      setRows([]);
      setRecovery(null);
      visibleAccount.current = account;
    }
    if (!userId || account !== userId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const pending = await localStore.getPending();
      if (!active()) return;
      setRows(pending.filter(row => row.conflict || row.syncStatus === 'failed'));
      setError('');
    } catch {
      if (active()) setError('Saved transaction data needs recovery before sync review.');
    }
    if (userId && userId === requestAccountId()) {
      try {
        const status = await ledgerStorage.inspectLegacy(userId);
        if (!active()) return;
        setRecovery(status);
        setRecoveryError('');
      } catch {
        if (active()) setRecoveryError('Older saved entries could not be read. Keep this device and contact support.');
      }
    } else {
      setRecovery(null);
    }
    if (active()) setLoading(false);
  }, [userId]);
  useFocusEffect(useCallback(() => {
    void load();
    return () => { loadEpoch.current++; };
  }, [load]));

  const verifiedAccount = async (): Promise<string> => {
    const account = user?.id;
    const session = requestSessionRevision();
    if (!account || account !== requestAccountId()) throw new Error('Account unavailable');
    const me = await getMe();
    if (me.id !== account || requestAccountId() !== account
        || requestSessionRevision() !== session) throw new Error('Account changed');
    return account;
  };

  const recoverOwned = () => {
    Alert.alert(phrase("Recover account-linked entries?"), phrase("Only entries tied to this signed-in account will be restored. Other older entries stay on this device for separate review."), [
        { text: phrase('Cancel'), style: 'cancel' },
        { text: phrase('Recover'), onPress: () => {
          setBusy(true);
          void verifiedAccount()
            .then(account => localStore.recoverOwnedLegacy(account))
            .then(count => {
              Alert.alert(phrase("Recovery saved"), `${count} ${phrase('account-linked entries were saved locally. Sync may resume automatically when connected.')}`);
              return load();
            })
            .catch(() => setRecoveryError('Recovery could not finish. Original older data is still on this device.'))
            .finally(() => setBusy(false));
        } },
      ]);
  };

  const exportOwned = () => {
    Alert.alert(phrase("Export older entries?"), phrase("This creates an unencrypted file containing only entries linked to your account. Choose a private destination and delete unwanted copies."), [
        { text: phrase('Cancel'), style: 'cancel' },
        { text: phrase('Export'), onPress: () => {
          setBusy(true);
          void verifiedAccount()
            .then(async account => {
              const session = requestSessionRevision();
              const owned = await ledgerStorage.ownedLegacyRows<LocalTxn>(account);
              if (requestAccountId() !== account || requestSessionRevision() !== session) {
                throw new Error('Account changed');
              }
              if (!owned.length) throw new Error('No account-linked rows');
              return saveOrShareFile(`ari-legacy-recovery-${new Date().toISOString().slice(0, 10)}.csv`,
                buildLegacyRecoveryCsv(owned), 'text/csv');
            })
            .then(outcome => {
              if (outcome !== 'cancelled') Alert.alert(phrase("Export ready"), phrase("Keep the recovery file private. Original saved entries remain on this device."));
            })
            .catch(() => setRecoveryError('Export could not finish. Original older data is still on this device.'))
            .finally(() => setBusy(false));
        } },
      ]);
  };

  const choose = (row: LocalTxn, choice: 'reapply' | 'discard') => {
    const title = choice === 'reapply' ? 'Reapply your version?' : 'Use the server version?';
    const explanation = choice === 'reapply'
      ? 'Your local amount, date and category will replace the current server values.'
      : 'Your local correction will be discarded. The server values will remain.';
    Alert.alert(phrase(title), phrase(explanation), [
      { text: phrase('Cancel'), style: 'cancel' },
      { text: phrase('Continue'), onPress: () => {
        setBusy(true);
        void verifiedAccount()
          .then(() => localStore.resolveConflict(row.id, choice))
          .then(() => flushPending())
          .then(() => fetchTransactions())
          .then(load)
          .catch(() => setError('Could not finish this review. Your saved work is still available.'))
          .finally(() => setBusy(false));
      } },
    ]);
  };

  const accountVisible = !!userId && visibleAccount.current === userId && requestAccountId() === userId;
  const visibleRows = accountVisible ? rows : [];

  return <ScreenShell edges={['top']}>
    <Button variant="ghost" accessibilityLabel={phrase('Go back')} onPress={() => navigation.goBack()} style={{ alignSelf: 'flex-start' }}>
      {phrase('Go back')}
    </Button>
    <ScrollView contentContainerStyle={{ padding: 20, gap: 12 }}>
      {loading ? <ActivityIndicator accessibilityLabel={phrase('Loading saved entries')} /> : null}
      <Text style={{ fontFamily: font.bodySemi, fontSize: 22, color: color.ink }}>{phrase("Sync review")}</Text>
      <Text style={{ color: color.inkSoft }}>{phrase("Review conflicting changes before choosing which version to keep.")}</Text>
      {accountVisible && recovery && recovery.owned + recovery.unresolved > 0 ? <View style={{ padding: 16, borderWidth: 1, borderColor: color.line, borderRadius: 16, gap: 8, backgroundColor: color.card }}>
        <Text style={{ fontFamily: font.bodySemi, color: color.ink }}>{phrase("Older saved entries")}</Text>
        <Text style={{ color: color.ink }}>{recovery.owned} {phrase('linked to this account')}; {recovery.unresolved} {phrase('need separate ownership review.')}</Text>
        {recovery.unresolved > 0 ? <>
          <Text style={{ color: color.clay }}>{phrase("Unlinked entries stay on this device. Sign in to their original account if known. Do not reinstall or clear app data.")}</Text>
          <TouchableOpacity style={{ minHeight: 44, justifyContent: 'center' }} accessibilityRole="button" onPress={() => {
            void Linking.openURL('mailto:dev@pinegrass.in?subject=Legacy%20transaction%20recovery')
              .catch(() => setRecoveryError('Could not open email. Contact dev@pinegrass.in directly.'));
          }}>
            <Text style={{ color: color.forest }}>{phrase("Contact support about unlinked entries")}</Text>
          </TouchableOpacity>
        </> : null}
        {recovery.owned > 0 ? <>
          <TouchableOpacity style={{ minHeight: 44, justifyContent: 'center' }} disabled={busy} accessibilityRole="button" onPress={recoverOwned}>
            <Text style={{ color: color.forest, fontFamily: font.bodySemi }}>{phrase("Recover my linked entries")}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={{ minHeight: 44, justifyContent: 'center' }} disabled={busy} accessibilityRole="button" onPress={exportOwned}>
            <Text style={{ color: color.forest }}>{phrase("Export my linked entries")}</Text>
          </TouchableOpacity>
        </> : null}
      </View> : null}
      {accountVisible && recoveryError ? <Text accessibilityRole="alert" style={{ color: color.clay }}>{phrase(recoveryError)}</Text> : null}
      {accountVisible && error ? <Text accessibilityRole="alert" style={{ color: color.clay }}>{phrase(error)}</Text> : null}
      {accountVisible && !loading && !error && visibleRows.length === 0 ? <Text style={{ color: color.inkSoft }}>{phrase("No entries need review.")}</Text> : null}
      {visibleRows.map(row => <View key={row.id} style={{ padding: 16, borderWidth: 1, borderColor: color.line, borderRadius: 16, gap: 8, backgroundColor: color.card }}>
        <Text style={{ fontFamily: font.bodySemi, color: color.ink }}>{row.description || phrase('Transaction')}</Text>
        <Text style={{ color: color.ink }}>{phrase('Your saved version')}: {describe(row.amount, row.date, row.category, formatAmount)}</Text>
        {row.conflict ? <>
          <Text style={{ color: color.ink }}>{phrase('Server version')}: {describe(row.conflict.amount, row.conflict.date, row.conflict.category, formatAmount)}</Text>
          <TouchableOpacity style={{ minHeight: 44, justifyContent: 'center' }} disabled={busy} accessibilityRole="button" onPress={() => choose(row, 'reapply')}>
            <Text style={{ color: color.forest, fontFamily: font.bodySemi }}>{phrase("Reapply my version")}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={{ minHeight: 44, justifyContent: 'center' }} disabled={busy} accessibilityRole="button" onPress={() => choose(row, 'discard')}>
            <Text style={{ color: color.inkSoft }}>{phrase("Use server version")}</Text>
          </TouchableOpacity>
        </> : <Text style={{ color: color.clay }}>{phrase(row.lastError || 'This entry could not sync. Edit it before retrying.')}</Text>}
      </View>)}
    </ScrollView>
  </ScreenShell>;
}
