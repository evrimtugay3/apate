import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { createReadStream, mkdirSync } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { promisify } from 'node:util';
import { seed } from './seed.mjs';

const collections = ['classes', 'instructors', 'students', 'notes', 'exams', 'library', 'abilities'];
const accounts = [
  { id: 'admin', username: 'admin', role: 'admin' },
  { id: 'alaz', username: 'Alaz', role: 'storyteller' },
  { id: 'evrim', username: 'Evrim', role: 'player' },
  { id: 'ahmet', username: 'Ahmet', role: 'player' },
];
const secureCookie = process.env.APATE_SECURE_COOKIE === 'true';
const cookieName = secureCookie ? '__Host-apate_session' : 'apate_session';
const publicOrigin = process.env.APATE_PUBLIC_ORIGIN;
const proxy = process.env.APATE_TRUST_PROXY === 'true';
const dataDirectory = process.env.APATE_DATA_DIR || path.join(import.meta.dirname, 'data');
const webDirectory = path.join(import.meta.dirname, 'public');
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';
const sessionLifetime = 60 * 60 * 24 * 7;
const setupSessionLifetime = 60 * 20;
const passwordScrypt = promisify(scrypt);
const hashOptions = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const avatarLimit = 1024 * 1024;
const requestSize = 1_500_000;
const writeMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const rateLimits = new Map();
const mediaTypes = {
  '.avif': 'image/avif', '.css': 'text/css; charset=utf-8', '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8', '.ico': 'image/x-icon', '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.woff': 'font/woff', '.woff2': 'font/woff2',
};

class RequestError extends Error {
  constructor(status, message, headers = {}) {
    super(message);
    this.status = status;
    this.headers = headers;
  }
}

function passwordDigest(password) {
  return passwordHash(password, randomBytes(16).toString('hex'));
}

async function passwordHash(password, salt) {
  const key = await passwordScrypt(password, salt, 64, hashOptions);
  return `${salt}:${key.toString('hex')}`;
}

function digest(value) {
  return createHash('sha256').update(value).digest('hex');
}

function equal(left, right) {
  const a = Buffer.from(digest(left), 'hex');
  const b = Buffer.from(digest(right), 'hex');
  return timingSafeEqual(a, b);
}

async function passwordMatches(password, stored) {
  return equal(await passwordHash(password, stored.split(':')[0]), stored);
}

function configuredPasswords() {
  try {
    const values = JSON.parse(process.env.APATE_BOOTSTRAP_PASSWORDS || '{}');
    if (values && typeof values === 'object' && !Array.isArray(values)) return values;
  } catch {
    // Report configuration failures without exposing credentials.
  }
  throw new Error('APATE_BOOTSTRAP_PASSWORDS must be a JSON object.');
}

function isStaff(user) {
  return user?.role === 'admin' || user?.role === 'storyteller';
}

function userSummary(row) {
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    role: row.role,
    mustChangePassword: Boolean(row.must_change_password),
  };
}

function allowedVisibility(value, fallback) {
  if (value === undefined) return fallback;
  if (value !== 'staff' && value !== 'everyone') {
    throw new RequestError(400, 'Görünürlük değerini seçin.');
  }
  return value;
}

function line(value, limit, label, required = false) {
  if (value === undefined && !required) return '';
  if (typeof value !== 'string' || value.length > limit || (required && !value.trim())) {
    throw new RequestError(400, `${label} alanını kontrol edin.`);
  }
  return value.trim();
}

function object(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new RequestError(400, `${label} geçerli bir nesne olmalı.`);
  }
  return value;
}

function serializedRecord(value, label) {
  const source = value === undefined ? {} : object(value, label);
  const serialized = JSON.stringify(source);
  if (serialized.length > 45_000) throw new RequestError(400, `${label} fazla uzun.`);
  return source;
}

