import React, { useEffect, useRef, useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import ScreenShell from '../components/ScreenShell';
import CountryPicker from '../components/CountryPicker';
import CurrencyPicker from '../components/CurrencyPicker';
import {getCalendars} from 'expo-localization';
import {getCountryMetadata,isSupportedMoneyProfile} from '../utils/globalLocales';
import {validReportTimezone} from '../utils/moneyProfile';
import {getWorldwideCopy} from '../i18n/worldwideCopy';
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
import { requestAccountId, requestSessionRevision } from '../lib/requestSession';
import {readAccountSetupDraft,writeAccountSetupDraft,eraseDeletedAccountSetupDraft,type AccountSetupDraft} from '../lib/accountSetupDraft';

export default function AccountSetupScreen(){
  const {user}=useAuth();
  return <AccountSetupForm key={user?.id??'unverified'}/>;
}
function AccountSetupForm() {
  const { user, completeOnboarding, logout } = useAuth();
  const { phrase,language } = useLanguage(),copy=getWorldwideCopy(language);
  const [name, setName] = useState(user?.name ?? '');
  const [country, setCountry] = useState('');
  const [currency,setCurrency]=useState('');
  const [availableCountries,setAvailableCountries]=useState<string[]|null>(null),[catalogAttempt,setCatalogAttempt]=useState(0);
  const [deviceTimezone]=useState(()=>{
    try { const zone=getCalendars()?.[0]?.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone; return validReportTimezone(zone)?zone:null; } catch { return null; }
  });
  const [timezone,setTimezone]=useState<string|null>(deviceTimezone);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const owner=user?.countrySetupRequired===true&&user.id===requestAccountId()?user.id:null;
  const [draftAttempt,setDraftAttempt]=useState(0);
  const [draftOwner,setDraftOwner]=useState<string|null>(null);
  const [draftSaving,setDraftSaving]=useState(false),[draftFailed,setDraftFailed]=useState(false);
  const draftBusy=useRef(false),restoredOwner=useRef<string|null>(null);
  const hydrated=!!owner&&draftOwner===owner;
  const editable=hydrated&&!draftSaving&&!saving&&!deleting;
  useEffect(()=>{
    if(!owner){setDraftOwner(null);return;}
    if(restoredOwner.current===owner||availableCountries===null)return;
    let cancelled=false;
    const revision=requestSessionRevision();
    const current=()=>!cancelled&&owner===requestAccountId()&&revision===requestSessionRevision();
    void readAccountSetupDraft(owner,availableCountries,current).then(draft=>{
      if(!current())return;
      if(draft){setCountry(draft.country);setCurrency(draft.currency);setTimezone(draft.timezone);}
      restoredOwner.current=owner;setDraftOwner(owner);
    }).catch(()=>{if(current()){setDraftFailed(true);setError('Could not save changes. Please try again.');}});
    return()=>{cancelled=true;};
  },[owner,availableCountries,draftAttempt]);
  const persistDraft=async(draft:AccountSetupDraft)=>{
    if(!owner||!hydrated||draftBusy.current||busy.current)return;
    const revision=requestSessionRevision();
    const current=()=>owner===requestAccountId()&&revision===requestSessionRevision();
    draftBusy.current=true;setDraftSaving(true);setDraftFailed(false);
    setCountry(draft.country);setCurrency(draft.currency);setTimezone(draft.timezone);
    try{await writeAccountSetupDraft(owner,draft,availableCountries??[],current);if(current())setError('');}
    catch{if(current()){setDraftFailed(true);setError('Could not save changes. Please try again.');}}
    finally{if(current()){draftBusy.current=false;setDraftSaving(false);}}
  };
  const save = async () => {
    if (!owner || owner!==requestAccountId() || !editable || draftFailed || draftBusy.current || busy.current || !name.trim() || !availableCountries?.includes(country) || !isSupportedMoneyProfile(country,currency) || !validReportTimezone(timezone)) return;
    busy.current = true;
    setSaving(true);
    setError('');
    const revision = requestSessionRevision();
    try { await completeOnboarding(name.trim(), country, currency, timezone); if(owner)await eraseDeletedAccountSetupDraft(owner).catch(()=>{}); }
    catch { if (revision === requestSessionRevision()) {setError('Could not finish account setup. Please try again.');setAvailableCountries(null);setCatalogAttempt(value=>value+1);} }
    finally { busy.current = false; setSaving(false); }
  };
  const removeAccount = async () => {
    if (draftBusy.current || busy.current || !user?.id) return;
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
    {!draftSaving&&!saving&&!deleting&&!draftFailed&&<LanguageControl />}
    <Text style={{ fontFamily: font.displayBold, fontSize: 28, color: color.ink, marginVertical: 20 }}>{phrase('Set up your account')}</Text>
    <Text style={{ fontFamily: font.body, color: color.inkSoft, marginBottom: 20 }}>{phrase('Choose your country and account currency before adding money records. This does not convert existing amounts.')}</Text>
    <ErrorBanner message={error==='Could not save changes. Please try again.'?copy.draftSaveFailed:phrase(error)} />
    <Input label={phrase('Name')} value={name} onChangeText={setName} maxLength={100} editable={editable} />
    <View pointerEvents={draftSaving||saving||deleting?'none':'auto'} accessibilityElementsHidden={draftSaving||saving||deleting} importantForAccessibility={draftSaving||saving||deleting?'no-hide-descendants':'auto'}>
      <CountryPicker value={country} refreshKey={catalogAttempt} onAvailabilityChange={setAvailableCountries} onChange={code=>{if(editable)void persistDraft({country:code,currency:getCountryMetadata(code)?.currency??'',timezone});}} />
      <CurrencyPicker country={country} value={currency} onChange={value=>{if(editable)void persistDraft({country,currency:value,timezone});}}/>
    </View>
    <Text style={{fontFamily:font.body,color:color.inkSoft,marginVertical:12}}>{copy.currencyHelp}</Text>
    <Text accessibilityRole="header" style={{fontFamily:font.bodySemi,color:color.ink}}>{copy.timezone}</Text>
    <Text style={{fontFamily:font.body,color:color.ink,marginVertical:8}}>{timezone??copy.confirmUtc}</Text>
    <Text style={{fontFamily:font.body,color:color.inkSoft,marginBottom:12}}>{copy.timezoneHelp}</Text>
    {deviceTimezone&&<Button variant="secondary" fullWidth disabled={!editable} accessibilityState={{selected:timezone===deviceTimezone}} onPress={()=>void persistDraft({country,currency,timezone:deviceTimezone})}>{copy.deviceTimezone}</Button>}
    {deviceTimezone!=='UTC'&&<Button variant="ghost" fullWidth disabled={!editable} accessibilityState={{selected:timezone==='UTC'}} onPress={()=>void persistDraft({country,currency,timezone:'UTC'})}>{copy.utc}</Button>}
    {draftFailed&&<Button variant="secondary" fullWidth disabled={draftSaving} onPress={()=>{if(hydrated)void persistDraft({country,currency,timezone});else setDraftAttempt(value=>value+1);}}>{phrase('Retry')}</Button>}
    <Button fullWidth onPress={save} loading={saving||draftSaving} disabled={!editable || draftFailed || !availableCountries?.includes(country) || !isSupportedMoneyProfile(country,currency) || !validReportTimezone(timezone) || !name.trim() || saving || deleting}>{phrase('Continue')}</Button>
    <Button variant="ghost" fullWidth disabled={saving || deleting || draftSaving} onPress={logout}>{phrase('Sign out')}</Button>
    <Button variant="ghost" fullWidth disabled={saving || deleting || draftSaving} loading={deleting} onPress={removeAccount}>{phrase('Delete Account')}</Button>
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
