/* VE LORA Community v38: student profiles and clean WhatsApp-style chats. */
(()=>{
  'use strict';
  let mode='home', data=null, chats=null, active='', profileId='', busy=false, poll=null, replyTo='',sending=false,forceBottom=false,renderedState='',threadPages={},threadFetch=new Set,communitySession='';
  const token=()=>localStorage.getItem('velora-session-token');
  // Keep a short-lived copy only for this browser tab and this exact session.
  // It lets a learner return to Community immediately, then refreshes quietly
  // in the background. A different account or a new sign-in gets a different
  // key, so one learner never sees another learner's cached Community view.
  // v2 deliberately ignores the old cache format. Some browsers still held a
  // multi-megabyte copy from before message avatars were compacted, which made
  // the first Community open on a phone feel frozen even after the server fix.
  const communityCacheKey=()=>{const session=token()?.split('.')[0]||'';return session?`velora-community:v2:${session}`:''};
  // Community used to remember its last view only for the current tab. A page
  // reload (or a phone restoring the app) therefore rebuilt the whole social
  // payload before the learner could see anything. Keep a compact, account-
  // scoped copy for twelve hours and refresh it silently in the background.
  const COMMUNITY_CACHE_MAX_AGE=12*60*60*1000;
  const compactChatMessage=message=>({...message,avatar:null});
  const compactChatCache=source=>{
    if(!source)return source;
    return {
      ...source,
      directMessages:(source.directMessages||[]).map(compactChatMessage),
      groups:(source.groups||[]).map(group=>({...group,messages:(group.messages||[]).map(compactChatMessage)}))
    };
  };
  const compactCommunityCache=source=>{
    const compactPosts=(source?.posts||[]).slice(0,16).map(post=>({...post,comments:(post.comments||[]).slice(-6)}));
    const me=source?.currentUser?.id;
    const people=(source?.people||[]).filter(person=>person.id===me||compactPosts.some(post=>post.userId===person.id)).concat((source?.people||[]).filter(person=>person.id!==me&&!compactPosts.some(post=>post.userId===person.id)).slice(0,18));
    // A saved view is deliberately a Home view. Other screens request their
    // deeper data only when the learner intentionally opens them.
    return {...source,people,posts:compactPosts,snapshotScope:'home'};
  };
  const readCommunityCache=()=>{try{const key=communityCacheKey(),raw=key&&(localStorage.getItem(key)||sessionStorage.getItem(key)),saved=raw&&JSON.parse(raw);if(!saved||Date.now()-Number(saved.savedAt||0)>COMMUNITY_CACHE_MAX_AGE||!saved.data?.currentUser||!saved.chats)return null;saved.chats=compactChatCache(saved.chats);return saved}catch{return null}};
  const writeCommunityCache=()=>{try{const key=communityCacheKey();if(key&&data&&chats){const payload=JSON.stringify({savedAt:Date.now(),data:compactCommunityCache(data),chats:compactChatCache(chats)});localStorage.setItem(key,payload);sessionStorage.removeItem(key)}}catch{}};
  const communityVisible=()=>!!document.querySelector('.nav-item[data-view="community"].active')&&!!document.querySelector('#content-area .v38');
  const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const initials=name=>String(name||'VL').split(/\s+/).map(x=>x[0]).join('').slice(0,2).toUpperCase();
  const when=value=>new Date(value).toLocaleString([],{dateStyle:'medium',timeStyle:'short'});
  const chatTime=value=>{const date=new Date(value),today=new Date(),same=date.toDateString()===today.toDateString(),yesterday=new Date(today);yesterday.setDate(today.getDate()-1);if(same)return date.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});if(date.toDateString()===yesterday.toDateString())return'Yesterday';return date.toLocaleDateString([],{day:'numeric',month:'short'})};
  const chatDay=value=>{const date=new Date(value),today=new Date(),yesterday=new Date(today);yesterday.setDate(today.getDate()-1);return date.toDateString()===today.toDateString()?'Today':date.toDateString()===yesterday.toDateString()?'Yesterday':date.toLocaleDateString([],{weekday:'short',day:'numeric',month:'short',year:date.getFullYear()===today.getFullYear()?undefined:'numeric'})};
  const avatar=person=>person?.avatar?`<img class="v38-avatar" src="${esc(person.avatar)}" alt="">`:`<i class="v38-avatar">${esc(initials(person?.name))}</i>`;
  const mediaImage=(item,className,alt)=>item?.imagePath?`<img class="${className}" data-vl-media="${esc(item.imagePath)}" alt="${esc(alt)}" loading="lazy">`:item?.imageUrl?`<img class="${className}" src="${esc(item.imageUrl)}" alt="${esc(alt)}" loading="lazy" onclick="v41Lightbox(this.src)">`:'';
  const typeLabel=value=>({'general':'GENERAL','question':'QUESTION','discussion':'DISCUSSION','market-observation':'MARKET OBSERVATION','learning-achievement':'LEARNING','lab-achievement':'LAB ACHIEVEMENT','simulator-result':'SIMULATOR RESULT','announcement':'ANNOUNCEMENT'}[value]||'GENERAL');
  const suspiciousLink=text=>/https?:\/\//i.test(text||'')?'<div class="v83-link-warning">External link · verify the destination and never enter wallet recovery details.</div>':'';
  const badgeList=p=>(p.badges||[]).length?`<div class="v83-badges">${p.badges.map(x=>`<span>${esc(x)}</span>`).join('')}</div>`:'<p class="v83-no-badge">Learning badges will appear as verified milestones are completed.</p>';
  async function api(path,options={}){
    const {timeoutMs=15_000,...requestOptions}=options;
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),timeoutMs);
    try{
      const response=await fetch('/api'+path,{...requestOptions,signal:controller.signal,headers:{'content-type':'application/json',authorization:'Bearer '+token(),...(requestOptions.headers||{})}});
      const result=await response.json().catch(()=>({}));
      if(!response.ok)throw Error(result.error||'Community request failed.');
      return result;
    }catch(error){
      if(error?.name==='AbortError')throw Error('This request took too long. Your message is marked as not sent, so you can continue in another chat or try again.');
      throw error;
    }finally{clearTimeout(timeout)}
  }
  // A chat refresh must stay small. Serializing the entire Community feed here
  // used to make every poll process posts, profiles and image payloads again.
  const stableCommunity=community=>{const{syncedAt,...stableCommunity}=community||{};return stableCommunity};
  const stateSignature=(community,chatData)=>JSON.stringify({
    groups:(chatData?.groups||[]).map(group=>[group.id,group.messages?.length||0,group.messages?.at(-1)?.id||'',group.messages?.at(-1)?.editedAt||'',group.unreadCount||0,!!group.pinned,!!group.muted]),
    directs:(chatData?.directMessages||[]).map(message=>[message.id,message.createdAt,message.editedAt||'',message.deletedAt||'']),
    directMeta:Object.entries(chatData?.directMeta||{}).map(([id,value])=>[id,value.unreadCount||0,!!value.pinned,!!value.muted]),
    community:mode==='chats'?null:stableCommunity(community)
  });
  function notify(title,message,error=false){
    window.vlNotify?.(title,message,error?'×':'✓',{type:error?'error':'success'})||window.toast?.(title,message,'◇');
  }
  const person=id=>data.people.find(item=>item.id===id)||(id===data.currentUser.id?data.currentUser:null);
  const syncCommunityStreak=()=>{
    const learner=data?.currentUser,activeUser=localStorage.getItem('velora-active-user-id');
    if(!learner?.id||activeUser!==learner.id)return;
    const source=learner.streak&&typeof learner.streak==='object'?learner.streak:{current:learner.streak,best:learner.bestStreak,todayActive:learner.todayActive};
    // Never let an incomplete cached snapshot replace a verified streak with zero.
    if(!Number.isFinite(Number(source?.current)))return;
    const current=Math.max(0,Number(source.current)||0),best=Math.max(current,Number(source.best)||0),todayActive=Boolean(source.todayActive);
    try{localStorage.setItem(`velora-streak-v117:${learner.id}`,JSON.stringify({current,best,todayActive,lastActiveAt:source.lastActiveAt||null,capturedAt:Date.now()}))}catch{}
    if(window.vlDashboardState){window.vlDashboardState={...window.vlDashboardState,streak:current,bestStreak:best,todayActive};const label=document.querySelector('.stat-icon.streak')?.nextElementSibling;if(label)label.textContent=`${current} Day${current===1?'':'s'} Streak`;}
  };
  const header=()=>`<header class="v37-head v38-head"><div><div class="vl2-eyebrow">VE LORA COMMUNITY</div><h1>Your learning network. <span>Your real identity.</span></h1><p>Learn together, ask thoughtful questions and practise safer crypto conversations.</p></div><div class="v43-head-actions"><button class="v83-search-launch" onclick="v83SearchOpen()">⌕ Search</button><button class="v44-safety" onclick="v44Safety()">◇ Safety</button><button class="v43-create-post" onclick="v43CreatePost()">＋ Create</button><button class="v38-chat-launch" onclick="v38Mode('chats')">Messages <b>›</b></button></div></header><nav class="v37-tabs">${[['home','Home'],['explore','Explore'],['people','Students'],['groups','Groups'],['saved','Saved'],['announcements','Announcements'],['chats','Messages']].map(item=>`<button class="${mode===item[0]||(mode==='profile'&&item[0]==='people')?'active':''}" onclick="v38Mode('${item[0]}')">${item[1]}${item[0]==='announcements'&&data.announcements?.length?` <b class="v49-badge">${data.announcements.length}</b>`:''}${item[0]==='chats'&&v83Unread()?` <b class="v49-badge">${v83Unread()}</b>`:''}</button>`).join('')}</nav>`;
  const profileCard=p=>`<button class="v38-student" onclick="v38Profile('${p.id}')">${avatar(p)}<span><b>${esc(p.name)}</b><small>${esc(p.headline||'Crypto learner')}</small><em>${esc(p.plan||'explorer')} · ${Number(p.lessons||0)} lessons</em></span><strong>View profile</strong></button>`;
  const composer=()=>`<section class="v37-compose v38-compose v41-compose v83-compose">${avatar(data.currentUser)}<div><header><div><small>CREATE IN COMMUNITY</small><b>What would you like to share?</b></div><select id="v83-post-type" onchange="v83ComposerType(this.value)"><option value="general">Post</option><option value="question">Ask a question</option><option value="discussion">Start a discussion</option><option value="market-observation">Market observation</option><option value="learning-achievement">Learning achievement</option><option value="lab-achievement">Lab achievement</option><option value="simulator-result">Simulator result</option></select></header><textarea id="v38-post" maxlength="1800" placeholder="Share something useful to your learning journey…"></textarea><div class="v83-context" id="v83-context"><input id="v83-topic" maxlength="60" placeholder="Topic (optional)"><input id="v83-lesson" maxlength="120" placeholder="Related VE LORA lesson (optional)"><input id="v83-asset" maxlength="20" placeholder="Asset, e.g. BTC (optional)"><input id="v83-timeframe" maxlength="20" placeholder="Timeframe (optional)"><select id="v83-post-group"><option value="">Community home</option>${data.groups.filter(g=>g.joined).map(g=>`<option value="${esc(g.id)}">${esc(g.name)}</option>`).join('')}</select></div><div id="v41-preview"></div><div class="v83-composer-safety">Educational discussion only · never share passwords, private keys or recovery phrases.</div><footer><span><label class="v41-photo">▧ Add photo<input type="file" accept="image/jpeg,image/png,image/webp" onchange="v41Photo(this)"></label></span><button onclick="v38Post()">Publish post</button></footer></div></section>`;
  const commentView=(p,c,depth=0)=>`<div class="v37-comment-view v83-comment ${depth?'reply':''} ${c.accepted?'accepted':''}">${avatar(c.author)}<div><b>${esc(c.author?.name)}${c.accepted?'<span>✓ Helpful answer</span>':''}</b><p>${esc(c.text)}</p><footer><button onclick="v83Reply('${p.id}','${c.id}','${esc(c.author?.name)}')">Reply</button><button class="${c.helpful?'active':''}" onclick="v83Helpful('${c.id}')">Helpful ${c.helpfulCount||''}</button>${p.userId===data.currentUser.id&&p.type==='question'?`<button onclick="v83Accept('${p.id}','${c.id}')">${c.accepted?'Unmark answer':'Accept answer'}</button>`:''}</footer></div>${c.userId===data.currentUser.id?`<button class="v48-comment-delete" onclick="v48DeleteComment('${c.id}')" title="Delete your comment">×</button>`:''}</div>`;
  const post=p=>{const roots=p.comments.filter(c=>!c.parentId),replies=id=>p.comments.filter(c=>c.parentId===id).map(c=>commentView(p,c,1)).join(''),group=data.groups.find(g=>g.id===p.groupId);return `<article class="v37-post v38-post v83-post" id="community-post-${p.id}"><header><button class="v38-author" onclick="v38Profile('${p.userId}')">${avatar(p.author)}<span><b>${esc(p.author?.name)}</b><small>${esc(p.author?.headline||p.author?.plan)} · ${esc(when(p.createdAt))}${p.editedAt?' · edited':''}</small></span></button><div class="v47-post-tools"><span class="v83-type ${esc(p.type)}">${typeLabel(p.type)}</span><button onclick="v83PostMenu('${p.id}',this)" aria-label="More post options">•••</button></div></header>${group?`<button class="v83-group-context" onclick="v83GroupProfile('${group.id}')">Shared in ${esc(group.name)}</button>`:''}${p.topic?`<div class="v83-topic">${esc(p.topic)}</div>`:''}${p.text?`<p>${esc(p.text)}</p>`:''}${suspiciousLink(p.text)}${p.relatedLesson?`<button class="v83-lesson-link" onclick="v83Lesson('${esc(p.relatedLesson)}')"><small>RELATED VE LORA LESSON</small><b>${esc(p.relatedLesson)}</b><span>Open learning resource ›</span></button>`:''}${p.asset?`<div class="v83-market-context"><b>${esc(p.asset)}</b><span>${esc(p.timeframe||'Educational observation')}</span><small>No signal · no guaranteed outcome</small></div>`:''}${mediaImage(p,'v41-post-image',`Photo shared by ${p.author?.name||'a learner'}`)}<div class="v37-stats">${p.likeCount} likes · ${p.comments.length} contributions${p.saveCount?` · ${p.saveCount} saves`:''}</div><nav><button class="${p.liked?'liked':''}" onclick="v38Like('${p.id}')">♡ ${p.liked?'Liked':'Like'}</button><button onclick="document.getElementById('v38-c-${p.id}').focus()">Comment</button><button class="${p.saved?'saved':''}" onclick="v83Save('${p.id}')">⌑ ${p.saved?'Saved':'Save'}</button><button onclick="v83Share('${p.id}')">↗ Share</button></nav><div class="v83-comments">${roots.map(c=>commentView(p,c)+replies(c.id)).join('')}</div><div class="v37-comment"><input id="v38-c-${p.id}" maxlength="700" placeholder="Write a respectful contribution…" onkeydown="if(event.key==='Enter')v38Comment('${p.id}')"><button onclick="v38Comment('${p.id}')">Send</button></div></article>`};
  function home(){
    const me=person(data.currentUser.id)||data.currentUser;
    // The home screen is a quick starting point, not an endless feed. Rendering
    // every historical card here made Community feel slow on phones. Explore
    // still provides the wider discussion feed when the learner asks for it.
    const recentPosts=data.posts.slice(0,20);
    return `${header()}<section class="v38-me"><div>${avatar(me)}<span><small>MY STUDENT PROFILE</small><h2>${esc(me.name)}</h2><p>${esc(me.headline||'Crypto learner')}</p></span></div><div class="v38-me-stats"><b>${Number(me.lessons||0)}<small>Lessons</small></b><b>${Number(me.xp||0)}<small>XP</small></b><b>${data.posts.filter(x=>x.userId===me.id).length}<small>Posts</small></b></div><button onclick="v38Profile('${me.id}')">Open profile</button></section><div class="v37-home v38-home"><main>${composer()}${recentPosts.length?recentPosts.map(post).join(''):'<section class="v37-empty"><h2>Make the first post</h2><p>This Community contains only genuine student activity—never fabricated engagement.</p></section>'}</main><aside><section><h3>Meet students</h3>${data.people.filter(x=>x.id!==me.id).slice(0,5).map(profileCard).join('')||'<p class="v37-muted">New students will appear here after registering.</p>'}<button class="v37-outline" onclick="v38Mode('people')">Discover profiles</button></section><section><h3>Continue privately</h3><p class="v37-muted">Open a student profile and choose Message. Their conversation will begin completely empty until one of you sends the first real message.</p><button class="v37-outline" onclick="v38Mode('chats')">Open Chats</button></section></aside></div>`;
  }
  function explorePage(){const topics=['all','question','discussion','market-observation','learning-achievement','lab-achievement','simulator-result'];return `${header()}<section class="v83-explore-head"><div><small>DISCOVER WITH PURPOSE</small><h2>Explore learning conversations</h2><p>Find questions, achievements and educational market observations—not popularity contests.</p></div><label>⌕ <input id="v83-explore-search" placeholder="Search posts, topics or lessons" oninput="v83ExploreFilter()"></label></section><div class="v83-filter-row">${topics.map((x,i)=>`<button class="${i?'':'active'}" data-v83-filter="${x}" onclick="v83ExploreType('${x}',this)">${x==='all'?'Everything':typeLabel(x)}</button>`).join('')}</div><div class="v83-explore-layout"><main id="v83-explore-posts">${data.posts.length?data.posts.map(post).join(''):'<section class="v37-empty"><p>No learning conversations yet.</p></section>'}</main><aside><section><h3>Popular learning topics</h3>${[...new Set(data.posts.map(x=>x.topic).filter(Boolean))].slice(0,10).map(x=>`<button onclick="v83ExploreQuery('${esc(x)}')">${esc(x)}</button>`).join('')||'<p class="v37-muted">Topics will grow with genuine student activity.</p>'}</section><section><h3>Community standard</h3><p class="v37-muted">Analyse evidence, explain uncertainty and challenge ideas respectfully. Never promise returns.</p></section></aside></div>`}
  function savedPage(){const items=data.posts.filter(x=>x.saved);return `${header()}<section class="v37-section-head"><div><h2>Saved learning</h2><p>Your private collection of useful Community posts.</p></div></section><div class="v83-saved">${items.length?items.map(post).join(''):'<section class="v37-empty"><h2>Nothing saved yet</h2><p>Save questions, explanations and observations you want to revisit.</p><button onclick="v38Mode(\'explore\')">Explore Community</button></section>'}</div>`}
  function peoplePage(){
    return `${header()}<section class="v37-section-head"><div><h2>Student profiles</h2><p>Real learners, real progress and personal learning goals.</p></div></section><div class="v38-people">${data.people.map(p=>`<article>${avatar(p)}<small>${esc(p.plan)} STUDENT</small><h3>${esc(p.name)}</h3><p>${esc(p.headline||'Crypto learner')}</p><div><b>${Number(p.lessons||0)}<small>Lessons</small></b><b>${Number(p.xp||0)}<small>XP</small></b></div><button onclick="v38Profile('${p.id}')">View profile</button>${p.id!==data.currentUser.id?`<button class="primary" onclick="v38Direct('${p.id}')">Message</button>`:''}</article>`).join('')}</div>`;
  }
  function profilePage(){
    const p=person(profileId)||data.currentUser, mine=p.id===data.currentUser.id, posts=data.posts.filter(x=>x.userId===p.id);
    return `${header()}<section class="v38-profile v83-profile"><div class="v38-cover"></div><div class="v38-profile-main">${avatar(p)}<div><small>${esc(p.plan)} STUDENT · JOINED ${esc(new Date(p.joinedAt||Date.now()).toLocaleDateString([],{month:'short',year:'numeric'}))}</small><h2>${esc(p.name)}</h2><p>${esc(p.headline||'Crypto learner')}</p></div><div class="v83-profile-actions">${mine?'<button onclick="navigateTo(\'settings\')">Edit profile</button>':`<button class="${p.connected?'connected':''}" onclick="v83Follow('${p.id}')">${p.connected?'Connected':'Connect'}</button><button class="primary" onclick="v38Direct('${p.id}')">Message</button>`}</div></div><div class="v83-profile-stats"><b>${Number(p.lessons||0)}<small>Lessons</small></b><b>${Number(p.streak||0)}<small>Day streak</small></b><b>${Number(p.groupCount||0)}<small>Groups</small></b><b>${posts.length}<small>Posts</small></b><b>${Number(p.followers||0)}<small>Connections</small></b></div><div class="v38-profile-grid"><main><section><h3>About</h3><p>${esc(p.bio||'This student is building their VE LORA learning story.')}</p></section><section><h3>Learning goal</h3><p>${esc(p.goal||'Build a calm, evidence-led learning process.')}</p></section><section><h3>Learning interests</h3><p>${esc(p.interests||'Crypto learning and wallet safety')}</p></section><section><h3>Verified learning identity</h3>${badgeList(p)}</section></main><aside><b>${Number(p.lessons||0)}<small>Lessons completed</small></b><b>${Number(p.xp||0)}<small>Learning XP</small></b><b>${posts.filter(x=>x.type==='question').length}<small>Questions asked</small></b><b>${posts.filter(x=>x.type==='market-observation').length}<small>Market observations</small></b></aside></div>${mine?composer():''}<div class="v38-profile-posts"><h3>${mine?'Your posts':esc(p.name)+"'s posts"}</h3>${posts.length?posts.map(post).join(''):'<section class="v37-empty"><p>No posts yet.</p></section>'}</div></section>`;
  }
  function groupsPage(){
    const owned=data.groups.filter(g=>g.owned),joined=data.groups.filter(g=>g.joined&&!g.owned),discover=data.groups.filter(g=>!g.joined&&!g.owned),cards=groups=>groups.map(g=>`<article><div class="v49-group-mark"><i>${esc(initials(g.name))}</i>${g.owned?'<b>OWNER</b>':g.canModerate?'<b>MODERATOR</b>':''}</div><small>${g.private?'PRIVATE':'PUBLIC'}${g.tier?' · '+g.tier.toUpperCase():''}</small><h3>${esc(g.name)}</h3><p>${esc(g.description||'A focused VE LORA learning space.')}</p><div>${g.memberCount} members · ${g.postCount||0} posts · ${g.messageCount} messages</div><footer><button onclick="v83GroupProfile('${g.id}')">View group</button>${g.joined?`<button class="primary" onclick="v38Group('${g.id}')">Open messages</button>${g.canModerate?`<button onclick="v49ManageGroup('${g.id}')">Manage</button>`:`<button onclick="v38Join('${g.id}',false)">Leave</button>`}`:`<button class="primary" onclick="v38Join('${g.id}',true)">Join group</button>`}</footer></article>`).join('');
    return `${header()}<section class="v37-section-head"><div><h2>Learning groups</h2><p>Create a focused circle, join public rooms and continue in Chats.</p></div><button onclick="v38CreateOpen()">＋ Create group</button></section>${owned.length?`<div class="v49-group-title"><b>Your groups</b><span>You manage these spaces</span></div><div class="v37-groups">${cards(owned)}</div>`:''}${joined.length?`<div class="v49-group-title"><b>Joined groups</b><span>Your learning circles</span></div><div class="v37-groups">${cards(joined)}</div>`:''}${discover.length?`<div class="v49-group-title"><b>Discover groups</b><span>Join to add a room to Chats</span></div><div class="v37-groups">${cards(discover)}</div>`:''}`;
  }
  function announcementsPage(){const items=data.announcements||[];return `${header()}<section class="v49-announcement-hero"><div><small>OFFICIAL VE LORA UPDATES</small><h2>Announcements</h2><p>Important platform, Academy and Community information—kept separate from social posts.</p></div><i>◈</i></section><div class="v49-announcements">${items.length?items.map((item,index)=>`<article class="${index===0?'latest':''}"><i>${index===0?'NEW':'VL'}</i><div><small>${esc(item.audience==='all'?'ALL LEARNERS':item.audience.toUpperCase())} · ${esc(when(item.createdAt))}</small><h3>${esc(item.title)}</h3><p>${esc(item.message)}</p><footer>Published by ${esc(item.author||'VE LORA')}</footer></div></article>`).join(''):'<section class="v37-empty"><h2>No announcements yet</h2><p>Official updates from the Admin Control Center will appear here.</p></section>'}</div>`}
  function directMap(){
    const result=new Map(), me=data.currentUser.id;
    // Old browser-only message records could contain a learner as both parties.
    // They cannot be sent through the real private-message API, so never show
    // them as a usable conversation.
    for(const message of chats.directMessages||[]){const peer=message.participants?.find(x=>x!==me);if(peer&&peer!==me){if(!result.has(peer))result.set(peer,[]);result.get(peer).push(message)}}
    return result;
  }
  function v83Unread(){return (chats?.groups||[]).reduce((n,g)=>n+Number(g.unreadCount||0),0)+Object.values(chats?.directMeta||{}).reduce((n,x)=>n+Number(x.unreadCount||0),0)}
  function chatList(map){
    const direct=[...map.entries()].map(([id,messages])=>({type:'direct',id,title:person(id)?.name||'Student',last:messages.at(-1),...(chats.directMeta?.[id]||{})}));
    const groups=(chats.groups||[]).map(group=>({type:'group',id:group.id,title:group.name,last:group.messages?.at(-1),unreadCount:group.unreadCount,pinned:group.pinned,muted:group.muted}));
    const items=[...direct,...groups].sort((a,b)=>(Number(b.pinned)-Number(a.pinned))||(new Date(b.last?.createdAt||0)-new Date(a.last?.createdAt||0)));
    return items.length?items.map(item=>`<button class="${active===item.type+':'+item.id?'active':''} ${item.unreadCount?'has-unread':''}" onclick="${item.type==='direct'?`v38Direct('${item.id}')`:`v38Group('${item.id}')`}"><i>${esc(initials(item.title))}</i><span><b>${item.pinned?'⌑ ':''}${esc(item.title)}${item.muted?' · muted':''}</b><small>${item.last?.userId===data.currentUser.id?'You: ':''}${esc(item.last?.deletedAt?'Message deleted':item.last?.text||'Joined — no messages yet')}</small></span><time>${item.last?.createdAt?esc(chatTime(item.last.createdAt)):''}</time>${item.unreadCount?`<em class="v83-unread">${item.unreadCount>99?'99+':item.unreadCount}</em>`:''}</button>`).join(''):'<div class="v38-no-chats"><i>◌</i><b>No chats yet</b><p>Start a conversation from a student profile or join a group.</p><button onclick="v38Contacts()">New conversation</button></div>';
  }
  function messageList(messages,kind){let day='';return messages.map(message=>{const key=new Date(message.createdAt).toDateString(),divider=key!==day?`<div class="v94-day"><span>${esc(chatDay(message.createdAt))}</span></div>`:'';day=key;return `${divider}<div class="v37-message ${message.userId===data.currentUser.id?'mine':''} ${message.deletedAt?'deleted':''} ${message.clientPending?'pending':''} ${message.clientFailed?'failed':''}" data-message-id="${esc(message.id)}">${kind==='group'&&message.userId!==data.currentUser.id?`<b>${esc(message.author)}</b>`:''}${message.replyTo?'<small class="v83-reply-label">↳ Replying to a message</small>':''}${mediaImage(message,'v42-chat-image','Shared chat photo')}${message.deletedAt?'<p>Message deleted</p>':message.text?`<p>${esc(message.text)}</p>${suspiciousLink(message.text)}`:''}<small class="v94-meta">${esc(chatTime(message.createdAt))}${message.clientFailed?' · Not sent':message.clientPending?' · Sending…':message.editedAt?' · edited':message.userId===data.currentUser.id&&!message.deletedAt?' · ✓':''}</small>${!message.deletedAt?`<nav><button onclick="v83MessageReply('${message.id}')">Reply</button><button onclick="v83Copy('${esc(message.text||'') }')">Copy</button>${message.userId===data.currentUser.id?`<button onclick="v83MessageEdit('${message.id}','${esc(message.text||'')}')">Edit</button><button onclick="v83MessageDelete('${message.id}')">Delete</button>`:`<button onclick="v44Safety()">Report</button>`}</nav>`:''}</div>`}).join('')}
  function updateActiveChatRow(message,kind,id){
    if(active!==threadKey(kind,id))return;
    const row=[...document.querySelectorAll('#v38-chat-list>button')].find(button=>button.classList.contains('active'));
    if(!row)return;
    const preview=row.querySelector('small'),time=row.querySelector('time'),own=message.userId===data?.currentUser?.id;
    const body=message.deletedAt?'Message deleted':message.text||(own?'Sent a photo.':'Photo');
    if(preview)preview.textContent=own?`You: ${body}`:(kind==='group'&&message.author?`${message.author}: ${body}`:body);
    if(time)time.textContent=chatTime(message.createdAt);
  }
  function appendVisibleMessage(message,kind,id,{scroll=true}={}){
    const pane=document.querySelector('.v37-messages');
    if(!pane||pane.querySelector('.v38-first-message'))return false;
    const sample=document.createElement('div');sample.innerHTML=messageList([message],kind);
    const lastDay=[...pane.querySelectorAll('.v94-day span')].at(-1)?.textContent;
    if(lastDay===chatDay(message.createdAt))sample.querySelector('.v94-day')?.remove();
    while(sample.firstChild)pane.append(sample.firstChild);
    updateActiveChatRow(message,kind,id);
    if(scroll)pane.scrollTop=pane.scrollHeight;
    return true;
  }
  function absorbSentMessage(message,kind,id){
    if(!message||!chats)return;
    if(kind==='direct'){
      chats.directMessages||=[];
      if(!chats.directMessages.some(item=>item.id===message.id))chats.directMessages.push(message);
      chats.directMeta||={};
      chats.directMeta[id]||={unreadCount:0,pinned:false,muted:false};
    }else{
      const room=(chats.groups||[]).find(item=>item.id===id);
      if(room){room.messages||=[];if(!room.messages.some(item=>item.id===message.id))room.messages.push(message);room.messageCount=Number(room.messageCount||0)+1}
      const communityGroup=(data?.groups||[]).find(item=>item.id===id);
      if(communityGroup)communityGroup.messageCount=Number(communityGroup.messageCount||0)+1;
    }
    renderedState=stateSignature(data,chats);
    if(!appendVisibleMessage(message,kind,id)){forceBottom=true;render()}
  }
  function replacePendingMessage(pendingId,message,kind,id){
    if(kind==='direct'){
      const index=(chats.directMessages||[]).findIndex(item=>item.id===pendingId);
      if(index>=0)chats.directMessages[index]=message;
    }else{
      const room=(chats.groups||[]).find(item=>item.id===id),index=room?.messages?.findIndex(item=>item.id===pendingId);
      if(room&&index>=0)room.messages[index]=message;
    }
    renderedState=stateSignature(data,chats);
    if(active!==threadKey(kind,id))return;
    const bubble=[...document.querySelectorAll('.v37-message[data-message-id]')].find(item=>item.dataset.messageId===pendingId);
    if(!bubble)return;
    bubble.dataset.messageId=message.id;
    bubble.classList.remove('pending','failed');
    const meta=bubble.querySelector('.v94-meta');
    if(meta)meta.textContent=`${chatTime(message.createdAt)} · ✓`;
    updateActiveChatRow(message,kind,id);
  }
  function failPendingMessage(pendingId,kind,id){
    const items=kind==='group'?(chats.groups||[]).find(item=>item.id===id)?.messages:(chats.directMessages||[]),message=items?.find(item=>item.id===pendingId);
    if(message)message.clientPending=false,message.clientFailed=true;
    if(active!==threadKey(kind,id))return;
    const bubble=[...document.querySelectorAll('.v37-message[data-message-id]')].find(item=>item.dataset.messageId===pendingId);
    if(!bubble)return;
    bubble.classList.remove('pending');bubble.classList.add('failed');
    const meta=bubble.querySelector('.v94-meta');if(meta)meta.textContent=`${meta.textContent.split(' · ')[0]} · Not sent`;
  }
  const threadKey=(kind,id)=>`${kind}:${id}`;
  const messageSignature=items=>(items||[]).map(item=>`${item.id}:${item.createdAt}:${item.editedAt||''}:${item.deletedAt||''}`).join('|');
  const messagesFor=(kind,id,source=chats)=>{if(!source)return[];if(kind==='group')return source.groups?.find(item=>item.id===id)?.messages||[];const me=data?.currentUser?.id;return(source.directMessages||[]).filter(item=>item.kind==='direct'&&item.participants?.includes(me)&&item.participants?.includes(id))};
  const mergeMessages=(...sets)=>{
    const known=new Map;
    sets.flat().forEach(item=>{
      if(!item?.id)return;
      // A client delivery ID lets a response from the server replace its
      // optimistic bubble instead of showing the same message twice.
      const key=item.clientMessageId?`client:${item.clientMessageId}`:`message:${item.id}`;
      const previous=known.get(key);
      const confirmed=!(item.clientPending||item.clientFailed);
      if(!previous||confirmed||previous.clientPending||previous.clientFailed)known.set(key,item);
    });
    return[...known.values()].sort((a,b)=>new Date(a.createdAt)-new Date(b.createdAt));
  };
  function replaceThread(kind,id,messages){
    // Preserve an honest local pending/failed bubble until the send request
    // confirms it. A background fetch can otherwise return just before the
    // server records the message and make it look as though it disappeared.
    const pending=messagesFor(kind,id).filter(item=>item.clientPending||item.clientFailed),next=mergeMessages(messages,pending);
    if(kind==='group'){const group=chats.groups?.find(item=>item.id===id);if(group)group.messages=next;return}
    const me=data?.currentUser?.id,other=(chats.directMessages||[]).filter(item=>!(item.kind==='direct'&&item.participants?.includes(me)&&item.participants?.includes(id)));
    chats.directMessages=mergeMessages(other,next);chats.directMeta||={};chats.directMeta[id]||={unreadCount:0,pinned:false,muted:false}
  }
  const chatPollDelay=()=>{const composer=document.getElementById('v38-message');const composerActive=document.activeElement===composer;const draft=composer?.value.trim();const composing=!!(composerActive||draft),delay=sending?60000:active?(composing?30000:20000):45000;return document.hidden?120000:delay};
  function scheduleChatPoll(){clearTimeout(poll);if(mode!=='chats'||!communityVisible())return;poll=setTimeout(()=>{if(!communityVisible())return clearTimeout(poll);if(active){const[kind,id]=active.split(':');hydrateThread(kind,id,{silent:true})}else load(true)},chatPollDelay())}
  async function hydrateThread(kind,id,{before='',prepend=false,silent=false}={}){const key=threadKey(kind,id);if(threadFetch.has(key)||!data||!chats||!communityVisible())return;threadFetch.add(key);const prior=messagesFor(kind,id),priorSignature=messageSignature(prior),pane=document.querySelector('.v37-messages'),priorTop=pane?.scrollTop||0,priorHeight=pane?.scrollHeight||0,nearBottom=!pane||pane.scrollHeight-pane.scrollTop-pane.clientHeight<100,draft=document.getElementById('v38-message')?.value||'';try{const query=new URLSearchParams({kind,peerId:id,limit:'80'});if(before)query.set('before',before);const result=await api('/chats/thread?'+query.toString());if(active!==key||mode!=='chats'||!communityVisible())return;const next=prepend?mergeMessages(result.messages,prior):silent?mergeMessages(result.messages,prior):mergeMessages(result.messages),nextSignature=messageSignature(next),previousPage=threadPages[key]||{};threadPages[key]={hasMore:Boolean(result.hasMore),nextBefore:result.nextBefore||null};if(nextSignature===priorSignature&&!prepend&&previousPage.hasMore===threadPages[key].hasMore)return;const known=new Map(prior.map(message=>[message.id,message])),additions=next.filter(message=>!known.has(message.id)),existingChanged=next.some(message=>{const previous=known.get(message.id);return previous&&(previous.editedAt!==message.editedAt||previous.deletedAt!==message.deletedAt)}),latestPrior=Math.max(0,...prior.map(message=>new Date(message.createdAt).getTime()||0)),canAppend=silent&&!prepend&&!!pane&&additions.length>0&&!existingChanged&&additions.every(message=>(new Date(message.createdAt).getTime()||0)>=latestPrior);replaceThread(kind,id,next);renderedState=stateSignature(data,chats);if(canAppend&&additions.every(message=>appendVisibleMessage(message,kind,id,{scroll:nearBottom})))return;render();requestAnimationFrame(()=>{const input=document.getElementById('v38-message'),nextPane=document.querySelector('.v37-messages');if(input&&draft){input.value=draft;v93Composer(input)}if(nextPane)nextPane.scrollTop=prepend?priorTop+(nextPane.scrollHeight-priorHeight):(nearBottom?nextPane.scrollHeight:priorTop)})}catch(error){if(!silent)notify('Conversation could not refresh','Your existing messages are still safely on screen. Please try again shortly.',true)}finally{threadFetch.delete(key);if(mode==='chats'&&active===key)scheduleChatPoll()}}
  function chatsPage(){
    const map=directMap(), parts=active.split(':'), kind=parts[0], id=parts[1], group=(chats.groups||[]).find(x=>x.id===id), peer=person(id), messages=kind==='direct'?(map.get(id)||[]):kind==='group'?(group?.messages||[]):[], title=kind==='direct'?peer?.name:group?.name;
    const preference=kind==='group'?group:(chats.directMeta?.[id]||{}),pinned=!!preference?.pinned,muted=!!preference?.muted;
    const panel=active&&title?`<main class="v93-conversation"><header><button class="v93-chat-back" onclick="v93ChatBack()" aria-label="Back to chats">‹</button><i>${esc(initials(title))}</i><div class="v95-chat-identity"><b>${esc(title)}</b><small>${kind==='direct'?'Private student conversation':'VE LORA learning group'} · ${messages.length} message${messages.length===1?'':'s'}${pinned?' · pinned':''}${muted?' · muted':''}</small></div><div class="v83-chat-actions"><button class="${pinned?'active':''}" onclick="v83ChatPref('${kind}','${id}','pin')" title="${pinned?'Unpin':'Pin'} conversation" aria-pressed="${pinned}"><i>⌑</i><span>${pinned?'Pinned':'Pin'}</span></button><button class="${muted?'active':''}" onclick="v83ChatPref('${kind}','${id}','mute')" title="${muted?'Turn notifications on':'Mute notifications'}" aria-pressed="${muted}"><i>${muted?'♩':'♬'}</i><span>${muted?'Muted':'Mute'}</span></button><button onclick="v44Safety()" title="Safety and reporting"><i>◇</i><span>Safety</span></button></div></header><div class="v37-safety">🔒 Never share your seed phrase, private key or password. Be cautious with unsolicited investment offers.</div>${replyTo?`<div class="v83-replying">Replying to a message <button onclick="v83CancelReply()">×</button></div>`:''}<div class="v37-messages" aria-live="polite">${messages.length?messageList(messages,kind):`<div class="v38-first-message"><i>${esc(initials(title))}</i><h3>${esc(title)}</h3><p>No messages here yet. Begin with a question, a lesson insight or a clear learning goal.</p><button onclick="document.getElementById('v38-message')?.focus()">Write the first message</button></div>`}</div><div id="v42-chat-preview"></div><footer class="v93-composer"><label class="v42-attach" title="Attach photo">＋<input type="file" accept="image/jpeg,image/png,image/webp" onchange="v42ChatPhoto(this)"></label><button class="v83-emoji" type="button" onclick="v83Emoji()" title="Add emoji">☺</button><div class="v93-compose-field"><textarea id="v38-message" maxlength="2000" rows="1" placeholder="Write a message…" aria-label="Message"></textarea><small id="v93-message-count">0 / 2,000</small></div><button class="v93-send" type="button" disabled aria-label="Send message">➤</button></footer><div class="v94-compose-hint">Enter to send · Shift + Enter for a new line</div></main>`:`<main class="v38-whatsapp-empty"><div><i>VL</i><h2>VE LORA Messages</h2><p>Private, focused conversations for your learning journey.</p><button onclick="v38Contacts()">Start a new conversation</button></div><small>🔒 Your message list is empty until you create a real conversation.</small></main>`;
    return `<div class="v94-message-page v103-message-workspace"><header class="v103-message-bar"><div><button onclick="v38Mode('home')" aria-label="Return to Community" title="Return to Community">←</button><b>Messages</b></div><button onclick="v38Contacts()" aria-label="Start a new conversation" title="Start a new conversation">＋</button></header><section class="v37-chat v38-chat"><aside><header><b>Messages</b><button onclick="v38Contacts()" aria-label="Start a new conversation">＋</button></header><div class="v38-search">⌕ <input placeholder="Search messages" aria-label="Search messages" oninput="v38Search(this.value)"></div><div id="v38-chat-list">${chatList(map)}</div></aside>${panel}</section></div>`;
  }
  function render(){
    const area=document.getElementById('content-area');
    // Keep the conversation directory exactly where the learner left it when a chat opens.
    // Switching students should change only the conversation, never throw the directory back to the top.
    const chatListScroll=mode==='chats'?area.querySelector('#v38-chat-list')?.scrollTop||0:0;
    area.innerHTML=`<div class="vl2-page v37 v38 v83 ${mode==='chats'?'v102-chat-mode':''}">${mode==='home'?home():mode==='explore'?explorePage():mode==='saved'?savedPage():mode==='people'?peoplePage():mode==='profile'?profilePage():mode==='groups'?groupsPage():mode==='announcements'?announcementsPage():chatsPage()}</div>`;
    if(mode==='chats'){const chat=area.querySelector('.v38-chat'),page=area.querySelector('.v94-message-page'),chatOpen=Boolean(active&&chat?.querySelector('.v93-conversation'));page?.classList.toggle('v93-mobile-chat-open',chatOpen);chat?.classList.toggle('v93-mobile-chat-open',chatOpen);area.querySelector('.v94-message-page>.v37-head')?.remove();}
    if(mode==='chats')prepareChatWorkspace(area);
    requestAnimationFrame(()=>{enhanceCommunity(area);loadPrivateMedia(area);const list=area.querySelector('#v38-chat-list');if(list&&chatListScroll)list.scrollTop=chatListScroll;const messages=document.querySelector('.v37-messages');if(messages&&(forceBottom||!area.dataset.v93Refreshed))messages.scrollTop=messages.scrollHeight;forceBottom=false});
  }
  function prepareChatWorkspace(area){
    const chat=area.querySelector('.v38-chat'),conversation=chat?.querySelector('.v93-conversation'),history=conversation?.querySelector('.v37-messages');
    if(chat){chat.style.height='100%';chat.style.minHeight='0'}
    if(conversation){conversation.style.height='100%';conversation.style.minHeight='0';conversation.style.overflow='hidden'}
    if(!history)return;
    // Bind the composer from JavaScript as well as keeping the simple markup
    // handler. Some phone browsers restore a page from memory without restoring
    // inline handlers, which left the Send button disabled after typing.
    const input=conversation.querySelector('#v38-message'),send=conversation.querySelector('.v93-send');
    if(input&&!input.dataset.vlComposerBound){
      input.dataset.vlComposerBound='1';
      input.addEventListener('input',()=>window.v93Composer?.(input));
      input.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();window.v38Send?.()}});
      send?.addEventListener('click',event=>{event.preventDefault();window.v38Send?.()});
      window.v93Composer?.(input);
    }
    // Let the browser own scrolling. The old wheel listener intercepted every
    // laptop scroll event and made long conversations feel delayed or sticky.
    Object.assign(history.style,{height:'0px',minHeight:'0',flex:'1 1 0',overflowY:'auto',overflowX:'hidden',overscrollBehavior:'contain',touchAction:'pan-y',WebkitOverflowScrolling:'touch'});
    const page=threadPages[active];if(page?.hasMore&&!history.querySelector('.v105-load-earlier')){const earlier=document.createElement('div'),button=document.createElement('button');earlier.className='v105-load-earlier';button.type='button';button.textContent='Load earlier messages';button.onclick=()=>v38LoadEarlier();earlier.append(button);history.prepend(earlier)}
  }
  function enhanceCommunity(area){
    if(mode==='explore')for(const item of data.posts){const article=area.querySelector(`#community-post-${CSS.escape(item.id)}`),nav=article?.querySelector(':scope>nav');if(!nav||article.querySelector('.v83-response-choices'))continue;const choices=document.createElement('div');choices.className='v83-response-choices';choices.innerHTML=`<button onclick="v83PublicReply('${item.id}')">Reply publicly</button>${item.userId!==data.currentUser.id?`<button onclick="v83PrivateReply('${item.userId}')">Reply privately</button>`:''}`;nav.after(choices)}
    if(mode==='announcements'){const intro=area.querySelector('.v49-announcement-hero p');if(intro)intro.textContent='Important updates remain available for 8 hours. You may dismiss any announcement sooner.';area.querySelectorAll('.v49-announcements>article').forEach((article,index)=>{const item=data.announcements[index];if(!item)return;const footer=article.querySelector('footer');if(footer)footer.textContent=`Published by ${item.author||'VE LORA'} · expires ${when(item.expiresAt||new Date(new Date(item.createdAt).getTime()+8*60*60*1000))}`;const button=document.createElement('button');button.className='v83-announcement-delete';button.type='button';button.setAttribute('aria-label','Delete announcement');button.textContent='×';button.onclick=()=>v83DismissAnnouncement(item.id);article.append(button)})}
  }
  async function loadPrivateMedia(root){
    for(const image of root.querySelectorAll('img[data-vl-media]:not([data-loading])')){
      image.dataset.loading='true';
      try{const response=await fetch('/api/community/media?path='+encodeURIComponent(image.dataset.vlMedia),{headers:{authorization:'Bearer '+token()}});if(!response.ok)throw Error();const url=URL.createObjectURL(await response.blob());image.src=url;image.onclick=()=>v41Lightbox(url)}
      catch{image.alt='Photo unavailable';image.classList.add('vl46-image-unavailable')}
    }
  }
  const fullerCommunityModes=new Set(['explore','people','groups','saved','announcements','profile']);
  async function load(silent=false,{full=false}={}){
    if(silent&&!communityVisible())return clearTimeout(poll);
    const routeToken=document.getElementById('content-area')?.dataset.vlRouteToken||'';
    const communityStillActive=()=>routeToken&&typeof window.vlRouteIsActive==='function'?window.vlRouteIsActive('community',routeToken):communityVisible();
    if(busy)return;if(silent&&mode==='chats'&&sending){scheduleChatPoll();return}busy=true;
    const draft=document.getElementById('v38-message')?.value||'',messages=document.querySelector('.v37-messages'),nearBottom=!messages||messages.scrollHeight-messages.scrollTop-messages.clientHeight<100,scrollTop=messages?.scrollTop||0;
    if(!silent)document.getElementById('content-area').innerHTML='<div class="vl2-page v37-loading"><div><span>VE LORA COMMUNITY</span><h2>Preparing your learning space</h2><p>Your conversations, groups and latest discussions will appear here.</p></div></div>';
    try{
      const wantsFull=full||fullerCommunityModes.has(mode),needsCommunity=!silent||mode!=='chats'||!data;
      const snapshotPath=wantsFull?'/community/snapshot?view=full':'/community/snapshot?view=home';
      const [nextData,nextChats]=await Promise.all([needsCommunity?api(snapshotPath):Promise.resolve(data),api('/chats/summary')]),nextState=stateSignature(nextData,nextChats);
      // Never let an in-flight Community request repaint the screen after the learner has navigated away.
      if(!communityStillActive()||(silent&&mode==='chats'&&sending))return;
      data=nextData;chats=nextChats;
      syncCommunityStreak();
      writeCommunityCache();
      const composer=document.getElementById('v38-message'),composerActive=document.activeElement===composer;
      const learnerIsReading=!!(silent&&active&&!nearBottom&&!forceBottom);
      /* A background directory sync must never rebuild an open conversation.
         The active thread is updated in place by hydrateThread, which keeps the
         learner at their latest message or exact reading position. */
      const shouldRender=!silent||forceBottom||(mode!=='chats'&&nextState!==renderedState&&!(composerActive||draft||learnerIsReading));
      if(shouldRender){
        render();renderedState=nextState;
        if(silent){const area=document.getElementById('content-area');area.dataset.v93Refreshed='1';const input=document.getElementById('v38-message'),next=document.querySelector('.v37-messages');if(input&&draft){input.value=draft;v93Composer(input)}if(next)next.scrollTop=nearBottom?next.scrollHeight:scrollTop}
      }else renderedState=nextState;
      if(mode==='chats')scheduleChatPoll()
    }
    catch(error){if(!communityStillActive())return;if(silent){if(mode==='chats')scheduleChatPoll();return}document.getElementById('content-area').innerHTML=`<div class="vl2-page v37-error"><h2>Community could not connect</h2><p>${esc(error.message)} No sample activity is shown.</p><button onclick="renderCommunity()">Retry</button></div>`}
    finally{busy=false}
  }
  window.v38Mode=value=>{clearTimeout(poll);mode=value;if(value!=='chats')active='';render();if(value==='chats')scheduleChatPoll();else if(fullerCommunityModes.has(value)&&data?.snapshotScope!=='full')void load(true,{full:true})};
  window.v43CreatePost=()=>{mode='home';active='';render();requestAnimationFrame(()=>{const box=document.getElementById('v38-post');box?.scrollIntoView({behavior:'smooth',block:'center'});setTimeout(()=>box?.focus(),350)})};
  window.v38Profile=id=>{profileId=id;mode='profile';render();if(data?.snapshotScope!=='full')void load(true,{full:true})};
  window.v83ComposerType=value=>{const box=document.getElementById('v38-post'),asset=document.getElementById('v83-asset'),timeframe=document.getElementById('v83-timeframe');if(box)box.placeholder=value==='question'?'Ask clearly. Include what you already understand…':value==='market-observation'?'Describe what you observe, the evidence and the uncertainty…':value.includes('achievement')?'What did you complete and what did you learn?':'Share something useful to your learning journey…';if(asset)asset.hidden=value!=='market-observation';if(timeframe)timeframe.hidden=value!=='market-observation'};
  window.v38Post=async()=>{const input=document.getElementById('v38-post'),text=input?.value.trim(),image=window.v41PostImage||'',type=document.getElementById('v83-post-type')?.value||'general';if(!text&&!image)return;try{await api('/community/posts',{method:'POST',body:JSON.stringify({text,type,topic:document.getElementById('v83-topic')?.value,relatedLesson:document.getElementById('v83-lesson')?.value,asset:document.getElementById('v83-asset')?.value,timeframe:document.getElementById('v83-timeframe')?.value,groupId:document.getElementById('v83-post-group')?.value,image})});window.v41PostImage='';await load(true)}catch(error){notify('Post failed',error.message,true)}};
  window.v38Like=async id=>{try{await api(`/community/posts/${encodeURIComponent(id)}/like`,{method:'POST'});await load(true)}catch(error){notify('Like failed',error.message,true)}};
  window.v38DeletePost=async id=>{if(!confirm('Delete this post? Its comments and reactions will also be removed.'))return;try{await api(`/community/posts/${encodeURIComponent(id)}`,{method:'DELETE'});notify('Post deleted','Your post and its attached photo were removed.');await load(true)}catch(error){notify('Delete failed',error.message,true)}};
  window.v48EditPost=id=>{const post=data.posts.find(item=>item.id===id&&item.userId===data.currentUser.id);if(!post)return;document.body.insertAdjacentHTML('beforeend',`<div class="v37-modal v38-modal v48-edit"><form onsubmit="event.preventDefault();v48SavePost('${id}')"><button type="button" onclick="this.closest('.v48-edit').remove()">×</button><div class="vl2-eyebrow">EDIT POST</div><h2>Refine your caption</h2><textarea id="v48-caption" maxlength="1200" rows="7" placeholder="Write your caption…">${esc(post.text||'')}</textarea><small><span id="v48-count">${String(post.text||'').length}</span> / 1,200 characters</small><button class="primary">Save changes</button></form></div>`);const box=document.getElementById('v48-caption');box.oninput=()=>document.getElementById('v48-count').textContent=box.value.length;box.focus()};
  window.v48SavePost=async id=>{const text=document.getElementById('v48-caption')?.value.trim();try{await api(`/community/posts/${encodeURIComponent(id)}`,{method:'PUT',body:JSON.stringify({text})});document.querySelector('.v48-edit')?.remove();notify('Post updated','Your revised caption is live.');await load(true)}catch(error){notify('Update failed',error.message,true)}};
  window.v48DeleteComment=async id=>{if(!confirm('Delete your comment?'))return;try{await api(`/community/comments/${encodeURIComponent(id)}`,{method:'DELETE'});await load(true)}catch(error){notify('Delete failed',error.message,true)}};
  window.v38Comment=async id=>{const input=document.getElementById('v38-c-'+id),text=input?.value.trim();if(!text)return;try{await api(`/community/posts/${encodeURIComponent(id)}/comments`,{method:'POST',body:JSON.stringify({text,parentId:input.dataset.parentId||''})});await load(true)}catch(error){notify('Comment failed',error.message,true)}};
  window.v83PublicReply=id=>{const input=document.getElementById('v38-c-'+id);input?.scrollIntoView({behavior:'smooth',block:'center'});setTimeout(()=>input?.focus(),280)};
  window.v83PrivateReply=userId=>v38Direct(userId);
  window.v83DismissAnnouncement=async id=>{try{await api(`/community/announcements/${encodeURIComponent(id)}`,{method:'DELETE'});notify('Announcement removed','It has been cleared from your announcement list.');await load(true)}catch(error){notify('Could not remove announcement',error.message,true)}};
  window.v38Direct=id=>{if(!id||id===data?.currentUser?.id){active='';notify('Choose another student','Private messages need a different VE LORA learner.');render();return}if(active==='direct:'+id)return;clearTimeout(poll);active='direct:'+id;mode='chats';replyTo='';forceBottom=true;if(chats.directMeta?.[id])chats.directMeta[id].unreadCount=0;render();window.vl19CommunityRead?.();api('/chats/read',{method:'POST',body:JSON.stringify({kind:'direct',peerId:id})}).catch(()=>{});hydrateThread('direct',id)};
  window.v38Group=id=>{if(active==='group:'+id)return;clearTimeout(poll);active='group:'+id;mode='chats';replyTo='';forceBottom=true;const group=chats.groups?.find(x=>x.id===id);if(group)group.unreadCount=0;render();window.vl19CommunityRead?.();api('/chats/read',{method:'POST',body:JSON.stringify({kind:'group',peerId:id})}).catch(()=>{});hydrateThread('group',id)};
  window.v38Join=async(id,open)=>{try{const result=await api(`/community/groups/${encodeURIComponent(id)}/join`,{method:'POST'});await load(true);if(open&&result.joined)v38Group(id)}catch(error){notify('Group update failed',error.message,true)}};
  // A request in one conversation must never lock the composer in another.
  // Keeping the in-flight state per thread also lets a learner move between
  // chats while the first message is being confirmed by the server.
  // Every send gets its own delivery marker. This lets a learner keep typing
  // and send another message immediately while an earlier one is confirming.
  const sendsInFlight=new Set();
  window.v38Send=async()=>{
    const input=document.getElementById('v38-message'),text=input?.value.trim(),image=window.v42ChatImage||'';
    if(!text&&!image)return;
    const [kind,id]=active.split(':'),key=threadKey(kind,id),button=document.querySelector('.v93-send');
    if(!kind||!id){notify('Choose a conversation','Open a student or learning group before sending a message.',true);return}
    if(kind==='direct'&&id===data?.currentUser?.id){notify('Choose another student','Private messages need a different VE LORA learner.',true);return}
    const sentAt=new Date().toISOString(),pendingId=`pending_${Date.now()}_${Math.random().toString(36).slice(2,8)}`,replyId=replyTo,pending=kind==='direct'?{id:pendingId,clientMessageId:pendingId,kind:'direct',participants:[data.currentUser.id,id].sort(),userId:data.currentUser.id,author:data.currentUser.name,avatar:null,text,imageUrl:image,replyTo:replyId||null,readBy:[data.currentUser.id],createdAt:sentAt,clientPending:true}:{id:pendingId,clientMessageId:pendingId,kind:'group',chatId:id,userId:data.currentUser.id,author:data.currentUser.name,avatar:null,text,imageUrl:image,replyTo:replyId||null,readBy:[data.currentUser.id],createdAt:sentAt,clientPending:true};
    sendsInFlight.add(pendingId);sending=true;absorbSentMessage(pending,kind,id);
    if(input)input.value='';window.v42ChatImage='';replyTo='';document.querySelector('.v83-replying')?.remove();
    if(button){button.classList.add('sending');button.setAttribute('aria-busy','true')}
    try{
      const result=await api(kind==='direct'?'/chats/direct':`/chats/${encodeURIComponent(id)}/messages`,{method:'POST',timeoutMs:45_000,body:JSON.stringify(kind==='direct'?{recipientId:id,text,image,replyTo:replyId,clientMessageId:pendingId}:{text,image,replyTo:replyId,clientMessageId:pendingId})});
      if(result.message)replacePendingMessage(pendingId,result.message,kind,id);
      else{failPendingMessage(pendingId,kind,id);notify('Message needs confirmation','VE LORA could not confirm that message yet. Please try again shortly.',true)}
    }catch(error){
      if(/took too long/i.test(error?.message||'')){
        notify('Still confirming','VE LORA is still checking delivery. Your message remains safely visible in this chat.');
        setTimeout(()=>{if(mode==='chats'&&active===key)hydrateThread(kind,id,{silent:true})},3_000);
      }else{failPendingMessage(pendingId,kind,id);notify('Message not sent',error.message,true)}
    }
    finally{
      sendsInFlight.delete(pendingId);sending=sendsInFlight.size>0;
      if(active===key&&mode==='chats'){
        const nextInput=document.getElementById('v38-message'),nextButton=document.querySelector('.v93-send');
        if(!sending){nextButton?.classList.remove('sending');nextButton?.removeAttribute('aria-busy')}
        window.v93Composer(nextInput);
        nextInput?.focus({preventScroll:true});
      }
      scheduleChatPoll();
    }
  };
  window.v93Composer=input=>{
    if(!input)return;
    input.style.height='auto';input.style.height=Math.min(input.scrollHeight,120)+'px';
    const count=document.getElementById('v93-message-count'),button=document.querySelector('.v93-send');
    if(count)count.textContent=`${input.value.length.toLocaleString()} / 2,000`;
    if(button)button.disabled=!input.value.trim()&&!window.v42ChatImage;
  };
  window.v93MessageKey=event=>{if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();v38Send()}};
  window.v93ChatBack=()=>{active='';replyTo='';render();scheduleChatPoll()};
  window.v38LoadEarlier=()=>{if(!active)return;const[kind,id]=active.split(':'),first=messagesFor(kind,id).at(0);if(first)hydrateThread(kind,id,{before:first.createdAt,prepend:true})};
  window.v38Contacts=()=>{const students=data.people.filter(x=>x.id!==data.currentUser.id);document.body.insertAdjacentHTML('beforeend',`<div class="v37-modal v38-modal"><div><button onclick="this.closest('.v38-modal').remove()">×</button><div class="vl2-eyebrow">NEW CHAT</div><h2>Choose a student</h2>${students.length?students.map(p=>`<button class="v38-contact" onclick="this.closest('.v38-modal').remove();v38Direct('${p.id}')">${avatar(p)}<span><b>${esc(p.name)}</b><small>${esc(p.headline)}</small></span></button>`).join(''):'<p>No other students have joined yet.</p>'}</div></div>`)};
  window.v38Search=value=>{document.querySelectorAll('#v38-chat-list>button').forEach(button=>button.hidden=!button.innerText.toLowerCase().includes(value.toLowerCase()))};
  window.v38CreateOpen=()=>{document.body.insertAdjacentHTML('beforeend','<div class="v37-modal v38-modal"><form onsubmit="event.preventDefault();v38Create()"><button type="button" onclick="this.closest(\'.v38-modal\').remove()">×</button><div class="vl2-eyebrow">CREATE LEARNING GROUP</div><h2>Create a focused circle</h2><label>Group name<input id="v38-group" minlength="3" maxlength="80" required placeholder="e.g. Wallet Safety Circle"></label><label>Purpose<textarea id="v38-group-description" maxlength="500" rows="4" placeholder="What will members learn or discuss here?"></textarea></label><label>Group type<select id="v83-group-type"><option value="study">Study group</option><option value="topic">Topic group</option><option value="market">Market discussion</option><option value="course">Course or pathway</option><option value="general">General learning</option></select></label><label>Access<select id="v83-group-access"><option value="private">Private · invitation only</option><option value="public">Public · any eligible learner may join</option></select></label><button class="primary">Create group</button></form></div>')};
  window.v38Create=async()=>{try{const result=await api('/chats/groups',{method:'POST',body:JSON.stringify({name:document.getElementById('v38-group').value,description:document.getElementById('v38-group-description').value,groupType:document.getElementById('v83-group-type').value,private:document.getElementById('v83-group-access').value==='private'})});document.querySelector('.v38-modal')?.remove();await load(true);v83GroupProfile(result.group.id)}catch(error){notify('Group creation failed',error.message,true)}};
  window.v49ManageGroup=id=>{const group=data.groups.find(item=>item.id===id&&item.canModerate);if(!group)return;document.body.insertAdjacentHTML('beforeend',`<div class="v37-modal v38-modal v49-group-modal"><form onsubmit="event.preventDefault();v49SaveGroup('${id}')"><button type="button" onclick="this.closest('.v49-group-modal').remove()">×</button><div class="vl2-eyebrow">MANAGE GROUP</div><h2>Shape your learning space</h2><label>Group name<input id="v49-group-name" minlength="3" maxlength="80" required value="${esc(group.name)}"></label><label>Purpose<textarea id="v49-group-description" maxlength="500" rows="4">${esc(group.description||'')}</textarea></label><label>Group rules <small>One rule per line</small><textarea id="v83-group-rules" maxlength="1800" rows="6">${esc((group.rules||[]).join('\n'))}</textarea></label><button class="primary">Save group profile</button>${group.owned?`<button type="button" class="v49-delete-group" onclick="v49DeleteGroup('${id}')">Delete group and its messages</button>`:''}</form></div>`)};
  window.v49SaveGroup=async id=>{try{await api(`/community/groups/${encodeURIComponent(id)}`,{method:'PUT',body:JSON.stringify({name:document.getElementById('v49-group-name').value,description:document.getElementById('v49-group-description').value,rules:document.getElementById('v83-group-rules').value.split('\n').map(x=>x.trim()).filter(Boolean)})});document.querySelector('.v49-group-modal')?.remove();notify('Group updated','Your group details and rules are live.');await load(true)}catch(error){notify('Group update failed',error.message,true)}};
  window.v49DeleteGroup=async id=>{if(!confirm('Delete this group and all of its messages? This cannot be undone.'))return;try{await api(`/community/groups/${encodeURIComponent(id)}`,{method:'DELETE'});document.querySelector('.v49-group-modal')?.remove();active='';notify('Group deleted','The group and its messages were removed.');await load(true)}catch(error){notify('Group deletion failed',error.message,true)}};
  window.v83Save=async id=>{try{await api(`/community/posts/${encodeURIComponent(id)}/save`,{method:'POST'});await load(true)}catch(error){notify('Save failed',error.message,true)}};
  window.v83Share=async id=>{const url=`${location.origin}${location.pathname}#community-post-${id}`;try{if(navigator.share)await navigator.share({title:'VE LORA Community',url});else{await navigator.clipboard.writeText(url);notify('Link copied','Share it with another VE LORA learner.')}}catch{}};
  window.v83PostMenu=(id,button)=>{document.querySelector('.v83-post-menu')?.remove();const p=data.posts.find(x=>x.id===id),mine=p?.userId===data.currentUser.id;button.insertAdjacentHTML('afterend',`<div class="v83-post-menu"><button onclick="v83Save('${id}');this.parentElement.remove()">${p?.saved?'Remove from saved':'Save post'}</button><button onclick="v83Share('${id}');this.parentElement.remove()">Share post</button>${mine?`<button onclick="v48EditPost('${id}');this.parentElement.remove()">Edit post</button><button class="danger" onclick="v38DeletePost('${id}');this.parentElement.remove()">Delete post</button>`:`<button class="danger" onclick="this.parentElement.remove();v44Safety()">Report post</button>`}</div>`)};
  window.v83Reply=(postId,commentId,name)=>{const input=document.getElementById('v38-c-'+postId);input.dataset.parentId=commentId;input.placeholder=`Reply to ${name}…`;input.focus()};
  window.v83Helpful=async id=>{try{await api(`/community/comments/${encodeURIComponent(id)}/helpful`,{method:'POST'});await load(true)}catch(error){notify('Update failed',error.message,true)}};
  window.v83Accept=async(postId,commentId)=>{try{await api(`/community/posts/${encodeURIComponent(postId)}/accept-answer`,{method:'POST',body:JSON.stringify({commentId})});await load(true)}catch(error){notify('Answer update failed',error.message,true)}};
  window.v83Follow=async id=>{try{await api(`/community/follow/${encodeURIComponent(id)}`,{method:'POST'});await load(true);profileId=id;mode='profile';render()}catch(error){notify('Connection failed',error.message,true)}};
  window.v83Lesson=title=>{window.toast?.('Related lesson',`${title} is available through the VE LORA Academy navigation.`,'✓')};
  window.v83ExploreType=(type,button)=>{document.querySelectorAll('[data-v83-filter]').forEach(x=>x.classList.toggle('active',x===button));document.querySelectorAll('#v83-explore-posts>.v83-post').forEach(x=>{const p=data.posts.find(p=>x.id===`community-post-${p.id}`);x.hidden=type!=='all'&&p?.type!==type})};
  window.v83ExploreFilter=()=>{const q=document.getElementById('v83-explore-search').value.toLowerCase();document.querySelectorAll('#v83-explore-posts>.v83-post').forEach(x=>x.hidden=!x.innerText.toLowerCase().includes(q))};
  window.v83ExploreQuery=value=>{document.getElementById('v83-explore-search').value=value;v83ExploreFilter()};
  window.v83SearchOpen=()=>{document.body.insertAdjacentHTML('beforeend',`<div class="v37-modal v38-modal v83-search-modal"><section><button onclick="this.closest('.v83-search-modal').remove()">×</button><div class="vl2-eyebrow">COMMUNITY SEARCH</div><h2>Find people, posts and groups</h2><label class="v83-global-search">⌕ <input id="v83-search-input" placeholder="Search by learner, topic, lesson or group" oninput="v83Search(this.value)"></label><div id="v83-search-results"><p>Enter at least two characters.</p></div></section></div>`);document.getElementById('v83-search-input').focus()};
  let searchTimer;
  window.v83Search=value=>{clearTimeout(searchTimer);const root=document.getElementById('v83-search-results');if(value.trim().length<2){root.innerHTML='<p>Enter at least two characters.</p>';return}searchTimer=setTimeout(async()=>{try{const d=await api('/community/search?q='+encodeURIComponent(value.trim()));root.innerHTML=`<h3>Students</h3>${d.people.map(x=>`<button onclick="document.querySelector('.v83-search-modal').remove();v38Profile('${x.id}')"><b>${esc(x.name)}</b><small>${esc(x.headline)}</small></button>`).join('')||'<p>No students found.</p>'}<h3>Posts</h3>${d.posts.map(x=>`<button onclick="document.querySelector('.v83-search-modal').remove();v38Mode('explore')"><b>${typeLabel(x.type)} · ${esc(x.author)}</b><small>${esc(x.text.slice(0,120))}</small></button>`).join('')||'<p>No posts found.</p>'}<h3>Groups</h3>${d.groups.map(x=>`<button onclick="document.querySelector('.v83-search-modal').remove();v83GroupProfile('${x.id}')"><b>${esc(x.name)}</b><small>${esc(x.description)}</small></button>`).join('')||'<p>No groups found.</p>'}`}catch(error){root.innerHTML=`<p>${esc(error.message)}</p>`}},250)};
  window.v83GroupProfile=id=>{const g=data.groups.find(x=>x.id===id);if(!g)return;const posts=data.posts.filter(x=>x.groupId===id).sort((a,b)=>Number(g.pinnedPosts?.includes(b.id))-Number(g.pinnedPosts?.includes(a.id)));document.body.insertAdjacentHTML('beforeend',`<div class="v37-modal v38-modal v83-group-modal"><section><button onclick="this.closest('.v83-group-modal').remove()">×</button><div class="v83-group-hero"><i>${esc(initials(g.name))}</i><div><small>${g.private?'PRIVATE LEARNING GROUP':'PUBLIC LEARNING GROUP'} · ${esc(g.groupType||'study').toUpperCase()}</small><h2>${esc(g.name)}</h2><p>${esc(g.description||'A focused VE LORA learning space.')}</p></div></div><div class="v83-group-facts"><b>${g.memberCount}<small>Members</small></b><b>${g.postCount||0}<small>Posts</small></b><b>${g.messageCount}<small>Messages</small></b></div><h3>Group rules</h3>${(g.rules||[]).length?`<ol>${g.rules.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`:'<p>No additional rules have been published. VE LORA Community standards still apply.</p>'}<div class="v83-group-actions">${g.joined?`<button onclick="this.closest('.v83-group-modal').remove();v38Group('${g.id}')">Open messages</button>`:`<button onclick="this.closest('.v83-group-modal').remove();v38Join('${g.id}',true)">Join group</button>`}${g.canModerate?`<button onclick="this.closest('.v83-group-modal').remove();v49ManageGroup('${g.id}')">Manage group</button>`:''}</div>${posts.length?`<h3>Recent group posts</h3><div>${posts.slice(0,5).map(x=>`<article><b>${g.pinnedPosts?.includes(x.id)?'⌑ PINNED · ':''}${typeLabel(x.type)}</b><p>${esc(x.text.slice(0,180))}</p>${g.canModerate?`<button onclick="v83GroupModerate('${g.id}','pin-post','${x.id}')">${g.pinnedPosts?.includes(x.id)?'Unpin':'Pin'} post</button>`:''}</article>`).join('')}</div>`:''}</section></div>`)};
  window.v83GroupModerate=async(groupId,action,targetId)=>{try{await api(`/community/groups/${encodeURIComponent(groupId)}/moderate`,{method:'POST',body:JSON.stringify({action,targetId})});document.querySelector('.v83-group-modal')?.remove();await load(true);v83GroupProfile(groupId)}catch(error){notify('Moderation update failed',error.message,true)}};
  window.v83MessageReply=id=>{replyTo=id;render();document.getElementById('v38-message')?.focus()};
  window.v83CancelReply=()=>{replyTo='';render()};
  window.v83Copy=async text=>{try{await navigator.clipboard.writeText(text);notify('Message copied','The message text is on your clipboard.')}catch{}};
  window.v83MessageEdit=async(id,text)=>{const next=prompt('Edit your message:',text);if(!next||next===text)return;try{await api(`/chats/messages/${encodeURIComponent(id)}`,{method:'PUT',body:JSON.stringify({text:next})});await load(true)}catch(error){notify('Edit failed',error.message,true)}};
  window.v83MessageDelete=async id=>{if(!confirm('Delete this message?'))return;try{await api(`/chats/messages/${encodeURIComponent(id)}`,{method:'DELETE'});await load(true)}catch(error){notify('Delete failed',error.message,true)}};
  window.v83ChatPref=async(kind,id,action)=>{const current=kind==='group'?chats.groups.find(x=>x.id===id):chats.directMeta?.[id]||{},field=action==='pin'?'pinned':'muted',next=!current[field];current[field]=next;render();try{await api('/chats/preferences',{method:'POST',body:JSON.stringify({kind,peerId:id,[field]:next})});notify(action==='pin'?(next?'Conversation pinned':'Conversation unpinned'):(next?'Notifications muted':'Notifications restored'),action==='pin'?(next?'This chat will stay near the top of your message list.':'This chat will return to normal message ordering.'):(next?'You can still read every message here, but new alerts are paused.':'New message alerts are active again.'));await load(true)}catch(error){current[field]=!next;render();notify('Conversation update failed',error.message,true)}};
  window.v83Emoji=()=>{const input=document.getElementById('v38-message');if(!input)return;input.value+=' ✦';v93Composer(input);input.focus()};
  window.v41Photo=input=>{const file=input.files?.[0];if(!file)return;if(file.size>4_000_000){notify('Photo too large','Choose an image smaller than 4 MB.',true);input.value='';return}const image=new Image(),reader=new FileReader();reader.onload=()=>image.src=reader.result;image.onload=()=>{const scale=Math.min(1,1400/Math.max(image.width,image.height)),canvas=document.createElement('canvas');canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale);canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);window.v41PostImage=canvas.toDataURL('image/jpeg',.8);document.getElementById('v41-preview').innerHTML=`<div><img src="${window.v41PostImage}" alt="Post preview"><button onclick="v41RemovePhoto()">× Remove</button></div>`};reader.readAsDataURL(file)};
  window.v41RemovePhoto=()=>{window.v41PostImage='';const preview=document.getElementById('v41-preview');if(preview)preview.innerHTML=''};
  window.v41Lightbox=src=>document.body.insertAdjacentHTML('beforeend',`<div class="v41-lightbox" onclick="this.remove()"><button>×</button><img src="${esc(src)}" alt="Expanded Community photo"></div>`);
  window.v42ChatPhoto=input=>{const file=input.files?.[0];if(!file)return;if(file.size>4_000_000){notify('Photo too large','Choose an image smaller than 4 MB.',true);input.value='';return}const image=new Image(),reader=new FileReader();reader.onload=()=>image.src=reader.result;image.onload=()=>{const scale=Math.min(1,1400/Math.max(image.width,image.height)),canvas=document.createElement('canvas');canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale);canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);window.v42ChatImage=canvas.toDataURL('image/jpeg',.8);document.getElementById('v42-chat-preview').innerHTML=`<div><img src="${window.v42ChatImage}" alt="Chat photo preview"><span><b>Photo ready</b><small>Add a caption or send it now.</small></span><button onclick="v42RemoveChatPhoto()" aria-label="Remove photo">×</button></div>`;v93Composer(document.getElementById('v38-message'))};reader.readAsDataURL(file)};
  window.v42RemoveChatPhoto=()=>{window.v42ChatImage='';const preview=document.getElementById('v42-chat-preview');if(preview)preview.innerHTML='';v93Composer(document.getElementById('v38-message'))};
  document.addEventListener('click',event=>{const destination=event.target.closest('.nav-item[data-view]');if(destination&&destination.dataset.view!=='community')clearTimeout(poll)},true);
  window.renderCommunity=()=>{
    if(!token())return location.replace('login.html');
    clearTimeout(poll);mode='home';active='';
    const session=communityCacheKey();
    // A sign-out normally reloads the page, but guard this module as well so a
    // different learner can never inherit an earlier account's in-memory view.
    if(communitySession!==session){data=null;chats=null;profileId='';replyTo='';renderedState='';threadPages={};communitySession=session}
    // Returning to Community should feel immediate. Render this session's last
    // verified view first, then request the newest posts and unread counts.
    if(!data||!chats){const cached=readCommunityCache();if(cached){data=cached.data;chats=cached.chats;renderedState=stateSignature(data,chats)}}
    if(data&&chats){render();void load(true);return}
    load()
  };
})();