function portraitImage(value) {
  const error = new RequestError(400, 'Portre 1 MB veya daha küçük bir PNG, JPEG ya da WebP olmalı.');
  if (typeof value !== 'string') throw error;
  const content = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!content || content[2].length % 4 !== 0) throw error;
  const buffer = Buffer.from(content[2], 'base64');
  if (buffer.length > avatarLimit || buffer.length < 12) throw error;
  const actualType = buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ? 'png'
    : buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff ? 'jpeg'
    : buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP' ? 'webp'
    : null;
  if (content[1] !== actualType) throw error;
  return value;
}

function normalizedEntry(value, id) {
  const entry = object(value, 'Kayıt');
  return {
    id,
    title: line(entry.title, 180, 'Başlık', true),
    summary: line(entry.summary, 800, 'Kısa açıklama'),
    body: line(entry.body, 25_000, 'İçerik'),
    visibility: allowedVisibility(entry.visibility, 'everyone'),
    details: serializedRecord(entry.details, 'Ek alanlar'),
  };
}

function normalizedCharacter(value, id, user, previous) {
  const entry = object(value, 'Karakter');
  const kind = isStaff(user) ? (entry.kind ?? previous?.kind ?? 'npc') : 'player';
  if (kind !== 'player' && kind !== 'npc') throw new RequestError(400, 'Karakter türünü seçin.');

  let ownerId = null;
  if (kind === 'player') {
    ownerId = isStaff(user) ? (entry.ownerId || previous?.ownerId) : user.id;
    if (typeof ownerId !== 'string' || !accounts.some(account => account.id === ownerId && account.role === 'player')) {
      throw new RequestError(400, 'Karakter için bir oyuncu hesabı seçin.');
    }
  }

  const sheet = entry.sheet === undefined ? {} : object(entry.sheet, 'Karakter kağıdı');
  const { portrait, privateNotes, ...fields } = sheet;
  if (isStaff(user)) {
    if (privateNotes !== undefined) fields.privateNotes = line(privateNotes, 12_000, 'Storyteller’a özel not');
  } else if (previous?.sheet.privateNotes !== undefined) {
    fields.privateNotes = previous.sheet.privateNotes;
  }
  serializedRecord(fields, 'Karakter kağıdı');
  if (portrait !== undefined) fields.portrait = portrait === '' ? '' : portraitImage(portrait);

  return {
    id,
    kind,
    ownerId,
    name: line(entry.name, 150, 'Karakter adı', true),
    visibility: kind === 'player' ? 'staff' : allowedVisibility(entry.visibility, 'staff'),
    sheet: fields,
  };
}

function canReadCharacter(character, user) {
  return isStaff(user) || Boolean(user && character.ownerId === user.id)
    || (character.kind === 'npc' && character.visibility === 'everyone');
}

function visibleCharacter(character, user) {
  if (isStaff(user)) return character;
  const { privateNotes, ...sheet } = character.sheet;
  return { ...character, sheet };
}

function adjustAdversity(character, delta) {
  if (delta !== 1 && delta !== -1) throw new RequestError(400, 'Jeton sayısı bir artırılabilir veya azaltılabilir.');
  const current = Number(character.sheet.adversity);
  const count = Number.isSafeInteger(current) ? current : 0;
  const adversity = Math.min(999, Math.max(0, count + delta));
  return { ...character, sheet: { ...character.sheet, adversity } };
}

function seedId(item) {
  if (typeof item.id === 'string' && /^[\w-]{1,100}$/.test(item.id)) return item.id;
  throw new Error('Seed items need a stable ID containing ASCII letters, digits, underscores or hyphens.');
}

const demo = { user: null, demo: true };
const staffSeedAccount = accounts[0];
for (const collection of collections) {
  demo[collection] = (seed[collection] || [])
    .map(item => normalizedEntry(item, seedId(item)))
    .filter(item => item.visibility === 'everyone');
}
demo.characters = (seed.characters || []).map(item => normalizedCharacter(item, seedId(item), staffSeedAccount))
  .filter(item => canReadCharacter(item, null)).map(item => visibleCharacter(item, null));

