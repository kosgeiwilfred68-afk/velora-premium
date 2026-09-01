import assert from 'node:assert/strict';
import { createHash, createHmac } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, normalize } from 'node:path';
import { spawn } from 'node:child_process';

const root=normalize(join(import.meta.dirname,'..'));
const node=process.execPath;
const port=43127;
const origin=`http://127.0.0.1:${port}`;
const password='LaunchTest!42';
const adminSecret='JBSWY3DPEHPK3PXP';
const stripeWebhookSecret='whsec_velora_isolated_test';
const mpesaCallbackToken='velora-isolated-mpesa-callback-token';
const temp=await mkdtemp(join(tmpdir(),'velora-backend-test-'));
const dbFile=join(temp,'velora-test.json');
const now=new Date().toISOString();
const legacyHash=value=>{const salt='velora-test-salt';return`${salt}:${createHash('sha512').update(`${salt}:${value}`).digest('hex')}`};
const user=(id,name,email,plan='explorer',extra={})=>({id,name,email,plan,role:'learner',emailVerifiedAt:now,passwordHash:legacyHash(password),xp:0,coins:0,createdAt:now,...extra});
const db={
  users:[
    user('usr_explorer','Explorer Learner','explorer@example.com'),
    user('usr_premium','Premium Learner','premium@example.com','premium'),
    user('usr_pro','Pro Learner','pro@example.com','pro'),
    user('usr_unverified','Unverified Learner','unverified@example.com','explorer',{emailVerifiedAt:null}),
    user('usr_admin','Launch Administrator','admin@example.com','pro',{role:'admin',adminTotpSecret:adminSecret,adminTotpEnrolledAt:now})
  ],
  groups:[{id:'global',name:'VE LORA Lounge',private:false,members:[]},{id:'markets',name:'Market Study Room',private:false,members:[]},{id:'vip-lab',name:'VIP Practice Lab',private:true,tier:'premium',members:[]}],
  messages:[],progress:[],certificates:[],notifications:[],purchases:[
    {id:'purchase_stripe_test',userId:'usr_premium',provider:'stripe',providerId:'cs_velora_test',plan:'pro',status:'pending',createdAt:now},
    {id:'purchase_mpesa_test',userId:'usr_explorer',provider:'mpesa',providerId:'ws_CO_velora_test',plan:'premium',status:'pending',amount:2499,currency:'KES',createdAt:now}
  ],emailVerifications:[],reports:[],feedback:[],audit:[],adminSecurity:[],adminEmailChallenges:[]
};
await writeFile(dbFile,JSON.stringify(db,null,2));

const child=spawn(node,['backend/server.mjs'],{
  cwd:root,
  env:{...process.env,NODE_ENV:'test',PORT:String(port),HOST:'127.0.0.1',APP_ORIGIN:origin,SESSION_SECRET:'test-session-secret-with-more-than-thirty-two-characters',VELORA_DATA_FILE:dbFile,ADMIN_EMAILS:'admin@example.com',STRIPE_WEBHOOK_SECRET:stripeWebhookSecret,MPESA_CALLBACK_TOKEN:mpesaCallbackToken,COMMUNITY_MODE:'open'},
  stdio:['ignore','pipe','pipe']
});
let serverOutput='';
child.stdout.on('data',chunk=>serverOutput+=chunk);
child.stderr.on('data',chunk=>serverOutput+=chunk);

