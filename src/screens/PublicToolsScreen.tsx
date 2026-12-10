import React, {useCallback, useEffect, useState} from 'react';
import {Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import type {StackScreenProps} from '@react-navigation/stack';
import ScreenShell from '../components/ScreenShell';
import LanguageControl from '../components/LanguageControl';
import CurrencyPicker from '../components/CurrencyPicker';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import {useLanguage} from '../i18n/LanguageContext';
import {publicToolsCopy} from '../i18n/publicToolsCopy';
import type {AuthStackParamList} from '../navigation/navigationTypes';
import {color, font} from '../theme/tokens';
import {CURRENCIES, currencyMinorUnit} from '../utils/globalLocales';
import {calculatePublicTool, emptyToolFields, type PublicTool, type PublicToolFields, type PublicToolResult} from '../utils/publicMoneyTools';

const currencies = Object.keys(CURRENCIES).sort();
type Props = StackScreenProps<AuthStackParamList, 'PublicTools'>;

/** Public tools have no auth, API, analytics or persistent financial-state dependency. */
export default function PublicToolsScreen({navigation}: Props) {
  const {language} = useLanguage();
  const copy = publicToolsCopy(language);
  const [currency, setCurrency] = useState('USD');
  const [tool, setTool] = useState<PublicTool>('budget');
  const [fields, setFields] = useState(emptyToolFields);
  const [result, setResult] = useState<PublicToolResult | null>(null);
  const [invalid, setInvalid] = useState(false);
  const clear = useCallback(() => {Keyboard.dismiss(); setFields(emptyToolFields()); setResult(null); setInvalid(false);}, []);
  useEffect(() => navigation.addListener('blur', clear), [navigation, clear]);
  const money = (amount: number) => new Intl.NumberFormat(language, {
    style:'currency', currency, currencyDisplay:'code', minimumFractionDigits:currencyMinorUnit(currency), maximumFractionDigits:currencyMinorUnit(currency),
  }).format(amount);
  const labels: Record<PublicTool, string> = {budget:copy.budget, savings:copy.savings, split:copy.split};
  const visibleFields: [keyof PublicToolFields, string][] = tool === 'budget'
    ? [['income',copy.income],['expenses',copy.expenses]]
    : tool === 'savings' ? [['target',copy.target],['saved',copy.saved],['monthly',copy.monthly]]
    : [['total',copy.total],['people',copy.people]];
  const calculate = () => {
    Keyboard.dismiss();
    const next = calculatePublicTool(tool, fields, currency, language);
    setResult(next); setInvalid(next === null);
  };
  return <ScreenShell>
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <Button variant="ghost" onPress={() => {clear(); navigation.goBack();}} accessibilityLabel={copy.back}>{copy.back}</Button>
        <Text accessibilityRole="header" style={styles.title}>{copy.title}</Text>
        <Text style={styles.body}>{copy.intro}</Text>
        <LanguageControl />
        <Text style={styles.help}>{copy.privacy}</Text>
        <CurrencyPicker label={copy.currency} chooseLabel={copy.chooseCurrency} currencies={currencies} value={currency} onChange={value => {if(value !== currency){clear(); setCurrency(value);}}}/>
        <View style={styles.tools}>
          {(['budget','savings','split'] as const).map(value => <TouchableOpacity key={value} accessibilityRole="button"
            testID={`public-tool-${value}`} accessibilityLabel={labels[value]} accessibilityState={{selected:tool === value}}
            style={[styles.tool,tool === value && styles.selectedTool]}
            onPress={() => {setTool(value); setResult(null); setInvalid(false);}}>
            <Text style={[styles.toolText,tool === value && styles.selectedText]}>{labels[value]}</Text>
          </TouchableOpacity>)}
        </View>
        <View style={styles.card}>
          <Text accessibilityRole="header" style={styles.section}>{labels[tool]}</Text>
          {visibleFields.map(([key,label]) => <Input key={key} testID={`public-input-${key}`} label={`${label}${key === 'people' ? '' : ` (${currency})`}`}
            value={fields[key]} keyboardType={key === 'people' ? 'number-pad' : 'decimal-pad'} maxLength={24}
            onChangeText={value => {setFields(previous => ({...previous,[key]:value})); setResult(null); setInvalid(false);}}/>)}
          {invalid && <Text accessibilityRole="alert" style={styles.error}>{copy.invalid}</Text>}
          <Button onPress={calculate}>{copy.calculate}</Button>
          {result && <View accessibilityLiveRegion="polite" style={styles.result}>
            <Text style={styles.section}>{result.kind === 'budget' ? copy.difference : result.kind === 'savings' ? copy.months : copy.shares}</Text>
            <Text testID="public-tools-result" style={styles.resultText}>{result.kind === 'budget' ? money(result.amount)
              : result.kind === 'savings' ? result.months === 0 ? copy.reached : new Intl.NumberFormat(language).format(result.months)
              : result.shares.map(share => `${money(share.amount)} × ${new Intl.NumberFormat(language).format(share.count)}`).join(' + ')}</Text>
          </View>}
          <Button variant="ghost" onPress={clear}>{copy.clear}</Button>
          <Text style={styles.help}>{copy.limits}</Text>
        </View>
        <View style={styles.card}>
          <Text accessibilityRole="header" style={styles.section}>{copy.account}</Text>
          <Text style={styles.body}>{copy.accountHelp}</Text>
          <Button variant="secondary" onPress={() => {clear(); navigation.navigate('Login');}}>{copy.signIn}</Button>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  </ScreenShell>;
}

const styles = StyleSheet.create({
  fill:{flex:1}, content:{padding:20,gap:16,paddingBottom:32},
  title:{fontFamily:font.displayBold,fontSize:30,color:color.ink,textAlign:'auto'},
  body:{fontFamily:font.body,fontSize:15,color:color.ink,lineHeight:22,textAlign:'auto'},
  help:{fontFamily:font.body,fontSize:13,color:color.inkSoft,lineHeight:20,textAlign:'auto'},
  tools:{flexDirection:'row',flexWrap:'wrap',gap:8},
  tool:{padding:12,minHeight:48,borderRadius:12,borderWidth:1,borderColor:color.line,justifyContent:'center'},
  selectedTool:{backgroundColor:color.forest,borderColor:color.forest}, toolText:{fontFamily:font.bodySemi,color:color.ink,fontSize:13}, selectedText:{color:color.cream},
  card:{backgroundColor:color.card,borderWidth:1,borderColor:color.line,borderRadius:18,padding:20,gap:16},
  section:{fontFamily:font.bodySemi,fontSize:17,color:color.ink,textAlign:'auto'},
  error:{fontFamily:font.body,color:color.clay,fontSize:14}, result:{paddingVertical:16,gap:10},
  resultText:{fontFamily:font.displaySemi,fontSize:26,color:color.forest,textAlign:'auto'},
});
