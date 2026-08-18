(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const state = { coins: 6250, xp: 2450, lessonRewarded: false };
  const format = n => n.toLocaleString('en-US');
  const setText = (id, value) => { const el = $(`#${id}`); if (el) el.textContent = format(value); };

  function toast(title, detail, icon = '✦') {
    const node = document.createElement('div'); node.className = 'toast';
    node.innerHTML = `<span class="toast-icon">${icon}</span><span><b>${title}</b><small>${detail}</small></span>`;
    $('#toastStack').append(node); setTimeout(() => node.remove(), 4200);
  }
  function countTo(from, to, duration, callback) {
    const start = performance.now();
    function tick(now) { const p = Math.min((now - start) / duration, 1); callback(Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3)))); if (p < 1) requestAnimationFrame(tick); }
    requestAnimationFrame(tick);
  }
  function confetti(amount = 70) {
    const colors = ['#a58aff','#ffd76b','#5ee3bc','#ff7a9e','#77c7ff'];
    for (let i = 0; i < amount; i++) { const p = document.createElement('i'); p.className = 'confetti-piece'; p.style.left = `${45 + Math.random() * 10}%`; p.style.top = `${35 + Math.random() * 12}%`; p.style.background = colors[i % colors.length]; p.style.setProperty('--x', `${(Math.random() - .5) * innerWidth}px`); p.style.setProperty('--y', `${220 + Math.random() * innerHeight * .55}px`); p.style.animationDelay = `${Math.random() * .35}s`; $('#confetti').append(p); setTimeout(() => p.remove(), 2300); }
  }
  function flyCoins(amount = 12) {
    const source = $('.complete-lesson')?.getBoundingClientRect() || { left: innerWidth / 2, top: innerHeight / 2 };
    const target = $('.vault-stat')?.getBoundingClientRect() || { left: innerWidth - 130, top: 100 };
    for (let i = 0; i < amount; i++) { const c = document.createElement('span'); c.className = 'flying-coin'; c.textContent = '✦'; c.style.left = `${source.left + source.width / 2 + (Math.random() - .5) * 80}px`; c.style.top = `${source.top + (Math.random() - .5) * 40}px`; c.style.setProperty('--dx', `${target.left - source.left + (Math.random() - .5) * 30}px`); c.style.setProperty('--dy', `${target.top - source.top + (Math.random() - .5) * 30}px`); c.style.animationDelay = `${i * .045}s`; $('#coinLayer').append(c); setTimeout(() => c.remove(), 1200); }
  }
  function rewardLesson() {
    $('#celebration').classList.add('show'); confetti(); flyCoins();
    if (!state.lessonRewarded) { state.lessonRewarded = true; const fromCoins = state.coins; const fromXp = state.xp; state.coins += 75; state.xp += 100; setTimeout(() => { countTo(fromCoins, state.coins, 800, n => { setText('coinValue', n); setText('vaultBalance', n); }); countTo(fromXp, state.xp, 800, n => setText('xpValue', n)); }, 450); }
    toast('Lesson complete', '+100 XP and 75 VLC are on their way to your Vault.', '🏆');
  }

  $$('.nav-link, [data-page]').forEach(btn => btn.addEventListener('click', e => {
    const page = btn.dataset.page; if (!page) return; e.preventDefault();
    $$('.page').forEach(p => p.classList.toggle('active', p.id === page)); $$('.nav-link').forEach(n => n.classList.toggle('active', n.dataset.page === page));
    $('#crumb').innerHTML = `HOME <span>/</span> ${page.toUpperCase()}`; $('.sidebar').classList.remove('open'); scrollTo({ top: 0, behavior: 'smooth' });
  }));
  $$('.complete-lesson').forEach(b => b.addEventListener('click', rewardLesson));
  $('#celebrationContinue').addEventListener('click', () => { $('#celebration').classList.remove('show'); toast('Momentum saved', 'Your 14-day streak is safe. Keep rising.', '🔥'); });
  $('#dailyReward').addEventListener('click', () => { state.coins += 25; countTo(state.coins - 25, state.coins, 500, n => { setText('coinValue', n); setText('vaultBalance', n); }); toast('Daily reward claimed', '+25 VLC added to your Vault.', '🎁'); flyCoins(7); });
  $('#dailyBonus').addEventListener('click', () => $('#dailyReward').click());
  $('#openChest').addEventListener('click', () => { const reward = [75, 100, 150, 250][Math.floor(Math.random() * 4)]; state.coins += reward; countTo(state.coins - reward, state.coins, 700, n => { setText('coinValue', n); setText('vaultBalance', n); }); confetti(35); flyCoins(15); toast('Reward chest opened!', `You uncovered ${reward} VLC.`, '✨'); });
  $('#notificationButton').addEventListener('click', () => toast('You’re all caught up', 'Your learning journey is looking brilliant today.', '♧'));
  $('#themeButton').addEventListener('click', () => { document.body.classList.toggle('royal'); toast('Theme refreshed', document.body.classList.contains('royal') ? 'Royal ambience enabled.' : 'Midnight ambience restored.', '☼'); });
  $$('.settings-menu button').forEach(b => b.addEventListener('click', () => { const target = b.dataset.settings; $$('.settings-menu button').forEach(x => x.classList.toggle('active', x === b)); $$('.settings-section').forEach(x => x.classList.toggle('active', x.id === target)); }));
  $$('.toggle').forEach(b => b.addEventListener('click', () => b.classList.toggle('enabled'));
  $$('.theme-options button').forEach(b => b.addEventListener('click', () => { $$('.theme-options button').forEach(x => x.classList.remove('selected')); b.classList.add('selected'); document.body.classList.remove('royal', 'emerald'); if (b.dataset.theme !== 'midnight') document.body.classList.add(b.dataset.theme); toast('Appearance saved', `${b.textContent.trim()} is now your space.`, '✦'); }));
  $('#newPost').addEventListener('click', () => $('#postModal').classList.add('show'));
  $('.modal-close').addEventListener('click', () => $('#postModal').classList.remove('show'));
  $('#publishPost').addEventListener('click', () => { const text = $('textarea').value.trim(); $('#postModal').classList.remove('show'); $('textarea').value = ''; toast('Posted to Community', text ? 'Your idea is now live for fellow learners.' : 'Your post has been saved.', '◎'); });
  $('.mobile-menu').addEventListener('click', () => $('.sidebar').classList.toggle('open'));
  document.addEventListener('mousemove', e => { const glow = $('.cursor-glow'); if (!glow) return; glow.style.transform = `translate(${e.clientX - 130}px,${e.clientY - 130}px)`; });
})();
