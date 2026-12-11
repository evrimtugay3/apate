export const PICREW = 'https://picrew.me/en/image_maker/22819/';
export const DAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
export const WEEKDAYS = DAYS.slice(0, 5);
export const DIE_SIZES = [4, 6, 8, 10, 12, 20];
export const ROLE_LABELS = { admin: 'Yönetici', storyteller: 'Storyteller', player: 'Oyuncu' };
export const STATS = [
  ['brains', 'Zekâ', 'Brains', 'brain'], ['brawn', 'Kuvvet', 'Brawn', 'fist'],
  ['fight', 'Dövüş', 'Fight', 'swords'], ['flight', 'Kaçış', 'Flight', 'wind'],
  ['grit', 'Sebat', 'Grit', 'shield'], ['charm', 'Cazibe', 'Charm', 'star'],
];
export const SHEET_GROUPS = [
  ['Kimlik', [['grade', 'Sınıf'], ['age', 'Yaş'], ['pronouns', 'Hitap'], ['trope', 'Karakter arketipi'], ['description', 'Tanım', 'textarea']]],
  ['Kişilik', [['motivation', 'Motivasyon', 'textarea'], ['fear', 'Korku', 'textarea'], ['strengths', 'Güçlü yanlar', 'textarea'], ['flaws', 'Zayıf yanlar', 'textarea'], ['relationships', 'İlişkiler', 'textarea']]],
  ['Büyü ve eşyalar', [['wand', 'Asanın ağacı'], ['core', 'Asanın özü'], ['broom', 'Süpürge'], ['broomBenefit', 'Süpürgenin mekanik etkisi'], ['familiar', 'Hayvan yoldaşı'], ['schoolbag', 'Okul çantası', 'textarea'], ['magic', 'Büyüler ve yetenekler', 'textarea'], ['classes', 'Karakterin dersleri', 'textarea']]],
];

const ICON_PATHS = {
  archive: '<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v12h14V8m-9 4h4"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  back: '<path d="M20 12H5m6 6-6-6 6-6"/>',
  book: '<path d="M12 7v14M3 4h4a5 5 0 0 1 5 3 5 5 0 0 1 5-3h4v14h-4a7 7 0 0 0-5 3 7 7 0 0 0-5-3H3Z"/>',
  brain: '<path d="M12 4a3 3 0 1 0-6 0v1a4 4 0 0 0-2 7 4 4 0 0 0 2 6 3 3 0 1 0 6 1V4Zm0 0a3 3 0 1 1 6 0v1a4 4 0 0 1 2 7 4 4 0 0 1-2 6 3 3 0 1 1-6 1M6 5v3m12-3v3"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-14 5h2m3 0h2m3 0h1"/>',
  card: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M5.5 16a3.6 3.6 0 0 1 7 0M15 9h3m-3 4h3m-3 3h3"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  dice: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7 7h.01M17 7h.01M12 12h.01M7 17h.01M17 17h.01" stroke-width="2.7"/>',
  edit: '<path d="M12 20H4v-8M5 15l-1 5 5-1L21 7l-4-4L5 15Z"/>',
  external: '<path d="M13 4h7v7m0-7-9 9m7 0v7H4V6h7"/>',
  file: '<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6"/>',
  fist: '<path d="M5 12V7a2 2 0 0 1 4 0V5a2 2 0 0 1 4 0v2a2 2 0 0 1 4 0v2a2 2 0 0 1 4 0v6c0 3-3 6-7 6h-3a5 5 0 0 1-4-2l-4-5a2 2 0 0 1 2-3l5 2"/>',
  lantern: '<path d="M10 4a2 2 0 0 1 4 0v3m-7 0h10l3 13H4L7 7Zm2 4-1 5m7-5 1 5m-4-5v5"/>',
  key: '<circle cx="8" cy="14" r="4"/><path d="M11 11l8-8m-5 5 3 3m0-6 3 3"/>',
  logIn: '<path d="M13 4h7v16h-7m-9-8h12m-5-5 5 5-5 5"/>',
  logOut: '<path d="M10 4H4v16h6m0-8h11m-5-5 5 5-5 5"/>',
  mapPin: '<path d="M20 10c0 5-8 11-8 11s-8-6-8-11a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  minus: '<path d="M5 12h14"/>',
  pencil: '<path d="m13 6 5 5M4 20l1-5L17 3l4 4L9 19l-5 1Z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  print: '<path d="M7 8V3h10v5M7 17H4V9h16v8h-3M7 14h10v7H7zM17 11h.01"/>',
  school: '<path d="M3 9l9-6 9 6v12H3Zm4 12v-7h10v7M12 7v3m-1.5-1.5h3"/>',
  search: '<circle cx="10.5" cy="10.5" r="5.75"/><path d="m15 15 5 5"/>',
  shield: '<path d="m12 3 8 4v5c0 4-4 7-8 9-4-2-8-5-8-9V7Z"/>',
  sparkles: '<path d="M10 2c.5 5.3 2.7 7.5 8 8-5.3.5-7.5 2.7-8 8-.5-5.3-2.7-7.5-8-8 5.3-.5 7.5-2.7 8-8Zm8 12c.3 2.8 1.2 3.7 4 4-2.8.3-3.7 1.2-4 4-.3-2.8-1.2-3.7-4-4 2.8-.3 3.7-1.2 4-4Z"/>',
  star: '<path d="M12 3c.7 5.6 3.4 8.3 9 9-5.6.7-8.3 3.4-9 9-.7-5.6-3.4-8.3-9-9 5.6-.7 8.3-3.4 9-9Z"/>',
  swords: '<path d="m4 3 3 1 12 12-3 3L4 7Zm16 0-3 1-5 5m-3 4-4 4m0-3 5 5m4-5 5 5M4 20l2-2m12 0 2 2"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 10v7m4-7v7"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  users: '<circle cx="9" cy="7" r="3"/><path d="M2 20v-2a7 7 0 0 1 14 0v2M16 4a3 3 0 0 1 0 6m2 3a5 5 0 0 1 4 5v2"/>',
  wind: '<path d="M3 8h13a2.5 2.5 0 1 0-2.5-2.5M3 12h17a2 2 0 1 1-2 2m-15 2h9a2.5 2.5 0 1 1-2.5 2.5"/>',
};

