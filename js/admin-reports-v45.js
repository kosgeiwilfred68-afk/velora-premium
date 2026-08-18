/* VE LORA Admin v45: complete Community safety report context. */
(()=>{
  'use strict';
  let busy=false,lastCount=-1;
  const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  async function enrich(){
    const cards=[...document.querySelectorAll('.vlad-report')];
    if(!cards.length||busy||(cards.length===lastCount&&cards.every(card=>card.dataset.enriched)))return;
    busy=true;
    try{
      const response=await fetch('/api/admin/reports',{headers:{authorization:'Bearer '+localStorage.getItem('velora-admin-session-token')}}),result=await response.json();
      if(!response.ok)return;
      cards.forEach((card,index)=>{
        const report=result.reports[index];
        if(!report)return;
        card.dataset.enriched='true';
        if(!card.querySelector('.v45-report-detail'))card.querySelector('small')?.insertAdjacentHTML('afterend',`<div class="v45-report-detail"><span>${esc(report.targetType||'concern')} · ${esc(report.reporter||'Learner')}</span><p>${esc(report.details||'No additional detail was supplied.')}</p><em>${new Date(report.createdAt).toLocaleString()}</em></div>`);
      });
      lastCount=cards.length;
    }catch{}finally{busy=false}
  }
  new MutationObserver(()=>requestAnimationFrame(enrich)).observe(document.getElementById('content-area'),{childList:true,subtree:true});
  const style=document.createElement('style');
  style.textContent='.vlad-report{align-items:flex-start!important;flex-wrap:wrap}.v45-report-detail{width:100%;margin-top:7px;padding:9px 10px;border-radius:9px;background:rgba(255,255,255,.025)}.v45-report-detail span{color:#a991f2;font-size:8px;font-weight:850;text-transform:uppercase}.v45-report-detail p{margin:5px 0;color:#aeb7c8;font-size:10px;line-height:1.5}.v45-report-detail em{color:#68758a;font-size:8px;font-style:normal}';
  document.head.appendChild(style);
})();
