import type {Language} from './languages';
const copies:Record<Language,{title:string;message:string;stop:string;error:string}>={
 en:{title:'Stop future repeats?',message:'Recorded entries, including the first entry, will stay. This stops future repeats; it does not delete past income or spending.',stop:'Stop series',error:'Could not confirm the change. Check your connection and try again.'},
 hi:{title:'आगे की दोहराई जाने वाली एंट्री रोकें?',message:'पहली एंट्री सहित दर्ज रिकॉर्ड बने रहेंगे। इससे आगे की दोहराई जाने वाली एंट्री रुकेंगी; पिछली आय या खर्च नहीं हटेंगे।',stop:'दोहराव रोकें',error:'बदलाव की पुष्टि नहीं हो सकी। कनेक्शन जाँचकर दोबारा कोशिश करें।'},
 es:{title:'¿Detener futuras repeticiones?',message:'Se conservarán las entradas registradas, incluida la primera. Esto detiene futuras repeticiones; no elimina ingresos ni gastos anteriores.',stop:'Detener serie',error:'No se pudo confirmar el cambio. Comprueba la conexión e inténtalo de nuevo.'},
 fr:{title:'Arrêter les prochaines répétitions ?',message:'Les opérations enregistrées, y compris la première, sont conservées. Cela arrête les prochaines répétitions sans supprimer les revenus ni les dépenses passés.',stop:'Arrêter la série',error:'Impossible de confirmer la modification. Vérifiez la connexion et réessayez.'},
 'pt-BR':{title:'Parar as próximas repetições?',message:'Os registros existentes, incluindo o primeiro, serão mantidos. Isso interrompe as próximas repetições sem excluir receitas ou despesas anteriores.',stop:'Parar série',error:'Não foi possível confirmar a alteração. Verifique a conexão e tente novamente.'},
 ar:{title:'إيقاف التكرارات المستقبلية؟',message:'ستبقى السجلات المسجلة، بما فيها السجل الأول. يوقف هذا التكرارات المستقبلية ولا يحذف الدخل أو الإنفاق السابق.',stop:'إيقاف السلسلة',error:'تعذر تأكيد التغيير. تحقق من اتصالك وحاول مرة أخرى.'},
};
export const getRecurringCopy=(language:Language='en')=>copies[language]??copies.en;
