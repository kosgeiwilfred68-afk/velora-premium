import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = normalize(join(here, '..'));
const dataDir = join(here, 'data');
const dbFile = join(dataDir, 'velora.json');
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';
const secret = process.env.SESSION_SECRET || 'development-only-change-before-production';
const origin = process.env.APP_ORIGIN || `http://${host}:${port}`;

const lessonRewards = {
  'crypto-basics:0': { xp: 100, coins: 30 }, 'crypto-basics:1': { xp: 100, coins: 30 },
  'crypto-basics:2': { xp: 100, coins: 30 }, 'crypto-basics:3': { xp: 100, coins: 30 },
  'crypto-basics:4': { xp: 100, coins: 30 }, 'crypto-basics:5': { xp: 100, coins: 30 },
  'crypto-basics:6': { xp: 50, coins: 15 }, 'crypto-basics:7': { xp: 50, coins: 15 },
  'crypto-basics:8': { xp: 50, coins: 15 }, 'crypto-basics:9': { xp: 50, coins: 15 },
  'crypto-basics:10': { xp: 50, coins: 15 }, 'crypto-basics:11': { xp: 100, coins: 30 }
};
const courseAccess = {
  'crypto-basics': 'explorer', blockchain: 'explorer', 'wallet-security': 'explorer', 'market-vocab': 'explorer',
  'technical-analysis': 'premium', candlestick: 'premium', 'risk-management': 'premium', 'trading-psychology': 'premium',
  institutional: 'pro', 'smart-money': 'pro', 'ai-trading': 'pro', funding: 'pro',
  'bitcoin-academy': 'explorer', 'ethereum-academy': 'explorer', 'solana-academy': 'explorer', 'bnb-academy': 'explorer', 'meme-academy': 'explorer'
};
const tierRank = { explorer: 0, premium: 1, pro: 2 };
function rewardFor(lessonId, user) {
  if (lessonRewards[lessonId]) return lessonRewards[lessonId];
  const [course, rawIndex] = lessonId.split(':'); const index = Number(rawIndex);
  if (!Number.isInteger(index) || index < 0 || index > 11 || !courseAccess[course]) return null;
  let tier = courseAccess[course];
  if (course.endsWith('-academy')) tier = index < 2 ? 'explorer' : index < 7 ? 'premium' : 'pro';
  if (tierRank[user.plan] < tierRank[tier]) return { denied: tier };
  return { xp: tier === 'pro' ? 100 : tier === 'premium' ? 75 : 50, coins: tier === 'pro' ? 30 : tier === 'premium' ? 20 : 12 };
}
const initialDb = { users: [], groups: [{ id: 'global', name: 'VE LORA Lounge', private: false, members: [] }, { id: 'markets', name: 'Market Study Room', private: false, members: [] }, { id: 'vip-lab', name: 'VIP Practice Lab', private: true, tier: 'premium', members: [] }], messages: [], progress: [] };
const clone = value => JSON.parse(JSON.stringify(value));

