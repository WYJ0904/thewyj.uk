import { t } from '../core/i18n.js?release=20261219-aeris-task62-fluid-navigation';
import {NEW_PASSWORD_MIN_LENGTH,passwordChecks,passwordIssues} from './password-policy.js?release=20261219-aeris-task62-fluid-navigation';
let fieldSerial=0;
globalThis.document?.addEventListener?.('aeris-language-change', () => {
  document.querySelectorAll('[data-password-visibility-attached]').forEach(input => {
    input.dispatchEvent(new Event('aeris-password-language'));
  });
});

export function wirePasswordVisibility(input) {
  if(!input || input.dataset.passwordVisibilityAttached)return;
  input.dataset.passwordVisibilityAttached='true';
  const oldGroup=input.closest('.secret-input-row,.admin-secret-input-wrap');
  if(oldGroup?.querySelector('button'))return;
  const group=document.createElement('span');group.className='task27-password-input';input.before(group);group.append(input);
  const label=group.closest('label');
  if(label){if(!input.id)input.id=`task27Password${++fieldSerial}`;label.htmlFor=input.id;label.after(group);}
  const button=document.createElement('button');button.type='button';button.setAttribute('aria-pressed','false');
  if(input.id)button.setAttribute('aria-controls',input.id);
  const update = () => {
    const shown = input.type === 'text';
    button.textContent = t(shown ? 'common.hide' : 'auth.show');
    button.setAttribute('aria-label', t(shown ? 'auth.hidePassword' : 'auth.showPassword'));
    button.setAttribute('aria-pressed', String(shown));
  };
  button.addEventListener('click', () => { input.type = input.type === 'password' ? 'text' : 'password'; update(); });
  input.addEventListener('aeris-password-language', update);
  group.append(button);
  update();
}
export function wireNewPasswordField(input) {
  if(!input || input.dataset.passwordPolicyAttached)return;
  input.dataset.passwordPolicyAttached='true';input.minLength=NEW_PASSWORD_MIN_LENGTH;input.maxLength=256;
  wirePasswordVisibility(input);
  const feedback=document.createElement('div');feedback.className='task27-password-requirements';feedback.id=(input.id||'task27NewPassword')+'Requirements';feedback.setAttribute('aria-live','polite');
  const list=document.createElement('ul');feedback.append(list);
  const items=passwordChecks('').slice(0,5).map(check=>{const item=document.createElement('li');item.dataset.passwordRule=check.key;list.append(item);return item;});
  const error=document.createElement('p');error.className='error';feedback.append(error);
  (input.closest('.task27-password-input,.secret-input-row') || input).after(feedback);
  input.setAttribute('aria-describedby',[input.getAttribute('aria-describedby'),feedback.id].filter(Boolean).join(' '));
  const label = check => t('auth.' + check.key, {min:NEW_PASSWORD_MIN_LENGTH});
  const update=()=>{const checks=passwordChecks(input.value);checks.slice(0,5).forEach((check,i)=>{items[i].textContent=`${check.valid?'✓':'○'} ${label(check)}${check.valid?t('auth.met'):''}`;items[i].dataset.met=String(check.valid);});const issues=passwordIssues(input.value);input.setCustomValidity(input.value&&issues.length?issues.map(label).join('；'):'');error.textContent=issues.filter(issue=>['maximum','control','common'].includes(issue.key)).map(label).join('；');};
  input.addEventListener('aeris-password-language',update);
  input.addEventListener('input',update);input.addEventListener('change',update);update();
}
