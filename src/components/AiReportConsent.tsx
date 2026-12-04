import React, { useEffect, useRef, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { getAiReportConsent, saveAiReportConsent } from '../api/aiReportConsent';
import { useAuth } from '../context/AuthContext';
import { useColors } from '../context/ThemeContext';
import { useLanguage } from '../i18n/LanguageContext';
import { getAiReportsCopy } from '../i18n/aiReportsCopy';
import { requestAccountId, requestSessionRevision } from '../lib/requestSession';
import Button from './ui/Button';

export default function AiReportConsent() {
  const { user } = useAuth(), owner = user?.id;
  const { language } = useLanguage(), copy = getAiReportsCopy(language), colors = useColors();
  const [saved, setSaved] = useState<{owner: string; enabled: boolean} | null>(null);
  const [busy, setBusy] = useState(true), [error, setError] = useState(false), [attempt, setAttempt] = useState(0);
  const generation = useRef(0), mounted = useRef(false), operation = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    let active = true;
    const current = ++generation.current, revision = requestSessionRevision();
    if (!owner) return;
    setBusy(true); setError(false);
    const valid = () => active && mounted.current && generation.current === current && requestAccountId() === owner && requestSessionRevision() === revision;
    getAiReportConsent().then(value => {
      if (valid()) setSaved({owner, enabled:value.enabled});
    }).catch(() => { if (valid()) setError(true); }).finally(() => { if (valid()) setBusy(false); });
    return () => { active = false; };
  }, [owner, attempt]);
  const known = !!owner && saved?.owner === owner;
  const enabled = known && saved.enabled;
  const change = async () => {
    if (!owner || !known || busy || operation.current) return;
    operation.current = true;
    const current = ++generation.current, revision = requestSessionRevision();
    const valid = () => mounted.current && generation.current === current && requestAccountId() === owner && requestSessionRevision() === revision;
    setBusy(true); setError(false);
    try {
      if (!enabled) {
        const allowed = await new Promise<boolean>(resolve => Alert.alert(copy.title, copy.notice, [
          {text:copy.cancel, style:'cancel', onPress:()=>resolve(false)},
          {text:copy.allow, onPress:()=>resolve(true)},
        ], {cancelable:true, onDismiss:()=>resolve(false)}));
        if (!allowed || !valid()) return;
      }
      if (!valid()) return;
      const result = await saveAiReportConsent(!enabled);
      if (valid()) setSaved({owner, enabled:result.enabled});
    } catch { if (valid()) setError(true); }
    finally { operation.current = false; if (valid()) setBusy(false); }
  };
  if (!owner) return null;
  return <View style={{padding:16, gap:12}}>
    <Text accessibilityRole="header" style={{color:colors.ink, fontWeight:'700'}}>{copy.title}</Text>
    <Text style={{color:colors.inkSoft}}>{copy.help}</Text>
    <Text accessibilityRole={!known && error ? 'alert' : undefined} style={{color:colors.ink}}>{known ? (enabled ? copy.on : copy.off) : (error ? copy.error : copy.loading)}</Text>
    <Button variant="secondary" disabled={busy || !known} loading={busy} accessibilityLabel={enabled ? copy.disable : copy.enable} onPress={()=>{void change();}}>{enabled ? copy.disable : copy.enable}</Button>
    {error && <View>{known && <Text accessibilityRole="alert" style={{color:colors.inkSoft}}>{copy.error}</Text>}<Button variant="ghost" disabled={busy} onPress={()=>setAttempt(value=>value+1)}>{copy.retry}</Button></View>}
  </View>;
}
