import {
  DAYS, WEEKDAYS, DIE_SIZES, ROLE_LABELS, SHEET_GROUPS, STATS, PICREW,
  actionButton, badge, backLink, emptyState, field, icon, initials, portraitUrl, readableDate, safe, safeUrl,
} from './ui.js';

const EDGES = {
  classes: ['Ders programı', 'Ders', 'calendar', 'Haftalık ders saatleri, sınıflar ve eğitmenler.'],
  instructors: ['Eğitmenler', 'Eğitmen', 'school', 'Akademinin eğitmen kadrosu.'],
  students: ['Öğrenciler', 'Öğrenci', 'users', 'Akademinin öğrenci rehberi.'],
  notes: ['Ders notları', 'Ders notu', 'file', 'Derslerde dağıtılan metinler ve çalışma malzemeleri.'],
  exams: ['Sınavlar', 'Sınav', 'pencil', 'Sınav tarihleri, salonlar ve kapsam.'],
  library: ['Kütüphane', 'Kaynak', 'book', 'Oyun el kitabı, hızlı başvuru ve resmî yayınlar.'],
  abilities: ['Yetenekler ve güçler', 'Yetenek veya güç', 'sparkles', 'Masanızın beceri, güç ve büyü kayıtları.'],
};

const LIBRARY_TABS = ['El Kitabı', 'Hızlı Başvuru', 'Resmî Kaynak'];
const ABILITY_TABS = ['Beceri', 'Güç', 'Büyü'];
const SCHOOL_TABS = ['classes', 'instructors', 'students', 'notes', 'exams'];
const ENTITY_FIELDS = {
  classes: [['day', 'Gün', 'select', [['', 'Gün seçin'], ...DAYS]], ['time', 'Başlangıç', 'time'], ['endTime', 'Bitiş', 'time'], ['room', 'Derslik'], ['instructor', 'Eğitmen'], ['year', 'Sınıf düzeyi']],
  instructors: [['role', 'Unvan'], ['subject', 'Uzmanlık'], ['room', 'Oda'], ['initials', 'Rozet harfleri']],
  students: [['year', 'Sınıf'], ['house', 'Hane'], ['club', 'Kulüp'], ['initials', 'Rozet harfleri']],
  notes: [['course', 'Ders'], ['author', 'Hazırlayan'], ['date', 'Not tarihi', 'date']],
  exams: [['course', 'Ders'], ['date', 'Sınav tarihi', 'date'], ['time', 'Saat', 'time'], ['room', 'Yer'], ['format', 'Sınav biçimi']],
  library: [['category', 'Bölüm', 'select', LIBRARY_TABS], ['url', 'Kaynak bağlantısı', 'url'], ['source', 'Kaynak adı']],
  abilities: [['category', 'Tür', 'select', ABILITY_TABS], ['course', 'İlgili ders'], ['cost', 'Kullanım koşulu veya maliyet'], ['rule', 'Kural türü']],
};

const dateFields = new Set(['date']);
const metadataHidden = new Set(['category','url','source','initials']);
const filterKey = label => String(label ?? '').toLocaleLowerCase('tr').replace(/[^a-zğışçöü0-9]/gu, '');
const entryRoute = (collection, record) => `${collection}/${encodeURIComponent(record.id)}`;
const join = values => values.filter(Boolean).join(' · ');
const link = (route, title, symbol, style = 'button secondary') => `<a class="${style}" href="#${safe(route)}">${symbol ? icon(symbol, 17) : ''}${safe(title)}</a>`;
const closeStatus = '<p class="form-error" data-error hidden role="alert"></p>';
const bySeries = (first, second) => String(first ?? '').localeCompare(String(second ?? ''), 'tr');

export function staff(user) {
  return Boolean(user && !user.mustChangePassword && ['storyteller','admin'].includes(user.role));
}

export function mayEdit(character, user) {
  return staff(user) || Boolean(user && !user.mustChangePassword && user.id === character.ownerId && character.kind === 'player');
}

