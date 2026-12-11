import { DIE_SIZES, STATS, emptyState, icon, safe, actionButton } from './ui.js';
import {
  account, adminView, catalog, characters, characterDetail, characterEdit, collectionExists,
  entryDetails, findRecords, header, home, isCategory, mayEdit, missingView, recordDetail, recordEdit, staff,
} from './views.js';

const main = document.querySelector('#icerik');
const siteHeader = document.querySelector('#header');
const dialog = document.querySelector('#dialog');
const notification = document.querySelector('#notification');
let user = null;
let data = {};
let notified;
let ready = false;
let unavailable = false;
let updatingTokens = false;
let pendingDeletion = null;

async function api(path, method = 'GET', body) {
  const response = await fetch(`/api${path}`, {
    method,
    ...(body === undefined ? {} : {headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),
  });
  if (response.status === 204) return {};
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'İşlem tamamlanamadı. Yeniden deneyin.');
  return result;
}

async function reload() {
  const session = await api('/session');
  user = session.user || null;
  data = user?.mustChangePassword ? {} : await api('/data');
}

function routeParts() {
  return (location.hash.slice(1) || 'ana-sayfa').split('/').map(part => {
    try { return decodeURIComponent(part); } catch { return ''; }
  });
}

function setRoute(route) {
  if (location.hash === `#${route}`) render();
  else location.hash = route;
}

function currentCharacter(id) {
  return (data.characters || []).find(item => item.id === id);
}

function currentRecord(collection, id) {
  return (data[collection] || []).find(item => item.id === id);
}

function render(moveFocus = false) {
  if (!ready) return;
  const route = routeParts();
  const [area,id,mode] = route;
  const courseNames = (data.classes || []).map(record => record.title).filter(Boolean);
  let html;
  if (unavailable) {
    html = emptyState('Okul portalına şu anda ulaşılamıyor.', actionButton('retry','Yeniden dene', 'arrow', 'primary'));
  } else if (user?.mustChangePassword || area === 'hesap' || area === 'giris') {
    html = account(user, id);
  } else if (area === 'ana-sayfa') {
    html = home(data,user);
  } else if (area === 'karakterler') {
    html = characters(data,user,id);
  } else if (area === 'character') {
    const character = currentCharacter(id);
    if (id === 'yeni' && user && (mode !== 'npc' || staff(user))) html = characterEdit({kind:mode === 'npc' ? 'npc' : 'player'},user,data.users);
    else if (character && mode === 'duzenle' && mayEdit(character,user)) html = characterEdit(character,user,data.users);
    else if (character) html = characterDetail(character,user);
  } else if (area === 'yonetim' && staff(user)) {
    html = adminView(data,user);
  } else if (collectionExists(area)) {
    const record = currentRecord(area,id);
    if (id === 'yeni' && staff(user)) html = recordEdit(area,{},courseNames);
    else if (record && mode === 'duzenle' && staff(user)) html = recordEdit(area,record,courseNames);
    else if (record) html = recordDetail(area,record,user,data);
    else if (!id || isCategory(area,id)) html = catalog(area,id,data,user);
  }
  siteHeader.innerHTML = header(user?.mustChangePassword ? ['hesap'] : route,user);
  main.innerHTML = html || missingView();
  const title = main.querySelector('h1')?.textContent;
  document.title = title && area !== 'ana-sayfa' ? `${title} · Apate` : 'Apate · Büyü Akademisi';
  if (moveFocus) {
    window.scrollTo(0,0);
    main.focus({preventScroll:true});
  }
}

function notify(message) {
  clearTimeout(notified);
  notification.textContent = message;
  notified = setTimeout(() => { notification.textContent = ''; },4500);
}

function showError(form, message) {
  const target = form.querySelector('[data-error]');
  if (!target) return;
  target.textContent = message || '';
  target.hidden = !message;
}

function openDialog(title, content) {
  if (dialog.open) dialog.close();
  dialog.innerHTML = `<div class="dialog-body"><header class="dialog-head"><h2 id="dialog-title">${safe(title)}</h2><button class="icon-button" type="button" data-action="close" aria-label="Kapat">${icon('close',18)}</button></header>${content}</div>`;
  dialog.setAttribute('aria-labelledby','dialog-title');
  dialog.showModal();
}

function openSearch() {
  openDialog('Portalde ara','<input type="search" id="site-search" class="search-input" placeholder="Ders, karakter veya kural adı" aria-label="Arama terimi" maxlength="100"><div class="search-results" aria-live="polite"></div>');
  const input = dialog.querySelector('#site-search');
  const results = dialog.querySelector('.search-results');
  results.innerHTML = findRecords(data,'');
  input.addEventListener('input',() => { results.innerHTML = findRecords(data,input.value); });
  input.focus();
}

