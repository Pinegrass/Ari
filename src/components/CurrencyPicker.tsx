import React,{useState} from 'react';
import {FlatList,Modal,StyleSheet,Text,TextInput,TouchableOpacity,View} from 'react-native';
import {useLanguage} from '../i18n/LanguageContext';
import {getWorldwideCopy} from '../i18n/worldwideCopy';
import {currenciesForCountry,currencyDisplayName,currencyMinorUnit,getCurrencyMetadata} from '../utils/globalLocales';
import {color,font} from '../theme/tokens';

export default function CurrencyPicker({country='',currencies,value,onChange,disabled=false,label,chooseLabel}:{country?:string;currencies?:readonly string[];value:string;onChange:(currency:string)=>void;disabled?:boolean;label?:string;chooseLabel?:string}){
 const {language,phrase}=useLanguage(),copy=getWorldwideCopy(language);
 const [visible,setVisible]=useState(false),[query,setQuery]=useState('');
 const available=[...new Set(currencies??currenciesForCountry(country))].filter(code=>!!getCurrencyMetadata(code));
 const options=available.filter(code=>(code+' '+currencyDisplayName(code,language??'en')).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
 const close=()=>{setVisible(false);setQuery('');};
 return <View>
  <Text style={styles.label}>{label??copy.currency}</Text>
  <TouchableOpacity disabled={disabled||!available.length} accessibilityRole="button" accessibilityState={{disabled:disabled||!available.length}} accessibilityLabel={chooseLabel??copy.chooseCurrency} onPress={()=>setVisible(true)} style={styles.field}>
   <Text style={styles.text}>{value?`${value} — ${currencyDisplayName(value,language??'en')}`:country||currencies?chooseLabel??copy.chooseCurrency:copy.chooseCountryFirst}</Text>
  </TouchableOpacity>
  {!!getCurrencyMetadata(value)&&<Text style={styles.help}>{copy.precision}: {currencyMinorUnit(value)}</Text>}
  <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
   <View style={styles.overlay}><View style={styles.sheet}>
    <View style={styles.header}><Text style={styles.title}>{chooseLabel??copy.chooseCurrency}</Text><TouchableOpacity accessibilityRole="button" accessibilityLabel={phrase('Close')} onPress={close}><Text style={styles.text}>{phrase('Close')}</Text></TouchableOpacity></View>
    <TextInput accessibilityLabel={copy.searchCurrencies} placeholder={copy.searchCurrencies} value={query} onChangeText={setQuery} autoCapitalize="none" style={styles.field}/>
    <FlatList data={options} keyExtractor={code=>code} keyboardShouldPersistTaps="handled" ListEmptyComponent={<Text style={styles.help}>{copy.noResults}</Text>} renderItem={({item})=><TouchableOpacity disabled={disabled} accessibilityRole="radio" accessibilityState={{selected:item===value,disabled}} onPress={()=>{if(!disabled){onChange(item);close();}}} style={styles.row}><Text style={styles.text}>{item} — {currencyDisplayName(item,language??'en')}</Text></TouchableOpacity>}/>
   </View></View>
  </Modal>
 </View>;
}
const styles=StyleSheet.create({label:{fontFamily:font.bodyMed,color:color.inkSoft,marginTop:16,marginBottom:8},field:{borderWidth:1,borderColor:color.line,borderRadius:12,padding:14,backgroundColor:color.card,color:color.ink},text:{fontFamily:font.body,color:color.ink},help:{fontFamily:font.body,color:color.inkSoft,paddingVertical:8},overlay:{flex:1,backgroundColor:'rgba(0,0,0,0.5)',justifyContent:'flex-end'},sheet:{backgroundColor:color.card,borderTopLeftRadius:24,borderTopRightRadius:24,padding:20,maxHeight:'75%',minHeight:300},header:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:16},title:{fontFamily:font.bodyBold,color:color.ink,flex:1,fontSize:18},row:{paddingVertical:16,borderBottomWidth:1,borderBottomColor:color.line}});