mkdirSync(dataDirectory, { recursive: true, mode: 0o700 });
const db = new DatabaseSync(path.join(dataDirectory, 'apate.sqlite'));
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 5000;
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    role TEXT NOT NULL CHECK (role IN ('admin', 'storyteller', 'player')),
    password_hash TEXT NOT NULL,
    must_change_password INTEGER NOT NULL DEFAULT 1
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
  CREATE TABLE IF NOT EXISTS records (
    collection TEXT NOT NULL,
    id TEXT NOT NULL,
    position INTEGER NOT NULL,
    data TEXT NOT NULL,
    PRIMARY KEY (collection, id)
  );
  CREATE TABLE IF NOT EXISTS metadata (key TEXT PRIMARY KEY);
`);

const findUser = db.prepare('SELECT * FROM users WHERE id = ?');
const insertUser = db.prepare('INSERT OR IGNORE INTO users(id, username, role, password_hash) VALUES (?, ?, ?, ?)');
const insertRecord = db.prepare(`
  INSERT INTO records(collection, id, position, data)
  VALUES (?, ?, COALESCE((SELECT MAX(position) + 1 FROM records WHERE collection = ?), 0), ?)
`);
const findRecord = db.prepare('SELECT data FROM records WHERE collection = ? AND id = ?');
const findCollection = db.prepare('SELECT data FROM records WHERE collection = ? ORDER BY position');
const updateRecord = db.prepare('UPDATE records SET data = ? WHERE collection = ? AND id = ?');
const removeRecord = db.prepare('DELETE FROM records WHERE collection = ? AND id = ?');
const lookupSession = db.prepare(`
  SELECT users.* FROM users JOIN sessions ON sessions.user_id = users.id
  WHERE sessions.token_hash = ? AND sessions.expires_at > ?
`);
const insertSession = db.prepare('INSERT INTO sessions(token_hash, user_id, expires_at) VALUES (?, ?, ?)');
const removeSession = db.prepare('DELETE FROM sessions WHERE token_hash = ?');
const removeUserSessions = db.prepare('DELETE FROM sessions WHERE user_id = ?');
const expireSessions = db.prepare('DELETE FROM sessions WHERE expires_at <= ?');
const changePassword = db.prepare('UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ? AND password_hash = ?');

function transaction(action) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = action();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

const firstAccounts = accounts.filter(account => !findUser.get(account.id));
if (firstAccounts.length) {
  const passwords = configuredPasswords();
  const hashes = await Promise.all(firstAccounts.map(async account => {
    const password = passwords[account.username];
    if (typeof password !== 'string' || !password || password.length > 256) {
      throw new Error(`Set a bootstrap password for ${account.username} in APATE_BOOTSTRAP_PASSWORDS.`);
    }
    return [account, await passwordDigest(password)];
  }));
  transaction(() => {
    for (const [account, hash] of hashes) insertUser.run(account.id, account.username, account.role, hash);
  });
}

transaction(() => {
  if (db.prepare("SELECT key FROM metadata WHERE key = 'seeded'").get()) return;
  for (const collection of collections) {
    for (const record of seed[collection] || []) {
      const entry = normalizedEntry(record, seedId(record));
      insertRecord.run(collection, entry.id, collection, JSON.stringify(entry));
    }
  }
  for (const record of seed.characters || []) {
    const character = normalizedCharacter(record, seedId(record), staffSeedAccount);
    insertRecord.run('characters', character.id, 'characters', JSON.stringify(character));
  }
  db.prepare("INSERT INTO metadata(key) VALUES ('seeded')").run();
});

const dummyPassword = await passwordDigest(randomBytes(32).toString('hex'));

function standardHeaders(response) {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('X-Frame-Options', 'DENY');
  response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: blob:; font-src 'self' https://fonts.gstatic.com; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'");
  if (secureCookie) response.setHeader('Strict-Transport-Security', 'max-age=31536000');
}

function json(response, status, data, headers = {}) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...headers,
  });
  response.end(JSON.stringify(data));
}

async function body(request, limit) {
  if (request.headers['content-type']?.split(';', 1)[0].trim().toLowerCase() !== 'application/json') {
    throw new RequestError(415, 'JSON biçiminde bir istek gönderin.');
  }
  if (Number(request.headers['content-length']) > limit) throw new RequestError(413, 'İstek fazla büyük.');

  const chunks = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > limit) {
      request.resume();
      throw new RequestError(413, 'İstek fazla büyük.');
    }
    chunks.push(chunk);
  }
  let parsed;
  try {
    parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new RequestError(400, 'JSON biçimini kontrol edin.');
  }
  return object(parsed, 'İstek');
}

function checkOrigin(request) {
  const origin = request.headers.origin;
  const expected = publicOrigin || `${secureCookie ? 'https' : 'http'}://${request.headers.host}`;
  if (request.headers['sec-fetch-site'] === 'cross-site' || (origin && origin !== expected)) {
    throw new RequestError(403, 'Bu istek için site adresini kontrol edin.');
  }
}