function openDelete(form) {
  if (!form?.dataset.id) return;
  const collection = form.dataset.collection || 'characters';
  const item = collection === 'characters' ? currentCharacter(form.dataset.id) : currentRecord(collection,form.dataset.id);
  if (!item) return;
  const destination = collection === 'characters' ? `karakterler${item.kind === 'npc' ? '/npc' : ''}` : collection;
  pendingDeletion = {collection,id:item.id,destination};
  openDialog('Kaydı sil',`<p><strong>${safe(item.title || item.name)}</strong> kalıcı olarak silinecek.</p><p class="form-error" data-error hidden role="alert"></p><div class="action-row">${actionButton('close','Vazgeç')}${actionButton('confirm-delete','Sil','trash','danger')}</div>`);
  dialog.querySelector('.action-row [data-action="close"]').focus();
}

async function changeTokens(button,direction) {
  const wrapper = button.closest('[data-character]');
  const current = currentCharacter(wrapper?.dataset.character);
  if (!current || !mayEdit(current,user) || updatingTokens) return;
  updatingTokens = true;
  wrapper.querySelectorAll('button').forEach(control => { control.disabled = true; });
  try {
    const {character} = await api(`/characters/${encodeURIComponent(current.id)}`,'PATCH',{adversityDelta:direction});
    Object.assign(current,character);
    wrapper.querySelector('[data-token-count]').textContent = String(current.sheet.adversity);
  } catch (error) {
    notify(error.message);
  } finally {
    updatingTokens = false;
    wrapper.querySelectorAll('button').forEach(control => { control.disabled = false; });
  }
}

function fairDie(sides) {
  const buffer = new Uint32Array(1);
  const bounds = 2 ** 32;
  const limit = bounds - bounds % sides;
  do { crypto.getRandomValues(buffer); } while (buffer[0] >= limit);
  return buffer[0] % sides + 1;
}

function handleRoll(form, setup, planned) {
  const die = Number(setup.get('die'));
  if (!DIE_SIZES.includes(die)) return;
  const magic = !planned && setup.has('magic');
  const modifier = Number(setup.get('modifier')) || 0;
  const difficulty = Number(setup.get('difficulty')) || 0;
  const dice = magic ? [die,4] : [die];
  const results = dice.map(sides => [planned ? sides / 2 : fairDie(sides)]);
  let raw = results.reduce((sum,rolls) => sum + rolls[0],0);
  if (!planned) {
    results.forEach((rolls,identifier) => {
      const sides = dice[identifier];
      while (rolls.at(-1) === sides && (!difficulty || raw < difficulty)) {
        const next = fairDie(sides);
        rolls.push(next);
        raw += next;
      }
    });
  }
  const total = raw + modifier;
  const details = results.map((rolls,identifier) => `d${dice[identifier]} ${rolls.join(' + ')}`).join(' · ');
  const verdict = difficulty ? ` · ${total >= difficulty ? 'Başarılı' : 'Başarısız'}` : '';
  const bonus = modifier ? ` · değiştirici ${modifier > 0 ? '+' : ''}${modifier}` : '';
  const output = form.querySelector('output');
  output.innerHTML = `<strong>${total}</strong> ${planned ? 'Planlı deneme · ' : ''}${details}${bonus}${verdict}`;
  output.hidden = false;
}

function readPortrait(file) {
  if (!file?.size) return Promise.resolve(null);
  if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 1024 * 1024) throw new Error('Portre en fazla 1 MB boyutunda bir PNG, JPEG veya WebP olmalı.');
  return new Promise((resolve,reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => resolve(reader.result), {once:true});
    reader.addEventListener('error', () => reject(new Error('Portre dosyası okunamadı.')), {once:true});
    reader.readAsDataURL(file);
  });
}

async function submitRecord(form, values) {
  const {collection,id} = form.dataset;
  const old = currentRecord(collection,id);
  const details = {...old?.details,...entryDetails(collection,values)};
  if (['notes','exams'].includes(collection)) {
    const lesson = (data.classes || []).find(item => item.title === details.course);
    details.classId = lesson?.id || '';
  }
  const payload = {title:String(values.get('title')).trim(),summary:String(values.get('summary')).trim(),body:String(values.get('body')).trim(),visibility:values.get('visibility'),details};
  const {entry} = await api(`/${collection}${id ? `/${encodeURIComponent(id)}` : ''}`,id ? 'PUT' : 'POST', payload);
  await reload();
  setRoute(`${collection}/${encodeURIComponent(entry?.id || id)}`);
  notify('Kayıt kaydedildi.');
}

