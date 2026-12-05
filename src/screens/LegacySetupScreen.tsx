import React,{useEffect,useRef,useState} from 'react';
import {ScrollView,TouchableOpacity,Text} from 'react-native';
import ScreenShell from '../components/ScreenShell';
import LegacyUpgradeNotice from '../components/LegacyUpgradeNotice';
import {exportMyData} from '../api/auth';
import {saveOrShareFile} from '../utils/exportFiles';
/** Verified setup-required profile only; cached/missing flags never clear old data. */
export default function LegacySetupScreen({owner}:{owner:string}){
 const busy=useRef(false),active=useRef(true);useEffect(()=>{active.current=true;return()=>{active.current=false;};},[]);const [status,setStatus]=useState('');
 const exportData=async()=>{if(busy.current)return;busy.current=true;setStatus('Preparing account export…');
  try{const data=await exportMyData();if(!active.current)return;if(data.profile?.id!==owner)throw new Error('Export owner mismatch');const outcome=await saveOrShareFile(`ari-account-${new Date().toISOString().slice(0,10)}.json`,JSON.stringify(data,null,2),'application/json');setStatus(outcome==='cancelled'?'Export cancelled. Your saved records have not been cleared.':'Export action finished. This contains server records; pending device entries may not be included.');}
  catch{if(active.current)setStatus('Could not export. Your saved records have not been cleared. Try again or contact support@pinegrass.in.');}finally{busy.current=false;}
 };
 return <ScreenShell edges={['top','bottom']}><ScrollView><LegacyUpgradeNotice feature="setup"/><TouchableOpacity accessibilityRole="button" onPress={()=>void exportData()} style={{padding:20,minHeight:48}}><Text>Export server account data</Text></TouchableOpacity><Text accessibilityLiveRegion="polite" style={{padding:20}}>{status}</Text></ScrollView></ScreenShell>;
}
