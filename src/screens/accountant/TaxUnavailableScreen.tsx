import React from 'react';
import { Text, View } from 'react-native';
import ScreenShell from '../../components/ScreenShell';
import { useLanguage } from '../../i18n/LanguageContext';
import { taxAvailabilityCopy } from '../../i18n/taxAvailabilityCopy';

export default function TaxUnavailableScreen() {
  const { language } = useLanguage();
  const copy = taxAvailabilityCopy(language);
  return <ScreenShell edges={['top']}><View style={{ padding: 24 }}>
    <Text accessibilityRole="header" style={{ fontSize: 22, fontWeight: '700' }}>{copy.title}</Text>
    <Text style={{ marginTop: 12 }}>{copy.body}</Text>
  </View></ScreenShell>;
}
