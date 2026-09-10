/* Crestelier Admin Experience v103 — preserve the founder's working context. */
(()=>{
  'use strict';
  let lastView='overview';
  let isManualRefresh=false;
  let hasRendered=false;
  const root=()=>document.getElementById('content-area');
  const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const viewFromNav=()=>document.querySelector('[data-admin-view].active')?.dataset.adminView||lastView;
  const visibleInputs=host=>[...host.querySelectorAll('input[id],select[id],textarea[id]')]
    .filter(node=>node.type!=='password')
    .map(node=>({id:node.id,value:node.value,checked:node.checked,type:node.type}));
  function capture(host){
    const main=host.querySelector('.vlad-main');
    return {nodes:[...host.childNodes],scrollTop:main?.scrollTop||0,inputs:visibleInputs(host)};
  }
  function restoreState(host,snapshot){
    const main=host.querySelector('.vlad-main');
    if(main)main.scrollTop=snapshot.scrollTop;
    snapshot.inputs.forEach(saved=>{
      const field=host.querySelector(`#${CSS.escape(saved.id)}`);
      if(!field)return;
      if(saved.type==='checkbox'||saved.type==='radio')field.checked=saved.checked;
      else field.value=saved.value;
    });
  }
  function markRefresh(note='Ready when you are'){
    const actions=document.querySelector('.vlad-head>div:last-child');
    if(!actions)return;
    let badge=document.getElementById('vlad-live-sync');
    if(!badge){
      badge=document.createElement('span');
      badge.id='vlad-live-sync';
      badge.className='vlad-live-sync';
      actions.prepend(badge);
    }
    const when=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
    badge.innerHTML=`<i></i><b>ON DEMAND</b><small>${esc(note)} · ${when}</small>`;
  }
  function applyCrestelierLanguage(host){
    const replacements=[
      ['VE LORA Overview','Crestelier Overview'],
      ['VE LORA stays honest','Crestelier stays honest'],
      ['VE LORA Operations','Crestelier Operations'],
      ['Return to platform','Return to Crestelier']
    ];
    const walker=document.createTreeWalker(host,NodeFilter.SHOW_TEXT);
    let node;
    while((node=walker.nextNode())){
      replacements.forEach(([from,to])=>{
        if(node.nodeValue?.includes(from))node.nodeValue=node.nodeValue.replaceAll(from,to);
      });
    }
  }
  function refreshing(button,on){
    if(!button)return;
    if(on){
      button.dataset.v103Label=button.textContent;
      button.disabled=true;
      button.classList.add('v103-refreshing');
      button.textContent='Refreshing…';
    }else{
      button.disabled=false;
      button.classList.remove('v103-refreshing');
      button.textContent=button.dataset.v103Label||'↻ Refresh';
    }
  }
  function showSoftFailure(error){
    const message=error?.message||'The newest data could not be loaded. Your current workspace was kept in place.';
    window.vlNotify?.('Admin data was not refreshed',message,'!',{type:'error'});
  }
  const legacyOpen=window.vladOpen;
  if(typeof legacyOpen!=='function')return;
  window.vladOpen=async function stableAdminOpen(id){
    const host=root();
    const next=id||viewFromNav();
    const snapshot=host?capture(host):null;
    const hadWorkspace=hasRendered||Boolean(host?.querySelector('.vlad'));
    try{
      const result=await legacyOpen(next);
      const replacedByError=Boolean(host?.querySelector('.admin-loading'));
      if(replacedByError&&hadWorkspace&&snapshot?.nodes.length){
        host.replaceChildren(...snapshot.nodes);
        restoreState(host,snapshot);
        showSoftFailure();
        markRefresh('Current view kept');
        return false;
      }
      lastView=next;
      hasRendered=Boolean(host?.querySelector('.vlad'));
      if(host)applyCrestelierLanguage(host);
      if(isManualRefresh&&snapshot)requestAnimationFrame(()=>restoreState(host,snapshot));
      requestAnimationFrame(()=>markRefresh(isManualRefresh?'Updated without leaving this view':'Ready when you are'));
      return result;
    }catch(error){
      if(hadWorkspace&&snapshot?.nodes.length&&host){
        host.replaceChildren(...snapshot.nodes);
        restoreState(host,snapshot);
        showSoftFailure(error);
        markRefresh('Current view kept');
        return false;
      }
      throw error;
    }
  };
  window.vladRefresh=async function stableAdminRefresh(){
    const host=root();
    const button=[...document.querySelectorAll('.vlad-head button')].find(node=>/refresh/i.test(node.textContent));
    if(!host)return;
    isManualRefresh=true;
    refreshing(button,true);
    try{await window.vladOpen(viewFromNav());}
    finally{
      isManualRefresh=false;
      refreshing(button,false);
    }
  };
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden)markRefresh('Ready when you are');
  });
  document.addEventListener('DOMContentLoaded',()=>{
    document.body.classList.add('v103-admin-ready');
    document.querySelector('.admin-shell-brand b')?.replaceChildren('CRESTELIER CONTROL CENTER');
    document.querySelector('.admin-shell-brand small')?.replaceChildren('FOUNDER OPERATIONS');
  },{once:true});
})();
