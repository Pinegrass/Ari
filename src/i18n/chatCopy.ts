import type {Language} from './languages';
const copy:Record<Language,{intro:string;connectionError:string}>={
 en:{intro:"Hey! 👋 I'm Tomo, your personal finance coach. How can I help you build better money habits today?",connectionError:"Sorry, I'm having trouble connecting right now. Please try again in a moment."},
 hi:{intro:'नमस्ते! 👋 मैं Tomo हूँ। आज पैसों की बेहतर आदतें बनाने में मैं आपकी कैसे मदद कर सकता हूँ?',connectionError:'अभी कनेक्ट करने में समस्या हो रही है। कृपया थोड़ी देर में फिर कोशिश करें।'},
 es:{intro:'¡Hola! 👋 Soy Tomo. ¿Cómo puedo ayudarte hoy a crear mejores hábitos con tu dinero?',connectionError:'No puedo conectarme en este momento. Vuelve a intentarlo dentro de un momento.'},
 fr:{intro:'Bonjour ! 👋 Je suis Tomo. Comment puis-je vous aider à prendre de meilleures habitudes avec votre argent aujourd’hui ?',connectionError:'La connexion est indisponible pour le moment. Veuillez réessayer dans un instant.'},
 'pt-BR':{intro:'Oi! 👋 Sou o Tomo. Como posso ajudar você a criar hábitos melhores com seu dinheiro hoje?',connectionError:'Não consegui me conectar agora. Tente novamente em alguns instantes.'},
 ar:{intro:'مرحبًا! 👋 أنا تومو. كيف يمكنني مساعدتك اليوم على بناء عادات مالية أفضل؟',connectionError:'يتعذر الاتصال حاليًا. يُرجى المحاولة مجددًا بعد قليل.'},
};
export const getChatCopy=(language:Language)=>copy[language];
export const isChatIntroduction=(text:string)=>Object.values(copy).some(value=>value.intro===text);
