/* VE LORA Community v118 — a capacity-aware launch hold.
   The server is the single source of truth. When COMMUNITY_MODE=open, the
   student Community renderer resumes; otherwise social work remains paused
   before any Community database request is made. */
(()=>{
  'use strict';
  const MODE_CACHE='velora-community-mode-v118',CACHE_AGE=30_000;
  const session=()=>localStorage.getItem('velora-session-token');
  const area=()=>document.getElementById('content-area');
  const setCommunityMode=mode=>{
    const paused=mode!=='open';
    window.vlCommunityPaused=paused;
    try{window.dispatchEvent(new CustomEvent('vl-community-mode',{detail:{mode,paused}}))}catch{}
    return mode;
  };
  const isStillCommunity=route=>{
    const root=area();
    return Boolean(root)&&document.querySelector('.nav-item[data-view="community"].active')&&(!route||root.dataset.vlRouteToken===route);
  };
  const showHold=()=>{
    if(!session())return location.replace('login.html');
    const root=area();
    if(!root)return;
    setCommunityMode('paused');
    root.dataset.vlCommunityPaused='true';
    root.innerHTML=`
      <main class="vl2-page v37 v38 v118-community-hold" aria-labelledby="v118-title">
        <section class="v118-hero">
          <div class="v118-orbit v118-orbit-one" aria-hidden="true"></div>
          <div class="v118-orbit v118-orbit-two" aria-hidden="true"></div>
          <div class="v118-emblem" aria-hidden="true"><span>V</span></div>
          <div class="vl2-eyebrow">VE LORA COMMUNITY</div>
          <span class="v118-status"><i></i> PREPARING FOR LAUNCH</span>
          <h1 id="v118-title">A better place to learn together is <em>coming soon.</em></h1>
          <p>We are preparing Community carefully so messages, groups, profiles and announcements can reopen with the reliability learners deserve.</p>
          <div class="v118-actions">
            <button class="v118-primary" type="button" onclick="navigateTo('dashboard')">Continue learning <b>→</b></button>
            <button class="v118-secondary" type="button" onclick="navigateTo('settings')">View your profile</button>
          </div>
        </section>
        <section class="v118-reassurance" aria-label="What happens next">
          <article><i aria-hidden="true">⌁</i><div><b>Your account is safe</b><p>Your personal learning progress and membership are unaffected.</p></div></article>
          <article><i aria-hidden="true">◌</i><div><b>Community data is preserved</b><p>Existing profiles, groups, messages and announcements are securely kept for reopening.</p></div></article>
          <article><i aria-hidden="true">✦</i><div><b>One thoughtful relaunch</b><p>Community will return when capacity is ready for a dependable student experience.</p></div></article>
        </section>
        <p class="v118-footnote">While Community rests, every Academy, market, simulator, wallet and account feature remains available.</p>
      </main>`;
  };
  const cachedMode=()=>{try{const saved=JSON.parse(sessionStorage.getItem(MODE_CACHE)||'null');return saved&&Date.now()-saved.checkedAt<CACHE_AGE&&['open','paused'].includes(saved.mode)?setCommunityMode(saved.mode):null}catch{return null}};
  const remember=mode=>{try{sessionStorage.setItem(MODE_CACHE,JSON.stringify({mode,checkedAt:Date.now()}))}catch{}return setCommunityMode(mode)};
  async function communityMode(){
    const cached=cachedMode();
    if(cached)return cached;
    try{
      const response=await fetch('/api/health',{cache:'no-store',headers:{accept:'application/json'}});
      const payload=await response.json();
      return remember(payload.communityMode==='open'?'open':'paused');
    }catch{return remember('paused')}
  }
  const savedRenderer=window.renderCommunity;
  // Capacity safety defaults to paused until the lightweight health check says
  // otherwise.  That prevents every open tab from polling social endpoints
  // while Community is intentionally held back.
  setCommunityMode('paused');
  void communityMode();
  window.renderCommunity=async()=>{
    if(!session())return location.replace('login.html');
    const root=area();
    const mode=await communityMode();
    /* navigateTo is wrapped by the route-position controller, which updates
       its token immediately after calling this asynchronous renderer.  The
       previous token therefore belonged to the view we had just left and
       made Community abandon a perfectly valid navigation.  The active nav
       state is the stable ownership check: it still prevents a slow health
       check from painting Community after the learner has moved elsewhere. */
    if(!isStillCommunity())return;
    if(mode==='open'&&typeof savedRenderer==='function'){
      setCommunityMode('open');
      delete root.dataset.vlCommunityPaused;
      return savedRenderer();
    }
    showHold();
  };
})();
