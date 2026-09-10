/* Crestelier Admin live context — intentional, non-disruptive refreshes. */
(()=>{
  'use strict';
  let active='overview';
  const token=()=>localStorage.getItem('velora-admin-session-token');
  const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const icon={account:'●',learning:'✓',community:'◎',payment:'◇',admin:'⌁'};
  const stamp=value=>{
    const date=new Date(value);
    return Number.isNaN(date.getTime())?'Unknown time':date.toLocaleString([],{dateStyle:'medium',timeStyle:'short'});
  };
  async function api(path){
    const response=await fetch(`/api${path}`,{headers:{authorization:`Bearer ${token()}`,accept:'application/json'}});
    const data=await response.json().catch(()=>({}));
    if(!response.ok)throw Error(data.error||'Live Admin sync failed.');
    return data;
  }
  function syncBadge(note='Updated on demand'){
    const actions=document.querySelector('.vlad-head>div:last-child');
    if(!actions)return;
    let badge=document.getElementById('vlad-live-sync');
    if(!badge){
      badge=document.createElement('span');
      badge.id='vlad-live-sync';
      badge.className='vlad-live-sync';
      actions.prepend(badge);
    }
    badge.innerHTML=`<i></i><b>ON DEMAND</b><small>${esc(note)} · ${new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</small>`;
  }
  function activityView(events){
    return `<section class="vlad-panel vlad-live-activity"><header><div><h2>Recent platform activity</h2><p>Server-recorded account, learning, Community, payment and administrator events.</p></div><span>SERVER RECORDS</span></header>${events.length?`<div class="vlad-activity-list">${events.slice(0,18).map(event=>`<article><i class="${esc(event.type)}">${icon[event.type]||'•'}</i><div><b>${esc(event.title)}</b><p>${esc(event.detail)}</p></div><time>${esc(stamp(event.createdAt))}</time></article>`).join('')}</div>`:'<div class="vlad-empty"><i>◇</i><p>No server-recorded activity yet.</p></div>'}</section>`;
  }
  async function enhanceOverview(){
    const main=document.querySelector('.vlad-main');
    if(!main)return;
    try{
      const [activity,overview]=await Promise.all([api('/admin/activity'),api('/admin/overview')]);
      document.querySelector('.vlad-live-activity')?.remove();
      main.insertAdjacentHTML('beforeend',activityView(activity.events||[]));
      const first=[...document.querySelectorAll('.vlad-metric')].find(metric=>metric.querySelector('small')?.textContent.includes('TOTAL LEARNERS'));
      if(first){
        first.querySelector('small').textContent='TOTAL ACCOUNTS';
        first.querySelector('b').textContent=overview.metrics.users;
        first.querySelector('span').textContent=`${overview.metrics.learners} learner${overview.metrics.learners===1?'':'s'} · ${overview.metrics.administrators} administrator${overview.metrics.administrators===1?'':'s'}`;
      }
      syncBadge('Updated manually');
    }catch(error){
      const head=document.querySelector('.vlad-head');
      if(head&&!head.querySelector('.vlad-sync-warning'))head.insertAdjacentHTML('beforeend',`<span class="vlad-sync-warning">Live activity unavailable: ${esc(error.message)}</span>`);
    }
  }
  const original=window.vladOpen;
  if(typeof original!=='function')return;
  window.vladOpen=async id=>{
    active=id;
    await original(id);
    syncBadge('Updated on demand');
    if(id==='overview')await enhanceOverview();
  };
  window.vladRefresh=()=>window.vladOpen(active);
  /* Background refresh used to redraw the entire workspace every 30 seconds.
     The Admin Center is now on-demand, keeping forms, filters and scroll position intact. */
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden)syncBadge('Updated on demand');
  });
  setTimeout(()=>{
    syncBadge('Updated on demand');
    if(document.querySelector('.vlad-main')&&active==='overview')enhanceOverview();
  },500);
})();
