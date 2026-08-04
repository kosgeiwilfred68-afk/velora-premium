/* VE LORA v55: live candle-derived, beginner-first market interpretation. */
(()=>{
  'use strict';
  const money=n=>Number(n).toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:Number(n)>1000?2:4});
  const pct=n=>`${Number(n)>=0?'+':''}${Number(n).toFixed(2)}%`;
  const explain=()=>{
    const root=document.querySelector('.vl31'),a=window.vl31Analysis;
    if(!root||!a||root.querySelector('.vl55'))return;
    const distanceSupport=(a.lastClose/a.support-1)*100,distanceResistance=(a.resistance/a.lastClose-1)*100;
    const trendCopy=a.trend==='uptrend structure'
      ?`Price is above both the 20-candle and 50-candle averages, and the faster average is above the slower one. On this ${a.frame} view, recent prices have generally been accepted higher.`
      :a.trend==='downtrend structure'
      ?`Price is below both the 20-candle and 50-candle averages, and the faster average is below the slower one. On this ${a.frame} view, recent prices have generally been accepted lower.`
      :`Price and its 20- and 50-candle averages are not cleanly aligned. That usually describes consolidation or a transition where direction is less clear.`;
    const volatility=a.atrPct>=2?'high':a.atrPct>=.8?'moderate':'relatively low';
    const wick=a.upperWick>a.lowerWick*1.5?'The longer upper wick shows rejection from higher prices during the latest candle.':a.lowerWick>a.upperWick*1.5?'The longer lower wick shows buyers responded after lower prices were tested.':'The latest candle has comparatively balanced upper and lower rejection.';
    const cards=[
      ['01','Trend structure',a.trend,trendCopy,`20-candle average ${money(a.sma20)} · 50-candle average ${money(a.sma50)}`],
      ['02','Momentum','Latest five candles '+pct(a.recent5),`${a.momentum}. Momentum measures the speed of the move; it does not prove the move will continue.`,`Previous five-candle move ${pct(a.prev5)}`],
      ['03','Volume participation',`${a.volumeRatio.toFixed(2)}× recent baseline`,a.volumeRatio>1.25?'Volume expanded. More activity participated in the recent move, which makes it more meaningful—but not automatically bullish.':a.volumeRatio<.75?'Volume contracted. Fewer units participated, so be careful about treating the move as strongly confirmed.':'Volume is near its recent baseline. Participation has neither expanded nor contracted dramatically.','Latest 5 candles compared with preceding 20'],
      ['04','Volatility',`${volatility} · ${a.atrPct.toFixed(2)}% ATR`,`A typical recent candle has moved about ${a.atrPct.toFixed(2)}% of price from true high to low. Higher volatility means wider normal movement and greater uncertainty—not greater opportunity by itself.`,'14-candle Average True Range'],
      ['05','Nearby structure',`${money(a.support)} — ${money(a.resistance)}`,`The lowest low of the latest 20 candles is ${distanceSupport.toFixed(2)}% below price. The highest high is ${distanceResistance.toFixed(2)}% above. These are observed reference zones, not guaranteed floors or ceilings.`,'Rolling 20-candle low and high'],
      ['06','Latest candle',`${a.bodyPct.toFixed(0)}% body`,`${wick} A large body means most of the candle’s range remained in the close; long wicks show stronger intraperiod rejection.`,'Read together with trend and volume']
    ];
    const section=document.createElement('section');section.className='vl31-panel vl55';section.innerHTML=`<header class="vl55-head"><div><div class="vl31-label">LIVE CHART INTERPRETATION</div><h2>What this ${a.symbol} chart is saying</h2><p>Every observation below is calculated from the live ${a.frame} candles currently displayed. Change the asset or timeframe and the explanation recalculates.</p></div><span>EDUCATIONAL · NOT A SIGNAL</span></header><div class="vl55-summary"><strong>${pct(a.periodChange)}</strong><div><b>Visible-period change</b><p>From the first displayed candle to the latest close. This is different from the separate 24-hour statistic.</p></div></div><div class="vl55-cards">${cards.map(x=>`<article><i>${x[0]}</i><div><small>${x[1]}</small><h3>${x[2]}</h3><p>${x[3]}</p><em>${x[4]}</em></div></article>`).join('')}</div><div class="vl55-roadmap"><div><span>BEGINNER READING ORDER</span><h3>Read evidence in layers.</h3><p>Do not start by guessing whether price goes up or down. Start by describing what is observable.</p></div><ol><li><b>Location</b><span>Where is price relative to recent averages and the 20-candle range?</span></li><li><b>Direction</b><span>Are highs, lows and averages broadly rising, falling or mixing?</span></li><li><b>Participation</b><span>Did volume expand or shrink while price moved?</span></li><li><b>Uncertainty</b><span>How large are normal candle ranges, and where would your reading be invalid?</span></li></ol></div><footer><b>What the chart cannot tell you:</b> it cannot guarantee the next candle, reveal every participant’s motive, or replace news, liquidity, risk limits and independent research.</footer>`;
    root.querySelector('.vl31-layout')?.insertAdjacentElement('afterend',section);
  };
  new MutationObserver(()=>requestAnimationFrame(explain)).observe(document.getElementById('content-area'),{childList:true,subtree:true});
  document.addEventListener('DOMContentLoaded',explain);
})();