export function icon(name, size = 20) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">${ICON_PATHS[name] || ICON_PATHS.star}</svg>`;
}

export function safe(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]));
}

export function safeUrl(value) {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? safe(url.href) : '';
  } catch {
    return '';
  }
}

export function portraitUrl(value) {
  return /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value || '') ? value : '';
}

export function readableDate(value, short = false) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return value || '';
  const date = new Date(`${value}T12:00:00Z`);
  if (Number.isNaN(date.valueOf())) return value;
  return new Intl.DateTimeFormat('tr-TR', {day:'numeric',month:short?'short':'long',...(short?{}:{year:'numeric'}),timeZone:'UTC'}).format(date);
}

export function initials(value) {
  return String(value || '').trim().split(/\s+/u).slice(0, 2).map(part => Array.from(part)[0]?.toLocaleUpperCase('tr')).join('');
}

export function emptyState(text, action = '', name = 'archive') {
  return `<div class="empty-state"><span class="tile-icon">${icon(name, 22)}</span><p>${safe(text)}</p>${action}</div>`;
}

export function actionButton(action, label, iconName, style = 'secondary') {
  return `<button type="button" class="button ${style}" data-action="${action}">${iconName ? icon(iconName, 17) : ''}${safe(label)}</button>`;
}

export function badge(label, symbol = '') {
  return label ? `<span class="badge">${symbol ? icon(symbol, 13) : ''}${safe(label)}</span>` : '';
}

export function backLink(route, text) {
  return `<a class="back-link" href="#${route}">${icon('back', 17)}${safe(text)}</a>`;
}

export function field([key, label, type = 'text', options = []], value = '', required = false) {
  const attrs = `name="${safe(key)}"${required ? ' required' : ''}`;
  let input;
  if (type === 'textarea') {
    input = `<textarea ${attrs} rows="3" maxlength="${key === 'body' ? 12000 : 3000}">${safe(value)}</textarea>`;
  } else if (type === 'select') {
    input = `<select ${attrs}>${options.map(option => {
      const [val, text] = Array.isArray(option) ? option : [option, option];
      return `<option value="${safe(val)}"${String(val) === String(value) ? ' selected' : ''}>${safe(text)}</option>`;
    }).join('')}</select>`;
  } else {
    input = `<input type="${type}" ${attrs} value="${safe(value)}"${type === 'text' ? ` maxlength="${key === 'summary' ? 500 : 180}"` : ''}>`;
  }
  return `<label class="field${type === 'textarea' ? ' field-wide' : ''}"><span>${safe(label)}</span>${input}</label>`;
}
