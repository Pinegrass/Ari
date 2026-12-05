import type { Language } from './languages';

const copy: Record<Language, { title: string; body: string }> = {
  en: { title: 'Tax estimator unavailable', body: 'Tax estimates are paused while we review each region and tax year. Your saved tax inputs are preserved and remain in your account export. You can continue tracking money and viewing reports.' },
  hi: { title: 'टैक्स कैलकुलेटर उपलब्ध नहीं है', body: 'हर क्षेत्र और टैक्स वर्ष के नियमों की समीक्षा के दौरान टैक्स अनुमान रोक दिए गए हैं। आपके सेव किए गए टैक्स विवरण सुरक्षित हैं और आपके खाते के एक्सपोर्ट में शामिल हैं। पैसे का हिसाब रखना और रिपोर्ट देखना जारी रखें।' },
  es: { title: 'Estimador de impuestos no disponible', body: 'Las estimaciones fiscales están en pausa mientras revisamos cada región y ejercicio fiscal. Tus datos fiscales guardados se conservan y siguen incluidos en la exportación de tu cuenta. Puedes seguir registrando tu dinero y consultando informes.' },
  fr: { title: 'Estimateur fiscal indisponible', body: 'Les estimations fiscales sont suspendues pendant la vérification de chaque région et année fiscale. Vos données fiscales enregistrées sont conservées et restent incluses dans l’export de votre compte. Vous pouvez continuer à suivre votre argent et consulter vos rapports.' },
  'pt-BR': { title: 'Estimador de impostos indisponível', body: 'As estimativas de impostos estão pausadas enquanto revisamos cada região e ano fiscal. Seus dados fiscais salvos são preservados e continuam na exportação da sua conta. Você pode continuar registrando suas finanças e consultando relatórios.' },
  ar: { title: 'أداة تقدير الضرائب غير متاحة', body: 'تم إيقاف تقديرات الضرائب مؤقتًا أثناء مراجعة كل منطقة وسنة ضريبية. بياناتك الضريبية المحفوظة محفوظة وتظل ضمن تصدير بيانات حسابك. يمكنك متابعة تسجيل أموالك وعرض التقارير.' },
};

export function taxAvailabilityCopy(language: Language) { return copy[language]; }