export function header(route, user) {
  const area = route[0];
  const navItems = [
    ['ana-sayfa', 'Ana Sayfa', ['ana-sayfa']], ['karakterler', 'Karakterler', ['karakterler', 'character']],
    ['classes', 'Akademi', SCHOOL_TABS], ['library', 'Kütüphane', ['library']], ['abilities', 'Yetenekler', ['abilities']],
    ...(staff(user) ? [['yonetim', 'Yönetim', ['yonetim']]] : []),
  ];
  return `<div class="container header-content">
    <a class="brand" href="#ana-sayfa" aria-label="Apate ana sayfası"><img src="/images/apate-mark.svg" alt="" width="38" height="38"><span><strong>APATE</strong><small>Büyü Akademisi</small></span></a>
    <nav class="site-nav" aria-label="Ana menü">${navItems.map(([url,title,areas]) => `<a href="#${url}"${areas.includes(area) ? ' aria-current="page"' : ''}>${title}</a>`).join('')}</nav>
    <div class="header-actions">
      <button type="button" class="icon-button" data-action="search" title="Ara" aria-label="Portalde ara">${icon('search', 18)}</button>
      ${user ? link('hesap', user.username, 'user') : link('giris', 'Giriş yap', 'logIn')}
    </div>
  </div>`;
}

function pageHead(title, symbol, category, description = '', actions = '', className = '') {
  return `<header class="page-head ${className}"><div><p class="kicker">${icon(symbol, 14)}${safe(category)}</p><h1>${safe(title)}</h1>${description ? `<p>${safe(description)}</p>` : ''}</div>${actions ? `<div class="action-row">${actions}</div>` : ''}</header>`;
}

function sectionHead(title, route, label) {
  return `<div class="section-head"><h2>${title}</h2>${route ? link(route, label, 'arrow', 'text-link') : ''}</div>`;
}

function quickTile(route, title, text, symbol) {
  return `<a class="quick-card" href="#${route}"><span class="tile-icon">${icon(symbol, 18)}</span><div><h3>${title}</h3><p>${text}</p></div>${icon('arrow', 17)}</a>`;
}

function dashboardRows(items, collection, subtitle, leading) {
  if (!items.length) return emptyState('Henüz kayıt eklenmedi.');
  return `<ol class="row-list">${items.map(item => `<li><a class="row-link" href="#${entryRoute(collection, item)}">${leading(item)}<span><strong>${safe(item.title)}</strong><small>${safe(subtitle(item))}</small></span>${icon('chevron', 16)}</a></li>`).join('')}</ol>`;
}

export function home(data, user) {
  const classes = [...(data.classes || [])].sort((a,b) => (DAYS.indexOf(a.details.day) - DAYS.indexOf(b.details.day)) || bySeries(a.details.time || '',b.details.time || '')).slice(0,3);
  const exams = [...(data.exams || [])].sort((a,b) => bySeries(a.details.date || 'z',b.details.date || 'z')).slice(0,3);
  const mine = (data.characters || []).find(character => character.ownerId === user?.id && character.kind === 'player');
  return `<section class="hero" aria-labelledby="academy-title"><div class="hero-content">
      <p class="kicker">${icon('sparkles', 16)} Kids on Brooms · Öğrenci portalı</p>
      <h1 id="academy-title"><span>Apate</span><span>Büyü Akademisi</span></h1>
      <p>Ders programını aç, karakter kâğıdına ulaş ya da oyun sırasında bir kurala göz at.</p>
      <div class="action-row">${link(mine ? `character/${encodeURIComponent(mine.id)}` : 'karakterler', 'Karakter kâğıtları', 'card', 'button primary')}${link('library/elkitabı', 'Oyun el kitabı', 'book')}</div>
    </div></section>
    <section class="dashboard-section">${sectionHead('Hızlı erişim')}<div class="quick-grid">
      ${quickTile('classes', 'Ders programı', 'Haftalık çizelge ve derslikler', 'calendar')}
      ${quickTile('instructors', 'Okul rehberi', 'Eğitmenler ve öğrenciler', 'school')}
      ${quickTile('library/hızlıbaşvuru', 'Hızlı başvuru', 'Zar, büyü ve jeton kuralları', 'lantern')}
      ${quickTile('abilities', 'Yetenekler ve güçler', 'Beceriler, güçler ve büyüler', 'sparkles')}
    </div></section>
    <div class="dashboard-section panel-grid">
      <section>${sectionHead('Haftanın dersleri', 'classes', 'Programı aç')}<div class="panel">${dashboardRows(classes, 'classes', item => join([item.details.day,item.details.instructor,item.details.room]), item => `<time class="row-date">${safe(item.details.time || '—')}</time>`)}</div></section>
      <section>${sectionHead('Sınav takvimi', 'exams', 'Tüm sınavlar')}<div class="panel">${dashboardRows(exams, 'exams', item => join([item.details.course,item.details.room]), item => `<time class="row-date">${safe(readableDate(item.details.date, true) || '—')}</time>`)}</div></section>
    </div>
  `;
}

