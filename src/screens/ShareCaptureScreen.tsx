import React from 'react';
import {Text,TouchableOpacity,ScrollView,StyleSheet} from 'react-native';
import ScreenShell from '../components/ScreenShell';
import LegacyUpgradeNotice from '../components/LegacyUpgradeNotice';
import type {StackScreenProps} from '@react-navigation/stack';
import type {MainStackParamList} from '../navigation/navigationTypes';
import {color,font} from '../theme/tokens';
export default function ShareCaptureScreen({navigation,route}:StackScreenProps<MainStackParamList,'ShareCapture'>){
 const text=route.params.text;
 return <ScreenShell edges={['top','bottom']}><ScrollView contentContainerStyle={styles.body}>
  <Text style={styles.title}>Shared text</Text><Text selectable style={styles.text}>{text}</Text><LegacyUpgradeNotice feature="ai"/>
  <TouchableOpacity accessibilityRole="button" onPress={()=>navigation.replace('AddTransaction',{type:'expense',prefill:{description:text}})} style={styles.button}><Text style={styles.action}>Add manually</Text></TouchableOpacity>
  <TouchableOpacity accessibilityRole="button" onPress={()=>navigation.goBack()} style={styles.button}><Text style={styles.action}>Dismiss</Text></TouchableOpacity>
 </ScrollView></ScreenShell>;
}
const styles=StyleSheet.create({body:{padding:16},title:{fontFamily:font.displayBold,fontSize:24,color:color.ink},text:{fontFamily:font.body,color:color.ink,marginVertical:16},button:{minHeight:48,justifyContent:'center',padding:12},action:{fontFamily:font.bodyBold,color:color.forest}});
