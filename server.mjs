import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { env, providerStatus } from './config.mjs';
import { createCheckout, marketPrices, sendWelcomeEmail } from './providers.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = normalize(join(here, '..'));
const dataDir = join(here, 'data');
const dbFile = join(dataDir, 'velora.json');
const port = Number(env.PORT || 3000);
const host = env.HOST || '127.0.0.1';
const secret = env.SESSION_SECRET || 'development-only-change-before-production';
const origin = env.APP_ORIGIN || `http://${host}:${port}`;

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
const initialDb = { users: [], groups: [{ id: 'global', name: 'VE LORA Lounge', private: false, members: [] }, { id: 'markets', name: 'Market Study Room', private: false, members: [] }, { id: 'vip-lab', name: 'VIP Practice Lab', private: true, tier: 'premium', members: [] }], messages: [], progress: [], notifications: [], purchases: [], reports: [], audit: [] };
const clone = value => JSON.parse(JSON.stringify(value));

async function database() {
  // The repository ships with backend/data/velora.json. Read it first so a normal
  // request never depends on creating a directory at runtime.
  try { const data=JSON.parse(await readFile(dbFile, 'utf8')); data.notifications ||= []; data.purchases ||= []; data.reports ||= []; data.audit ||= []; data.users.forEach(user=>user.role ||= 'learner'); return data; }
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
function publicUser(user) { const { passwordHash: _, ...safe } = user; return { ...safe, role:isAdmin(user)?'admin':(safe.role||'learner') }; }
function validEmail(email) {
  if (email.length > 254 || /\.\.|\s/.test(email)) return false;
  const parts = email.split('@');
  if (parts.length !== 2 || !parts[0] || parts[0].length > 64) return false;
  const labels = parts[1].split('.');
  return labels.length > 1 && labels.every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label)) && labels.at(-1).length >= 2;
}
function send(res, status, data) { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type, authorization', 'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS' }); res.end(JSON.stringify(data)); }
async function rawBody(req) { const chunks = []; let bytes = 0; for await (const chunk of req) { bytes += chunk.length; if (bytes > 1_500_000) throw Error('Request is too large.'); chunks.push(chunk); } return Buffer.concat(chunks); }
async function body(req) { try { return JSON.parse((await rawBody(req)).toString('utf8') || '{}'); } catch { throw Error('Invalid JSON body.'); } }
function stripeEvent(raw,header){if(!env.STRIPE_WEBHOOK_SECRET)throw Error('Stripe webhook is not configured.');const parts=Object.fromEntries(String(header||'').split(',').map(x=>x.split('='))),timestamp=Number(parts.t),signature=parts.v1;if(!timestamp||!signature||Math.abs(Date.now()/1000-timestamp)>300)throw Error('Invalid Stripe webhook timestamp.');const expected=createHmac('sha256',env.STRIPE_WEBHOOK_SECRET).update(`${timestamp}.${raw}`).digest('hex');const a=Buffer.from(signature),b=Buffer.from(expected);if(a.length!==b.length||!timingSafeEqual(a,b))throw Error('Invalid Stripe webhook signature.');return JSON.parse(raw.toString('utf8'))}
function requireUser(req, res, db) { const user = authenticate(req, db); if (!user) { send(res, 401, { error: 'Sign in is required.' }); return null; } if(user.status==='suspended'){send(res,403,{error:'This account is suspended. Contact VE LORA support.'});return null} return user; }
function canUseGroup(user, group) { return !group.tier || user.plan === 'pro' || user.plan === group.tier; }
const adminEmails=()=>String(env.ADMIN_EMAILS||'').split(',').map(value=>value.trim().toLowerCase()).filter(Boolean);
const isAdmin=user=>user?.role==='admin'||adminEmails().includes(String(user?.email||'').toLowerCase());
function requireAdmin(user,res){if(!isAdmin(user)){send(res,403,{error:'Administrator access is required.'});return false}return true}
function audit(db,user,action,target,detail={}){db.audit.unshift({id:id('audit'),adminId:user.id,admin:user.name,action,target,detail,createdAt:new Date().toISOString()});db.audit=db.audit.slice(0,500)}

async function api(req, res, path) {
  const db = await database(); const method = req.method;
  if (method === 'GET' && path === '/api/health') return send(res, 200, { ok: true, service: 'VE LORA API', time: new Date().toISOString() });
  if (method === 'GET' && path === '/api/providers') return send(res, 200, { providers: providerStatus() });
  if (method === 'GET' && path === '/api/market/prices') { try { return send(res, 200, { live: true, source: 'CoinGecko', assets: await marketPrices() }); } catch (error) { return send(res, 503, { live: false, error: error.message }); } }
  if (method === 'POST' && path === '/api/webhooks/stripe') { try { const event=stripeEvent(await rawBody(req),req.headers['stripe-signature']); if(event.type==='checkout.session.completed'){const session=event.data.object,userId=session.client_reference_id||session.metadata?.user_id,plan=session.metadata?.plan,user=db.users.find(item=>item.id===userId);if(user&&['premium','pro'].includes(plan)){user.plan=plan;db.purchases.push({id:id('purchase'),userId:user.id,provider:'stripe',providerId:session.id,plan,status:'paid',createdAt:new Date().toISOString()});db.notifications.push({id:id('notice'),userId:user.id,type:'success',title:`${plan==='pro'?'VIP Pro':'VIP Premium'} activated`,body:'Stripe confirmed your payment and your Academy access is active.',readAt:null,createdAt:new Date().toISOString()});await save(db)}}return send(res,200,{received:true})}catch(error){return send(res,400,{error:error.message})} }
  if (method === 'POST' && path === '/api/auth/register') { const input = await body(req); const name = String(input.name || '').trim(); const email = String(input.email || '').toLowerCase().trim(); const password = String(input.password || ''); if (name.length < 2 || !validEmail(email)) return send(res, 422, { error: 'Enter your name and a legitimate email address.' }); if (password.length < 10 || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password)) return send(res, 422, { error: 'Password must be at least 10 characters and include a number and symbol.' }); if (db.users.some(user => user.email === email)) return send(res, 409, { error: 'An account already exists for that email. Please log in instead.' }); const user = { id: id('usr'), name, email, passwordHash: passwordHash(password), plan: 'explorer', avatar: null, bio: '', headline: 'Crypto learner', city: '', country: '', goal: 'Build a calm, evidence-led learning process.', interests: 'Bitcoin, wallet safety, risk management', xp: 0, coins: 0, createdAt: new Date().toISOString() }; db.users.push(user); db.notifications.push({ id:id('notice'), userId:user.id, type:'welcome', title:'Welcome to VE LORA', body:'Your Explorer learning journey is ready.', readAt:null, createdAt:new Date().toISOString() }); await save(db); sendWelcomeEmail(user).catch(error=>console.error('Welcome email:',error.message)); return send(res, 201, { token: issue(user), user: publicUser(user) }); }
  if (method === 'POST' && path === '/api/auth/login') { const input = await body(req); const user = db.users.find(item => item.email === String(input.email || '').toLowerCase().trim()); if (!user || !passwordMatches(String(input.password || ''), user.passwordHash)) return send(res, 401, { error: 'Invalid email or password.' }); return send(res, 200, { token: issue(user), user: publicUser(user) }); }
  const user = requireUser(req, res, db); if (!user) return;
  if (path.startsWith('/api/admin') && !requireAdmin(user,res)) return;
  if (method === 'GET' && path === '/api/admin/overview') { const now=Date.now(),week=now-7*86400000;return send(res,200,{metrics:{users:db.users.length,newUsers:db.users.filter(x=>new Date(x.createdAt).getTime()>=week).length,lessons:db.progress.length,messages:db.messages.length,groups:db.groups.length,revenueEvents:db.purchases.filter(x=>x.status==='paid').length,openReports:db.reports.filter(x=>x.status!=='resolved').length,unreadNotifications:db.notifications.filter(x=>!x.readAt).length},plans:{explorer:db.users.filter(x=>x.plan==='explorer').length,premium:db.users.filter(x=>x.plan==='premium').length,pro:db.users.filter(x=>x.plan==='pro').length},providers:providerStatus(),recent:db.audit.slice(0,12)}) }
  if (method === 'GET' && path === '/api/admin/users') return send(res,200,{users:db.users.map(account=>({...publicUser(account),progress:db.progress.filter(x=>x.userId===account.id).length,messages:db.messages.filter(x=>x.userId===account.id).length,purchases:db.purchases.filter(x=>x.userId===account.id).length,status:account.status||'active'}))});
  if (method === 'PUT' && path.startsWith('/api/admin/users/')) { const targetId=decodeURIComponent(path.slice('/api/admin/users/'.length)),target=db.users.find(x=>x.id===targetId);if(!target)return send(res,404,{error:'Learner not found.'});const input=await body(req);if(input.plan!==undefined&&['explorer','premium','pro'].includes(input.plan))target.plan=input.plan;if(input.status!==undefined&&['active','suspended'].includes(input.status))target.status=input.status;if(input.role!==undefined&&['learner','moderator','admin'].includes(input.role)){if(target.id===user.id&&input.role!=='admin')return send(res,422,{error:'You cannot remove your own administrator access.'});target.role=input.role}audit(db,user,'user.updated',target.id,{plan:target.plan,status:target.status||'active',role:target.role});await save(db);return send(res,200,{user:publicUser(target)}) }
  if (method === 'GET' && path === '/api/admin/groups') return send(res,200,{groups:db.groups.map(group=>({...group,messageCount:db.messages.filter(x=>x.chatId===group.id).length,memberCount:group.members?.length||0}))});
  if (method === 'GET' && path === '/api/admin/messages') return send(res,200,{messages:db.messages.slice(-200).reverse()});
  if (method === 'DELETE' && path.startsWith('/api/admin/messages/')) { const messageId=decodeURIComponent(path.slice('/api/admin/messages/'.length)),index=db.messages.findIndex(x=>x.id===messageId);if(index<0)return send(res,404,{error:'Message not found.'});const [removed]=db.messages.splice(index,1);audit(db,user,'message.removed',messageId,{chatId:removed.chatId,author:removed.author});await save(db);return send(res,200,{removed:true}) }
  if (method === 'GET' && path === '/api/admin/reports') return send(res,200,{reports:db.reports.slice().reverse()});
  if (method === 'PUT' && path.startsWith('/api/admin/reports/')) { const reportId=decodeURIComponent(path.slice('/api/admin/reports/'.length)),report=db.reports.find(x=>x.id===reportId);if(!report)return send(res,404,{error:'Report not found.'});const input=await body(req);report.status=['open','reviewing','resolved'].includes(input.status)?input.status:report.status;report.reviewedBy=user.id;report.updatedAt=new Date().toISOString();audit(db,user,'report.updated',report.id,{status:report.status});await save(db);return send(res,200,{report}) }
  if (method === 'POST' && path === '/api/admin/notifications/broadcast') { const input=await body(req),title=String(input.title||'').trim().slice(0,100),message=String(input.message||'').trim().slice(0,500),audience=['all','explorer','premium','pro'].includes(input.audience)?input.audience:'all';if(!title||!message)return send(res,422,{error:'Enter a title and message.'});const recipients=db.users.filter(x=>audience==='all'||x.plan===audience);const createdAt=new Date().toISOString();recipients.forEach(account=>db.notifications.push({id:id('notice'),userId:account.id,type:'announcement',title,body:message,readAt:null,createdAt}));audit(db,user,'notification.broadcast',audience,{title,recipients:recipients.length});await save(db);return send(res,201,{sent:recipients.length}) }
  if (method === 'GET' && path === '/api/admin/purchases') return send(res,200,{purchases:db.purchases.slice().reverse()});
  if (method === 'GET' && path === '/api/admin/audit') return send(res,200,{audit:db.audit.slice(0,300)});
  if (method === 'GET' && path === '/api/me') return send(res, 200, { user: publicUser(user), progress: db.progress.filter(item => item.userId === user.id) });
  if (method === 'GET' && path === '/api/notifications') return send(res, 200, { notifications: db.notifications.filter(item=>item.userId===user.id).slice(-50).reverse() });
  if (method === 'POST' && path === '/api/notifications/read') { db.notifications.filter(item=>item.userId===user.id).forEach(item=>item.readAt ||= new Date().toISOString()); await save(db); return send(res, 200, { ok:true }); }
  if (method === 'POST' && path === '/api/billing/checkout') { const input=await body(req),plan=String(input.plan||''); if(!['premium','pro'].includes(plan))return send(res,422,{error:'Choose Premium or Pro.'}); try{return send(res,201,{checkout:await createCheckout(plan,user)})}catch(error){return send(res,503,{error:error.message})} }
  if (method === 'PUT' && path === '/api/me') { const input = await body(req); if (input.name !== undefined) user.name = String(input.name).trim().slice(0, 60); if (input.bio !== undefined) user.bio = String(input.bio).trim().slice(0, 300); for (const [field,limit] of Object.entries({ headline:80, city:50, country:50, goal:220, interests:180 })) if (input[field] !== undefined) user[field] = String(input[field]).trim().slice(0, limit); if (input.avatar !== undefined) { const value = String(input.avatar || ''); if (value && (!value.startsWith('data:image/') || value.length > 1_300_000)) return send(res, 422, { error: 'Use an image smaller than 1 MB.' }); user.avatar = value || null; } await save(db); return send(res, 200, { user: publicUser(user) }); }
  if (method === 'POST' && path.startsWith('/api/progress/')) { const lessonId = decodeURIComponent(path.slice('/api/progress/'.length)); const reward = rewardFor(lessonId, user); if (!reward) return send(res, 404, { error: 'This lesson is not configured in the reward catalog.' }); if (reward.denied) return send(res, 403, { error: `This lesson requires ${reward.denied} membership.` }); let record = db.progress.find(item => item.userId === user.id && item.lessonId === lessonId); if (record) return send(res, 200, { awarded: false, reward, user: publicUser(user), progress: record }); record = { id: id('progress'), userId: user.id, lessonId, completedAt: new Date().toISOString(), ...reward }; db.progress.push(record); user.xp += reward.xp; user.coins += reward.coins; await save(db); return send(res, 201, { awarded: true, reward, user: publicUser(user), progress: record }); }
  if (method === 'GET' && path === '/api/chats') { const rooms = db.groups.filter(group => !group.private || group.members.includes(user.id) || canUseGroup(user, group)).map(group => ({ ...group, messages: db.messages.filter(message => message.chatId === group.id).slice(-30) })); const directs = db.messages.filter(message => message.kind === 'direct' && message.participants.includes(user.id)).slice(-80); return send(res, 200, { groups: rooms, directMessages: directs }); }
  if (method === 'POST' && path === '/api/chats/groups') { const input = await body(req); const name = String(input.name || '').trim().slice(0, 80); if (name.length < 3) return send(res, 422, { error: 'A group name needs at least three characters.' }); const group = { id: id('group'), name, private: true, members: [user.id], createdBy: user.id, createdAt: new Date().toISOString() }; db.groups.push(group); await save(db); return send(res, 201, { group }); }
  if (method === 'POST' && path.startsWith('/api/chats/') && path.endsWith('/messages')) { const chatId = decodeURIComponent(path.slice('/api/chats/'.length, -'/messages'.length)); const input = await body(req); const text = String(input.text || '').trim(); if (!text || text.length > 2000) return send(res, 422, { error: 'A message must be between 1 and 2,000 characters.' }); const group = db.groups.find(item => item.id === chatId); if (!group || (!group.private && !canUseGroup(user, group)) || (group.private && group.members.length && !group.members.includes(user.id) && group.createdBy !== user.id)) return send(res, 403, { error: 'You cannot post in this chat.' }); const message = { id: id('msg'), kind: 'group', chatId, userId: user.id, author: user.name, avatar: user.avatar, text, createdAt: new Date().toISOString() }; db.messages.push(message); await save(db); return send(res, 201, { message }); }
  return send(res, 404, { error: 'Route not found.' });
}

const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };
async function staticFile(res, pathname) { const requested = pathname === '/' ? '/velora-dashboard-upgraded.html' : pathname; const file = normalize(join(root, requested)); if (!file.startsWith(root)) return send(res, 403, { error: 'Forbidden.' }); try { await access(file); const content = await readFile(file); res.writeHead(200, { 'content-type': mime[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store, max-age=0' }); res.end(content); } catch { send(res, 404, { error: 'File not found.' }); } }
createServer(async (req, res) => { try { if (req.method === 'OPTIONS') return send(res, 204, {}); const url = new URL(req.url, `http://${req.headers.host}`); if (url.pathname.startsWith('/api/')) return await api(req, res, url.pathname); return await staticFile(res, url.pathname); } catch (error) { console.error(error); send(res, 500, { error: error.message || 'Unexpected server error.' }); } }).listen(port, host, () => console.log(`VE LORA is running at http://${host}:${port}`));