function schoolTabs(current) {
  return `<nav class="tabs" aria-label="Akademi bölümleri">${SCHOOL_TABS.map(key => `<a class="tab" href="#${key}"${key === current ? ' aria-current="page"' : ''}>${EDGES[key][0]}</a>`).join('')}</nav>`;
}

function catalogTabs(collection, current) {
  const categories = collection === 'library' ? LIBRARY_TABS : ABILITY_TABS;
  return `<nav class="tabs" aria-label="${safe(EDGES[collection][0])} kategorileri">${['Tümü', ...categories].map(label => {
    const key = label === 'Tümü' ? '' : filterKey(label);
    return `<a class="tab" href="#${collection}${key ? `/${key}` : ''}"${current === key ? ' aria-current="page"' : ''}>${safe(label)}</a>`;
  }).join('')}</nav>`;
}

function recordCard(collection, record) {
  const details = record.details || {};
  const symbol = EDGES[collection][2];
  const info = {
    instructors: join([details.role, details.subject]), students: join([details.year, details.house || details.club]),
    notes: join([details.course, details.author]), exams: join([readableDate(details.date), details.time, details.room]),
    classes: join([details.day, details.time, details.room]),
  }[collection];
  return `<article class="record-card"><a href="#${entryRoute(collection, record)}"><div class="card-top">
    ${['instructors','students'].includes(collection) ? `<span class="card-face">${safe(details.initials || initials(record.title))}</span>` : `<span class="tile-icon">${icon(symbol, 18)}</span>`}${icon('chevron',16)}
    </div><h2>${safe(record.title)}</h2>${record.summary ? `<p>${safe(record.summary)}</p>` : ''}
    ${badge(record.visibility === 'staff' ? 'Storyteller ve yönetici' : '', 'key')}${badge(info || details.category || '')}
    </a></article>`;
}

function schedule(records) {
  const days = DAYS.filter(day => WEEKDAYS.includes(day) || records.some(item => item.details?.day === day));
  const unplanned = records.filter(item => !DAYS.includes(item.details?.day));
  return `<div class="week-grid">${days.map(day => {
    const classes = records.filter(item => item.details?.day === day).sort((a,b) => bySeries(a.details.time || '', b.details.time || ''));
    return `<section class="week-day"><h2>${day}</h2>${classes.length ? `<ol>${classes.map(item => `<li><a class="week-class" href="#${entryRoute('classes', item)}"><time>${safe([item.details.time,item.details.endTime].filter(Boolean).join(' – '))}</time><strong>${safe(item.title)}</strong><small>${safe(join([item.details.room,item.details.instructor]))}</small></a></li>`).join('')}</ol>` : '<p>Ders yok</p>'}</section>`;
  }).join('')}</div>${unplanned.length ? `<div class="tiles-after catalog">${unplanned.map(item => recordCard('classes', item)).join('')}</div>` : ''}`;
}

export function catalog(collection, subpage, data, user) {
  const [title, singular, symbol, info] = EDGES[collection];
  const academic = SCHOOL_TABS.includes(collection);
  const catTabs = ['library','abilities'].includes(collection);
  const tabs = academic ? schoolTabs(collection) : catTabs ? catalogTabs(collection, subpage || '') : '';
  const records = (data[collection] || []).filter(record => !catTabs || !subpage || subpage === filterKey(record.details?.category));
  if (collection === 'exams') records.sort((a,b) => bySeries(a.details.date || 'z',b.details.date || 'z'));
  return `${pageHead(title, symbol, academic ? 'Akademi' : 'Oyun araçları', info, staff(user) ? link(`${collection}/yeni`, `${singular} ekle`, 'plus', 'button primary') : '')}
    ${tabs}${records.length ? (collection === 'classes' ? schedule(records) : `<div class="catalog">${records.map(record => recordCard(collection, record)).join('')}</div>`) : emptyState('Bu bölümde henüz kayıt yok.', '', symbol)}`;
}