function clientAddress(request) {
  const forwarded = proxy ? request.headers['x-forwarded-for']?.split(',').at(-1)?.trim() : undefined;
  return forwarded || request.socket.remoteAddress || 'unknown';
}

function limit(key, count, seconds) {
  const now = Date.now();
  if (rateLimits.size >= 5_000) {
    for (const [name, state] of rateLimits) if (state.expires <= now) rateLimits.delete(name);
    if (rateLimits.size >= 50_000 && !rateLimits.has(key)) {
      throw new RequestError(429, 'Bir süre sonra tekrar deneyin.', { 'Retry-After': '60' });
    }
  }
  let state = rateLimits.get(key);
  if (!state || state.expires <= now) {
    state = { count: 0, expires: now + seconds * 1000 };
    rateLimits.set(key, state);
  }
  if (state.count >= count) {
    throw new RequestError(429, 'Çok fazla deneme yapıldı. Bir süre sonra tekrar deneyin.', {
      'Retry-After': String(Math.ceil((state.expires - now) / 1000)),
    });
  }
  state.count += 1;
}

function clientToken(request) {
  const value = request.headers.cookie?.split(';').map(part => part.trim())
    .find(part => part.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1);
  return value && /^[A-Za-z0-9_-]{43}$/.test(value) ? value : undefined;
}

function nowSeconds() {
  return Math.floor(Date.now() / 1000);
}

function cookie(token, expires) {
  const secure = secureCookie ? '; Secure' : '';
  return `${cookieName}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${expires}${secure}`;
}

function createSession(user) {
  const duration = user.must_change_password ? setupSessionLifetime : sessionLifetime;
  const token = randomBytes(32).toString('base64url');
  insertSession.run(digest(token), user.id, nowSeconds() + duration);
  return cookie(token, duration);
}

function requireActiveUser(row) {
  if (!row) throw new RequestError(401, 'Devam etmek için giriş yapın.');
  if (row.must_change_password) throw new RequestError(403, 'Devam etmek için parolanızı değiştirin.');
  return row;
}

async function logIn(request, response, token) {
  const ip = clientAddress(request);
  limit(`login-ip:${ip}`, 20, 900);
  const fields = await body(request, 8192);
  const username = line(fields.username, 60, 'Kullanıcı adı', true).toLowerCase();
  const accountKey = `login:${ip}:${username}`;
  limit(accountKey, 7, 900);
  if (typeof fields.password !== 'string' || fields.password.length > 256) {
    throw new RequestError(400, 'Parola alanını kontrol edin.');
  }
  const user = findUser.get(username);
  const hash = user?.password_hash || dummyPassword;
  const valid = await passwordMatches(fields.password, hash);
  if (!user || !valid || findUser.get(user.id)?.password_hash !== hash) {
    throw new RequestError(401, 'Kullanıcı adı veya parola hatalı.');
  }
  const sessionCookie = transaction(() => {
    if (token) removeSession.run(digest(token));
    expireSessions.run(nowSeconds());
    return createSession(user);
  });
  rateLimits.delete(accountKey);
  json(response, 200, { user: userSummary(user) }, { 'Set-Cookie': sessionCookie });
}

