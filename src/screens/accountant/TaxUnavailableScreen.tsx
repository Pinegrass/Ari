import React from 'react';
import { Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import ScreenShell from '../../components/ScreenShell';
import Button from '../../components/ui/Button';
import { useLanguage } from '../../i18n/LanguageContext';
import { taxAvailabilityCopy } from '../../i18n/taxAvailabilityCopy';

export default function TaxUnavailableScreen() {
  const { language, phrase } = useLanguage();
  const navigation = useNavigation();
  const copy = taxAvailabilityCopy(language);
  return <ScreenShell edges={['top']}>
    <Button variant="ghost" accessibilityLabel={phrase('Go back')} onPress={() => navigation.goBack()} style={{ alignSelf: 'flex-start' }}>{phrase('Go back')}</Button>
    <View style={{ padding: 24 }}>
    <Text accessibilityRole="header" style={{ fontSize: 22, fontWeight: '700' }}>{copy.title}</Text>
    <Text style={{ marginTop: 12 }}>{copy.body}</Text>
  </View></ScreenShell>;
}