export function recordDetail(collection, record, user, data) {
  const [title, , symbol] = EDGES[collection];
  const details = record.details || {};
  const metadata = ENTITY_FIELDS[collection].filter(([key]) => details[key] && !metadataHidden.has(key)).map(([key,label]) => [label, dateFields.has(key) ? readableDate(details[key]) : details[key]]);
  const url = safeUrl(details.url || details.sourceUrl || '');
  const relatedNotes = collection === 'classes' ? (data.notes || []).filter(note => note.details.classId === record.id || note.details.course === record.title) : [];
  const relatedExams = collection === 'classes' ? (data.exams || []).filter(exam => exam.details.classId === record.id || exam.details.course === record.title) : [];
  return `${backLink(collection, title)}${pageHead(record.title, symbol, title, record.summary, staff(user) ? link(`${entryRoute(collection, record)}/duzenle`, 'Düzenle', 'edit') : '')}
    <article class="article">
      ${badge(record.visibility === 'staff' ? 'Storyteller ve yönetici' : '', 'key')}${badge(details.category)}
      ${record.body ? `<div class="prose">${safe(record.body)}</div>` : ''}
      ${metadata.length ? `<dl class="definition-list">${metadata.map(([label,value]) => `<div><dt>${safe(label)}</dt><dd>${safe(value)}</dd></div>`).join('')}</dl>` : ''}
      ${url ? `<div class="action-row"><a href="${url}" class="button secondary" rel="noopener noreferrer" target="_blank">${icon('external',17)}${safe(details.source || details.sourceLabel || 'Kaynağı aç')}</a></div>` : ''}
    </article>
    ${relatedNotes.length ? `<section class="dashboard-section">${sectionHead('Ders notları')}<div class="panel">${dashboardRows(relatedNotes, 'notes', item => item.details.author || item.summary, () => `<span class="tile-icon">${icon('file',17)}</span>`)}</div></section>` : ''}
    ${relatedExams.length ? `<section class="dashboard-section">${sectionHead('Sınavlar')}<div class="panel">${dashboardRows(relatedExams, 'exams', item => item.details.room || item.summary, item => `<time class="row-date">${safe(readableDate(item.details.date, true) || '—')}</time>`)}</div></section>` : ''}`;
}

export function recordEdit(collection, record = {}, courseNames = [], defaultDate = '') {
  const [title,singular,symbol] = EDGES[collection];
  const route = record.id ? entryRoute(collection, record) : collection;
  const defaults = record.details || {};
  const fields = ENTITY_FIELDS[collection].map(config => {
    const [key] = config;
    if (key !== 'course' || !courseNames.length) return field(config, defaults[key] || (key === 'date' ? defaultDate : ''));
    return `<label class="field"><span>Ders</span><input name="course" list="course-names" maxlength="180" value="${safe(defaults.course)}"></label>`;
  }).join('');
  return `${backLink(route, 'Geri dön')}${pageHead(record.id ? `${singular} düzenle` : `${singular} ekle`, symbol, title)}
    <form data-form="record" data-collection="${collection}" data-id="${safe(record.id)}" class="article">
      <div class="row-fields">${field(['title','Başlık'], record.title, true)}${field(['visibility','Görünürlük','select', [['everyone','Tüm giriş yapanlar'],['staff','Storyteller ve yönetici']]], record.visibility || 'everyone')}</div>
      ${field(['summary','Kısa açıklama'], record.summary)}
      ${field(['body','İçerik','textarea'], record.body)}
      <div class="row-fields">${fields}</div>
      ${courseNames.length ? `<datalist id="course-names">${courseNames.map(name => `<option value="${safe(name)}"></option>`).join('')}</datalist>` : ''}
      ${closeStatus}
      <div class="action-row"><button class="button primary" type="submit">${icon('check',17)}Kaydet</button>${record.id ? actionButton('delete', 'Kaydı sil', 'trash', 'danger') : ''}</div>
    </form>`;
}

function portrait(sheet, name, cover = false) {
  const source = portraitUrl(sheet?.portrait);
  return `<span class="${cover?'portrait':'card-face'}">${source ? `<img src="${source}" alt=""${cover?'':' loading="lazy"'}>` : (safe(initials(name)) || icon('user', 23))}</span>`;
}

function characterCard(character, user) {
  const sheet = character.sheet || {};
  return `<article class="record-card"><a href="#character/${encodeURIComponent(character.id)}"><div class="card-top">${portrait(sheet, character.name)}${icon('chevron',16)}</div><h2>${safe(character.name)}</h2>${sheet.description ? `<p>${safe(sheet.description)}</p>` : ''}
    ${badge(character.ownerId && character.ownerId === user?.id ? 'Karakterim' : join([sheet.grade,sheet.trope]))}${badge(character.kind === 'npc' && character.visibility === 'staff' ? 'Gizli' : '', 'key')}</a></article>`;
}

