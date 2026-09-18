/* Crestelier v117 — presents one gentle, direct start for a learner with no completed lessons. */
(() => {
  'use strict';

  const START_LEVEL = 'crypto-basics';
  const START_INDEX = 0;
  const FIRST_DAY_MS = 24 * 60 * 60 * 1000;
  const QOL_DISMISSED = 'vl-qol-onboarding-dismissed';

  function firstName() {
    const name = String(window.vlDashboardState?.name || window.vlApp?.read?.().profile?.name || '').trim();
    return name.split(/\s+/)[0] || '';
  }

  function accountCreatedAt() {
    const known = window.vlDashboardState?.createdAt || window.vlApp?.read?.().profile?.joinedAt;
    if (known) return known;
    try {
      return JSON.parse(localStorage.getItem('velora-account') || '{}').createdAt || null;
    } catch {
      return null;
    }
  }

  function isNewLearner() {
    const joinedAt = Date.parse(String(accountCreatedAt() || ''));
    const age = Date.now() - joinedAt;
    return Number(window.vlDashboardState?.completed || 0) === 0
      && Number.isFinite(joinedAt)
      && age >= 0
      && age < FIRST_DAY_MS;
  }

  function beginLesson() {
    if (typeof window.openLesson === 'function') {
      window.openLesson(START_LEVEL, START_INDEX);
      return;
    }
    if (typeof window.showLevel === 'function') window.showLevel(START_LEVEL);
  }

  function enhanceDashboard() {
    const page = document.querySelector('.v85-dashboard');
    if (!page || !isNewLearner()) return;

    page.dataset.c117Welcome = 'true';
    const oldOnboarding = page.querySelector('.qol-onboarding');
    if (oldOnboarding) {
      sessionStorage.setItem(QOL_DISMISSED, '1');
      oldOnboarding.remove();
    }

    const welcome = page.querySelector('.v85-welcome');
    if (welcome && !welcome.dataset.c117Enhanced) {
      welcome.dataset.c117Enhanced = 'true';
      welcome.classList.add('c117-welcome');
      const eyebrow = welcome.querySelector('small');
      const title = welcome.querySelector('h1');
      const copy = welcome.querySelector('p');
      const aside = welcome.querySelector('aside');
      if (eyebrow) {
        eyebrow.classList.add('c117-eyebrow');
        eyebrow.textContent = 'WELCOME TO CRESTELIER';
      }
      if (title) {
        const first = firstName();
        title.textContent = first ? `${first}, you’ve already taken the hardest step: beginning.` : 'You’ve already taken the hardest step: beginning.';
      }
      if (copy) copy.textContent = 'No pressure. No experience needed. Start with one calm lesson, learn at your own pace, and let every small win count.';
      if (aside) {
        aside.classList.add('c117-welcome-aside');
        aside.innerHTML = '<span>YOUR FIRST WIN</span><b>One lesson</b><small>is more than enough for today.</small>';
      }
    }

    const continueCard = page.querySelector('.v85-continue');
    const choseToExplore = sessionStorage.getItem('crestelier-first-welcome-paused') === '1';
    if (continueCard && !choseToExplore && !continueCard.dataset.c117Enhanced) {
      continueCard.dataset.c117Enhanced = 'true';
      continueCard.classList.add('c117-first-step');
      continueCard.innerHTML = [
        '<div class="c117-step-copy">',
        '  <small class="c117-step-label">START HERE · FREE EXPLORER LESSON</small>',
        '  <h2>Evolution of Money</h2>',
        '  <p>See how money changed over time—and why digital money exists—in a clear, beginner-friendly way.</p>',
        '  <ul class="c117-gentle-points" aria-label="Your first lesson includes">',
        '    <li>Simple examples</li><li>Learn at your pace</li><li>A short practice check</li>',
        '  </ul>',
        '</div>',
        '<div class="c117-step-actions">',
        '  <button type="button" class="c117-start" data-c117-start>Begin Lesson 1 →</button>',
        '  <button type="button" class="c117-later" data-c117-later>I’ll explore first</button>',
        '</div>'
      ].join('');
      continueCard.querySelector('[data-c117-start]')?.addEventListener('click', beginLesson);
      continueCard.querySelector('[data-c117-later]')?.addEventListener('click', () => {
        sessionStorage.setItem('crestelier-first-welcome-paused', '1');
        continueCard.querySelector('[data-c117-later]').textContent = 'Take your time — we’ll be here.';
      });
    }
  }

  function observe() {
    const content = document.getElementById('content-area');
    if (!content) return;
    let scheduled = false;
    const schedule = () => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        enhanceDashboard();
      });
    };
    new MutationObserver(schedule).observe(content, { childList: true, subtree: true });
    schedule();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', observe, { once: true });
  else observe();
})();
