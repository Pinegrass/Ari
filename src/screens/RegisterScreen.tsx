import React from 'react';
import {ScrollView,TouchableOpacity,Text} from 'react-native';
import type {StackScreenProps} from '@react-navigation/stack';
import type {AuthStackParamList} from '../navigation/navigationTypes';
import ScreenShell from '../components/ScreenShell';
import LegacyUpgradeNotice from '../components/LegacyUpgradeNotice';
export default function RegisterScreen({navigation}:StackScreenProps<AuthStackParamList,'Register'>){
 return <ScreenShell edges={['top','bottom']}><ScrollView><LegacyUpgradeNotice feature="signup"/><TouchableOpacity accessibilityRole="button" onPress={()=>navigation.goBack()} style={{padding:20,minHeight:48}}><Text>Back to existing account sign-in</Text></TouchableOpacity></ScrollView></ScreenShell>;
}