async function rotatePassword(request, response, user) {
  if (!user) throw new RequestError(401, 'Parolanızı değiştirmek için giriş yapın.');
  const key = `password:${clientAddress(request)}:${user.id}`;
  limit(key, 8, 900);
  const { currentPassword, newPassword } = await body(request, 8192);
  if (typeof currentPassword !== 'string' || currentPassword.length > 256) {
    throw new RequestError(400, 'Mevcut parola alanını kontrol edin.');
  }
  if (typeof newPassword !== 'string' || newPassword.length === 0 || newPassword.length > 256) {
    throw new RequestError(400, 'Yeni parola alanını kontrol edin.');
  }
  if (newPassword.toLowerCase() === currentPassword.toLowerCase() || newPassword.toLowerCase() === user.username.toLowerCase()) {
    throw new RequestError(400, 'Mevcut parolanızdan ve kullanıcı adınızdan farklı bir parola seçin.');
  }
  if (!(await passwordMatches(currentPassword, user.password_hash))) {
    throw new RequestError(403, 'Mevcut parola hatalı.');
  }
  const hash = await passwordDigest(newPassword);
  const result = transaction(() => {
    if (!changePassword.run(hash, user.id, user.password_hash).changes) {
      throw new RequestError(409, 'Parola değişti. Yeniden giriş yapın.');
    }
    removeUserSessions.run(user.id);
    const updated = findUser.get(user.id);
    return { user: userSummary(updated), sessionCookie: createSession(updated) };
  });
  rateLimits.delete(key);
  json(response, 200, { user: result.user }, { 'Set-Cookie': result.sessionCookie });
}

function campaign(user) {
  const summary = { user: userSummary(user), demo: false };
  for (const collection of collections) {
    summary[collection] = findCollection.all(collection).map(row => JSON.parse(row.data))
      .filter(entry => isStaff(user) || entry.visibility === 'everyone');
  }
  summary.characters = findCollection.all('characters').map(row => JSON.parse(row.data))
    .filter(character => canReadCharacter(character, user)).map(character => visibleCharacter(character, user));
  if (isStaff(user)) summary.users = accounts;
  return summary;
}

async function writeRecord(request, response, collection, id, user) {
  const character = collection === 'characters';
  if (!character && !isStaff(user)) throw new RequestError(403, 'Bu kaydı düzenleme yetkiniz yok.');

  const method = request.method;
  const limit = method === 'PATCH' ? 8192 : character ? requestSize : 140_000;
  const payload = method === 'DELETE' ? null : await body(request, limit);
  const key = id || randomUUID();
  const result = transaction(() => {
    const saved = id && findRecord.get(collection, id);
    const previous = saved ? JSON.parse(saved.data) : undefined;
    if (id && (!previous || (character && !isStaff(user) && previous.ownerId !== user.id))) {
      throw new RequestError(404, 'Kayıt bulunamadı.');
    }

    if (method === 'DELETE') {
      removeRecord.run(collection, id);
      return { ok: true };
    }
    const next = method === 'PATCH'
      ? adjustAdversity(previous, payload.adversityDelta)
      : character ? normalizedCharacter(payload, key, user, previous) : normalizedEntry(payload, key);
    if (id) updateRecord.run(JSON.stringify(next), collection, id);
    else insertRecord.run(collection, key, collection, JSON.stringify(next));
    return character ? { character: visibleCharacter(next, user) } : { entry: next };
  });
  json(response, method === 'POST' ? 201 : 200, result);
}

