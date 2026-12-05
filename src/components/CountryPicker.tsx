import { useLanguage } from '../i18n/LanguageContext';
import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, Modal, FlatList,
  StyleSheet, ActivityIndicator, TextInput, KeyboardAvoidingView, Keyboard, Platform,
} from 'react-native';
import Icon from './ui/Icon';
import { color, font } from '../theme/tokens';
import * as localesApi from '../api/locales';
import {countryDisplayName,getCountryMetadata,type CountryMetadata} from '../utils/globalLocales';
import {getWorldwideCopy} from '../i18n/worldwideCopy';

interface Props {
  value: string;          // current country code
  onChange: (code: string) => void;
  /** Optional: show only a compact flag+code pill instead of full name */
  compact?: boolean;
  onAvailabilityChange?:(countries:string[]|null)=>void;
  refreshKey?:number;
}

export default function CountryPicker({ value, onChange, compact,onAvailabilityChange,refreshKey }: Props) {
  const { phrase, language } = useLanguage();
  const [visible, setVisible] = useState(false);
  const [locales, setLocales] = useState<CountryMetadata[]>([]);
  const [loading,setLoading]=useState(true),[error,setError]=useState(false),[attempt,setAttempt]=useState(0);
  const retry=()=>{setLoading(true);setError(false);onAvailabilityChange?.(null);setAttempt(value=>value+1);};

  useEffect(() => {
    let active=true;
    onAvailabilityChange?.(null);
    localesApi.getSupportedLocales().then((supported) => {
      if(active){setLocales(supported);onAvailabilityChange?.(supported.map(country=>country.code));setError(false);}
    }).catch(() => {
      if(active){setError(true);onAvailabilityChange?.(null);}
    }).finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  }, [attempt,refreshKey,onAvailabilityChange]);

  const current = getCountryMetadata(value);
  const name=value?countryDisplayName(value,language??'en'):phrase('Select your country');

  if (compact) {
    return (
      <>
        <TouchableOpacity
          accessibilityRole="button" accessibilityLabel={phrase("Select your country")}
          style={styles.compactPill}
          onPress={() => setVisible(true)}
          activeOpacity={0.7}
        >
          <Text style={styles.compactText}>
            {name}{current?.currency?` (${current.currency})`:''}
          </Text>
          <Icon name="chevron-down" size={14} color={color.inkFaint} />
        </TouchableOpacity>
        <CountryModal
          visible={visible}
          loading={loading} error={error} onRetry={retry}
          locales={locales}
          selected={value}
          onSelect={(c) => { onChange(c); setVisible(false); }}
          onClose={() => setVisible(false)}
        />
      </>
    );
  }

  return (
    <>
      <TouchableOpacity
        accessibilityRole="button" accessibilityLabel={phrase("Select your country")}
        style={styles.fullPicker}
        onPress={() => setVisible(true)}
        activeOpacity={0.7}
      >
        <Text style={styles.fullLabel}>{phrase("Country")}</Text>
        <View style={styles.fullRow}>
          <Text style={styles.fullValue}>{name}</Text>
          {!!current?.currency && <Text style={styles.fullCurrency}>
            {current.currency}
          </Text>}
          <Icon name="chevron-down" size={16} color={color.inkFaint} />
        </View>
      </TouchableOpacity>
      <CountryModal
        visible={visible}
        loading={loading} error={error} onRetry={retry}
        locales={locales}
        selected={value}
        onSelect={(c) => { onChange(c); setVisible(false); }}
        onClose={() => setVisible(false)}
      />
    </>
  );
}

