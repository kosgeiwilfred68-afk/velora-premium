import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { normalize, join } from 'node:path';

const root=normalize(join(import.meta.dirname,'..'));
const appPort=43128,storePort=43129,appOrigin=`http://127.0.0.1:${appPort}`,storeOrigin=`http://127.0.0.1:${storePort}`;
const password='MessageStore!42',now=new Date().toISOString(),profileAvatar=`data:image/png;base64,${'A'.repeat(180_000)}`;
const legacyHash=value=>{const salt='message-store-test';return`${salt}:${createHash('sha512').update(`${salt}:${value}`).digest('hex')}`};
const learner=(id,name,email)=>({id,name,email,plan:'explorer',role:'learner',emailVerifiedAt:now,passwordHash:legacyHash(password),xp:0,coins:0,createdAt:now});
const senderProfile={...learner('usr_sender','Sender','sender@example.com'),avatar:profileAvatar};
const legacyMessage={id:'msg_legacy',kind:'direct',participants:['usr_receiver','usr_sender'],userId:'usr_sender',author:'Sender',avatar:profileAvatar,text:'Legacy history stays visible without duplicating the profile photo.',readBy:['usr_sender'],createdAt:now};
const state={users:[senderProfile,learner('usr_receiver','Receiver','receiver@example.com')],groups:[{id:'global',name:'VE LORA Lounge',private:false,members:['usr_sender','usr_receiver'],createdBy:'usr_sender'}],messages:[legacyMessage],notifications:[],progress:[],certificates:[],purchases:[],emailVerifications:[],reports:[],feedback:[],audit:[],adminSecurity:[],adminEmailChallenges:[]};
const stored=[];
const sendJson=(res,status,value)=>{res.writeHead(status,{'content-type':'application/json'});res.end(value===null?'':JSON.stringify(value));};
const matching=(item,key,value)=>{
  if(!value)return true;
  if(value.startsWith('eq.'))return String(item[key]??'')===value.slice(3);
  if(value.startsWith('cs.{'))return Array.isArray(item[key])&&item[key].includes(value.slice(4,-1));
  if(value.startsWith('in.('))return value.slice(4,-1).split(',').includes(String(item[key]??''));
  return true;
};
const storeServer=createServer(async(req,res)=>{
  const url=new URL(req.url,storeOrigin),body=await new Promise(resolve=>{let raw='';req.on('data',chunk=>raw+=chunk);req.on('end',()=>resolve(raw?JSON.parse(raw):{}));});
  if(url.pathname==='/rest/v1/velora_server_state'){
    if(req.method==='GET')return sendJson(res,200,[{payload:state}]);
    if(req.method==='POST'){Object.assign(state,body.payload);return sendJson(res,204,null);}
  }
  if(url.pathname==='/rest/v1/velora_messages'){
    const params=url.searchParams,filtered=stored.filter(item=>[...params].every(([key,value])=>['select','order','limit'].includes(key)||matching(item,key,value)));
    if(req.method==='GET'){const desc=params.get('order')?.includes('.desc'),rows=filtered.slice().sort((a,b)=>new Date(a.created_at)-new Date(b.created_at));if(desc)rows.reverse();return sendJson(res,200,rows.slice(0,Number(params.get('limit'))||rows.length));}
    if(req.method==='POST'){const duplicate=stored.find(item=>item.user_id===body.user_id&&body.client_message_id&&item.client_message_id===body.client_message_id);if(duplicate)return sendJson(res,409,{message:'duplicate'});stored.push(body);return sendJson(res,201,[body]);}
    if(req.method==='PATCH'){for(const item of filtered)Object.assign(item,body);return sendJson(res,200,filtered);}
  }
  if(url.pathname==='/rest/v1/rpc/velora_mark_message_thread_read'){
    const key=body.p_kind==='direct'?`direct:${[body.p_user_id,body.p_peer_id].sort().join(':')}`:`group:${body.p_peer_id}`;let changed=0;
    for(const item of stored)if(item.conversation_key===key&&item.user_id!==body.p_user_id&&!item.read_by.includes(body.p_user_id)){item.read_by.push(body.p_user_id);changed++;}
    return sendJson(res,200,changed);
  }
  return sendJson(res,404,{error:'Mock route not found'});
});
await new Promise(resolve=>storeServer.listen(storePort,'127.0.0.1',resolve));
const child=spawn(process.execPath,['backend/server.mjs'],{cwd:root,env:{...process.env,NODE_ENV:'test',PORT:String(appPort),HOST:'127.0.0.1',APP_ORIGIN:appOrigin,SESSION_SECRET:'message-store-test-session-secret-more-than-thirty-two-characters',SUPABASE_URL:storeOrigin,SUPABASE_SECRET_KEY:'test-secret',SUPABASE_MESSAGE_STORE:'active',COMMUNITY_MODE:'open'},stdio:['ignore','pipe','pipe']});
let output='';child.stdout.on('data',chunk=>output+=chunk);child.stderr.on('data',chunk=>output+=chunk);
const request=async(path,{method='GET',token,body}={})=>{const response=await fetch(`${appOrigin}${path}`,{method,headers:{...(token?{authorization:`Bearer ${token}`}:{}) ,...(body?{'content-type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});return{response,data:await response.json().catch(()=>({}))}};
const expect=async(path,status,options)=>{const result=await request(path,options);assert.equal(result.response.status,status,`${path}: ${JSON.stringify(result.data)}`);return result;};
try{
  const deadline=Date.now()+12000;
  while(Date.now()<deadline){try{const health=await request('/api/health');if(health.response.ok){assert.equal(health.data.messageStorage,'active');break;}}catch{}await sleep(100);}
  if(child.exitCode!==null)throw Error(output);
  const sender=(await expect('/api/auth/login',200,{method:'POST',body:{email:'sender@example.com',password}})).data.token;
  const receiver=(await expect('/api/auth/login',200,{method:'POST',body:{email:'receiver@example.com',password}})).data.token;
  const first=await expect('/api/chats/direct',201,{method:'POST',token:sender,body:{recipientId:'usr_receiver',text:'This message bypasses the shared state document.',clientMessageId:'fast-send-001'}});
  assert.equal(stored.length,1);assert.equal(stored[0].avatar,null,'Dedicated storage must not copy profile photos into messages.');assert.equal(first.data.message.avatar,null,'Message responses must not duplicate profile photos.');assert.equal(state.messages.length,1,'Fast sends must not grow the shared state document.');assert.equal(state.messages[0].avatar,null,'Legacy messages must be compacted before state is saved.');
  const retry=await expect('/api/chats/direct',200,{method:'POST',token:sender,body:{recipientId:'usr_receiver',text:'This message bypasses the shared state document.',clientMessageId:'fast-send-001'}});
  assert.equal(retry.data.duplicate,true);assert.equal(retry.data.message.id,first.data.message.id);assert.equal(stored.length,1);
  const thread=await expect('/api/chats/thread?kind=direct&peerId=usr_sender',200,{token:receiver});
  assert.equal(thread.data.messages.at(-1).id,first.data.message.id);assert.equal(thread.data.messages.find(message=>message.id==='msg_legacy').avatar,null,'Legacy history should remain visible without a copied profile photo.');
  const group=await expect('/api/chats/global/messages',201,{method:'POST',token:sender,body:{text:'A fast group message for the learning room.',clientMessageId:'fast-group-001'}});
  assert.equal(stored.length,2);assert.equal(state.messages.length,1,'Group sends must not grow the shared state document.');
  const groupThread=await expect('/api/chats/thread?kind=group&peerId=global',200,{token:receiver});
  assert.equal(groupThread.data.messages.at(-1).id,group.data.message.id);
  await expect('/api/chats/read',200,{method:'POST',token:receiver,body:{kind:'direct',peerId:'usr_sender'}});
  assert.ok(stored[0].read_by.includes('usr_receiver'));
  await sleep(50);
  assert.ok(state.notifications.some(item=>item.userId==='usr_receiver'&&item.sourceId===first.data.message.id),'Recipient notification should persist independently.');
  console.log(JSON.stringify({passed:1,check:'dedicated message store preserves history, retries, reads, notifications, and compact message payloads'},null,2));
}finally{
  child.kill();storeServer.close();
}
