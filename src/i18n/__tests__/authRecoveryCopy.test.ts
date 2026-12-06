import {phrase} from '../phrases';
import {languages} from '../languages';
import {AUTH_RECOVERY_MESSAGES} from '../../lib/authLifecycle';
it.each(Object.keys(languages))('%s has actionable localized auth recovery copy',language=>{
 for(const message of Object.values(AUTH_RECOVERY_MESSAGES)){
  const text=phrase(language,message);expect(text.trim()).not.toBe('');
  if(language!=='en')expect(text).not.toBe(message);
 }
});