async function database() {
  // The repository ships with backend/data/velora.json. Read it first so a normal
  // request never depends on creating a directory at runtime.
  try { return JSON.parse(await readFile(dbFile, 'utf8')); }
  catch (error) {
    if (error?.code !== 'ENOENT') throw error;
    await mkdir(dataDir, { recursive: true });
    await writeFile(dbFile, JSON.stringify(initialDb, null, 2));
    return clone(initialDb);
  }
}
async function save(db) { await writeFile(dbFile, JSON.stringify(db, null, 2)); }
const id = prefix => `${prefix}_${randomBytes(10).toString('hex')}`;
const b64 = value => Buffer.from(value).toString('base64url');
const unb64 = value => Buffer.from(value, 'base64url').toString('utf8');
const sign = value => createHash('sha256').update(`${value}.${secret}`).digest('base64url');
function issue(user) { const body = b64(JSON.stringify({ sub: user.id, exp: Date.now() + 1000 * 60 * 60 * 24 * 14 })); return `${body}.${sign(body)}`; }
function authenticate(req, db) { const raw = req.headers.authorization || ''; const token = raw.startsWith('Bearer ') ? raw.slice(7) : ''; const [body, signature] = token.split('.'); if (!body || !signature || !timingSafeEqual(Buffer.from(signature), Buffer.from(sign(body)))) return null; try { const payload = JSON.parse(unb64(body)); if (payload.exp < Date.now()) return null; return db.users.find(user => user.id === payload.sub) || null; } catch { return null; } }
function passwordHash(password, salt = randomBytes(16).toString('hex')) { return `${salt}:${createHash('sha512').update(`${salt}:${password}`).digest('hex')}`; }
function passwordMatches(password, stored) { const [salt] = stored.split(':'); return timingSafeEqual(Buffer.from(passwordHash(password, salt)), Buffer.from(stored)); }
function publicUser(user) { const { passwordHash: _, ...safe } = user; return safe; }
function send(res, status, data) { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': origin, 'access-control-allow-headers': 'content-type, authorization', 'access-control-allow-methods': 'GET, POST, PUT, OPTIONS' }); res.end(JSON.stringify(data)); }
async function body(req) { const chunks = []; let bytes = 0; for await (const chunk of req) { bytes += chunk.length; if (bytes > 1_500_000) throw Error('Request is too large.'); chunks.push(chunk); } try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch { throw Error('Invalid JSON body.'); } }
function requireUser(req, res, db) { const user = authenticate(req, db); if (!user) { send(res, 401, { error: 'Sign in is required.' }); return null; } return user; }
function canUseGroup(user, group) { return !group.tier || user.plan === 'pro' || user.plan === group.tier; }

async function api(req, res, path) {
  const db = await database(); const method = req.method;
  if (method === 'GET' && path === '/api/health') return send(res, 200, { ok: true, service: 'VE LORA API', time: new Date().toISOString() });
  if (method === 'POST' && path === '/api/auth/register') { const input = await body(req); const name = String(input.name || '').trim(); const email = String(input.email || '').toLowerCase().trim(); const password = String(input.password || ''); if (name.length < 2 || !/^\S+@\S+\.\S+$/.test(email) || password.length < 10) return send(res, 422, { error: 'Use a name, valid email, and password of at least 10 characters.' }); if (db.users.some(user => user.email === email)) return send(res, 409, { error: 'An account already exists for that email.' }); const user = { id: id('usr'), name, email, passwordHash: passwordHash(password), plan: 'explorer', avatar: null, bio: '', xp: 0, coins: 0, createdAt: new Date().toISOString() }; db.users.push(user); await save(db); return send(res, 201, { token: issue(user), user: publicUser(user) }); }
  if (method === 'POST' && path === '/api/auth/login') { const input = await body(req); const user = db.users.find(item => item.email === String(input.email || '').toLowerCase().trim()); if (!user || !passwordMatches(String(input.password || ''), user.passwordHash)) return send(res, 401, { error: 'Invalid email or password.' }); return send(res, 200, { token: issue(user), user: publicUser(user) }); }
  const user = requireUser(req, res, db); if (!user) return;
  if (method === 'GET' && path === '/api/me') return send(res, 200, { user: publicUser(user), progress: db.progress.filter(item => item.userId === user.id) });
  if (method === 'PUT' && path === '/api/me') { const input = await body(req); if (input.name !== undefined) user.name = String(input.name).trim().slice(0, 60); if (input.bio !== undefined) user.bio = String(input.bio).trim().slice(0, 300); if (input.avatar !== undefined) { const value = String(input.avatar || ''); if (value && (!value.startsWith('data:image/') || value.length > 1_300_000)) return send(res, 422, { error: 'Use an image smaller than 1 MB.' }); user.avatar = value || null; } await save(db); return send(res, 200, { user: publicUser(user) }); }
  if (method === 'POST' && path.startsWith('/api/progress/')) { const lessonId = decodeURIComponent(path.slice('/api/progress/'.length)); const reward = rewardFor(lessonId, user); if (!reward) return send(res, 404, { error: 'This lesson is not configured in the reward catalog.' }); if (reward.denied) return send(res, 403, { error: `This lesson requires ${reward.denied} membership.` }); let record = db.progress.find(item => item.userId === user.id && item.lessonId === lessonId); if (record) return send(res, 200, { awarded: false, reward, user: publicUser(user), progress: record }); record = { id: id('progress'), userId: user.id, lessonId, completedAt: new Date().toISOString(), ...reward }; db.progress.push(record); user.xp += reward.xp; user.coins += reward.coins; await save(db); return send(res, 201, { awarded: true, reward, user: publicUser(user), progress: record }); }
  if (method === 'GET' && path === '/api/chats') { const rooms = db.groups.filter(group => !group.private || group.members.includes(user.id) || canUseGroup(user, group)).map(group => ({ ...group, messages: db.messages.filter(message => message.chatId === group.id).slice(-30) })); const directs = db.messages.filter(message => message.kind === 'direct' && message.participants.includes(user.id)).slice(-80); return send(res, 200, { groups: rooms, directMessages: directs }); }
  if (method === 'POST' && path === '/api/chats/groups') { const input = await body(req); const name = String(input.name || '').trim().slice(0, 80); if (name.length < 3) return send(res, 422, { error: 'A group name needs at least three characters.' }); const group = { id: id('group'), name, private: true, members: [user.id], createdBy: user.id, createdAt: new Date().toISOString() }; db.groups.push(group); await save(db); return send(res, 201, { group }); }
  if (method === 'POST' && path.startsWith('/api/chats/') && path.endsWith('/messages')) { const chatId = decodeURIComponent(path.slice('/api/chats/'.length, -'/messages'.length)); const input = await body(req); const text = String(input.text || '').trim(); if (!text || text.length > 2000) return send(res, 422, { error: 'A message must be between 1 and 2,000 characters.' }); const group = db.groups.find(item => item.id === chatId); if (!group || (!group.private && !canUseGroup(user, group)) || (group.private && group.members.length && !group.members.includes(user.id) && group.createdBy !== user.id)) return send(res, 403, { error: 'You cannot post in this chat.' }); const message = { id: id('msg'), kind: 'group', chatId, userId: user.id, author: user.name, avatar: user.avatar, text, createdAt: new Date().toISOString() }; db.messages.push(message); await save(db); return send(res, 201, { message }); }
  return send(res, 404, { error: 'Route not found.' });
}

const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };
async function staticFile(res, pathname) { const requested = pathname === '/' ? '/velora-dashboard-upgraded.html' : pathname; const file = normalize(join(root, requested)); if (!file.startsWith(root)) return send(res, 403, { error: 'Forbidden.' }); try { await access(file); const content = await readFile(file); res.writeHead(200, { 'content-type': mime[extname(file)] || 'application/octet-stream' }); res.end(content); } catch { send(res, 404, { error: 'File not found.' }); } }
createServer(async (req, res) => { try { if (req.method === 'OPTIONS') return send(res, 204, {}); const url = new URL(req.url, `http://${req.headers.host}`); if (url.pathname.startsWith('/api/')) return await api(req, res, url.pathname); return await staticFile(res, url.pathname); } catch (error) { console.error(error); send(res, 500, { error: error.message || 'Unexpected server error.' }); } }).listen(port, host, () => console.log(`VE LORA is running at http://${host}:${port}`));
