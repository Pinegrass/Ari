import type { Language } from './languages';
type Copy = { title: string; help: string; notice: string; allow: string; cancel: string; enable: string; disable: string; on: string; off: string; loading: string; error: string; retry: string };
const copies: Record<Language, Copy> = {
  en: {
    title: "Personalized reports", help: "Optional weekly and monthly reviews of the income, spending, budgets and goals you record. Standard money reports remain available without this choice.",
    notice: "Allow Ari to use your recorded income, spending, budgets and goals on its servers to prepare personalized weekly and monthly reports? These reports use Ari’s calculations without sending this data to an external AI provider. This account-level choice applies across your devices. Turn it off here to stop future report generation; a report already in progress may finish and existing reports remain. Tomo and other interactive AI requests ask for separate permission. Notification preferences are separate.",
    allow: "Allow personalized reports", cancel: 'Cancel', enable: "Enable personalized reports", disable: "Turn off personalized reports", on: 'On', off: 'Off', loading: 'Checking saved choice…', error: 'Could not confirm the saved choice. Check your connection and retry.', retry: 'Retry',
  },
  hi: {
    title: "व्यक्तिगत रिपोर्ट", help: "आपकी दर्ज आय, खर्च, बजट और लक्ष्यों की वैकल्पिक साप्ताहिक और मासिक समीक्षा। इस चुनाव के बिना भी सामान्य मनी रिपोर्ट उपलब्ध रहती हैं।",
    notice: "क्या Ari आपकी दर्ज आय, खर्च, बजट और लक्ष्यों का अपने सर्वर पर उपयोग करके व्यक्तिगत साप्ताहिक और मासिक रिपोर्ट बना सकता है? इन रिपोर्ट में Ari की गणनाएँ इस्तेमाल होती हैं और यह डेटा किसी बाहरी AI प्रदाता को नहीं भेजा जाता। यह चुनाव आपके खाते के सभी डिवाइस पर लागू होगा। आगे रिपोर्ट बनाना रोकने के लिए इसे यहाँ बंद करें; बन रही रिपोर्ट पूरी हो सकती है और मौजूदा रिपोर्ट बनी रहेंगी। Tomo और अन्य इंटरैक्टिव AI अनुरोधों के लिए अलग अनुमति माँगी जाती है। सूचनाओं की प्राथमिकताएँ अलग हैं।",
    allow: "व्यक्तिगत रिपोर्ट की अनुमति दें", cancel: 'रद्द करें', enable: "व्यक्तिगत रिपोर्ट चालू करें", disable: "व्यक्तिगत रिपोर्ट बंद करें", on: 'चालू', off: 'बंद', loading: 'सहेजा चुनाव जाँच रहे हैं…', error: 'सहेजे चुनाव की पुष्टि नहीं हो सकी। कनेक्शन जाँचकर दोबारा कोशिश करें।', retry: 'फिर कोशिश करें',
  },
  es: {
    title: "Informes personalizados", help: "Revisiones semanales y mensuales opcionales de los ingresos, gastos, presupuestos y metas que registras. Los informes habituales siguen disponibles sin esta elección.",
    notice: "¿Permites que Ari use tus ingresos, gastos, presupuestos y metas registrados en sus servidores para preparar informes semanales y mensuales personalizados? Estos informes usan los cálculos de Ari sin enviar estos datos a un proveedor externo de IA. Esta elección se aplica a tu cuenta en todos tus dispositivos. Desactívala aquí para detener la creación de nuevos informes; uno ya iniciado puede terminar y los existentes se conservan. Tomo y otras solicitudes interactivas de IA piden permiso por separado. Las preferencias de notificaciones son independientes.",
    allow: "Permitir informes personalizados", cancel: 'Cancelar', enable: "Activar informes personalizados", disable: "Desactivar informes personalizados", on: 'Activados', off: 'Desactivados', loading: 'Comprobando tu elección…', error: 'No se pudo confirmar la elección guardada. Comprueba la conexión e inténtalo de nuevo.', retry: 'Reintentar',
  },
  fr: {
    title: "Rapports personnalisés", help: "Bilans hebdomadaires et mensuels facultatifs de vos revenus, dépenses, budgets et objectifs enregistrés. Les rapports habituels restent disponibles sans ce choix.",
    notice: "Autorisez-vous Ari à utiliser vos revenus, dépenses, budgets et objectifs enregistrés sur ses serveurs pour préparer des rapports hebdomadaires et mensuels personnalisés ? Ces rapports utilisent les calculs d’Ari sans transmettre ces données à un fournisseur externe d’IA. Ce choix s’applique à votre compte sur tous vos appareils. Désactivez-le ici pour arrêter la création de nouveaux rapports ; un rapport en cours peut se terminer et les rapports existants sont conservés. Tomo et les autres demandes interactives d’IA demandent une autorisation séparée. Les préférences de notifications sont distinctes.",
    allow: "Autoriser les rapports personnalisés", cancel: 'Annuler', enable: "Activer les rapports personnalisés", disable: "Désactiver les rapports personnalisés", on: 'Activés', off: 'Désactivés', loading: 'Vérification du choix enregistré…', error: 'Impossible de confirmer le choix enregistré. Vérifiez la connexion et réessayez.', retry: 'Réessayer',
  },
  'pt-BR': {
    title: "Relatórios personalizados", help: "Revisões semanais e mensais opcionais da renda, dos gastos, dos orçamentos e das metas que você registra. Os relatórios habituais continuam disponíveis sem esta escolha.",
    notice: "Permitir que o Ari use sua renda, seus gastos, orçamentos e metas registrados nos servidores do Ari para preparar relatórios semanais e mensais personalizados? Esses relatórios usam os cálculos do Ari sem enviar esses dados a um provedor externo de IA. Esta escolha vale para sua conta em todos os dispositivos. Desative aqui para interromper a criação de novos relatórios; um relatório em andamento pode terminar e os existentes permanecem. O Tomo e outras solicitações interativas de IA pedem permissão separada. As preferências de notificações são separadas.",
    allow: "Permitir relatórios personalizados", cancel: 'Cancelar', enable: "Ativar relatórios personalizados", disable: "Desativar relatórios personalizados", on: 'Ativados', off: 'Desativados', loading: 'Verificando a escolha salva…', error: 'Não foi possível confirmar a escolha salva. Verifique a conexão e tente novamente.', retry: 'Tentar novamente',
  },
  ar: {
    title: "تقارير مخصصة", help: "مراجعات أسبوعية وشهرية اختيارية للدخل والنفقات والميزانيات والأهداف التي تسجلها. تبقى التقارير المعتادة متاحة دون هذا الاختيار.",
    notice: "هل تسمح لـ Ari باستخدام الدخل والنفقات والميزانيات والأهداف التي سجلتها على خوادمه لإعداد تقارير أسبوعية وشهرية مخصصة؟ تستخدم هذه التقارير حسابات Ari دون إرسال هذه البيانات إلى مزود خارجي للذكاء الاصطناعي. يسري هذا الخيار على حسابك في جميع أجهزتك. أوقفه هنا لمنع إنشاء تقارير جديدة؛ قد يكتمل تقرير قيد الإعداد وتبقى التقارير الموجودة محفوظة. يطلب Tomo وطلبات الذكاء الاصطناعي التفاعلية الأخرى إذنًا منفصلًا. تفضيلات الإشعارات منفصلة.",
    allow: "السماح بالتقارير المخصصة", cancel: 'إلغاء', enable: "تفعيل التقارير المخصصة", disable: "إيقاف التقارير المخصصة", on: 'مفعّلة', off: 'متوقفة', loading: 'جارٍ التحقق من الخيار المحفوظ…', error: 'تعذّر تأكيد الخيار المحفوظ. تحقق من الاتصال وحاول مجددًا.', retry: 'إعادة المحاولة',
  },
};
export const getAiReportsCopy = (language: Language) => copies[language];
