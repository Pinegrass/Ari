import type {Language} from './languages';

const en = {
  explore:'Explore without an account', title:'Money tools',
  intro:'Use these calculators without signing in.',
  currency:'Calculator currency', chooseCurrency:'Choose currency',
  privacy:'Your inputs stay on this screen and are cleared when you leave.',
  budget:'Budget calculator', income:'Monthly income', expenses:'Monthly expenses', difference:'Income minus expenses',
  savings:'Savings calculator', target:'Target amount', saved:'Already saved', monthly:'Save each month', months:'Months to reach this goal', reached:'Goal amount already reached',
  split:'Split a bill', total:'Bill total', people:'Number of people (1–100)', shares:'Equal split, rounded to this currency',
  calculate:'Calculate', invalid:'Check every amount and this currency’s decimal places. For a bill, enter 1 to 100 people.',
  limits:'Estimates use only your inputs. Interest, fees and price changes are not included.',
  account:'Your personal account', accountHelp:'Sign in to save entries, sync devices, share expenses and get reports from your own records.',
  signIn:'Sign in', clear:'Clear inputs', back:'Go back',
} as const;
type Copy = Record<keyof typeof en, string>;
const copies: Record<Language, Copy> = {
  en,
  hi:{
    currency:'कैलकुलेटर की मुद्रा', chooseCurrency:'मुद्रा चुनें',
    explore:'बिना खाते के देखें', title:'पैसों के टूल', intro:'साइन इन किए बिना इन कैलकुलेटर का उपयोग करें।', privacy:'आपकी भरी जानकारी इसी स्क्रीन पर रहती है और इसे छोड़ने पर मिट जाती है।',
    budget:'बजट कैलकुलेटर', income:'मासिक आमदनी', expenses:'मासिक खर्च', difference:'आमदनी और खर्च का अंतर',
    savings:'बचत कैलकुलेटर', target:'लक्ष्य की रकम', saved:'पहले से बचाई रकम', monthly:'हर महीने की बचत', months:'लक्ष्य तक पहुँचने के महीने', reached:'लक्ष्य की रकम पहले ही पूरी है',
    split:'बिल बाँटें', total:'कुल बिल', people:'लोगों की संख्या (1–100)', shares:'मुद्रा के दशमलव अंकों के अनुसार बराबर बँटवारा', calculate:'हिसाब करें',
    invalid:'हर रकम और मुद्रा के दशमलव अंक जाँचें। बिल के लिए 1 से 100 लोग भरें।', limits:'अनुमान केवल आपकी भरी जानकारी पर आधारित हैं। ब्याज, फ़ीस और कीमतों के बदलाव शामिल नहीं हैं।',
    account:'आपका निजी खाता', accountHelp:'एंट्री सेव करने, डिवाइस सिंक करने, साझा खर्च रखने और अपने रिकॉर्ड की रिपोर्ट पाने के लिए साइन इन करें।', signIn:'साइन इन करें', clear:'भरी जानकारी मिटाएँ', back:'वापस जाएँ',
  },
  es:{
    currency:'Moneda de la calculadora', chooseCurrency:'Elegir moneda',
    explore:'Explorar sin cuenta', title:'Herramientas de dinero', intro:'Usa estas calculadoras sin iniciar sesión.', privacy:'Los datos permanecen en esta pantalla y se borran al salir.',
    budget:'Calculadora de presupuesto', income:'Ingresos mensuales', expenses:'Gastos mensuales', difference:'Ingresos menos gastos',
    savings:'Calculadora de ahorro', target:'Importe objetivo', saved:'Ahorro actual', monthly:'Ahorro mensual', months:'Meses para alcanzar el objetivo', reached:'El importe objetivo ya se ha alcanzado',
    split:'Dividir una cuenta', total:'Total de la cuenta', people:'Número de personas (1–100)', shares:'Reparto igual, redondeado a esta moneda', calculate:'Calcular',
    invalid:'Comprueba cada importe y los decimales de esta moneda. Para una cuenta, indica entre 1 y 100 personas.', limits:'Las estimaciones solo usan los datos introducidos. No incluyen intereses, comisiones ni cambios de precios.',
    account:'Tu cuenta personal', accountHelp:'Inicia sesión para guardar movimientos, sincronizar dispositivos, compartir gastos y obtener informes de tus propios registros.', signIn:'Iniciar sesión', clear:'Borrar datos', back:'Volver',
  },
  fr:{
    currency:'Devise de la calculatrice', chooseCurrency:'Choisir une devise',
    explore:'Explorer sans compte', title:'Outils financiers', intro:'Utilisez ces calculatrices sans vous connecter.', privacy:'Vos données restent sur cet écran et sont effacées lorsque vous le quittez.',
    budget:'Calculatrice de budget', income:'Revenus mensuels', expenses:'Dépenses mensuelles', difference:'Revenus moins dépenses',
    savings:'Calculatrice d’épargne', target:'Montant cible', saved:'Épargne actuelle', monthly:'Épargne mensuelle', months:'Mois pour atteindre cet objectif', reached:'Le montant cible est déjà atteint',
    split:'Partager une addition', total:'Total de l’addition', people:'Nombre de personnes (1–100)', shares:'Partage égal, arrondi selon cette devise', calculate:'Calculer',
    invalid:'Vérifiez chaque montant et les décimales de cette devise. Pour une addition, indiquez de 1 à 100 personnes.', limits:'Les estimations utilisent uniquement vos données. Les intérêts, frais et variations de prix ne sont pas inclus.',
    account:'Votre compte personnel', accountHelp:'Connectez-vous pour enregistrer vos opérations, synchroniser vos appareils, partager des dépenses et obtenir des rapports sur vos propres données.', signIn:'Se connecter', clear:'Effacer les données', back:'Retour',
  },
  'pt-BR':{
    currency:'Moeda da calculadora', chooseCurrency:'Escolher moeda',
    explore:'Explorar sem conta', title:'Ferramentas financeiras', intro:'Use estas calculadoras sem entrar em uma conta.', privacy:'Os dados ficam nesta tela e são apagados quando você sai dela.',
    budget:'Calculadora de orçamento', income:'Renda mensal', expenses:'Despesas mensais', difference:'Renda menos despesas',
    savings:'Calculadora de poupança', target:'Valor da meta', saved:'Valor já poupado', monthly:'Poupança mensal', months:'Meses para alcançar a meta', reached:'O valor da meta já foi alcançado',
    split:'Dividir uma conta', total:'Total da conta', people:'Número de pessoas (1–100)', shares:'Divisão igual, arredondada para esta moeda', calculate:'Calcular',
    invalid:'Confira cada valor e as casas decimais desta moeda. Para uma conta, informe de 1 a 100 pessoas.', limits:'As estimativas usam apenas os dados informados. Não incluem juros, taxas ou mudanças de preços.',
    account:'Sua conta pessoal', accountHelp:'Entre para salvar lançamentos, sincronizar dispositivos, compartilhar despesas e receber relatórios dos seus próprios registros.', signIn:'Entrar', clear:'Limpar dados', back:'Voltar',
  },
  ar:{
    currency:'عملة الحاسبة', chooseCurrency:'اختر العملة',
    explore:'استكشف دون حساب', title:'أدوات المال', intro:'استخدم هذه الحاسبات دون تسجيل الدخول.', privacy:'تبقى مدخلاتك على هذه الشاشة وتُمسح عند مغادرتها.',
    budget:'حاسبة الميزانية', income:'الدخل الشهري', expenses:'المصروفات الشهرية', difference:'الدخل ناقص المصروفات',
    savings:'حاسبة الادخار', target:'المبلغ المستهدف', saved:'المدخرات الحالية', monthly:'الادخار الشهري', months:'الأشهر اللازمة للوصول إلى الهدف', reached:'تم الوصول إلى المبلغ المستهدف بالفعل',
    split:'تقسيم الفاتورة', total:'إجمالي الفاتورة', people:'عدد الأشخاص (1–100)', shares:'تقسيم متساوٍ مع التقريب حسب العملة', calculate:'احسب',
    invalid:'تحقق من كل مبلغ ومن المنازل العشرية للعملة. للفاتورة، أدخل عددًا من 1 إلى 100 شخص.', limits:'تعتمد التقديرات على مدخلاتك فقط. ولا تشمل الفوائد أو الرسوم أو تغيرات الأسعار.',
    account:'حسابك الشخصي', accountHelp:'سجّل الدخول لحفظ القيود ومزامنة الأجهزة ومشاركة المصروفات والحصول على تقارير من سجلاتك الخاصة.', signIn:'تسجيل الدخول', clear:'مسح المدخلات', back:'رجوع',
  },
};
export function publicToolsCopy(language: Language): Copy { return copies[language] ?? copies.en; }
