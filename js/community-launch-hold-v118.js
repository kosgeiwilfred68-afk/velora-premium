/* VE LORA Community v118 — a safe, low-cost launch hold.
   This replaces the social workspace without reading messages, profiles,
   groups or announcements. Nothing is deleted; reopening only requires the
   owner to set COMMUNITY_MODE=open on the production service. */
(()=>{
  'use strict';
  window.vlCommunityPaused=true;
  const session=()=>localStorage.getItem('velora-session-token');
  const show=()=>{
    if(!session())return location.replace('login.html');
    const area=document.getElementById('content-area');
    if(!area)return;
    area.dataset.vlCommunityPaused='true';
    area.innerHTML=`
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
  // Route recovery can call the former Community helpers after a reload. Keep
  // all of them on this static hold rather than allowing a legacy renderer to
  // fetch social data in the background.
  window.renderCommunity=show;
  window.v38Mode=show;
  window.v38Direct=show;
  window.v38Group=show;
})();
