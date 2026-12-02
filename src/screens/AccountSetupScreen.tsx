import React, { useRef, useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import ScreenShell from '../components/ScreenShell';
import CountryPicker from '../components/CountryPicker';
import LanguageControl from '../components/LanguageControl';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import ErrorBanner from '../components/ui/ErrorBanner';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../i18n/LanguageContext';
import { color, font } from '../theme/tokens';
import { supabase } from '../lib/supabase';
import { signInWithGoogle } from '../lib/socialAuth';
import { signInWithApple } from '../lib/appleAuth';
import { getProviderProfile } from '../api/auth';
import { deleteAccount } from '../api/account';
import { requestSessionRevision } from '../lib/requestSession';

export default function AccountSetupScreen() {
  const { user, completeOnboarding, logout } = useAuth();
  const { phrase } = useLanguage();
  const [name, setName] = useState(user?.name ?? '');
  const [country, setCountry] = useState('');
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const save = async () => {
    if (busy.current || !country || !name.trim()) return;
    busy.current = true;
    setSaving(true);
    setError('');
    const revision = requestSessionRevision();
    try { await completeOnboarding(name.trim(), country); }
    catch { if (revision === requestSessionRevision()) setError('Could not finish account setup. Please try again.'); }
    finally { busy.current = false; setSaving(false); }
  };
  const removeAccount = async () => {
    if (busy.current || !user?.id) return;
    busy.current = true; setDeleting(true); setError('');
    const revision = requestSessionRevision();
    const finish = () => { busy.current = false; setDeleting(false); };
    try {
      const { data, error: identityError } = await supabase.auth.getUser();
      if (identityError || data.user?.id !== user.id || revision !== requestSessionRevision()) throw new Error('Account changed');
      const methods = (['google', 'apple'] as const).filter(method => data.user?.identities?.some(identity => identity.provider === method));
      if (!methods.length) throw new Error('Provider unavailable');
      Alert.alert(phrase('Delete Account'), phrase('This will permanently delete your account and all your financial data. This action cannot be undone.'), [
        { text: phrase('Cancel'), style: 'cancel', onPress: finish },
        ...methods.map(method => ({ text: phrase(method === 'google' ? 'Confirm deletion with Google' : 'Confirm deletion with Apple'),
          style: 'destructive' as const, onPress: () => { void (async () => {
            try {
              const proof = method === 'google' ? await signInWithGoogle(user.id) : await signInWithApple(user.id);
              if (proof.cancelled) return;
              if (!proof.ok || !proof.reauthToken || revision !== requestSessionRevision()) throw new Error('Confirmation failed');
              await deleteAccount({ reauthToken: proof.reauthToken });
              await logout();
            } catch { if (revision === requestSessionRevision()) setError('Account deletion could not be confirmed. Sign in again with the same account before retrying.'); }
            finally { finish(); }
          })(); } })),
      ], { cancelable: false });
    } catch { setError('Could not confirm this sign-in method. Please try again.'); finish(); }
  };
  return <ScreenShell edges={['top', 'bottom']}><ScrollView contentContainerStyle={{ padding: 24, flexGrow: 1 }} keyboardShouldPersistTaps="handled">
    <LanguageControl />
    <Text style={{ fontFamily: font.displayBold, fontSize: 28, color: color.ink, marginVertical: 20 }}>{phrase('Set up your account')}</Text>
    <Text style={{ fontFamily: font.body, color: color.inkSoft, marginBottom: 20 }}>{phrase('Choose your country and account currency before adding money records. This does not convert existing amounts.')}</Text>
    <ErrorBanner message={phrase(error)} />
    <Input label={phrase('Name')} value={name} onChangeText={setName} maxLength={100} editable={!saving && !deleting} />
    <View pointerEvents={saving || deleting ? 'none' : 'auto'}><CountryPicker value={country} onChange={setCountry} /></View>
    <Text style={{ fontFamily: font.body, color: color.inkSoft, marginVertical: 20 }}>{phrase('Available account countries: India, United States, United Kingdom and Australia.')}</Text>
    <Button fullWidth onPress={save} loading={saving} disabled={!country || !name.trim() || saving || deleting}>{phrase('Continue')}</Button>
    <Button variant="ghost" fullWidth disabled={saving || deleting} onPress={logout}>{phrase('Sign out')}</Button>
    <Button variant="ghost" fullWidth disabled={saving || deleting} loading={deleting} onPress={removeAccount}>{phrase('Delete Account')}</Button>
  </ScrollView></ScreenShell>;
}

/** A cached profile from an older app cannot establish the new country contract. */
export function AccountServiceCheck() {
  const { refreshFromSession, logout } = useAuth();
  const { phrase } = useLanguage();
  const busy = useRef(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const retry = async () => {
    if (busy.current) return;
    busy.current = true; setChecking(true); setError('');
    const revision = requestSessionRevision();
    try {
      const user = await getProviderProfile();
      if (revision === requestSessionRevision()) await refreshFromSession(user);
    } catch { if (revision === requestSessionRevision()) setError('Could not finish account setup. Please try again.'); }
    finally { busy.current = false; setChecking(false); }
  };
  return <ScreenShell edges={['top', 'bottom']}><View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
    <Text style={{ fontFamily: font.displayBold, color: color.ink, fontSize: 24, marginBottom: 20 }}>{phrase('Set up your account')}</Text>
    <Text style={{ fontFamily: font.body, color: color.inkSoft, marginBottom: 20 }}>{phrase('Connect to Ari to finish updating your account.')}</Text>
    <ErrorBanner message={phrase(error)}/>
    <Button fullWidth loading={checking} disabled={checking} onPress={retry}>{phrase('Retry')}</Button>
    <Button fullWidth variant="ghost" disabled={checking} onPress={logout}>{phrase('Sign out')}</Button>
  </View></ScreenShell>;
}