async function waitForServer(){
  const deadline=Date.now()+12000;
  while(Date.now()<deadline){
    if(child.exitCode!==null)throw Error(`Test server stopped early.\n${serverOutput}`);
    try{const response=await fetch(`${origin}/api/health`);if(response.ok)return}catch{}
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  throw Error(`Test server did not start.\n${serverOutput}`);
}
async function request(path,{method='GET',token,body,raw,headers:inputHeaders={}}={}){
  const headers={...inputHeaders};
  if(token)headers.authorization=`Bearer ${token}`;
  if(body)headers['content-type']='application/json';
  const response=await fetch(`${origin}${path}`,{method,headers,body:raw??(body?JSON.stringify(body):undefined)});
  const data=await response.json().catch(()=>({}));
  return{response,data};
}
async function expect(path,status,options){const result=await request(path,options);assert.equal(result.response.status,status,`${options?.method||'GET'} ${path}: ${JSON.stringify(result.data)}`);return result}
async function login(email,input={}){const {data}=await expect('/api/auth/login',200,{method:'POST',body:{email,password,...input}});assert.ok(data.token);return data.token}
const b32='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function decodeBase32(value){let bits='';for(const char of value.replace(/=+$/,'').toUpperCase())bits+=b32.indexOf(char).toString(2).padStart(5,'0');const bytes=[];for(let i=0;i+8<=bits.length;i+=8)bytes.push(parseInt(bits.slice(i,i+8),2));return Buffer.from(bytes)}
function totp(secret){const counter=Math.floor(Date.now()/30000),buffer=Buffer.alloc(8);buffer.writeBigUInt64BE(BigInt(counter));const digest=createHmac('sha1',decodeBase32(secret)).update(buffer).digest(),offset=digest.at(-1)&15;return(String((digest.readUInt32BE(offset)&0x7fffffff)%1000000).padStart(6,'0'))}
function stripeRequest(event){const raw=JSON.stringify(event),timestamp=Math.floor(Date.now()/1000),signature=createHmac('sha256',stripeWebhookSecret).update(`${timestamp}.${raw}`).digest('hex');return{method:'POST',raw,headers:{'content-type':'application/json','stripe-signature':`t=${timestamp},v1=${signature}`}}}

const results=[];
const check=async(name,work)=>{await work();results.push(name)};
try{
  await waitForServer();
  await check('health, security headers and efficient dashboard delivery',async()=>{const {response,data}=await expect('/api/health',200);assert.equal(data.ok,true);assert.equal(data.kind,'liveness');assert.equal(data.communityMode,'open');assert.ok(response.headers.get('x-request-id'));assert.equal(response.headers.get('x-frame-options'),'DENY');const dashboard=await fetch(`${origin}/velora-dashboard-upgraded.html`),html=await dashboard.text(),activeHtml=html.replace(/<!--[\s\S]*?-->/g,'');assert.equal(dashboard.status,200);assert.match(activeHtml,/platform-head-v114\.css\?v=114\.\d+/);assert.match(activeHtml,/platform-tail-v114\.css\?v=114\.\d+/);assert.match(activeHtml,/platform-bundle-v114\.js\?v=114\.\d+/);assert.doesNotMatch(activeHtml,/(?:src|href)="(?:js|css)\/(?!platform-(?:head|tail|bundle)-v114\.)/);for(const path of ['/css/platform-head-v114.css','/css/platform-tail-v114.css','/js/platform-bundle-v114.js']){const asset=await fetch(`${origin}${path}`,{headers:{'accept-encoding':'gzip'}});assert.equal(asset.status,200);assert.match(asset.headers.get('cache-control')||'',/max-age=300/);assert.equal(asset.headers.get('content-encoding'),'gzip');assert.equal(asset.headers.get('x-frame-options'),'DENY');assert.ok((await asset.text()).includes('VE LORA'))}});
  await check('private API rejects anonymous access',async()=>{await expect('/api/me',401)});
  await check('registration validation and duplicate protection',async()=>{await expect('/api/auth/register',422,{method:'POST',body:{name:'A',email:'not-an-email',password:'weak'}});await expect('/api/auth/register',409,{method:'POST',body:{name:'Existing',email:'explorer@example.com',password}})});
  await check('registration rolls back when verification delivery is unavailable',async()=>{await expect('/api/auth/register',503,{method:'POST',body:{name:'New Learner',email:'new@example.com',password}});await expect('/api/auth/register',503,{method:'POST',body:{name:'New Learner',email:'new@example.com',password}})});
  await check('login failures do not expose account details',async()=>{await expect('/api/auth/login',401,{method:'POST',body:{email:'missing@example.com',password}});const {data}=await expect('/api/auth/login',403,{method:'POST',body:{email:'unverified@example.com',password}});assert.equal(data.requiresEmailVerification,true)});
  const explorer=await login('explorer@example.com');
  const premium=await login('premium@example.com');
  const pro=await login('pro@example.com');
  await check('simulator state, daily check-in streak and safe preferences follow the authenticated account across devices',async()=>{const synced=await expect('/api/me/state',200,{method:'PUT',token:premium,body:{paper:{cash:43210.5,holdings:{BTC:.02,ETH:0,SOL:0,BNB:0},orders:[{id:'sim-sync',side:'buy',type:'market',symbol:'BTC',amount:.02,fillPrice:1000,fee:2,status:'filled',createdAt:now}],pending:[],journal:[{id:'journal-sync',symbol:'BTC',text:'Risk and invalidation were documented before the virtual order.',createdAt:now}]},prefs:{theme:'light',dailyGoal:'30 minutes',notifications:false,watchlist:['BTC','SOL','INVALID']}}});assert.equal(synced.data.user.paper.cash,43210.5);assert.equal(synced.data.user.paper.journal.length,1);assert.deepEqual(synced.data.user.prefs.watchlist,['BTC','SOL']);assert.equal(synced.data.user.prefs.theme,'light');assert.equal(synced.data.user.plan,'premium');const secondDevice=await login('premium@example.com');const fresh=await expect('/api/me',200,{token:secondDevice});assert.equal(fresh.data.user.paper.holdings.BTC,.02);assert.equal(fresh.data.user.paper.journal[0].id,'journal-sync');assert.deepEqual(fresh.data.user.prefs.watchlist,['BTC','SOL']);assert.equal(fresh.data.user.prefs.dailyGoal,'30 minutes');assert.equal(fresh.data.user.plan,'premium');assert.equal(fresh.data.streak.current,1);assert.equal(fresh.data.streak.todayActive,true)});
  await check('virtual transaction records survive the authenticated account sync',async()=>{const transactionId='VL-SIM-TEST001',activity={id:`${transactionId}:filled`,transactionId,orderId:'sim-ledger',event:'filled',side:'buy',type:'market',symbol:'BTC',amount:.01,price:1000,fee:1,notional:10,createdAt:now};const synced=await expect('/api/me/state',200,{method:'PUT',token:premium,body:{paper:{cash:43200,holdings:{BTC:.03,ETH:0,SOL:0,BNB:0},orders:[{id:'sim-ledger',transactionId,side:'buy',type:'market',symbol:'BTC',amount:.01,fillPrice:1000,fee:1,notional:10,slippageBps:4,status:'filled',createdAt:now,executedAt:now}],pending:[],activity:[activity],journal:[]}}});assert.equal(synced.data.user.paper.activity[0].transactionId,transactionId);assert.equal(synced.data.user.paper.orders[0].notional,10);const fresh=await expect('/api/me',200,{token:premium});assert.equal(fresh.data.user.paper.activity[0].event,'filled');assert.equal(fresh.data.user.paper.orders[0].slippageBps,4)});
  await check('membership gates execute at runtime',async()=>{await expect('/api/progress/technical-analysis%3A0',403,{method:'POST',token:explorer});await expect('/api/progress/technical-analysis%3A0',201,{method:'POST',token:premium});await expect('/api/progress/institutional%3A0',403,{method:'POST',token:premium});await expect('/api/progress/institutional%3A0',201,{method:'POST',token:pro})});
  await check('progress is idempotent and returns the account learning snapshot',async()=>{const first=await expect('/api/progress/crypto-basics%3A0',201,{method:'POST',token:explorer});assert.equal(first.data.awarded,true);assert.equal(first.data.streak.current,1);assert.equal(first.data.completedLessons,1);const repeat=await expect('/api/progress/crypto-basics%3A0',200,{method:'POST',token:explorer});assert.equal(repeat.data.awarded,false);assert.equal(repeat.data.completedLessons,1);const hydrated=await expect('/api/me',200,{token:explorer});assert.equal(hydrated.data.progress.length,repeat.data.completedLessons);assert.equal(hydrated.data.streak.current,1)});
  await check('Explorer certificate is server issued and publicly verifiable',async()=>{for(const course of['crypto-basics','blockchain','wallet-security','market-vocab'])for(let index=0;index<12;index++)await expect(`/api/progress/${encodeURIComponent(`${course}:${index}`)}`,index===0&&course==='crypto-basics'?200:201,{method:'POST',token:explorer});const {data}=await expect('/api/certificates',200,{token:explorer});const certificate=data.certificates.find(item=>item.certificateId==='explorer');assert.ok(certificate?.verificationId);const verified=await expect(`/api/certificates/verify/${encodeURIComponent(certificate.verificationId)}`,200);assert.equal(verified.data.verified,true);assert.equal(verified.data.certificate.learnerName,'Explorer Learner')});
  await check('Community rejects unsafe claims and opens its home view quickly',async()=>{await expect('/api/community/posts',422,{method:'POST',token:explorer,body:{text:'Guaranteed risk-free profit for everyone'}});const created=await expect('/api/community/posts',201,{method:'POST',token:explorer,body:{text:'I verified the wallet address before confirming the simulated transfer.',type:'learning-achievement'}});const community=await expect('/api/community',200,{token:explorer}),home=await expect('/api/community/snapshot?view=home',200,{token:explorer}),full=await expect('/api/community/snapshot?view=full',200,{token:explorer});assert.ok(community.data.posts.some(post=>post.id===created.data.post.id));assert.equal(home.data.compact,true);assert.equal(home.data.snapshotScope,'home');assert.equal(full.data.snapshotScope,'full');assert.ok(home.data.posts.some(post=>post.id===created.data.post.id));assert.ok(home.data.posts.length<=12);assert.ok(full.data.posts.length<=60);assert.ok(Number(home.data.currentUser.streak?.current)>=1,'Community must receive the learner\'s verified streak.');assert.ok(community.data.people.every(person=>person.id&&person.name));assert.ok(community.data.people.every(person=>person.paper===undefined&&person.prefs===undefined),'Private simulator state and preferences must never appear in Community profiles.')});
  await check('private and group messages persist and notify the recipient',async()=>{const direct=await expect('/api/chats/direct',201,{method:'POST',token:explorer,body:{recipientId:'usr_premium',text:'A verified private learning message'}});assert.equal(direct.data.message.kind,'direct');const chatSummary=await expect('/api/chats/summary',200,{token:explorer});assert.equal(chatSummary.data.compact,true);assert.ok(chatSummary.data.directMessages.some(item=>item.id===direct.data.message.id));await expect('/api/chats/direct',422,{method:'POST',token:explorer,body:{recipientId:'usr_explorer',text:'This must not be a self chat'}});const directThread=await expect('/api/chats/thread?kind=direct&peerId=usr_explorer',200,{token:premium});assert.ok(directThread.data.messages.some(item=>item.id===direct.data.message.id));const privateGroup=await expect('/api/chats/groups',201,{method:'POST',token:explorer,body:{name:'Private Wallet Safety',private:true}}),privateId=privateGroup.data.group.id;await expect(`/api/chats/${privateId}/messages`,403,{method:'POST',token:premium,body:{text:'Should not send'}});await expect(`/api/community/groups/${privateId}/join`,403,{method:'POST',token:premium});const openGroup=await expect('/api/chats/groups',201,{method:'POST',token:explorer,body:{name:'Open Wallet Safety',private:false}}),openId=openGroup.data.group.id;await expect(`/api/community/groups/${openId}/join`,200,{method:'POST',token:premium});await expect(`/api/chats/${openId}/messages`,201,{method:'POST',token:premium,body:{text:'A verified group message'}});const notices=await expect('/api/notifications',200,{token:explorer});assert.ok(notices.data.notifications.some(item=>item.type==='message'&&item.sourceId))});
  await check('message delivery IDs make slow-network retries idempotent',async()=>{const clientMessageId='retry-safe-message-001',first=await expect('/api/chats/direct',201,{method:'POST',token:explorer,body:{recipientId:'usr_pro',text:'A retry-safe private learning message',clientMessageId}}),retried=await expect('/api/chats/direct',200,{method:'POST',token:explorer,body:{recipientId:'usr_pro',text:'A retry-safe private learning message',clientMessageId}});assert.equal(retried.data.duplicate,true);assert.equal(retried.data.message.id,first.data.message.id);const thread=await expect('/api/chats/thread?kind=direct&peerId=usr_explorer',200,{token:pro});assert.equal(thread.data.messages.filter(message=>message.clientMessageId===clientMessageId).length,1)});
  await check('simultaneous messages in different chats both persist',async()=>{const [premiumSend,proSend]=await Promise.all([expect('/api/chats/direct',201,{method:'POST',token:explorer,body:{recipientId:'usr_premium',text:'Concurrent message for Premium'}}),expect('/api/chats/direct',201,{method:'POST',token:explorer,body:{recipientId:'usr_pro',text:'Concurrent message for Pro'}})]);const premiumThread=await expect('/api/chats/thread?kind=direct&peerId=usr_explorer',200,{token:premium}),proThread=await expect('/api/chats/thread?kind=direct&peerId=usr_explorer',200,{token:pro});assert.ok(premiumThread.data.messages.some(item=>item.id===premiumSend.data.message.id));assert.ok(proThread.data.messages.some(item=>item.id===proSend.data.message.id))});
  await check('Stripe rejects forged events and activates a verified purchase once',async()=>{const event={id:'evt_velora_test',type:'checkout.session.completed',data:{object:{id:'cs_velora_test',client_reference_id:'usr_premium',payment_status:'paid',currency:'usd',amount_total:3900,payment_intent:'pi_velora_test',metadata:{user_id:'usr_premium',plan:'pro'}}}};await expect('/api/webhooks/stripe',400,{method:'POST',raw:JSON.stringify(event),headers:{'content-type':'application/json','stripe-signature':'t=1,v1=forged'}});const before=(await expect('/api/notifications',200,{token:premium})).data.notifications.length;await expect('/api/webhooks/stripe',200,stripeRequest(event));await expect('/api/webhooks/stripe',200,stripeRequest(event));const status=await expect('/api/billing/status/purchase_stripe_test',200,{token:premium});assert.equal(status.data.payment.status,'paid');assert.equal(status.data.user.plan,'pro');const after=(await expect('/api/notifications',200,{token:premium})).data.notifications;assert.equal(after.length,before+1)});
  await check('M-Pesa rejects an untrusted callback and processes a matched receipt once',async()=>{const callback={Body:{stkCallback:{MerchantRequestID:'mr_velora_test',CheckoutRequestID:'ws_CO_velora_test',ResultCode:0,ResultDesc:'Processed',CallbackMetadata:{Item:[{Name:'Amount',Value:2499},{Name:'MpesaReceiptNumber',Value:'VELORA12345'},{Name:'TransactionDate',Value:20260818120000},{Name:'PhoneNumber',Value:254700000000}]}}}};await expect('/api/webhooks/mpesa?token=wrong',401,{method:'POST',body:callback});await expect(`/api/webhooks/mpesa?token=${encodeURIComponent(mpesaCallbackToken)}`,200,{method:'POST',body:callback});await expect(`/api/webhooks/mpesa?token=${encodeURIComponent(mpesaCallbackToken)}`,200,{method:'POST',body:callback});const status=await expect('/api/billing/status/purchase_mpesa_test',200,{token:explorer});assert.equal(status.data.payment.status,'paid');assert.equal(status.data.payment.receipt,'VELORA12345');assert.equal(status.data.user.plan,'premium')});
  await check('ordinary learners cannot access Admin APIs',async()=>{await expect('/api/admin/v2/founder',403,{token:explorer})});
  await check('Admin requires and accepts a second factor',async()=>{const initial=await expect('/api/auth/login',503,{method:'POST',body:{email:'admin@example.com',password}});assert.equal(initial.data.fallbackAvailable,true);const {data}=await expect('/api/auth/login',200,{method:'POST',body:{email:'admin@example.com',password,authenticatorFallback:true,otp:totp(adminSecret)}});assert.ok(data.token);const founder=await expect('/api/admin/v2/founder',200,{token:data.token});assert.equal(founder.data.metrics.students,4)});
  await check('password change revokes the previous session',async()=>{const changed=await expect('/api/auth/password',200,{method:'PUT',token:premium,body:{currentPassword:password,newPassword:'NewLaunch!43'}});assert.ok(changed.data.token);await expect('/api/me',401,{token:premium});await expect('/api/auth/login',200,{method:'POST',body:{email:'premium@example.com',password:'NewLaunch!43'}})});
  await check('password-confirmed account deletion removes the learner and revokes the session',async()=>{await expect('/api/me',422,{method:'DELETE',token:pro,body:{password:'wrong-password',confirm:'DELETE MY ACCOUNT'}});await expect('/api/me',200,{method:'DELETE',token:pro,body:{password,confirm:'DELETE MY ACCOUNT'}});await expect('/api/me',401,{token:pro});await expect('/api/auth/login',401,{method:'POST',body:{email:'pro@example.com',password}});const community=await expect('/api/community',200,{token:explorer});assert.ok(community.data.people.every(person=>person.id!=='usr_pro'))});
  const persisted=JSON.parse(await readFile(dbFile,'utf8'));
  assert.equal(persisted.users.length,4,'Failed registration must not leave an account behind, and the deleted learner must be removed.');
  console.log(JSON.stringify({passed:results.length,checks:results},null,2));
}finally{
  child.kill();
  await new Promise(resolve=>{if(child.exitCode!==null)return resolve();child.once('exit',resolve);setTimeout(resolve,1500)});
  await rm(temp,{recursive:true,force:true});
}
