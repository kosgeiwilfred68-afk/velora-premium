/* VE LORA v113 — predictable page entry and safe refresh recovery.
   Normal views always begin at the top. A browser refresh restores the last
   route in this tab; Messages restores the recent conversation at its newest
   message without moving any internal chat scroll area. */
(()=>{
  'use strict';
  const KEY='vl-route-position-v113';
  const MAX_AGE=12*60*60*1000;
  const area=()=>document.getElementById('content-area');
  const read=()=>{try{const value=JSON.parse(sessionStorage.getItem(KEY)||'null');return value&&Date.now()-Number(value.savedAt||0)<MAX_AGE?value:null}catch{return null}};
  const write=value=>{try{sessionStorage.setItem(KEY,JSON.stringify({...value,savedAt:Date.now()}))}catch{}};
  const clear=()=>{try{sessionStorage.removeItem(KEY)}catch{}};
  const setRoute=view=>{
    const root=area();
    if(!root)return;
    root.dataset.vlRoute=String(view||'dashboard');
    root.dataset.vlRouteToken=String(Number(root.dataset.vlRouteToken||0)+1);
  };
  function top(){
    const main=document.querySelector('.main-content');
    window.scrollTo({top:0,left:0,behavior:'auto'});
    document.scrollingElement?.scrollTo?.({top:0,left:0,behavior:'auto'});
    if(main&&main.scrollHeight>main.clientHeight)main.scrollTop=0;
    const root=area();
    if(root&&root.scrollHeight>root.clientHeight)root.scrollTop=0;
  }
  const topAfterPaint=()=>{top();requestAnimationFrame(top)};
  function restoreCommunity(state,attempt=0){
    const root=area();
    // Community first loads its authenticated data, then builds its tabs. Do
    // not ask its chat controller to open a thread until that real workspace
    // exists; slow phones and free-host wake-ups otherwise lose the request.
    if(!root?.querySelector('.v38')){
      if(attempt<30)setTimeout(()=>restoreCommunity(state,attempt+1),150);
      return;
    }
    if(!state.thread){v38Mode?.(state.mode||'home');return}
    v38Mode?.('chats');
    setTimeout(()=>{
      if(state.thread.kind==='direct')v38Direct?.(state.thread.id);
      else if(state.thread.kind==='group')v38Group?.(state.thread.id);
    },40);
  }
  function wrap(name,handler){
    const original=window[name];
    if(typeof original!=='function'||original.__vl113)return;
    const wrapped=function(...args){const result=original.apply(this,args);handler(args);return result};
    wrapped.__vl113=true;wrapped.__vl113Original=original;window[name]=wrapped;
  }
  function view(view){
    const route=String(view||'dashboard');
    setRoute(route);
    write(route==='community'?{kind:'community',mode:'home'}:{kind:'view',view:route});
    topAfterPaint();
  }
  function install(){
    wrap('navigateTo',args=>view(args[0]));
    // These can also be opened from in-page buttons, not only the sidebar.
    // Give each full page the same predictable entry point as navigation.
    const directViews={
      renderDashboard:'dashboard',renderMarketOverview:'market',renderSimulator:'simulator',
      renderAchievements:'achievements',renderWallet:'wallet',renderSettings:'settings',
      renderFeedbackV80:'feedback',renderSavedLessonsV92:'saved',renderTradingSafetyV92:'safety'
    };
    Object.entries(directViews).forEach(([name,route])=>wrap(name,()=>view(route)));
    wrap('renderCommunity',()=>view('community'));
    wrap('renderStudentProfile',()=>{setRoute('profile');write({kind:'profile'});topAfterPaint()});
    wrap('viewCertificate',args=>{setRoute('certificate');write({kind:'certificate',id:args[0]});topAfterPaint()});
    wrap('showLevel',args=>{
      const levelId=args[0];
      if(!levelId||typeof currentLevel!=='undefined'&&currentLevel!==levelId)return;
      setRoute('command');write({kind:'level',levelId});topAfterPaint();
    });
    wrap('openLesson',args=>{
      const [levelId,lessonIdx]=args;
      if(!document.querySelector('.lesson-content'))return;
      setRoute('lesson');write({kind:'lesson',levelId,lessonIdx:Number(lessonIdx)});topAfterPaint();
    });
    wrap('renderAwarenessHub',()=>{
      setRoute('command');write({kind:'level',levelId:'crypto-awareness-hub'});topAfterPaint();
    });
    wrap('v38Mode',args=>{
      const mode=args[0]||'home';
      setRoute('community');write({kind:'community',mode});topAfterPaint();
    });
    wrap('v38Direct',args=>{
      const id=args[0];if(!id)return;
      setRoute('community');write({kind:'community',mode:'chats',thread:{kind:'direct',id}});
    });
    wrap('v38Group',args=>{
      const id=args[0];if(!id)return;
      setRoute('community');write({kind:'community',mode:'chats',thread:{kind:'group',id}});
    });
    // A prior cached renderer can still attempt to inject the removed teaser.
    // Strip only that obsolete lesson banner; access controls remain untouched.
    const removeLegacyTeaser=root=>root?.querySelectorAll?.('.v26-standard').forEach(node=>node.remove());
    removeLegacyTeaser(area());
    const observer=new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(node=>{if(node.nodeType===1)removeLegacyTeaser(node)})));
    area()&&observer.observe(area(),{childList:true});
    window.vlRoutePosition={read,clear,top};
  }
  function restore(){
    const navigation=performance.getEntriesByType?.('navigation')?.[0];
    if(navigation?.type!=='reload'&&navigation?.type!=='back_forward')return;
    const state=read();
    if(!state)return;
    try{
      if(state.kind==='lesson'&&state.levelId&&Number.isInteger(state.lessonIdx)){
        setRoute('lesson');showLevel(state.levelId);openLesson(state.levelId,state.lessonIdx);topAfterPaint();return;
      }
      if(state.kind==='level'&&state.levelId){setRoute('command');showLevel(state.levelId);topAfterPaint();return}
      if(state.kind==='community'){
        setRoute('community');navigateTo('community');
        restoreCommunity(state);
        return;
      }
      if(state.kind==='profile'){setRoute('profile');renderStudentProfile?.();topAfterPaint();return}
      if(state.kind==='certificate'&&state.id){setRoute('certificate');viewCertificate?.(state.id);topAfterPaint();return}
      if(state.kind==='view'&&state.view){setRoute(state.view);navigateTo(state.view);topAfterPaint()}
    }catch{clear()}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
  window.addEventListener('load',()=>setTimeout(restore,90),{once:true});
})();
