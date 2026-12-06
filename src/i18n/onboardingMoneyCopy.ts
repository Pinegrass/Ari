import type {Language} from './languages';
const copy:Record<Language,{help:string;done:string}>={
 en:{help:'Try the keypad with an example amount. Choose your account currency after sign-in.',done:'That fast. Create your account to start tracking.'},
 hi:{help:'एक उदाहरण राशि से कीपैड आज़माएँ। साइन इन करने के बाद खाते की मुद्रा चुनें।',done:'इतनी जल्दी। खर्च दर्ज करना शुरू करने के लिए खाता बनाएँ।'},
 es:{help:'Prueba el teclado con un importe de ejemplo. Elige la moneda de tu cuenta después de iniciar sesión.',done:'Así de rápido. Crea tu cuenta para empezar a registrar.'},
 fr:{help:'Essayez le clavier avec un montant fictif. Choisissez la devise du compte après la connexion.',done:'Aussi simple que cela. Créez votre compte pour commencer.'},
 'pt-BR':{help:'Experimente o teclado com um valor de exemplo. Escolha a moeda da conta depois de entrar.',done:'Rápido assim. Crie sua conta para começar a registrar.'},
 ar:{help:'جرّب لوحة الأرقام بمبلغ تجريبي. اختر عملة حسابك بعد تسجيل الدخول.',done:'بهذه السرعة. أنشئ حسابك لبدء التسجيل.'},
};
export const onboardingMoneyCopy=(language:Language)=>copy[language];