async function submitCharacter(form, values) {
  const {id,kind} = form.dataset;
  const old = currentCharacter(id);
  const sheet = {...old?.sheet};
  for (const [key,value] of values) {
    if (!['name','ownerId','visibility','portrait','removePortrait'].includes(key)) sheet[key] = String(value).trim();
  }
  const dice = STATS.map(([key]) => Number(sheet[key]));
  if (new Set(dice).size !== DIE_SIZES.length || dice.some(die => !DIE_SIZES.includes(die))) throw new Error('Her özellik için farklı bir zar seçin.');
  STATS.forEach(([key],index) => { sheet[key] = dice[index]; });
  sheet.adversity = Number(sheet.adversity);
  if (values.has('removePortrait')) sheet.portrait = '';
  const portrait = await readPortrait(values.get('portrait'));
  if (portrait) sheet.portrait = portrait;
  const ownerId = values.get('ownerId') || old?.ownerId || (kind === 'player' ? user.id : null);
  const payload = {name:String(values.get('name')).trim(),kind,ownerId,visibility:values.get('visibility') || old?.visibility || 'everyone',sheet};
  const {character} = await api(`/characters${id ? `/${encodeURIComponent(id)}` : ''}`,id ? 'PUT' : 'POST', payload);
  await reload();
  setRoute(`character/${encodeURIComponent(character?.id || id)}`);
  notify('Karakter kâğıdı kaydedildi.');
}

document.addEventListener('submit',async event => {
  const form = event.target.closest('form[data-form]');
  if (!form) return;
  event.preventDefault();
  const values = new FormData(form);
  const action = form.dataset.form;
  if (action === 'roll') return handleRoll(form,values,event.submitter?.value === 'planned');
  showError(form,'');
  const submit = form.querySelector('button[type=submit]');
  if (submit?.disabled) return;
  if (submit) submit.disabled = true;
  try {
    if (action === 'login') {
      const payload = {username:values.get('username'),password:values.get('password')};
      await api('/login','POST',payload);
      await reload();
      setRoute(user?.mustChangePassword ? 'hesap/parola' : 'ana-sayfa');
    } else if (action === 'password') {
      const newPassword = values.get('newPassword');
      if (newPassword !== values.get('confirmPassword')) throw new Error('Yeni parolalar eşleşmiyor.');
      const payload = {currentPassword:values.get('currentPassword'),newPassword};
      await api('/password','POST',payload);
      await reload();
      setRoute('ana-sayfa');
      notify('Parola güncellendi.');
    } else if (action === 'record') {
      await submitRecord(form,values);
    } else if (action === 'character') {
      await submitCharacter(form,values);
    }
  } catch (error) {
    showError(form,error.message);
  } finally {
    if (submit) submit.disabled = false;
  }
});

document.addEventListener('click',async event => {
  if (event.target.closest('.skip-link')) {
    event.preventDefault();
    main.focus();
    return;
  }
  if (event.target.closest('a[href^="#"]') && dialog.open) dialog.close();
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const action = button.dataset.action;
  if (action === 'search') openSearch();
  if (action === 'close') dialog.close();
  if (action === 'print') window.print();
  if (action === 'retry') location.reload();
  if (action === 'delete') openDelete(button.closest('form'));
  if (action === 'token-minus' || action === 'token-plus') await changeTokens(button,action === 'token-plus' ? 1 : -1);
  if (action === 'choose-die') {
    const selector = main.querySelector('#zar-panel select');
    if (selector) {
      selector.value = button.dataset.die;
      selector.focus();
    }
  }
  if (action === 'logout') {
    button.disabled = true;
    try {
      await api('/logout','POST',{});
      user = null;
      data = {};
      render();
      await reload();
      setRoute('ana-sayfa');
    } catch (error) { notify(error.message); } finally { button.disabled = false; }
  }
  if (action === 'confirm-delete' && pendingDeletion) {
    button.disabled = true;
    const {collection,id,destination} = pendingDeletion;
    try {
      await api(`/${collection}/${encodeURIComponent(id)}`,'DELETE');
      dialog.close();
      await reload();
      setRoute(destination);
      notify('Kayıt silindi.');
    } catch (error) { showError(dialog,error.message); } finally { button.disabled = false; }
  }
});

dialog.addEventListener('close',() => { pendingDeletion = null; });
main.addEventListener('change',event => {
  if (event.target.matches('[data-form="roll"] [name="magic"]')) {
    const planned = event.target.form.querySelector('button[value="planned"]');
    planned.disabled = event.target.checked;
    planned.title = event.target.checked ? 'Planlı deneme için büyü zarını kapatın.' : '';
  }
});
window.addEventListener('hashchange',() => render(true));
try {
  await reload();
} catch {
  unavailable = true;
} finally {
  ready = true;
  render();
}
