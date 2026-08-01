/* VE LORA Community v38: student profiles and clean WhatsApp-style chats. */
(()=>{
  'use strict';
  let mode='home', data=null, chats=null, active='', profileId='', busy=false, poll=null;
  const token=()=>localStorage.getItem('velora-session-token');
  const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const initials=name=>String(name||'VL').split(/\s+/).map(x=>x[0]).join('').slice(0,2).toUpperCase();
  const when=value=>new Date(value).toLocaleString([],{dateStyle:'medium',timeStyle:'short'});
  const avatar=person=>person?.avatar?`<img class="v38-avatar" src="${esc(person.avatar)}" alt="">`:`<i class="v38-avatar">${esc(initials(person?.name))}</i>`;
  async function api(path,options={}){
    const response=await fetch('/api'+path,{...options,headers:{'content-type':'application/json',authorization:'Bearer '+token(),...(options.headers||{})}});
    const result=await response.json().catch(()=>({}));
    if(!response.ok)throw Error(result.error||'Community request failed.');
    return result;
  }
  function notify(title,message,error=false){
    window.vlNotify?.(title,message,error?'×':'✓',{type:error?'error':'success'})||window.toast?.(title,message,'◇');
  }
  const person=id=>data.people.find(item=>item.id===id)||(id===data.currentUser.id?data.currentUser:null);
  const header=()=>`<header class="v37-head v38-head"><div><div class="vl2-eyebrow">VE LORA COMMUNITY</div><h1>Your learning network. <span>Your real identity.</span></h1><p>Share openly, discover student profiles and continue conversations privately.</p></div><button class="v38-chat-launch" onclick="v38Mode('chats')">Chats <b>›</b></button></header><nav class="v37-tabs">${[['home','Home'],['people','Students'],['groups','Groups'],['chats','Chats']].map(item=>`<button class="${mode===item[0]||(mode==='profile'&&item[0]==='people')?'active':''}" onclick="v38Mode('${item[0]}')">${item[1]}</button>`).join('')}</nav>`;
  const profileCard=p=>`<button class="v38-student" onclick="v38Profile('${p.id}')">${avatar(p)}<span><b>${esc(p.name)}</b><small>${esc(p.headline||'Crypto learner')}</small><em>${esc(p.plan||'explorer')} · ${Number(p.lessons||0)} lessons</em></span><strong>View profile</strong></button>`;
  const composer=()=>`<section class="v37-compose v38-compose">${avatar(data.currentUser)}<div><textarea id="v38-post" maxlength="1200" placeholder="Post a thought, question, lesson, achievement or market observation…"></textarea><footer><span>Share anything useful to your learning journey.</span><button onclick="v38Post()">Post</button></footer></div></section>`;
  const post=p=>`<article class="v37-post v38-post"><header><button class="v38-author" onclick="v38Profile('${p.userId}')">${avatar(p.author)}<span><b>${esc(p.author?.name)}</b><small>${esc(p.author?.headline||p.author?.plan)} · ${esc(when(p.createdAt))}</small></span></button><span>${esc(p.topic||'Post')}</span></header><p>${esc(p.text)}</p><div class="v37-stats">${p.likeCount} likes · ${p.comments.length} comments</div><nav><button class="${p.liked?'liked':''}" onclick="v38Like('${p.id}')">♡ ${p.liked?'Liked':'Like'}</button><button onclick="document.getElementById('v38-c-${p.id}').focus()">Comment</button></nav>${p.comments.map(c=>`<div class="v37-comment-view">${avatar(c.author)}<div><b>${esc(c.author?.name)}</b><p>${esc(c.text)}</p></div></div>`).join('')}<div class="v37-comment"><input id="v38-c-${p.id}" maxlength="500" placeholder="Write a respectful comment…" onkeydown="if(event.key==='Enter')v38Comment('${p.id}')"><button onclick="v38Comment('${p.id}')">Send</button></div></article>`;
  function home(){
    const me=person(data.currentUser.id)||data.currentUser;
    return `${header()}<section class="v38-me"><div>${avatar(me)}<span><small>MY STUDENT PROFILE</small><h2>${esc(me.name)}</h2><p>${esc(me.headline||'Crypto learner')}</p></span></div><div class="v38-me-stats"><b>${Number(me.lessons||0)}<small>Lessons</small></b><b>${Number(me.xp||0)}<small>XP</small></b><b>${data.posts.filter(x=>x.userId===me.id).length}<small>Posts</small></b></div><button onclick="v38Profile('${me.id}')">Open profile</button></section><div class="v37-home v38-home"><main>${composer()}${data.posts.length?data.posts.map(post).join(''):'<section class="v37-empty"><h2>Make the first post</h2><p>This Community contains only genuine student activity—never fabricated engagement.</p></section>'}</main><aside><section><h3>Meet students</h3>${data.people.filter(x=>x.id!==me.id).slice(0,5).map(profileCard).join('')||'<p class="v37-muted">New students will appear here after registering.</p>'}<button class="v37-outline" onclick="v38Mode('people')">Discover profiles</button></section><section><h3>Continue privately</h3><p class="v37-muted">Open a student profile and choose Message. Their conversation will begin completely empty until one of you sends the first real message.</p><button class="v37-outline" onclick="v38Mode('chats')">Open Chats</button></section></aside></div>`;
  }
  function peoplePage(){
    return `${header()}<section class="v37-section-head"><div><h2>Student profiles</h2><p>Real learners, real progress and personal learning goals.</p></div></section><div class="v38-people">${data.people.map(p=>`<article>${avatar(p)}<small>${esc(p.plan)} STUDENT</small><h3>${esc(p.name)}</h3><p>${esc(p.headline||'Crypto learner')}</p><div><b>${Number(p.lessons||0)}<small>Lessons</small></b><b>${Number(p.xp||0)}<small>XP</small></b></div><button onclick="v38Profile('${p.id}')">View profile</button>${p.id!==data.currentUser.id?`<button class="primary" onclick="v38Direct('${p.id}')">Message</button>`:''}</article>`).join('')}</div>`;
  }
  function profilePage(){
    const p=person(profileId)||data.currentUser, mine=p.id===data.currentUser.id, posts=data.posts.filter(x=>x.userId===p.id);
    return `${header()}<section class="v38-profile"><div class="v38-cover"></div><div class="v38-profile-main">${avatar(p)}<div><small>${esc(p.plan)} STUDENT</small><h2>${esc(p.name)}</h2><p>${esc(p.headline||'Crypto learner')}</p></div>${mine?'<button onclick="navigateTo(\'settings\')">Edit profile</button>':`<button class="primary" onclick="v38Direct('${p.id}')">Message</button>`}</div><div class="v38-profile-grid"><main><section><h3>About</h3><p>${esc(p.bio||'This student is building their VE LORA learning story.')}</p></section><section><h3>Learning goal</h3><p>${esc(p.goal||'Build a calm, evidence-led learning process.')}</p></section><section><h3>Interests</h3><p>${esc(p.interests||'Crypto learning and wallet safety')}</p></section></main><aside><b>${Number(p.lessons||0)}<small>Lessons completed</small></b><b>${Number(p.xp||0)}<small>Learning XP</small></b><b>${posts.length}<small>Community posts</small></b></aside></div>${mine?composer():''}<div class="v38-profile-posts"><h3>${mine?'Your posts':esc(p.name)+"'s posts"}</h3>${posts.length?posts.map(post).join(''):'<section class="v37-empty"><p>No posts yet.</p></section>'}</div></section>`;
  }
  function groupsPage(){
    return `${header()}<section class="v37-section-head"><div><h2>Learning groups</h2><p>Join a group before it appears in your Chats.</p></div><button onclick="v38CreateOpen()">＋ Create group</button></section><div class="v37-groups">${data.groups.map(g=>`<article><i>${esc(initials(g.name))}</i><small>${g.private?'PRIVATE':'PUBLIC'}${g.tier?' · '+g.tier.toUpperCase():''}</small><h3>${esc(g.name)}</h3><p>${esc(g.description||'A focused VE LORA learning space.')}</p><div>${g.memberCount} members · ${g.messageCount} messages</div><footer>${g.joined?`<button class="primary" onclick="v38Group('${g.id}')">Open chat</button><button onclick="v38Join('${g.id}',false)">Leave</button>`:`<button class="primary" onclick="v38Join('${g.id}',true)">Join and open chat</button>`}</footer></article>`).join('')}</div>`;
  }
  function directMap(){
    const result=new Map(), me=data.currentUser.id;
    for(const message of chats.directMessages||[]){const peer=message.participants?.find(x=>x!==me);if(peer){if(!result.has(peer))result.set(peer,[]);result.get(peer).push(message)}}
    return result;
  }
  function chatList(map){
    const direct=[...map.entries()].map(([id,messages])=>({type:'direct',id,title:person(id)?.name||'Student',last:messages.at(-1)}));
    const groups=(chats.groups||[]).map(group=>({type:'group',id:group.id,title:group.name,last:group.messages?.at(-1)}));
    const items=[...direct,...groups].sort((a,b)=>new Date(b.last?.createdAt||0)-new Date(a.last?.createdAt||0));
    return items.length?items.map(item=>`<button class="${active===item.type+':'+item.id?'active':''}" onclick="${item.type==='direct'?`v38Direct('${item.id}')`:`v38Group('${item.id}')`}"><i>${esc(initials(item.title))}</i><span><b>${esc(item.title)}</b><small>${esc(item.last?.text||'Joined — no messages yet')}</small></span></button>`).join(''):'<div class="v38-no-chats"><i>◌</i><b>No chats yet</b><p>Start a conversation from a student profile or join a group.</p></div>';
  }
  function chatsPage(){
    const map=directMap(), parts=active.split(':'), kind=parts[0], id=parts[1], group=(chats.groups||[]).find(x=>x.id===id), peer=person(id), messages=kind==='direct'?(map.get(id)||[]):kind==='group'?(group?.messages||[]):[], title=kind==='direct'?peer?.name:group?.name;
    const panel=active&&title?`<main><header><i>${esc(initials(title))}</i><div><b>${esc(title)}</b><small>${kind==='direct'?'Private student conversation':'VE LORA learning group'}</small></div></header><div class="v37-safety">🔒 Messages begin empty and contain only real conversations.</div><div class="v37-messages">${messages.length?messages.map(m=>`<div class="v37-message ${m.userId===data.currentUser.id?'mine':''}">${kind==='group'&&m.userId!==data.currentUser.id?`<b>${esc(m.author)}</b>`:''}<p>${esc(m.text)}</p><small>${esc(when(m.createdAt))}</small></div>`).join(''):'<div class="v38-first-message"><i>${esc(initials(title))}</i><h3>${esc(title)}</h3><p>No messages here yet. Send the first real message when you are ready.</p></div>'}</div><footer><input id="v38-message" maxlength="2000" placeholder="Type a message" onkeydown="if(event.key==='Enter')v38Send()"><button onclick="v38Send()">Send</button></footer></main>`:`<main class="v38-whatsapp-empty"><div><i>VL</i><h2>VE LORA Chats</h2><p>Private, focused conversations for your learning journey.</p><button onclick="v38Contacts()">Start a new chat</button></div><small>🔒 Your chat list is empty until you create a real conversation.</small></main>`;
    return `${header()}<section class="v37-chat v38-chat"><aside><header><b>Chats</b><button onclick="v38Contacts()">＋</button></header><div class="v38-search">⌕ <input placeholder="Search chats" oninput="v38Search(this.value)"></div><div id="v38-chat-list">${chatList(map)}</div></aside>${panel}</section>`;
  }
  function render(){
    const area=document.getElementById('content-area');
    area.innerHTML=`<div class="vl2-page v37 v38">${mode==='home'?home():mode==='people'?peoplePage():mode==='profile'?profilePage():mode==='groups'?groupsPage():chatsPage()}</div>`;
    requestAnimationFrame(()=>{const messages=document.querySelector('.v37-messages');if(messages)messages.scrollTop=messages.scrollHeight});
  }
  async function load(silent=false){
    if(busy)return;busy=true;
    if(!silent)document.getElementById('content-area').innerHTML='<div class="vl2-page v37-loading">Opening your Community…</div>';
    try{[data,chats]=await Promise.all([api('/community'),api('/chats')]);render();clearTimeout(poll);if(mode==='chats')poll=setTimeout(()=>load(true),12000)}
    catch(error){document.getElementById('content-area').innerHTML=`<div class="vl2-page v37-error"><h2>Community could not connect</h2><p>${esc(error.message)} No sample activity is shown.</p><button onclick="renderCommunity()">Retry</button></div>`}
    finally{busy=false}
  }
  window.v38Mode=value=>{mode=value;if(value!=='chats')active='';render()};
  window.v38Profile=id=>{profileId=id;mode='profile';render()};
  window.v38Post=async()=>{const input=document.getElementById('v38-post'),text=input?.value.trim();if(!text)return;try{await api('/community/posts',{method:'POST',body:JSON.stringify({text,topic:'Post'})});await load(true)}catch(error){notify('Post failed',error.message,true)}};
  window.v38Like=async id=>{try{await api(`/community/posts/${encodeURIComponent(id)}/like`,{method:'POST'});await load(true)}catch(error){notify('Like failed',error.message,true)}};
  window.v38Comment=async id=>{const input=document.getElementById('v38-c-'+id),text=input?.value.trim();if(!text)return;try{await api(`/community/posts/${encodeURIComponent(id)}/comments`,{method:'POST',body:JSON.stringify({text})});await load(true)}catch(error){notify('Comment failed',error.message,true)}};
  window.v38Direct=id=>{active='direct:'+id;mode='chats';render()};
  window.v38Group=id=>{active='group:'+id;mode='chats';render()};
  window.v38Join=async(id,open)=>{try{const result=await api(`/community/groups/${encodeURIComponent(id)}/join`,{method:'POST'});await load(true);if(open&&result.joined)v38Group(id)}catch(error){notify('Group update failed',error.message,true)}};
  window.v38Send=async()=>{const input=document.getElementById('v38-message'),text=input?.value.trim();if(!text)return;const[kind,id]=active.split(':');try{await api(kind==='direct'?'/chats/direct':`/chats/${encodeURIComponent(id)}/messages`,{method:'POST',body:JSON.stringify(kind==='direct'?{recipientId:id,text}:{text})});await load(true)}catch(error){notify('Message failed',error.message,true)}};
  window.v38Contacts=()=>{const students=data.people.filter(x=>x.id!==data.currentUser.id);document.body.insertAdjacentHTML('beforeend',`<div class="v37-modal v38-modal"><div><button onclick="this.closest('.v38-modal').remove()">×</button><div class="vl2-eyebrow">NEW CHAT</div><h2>Choose a student</h2>${students.length?students.map(p=>`<button class="v38-contact" onclick="this.closest('.v38-modal').remove();v38Direct('${p.id}')">${avatar(p)}<span><b>${esc(p.name)}</b><small>${esc(p.headline)}</small></span></button>`).join(''):'<p>No other students have joined yet.</p>'}</div></div>`)};
  window.v38Search=value=>{document.querySelectorAll('#v38-chat-list>button').forEach(button=>button.hidden=!button.innerText.toLowerCase().includes(value.toLowerCase()))};
  window.v38CreateOpen=()=>{document.body.insertAdjacentHTML('beforeend','<div class="v37-modal v38-modal"><form onsubmit="event.preventDefault();v38Create()"><button type="button" onclick="this.closest(\'.v38-modal\').remove()">×</button><div class="vl2-eyebrow">PRIVATE STUDY GROUP</div><h2>Create a focused circle</h2><label>Group name<input id="v38-group" minlength="3" maxlength="80" required></label><button class="primary">Create group</button></form></div>')};
  window.v38Create=async()=>{try{const result=await api('/chats/groups',{method:'POST',body:JSON.stringify({name:document.getElementById('v38-group').value})});document.querySelector('.v38-modal')?.remove();await load(true);v38Group(result.group.id)}catch(error){notify('Group creation failed',error.message,true)}};
  window.renderCommunity=()=>{if(!token())return location.replace('login.html');mode='home';active='';load()};
})();
