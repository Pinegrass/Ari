import type { Language } from './languages';
type Copy = { title: string; help: string; notice: string; allow: string; cancel: string; enable: string; disable: string; on: string; off: string; loading: string; error: string; retry: string };
const copies: Record<Language, Copy> = {
  en: {
    title: 'Scheduled AI reports', help: 'Optional AI summaries of your recorded finances. Weekly and monthly money reports remain available without this permission.',
    notice: 'Allow Ari to send account details and financial summaries (income, recorded spending, budgets and goals) through its server to Google Gemini or DeepSeek for scheduled weekly and monthly AI reports? This account-level choice applies across your devices. Turn it off here to stop future requests. A request already started cannot be recalled; existing reports remain. Notification preferences are separate.',
    allow: 'Allow scheduled AI reports', cancel: 'Cancel', enable: 'Enable AI reports', disable: 'Turn off AI reports', on: 'On', off: 'Off', loading: 'Checking saved choice…', error: 'Could not confirm the saved choice. Check your connection and retry.', retry: 'Retry',
  },
  hi: {
    title: 'निर्धारित AI रिपोर्ट', help: 'आपके दर्ज वित्तीय रिकॉर्ड के वैकल्पिक AI सारांश। इस अनुमति के बिना भी साप्ताहिक और मासिक मनी रिपोर्ट उपलब्ध रहती हैं।',
    notice: 'क्या Ari निर्धारित साप्ताहिक और मासिक AI रिपोर्ट के लिए खाते का विवरण और वित्तीय सारांश (आय, दर्ज खर्च, बजट और लक्ष्य) अपने सर्वर के ज़रिए Google Gemini या DeepSeek को भेज सकता है? यह चुनाव आपके खाते के सभी डिवाइस पर लागू होगा। भविष्य के अनुरोध रोकने के लिए इसे यहाँ बंद करें। शुरू हो चुका अनुरोध वापस नहीं लिया जा सकता; मौजूदा रिपोर्ट बनी रहेंगी। सूचनाओं की प्राथमिकताएँ अलग हैं।',
    allow: 'निर्धारित AI रिपोर्ट की अनुमति दें', cancel: 'रद्द करें', enable: 'AI रिपोर्ट चालू करें', disable: 'AI रिपोर्ट बंद करें', on: 'चालू', off: 'बंद', loading: 'सहेजा चुनाव जाँच रहे हैं…', error: 'सहेजे चुनाव की पुष्टि नहीं हो सकी। कनेक्शन जाँचकर दोबारा कोशिश करें।', retry: 'फिर कोशिश करें',
  },
  es: {
    title: 'Informes de IA programados', help: 'Resúmenes opcionales con IA de tus finanzas registradas. Los informes semanales y mensuales siguen disponibles sin este permiso.',
    notice: '¿Permites que Ari envíe datos de tu cuenta y resúmenes financieros (ingresos, gastos registrados, presupuestos y metas) a través de su servidor a Google Gemini o DeepSeek para informes de IA semanales y mensuales programados? Esta elección se aplica a tu cuenta en todos tus dispositivos. Desactívala aquí para detener solicitudes futuras. Una solicitud ya iniciada no puede retirarse; los informes existentes se conservan. Las preferencias de notificaciones son independientes.',
    allow: 'Permitir informes de IA programados', cancel: 'Cancelar', enable: 'Activar informes de IA', disable: 'Desactivar informes de IA', on: 'Activados', off: 'Desactivados', loading: 'Comprobando tu elección…', error: 'No se pudo confirmar la elección guardada. Comprueba la conexión e inténtalo de nuevo.', retry: 'Reintentar',
  },
  fr: {
    title: 'Rapports IA programmés', help: 'Résumés facultatifs par IA de vos finances enregistrées. Les rapports hebdomadaires et mensuels restent disponibles sans cette autorisation.',
    notice: 'Autorisez-vous Ari à transmettre les informations de votre compte et des résumés financiers (revenus, dépenses enregistrées, budgets et objectifs) via son serveur à Google Gemini ou DeepSeek pour des rapports IA hebdomadaires et mensuels programmés ? Ce choix s’applique à votre compte sur tous vos appareils. Désactivez-le ici pour arrêter les futures demandes. Une demande déjà lancée ne peut pas être rappelée ; les rapports existants sont conservés. Les préférences de notifications sont distinctes.',
    allow: 'Autoriser les rapports IA programmés', cancel: 'Annuler', enable: 'Activer les rapports IA', disable: 'Désactiver les rapports IA', on: 'Activés', off: 'Désactivés', loading: 'Vérification du choix enregistré…', error: 'Impossible de confirmer le choix enregistré. Vérifiez la connexion et réessayez.', retry: 'Réessayer',
  },
  'pt-BR': {
    title: 'Relatórios de IA programados', help: 'Resumos opcionais com IA das suas finanças registradas. Os relatórios semanais e mensais continuam disponíveis sem esta permissão.',
    notice: 'Permitir que o Ari envie dados da conta e resumos financeiros (renda, gastos registrados, orçamentos e metas) pelo servidor ao Google Gemini ou DeepSeek para relatórios de IA semanais e mensais programados? Esta escolha vale para sua conta em todos os dispositivos. Desative aqui para interromper solicitações futuras. Uma solicitação já iniciada não pode ser retirada; os relatórios existentes permanecem. As preferências de notificações são separadas.',
    allow: 'Permitir relatórios de IA programados', cancel: 'Cancelar', enable: 'Ativar relatórios de IA', disable: 'Desativar relatórios de IA', on: 'Ativados', off: 'Desativados', loading: 'Verificando a escolha salva…', error: 'Não foi possível confirmar a escolha salva. Verifique a conexão e tente novamente.', retry: 'Tentar novamente',
  },
  ar: {
    title: 'تقارير ذكاء اصطناعي مجدولة', help: 'ملخصات اختيارية بالذكاء الاصطناعي لأموالك المسجلة. تبقى التقارير الأسبوعية والشهرية متاحة دون هذا الإذن.',
    notice: 'هل تسمح لـ Ari بإرسال بيانات الحساب والملخصات المالية (الدخل والنفقات المسجلة والميزانيات والأهداف) عبر خادمه إلى Google Gemini أو DeepSeek لإعداد تقارير ذكاء اصطناعي أسبوعية وشهرية مجدولة؟ يسري هذا الخيار على حسابك في جميع أجهزتك. أوقفه هنا لمنع الطلبات المستقبلية. لا يمكن استرجاع طلب بدأ بالفعل؛ وتبقى التقارير الموجودة محفوظة. تفضيلات الإشعارات منفصلة.',
    allow: 'السماح بتقارير ذكاء اصطناعي مجدولة', cancel: 'إلغاء', enable: 'تفعيل تقارير الذكاء الاصطناعي', disable: 'إيقاف تقارير الذكاء الاصطناعي', on: 'مفعّلة', off: 'متوقفة', loading: 'جارٍ التحقق من الخيار المحفوظ…', error: 'تعذّر تأكيد الخيار المحفوظ. تحقق من الاتصال وحاول مجددًا.', retry: 'إعادة المحاولة',
  },
};
export const getAiReportsCopy = (language: Language) => copies[language];