export function characters(data, user, current) {
  const npc = current === 'npc';
  const records = (data.characters || []).filter(character => character.kind === (npc ? 'npc' : 'player'));
  const canAdd = user && (npc ? staff(user) : !user.mustChangePassword);
  const action = canAdd ? link(`character/yeni${npc ? '/npc' : ''}`, npc ? 'NPC ekle' : 'Karakter oluştur', 'plus', 'button primary') : '';
  const login = user || npc ? '' : link('giris', 'Giriş yap', 'logIn', 'button primary');
  const roster = records.length ? `<div class="catalog">${records.map(character => characterCard(character,user)).join('')}</div>` : emptyState(npc ? 'Henüz görülebilen bir NPC kâğıdı yok.' : 'Henüz bir oyuncu karakteri yok.', action || login, npc ? 'users' : 'card');
  return `${pageHead('Karakter kâğıtları','card','Oyun araçları','Oyuncu karakterleri ve Storyteller’ın NPC kayıtları.', records.length ? action : '')}
    <nav class="tabs" aria-label="Karakter türleri"><a href="#karakterler" class="tab"${npc?'':' aria-current="page"'}>Oyuncu karakterleri</a><a href="#karakterler/npc" class="tab"${npc?' aria-current="page"':''}>NPC dosyaları</a></nav>
    ${roster}
    ${npc ? '' : `<div class="dashboard-section action-row"><a href="${PICREW}" class="text-link" rel="noopener noreferrer" target="_blank">${icon('external',16)}Picrew’da portre oluştur · mizuki2633</a></div>`}`;
}

function statCards(sheet, editable) {
  return STATS.map(([key,label,english,symbol]) => {
    const die = DIE_SIZES.includes(Number(sheet[key])) ? Number(sheet[key]) : 0;
    const content = `${icon(symbol,19)}<span>${label}</span><strong>${die ? `d${die}` : '—'}</strong><small>${english}</small>`;
    return die && editable ? `<button type="button" class="stat-card" data-action="choose-die" data-die="${die}" aria-label="${label} zarı d${die}">${content}</button>` : `<div class="stat-card">${content}</div>`;
  }).join('');
}

function dicePanel(editable) {
  return `<section class="paper-group roll-widget" id="zar-panel"><h2>Zar masası</h2><form class="die-panel" data-form="roll">
    <div class="row-fields">${field(['die','Zar','select',DIE_SIZES.map(die => [die,`d${die}`])], 6)}
    <label class="field"><span>Zorluk (isteğe bağlı)</span><input name="difficulty" type="number" min="1" max="100" placeholder="Örn. 10"></label>
    <label class="field"><span>Değiştirici</span><input name="modifier" type="number" min="-100" max="100" value="0"></label></div>
    <label class="switch-field"><input type="checkbox" name="magic"> Büyü zarı ekle (d4)</label>
    <div class="action-row"><button class="button primary" type="submit" value="roll">${icon('dice',17)}Zar at</button><button class="button secondary" type="submit" value="planned">Planlı deneme</button></div>
    <output class="roll-result" aria-live="polite" hidden></output>
    </form>${editable ? '<p class="microcopy">Jetonlar karakter kâğıdından yönetilir.</p>' : ''}</section>`;
}

