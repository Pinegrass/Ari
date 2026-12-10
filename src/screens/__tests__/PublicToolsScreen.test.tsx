import React from 'react';
import {act,fireEvent,render} from '@testing-library/react-native';
import PublicToolsScreen from '../PublicToolsScreen';
import SplashScreen from '../SplashScreen';
import {publicToolsCopy} from '../../i18n/publicToolsCopy';
import {getWorldwideCopy} from '../../i18n/worldwideCopy';
import type {Language} from '../../i18n/languages';

let mockLanguage:Language='en';
const mockApi=jest.fn(),mockAuth=jest.fn(()=>{throw new Error('Account access from a public tool');});
jest.mock('../../api/client',()=>({apiRequest:(...args:unknown[])=>mockApi(...args)}));
jest.mock('../../context/AuthContext',()=>({useAuth:()=>mockAuth()}));
jest.mock('../../components/ScreenShell',()=>({children}:{children:React.ReactNode})=>children);
jest.mock('../../components/LanguageControl',()=>()=>null);
jest.mock('../../components/ui/Icon',()=>()=>null);
jest.mock('../../i18n/LanguageContext',()=>({useLanguage:()=>({language:mockLanguage,phrase:(text:string)=>text})}));

const navigate=jest.fn(),goBack=jest.fn(),unsubscribe=jest.fn();
let blur:()=>void;
function setup(){
  const navigation={navigate,goBack,addListener:jest.fn((_name:string,callback:()=>void)=>{blur=callback;return unsubscribe;})};
  return render(<PublicToolsScreen {...({navigation,route:{key:'public-tools',name:'PublicTools'}} as unknown as React.ComponentProps<typeof PublicToolsScreen>)}/>);
}
beforeEach(()=>{jest.clearAllMocks();mockLanguage='en';});

it.each(['en','hi','es','fr','pt-BR','ar'] as Language[])('calculates without an account or API in %s',language=>{
  mockLanguage=language;const copy=publicToolsCopy(language),view=setup();
  const number=(value:number)=>new Intl.NumberFormat(language,{useGrouping:false}).format(value);
  fireEvent.changeText(view.getByLabelText(`${copy.income} (USD)`),number(100));
  fireEvent.changeText(view.getByLabelText(`${copy.expenses} (USD)`),number(125));
  fireEvent.press(view.getByRole('button',{name:copy.calculate}));
  expect(view.getByText(new Intl.NumberFormat(language,{style:'currency',currency:'USD',currencyDisplay:'code',minimumFractionDigits:2,maximumFractionDigits:2}).format(-25))).toBeTruthy();
  expect(mockAuth).not.toHaveBeenCalled();expect(mockApi).not.toHaveBeenCalled();
});
it('clears amounts on a currency change instead of relabelling them',()=>{
  const view=setup(),copy=publicToolsCopy('en'),world=getWorldwideCopy('en');
  fireEvent.changeText(view.getByLabelText(`${copy.income} (USD)`),'10.25');
  fireEvent.press(view.getByRole('button',{name:copy.chooseCurrency}));
  fireEvent.changeText(view.getByLabelText(world.searchCurrencies),'JPY');
  fireEvent.press(view.getByRole('radio',{name:/JPY/}));
  expect(view.getByLabelText(`${copy.income} (JPY)`).props.value).toBe('');
  fireEvent.changeText(view.getByLabelText(`${copy.income} (JPY)`),'10.25');
  fireEvent.changeText(view.getByLabelText(`${copy.expenses} (JPY)`),'1');
  fireEvent.press(view.getByRole('button',{name:copy.calculate}));
  expect(view.getByRole('alert')).toBeTruthy();
});
it('clears calculator inputs on blur and offers optional sign-in without creating an account',()=>{
  const copy=publicToolsCopy('en'),view=setup();
  fireEvent.changeText(view.getByLabelText(`${copy.income} (USD)`),'500');
  act(()=>blur());expect(view.getByLabelText(`${copy.income} (USD)`).props.value).toBe('');
  fireEvent.press(view.getByRole('button',{name:copy.signIn}));
  expect(navigate).toHaveBeenCalledWith('Login');expect(mockAuth).not.toHaveBeenCalled();expect(mockApi).not.toHaveBeenCalled();
  view.unmount();expect(unsubscribe).toHaveBeenCalled();
});
it('exposes public tools directly from the signed-out welcome screen',()=>{
  const view=render(<SplashScreen {...({navigation:{navigate},route:{key:'welcome',name:'Splash'}} as unknown as React.ComponentProps<typeof SplashScreen>)}/>);
  fireEvent.press(view.getByRole('button',{name:publicToolsCopy('en').explore}));
  expect(navigate).toHaveBeenCalledWith('PublicTools');expect(mockAuth).not.toHaveBeenCalled();
});
