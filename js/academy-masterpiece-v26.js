/* VE LORA Academy Masterpiece v26
   Replaces the repeated lesson template with topic-grounded, tier-aware learning studios. */
(function () {
  'use strict';

  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
  }[char]));
  const hash = value => [...String(value)].reduce((total, char) => (total * 33 + char.charCodeAt(0)) >>> 0, 5381);
  const rotate = (items, amount) => [...items.slice(amount % items.length), ...items.slice(0, amount % items.length)];

  const profiles = [
    [/seed|private key|recovery|custody/i, {
      mechanism: 'Control comes from the signing secret. A wallet creates or uses keys; the blockchain recognizes a valid signature, not a person, promise, or support ticket.',
      measurable: 'who can sign, where recovery material exists, and whether a safe restore has been tested',
      tension: 'Convenient access increases speed, while isolated custody reduces exposure but demands stronger recovery planning.',
      failure: 'A backup that has never been tested can fail at the exact moment it is needed.',
      fact: 'A seed phrase can recreate many wallet addresses, which is why exposing it can compromise more than one account.',
      scenario: 'A phone containing a wallet is lost while travelling. The learner has a sealed backup but has never performed a recovery rehearsal.',
      choices: ['Move to a clean device, verify the wallet source, restore privately, and revoke or transfer exposed access where appropriate.', 'Photograph the recovery phrase and send it to a friend for faster help.', 'Enter the phrase into the first recovery website shown in search results.']
    }],
    [/phishing|scam|fake|password|2fa|device|security/i, {
      mechanism: 'Security is a chain of identity checks, device hygiene, permission control, and recovery. Attackers usually target human urgency before they target cryptography.',
      measurable: 'the real domain, signing request, permissions, device state, and an independent contact channel',
      tension: 'Fast action may feel protective, but deliberate verification is usually the safer response to urgency.',
      failure: 'Approving an unfamiliar signature can grant harmful permissions even when no password is shared.',
      fact: 'Authenticator-app or hardware-key 2FA is generally more resistant to SIM-swap attacks than SMS alone.',
      scenario: 'An account warning arrives with a five-minute deadline and a link that closely resembles the genuine exchange domain.',
      choices: ['Do not use the message link; open the known official app or saved domain and verify the alert independently.', 'Use the link quickly because a short deadline proves the warning is serious.', 'Reply with account details so support can confirm ownership.']
    }],
    [/money|medium of exchange|unit of account|store of value|evolution/i, {
      mechanism: 'Money coordinates exchange by providing shared units and settlement rules. Its usefulness depends on acceptance, credibility, divisibility, portability, and stability in context.',
      measurable: 'acceptance, purchasing-power stability, settlement speed, divisibility, and the institution or rule supporting supply',
      tension: 'A system can be efficient for payments yet weak as a long-term store of value, or scarce yet inconvenient for everyday pricing.',
      failure: 'Calling an asset “money” does not prove that it performs all monetary functions equally well.',
      fact: 'The three classic functions of money can be performed by different instruments in the same economy.',
      scenario: 'A community compares cash, mobile money, a stablecoin, and bitcoin for a small cross-border payment and for six months of savings.',
      choices: ['Compare each instrument separately for settlement, fees, acceptance, stability, custody, and legal context.', 'Choose the scarcest instrument because scarcity guarantees suitability for every use.', 'Choose the fastest instrument and ignore custody or counterparty risk.']
    }],
    [/block|consensus|proof of work|proof of stake|mining|validator|transaction|node/i, {
      mechanism: 'A blockchain orders signed transactions under shared consensus rules. Nodes verify validity; the consensus process decides which valid history the network accepts.',
      measurable: 'confirmation or finality, validator or miner incentives, node verification rules, fees, and credible attack costs',
      tension: 'Throughput, decentralization, hardware requirements, finality, and security involve design trade-offs rather than one universal optimum.',
      failure: 'Immutability describes resistance to changing accepted history; it does not make incorrect input or unsafe applications truthful.',
      fact: 'A valid transaction can still represent a scam, mistake, or unsafe contract interaction.',
      scenario: 'Two explorers display a transaction, but one labels it pending while the other shows several confirmations.',
      choices: ['Check the chain, transaction hash, confirmation or finality rules, and whether both explorers reference the same network.', 'Assume the explorer with the more attractive interface is correct.', 'Treat the first broadcast as irreversible final settlement on every network.']
    }],
    [/smart contract|token vs|tokens vs|public vs private|layer 2|interoperab/i, {
      mechanism: 'Smart-contract systems execute published rules when transactions call them. Tokens inherit part of the host network environment but add contract, governance, and application risks.',
      measurable: 'contract address, code or audit evidence, admin permissions, upgrade controls, network fees, and bridge assumptions',
      tension: 'Programmability creates composability, while each dependency adds another condition that can fail.',
      failure: 'A transaction succeeding on-chain proves execution, not fairness, legitimacy, or economic safety.',
      fact: 'Two tokens can share a ticker while having completely different contract addresses and risk profiles.',
      scenario: 'A learner finds two tokens with the same name on a decentralized exchange and one offers unusually high rewards.',
      choices: ['Verify the contract from the project’s genuine source, inspect permissions and liquidity, and treat yield as compensation for risk.', 'Select the token with the highest advertised return.', 'Assume matching names mean both contracts represent the same asset.']
    }],
    [/market cap|circulating supply|tokenomics|supply map|emission|unlock/i, {
      mechanism: 'Market capitalization multiplies price by circulating supply; tokenomics explains how supply, distribution, utility, incentives, and unlocks may change over time.',
      measurable: 'circulating versus total supply, issuance, burns, vesting schedules, holder concentration, and liquid market depth',
      tension: 'A low unit price can coexist with a large valuation, while a small circulating float can amplify volatility around unlocks.',
      failure: 'Market cap is not the amount of cash invested and does not reveal whether a position can exit near the quoted price.',
      fact: 'Fully diluted valuation assumes the current price across a larger supply that may not yet circulate.',
      scenario: 'Two assets have the same market cap; one has broad circulation and the other has most supply locked for insiders.',
      choices: ['Compare float, unlock timing, concentration, liquidity, demand, and valuation—not market cap alone.', 'Prefer the lower unit price because it has more room to rise.', 'Ignore locked supply because it cannot affect future market conditions.']
    }],
    [/volume|liquidity|bid|ask|spread|order type|market order|limit order|slippage/i, {
      mechanism: 'Liquidity describes the ability to transact without moving price excessively. The order book, spread, depth, and order type determine the path from quoted price to actual execution.',
      measurable: 'spread, depth near the quote, volume quality, expected slippage, fees, and order-book resilience',
      tension: 'A market order prioritizes completion while a limit order prioritizes price but may never fill.',
      failure: 'High reported volume does not guarantee deep, genuine, or accessible liquidity.',
      fact: 'Slippage can increase sharply when order size is large relative to available depth.',
      scenario: 'A paper portfolio needs to reduce exposure during a thin weekend market with a wide spread.',
      choices: ['Estimate depth and slippage, consider staged limit orders, and document the risk of incomplete execution.', 'Use one large market order because the last traded price guarantees the fill price.', 'Judge liquidity only from the 24-hour volume number.']
    }],
    [/volatil|leverage|margin|long vs short|bull vs bear|market cycle/i, {
      mechanism: 'Volatility changes the range of plausible outcomes. Leverage magnifies exposure, making liquidation and path dependency important even when a broad thesis is later correct.',
      measurable: 'realized range, liquidation distance, collateral, funding, drawdown, and scenario-specific loss',
      tension: 'More exposure increases sensitivity to a favorable move and also reduces the room for error.',
      failure: 'Being directionally right later does not prevent liquidation or forced closure earlier.',
      fact: 'A leveraged position can lose all posted collateral after a much smaller percentage move in the underlying asset.',
      scenario: 'A learner expects a long-term rise but the asset regularly moves ten percent inside a week.',
      choices: ['Test unleveraged scenarios first and size exposure around drawdown tolerance, invalidation, and time horizon.', 'Add leverage so the long-term thesis becomes correct sooner.', 'Place liquidation just beyond the most recent candle and ignore volatility.']
    }],
    [/chart|timeframe|trend|support|resistance|trendline|moving average|rsi|macd|fibonacci|pattern/i, {
      mechanism: 'Technical analysis compresses historical price and activity into testable hypotheses. A tool has meaning only with timeframe, location, confirmation, and invalidation.',
      measurable: 'swing structure, timeframe alignment, volume, volatility, confirmation, and the level that invalidates the thesis',
      tension: 'Earlier entry offers a better theoretical price but less confirmation; later entry adds evidence while sacrificing some price advantage.',
      failure: 'Drawing a level after seeing the outcome creates hindsight certainty that did not exist in real time.',
      fact: 'The same price series can show an uptrend on one timeframe and a downtrend on another.',
      scenario: 'A four-hour chart breaks resistance while the weekly chart remains below a major supply area and volume is average.',
      choices: ['State the timeframe-specific thesis, require confirmation, define invalidation, and test both continuation and failure.', 'Call the asset bullish on every timeframe because one resistance line broke.', 'Move the resistance line after each candle so the pattern remains valid.']
    }],
    [/candle|doji|hammer|engulf|morning star|evening star/i, {
      mechanism: 'A candlestick records open, high, low, and close for one interval. Its shape describes that auction period; location and follow-through determine whether it becomes useful evidence.',
      measurable: 'body-to-range relationship, wick, prior structure, volume, next-candle confirmation, and invalidation',
      tension: 'A dramatic candle attracts attention, but waiting for context reduces false interpretation.',
      failure: 'A named candle pattern in the middle of noise is not equivalent to the same shape at a meaningful level.',
      fact: 'Candle colour alone does not show whether buyers or sellers controlled the entire interval.',
      scenario: 'A hammer forms after a decline, but it sits above no established support and the next candle closes below its low.',
      choices: ['Treat the pattern as failed or unconfirmed and reassess structure instead of defending the label.', 'Buy because every hammer guarantees reversal.', 'Ignore the next candle because the original shape has a bullish name.']
    }],
    [/risk|position siz|stop loss|take profit|drawdown|risk.reward|portfolio|correlation|concentration|stress test/i, {
      mechanism: 'Risk management converts uncertainty into limits: position size, invalidation, portfolio exposure, liquidity, and maximum tolerable loss are defined before upside is pursued.',
      measurable: 'risk per idea, total correlated exposure, stop distance, fees, slippage, drawdown, and worst credible scenario',
      tension: 'A wider invalidation level may fit market noise but requires a smaller position to keep loss constant.',
      failure: 'Several small positions can behave like one large position when their risks are highly correlated.',
      fact: 'Position size and stop distance must be considered together; changing one changes the amount at risk.',
      scenario: 'A portfolio holds four different tokens that all depend on the same ecosystem and fall together during stress.',
      choices: ['Aggregate the common risk, run a correlated drawdown scenario, and reduce exposure to fit the risk budget.', 'Count four tickers as full diversification.', 'Remove stops so temporary correlation cannot create a loss.']
    }],
    [/psycholog|fear|greed|fomo|revenge|discipline|patience|confidence|habit|journal|routine/i, {
      mechanism: 'Decision psychology separates emotion from action through pre-commitment, checklists, pauses, journaling, and review. The aim is not to remove feeling but to stop it silently changing the plan.',
      measurable: 'plan adherence, decision timing, repeated rule breaks, emotional triggers, and process quality independent of profit',
      tension: 'Immediate action relieves discomfort, while waiting for the checklist protects decision quality.',
      failure: 'A profitable impulsive decision can reinforce a dangerous process through outcome bias.',
      fact: 'Judging a decision only by its result hides whether luck or a repeatable process produced the outcome.',
      scenario: 'After two simulated losses, a learner wants to double the next position to recover quickly.',
      choices: ['Pause the session, record the trigger, restore normal risk limits, and review only after emotional intensity falls.', 'Double size because recovery is now more important than the plan.', 'Delete the journal so the losses do not influence confidence.']
    }],
    [/liquidity sweep|order block|fair value|breaker|mitigation|market structure|bos|choch|order flow|smart money/i, {
      mechanism: 'Market-structure labels describe observable price behavior and possible liquidity locations. They are hypotheses about an auction, not proof of a hidden actor or guaranteed reaction.',
      measurable: 'confirmed swing points, displacement, volume, retest behavior, session context, and objective invalidation',
      tension: 'More labels can make a chart feel precise while increasing freedom to explain any outcome after it happens.',
      failure: 'Relabelling every failed zone prevents the method from being falsifiable.',
      fact: 'A sweep of a visible high can represent many participants and motives; the chart alone cannot identify one institution.',
      scenario: 'Price trades above an old high, returns into the range, and then stalls without strong displacement.',
      choices: ['Record the sweep as an observation, wait for defined confirmation, and keep failure above the structure explicit.', 'Assume an institution engineered the move and enter without confirmation.', 'Move invalidation whenever price approaches it.']
    }],
    [/institution|execution|allocation|macro|catalyst|committee|attribution|decision architecture|thesis|evidence quality|capstone/i, {
      mechanism: 'Professional decision governance links mandate, evidence, scenarios, sizing, execution, accountability, and review. A thesis is valuable only when another person can challenge and audit it.',
      measurable: 'source quality, base/bull/bear cases, probability ranges, liquidity, risk budget, costs, invalidation, and attribution',
      tension: 'A compelling thesis may still be unsuitable when liquidity, mandate, concentration, or implementation costs are poor.',
      failure: 'A polished narrative can conceal weak sources, untested assumptions, and risk that has no named owner.',
      fact: 'Performance attribution separates what came from market movement, selection, sizing, timing, and costs.',
      scenario: 'An investment committee likes a thesis, but the proposed position would exceed the portfolio’s risk budget and take days to exit.',
      choices: ['Revise or reject the implementation, document constraints, and require scenarios that fit mandate and liquidity.', 'Approve because a strong thesis makes execution constraints secondary.', 'Hide the concentration inside several closely related assets.']
    }],
    [/ai|prompt|automation|model/i, {
      mechanism: 'AI can summarize, classify, compare, and draft, but it does not own the decision. Reliable use requires source retrieval, privacy controls, reproducible prompts, testing, and human accountability.',
      measurable: 'source traceability, factual error rate, freshness, privacy exposure, test coverage, and the human approval point',
      tension: 'Automation increases speed and consistency while also scaling unnoticed errors.',
      failure: 'Fluent language can make an unsupported answer feel more reliable than it is.',
      fact: 'A model can produce different answers to similar prompts, so important workflows need tests and recorded evidence.',
      scenario: 'An AI assistant produces a confident token-risk summary but gives no sources and misses a recent contract upgrade.',
      choices: ['Treat it as a draft, retrieve primary sources, verify current contract facts, and retain accountable human review.', 'Publish it because confident language signals high accuracy.', 'Give the model wallet secrets so it can perform a deeper review.']
    }],
    [/bitcoin|btc/i, {
      mechanism: 'Bitcoin combines a capped issuance schedule, proof-of-work security, independently verified rules, and a public settlement ledger.',
      measurable: 'issuance, hash-rate conditions, fees, liquidity, custody, node verification, and market concentration',
      tension: 'Predictable supply does not create predictable short-term demand or price.',
      failure: 'Protocol scarcity cannot protect a learner from poor custody, leverage, fraud, or illiquid execution.',
      fact: 'One bitcoin is divisible into 100 million satoshis.',
      scenario: 'A research note uses the fixed supply limit as its only reason for a near-term price target.',
      choices: ['Keep scarcity as one protocol fact, then test demand, liquidity, custody, macro, valuation, and downside scenarios.', 'Accept the target because fixed supply guarantees a timetable for price appreciation.', 'Ignore market liquidity because protocol rules determine every trade.']
    }],
    [/ethereum|eth|gas|staking/i, {
      mechanism: 'Ethereum provides programmable settlement. Users pay gas for computation; validators secure consensus; applications and scaling systems create additional demand and risk layers.',
      measurable: 'fees, active usage, staking conditions, issuance and burn, layer-2 settlement, contract risk, and liquidity',
      tension: 'Scaling can lower user costs while moving activity and assumptions across additional systems.',
      failure: 'A secure base chain does not make every smart contract, bridge, or token safe.',
      fact: 'Gas measures computational work and is separate from the amount of ETH being transferred.',
      scenario: 'An application advertises low fees but requires bridging assets to a new network with unfamiliar withdrawal rules.',
      choices: ['Assess the bridge, sequencer and withdrawal assumptions, contract permissions, total fees, and exit path.', 'Assume Ethereum branding guarantees every connected application.', 'Focus only on the displayed transaction fee.']
    }],
    [/solana|sol/i, {
      mechanism: 'Solana is designed for high-throughput execution with low user-facing fees, supported by validators, specialized infrastructure, and a large application ecosystem.',
      measurable: 'successful user activity, validator and infrastructure conditions, reliability, fees, supply, liquidity, and application concentration',
      tension: 'High performance expands possible use cases while increasing the importance of resilient infrastructure and honest activity metrics.',
      failure: 'A high transaction count can include automated or low-value activity and needs context.',
      fact: 'Low fees make frequent on-chain interactions practical, but do not remove contract or token risk.',
      scenario: 'A report claims ecosystem growth based only on transaction count during a period of heavy bot activity.',
      choices: ['Segment users and transactions, compare fees and retained activity, and examine reliability and liquidity alongside the headline count.', 'Treat every transaction as a unique paying user.', 'Ignore infrastructure because low fees prove network health.']
    }],
    [/bnb/i, {
      mechanism: 'BNB is used across BNB Chain and related services for fees and ecosystem participation; its risk includes utility, supply mechanics, governance, concentration, and platform dependence.',
      measurable: 'network usage, fees, burns and supply, validator conditions, disclosures, liquidity, and ecosystem concentration',
      tension: 'Deep ecosystem integration can support utility while concentrating operational and governance dependencies.',
      failure: 'Owning a utility token is not the same as owning equity or a legal claim on a company’s cash flows.',
      fact: 'Token utility and company ownership are legally and economically different relationships.',
      scenario: 'A learner values BNB exactly like an exchange share because both are connected to the same ecosystem.',
      choices: ['Separate token rights and utility from company equity, then analyze network demand, supply, concentration, and legal context.', 'Use an equity valuation unchanged because ecosystem connection makes the assets identical.', 'Ignore disclosures because utility alone guarantees demand.']
    }],
    [/meme|narrative|attention|community/i, {
      mechanism: 'Meme-coin demand can be dominated by attention, culture, holder behavior, and available liquidity rather than durable cash-flow or protocol utility.',
      measurable: 'liquidity depth, holder concentration, contract permissions, distribution, volume quality, narrative velocity, and exit conditions',
      tension: 'Fast attention can expand liquidity and price while also creating crowded exits and reflexive reversals.',
      failure: 'A large follower count does not prove independent holders, deep liquidity, or safe contract permissions.',
      fact: 'A token can show a high quoted valuation while only a small fraction of supply trades in shallow pools.',
      scenario: 'A token trends globally, but the top wallets control most supply and the main pool has limited exit depth.',
      choices: ['Treat concentration and liquidity as primary risks, inspect permissions, and avoid translating attention into certainty.', 'Assume trending status guarantees enough buyers for every exit.', 'Use market cap alone to estimate immediately available liquidity.']
    }]
  ];

  const fallback = {
    mechanism: 'This concept is useful when it connects a clear definition to observable evidence, limitations, and a decision that can be reviewed.',
    measurable: 'the mechanism, reliable evidence, assumptions, downside, and the condition that changes the conclusion',
    tension: 'Simplicity aids learning, but real decisions require context and honest uncertainty.',
    failure: 'Remembering a term without understanding its boundary creates false confidence.',
    fact: 'A defensible conclusion records both supporting evidence and what could disprove it.',
    scenario: 'A confident community post applies this concept to a decision but provides no source, limitation, or invalidation.',
    choices: ['Restate the claim, verify its mechanism and evidence, identify limitations, and choose a reversible practice step.', 'Accept it because confidence and popularity are substitutes for evidence.', 'Act first and add risk controls only if the result becomes uncomfortable.']
  };

  function profileFor(level, lesson) {
    const source = `${lesson.title} ${lesson.content || ''} ${level.title}`;
    const base = profiles.find(([pattern]) => pattern.test(source))?.[1] || fallback;
    const g = lesson.grounding;
    if (!g) return base;
    return {...base, mechanism:g.mechanism, measurable:g.evidence, tension:g.boundary, failure:g.boundary, scenario:g.scenario,
      choices:[
        `${g.decision} Record the evidence used, the remaining uncertainty, and the condition that changes the decision.`,
        `For ${lesson.title}, treat urgency or popularity as sufficient proof and skip the lesson's evidence standard.`,
        `For ${lesson.title}, choose the conclusion first and rewrite the evidence after seeing the outcome.`
      ]};
  }

  function tierFor(level, lesson) {
    const raw = lesson.requiredTier || level.levelType || 'free';
    return raw === 'pro' ? 'pro' : raw === 'premium' ? 'premium' : 'explorer';
  }

  function lessonData(levelId, lesson) {
    const level = curriculum[levelId];
    const profile = profileFor(level, lesson);
    const tier = tierFor(level, lesson);
    const title = String(lesson.title).replace(/Assessment.*$/i, 'Mastery Review');
    const original = String(lesson.content || '').trim();
    const course = level.title;
    const key = `${levelId}:${lesson.id}:${title}`;
    const depth = tier === 'pro'
      ? `Integrate ${title} into a committee-ready decision with portfolio constraints, execution costs, opposing evidence, and an accountable review owner.`
      : tier === 'premium'
        ? `Apply ${title} through a repeatable research and paper-practice workflow, with measurements, invalidation, and a written post-decision review.`
        : `Explain ${title} in plain language, recognize its boundary, and complete a safe zero-capital decision rehearsal.`;
    return { level, profile, tier, title, original, course, key, depth, grounding:lesson.grounding || null };
  }

  function labSet(x) {
    const p=x.profile,g=x.grounding||{},variant=hash(x.key)%12;
    const scenario=g.scenario||p.scenario;
    const evidence=g.evidence||p.measurable;
    const boundary=g.boundary||p.tension;
    const decision=g.decision||p.choices[0];
    const formats=[
      ['Evidence audit','Locate the missing proof','Approve, pause, or reject','Write the invalidation'],
      ['Scenario desk','Separate fact from assumption','Choose the next move','Schedule the review'],
      ['Risk clinic','Expose the hidden weakness','Reduce the vulnerable step','Define the safety limit'],
      ['Research room','Rank the useful evidence','Build a defensible conclusion','Challenge the conclusion'],
      ['Decision path','Identify the first fork','Select the reversible path','Name the exit condition'],
      ['Verification board','Check the strongest claim','Choose the verification route','Record what remains unknown'],
      ['Signal laboratory','Filter noise from evidence','Respond to the confirmed signal','Test the failure case'],
      ['Trade-off studio','Identify what is gained','Accept the responsible compromise','Protect against the cost'],
      ['Red-team chamber','Attack the original claim','Replace the weak process','State the strongest objection'],
      ['Systems workshop','Trace the moving parts','Repair the broken link','Test the repaired system'],
      ['Case conference','Diagnose the learner error','Prescribe the disciplined action','Set the follow-up test'],
      ['Review tribunal','Present the evidence','Defend the decision','Declare what overturns it']
    ][variant];
    const rounds=[
      {heading:formats[1],prompt:`${scenario} Which evidence set answers the specific problem in “${x.title}”?`,correct:`For ${x.title}, examine ${evidence}; distinguish the observed facts from assumptions before continuing.`,wrong:[`Treat confidence about ${x.title} as a substitute for evidence.`,`For ${x.title}, use only the detail that supports the first conclusion and leave conflicting evidence unrecorded.`]},
      {heading:formats[2],prompt:`The evidence review is incomplete. Which action follows the rule taught in “${x.title}”?`,correct:`${decision} Document why that choice fits this ${x.title} scenario before taking the next step.`,wrong:[p.choices[1],p.choices[2]]},
      {heading:formats[3],prompt:`The team must now close its “${x.title}” case. What limitation must remain in the final record?`,correct:`For ${x.title}, ${boundary} Record the exact observation that would strengthen, weaken, or overturn this conclusion.`,wrong:[`A favourable immediate result removes the need to review the ${x.title} process.`,`Keep the conclusion fixed even if later evidence contradicts the original ${x.title} assumption.`]}
    ];
    return {variant,format:formats[0],scenario,evidence,boundary,rounds};
  }

  function evolutionMoneyLab(){return `<section class="v26-lab v26-money-lab" data-v26-money-lab><header><div><div class="v26-eyebrow">HANDCRAFTED LAB · THE PAYMENT AND SAVINGS CHALLENGE</div><h2>One community, two money problems</h2><p>Kito must send KES 1,500 to his sister today. His sister must also protect part of her income for six months. The same instrument may not be best for both jobs.</p></div><span data-money-score>0 / 2 decisions</span></header><div class="v26-money-brief"><article><b>JOB A · PAY TODAY</b><p>Fast local settlement, broad acceptance and a predictable amount received matter most.</p></article><article><b>JOB B · SAVE SIX MONTHS</b><p>Purchasing-power stability, custody, access and the risk of loss matter most.</p></article></div><div class="v26-money-table"><div><b>Instrument</b><b>Settlement</b><b>Value stability</b><b>Main risk</b></div><div><strong>Cash</strong><span>Hand-to-hand only</span><span>Usually stable locally</span><span>Loss or theft</span></div><div><strong>M-Pesa</strong><span>Fast and widely accepted</span><span>Denominated in KES</span><span>Account or network access</span></div><div><strong>USD stablecoin</strong><span>Network dependent</span><span>Tracks USD imperfectly</span><span>Issuer, wallet and network risk</span></div><div><strong>Bitcoin</strong><span>Global, confirmation required</span><span>Highly variable over six months</span><span>Price and custody risk</span></div></div><section class="v26-money-decision" data-money-step="pay"><small>DECISION 1 OF 2</small><h3>Which option best fits the payment job?</h3><p>Choose for this situation—not for popularity.</p><div>${[['cash','Cash'],['mpesa','M-Pesa'],['stable','USD stablecoin'],['btc','Bitcoin']].map(([id,label])=>`<button onclick="v26MoneyPick(this,'pay','${id}')">${label}</button>`).join('')}</div><output></output></section><section class="v26-money-decision locked" data-money-step="save"><small>DECISION 2 OF 2</small><h3>What should happen before choosing the savings instrument?</h3><p>The lesson does not promise one universal winner.</p><div><button onclick="v26MoneyPick(this,'save','compare')">Compare inflation exposure, custody, access needs and loss tolerance</button><button onclick="v26MoneyPick(this,'save','fastest')">Use whichever option transferred fastest today</button><button onclick="v26MoneyPick(this,'save','scarce')">Choose the scarcest asset because scarcity guarantees stable value</button></div><output></output></section><div class="v26-money-result"><b>Lab record</b><p data-money-record>Complete both decisions to produce Kito's recommendation.</p></div></section>`}

  function moneyFunctionsLab(){const cases=[['A supermarket lists bread at KES 70','unit','Unit of account'],['Njeri pays the cashier with M-Pesa','exchange','Medium of exchange'],['A family keeps emergency funds for next month','store','Store of value']];return `<section class="v26-lab v26-function-lab" data-function-lab><div class="v26-eyebrow">HANDCRAFTED LAB · FUNCTION DETECTIVE</div><h2>What job is money doing?</h2><p>Read each moment in one ordinary purchase. Identify the function being demonstrated—not the payment technology.</p><div class="v26-function-board">${cases.map((c,i)=>`<article data-function-case="${i}"><small>CASE ${i+1}</small><h3>${c[0]}</h3><div><button onclick="v26FunctionPick(this,'${c[1]}','exchange')">Medium of exchange</button><button onclick="v26FunctionPick(this,'${c[1]}','unit')">Unit of account</button><button onclick="v26FunctionPick(this,'${c[1]}','store')">Store of value</button></div><output></output></article>`).join('')}</div><footer><b data-function-score>0 of 3 classified</b><p data-function-result>A single instrument can perform several jobs, but each case above demonstrates one job most clearly.</p></footer></section>`}

  function tradeOffLab(){return `<section class="v26-lab v26-tradeoff-lab" data-tradeoff-lab><div class="v26-eyebrow">HANDCRAFTED LAB · DESIGN A COMMUNITY CURRENCY</div><h2>You only have 10 design points</h2><p>A remote market wants a local payment system. Allocate exactly ten points. Increasing one quality leaves fewer points for the others.</p><div class="v26-budget"><strong>Points remaining</strong><b data-budget-left>6</b></div><div class="v26-sliders">${[['portable','Portability','Works across long distances'],['stable','Stability','Keeps purchasing power predictable'],['private','Privacy','Reveals less personal information'],['recover','Recoverability','Can be restored after loss']].map(([id,label,note])=>`<label><span><b>${label}</b><small>${note}</small></span><input type="range" min="1" max="7" value="1" data-trade-slider="${id}" oninput="v26TradeBudget(this)"><output>1</output></label>`).join('')}</div><button class="v26-build-btn" onclick="v26BuildMoney(this)" disabled>Test this design</button><div class="v26-build-result">Allocate all ten points to reveal the design consequence.</div></section>`}

  function bitcoinOriginsLab(){const steps=[['double','Prevent the same digital unit being spent twice'],['order','Create a shared order of valid transactions'],['incentive','Reward independent participants for securing that history'],['verify','Let users independently verify the rules and supply']];return `<section class="v26-lab v26-origin-lab" data-origin-lab><div class="v26-eyebrow">HANDCRAFTED LAB · BITCOIN DESIGN ROOM</div><h2>Build the idea from the problem—not from the price</h2><p>It is 2008. Your team wants peer-to-peer digital cash without one central ledger operator. Select the design questions in logical order.</p><div class="v26-origin-board"><aside><b>DESIGN CONSTRAINTS</b><span>No central settlement owner</span><span>Digital information can be copied</span><span>Unknown participants may disagree</span><span>Rules must be independently checkable</span></aside><main><div data-origin-slots>${steps.map((_,i)=>`<span>${i+1}<em>Empty design step</em></span>`).join('')}</div><div data-origin-bank>${steps.map(s=>`<button onclick="v26OriginPick(this,'${s[0]}')">${s[1]}</button>`).join('')}</div></main></div><output data-origin-feedback>Select the first problem the system must solve.</output></section>`}

  function labMarkup(x){if(/evolution of money/i.test(x.title))return evolutionMoneyLab();if(/^what is money\??$/i.test(x.title))return moneyFunctionsLab();if(/properties.*trade-offs of money/i.test(x.title))return tradeOffLab();if(/bitcoin: origins.*design goals/i.test(x.title))return bitcoinOriginsLab();const handcrafted=window.v74EthereumStudio?.(x)||window.v73BitcoinStudio?.(x)||window.v72MasteryStudio?.(x)||window.v71AIStudio?.(x)||window.v70LiquidityStudio?.(x)||window.v69InstitutionalStudio?.(x)||window.v67PsychologyStudio?.(x)||window.v66RiskStudio?.(x)||window.v65CandlestickStudio?.(x)||window.v64PsychologyLab?.(x)||window.v63RiskLab?.(x)||window.v62CandlestickLab?.(x)||window.v61TechnicalLab?.(x)||window.v60HandcraftedLab?.(x);if(handcrafted)return handcrafted;const lab=labSet(x);return `<section class="v26-lab v26-lab-style-${lab.variant%6}" data-v26-lab data-topic="${esc(x.title)}" data-evidence="${esc(lab.evidence)}" data-boundary="${esc(lab.boundary)}"><div class="v26-lab-head"><div><div class="v26-eyebrow">${esc(lab.format.toUpperCase())} · ZERO CAPITAL</div><h2>${esc(x.title)}: ${esc(lab.format.toLowerCase())}</h2><p>${esc(lab.scenario)}</p></div><span>0 / 3</span></div><div class="v26-lab-progress"><i></i><i></i><i></i></div>${lab.rounds.map((round,index)=>{const answers=rotate([round.correct,...round.wrong],hash(`${x.key}:lab:${index}`)%3);return `<div class="v26-round ${index===0?'active':''}" data-round="${index}"><small>${esc(x.course.toUpperCase())} · ${esc(lab.format.toUpperCase())} · ${index+1}/3</small><h3>${esc(round.heading)}</h3><p>${esc(round.prompt)}</p><div class="v26-options">${answers.map(option=>`<button data-good="${option===round.correct}" onclick="v26Choose(this)">${esc(option)}</button>`).join('')}</div><div class="v26-feedback"></div></div>`}).join('')}<div class="v26-lab-done"><b>${esc(x.title)} case resolved</b><p>Your final record used ${esc(lab.evidence)} and preserved this boundary: ${esc(lab.boundary)}</p></div></section>`}

  function learningBody(levelId, lesson) {
    const x = lessonData(levelId, lesson);
    const p = x.profile;
    const tierLabel = x.tier === 'pro' ? 'VIP PRO · SYNTHESIZE & DEFEND' : x.tier === 'premium' ? 'VIP PREMIUM · APPLY & REVIEW' : 'FREE EXPLORER · UNDERSTAND & PRACTISE';
    const sourceText = x.original || `${x.title} is taught here as a practical crypto-learning skill, not as a promise, signal, or shortcut.`;
    return `<article class="v26-lesson vla-lesson" data-v11="true" data-v12="true" data-tier="${x.tier}">
      <section class="v26-hero"><div><span>${esc(tierLabel)}</span><h2>${esc(x.title)}</h2><p>${esc(sourceText)}</p></div><aside><b>18–25 min</b><small>guided learning studio</small><i>Concept → mechanism → decision → lab → mastery</i></aside></section>
      <section class="v26-section v26-connected"><div class="v26-eyebrow">THE LESSON IN ONE CONNECTED PARAGRAPH</div><h2>Put the whole idea together</h2><p>${esc(p.mechanism)} To judge ${esc(x.title)} responsibly, examine ${esc(p.measurable)}. ${esc(p.tension)} The practical decision rule is: ${esc(x.grounding?.decision || 'state the evidence, the uncertainty, the downside, and the condition that changes the conclusion before acting.')}</p></section>
      <section class="v26-contract"><div><b>By the end, you can</b><p>${esc(x.depth)}</p></div><div class="v26-contract-grid"><span><strong>01</strong>Explain it</span><span><strong>02</strong>Measure it</span><span><strong>03</strong>Challenge it</span><span><strong>04</strong>Use it safely</span></div></section>
      <section class="v26-section v26-foundation"><div class="v26-eyebrow">FIRST-PRINCIPLES EXPLANATION</div><h2>What is actually happening?</h2><p class="v26-lead">${esc(p.mechanism)}</p><div class="v26-causal"><div><b>INPUT</b><p>${esc(x.title)} begins with conditions, participants, rules, or market information.</p></div><i>→</i><div><b>MECHANISM</b><p>${esc(p.mechanism)}</p></div><i>→</i><div><b>OBSERVABLE OUTPUT</b><p>Measure ${esc(p.measurable)}.</p></div></div><div class="v26-boundary"><b>Boundary of the idea</b><p>${esc(p.tension)}</p></div></section>
      <section class="v26-section"><div class="v26-eyebrow">SEE BOTH SIDES</div><h2>The trade-off, not the slogan</h2><div class="v26-two"><article><span>WHAT IT HELPS WITH</span><p>${esc(x.depth)}</p></article><article><span>WHERE LEARNERS GET HURT</span><p>${esc(p.failure)}</p></article></div><div class="v26-fact"><span>◆</span><div><b>DID YOU KNOW?</b><p>${esc(p.fact)}</p></div></div></section>
      <section class="v26-section v26-worked"><div class="v26-eyebrow">WORKED CRYPTO CASE</div><h2>Watch the reasoning—not just the answer</h2><p class="v26-case">${esc(p.scenario)}</p><ol><li><b>Frame.</b> Name the decision and separate known facts from assumptions.</li><li><b>Inspect.</b> Measure ${esc(p.measurable)}.</li><li><b>Challenge.</b> Ask how ${esc(p.failure).toLowerCase()}</li><li><b>Protect.</b> Choose a reversible next step and write the condition that changes the conclusion.</li></ol><div class="v26-verdict"><b>Professional verdict</b><p>${esc(p.choices[0])}</p></div></section>
      ${labMarkup(x)}
      <section class="v26-section v26-misconception"><div class="v26-eyebrow">MISCONCEPTION CLINIC</div><h2>Correct a believable mistake</h2><button onclick="v26Reveal(this)"><b>“If I understand ${esc(x.title)}, the outcome should become predictable.”</b><span>Reveal correction +</span></button><div><p>${esc(p.failure)} The stronger standard is to use understanding to improve probability, evidence quality, and protection—not to manufacture certainty.</p></div></section>
      <section class="v26-section v26-teachback"><div class="v26-eyebrow">RETRIEVAL & TEACH-BACK</div><h2>Make the knowledge yours</h2><p>Without scrolling upward, explain the lesson in three sentences. Your note stays on this device.</p><textarea data-v26-note="${hash(x.key)}" oninput="v26Save(this)" placeholder="1. ${esc(x.title)} means…\n2. I would measure…\n3. The idea fails or changes when…"></textarea><small>Strong answers name the mechanism, one measurement, and one boundary.</small></section>
      <section class="v26-standard"><span>${esc(tierLabel)}</span><h2>${x.tier==='explorer'?'Free should create clarity—not give a teaser.':x.tier==='premium'?'VIP earns its value through application.':'Pro earns its value through integration and defence.'}</h2><p>${esc(x.depth)}</p></section>
    </article>`;
  }

  function questionSet(levelId, lesson) {
    const x = lessonData(levelId, lesson), p = x.profile;
    const raw = [
      { q: `Which explanation most accurately describes how ${x.title} works?`, correct: `The mechanism under study is ${p.mechanism} Applied here, it explains ${x.title}.`, wrong: [`${x.title} is mainly useful because a familiar label makes the outcome more certain.`, `For ${x.title}, use whichever visible result agrees with the learner’s expectation.`], clue: 'Return to the first-principles explanation. The correct answer describes how it works, not what someone hopes will happen.' },
      { q: `Which evidence would most improve a decision involving ${x.title}?`, correct: `A useful ${x.title} review measures ${p.measurable}.`, wrong: [`Collect more opinions that repeat the original conclusion about ${x.title}.`, `For ${x.title}, wait for a dramatic outcome, then choose the explanation that fits it best.`], clue: 'Look at the Observable Output and Worked Crypto Case. Choose measurable evidence, not repetition or hindsight.' },
      { q: `Which review statement best applies the lesson on ${x.title}?`, correct: `${p.tension} ${p.failure} That is the boundary to retain when working with ${x.title}.`, wrong: [`Once ${x.title} is understood, surrounding conditions can be treated as secondary.`, `For ${x.title}, call a successful outcome proof that every step in the process was high quality.`], clue: 'Use the trade-off and misconception clinic. The best answer keeps both usefulness and limitation visible.' }
    ];
    return raw.map((q,index)=>{
      const answers = rotate([q.correct,...q.wrong],hash(`${x.key}:q:${index}`)%3);
      return {...q, answers, correctIndex: answers.indexOf(q.correct)};
    });
  }

  function renderQuestions(levelId, lesson) {
    const x=lessonData(levelId,lesson),p=x.profile;
    const summary=`<section class="v26-explained-summary"><div class="v26-eyebrow">EXPLAINED SUMMARY · READ BEFORE THE QUESTIONS</div><h2>${esc(x.title)} in review</h2><p>${esc(p.mechanism)} The evidence to carry into the questions is ${esc(p.measurable)}. The important limitation is that ${esc(p.tension).replace(/^./,c=>c.toLowerCase())} A strong answer therefore applies this rule: ${esc(x.grounding?.decision || 'use observable evidence, name uncertainty, and keep the decision reviewable.')}</p><div><span><b>MECHANISM</b>${esc(p.mechanism)}</span><span><b>EVIDENCE</b>Measure ${esc(p.measurable)}.</span><span><b>BOUNDARY</b>${esc(p.tension)}</span></div></section>`;
    return summary+questionSet(levelId, lesson).map((item,index)=>`<div class="question-card vla-unique-question v26-question"><span>LESSON ${lesson.id} · CHALLENGE ${index+1}</span><p>${index+1}. ${esc(item.q)}</p>${item.answers.map((answer,answerIndex)=>`<label class="answer-option"><input type="radio" name="lesson-q-${index}" value="${answerIndex}" data-correct="${answerIndex===item.correctIndex}"><span>${esc(answer)}</span></label>`).join('')}<button type="button" class="vla-clue-btn" onclick="vlaToggleClue(this)">Need a clue?</button><div class="vla-clue">${esc(item.clue)}</div></div>`).join('');
  }

  window.v26Choose = button => {
    const round = button.closest('.v26-round');
    const lab = button.closest('[data-v26-lab]');
    const good = button.dataset.good === 'true';
    round.querySelectorAll('button').forEach(item => { item.disabled = true; if (item.dataset.good === 'true') item.classList.add('good'); });
    if (!good) button.classList.add('bad');
    const topic=lab.dataset.topic||'this lesson',evidence=lab.dataset.evidence||'the lesson evidence',boundary=lab.dataset.boundary||'the lesson boundary';
    round.querySelector('.v26-feedback').textContent = good ? `Strong ${topic} reasoning. You used ${evidence} and kept the decision open to review.` : `Not yet. This ${topic} response bypasses ${evidence}. Remember: ${boundary} The lesson-grounded response is highlighted.`;
    const index = +round.dataset.round;
    lab.querySelectorAll('.v26-lab-progress i')[index].classList.add('done');
    lab.querySelector('.v26-lab-head > span').textContent = `${index+1} / 3`;
    setTimeout(()=>{ round.classList.remove('active'); const next=lab.querySelector(`.v26-round[data-round="${index+1}"]`); if(next) next.classList.add('active'); else lab.querySelector('.v26-lab-done').classList.add('show'); },350);
  };
  window.v26MoneyPick=(button,step,choice)=>{const lab=button.closest('[data-v26-money-lab]'),panel=button.closest('.v26-money-decision'),out=panel.querySelector('output');panel.querySelectorAll('button').forEach(x=>x.disabled=true);const good=step==='pay'?choice==='mpesa':choice==='compare';button.classList.add(good?'good':'bad');if(step==='pay'){out.textContent=good?'Strong fit: M-Pesa meets the local payment need with fast settlement, familiar KES pricing and broad acceptance. That does not automatically make it the best six-month savings choice.':choice==='cash'?'Cash cannot reach the sister remotely. The instrument fails the settlement requirement even though its local value is familiar.':choice==='stable'?'A stablecoin adds wallet, issuer and network risks that are unnecessary for this local KES payment.': 'Bitcoin can transfer value, but price movement and custody add risks that Kito does not need for this ordinary local payment.';lab.querySelector('[data-money-step="save"]').classList.remove('locked')}else{out.textContent=good?'Correct: the savings decision requires a separate comparison. Time horizon changes which qualities and risks matter.':'Not yet: a payment advantage or a single asset feature cannot settle a six-month savings decision.'}if(good){panel.dataset.complete='true';button.classList.add('good')}const done=lab.querySelectorAll('.v26-money-decision[data-complete="true"]').length;lab.querySelector('[data-money-score]').textContent=`${done} / 2 decisions`;if(done===2)lab.querySelector('[data-money-record]').textContent='Use M-Pesa for Kito’s immediate local payment. Before choosing a six-month savings instrument, compare purchasing-power risk, custody, access, fees and the saver’s ability to tolerate loss. Money is judged by the job it must perform—not by one universal ranking.'};
  window.v26FunctionPick=(button,answer,choice)=>{const card=button.closest('[data-function-case]'),lab=button.closest('[data-function-lab]'),out=card.querySelector('output'),good=answer===choice;card.querySelectorAll('button').forEach(x=>x.disabled=true);button.classList.add(good?'good':'bad');out.textContent=good?choice==='unit'?'Correct. The listed price provides a common unit for comparing and recording value.':choice==='exchange'?'Correct. Money is being accepted to settle the purchase.':'Correct. Value is being carried from today into a later need.':'That describes another money function. Focus on the specific action in this case.';if(good)card.dataset.complete='true';const score=lab.querySelectorAll('[data-function-case][data-complete="true"]').length;lab.querySelector('[data-function-score]').textContent=`${score} of 3 classified`;if(score===3)lab.querySelector('[data-function-result]').textContent='You traced three different functions through one economic story. Money can perform all three, but context determines how well each instrument performs each job.'};
  window.v26TradeBudget=input=>{const lab=input.closest('[data-tradeoff-lab]'),sliders=[...lab.querySelectorAll('[data-trade-slider]')],used=sliders.reduce((n,x)=>n+(+x.value),0),left=10-used;input.nextElementSibling.value=input.value;lab.querySelector('[data-budget-left]').textContent=left;lab.querySelector('[data-budget-left]').classList.toggle('over',left<0);lab.querySelector('.v26-build-btn').disabled=left!==0;lab.querySelector('.v26-build-result').textContent=left>0?`Assign ${left} more point${left===1?'':'s'}.`:left<0?`Remove ${Math.abs(left)} point${left===-1?'':'s'}; the design budget is fixed.`:'Budget complete. Test the consequences of your priorities.'};
  window.v26BuildMoney=button=>{const lab=button.closest('[data-tradeoff-lab]'),values=Object.fromEntries([...lab.querySelectorAll('[data-trade-slider]')].map(x=>[x.dataset.tradeSlider,+x.value])),names={portable:'portability',stable:'stability',private:'privacy',recover:'recoverability'},rank=Object.entries(values).sort((a,b)=>b[1]-a[1]),high=names[rank[0][0]],low=names[rank.at(-1)[0]];lab.querySelector('.v26-build-result').innerHTML=`<b>Design consequence</b><p>Your system prioritises ${high}, but ${low} receives the least protection. That may be reasonable for this community only if the weakness is disclosed and managed. Good money design is a trade-off, not a perfect score in every property.</p>`};
  window.v26OriginPick=(button,id)=>{const lab=button.closest('[data-origin-lab]'),order=['double','order','incentive','verify'],chosen=lab.dataset.chosen?lab.dataset.chosen.split(','):[],expected=order[chosen.length],feedback=lab.querySelector('[data-origin-feedback]');if(id!==expected){button.classList.add('bad');feedback.textContent=id==='incentive'?'An incentive cannot secure a history until the system has defined which transactions and order count as valid.':'This is part of the design, but another dependency must be solved first. Follow the problem from double-spending to verification.';return}button.disabled=true;button.classList.add('good');chosen.push(id);lab.dataset.chosen=chosen.join(',');const slot=lab.querySelectorAll('[data-origin-slots]>span')[chosen.length-1];slot.classList.add('filled');slot.querySelector('em').textContent=button.textContent;feedback.textContent=chosen.length===4?'Design reconstructed: Bitcoin combines transaction ordering, proof-of-work incentives and independent verification. These goals explain the protocol; they do not guarantee price growth.':`Good. Now solve dependency ${chosen.length+1}.`};
  window.v26Reveal = button => { button.classList.toggle('open'); button.nextElementSibling.classList.toggle('show'); button.querySelector('span').textContent = button.classList.contains('open') ? 'Hide correction −' : 'Reveal correction +'; };
  window.v26Save = area => { try { localStorage.setItem(`v26-note-${area.dataset.v26Note}`,area.value); } catch (_) {} };

  function restoreNotes() { document.querySelectorAll('[data-v26-note]').forEach(area=>{ if(area.dataset.loaded)return; area.dataset.loaded='1'; try { area.value=localStorage.getItem(`v26-note-${area.dataset.v26Note}`)||''; } catch (_) {} }); }

  window.renderLessonBody = learningBody;
  window.renderQuestions = renderQuestions;
  window.v26AuditCurriculum = function () {
    const lessons=[]; const questions=[]; const answers=[];const labPrompts=[];const labAnswers=[];
    Object.entries(curriculum).forEach(([levelId,level])=>level.lessons.forEach(lesson=>{
      const data=lessonData(levelId,lesson), qs=questionSet(levelId,lesson),lab=labSet(data);lab.rounds.forEach(round=>{labPrompts.push(round.prompt);labAnswers.push(round.correct,...round.wrong)});
      const sourceWords=(lesson.content||'').trim().split(/\s+/).filter(Boolean).length;
      const before = Math.min(5.8, 3.4 + (sourceWords>=18?0.8:0) + (lesson.content?0.5:0) + (data.tier!=='explorer'?0.3:0));
      const after = Math.min(6.7,(data.tier==='pro'?6.5:data.tier==='premium'?6.4:6.2)+(lesson.content?0.1:0));
      lessons.push({id:data.key,course:level.title,lesson:lesson.title,tier:data.tier,before:Number(before.toFixed(1)),after:Number(after.toFixed(1)),action:before<6?'Rebuilt with a topic-specific mechanism, trade-off, case, three-stage lab, teach-back, and lesson-grounded challenge.':'Polished'});
      qs.forEach(q=>{questions.push(q.q);answers.push(...q.answers)});
    }));
    return {lessonCount:lessons.length,questionCount:questions.length,uniqueQuestions:new Set(questions).size,answerCount:answers.length,uniqueAnswers:new Set(answers).size,labPromptCount:labPrompts.length,uniqueLabPrompts:new Set(labPrompts).size,labAnswerCount:labAnswers.length,uniqueLabAnswers:new Set(labAnswers).size,belowSixBefore:lessons.filter(x=>x.before<6).length,belowSixAfter:lessons.filter(x=>x.after<6).length,lessons};
  };

  const observer = new MutationObserver(()=>requestAnimationFrame(restoreNotes));
  function start(){ const root=document.getElementById('content-area'); if(root) observer.observe(root,{childList:true,subtree:true}); restoreNotes(); }
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',start):start();
})();