async function api(request, response, route) {
  const method = request.method;
  if (route === '/api/health' && method === 'GET') {
    db.prepare('SELECT 1').get();
    return json(response, 200, { ok: true });
  }
  const token = clientToken(request);
  const user = token ? lookupSession.get(digest(token), nowSeconds()) : null;
  if (writeMethods.has(method)) checkOrigin(request);

  if (route === '/api/session' && method === 'GET') return json(response, 200, { user: userSummary(user) });
  if (route === '/api/login' && method === 'POST') return logIn(request, response, token);
  if (route === '/api/logout' && method === 'POST') {
    if (token) removeSession.run(digest(token));
    return json(response, 200, { ok: true }, { 'Set-Cookie': cookie('', 0) });
  }
  if (route === '/api/password' && method === 'POST') return rotatePassword(request, response, user);
  if (route === '/api/data' && method === 'GET') {
    return json(response, 200, user ? campaign(requireActiveUser(user)) : demo);
  }

  const recordRoute = /^\/api\/([a-z]+)(?:\/([\w-]{1,100}))?$/.exec(route);
  if (recordRoute) {
    const [, collection, id] = recordRoute;
    if (collections.includes(collection) || collection === 'characters') {
      const modifyingRecord = method === 'DELETE' || method === 'PUT' || (method === 'PATCH' && collection === 'characters');
      if ((method === 'POST' && !id) || (modifyingRecord && id)) {
        return writeRecord(request, response, collection, id, requireActiveUser(user));
      }
    }
  }
  throw new RequestError(404, 'Sayfa bulunamadı.');
}

async function staticPage(request, response, route) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    throw new RequestError(405, 'Bu yöntem desteklenmiyor.', { Allow: 'GET, HEAD' });
  }
  const filename = decodeURIComponent(route);
  if (filename.split('/').some(segment => segment.startsWith('.')) || filename.includes('\\') || filename.includes('\0')) {
    throw new RequestError(404, 'Sayfa bulunamadı.');
  }
  const target = path.resolve(webDirectory, `.${filename}`);
  if (target !== webDirectory && !target.startsWith(`${webDirectory}${path.sep}`)) {
    throw new RequestError(404, 'Sayfa bulunamadı.');
  }
  const extension = path.extname(target).toLowerCase();
  const file = extension ? target : path.join(webDirectory, 'index.html');
  try {
    const source = await realpath(file);
    const root = await realpath(webDirectory);
    const info = await stat(source);
    if (!source.startsWith(`${root}${path.sep}`) || !info.isFile()) throw new Error('Invalid static file');
    response.writeHead(200, {
      'Content-Type': mediaTypes[extension || '.html'] || 'application/octet-stream',
      'Content-Length': info.size,
      'Cache-Control': 'no-cache',
    });
    if (request.method === 'HEAD') response.end();
    else createReadStream(source).on('error', () => response.destroy()).pipe(response);
  } catch (error) {
    if (response.headersSent) response.destroy();
    else throw new RequestError(404, 'Sayfa bulunamadı.');
  }
}

const server = createServer(async (request, response) => {
  standardHeaders(response);
  try {
    const route = new URL(request.url, 'http://localhost').pathname;
    if (route.startsWith('/api/') || route === '/api') await api(request, response, route);
    else await staticPage(request, response, route);
  } catch (error) {
    if (response.destroyed || response.headersSent) return;
    if (error instanceof RequestError) json(response, error.status, { error: error.message }, error.headers);
    else if (error instanceof URIError) json(response, 400, { error: 'Adres biçimi geçersiz.' });
    else {
      console.error('Request failed', error);
      json(response, 500, { error: 'Bir sorun oluştu. Tekrar deneyin.' });
    }
  }
});

server.requestTimeout = 30_000;
server.headersTimeout = 10_000;
server.listen(port, host, () => console.log(`Apate listening on ${host}:${server.address().port}`));

for (const event of ['SIGINT', 'SIGTERM']) {
  process.once(event, () => server.close(() => db.close()));
}