export function characterDetail(character, user) {
  const sheet = character.sheet || {};
  const editable = mayEdit(character, user);
  const npc = character.kind === 'npc';
  return `${backLink(`karakterler${npc ? '/npc' : ''}`, npc ? 'NPC dosyaları' : 'Karakter kâğıtları')}
    <header class="page-head char-header"><div class="char-heading">${portrait(sheet,character.name,true)}<div><p class="kicker">${icon(npc?'users':'card',15)}${npc?'NPC kâğıdı':'Karakter kâğıdı'}</p><h1>${safe(character.name)}</h1><div class="char-badges">${badge(sheet.grade)}${badge(sheet.trope)}${badge(npc && character.visibility === 'staff' ? 'Gizli' : '', 'key')}</div></div></div><div class="action-row">${editable ? link(`character/${encodeURIComponent(character.id)}/duzenle`, 'Düzenle','edit') : ''}${actionButton('print', 'Yazdır', 'print')}</div></header>
    <div class="sheet-main"><div class="sheet-stack">
      <section class="paper-group"><h2>Özellikler</h2><div class="stat-grid">${statCards(sheet,true)}</div></section>
      ${SHEET_GROUPS.map(([name,fields]) => {
        const present = fields.filter(([key]) => sheet[key]);
        return present.length ? `<section class="paper-group"><h2>${name}</h2><dl class="definition-list">${present.map(([key,label]) => `<div><dt>${label}</dt><dd>${safe(sheet[key])}</dd></div>`).join('')}</dl></section>` : '';
      }).join('')}
      ${staff(user) && sheet.privateNotes ? `<section class="paper-group"><h2>Storyteller’a özel</h2><p class="prose">${safe(sheet.privateNotes)}</p></section>` : ''}
    </div><div class="sheet-stack">
      <section class="paper-group"><h2>Zorluk jetonları</h2><p class="microcopy">Adversity Tokens</p><div class="token-tools" data-character="${safe(character.id)}">${editable ? '<button class="button secondary" type="button" data-action="token-minus" aria-label="Bir jeton harca">'+icon('minus',18)+'</button>' : ''}<strong data-token-count aria-live="polite">${Number(sheet.adversity) || 0}</strong>${editable ? '<button class="button secondary" type="button" data-action="token-plus" aria-label="Bir jeton ekle">'+icon('plus',18)+'</button>' : ''}</div></section>
      ${dicePanel(editable)}
    </div></div>`;
}

export function characterEdit(character = {}, user, users = []) {
  const sheet = character.sheet || {};
  const npc = character.kind === 'npc';
  const route = character.id ? `character/${encodeURIComponent(character.id)}` : `karakterler${npc?'/npc':''}`;
  const players = users.filter(item => item.role === 'player');
  const ownerOptions = players.map(item => [item.id,item.username]);
  return `${backLink(route,'Geri dön')}${pageHead(character.id ? 'Kâğıdı düzenle' : (npc ? 'NPC oluştur' : 'Karakter oluştur'), npc?'users':'card', 'Karakter kâğıtları')}
    <form data-form="character" data-id="${safe(character.id)}" data-kind="${npc?'npc':'player'}" class="edit-layout">
      <section class="paper-group"><h2>Karakter ve portre</h2><div class="row-fields">
        ${field(['name','Karakterin adı'],character.name,true)}
        ${staff(user) && !npc && ownerOptions.length ? field(['ownerId','Oyuncu','select',ownerOptions], character.ownerId || ownerOptions[0][0], true) : ''}
        ${npc ? field(['visibility','Görünürlük','select',[['staff','Storyteller ve yönetici'],['everyone','Tüm giriş yapanlar']]],character.visibility || 'staff') : ''}
        <label class="field"><span>Portre</span><input type="file" name="portrait" accept="image/jpeg,image/png,image/webp"></label>
        ${sheet.portrait ? '<label class="switch-field"><input type="checkbox" name="removePortrait"> Mevcut portreyi kaldır</label>' : ''}
        </div><div class="action-row"><p class="microcopy">Paylaşma izniniz olan 1 MB’a kadar bir PNG, JPEG veya WebP yükleyin.</p>${npc?'':`<a href="${PICREW}" class="text-link" rel="noopener noreferrer" target="_blank">${icon('external',16)}Picrew · mizuki2633</a>`}</div>
      </section>
      <section class="paper-group"><h2>Özellik zarları</h2><div class="edit-dice">
        ${STATS.map(([key,label,english],index) => field([key,`${label} (${english})`,'select', DIE_SIZES.map(die => [die,`d${die}`])], sheet[key] || DIE_SIZES[index], true)).join('')}
        <label class="field"><span>Zorluk jetonları</span><input type="number" name="adversity" min="0" max="999" value="${Number(sheet.adversity ?? 3) || 0}" required></label>
      </div></section>
      ${SHEET_GROUPS.map(([label,fields]) => `<section class="paper-group"><h2>${label}</h2><div class="row-fields">${fields.map(config => field(config,sheet[config[0]])).join('')}</div></section>`).join('')}
      ${staff(user) ? `<section class="paper-group">${field(['privateNotes','Storyteller’a özel','textarea'],sheet.privateNotes)}</section>` : ''}
      ${closeStatus}<div class="action-row"><button class="button primary" type="submit">${icon('check',17)}Kaydet</button>${character.id ? actionButton('delete','Kâğıdı sil','trash','danger') : ''}</div>
    </form>`;
}

