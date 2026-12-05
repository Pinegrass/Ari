import React,{useState} from 'react';
import {View,Text,TouchableOpacity,Linking,StyleSheet} from 'react-native';
import {color,font} from '../theme/tokens';
import {legacyUpgradeCopy,LEGACY_PLAY_URL,LEGACY_WEB_URL,LEGACY_SUPPORT_EMAIL,type LegacyFeature} from '../lib/legacyUpgrade';
export default function LegacyUpgradeNotice({feature}:{feature:LegacyFeature}){
 const [failed,setFailed]=useState(false);
 const open=async(url:string)=>{try{await Linking.openURL(url);setFailed(false);}catch{setFailed(true);}};
 return <View style={styles.box}><Text accessibilityRole="header" style={styles.title}>Ari version update needed</Text><Text style={styles.body}>{legacyUpgradeCopy[feature]}</Text>
  <Text style={styles.body}>Check Google Play for availability. Keep Ari installed and keep its data while records are waiting to sync.</Text>
  <View style={styles.links}><TouchableOpacity accessibilityRole="link" onPress={()=>void open(LEGACY_PLAY_URL)} style={styles.link}><Text style={styles.linkText}>Check Google Play</Text></TouchableOpacity><TouchableOpacity accessibilityRole="link" onPress={()=>void open(LEGACY_WEB_URL)} style={styles.link}><Text style={styles.linkText}>Web sign-in</Text></TouchableOpacity><TouchableOpacity accessibilityRole="link" onPress={()=>void open(`mailto:${LEGACY_SUPPORT_EMAIL}`)} style={styles.link}><Text style={styles.linkText}>Contact support</Text></TouchableOpacity></View>
  {failed&&<Text accessibilityRole="alert" style={styles.body}>Could not open the link. Contact {LEGACY_SUPPORT_EMAIL}.</Text>}
 </View>;
}
const styles=StyleSheet.create({box:{backgroundColor:color.cream2,padding:12,margin:12,borderRadius:12},title:{fontFamily:font.bodyBold,color:color.ink,marginBottom:6},body:{fontFamily:font.body,color:color.inkSoft,fontSize:12,lineHeight:18},links:{flexDirection:'row',flexWrap:'wrap',gap:8},link:{minHeight:44,justifyContent:'center',paddingRight:8},linkText:{fontFamily:font.bodyBold,fontSize:12,color:color.forest,textDecorationLine:'underline'}});
