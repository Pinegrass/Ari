import React from 'react';
import {act,fireEvent,render,waitFor} from '@testing-library/react-native';
import {FlatList,Keyboard,KeyboardAvoidingView,Modal,Platform,StyleSheet,type KeyboardEvent} from 'react-native';
import CountryPicker from '../CountryPicker';
import CurrencyPicker from '../CurrencyPicker';
import {getSupportedLocales} from '../../api/locales';
import {COUNTRIES} from '../../utils/globalLocales';
import {getWorldwideCopy} from '../../i18n/worldwideCopy';

jest.mock('../../api/locales',()=>({getSupportedLocales:jest.fn()}));
jest.mock('../../i18n/LanguageContext',()=>({useLanguage:()=>({language:'en',phrase:(text:string)=>text})}));
jest.mock('../ui/Icon',()=>()=>null);

const copy=getWorldwideCopy('en');
type Picker='country'|'currency';
type Surface=ReturnType<typeof render>;
let listeners:Map<string,(event:KeyboardEvent)=>void>;
beforeEach(()=>{
 listeners=new Map();
 jest.mocked(getSupportedLocales).mockResolvedValue(['JP','KW','BR'].map(code=>COUNTRIES[code]));
 jest.spyOn(Keyboard,'dismiss').mockImplementation(()=>{});
 const addListener=Keyboard.addListener.bind(Keyboard);
 jest.spyOn(Keyboard,'addListener').mockImplementation((event,listener)=>{
  listeners.set(event,listener);
  return addListener(event,listener);
 });
});
afterEach(()=>{jest.restoreAllMocks();});

function open(kind:Picker,onChange=jest.fn()){
 const surface=render(kind==='country'?<CountryPicker value="JP" onChange={onChange}/>:<CurrencyPicker country="AQ" value="" onChange={onChange}/>);
 fireEvent.press(surface.getByRole('button',{name:kind==='country'?'Select your country':copy.chooseCurrency}));
 return {surface,onChange,search:kind==='country'?copy.searchCountries:copy.searchCurrencies};
}

async function keyboard(surface:Surface,kind:Picker,platform:'android'|'ios',shown:boolean,layoutHeight=640){
 const event:KeyboardEvent={duration:0,easing:'keyboard',
  endCoordinates:{screenX:0,screenY:shown?340:640,width:360,height:shown?300:0},
  startCoordinates:{screenX:0,screenY:640,width:360,height:0},isEventFromThisApp:true};
 await act(async()=>{
  if(shown)fireEvent(surface.getByTestId(`${kind}-picker-keyboard`),'layout',{
   persist:()=>{},nativeEvent:{layout:{x:0,y:0,width:360,height:layoutHeight}},
  });
  const eventName=`keyboard${platform==='ios'?'Will':'Did'}${shown?'Show':'Hide'}`;
  expect(listeners.has(eventName)).toBe(true);
  listeners.get(eventName)!(event);
 });
}

it.each(['country','currency'] as Picker[])('keeps %s results selectable after real Android keyboard frame avoidance',async kind=>{
 jest.replaceProperty(Platform,'OS','android');
 const {surface,onChange,search}=open(kind);
 await surface.findByLabelText(search);
 await keyboard(surface,kind,'android',true);
 // Exercise RN's actual KeyboardAvoidingView, not a mock wrapper snapshot.
 expect(surface.UNSAFE_getByType(KeyboardAvoidingView).props.behavior).toBe('height');
 await waitFor(()=>expect(StyleSheet.flatten(surface.getByTestId(`${kind}-picker-keyboard`).props.style).height).toBe(340));
 expect(StyleSheet.flatten(surface.getByTestId(`${kind}-picker-sheet`).props.style)).toMatchObject({height:'75%',maxHeight:'100%',minHeight:0,flexShrink:1});
 const list=surface.UNSAFE_getByType(FlatList);
 expect(StyleSheet.flatten(list.props.style)).toMatchObject({flex:1,minHeight:0});
 expect(list.props.keyboardShouldPersistTaps).toBe('handled');
 fireEvent.changeText(surface.getByLabelText(search),kind==='country'?'Kuwait':'KWD');
 const result=await surface.findByRole('radio',{name:kind==='country'?/Kuwait/:/KWD/});
 fireEvent.press(result);
 expect(onChange).toHaveBeenCalledTimes(1);
 expect(onChange).toHaveBeenCalledWith(kind==='country'?'KW':'KWD');
 expect(Keyboard.dismiss).toHaveBeenCalled();
 expect(surface.queryByLabelText(search)).toBeNull();
});

it.each(['country','currency'] as Picker[])('does not subtract the IME twice when Android already resized the %s modal',async kind=>{
 jest.replaceProperty(Platform,'OS','android');
 const {surface,search}=open(kind);
 await surface.findByLabelText(search);
 await keyboard(surface,kind,'android',true,340);
 expect(StyleSheet.flatten(surface.getByTestId(`${kind}-picker-keyboard`).props.style).height).toBeUndefined();
 expect(surface.UNSAFE_getByType(KeyboardAvoidingView).instance.state.bottom).toBe(0);
});

it.each(['country','currency'] as Picker[])('restores %s iOS layout when the keyboard hides and preserves search on Done',async kind=>{
 jest.replaceProperty(Platform,'OS','ios');
 const {surface,onChange,search}=open(kind);
 await surface.findByLabelText(search);
 await keyboard(surface,kind,'ios',true);
 await waitFor(()=>expect(StyleSheet.flatten(surface.getByTestId(`${kind}-picker-keyboard`).props.style).paddingBottom).toBe(300));
 fireEvent.changeText(surface.getByLabelText(search),kind==='country'?'Japan':'JPY');
 fireEvent(surface.getByLabelText(search),'submitEditing');
 expect(Keyboard.dismiss).toHaveBeenCalled();expect(onChange).not.toHaveBeenCalled();
 expect(surface.getByLabelText(search).props.value).toBe(kind==='country'?'Japan':'JPY');
 await keyboard(surface,kind,'ios',false);
 await waitFor(()=>expect(StyleSheet.flatten(surface.getByTestId(`${kind}-picker-keyboard`).props.style).paddingBottom).toBe(0));
});

it.each(['country','currency'] as Picker[])('Close and Android Back dismiss %s search without selecting and clear it on reopen',async kind=>{
 const {surface,onChange,search}=open(kind);
 await surface.findByLabelText(search);
 fireEvent.changeText(surface.getByLabelText(search),'no result expected');
 fireEvent.press(surface.getByRole('button',{name:'Close'}));
 expect(onChange).not.toHaveBeenCalled();expect(surface.queryByLabelText(search)).toBeNull();
 fireEvent.press(surface.getByRole('button',{name:kind==='country'?'Select your country':copy.chooseCurrency}));
 expect(surface.getByLabelText(search).props.value).toBe('');
 fireEvent.changeText(surface.getByLabelText(search),'another query');
 fireEvent(surface.UNSAFE_getByType(Modal),'requestClose');
 expect(onChange).not.toHaveBeenCalled();expect(Keyboard.dismiss).toHaveBeenCalledTimes(2);
 expect(surface.queryByLabelText(search)).toBeNull();
});