function passwordField(name, label, autocomplete = 'current-password') {
  return `<label class="field"><span>${label}</span><input name="${name}" type="password" autocomplete="${autocomplete}" required maxlength="160"></label>`;
}

export function account(user, mode) {
  if (!user) return `${pageHead('Giriş yap','key','Hesap','Apate okul kayıtlarına ve karakter kâğıtlarına erişin.')}
    <div class="account-card"><form data-form="login">
      <label class="field"><span>Kullanıcı adı</span><input name="username" type="text" autocomplete="username" autocapitalize="off" required maxlength="64"></label>
      ${passwordField('password','Parola')}${closeStatus}
      <button class="button primary" type="submit">${icon('logIn',17)}Giriş yap</button>
    </form></div>`;
  const change = mode === 'parola' || user.mustChangePassword;
  const actions = actionButton('logout','Çıkış yap','logOut');
  if (!change) return `${pageHead('Hesabım','user',ROLE_LABELS[user.role] || 'Apate',user.username,actions)}<div class="account-card">${link('hesap/parola','Parolayı değiştir','key')}</div>`;
  return `${pageHead(user.mustChangePassword ? 'Hesabını etkinleştir' : 'Parolayı değiştir','key','Hesap',user.username,actions)}<div class="account-card">
    <form data-form="password">
    ${passwordField('currentPassword', user.mustChangePassword ? 'Başlangıç parolası' : 'Mevcut parola')}
    ${passwordField('newPassword','Yeni parola','new-password')}${passwordField('confirmPassword','Yeni parola tekrar','new-password')}
    ${closeStatus}<button type="submit" class="button primary">${icon('check',17)}Parolayı kaydet</button></form></div>`;
}

export function adminView(data, user) {
  return `${pageHead('Yönetim','key',ROLE_LABELS[user.role],'Akademi, kütüphane ve NPC kayıtlarını düzenleyin.')}
   <div class="quick-grid">${Object.entries(EDGES).map(([key,[title,singular,symbol]]) => quickTile(key,title,`${(data[key] || []).length} kayıt`,symbol)).join('')}
   ${quickTile('karakterler/npc','NPC dosyaları',`${(data.characters || []).filter(item => item.kind === 'npc').length} NPC`, 'users')}</div>`;
}

export function missingView() {
  return `${pageHead('Kayıt bulunamadı','archive','Apate')}${emptyState('Bu kayıt kaldırılmış olabilir veya hesabınıza görünmüyor.',link('ana-sayfa','Ana sayfaya dön','back'))}`;
}

export function findRecords(data, query) {
  const needle = query.trim().toLocaleLowerCase('tr');
  if (needle.length < 2) return '<p>En az iki karakter yazın.</p>';
  const candidates = [...Object.entries(EDGES).flatMap(([key, [label, , symbol]]) => (data[key] || []).map(record => ({title:record.title, label, symbol, url:entryRoute(key, record), search:[record.title,record.summary,record.body,...Object.values(record.details || {})]}))),
    ...(data.characters || []).map(character => ({title:character.name,label:'Karakterler',symbol:'card',url:`character/${encodeURIComponent(character.id)}`,search:[character.name,character.sheet?.description]}))];
  const records = candidates.filter(item => item.search.some(value => String(value ?? '').toLocaleLowerCase('tr').includes(needle))).slice(0,12);
  if (!records.length) return '<p>Aramanızla eşleşen bir kayıt yok.</p>';
  return `<ul class="row-list">${records.map(item => `<li><a class="row-link" href="#${item.url}"><span class="tile-icon">${icon(item.symbol,17)}</span><span><strong>${safe(item.title)}</strong><small>${safe(item.label)}</small></span>${icon('chevron',15)}</a></li>`).join('')}</ul>`;
}

export function collectionExists(key) { return Object.hasOwn(EDGES,key); }
export function isCategory(collection, value) { return (collection === 'library' ? LIBRARY_TABS : collection === 'abilities' ? ABILITY_TABS : []).some(item => filterKey(item) === value); }
export function entryDetails(collection, formData) { return Object.fromEntries(ENTITY_FIELDS[collection].map(([key]) => [key, String(formData.get(key) || '').trim()])); }
