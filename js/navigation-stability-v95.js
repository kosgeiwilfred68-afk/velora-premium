/* VE LORA v95 — navigation stability guard.
   A slow background request must never repaint a screen after the learner leaves it. */
(()=>{
  'use strict';
  let sequence=0;
  const area=()=>document.getElementById('content-area');
  function mark(view){
    const root=area();
    if(!root)return '';
    const token=String(++sequence);
    root.dataset.vlRoute=String(view||'dashboard');
    root.dataset.vlRouteToken=token;
    return token;
  }
  window.vlRouteIsActive=(view,token)=>{
    const root=area();
    return !!root&&root.dataset.vlRoute===String(view)&&(!token||root.dataset.vlRouteToken===String(token));
  };
  function wrap(name,view){
    const original=window[name];
    if(typeof original!=='function'||original.__vl95Guard)return;
    function guarded(...args){
      mark(typeof view==='function'?view(...args):view);
      return original.apply(this,args);
    }
    guarded.__vl95Guard=true;
    guarded.__vl95Original=original;
    window[name]=guarded;
  }
  function install(){
    const navigate=window.navigateTo;
    if(typeof navigate==='function'&&!navigate.__vl95Guard){
      function guardedNavigate(view,...args){
        mark(view);
        return navigate.call(this,view,...args);
      }
      guardedNavigate.__vl95Guard=true;
      guardedNavigate.__vl95Original=navigate;
      window.navigateTo=guardedNavigate;
    }
    [
      ['renderDashboard','dashboard'],
      ['renderMarketOverview','market'],
      ['renderSimulator','simulator'],
      ['renderCommunity','community'],
      ['renderAchievements','achievements'],
      ['renderWallet','wallet'],
      ['renderSettings','settings'],
      ['showLevel','command'],
      ['openLesson','lesson']
    ].forEach(([name,view])=>wrap(name,view));
    if(!area()?.dataset.vlRoute)mark('dashboard');
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});
  else install();
})();
