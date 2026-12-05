const translations: Record<string, [string, string, string, string, string]> = {
  "Different currency": [
    "अलग मुद्रा",
    "Moneda diferente",
    "Devise différente",
    "Moeda diferente",
    "عملة مختلفة"
  ],
  "This goal uses a different currency. Its amounts will not be converted.": [
    "इस लक्ष्य की मुद्रा अलग है। इसकी राशियाँ बदली नहीं जाएँगी।",
    "Este objetivo usa otra moneda. Sus importes no se convertirán.",
    "Cet objectif utilise une autre devise. Ses montants ne seront pas convertis.",
    "Esta meta usa outra moeda. Os valores não serão convertidos.",
    "يستخدم هذا الهدف عملة مختلفة. لن تُحوّل مبالغه."
  ],
  "Confirm goal currency": [
    "लक्ष्य की मुद्रा की पुष्टि करें",
    "Confirmar moneda del objetivo",
    "Confirmer la devise de l’objectif",
    "Confirmar moeda da meta",
    "تأكيد عملة الهدف"
  ],
  "Confirm that this goal's existing amounts are in {currency}. Cancel if you are unsure.": [
    "पुष्टि करें कि इस लक्ष्य की मौजूदा राशियाँ {currency} में हैं। निश्चित न हों तो रद्द करें।",
    "Confirma que los importes existentes de este objetivo están en {currency}. Cancela si no estás seguro.",
    "Confirmez que les montants existants de cet objectif sont en {currency}. Annulez en cas de doute.",
    "Confirme que os valores existentes desta meta estão em {currency}. Cancele se não tiver certeza.",
    "أكد أن المبالغ الحالية لهذا الهدف بعملة {currency}. ألغِ إذا لم تكن متأكدًا."
  ],
  "Could not confirm this goal currency.": [
    "इस लक्ष्य की मुद्रा की पुष्टि नहीं हो सकी।",
    "No se pudo confirmar la moneda de este objetivo.",
    "Impossible de confirmer la devise de cet objectif.",
    "Não foi possível confirmar a moeda desta meta.",
    "تعذر تأكيد عملة هذا الهدف."
  ],
  "Previous contribution": [
    "पिछली बचत राशि",
    "Aportación anterior",
    "Versement précédent",
    "Contribuição anterior",
    "المساهمة السابقة"
  ],
  "Retry the saved contribution before starting another.": [
    "नई राशि जोड़ने से पहले सहेजी गई राशि को फिर भेजें।",
    "Reintenta la aportación guardada antes de iniciar otra.",
    "Réessayez le versement enregistré avant d’en commencer un autre.",
    "Tente novamente a contribuição salva antes de iniciar outra.",
    "أعد محاولة المساهمة المحفوظة قبل بدء مساهمة أخرى."
  ],
  "Retry saved contribution": [
    "सहेजी गई राशि फिर भेजें",
    "Reintentar aportación guardada",
    "Réessayer le versement enregistré",
    "Tentar contribuição salva novamente",
    "إعادة محاولة المساهمة المحفوظة"
  ],
  "Currency unconfirmed": [
    "मुद्रा की पुष्टि बाकी है",
    "Moneda sin confirmar",
    "Devise non confirmée",
    "Moeda não confirmada",
    "العملة غير مؤكدة"
  ],
  "Totals include only goals confirmed in {currency}.": [
    "कुल में केवल {currency} में पुष्ट लक्ष्य शामिल हैं।",
    "Los totales solo incluyen objetivos confirmados en {currency}.",
    "Les totaux incluent uniquement les objectifs confirmés en {currency}.",
    "Os totais incluem apenas metas confirmadas em {currency}.",
    "تشمل الإجماليات الأهداف المؤكدة بعملة {currency} فقط."
  ]
};
const languages = ['hi', 'es', 'fr', 'pt-BR', 'ar'];
export const goalSafetyPhrases: Record<string, Record<string, string>> = Object.fromEntries(
  languages.map((language, index) => [language,
    Object.fromEntries(Object.entries(translations).map(([source, values]) => [source, values[index]]))]),
);
