import type { Language } from './languages';

type Copy = { title: string; parse: string; chat: string; allow: string; cancel: string; categorize: string; busy: string; failed: string };

const copy: Record<Language, Copy> = {
  en: {
    title: 'Share with AI?',
    parse: 'To suggest an entry, Ari sends this description or shared text through its server to Google Gemini or DeepSeek. It may include amounts, merchants and personal details you entered. Allow this request? You can keep entering it manually instead.',
    chat: 'To answer, Ari sends your message, recent chat and relevant account and financial context through its server to Google Gemini or DeepSeek. Context may include your name, recorded spending, income, budgets, goals and tax inputs. Allow this request? Manual tracking and money reports remain available if you decline.',
    allow: 'Allow this request', cancel: 'Cancel', categorize: 'Suggest with AI', busy: 'Asking AI…', failed: 'Could not suggest an entry. You can enter it manually.',
  },
  hi: {
    title: 'AI के साथ साझा करें?',
    parse: 'एंट्री का सुझाव देने के लिए Ari यह विवरण या साझा टेक्स्ट अपने सर्वर के ज़रिए Google Gemini या DeepSeek को भेजता है। इसमें आपकी दर्ज की गई रकम, व्यापारी और निजी जानकारी हो सकती है। इस अनुरोध की अनुमति दें? आप इसके बजाय एंट्री स्वयं भर सकते हैं।',
    chat: 'जवाब देने के लिए Ari आपका संदेश, हाल की चैट और खाते व वित्त से जुड़ी ज़रूरी जानकारी अपने सर्वर के ज़रिए Google Gemini या DeepSeek को भेजता है। इसमें आपका नाम, दर्ज खर्च, आय, बजट, लक्ष्य और कर संबंधी जानकारी हो सकती है। इस अनुरोध की अनुमति दें? मना करने पर भी आप एंट्री स्वयं भर सकते हैं और मनी रिपोर्ट देख सकते हैं।',
    allow: 'इस अनुरोध की अनुमति दें', cancel: 'रद्द करें', categorize: 'AI से सुझाव लें', busy: 'AI से पूछ रहे हैं…', failed: 'एंट्री का सुझाव नहीं मिल सका। आप इसे स्वयं भर सकते हैं।',
  },
  es: {
    title: '¿Compartir con IA?',
    parse: 'Para sugerir un registro, Ari envía esta descripción o texto compartido a través de su servidor a Google Gemini o DeepSeek. Puede incluir importes, comercios y datos personales que hayas introducido. ¿Permites esta solicitud? Puedes seguir introduciendo el registro manualmente.',
    chat: 'Para responder, Ari envía tu mensaje, el chat reciente y el contexto relevante de tu cuenta y tus finanzas a través de su servidor a Google Gemini o DeepSeek. Puede incluir tu nombre, gastos registrados, ingresos, presupuestos, metas y datos fiscales. ¿Permites esta solicitud? Si no aceptas, puedes seguir registrando datos manualmente y consultando los informes.',
    allow: 'Permitir esta solicitud', cancel: 'Cancelar', categorize: 'Sugerir con IA', busy: 'Consultando a la IA…', failed: 'No se pudo sugerir un registro. Puedes introducirlo manualmente.',
  },
  fr: {
    title: 'Partager avec une IA ?',
    parse: 'Pour suggérer une écriture, Ari transmet cette description ou ce texte partagé via son serveur à Google Gemini ou DeepSeek. Cela peut inclure les montants, les commerçants et les données personnelles que vous avez saisis. Autoriser cette demande ? Vous pouvez continuer la saisie manuellement.',
    chat: 'Pour répondre, Ari transmet votre message, la conversation récente et les informations pertinentes de votre compte et de vos finances via son serveur à Google Gemini ou DeepSeek. Cela peut inclure votre nom, dépenses enregistrées, revenus, budgets, objectifs et données fiscales. Autoriser cette demande ? La saisie manuelle et les rapports restent disponibles si vous refusez.',
    allow: 'Autoriser cette demande', cancel: 'Annuler', categorize: 'Suggestion par IA', busy: 'Consultation de l’IA…', failed: 'Impossible de suggérer une écriture. Vous pouvez la saisir manuellement.',
  },
  'pt-BR': {
    title: 'Compartilhar com IA?',
    parse: 'Para sugerir um lançamento, o Ari envia esta descrição ou texto compartilhado pelo servidor ao Google Gemini ou DeepSeek. Isso pode incluir valores, estabelecimentos e dados pessoais que você inseriu. Permitir esta solicitação? Você pode continuar preenchendo manualmente.',
    chat: 'Para responder, o Ari envia sua mensagem, o chat recente e o contexto relevante da sua conta e finanças pelo servidor ao Google Gemini ou DeepSeek. Isso pode incluir nome, gastos registrados, renda, orçamentos, metas e dados tributários. Permitir esta solicitação? Os registros manuais e relatórios continuam disponíveis se você recusar.',
    allow: 'Permitir esta solicitação', cancel: 'Cancelar', categorize: 'Sugerir com IA', busy: 'Consultando a IA…', failed: 'Não foi possível sugerir um lançamento. Você pode preenchê-lo manualmente.',
  },
  ar: {
    title: 'مشاركة البيانات مع الذكاء الاصطناعي؟',
    parse: 'لاقتراح قيد، يرسل Ari هذا الوصف أو النص المشارَك عبر خادمه إلى Google Gemini أو DeepSeek. قد يشمل ذلك المبالغ والتجار والبيانات الشخصية التي أدخلتها. هل تسمح بهذا الطلب؟ يمكنك متابعة الإدخال يدويًا بدلًا من ذلك.',
    chat: 'للإجابة، يرسل Ari رسالتك والمحادثة الأخيرة والمعلومات ذات الصلة بحسابك وأموالك عبر خادمه إلى Google Gemini أو DeepSeek. قد تشمل اسمك والنفقات المسجلة والدخل والميزانيات والأهداف والبيانات الضريبية. هل تسمح بهذا الطلب؟ يبقى الإدخال اليدوي والتقارير متاحين إذا رفضت.',
    allow: 'السماح بهذا الطلب', cancel: 'إلغاء', categorize: 'اقتراح بالذكاء الاصطناعي', busy: 'جارٍ سؤال الذكاء الاصطناعي…', failed: 'تعذّر اقتراح قيد. يمكنك إدخاله يدويًا.',
  },
};

export function getAiPermissionCopy(language: Language): Copy { return copy[language]; }
