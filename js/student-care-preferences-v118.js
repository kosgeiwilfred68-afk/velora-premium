/* Crestelier Student Care v118 — optional learner-controlled check-ins. */
(()=>{'use strict';
  let scheduled=false;
  const preference=()=>Boolean(window.vlApp?.read?.().prefs?.learningCheckIns);
  function wrapPrivacySave(){
    if(typeof window.vlsSavePrivacy!=='function'||window.vlsSavePrivacy.__c118Care)return;
    const original=window.vlsSavePrivacy;
    const wrapped=function(){
      const control=document.getElementById('c118-learning-checkins');
      const state=window.vlApp?.read?.();
      if(control&&state&&window.vlApp?.save){
        state.prefs||={};
        state.prefs.learningCheckIns=control.checked;
        window.vlApp.save(state);
      }
      return original.apply(this,arguments);
    };
    wrapped.__c118Care=true;
    window.vlsSavePrivacy=wrapped;
  }
  function mount(){
    const root=document.getElementById('content-area');
    if(!root)return;
    const heading=[...root.querySelectorAll('h2')].find(item=>/privacy\s*&\s*community/i.test(item.textContent||''));
    const save=[...root.querySelectorAll('button')].find(item=>/save privacy choices/i.test(item.textContent||''));
    if(!heading||!save){wrapPrivacySave();return;}
    if(!document.getElementById('c118-learning-checkins')){
      const on=preference();
      save.insertAdjacentHTML('beforebegin',`<label class="vls-row c118-care-row" for="c118-learning-checkins"><span class="vls-switch"><input id="c118-learning-checkins" type="checkbox" ${on?'checked':''}><i></i></span><span><b>Learning check-ins</b><small>Let Crestelier send one gentle, non-promotional email if you have not started a lesson or pause learning for 30 days. You can turn this off anytime.</small></span></label>`);
    }
    wrapPrivacySave();
  }
  function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;mount()})}
  const root=document.getElementById('content-area');
  if(root)new MutationObserver(schedule).observe(root,{childList:true,subtree:true});
  mount();
})();
