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
    // Only a deliberate navigation may change the active route. Earlier
    // releases wrapped render functions too, so a delayed market/simulator
    // callback could mark itself active and pull a learner away from the page
    // they had just chosen. Renderers now verify this route; they never set it.
    document.addEventListener('click',event=>{
      const item=event.target.closest('.nav-item[data-view],.nav-child[data-view]');
      if(item?.dataset.view)mark(item.dataset.view);
    },true);
    if(!area()?.dataset.vlRoute)mark('dashboard');
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});
  else install();
})();
