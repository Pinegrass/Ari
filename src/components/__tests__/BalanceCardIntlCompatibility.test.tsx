/* eslint-disable @typescript-eslint/no-require-imports -- Jest factories use actual locale/catalog code. */
import React from 'react';
import { fireEvent,render } from '@testing-library/react-native';
import { translate } from '../../i18n/catalog';
import type { Language } from '../../i18n/languages';
import { formatCurrency,getLocale } from '../../utils/locale';
import BalanceCard from '../BalanceCard';
let mockLanguage:Language='en';
let mockPrivate=false;
let mockProfile={country:'GB',currency:'GBP',reportTimezone:'UTC'};
jest.mock('../../context/AuthContext',()=>({useAuth:()=>({user:mockProfile})}));
jest.mock('../../context/PrivacyContext',()=>({usePrivacy:()=>({isPrivate:mockPrivate})}));
jest.mock('../../i18n/LanguageContext',()=>({useLanguage:()=>({language:mockLanguage,t:(key:Parameters<typeof translate>[1])=>require('../../i18n/catalog').translate(mockLanguage,key)})}));
jest.mock('../ui/Icon',()=>({__esModule:true,default:()=>null}));
const original=Object.getOwnPropertyDescriptor(Intl.NumberFormat.prototype,'formatToParts')!;
describe.each(['missing','throwing'] as const)('actual BalanceCard with iOS number parts %s',mode=>{
  beforeEach(()=>{
    mockPrivate=false;mockLanguage='en';
    Object.defineProperty(Intl.NumberFormat.prototype,'formatToParts',{configurable:true,writable:true,value:mode==='missing'?undefined:()=>{throw new TypeError('Unsupported parts');}});
  });
  afterEach(()=>Object.defineProperty(Intl.NumberFormat.prototype,'formatToParts',original));
  it.each([['JP','JPY',123,'en'],['GB','GBP',12.34,'en'],['KW','KWD',1.234,'ar']] as const)(
    'renders %s through real useLocale without crashing and preserves Private Mode/navigation',(country,currency,value,language)=>{
      mockProfile={country,currency,reportTimezone:'UTC'};mockLanguage=language;
      const onPlan=jest.fn(),amount=formatCurrency(value,getLocale(country,currency,language));
      const ui=render(<BalanceCard spentToday={value} spentThisMonth={value} onPlan={onPlan}/>);
      expect(ui.getAllByText(amount)).toHaveLength(2);
      fireEvent.press(ui.getByRole('button',{name:translate(language,'planning')}));expect(onPlan).toHaveBeenCalledTimes(1);
      mockPrivate=true;ui.rerender(<BalanceCard spentToday={value} spentThisMonth={value} onPlan={onPlan}/>);
      expect(ui.queryAllByText(amount)).toHaveLength(0);expect(ui.getAllByText('••••')).toHaveLength(2);
      fireEvent.press(ui.getByRole('button',{name:translate(language,'planning')}));expect(onPlan).toHaveBeenCalledTimes(2);
    });
});
