/* VE LORA v56: beginner clarity, lesson summaries, progress and founder process journal. */
(()=>{
  'use strict';
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const terms={
    blockchain:'A shared record of transactions maintained under network rules rather than by one editable spreadsheet.',
    bitcoin:'A scarce digital asset and payment network whose transactions are verified under Bitcoin consensus rules.',
    cryptocurrency:'A digital asset that uses cryptography and network rules to record ownership or transfers.',
    wallet:'Software or hardware that manages keys and creates signatures. It does not physically store coins.',
    'private key':'A secret number that authorizes signatures. Anyone who obtains it may control the associated assets.',
    'seed phrase':'A human-readable backup that can recreate wallet keys. It must never be shared or entered into untrusted sites.',
    token:'A digital asset represented by rules on an existing blockchain or protocol.',
    stablecoin:'A token designed to track another asset, commonly a currency. Stability depends on reserves, design and counterparties.',
    exchange:'A marketplace that matches buyers and sellers. A centralized exchange also holds customer funds and account records.',
    liquidity:'How easily an asset can be traded near the quoted price without moving the market substantially.',
    volatility:'The size and speed of price changes. Higher volatility means a wider range of plausible outcomes.',
    marketcap:'Price multiplied by circulating supply. It is not the amount of cash deposited into an asset.',
    'market cap':'Price multiplied by circulating supply. It is not the amount of cash deposited into an asset.',
    volume:'The reported amount traded during a period. Volume shows participation, not future direction.',
    slippage:'The difference between the expected price and the average price actually received during execution.',
    spread:'The gap between the best available buying price and selling price.',
    leverage:'Borrowed exposure that magnifies both gains and losses and may lead to liquidation.',
    liquidation:'Forced closure of a leveraged position when collateral no longer satisfies required protection.',
    'support':'An observed area where lower prices previously attracted demand. It is a reference zone, not a guaranteed floor.',
    'resistance':'An observed area where higher prices previously attracted selling. It is a reference zone, not a guaranteed ceiling.',
    candlestick:'A chart mark showing open, high, low and close for one chosen time interval.',
    consensus:'The rules and process a network uses to agree on valid transactions and accepted history.',
    staking:'Committing eligible assets to a proof-of-stake process or service. Rewards and risks depend on the exact arrangement.',
    mining:'Using computing work to compete in proof-of-work block production and network security.',
    defi:'Financial applications built with smart contracts. They add contract, liquidity, oracle and governance risks.',
    'smart contract':'Code deployed to a blockchain that executes published instructions when called.',
    gas:'A unit used to price computational work and transaction execution on some blockchains.',
    nft:'A token whose identifier represents a distinct on-chain item or record; ownership does not automatically grant every legal right.',
    hodl:'Crypto slang for holding an asset through price changes. It is not a risk-management plan by itself.'
  };
  const normalize=s=>String(s||'').toLowerCase();
  const foundTerms=text=>Object.entries(terms).filter(([term])=>normalize(text).includes(term)).filter(([term],i,a)=>a.findIndex(([x])=>terms[x]===terms[term])===i).slice(0,8);

  window.vl56Define=term=>{
    const definition=terms[term];if(!definition)return;
    document.querySelector('.vl56-definition')?.remove();
    document.body.insertAdjacentHTML('beforeend',`<div class="vl56-definition" role="dialog" aria-modal="true"><section><button onclick="this.closest('.vl56-definition').remove()">×</button><small>CRYPTO GLOSSARY</small><h2>${esc(term.replace(/^./,x=>x.toUpperCase()))}</h2><p>${esc(definition)}</p><footer>Ask four questions: What does it do? Who controls it? What can fail? How can I verify it?</footer></section></div>`);
  };

  function lesson(){
    const body=document.querySelector('.lesson-body');if(!body||body.dataset.vl56)return;body.dataset.vl56='1';
    const lessonState=typeof currentLesson!=='undefined'?currentLesson:null,level=lessonState&&typeof curriculum!=='undefined'?curriculum[lessonState.levelId]:null,item=level?.lessons?.[lessonState.lessonIdx];
    if(!item)return;
    const paragraphs=[...body.querySelectorAll('p')].map(x=>x.textContent.trim()).filter(x=>x.length>50),sentence=(paragraphs[0]||item.content||`This lesson explains ${item.title}.`).split(/(?<=[.!?])\s+/)[0],matches=foundTerms(`${item.title} ${body.textContent}`),completed=level.lessons.filter(x=>x.status==='completed').length,percent=Math.round(completed/level.lessons.length*100);
    body.insertAdjacentHTML('afterbegin',`<section class="vl56-lesson-progress"><div><span>YOUR POSITION</span><b>Lesson ${lessonState.lessonIdx+1} of ${level.lessons.length}</b></div><div role="progressbar" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100"><i style="width:${percent}%"></i></div><em>${percent}% pathway complete</em></section>`);
    const firstHeading=body.querySelector('h2');
    firstHeading?.insertAdjacentHTML('beforebegin',`<section class="vl56-summary"><header><span>60-SECOND SUMMARY</span><h2>Before you continue</h2></header><div><article><small>IN ONE SENTENCE</small><p>${esc(sentence)}</p></article><article><small>REMEMBER</small><p>Explain <b>${esc(item.title)}</b> in your own words, identify what evidence verifies it, and name at least one limitation or failure condition.</p></article><article><small>COMMON MISTAKE</small><p>Treating one definition, example or market outcome as a guarantee. Crypto concepts must be applied with context, verification and risk awareness.</p></article></div></section>${matches.length?`<section class="vl56-terms"><header><div><span>PLAIN-LANGUAGE GLOSSARY</span><h2>Difficult words in this lesson</h2></div><small>Tap any term</small></header><div>${matches.map(([term])=>`<button onclick="vl56Define('${term}')"><b>${esc(term)}</b><span>${esc(terms[term])}</span></button>`).join('')}</div></section>`:''}`);
  }

  function dashboard(){
    const page=document.querySelector('.vl2-page'),hero=page?.querySelector('.vl2-hero');if(!hero||page.querySelector('.vl56-dashboard-progress'))return;
    const state=window.vlDashboardState||{},done=Number(state.completed||0),total=Number(state.total||204),percent=total?Math.round(done/total*100):0,courses=typeof curriculum!=='undefined'?Object.values(curriculum):[],active=courses.find(x=>x.lessons?.some(l=>['current','available'].includes(l.status)))||courses[0];
    hero.insertAdjacentHTML('afterend',`<section class="vl56-dashboard-progress"><div class="vl56-progress-ring" style="--p:${percent}"><b>${percent}%</b></div><div><small>YOUR COMPLETE LEARNING JOURNEY</small><h2>${done===0?'Your progress begins here.':`${done} lessons completed—and saved.`}</h2><p>${total-done} lessons remain across your Academy pathways. Continue at your pace; consistency matters more than rushing.</p></div><dl><div><dt>${done}</dt><dd>Completed</dd></div><div><dt>${total-done}</dt><dd>Remaining</dd></div><div><dt>${esc(active?.title||'Crypto Basics')}</dt><dd>Continue next</dd></div></dl></section>`);
  }

  function simulator(){
    const root=document.querySelector('.vlex');if(!root||root.dataset.vl56)return;root.dataset.vl56='1';
    const eyebrow=root.querySelector('.vlex-hero .vl2-eyebrow'),title=root.querySelector('.vlex-hero h1'),copy=root.querySelector('.vlex-hero p');
    if(eyebrow)eyebrow.textContent='DEMO TRADING · VIRTUAL MONEY ONLY';
    if(title)title.innerHTML='Practise trading. <span>Risk nothing real.</span>';
    if(copy)copy.textContent='Every learner receives the same virtual starting balance. No deposit, wallet connection or real order is involved.';
    root.querySelector('.vlex-hero')?.insertAdjacentHTML('afterend','<section class="vl56-demo-notice"><i>V</i><div><b>This is a practice account</b><p>The balance and positions are simulations. Prices are live references, but gains and losses cannot be withdrawn and no real money is used.</p></div><span>EQUAL STARTING BALANCE</span></section>');
  }

  const journalEntries=[
    {asset:'BTC',kind:'PLANNED EXAMPLE',title:'Trend pullback with defined invalidation',context:'Price is above the 20- and 50-candle averages, then returns toward the faster average while volume contracts.',entry:'Wait for evidence that the pullback is stabilising; never enter merely because price became cheaper.',risk:'Risk a fixed small fraction of virtual capital. The idea is invalid below the recent structural low.',exit:'Reduce exposure at the planned objective or exit when the invalidation condition occurs—whichever comes first.',review:'A good process can still lose. Grade whether the plan was followed, not whether one outcome was profitable.'},
    {asset:'ETH',kind:'NO-TRADE EXAMPLE',title:'Strong story, weak evidence',context:'Social discussion is optimistic, but price is sideways, volume is below baseline and the invalidation point is unclear.',entry:'No entry. Unclear evidence is itself useful information.',risk:'Capital remains untouched. Missing a move is less damaging than taking an undefined risk.',exit:'There is no position to exit. Set conditions that would justify reviewing the idea again.',review:'Passing is an active decision. The journal records why patience protected the process.'},
    {asset:'SOL',kind:'LOSS REVIEW EXAMPLE',title:'Breakout that failed',context:'Price moved above a recent high with expanded volume, but quickly closed back inside the prior range.',entry:'A virtual position was considered only after the close above resistance, not during the initial spike.',risk:'The invalidation was the return and acceptance below the breakout area; the simulated position closed there.',exit:'The predefined loss was accepted without moving the stop farther away.',review:'The evidence supported a test, not certainty. The controlled loss preserved capital and produced a reviewable lesson.'}
  ];
  window.renderFounderJournal=()=>{
    if(typeof currentView!=='undefined')currentView='journal';
    document.querySelectorAll('.nav-item,.nav-child').forEach(x=>x.classList.remove('active'));document.querySelector('[data-view="journal"]')?.classList.add('active');
    document.getElementById('content-area').innerHTML=`<div class="vl2-page vl56-journal"><header><div><small>VE LORA FOUNDER’S PROCESS JOURNAL</small><h1>Show the reasoning—not just the result.</h1><p>Transparent educational walkthroughs of market analysis, risk and review. These are simulated examples, not personal trade claims, signals or profit promises.</p></div><button onclick="navigateTo('simulator')">Open Demo Trading →</button></header><section class="vl56-principles">${[['01','Evidence before opinion'],['02','Invalidation before entry'],['03','Position size before profit target'],['04','Review process before outcome']].map(x=>`<article><i>${x[0]}</i><b>${x[1]}</b></article>`).join('')}</section><main>${journalEntries.map(x=>`<article><header><span>${x.kind}</span><i>${x.asset}</i><h2>${x.title}</h2></header><div>${[['Market context',x.context],['Entry thinking',x.entry],['Risk and invalidation',x.risk],['Exit thinking',x.exit],['Post-decision review',x.review]].map((v,i)=>`<section><i>${i+1}</i><div><b>${v[0]}</b><p>${v[1]}</p></div></section>`).join('')}</div></article>`).join('')}</main><footer><h2>The founder standard</h2><p>Future real sessions should include the timestamp, data source, original thesis, invalidation, virtual position size and unedited outcome—including losses and decisions not to trade.</p></footer></div>`;
  };

  function nav(){const market=document.querySelector('.nav-item[data-view="market"]');if(market&&!document.querySelector('[data-view="journal"]'))market.insertAdjacentHTML('afterend','<div class="nav-item vl56-journal-nav" data-view="journal" onclick="renderFounderJournal()"><span class="vl56-journal-icon">◇</span><span>Founder’s Journal</span></div>')}
  function enhance(){nav();lesson();dashboard();simulator()}
  new MutationObserver(()=>requestAnimationFrame(enhance)).observe(document.getElementById('content-area'),{childList:true,subtree:true});
  document.addEventListener('DOMContentLoaded',enhance);
})();