function CountryModal({
  visible, locales, selected, onSelect, onClose, loading,error,onRetry,
}: {
  visible: boolean;
  locales: CountryMetadata[];
  loading:boolean;error:boolean;onRetry:()=>void;
  selected: string;
  onSelect: (code: string) => void;
  onClose: () => void;
}) {
  const { phrase,language } = useLanguage(),copy=getWorldwideCopy(language);
  const [query,setQuery]=useState('');
  const close=()=>{Keyboard.dismiss();setQuery('');onClose();};
  const select=(code:string)=>{Keyboard.dismiss();setQuery('');onSelect(code);};
  const results=locales.filter(country=>(country.code+' '+country.name+' '+countryDisplayName(country.code,language??'en')).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={close}>
      <KeyboardAvoidingView testID="country-picker-keyboard" style={styles.overlay} behavior={Platform.OS==='ios'?'padding':'height'}>
        <View testID="country-picker-sheet" style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>{phrase("Select your country")}</Text>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={phrase("Close")} onPress={close} style={styles.closeBtn}>
              <Icon name="x" size={20} color={color.inkFaint} />
            </TouchableOpacity>
          </View>

          <TextInput accessibilityLabel={copy.searchCountries} placeholder={copy.searchCountries} value={query} onChangeText={setQuery} autoCapitalize="none" returnKeyType="done" onSubmitEditing={Keyboard.dismiss} style={{margin:12,borderWidth:1,borderColor:color.line,borderRadius:8,padding:12,color:color.ink}}/>
          {loading ? (
            <ActivityIndicator style={{ marginTop: 40 }} color={color.forest} />
          ) : error ? (<View style={{padding:16}}><Text accessibilityRole="alert">{copy.countriesUnavailable}</Text><TouchableOpacity accessibilityRole="button" onPress={onRetry}><Text>{copy.retry}</Text></TouchableOpacity></View>
          ) : (
            <FlatList
              style={styles.list}
              data={results}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              ListEmptyComponent={<Text style={{padding:16}}>{copy.noResults}</Text>}
              keyExtractor={(l) => l.code}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.countryRow,
                    item.code === selected && styles.countryRowActive,
                  ]}
                  accessibilityRole="radio" accessibilityState={{ selected: item.code === selected }}
                  onPress={() => select(item.code)}
                  activeOpacity={0.7}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.countryName}>{countryDisplayName(item.code,language??'en')}</Text>
                    <Text style={styles.countryMeta}>
                      {item.currencies.length?item.currencies.join(' / '):copy.chooseCurrency}
                    </Text>
                  </View>
                  {item.code === selected && (
                    <Icon name="check-circle" size={20} color={color.forest} />
                  )}
                </TouchableOpacity>
              )}
              contentContainerStyle={styles.listContent}
            />
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  compactPill: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: color.cream2, borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 6,
    borderWidth: 1, borderColor: color.line,
  },
  compactText: { fontSize: 13, fontFamily: font.bodySemi, color: color.ink },

  fullPicker: {
    backgroundColor: color.card, borderRadius: 14,
    padding: 14, borderWidth: 1, borderColor: color.line,
  },
  fullLabel: { fontSize: 12, fontFamily: font.body, color: color.inkSoft, marginBottom: 6 },
  fullRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
  },
  fullValue: { fontSize: 16, fontFamily: font.bodySemi, color: color.ink, flex: 1 },
  fullCurrency: { fontSize: 13, color: color.inkFaint, fontFamily: font.body },

  overlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: color.card,
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    // Size against the keyboard-reduced container; a fixed minimum pushes
    // the search/results beneath the IME on smaller Android modal windows.
    height: '75%', maxHeight: '100%', minHeight: 0, flexShrink: 1,
  },
  sheetHeader: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 16,
    borderBottomWidth: 1, borderColor: color.line,
  },
  sheetTitle: { fontSize: 17, fontFamily: font.bodyBold, color: color.ink, flex: 1 },
  closeBtn: { minHeight:44,minWidth:44,alignItems:'center',justifyContent:'center' },
  list: { flex:1,minHeight:0 },
  listContent: { paddingHorizontal: 12, paddingBottom: 24 },
  countryRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 14, paddingHorizontal: 12,
    borderRadius: 12, marginTop: 4,
  },
  countryRowActive: {
    backgroundColor: color.cream2,
  },
  countryName: { fontSize: 15, fontFamily: font.bodySemi, color: color.ink },
  countryMeta: { fontSize: 12, color: color.inkFaint, marginTop: 2, fontFamily: font.body },
});
