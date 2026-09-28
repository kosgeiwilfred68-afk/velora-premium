import { existsSync, readFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';

const root=normalize(join(import.meta.dirname,'..'));
const pages=['index.html','login.html','register.html','verify-email.html','forgot-password.html','our-story.html','admin.html','velora-dashboard-upgraded.html'];
const missing=[],scripts=new Set(),warnings=[],inlineSyntax=[];
for(const page of pages){
  const full=join(root,page),html=readFileSync(full,'utf8');
  const activeHtml=html.replace(/<!--[\s\S]*?-->/g,'');
  for(const match of activeHtml.matchAll(/(?:src|href)=["']([^"']+)["']/g)){
    const rawRef=match[1],ref=rawRef.replace(/[?#].*$/,'');
    // Server-owned API routes are valid navigations, not static assets.
    if(/^(?:https?:|mailto:|tel:|#|data:|\/api\/)/i.test(rawRef)||rawRef.includes('${'))continue;
    const asset=normalize(join(dirname(full),ref));
    if(!existsSync(asset))missing.push(`${page} -> ${rawRef}`);
    if(extname(asset)==='.js')scripts.add(asset);
  }
  let inlineIndex=0;
  for(const match of activeHtml.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)){
    const openingTag=match[0].slice(0,match[0].indexOf('>')+1);
    if(/\btype\s*=\s*["']application\/ld\+json["']/i.test(openingTag))continue;
    inlineIndex++;
    try{new vm.Script(match[1],{filename:`${page}:inline-${inlineIndex}`})}catch(error){inlineSyntax.push(`${page} inline script ${inlineIndex}: ${String(error.message).split('\n')[0]}`)}
  }
  if(html.includes('cdn.tailwindcss.com'))warnings.push(`${page}: Tailwind development CDN`);
}
const syntax=[];
for(const script of scripts){const result=spawnSync(process.execPath,['--check',script],{encoding:'utf8'});if(result.status!==0)syntax.push(`${script.slice(root.length+1)}: ${String(result.stderr).split('\n')[0]}`)}
for(const script of ['backend/server.mjs','backend/config.mjs','backend/providers.mjs']){const full=join(root,script),result=spawnSync(process.execPath,['--check',full],{encoding:'utf8'});if(result.status!==0)syntax.push(`${script}: ${String(result.stderr).split('\n')[0]}`)}
const dashboard=readFileSync(join(root,'velora-dashboard-upgraded.html'),'utf8');
const dashboardBundleSource=readFileSync(join(root,'js/platform-bundle-v114.js'),'utf8');
const dashboardHeadStyles=readFileSync(join(root,'css/platform-head-v114.css'),'utf8');
const dashboardTailStyles=readFileSync(join(root,'css/platform-tail-v114.css'),'utf8');
const server=readFileSync(join(root,'backend/server.mjs'),'utf8');
const configSource=readFileSync(join(root,'backend/config.mjs'),'utf8');
const providersSource=readFileSync(join(root,'backend/providers.mjs'),'utf8');
const adminSessionFiles=['admin-login.html','js/admin-control-v21.js','js/admin-live-v36.js','js/admin-reports-v45.js','js/admin-feedback-v80.js','js/founder-control-v81.js'];
const adminSessionSources=adminSessionFiles.map(file=>readFileSync(join(root,file),'utf8'));
const trustSources=[dashboard,readFileSync(join(root,'js/platform-application.js'),'utf8'),readFileSync(join(root,'js/dashboard-premium-v2.js'),'utf8')].join('\n');
const communitySource=readFileSync(join(root,'js/community-profile-v38.js'),'utf8');
const communityHoldSource=readFileSync(join(root,'js/community-launch-hold-v118.js'),'utf8');
const academyLessonSource=readFileSync(join(root,'js/academy-masterpiece-v26.js'),'utf8');
const tradingLabSource=readFileSync(join(root,'js/trading-platform-practical-v79.js'),'utf8');
const awarenessLessonSource=readFileSync(join(root,'js/awareness-depth-v86.js'),'utf8');
const routePositionSource=readFileSync(join(root,'js/route-position-v113.js'),'utf8');
const mobileMessageSource=readFileSync(join(root,'css/sidebar-messages-v93.css'),'utf8');
const mobileMessageFinalSource=readFileSync(join(root,'css/messages-mobile-v107.css'),'utf8');
const mobileFirstSource=readFileSync(join(root,'css/mobile-first-v112.css'),'utf8');
const mobileUnifiedSource=readFileSync(join(root,'css/mobile-unified-v115.css'),'utf8');
const mobileCommunitySource=readFileSync(join(root,'css/community-mobile-v117.css'),'utf8');
const signatureSource=readFileSync(join(root,'css/platform-signature-v27.css'),'utf8');
const signatureScript=readFileSync(join(root,'js/platform-signature-v27.js'),'utf8');
const sidebarSource=readFileSync(join(root,'js/sidebar-messages-v93.js'),'utf8');
const simulatorSource=readFileSync(join(root,'js/trading-desk-v5.js'),'utf8');
const marketSource=readFileSync(join(root,'js/market-live-v24.js'),'utf8');
const navigationSource=readFileSync(join(root,'js/navigation-stability-v95.js'),'utf8');
const appSource=readFileSync(join(root,'js/platform-application.js'),'utf8');
const loginSource=readFileSync(join(root,'login.html'),'utf8');
const savedSessionRestoreSource=loginSource.match(/const restoreSavedAccount[\s\S]*?restoreSavedAccount\(\);/)?.[0]||'';
const registerSource=readFileSync(join(root,'register.html'),'utf8');
const forgotPasswordSource=readFileSync(join(root,'forgot-password.html'),'utf8');
const adminLoginSource=readFileSync(join(root,'admin-login.html'),'utf8');
const studentTwoFactorSource=readFileSync(join(root,'js/two-factor-ui-v100.js'),'utf8');
const messageAlertSource=readFileSync(join(root,'js/message-alerts-v101.js'),'utf8');
const walletExperienceSource=readFileSync(join(root,'js/wallet-experience-v110.js'),'utf8');
const accessValueSource=readFileSync(join(root,'js/access-value-v89.js'),'utf8');
const qolSource=readFileSync(join(root,'js/platform-qol-v91.js'),'utf8');
const themeAlertSource=readFileSync(join(root,'js/themes-community-alerts-v54.js'),'utf8');
const visualSignatureSource=readFileSync(join(root,'js/visual-signature-v97.js'),'utf8');
const legalPages=['terms.html','privacy.html','refunds.html','disclaimer.html','community-guidelines.html'];
const legalSources=legalPages.map(file=>readFileSync(join(root,file),'utf8'));
const backupDrillSource=readFileSync(join(root,'BACKUP-RESTORE-DRILL.md'),'utf8');
const ownerEvidenceSource=readFileSync(join(root,'OWNER-LAUNCH-EVIDENCE.md'),'utf8');
const fabricatedFallbackTokens=['1,284 members learning','CryptoKing','VeloraMaster','BlockHunter','Mentor Maya','Amina K.','Kelvin R.','Verification ID: VL-','Daily Login Bonus'];
const fabricatedFallbacks=fabricatedFallbackTokens.filter(token=>trustSources.includes(token));
const serverInvariants={
  authenticatedPrivateApi:/const user = requireUser\(req, res, db\); if \(!user\) return;/.test(server),
  adminMfaGate:/path\.startsWith\('\/api\/admin'\) && !requireAdmin\(user,res\)/.test(server),
  tierCheckedProgress:/reward\.denied[\s\S]{0,180}requires \$\{reward\.denied\} membership/.test(server),
  serverIssuedCertificates:/function issueEligibleCertificates\(db,user\)/.test(server)&&/certificateRequirements\(certificateId\)\.every/.test(server),
  serializedStateMutations:/serializeMutation\(work\)/.test(server)&&/mutatesState\(req\.method,url\.pathname\)/.test(server),
  requestTracing:/x-request-id/.test(server)&&/recordServerError\(error,req/.test(server),
  communityHoldBlocksDatabaseReads:/const communityPaused=\(\)=>String\(env\.COMMUNITY_MODE\|\|'paused'\)/.test(server)&&/communityPaused\(\) && communityApiPath\(path\)\) return send\(res,423/.test(server)&&server.indexOf('communityPaused() && communityApiPath(path)')<server.indexOf('const db = await database({fresh:freshDatabase});'),
  livenessHealthBypassesDatabase:server.indexOf("path === '/api/health'")>=0&&server.indexOf("path === '/api/health'")<server.indexOf('const db = await database({fresh:freshDatabase});'),
  cachedReadStateWithFreshMutations:/CLOUD_STATE_CACHE_MS=30_000/.test(server)&&/CLOUD_MUTATION_CACHE_MS=20_000/.test(server)&&/fresh&&cacheAge<CLOUD_MUTATION_CACHE_MS/.test(server)&&/database\(\{fresh:freshDatabase\}\)/.test(server),
  verifiedEmailRequired:/if\(!user\.emailVerifiedAt\)return send\(res,403/.test(server),
  learnerEmailTwoFactor:/requiresStudent2fa/.test(server)&&/path==='\/api\/auth\/student-2fa'/.test(server)&&/path==='\/api\/security\/2fa\/request'/.test(server)&&/path==='\/api\/security\/2fa\/confirm'/.test(server),
  paymentWebhookVerification:/stripeEvent\(await rawBody\(req\),req\.headers\['stripe-signature'\]\)/.test(server)&&/secureTextMatch\(query\.get\('token'\),env\.MPESA_CALLBACK_TOKEN\)/.test(server)&&/receipt uniqueness|duplicate/i.test(server),
  isolatedAdminSession:adminSessionSources.every(source=>source.includes('velora-admin-session-token')&&!source.includes("'velora-session-token'")),
  comprehensiveLaunchGate:['PAYMENT_E2E_VERIFIED_AT','LEGAL_APPROVED_AT','BACKUP_RESTORE_VERIFIED_AT','DEVICE_MATRIX_VERIFIED_AT','SECURITY_REVIEW_APPROVED_AT','ACCESSIBILITY_REVIEW_APPROVED_AT'].every(name=>configSource.includes(name))
};
const mobileAndAccountInvariants={
  obsoleteMobileToggleHidden:/body>\.mobile-toggle\{display:none!important\}/.test(mobileMessageSource)&&/aria-hidden','true'/.test(sidebarSource),
  workingMobileNavigation:/\.vl27-mobile-menu\{display:grid\}/.test(signatureSource)&&/aria-label="Open navigation"/.test(signatureScript)&&/body\.vl27-nav-open \.sidebar\{transform:translateX\(0\)\}/.test(signatureSource),
  mobileSidebarRemainsAboveOverlay:/\.sidebar\{z-index:1120!important\}/.test(mobileMessageSource)&&/\.vl27-shell-overlay\{z-index:1110!important\}/.test(mobileMessageSource),
  messageViewportUsesDynamicHeight:/100dvh/.test(mobileMessageSource)&&/--v93-keyboard-inset/.test(mobileMessageSource)&&/visualViewport/.test(sidebarSource),
  messageHistoryScrollsIndependently:/\.v37-messages\{[^}]*overflow-y:auto!important/.test(mobileMessageSource),
  composerRemainsPhoneReadable:/\.v93-compose-field textarea\{[^}]*font-size:16px!important/.test(mobileMessageSource)&&/safe-area-inset-bottom/.test(mobileMessageSource),
  entryFormsAvoidPhoneZoom:/\.vl27-auth \.glass-input\{[^}]*font-size:16px!important/.test(signatureSource)&&/\.glass-input \{[\s\S]{0,220}font-size: 16px/.test(loginSource)&&/\.glass-input \{[\s\S]{0,220}font-size: 16px/.test(registerSource)&&/input\{[\s\S]{0,240}font-size:16px/.test(forgotPasswordSource)&&/\.card input\{[\s\S]{0,240}font-size:16px/.test(adminLoginSource),
  finalMobileMessageViewport:/platform-tail-v114\.css\?v=114\.\d+/.test(dashboard)&&/platform-bundle-v114\.js\?v=114\.\d+/.test(dashboard)&&/community-profile-v38\.js/.test(dashboardBundleSource)&&/grid-template-rows:54px minmax\(0,1fr\)/.test(mobileMessageFinalSource)&&/overflow-y:auto!important/.test(mobileMessageFinalSource),
  phoneDirectoryAndThreadHaveSeparateScrollOwners:/grid-template-rows:56px auto minmax\(0,1fr\)/.test(mobileFirstSource)&&/\.v38-chat>aside #v38-chat-list\{[\s\S]*?overflow-y:auto!important/.test(mobileFirstSource)&&/\.v37-messages\{[\s\S]*?overflow-y:auto!important/.test(mobileFirstSource),
  mobileQualityLayer:/body > \.mobile-toggle\{display:none!important\}/.test(mobileUnifiedSource)&&/font-size:16px!important/.test(mobileUnifiedSource)&&/overflow-x:auto!important/.test(mobileUnifiedSource),
  mobileCommunityHomeLayout:/not\(\.v102-chat-mode\)/.test(mobileCommunitySource)&&/\.v38-me-stats/.test(mobileCommunitySource)&&/\.v38-people/.test(mobileCommunitySource)&&/\.v37-tabs/.test(mobileCommunitySource),
  streakHydratesWithoutReset:/velora-streak-v117:/.test(appSource)&&/hydrateAccountDashboard/.test(appSource)&&/applyAccount\(data\.user,\{streak:data\.streak,completed:progress\.length\}\)/.test(appSource),
  backgroundPollPreservesDraft:/stateSignature/.test(communitySource)&&/syncedAt,\.\.\.stableCommunity/.test(communitySource)&&/const composing=!!\(composerActive\|\|draft\),delay=sending\?60000:active\?\(composing\?30000:20000\):45000/.test(communitySource)&&/if\(input&&draft\)/.test(communitySource),
  chatSendsStayPerConversation:/const sendsInFlight=new Set\(\)/.test(communitySource)&&/sendsInFlight\.add\(pendingId\)/.test(communitySource)&&/sendsInFlight\.delete\(pendingId\)/.test(communitySource),
  pendingMessagesSurviveRefresh:/const pending=messagesFor\(kind,id\)\.filter\(item=>item\.clientPending\|\|item\.clientFailed\)/.test(communitySource),
  messageRequestsReleaseAfterTimeout:/AbortController/.test(communitySource)&&/timeoutMs=15_000/.test(communitySource)&&/setTimeout\(\(\)=>controller\.abort\(\),timeoutMs\)/.test(communitySource)&&/finally\{clearTimeout\(timeout\)\}/.test(communitySource),
  activeChatRefreshNeverRebuildsWorkspace:/mode!=='chats'&&nextState!==renderedState/.test(communitySource)&&/A background directory sync must never rebuild an open conversation/.test(communitySource),
  openingConversationStartsAtLatestMessage:/forceBottom=true/.test(communitySource)&&/messages\.scrollTop=messages\.scrollHeight/.test(communitySource),
  communityUsesCompactSnapshots:/snapshotPath=wantsFull\?'\/community\/snapshot\?view=full':'\/community\/snapshot\?view=home'/.test(communitySource)&&/fullerCommunityModes/.test(communitySource)&&/path === '\/api\/community\/snapshot'/.test(server)&&/postLimit=homeSnapshot\?12:60/.test(server)&&/commentLimit=homeSnapshot\?6:30/.test(server)&&/snapshotScope:homeSnapshot\?'home':'full'/.test(server),
  chatDirectoryAvoidsHistoryDownloads:/api\('\/chats\/summary'\)/.test(communitySource)&&/path === '\/api\/chats\/summary'/.test(server)&&/messages:stat\?\.last\?\[stat\.last\]:\[\]/.test(server)&&/limit:'80'/.test(communitySource),
  chatRefreshKeepsLoadedHistory:/silent\?mergeMessages\(result\.messages,prior\)/.test(communitySource),
  platformEnhancersIgnoreChatBubbleMutations:[accessValueSource,qolSource,themeAlertSource,visualSignatureSource].every(source=>/observe\([^,]+,\{childList:true\}\)/.test(source)&&!source.includes('subtree:true')),
  legacyRendererInjectionDisabled:!signatureScript.includes('function layers()')&&!signatureScript.includes('market-simulator-v87'),
  navigationGuardMarksEveryPlatformRoute:/window\.vlRouteIsActive/.test(navigationSource)&&/Only a deliberate navigation may change the active route/.test(navigationSource)&&/guardedNavigate/.test(navigationSource)&&!/\['renderMarketOverview','market'\]/.test(navigationSource),
  marketRefreshCannotHijackRoute:/const routeActive=.*vlRouteIsActive\('market'\)/.test(marketSource)&&/(if\(routeActive\(\)\)render\(\)|unsafeMarketRender)/.test(marketSource),
  simulatorRefreshCannotHijackRoute:/const routeActive=.*vlRouteIsActive\('simulator'\)/.test(simulatorSource)&&/area\.dataset\.vlSimulatorSession/.test(simulatorSource)&&/!routeActive\(\)\|\|area\.dataset\.vlSimulatorSession!==session/.test(simulatorSource),
  simulatorFillsChangeCashAndCreateReceipts:/path==='\/api\/simulator\/orders'/.test(server)&&/SIMULATOR_FEE_RATE=0\.001/.test(server)&&/cashBefore-notional-fee/.test(server)&&/cashBefore\+notional-fee/.test(server)&&/cashAfter:paper\.cash/.test(server)&&/cashChange:Number\(\(paper\.cash-cashBefore\)/.test(server)&&/fetch\('\/api\/simulator\/orders'/.test(simulatorSource)&&/replacePaper\?\.\(data\.paper\)/.test(simulatorSource),
  simulatorStateRejectsOlderDevices:/simulatorStateIsNewer/.test(server)&&/paperAccepted/.test(server)&&/if\(paperAccepted\)user\.paper=cleanSimulatorState/.test(server)&&/user\.paper=result\.paper/.test(server)&&/localStorage\.removeItem\('velora-simulator-v115-outbox'\)/.test(simulatorSource),
  retiredSimulatorCannotClaimTheRoute:/Retired pre-v5 simulator[\s\S]{0,260}if \(false\) \{/.test(appSource)&&/function renderLegacyLessonSimulator\(\)/.test(dashboard)&&/Retired pre-v5 simulator/.test(dashboardBundleSource),
  explorerSimulatorIsBitcoinOnly:/const allowedSymbols=s=>s\.plan==='explorer'\?\['BTC'\]/.test(simulatorSource)&&/Explorer practice is deliberately focused on Bitcoin/.test(simulatorSource)&&/if\(!canUseSymbol\(s,selected\)\)return message\('Market unavailable on Explorer'/.test(simulatorSource),
  privateStateSyncIsAuthenticated:/path==='\/api\/me\/state'/.test(server)&&/privateState:true/.test(server)&&/fetch\('\/api\/me\/state'/.test(appSource),
  privateStateExcludedFromPublicProfiles:/function publicUser\(user,\{privateState=false\}/.test(server)&&/\.\.\.\(privateState\?\{paper:paper\|\|null,prefs:prefs\|\|null\}:\{\}\)/.test(server)
};
const curriculumPresentationInvariants={
  lessonTeaserBannerRemoved:![academyLessonSource,tradingLabSource,awarenessLessonSource].some(source=>/Free should create clarity|not give a teaser/i.test(source)),
  tradingLabTeaserRemoved:!tradingLabSource.includes('Free for every learner')&&!tradingLabSource.includes('Free lesson-specific practical lab'),
  awarenessLessonTierTeaserRemoved:!awarenessLessonSource.includes('${lesson.tier.toUpperCase()} · CRYPTO AWARENESS')
};
const routePositionInvariants={
  normalViewsOpenAtTop:/function top\(\)/.test(routePositionSource)&&/wrap\('navigateTo'/.test(routePositionSource)&&/topAfterPaint\(\)/.test(routePositionSource)&&!/directViews=\{/.test(routePositionSource),
  backgroundRenderersCannotRewriteRoute:!['renderDashboard','renderMarketOverview','renderSimulator','renderWallet','renderSettings'].some(name=>routePositionSource.includes(`wrap('${name}'`)),
  reloadRestoresCurrentRoute:/navigation\?\.type!=='reload'/.test(routePositionSource)&&/state\.kind==='lesson'/.test(routePositionSource)&&/state\.kind==='community'/.test(routePositionSource)&&/state\.kind==='profile'/.test(routePositionSource)&&/state\.kind==='certificate'/.test(routePositionSource),
  messagesRestoreNewestThread:/function restoreCommunity\(state,attempt=0\)/.test(routePositionSource)&&/v38Mode\?\.\('chats'\)/.test(routePositionSource)&&/v38Direct\?\.\(state\.thread\.id\)/.test(routePositionSource)
};
const learnerTwoFactorInvariants={
  inlineCodeEntry:/id="loginSecurityCode"/.test(loginSource)&&!/prompt\(/.test(loginSource),
  verifiedCodeCompletesLogin:/completeLogin\(data,current\.email\);return/.test(loginSource),
  accountSecurityControl:/\/security\/2fa\/request/.test(studentTwoFactorSource)&&/\/security\/2fa\/confirm/.test(studentTwoFactorSource)&&/velora-session-token/.test(studentTwoFactorSource)
};
const accountJourneyInvariants={
  transactionalEmailsUseCrestelier:/const BRAND='CRESTELIER'/.test(providersSource)&&!/\bVE LORA\b/.test(providersSource),
  publicApiResponsesUseCrestelier:/brandVisibleText/.test(server)&&/brandPublicData/.test(server),
  hostedRateLimitUsesLearnerAddress:/x-forwarded-for/.test(server)&&/function authClientAddress/.test(server)&&/authAttempts\.delete\(authClientAddress\(req\)\)/.test(server),
  savedSessionRestoreNeverBlocksLogin:/AbortController/.test(savedSessionRestoreSource)&&/setTimeout\(\(\) => controller\.abort\(\), 4000\)/.test(savedSessionRestoreSource)&&!/submitButton\.disabled = true/.test(savedSessionRestoreSource),
  manualLoginCancelsStaleRestore:/restoreController\?\.abort\(\)/.test(loginSource)&&/dataset\.authSubmitting/.test(loginSource)
};
const messageAlertInvariants={
  fastAuthenticatedPolling:/fetch\('\/api\/notifications'/.test(messageAlertSource)&&/authorization:`Bearer \$\{session\}`/.test(messageAlertSource),
  unreadBannerAndBackgroundOption:/window\.vlNotify/.test(messageAlertSource)&&/Notification\.requestPermission/.test(messageAlertSource)&&/openMessages/.test(messageAlertSource),
  mobileAwareIntervals:/ACTIVE_DELAY=8000/.test(messageAlertSource)&&/BACKGROUND_DELAY=25000/.test(messageAlertSource),
  pausedCommunityStopsNotificationPolling:/if\(window\.vlCommunityPaused\)\{clearTimeout\(pollTimer\);return\}/.test(messageAlertSource),
  notificationClickWaitsForChatWorkspace:/v38:not\(\.v118-community-hold\)/.test(messageAlertSource)&&/Date\.now\(\)<until/.test(messageAlertSource)
};
const communityHoldInvariants={
  holdScreenDefersToServerMode:/const savedRenderer=window\.renderCommunity/.test(communityHoldSource)&&/window\.renderCommunity=async/.test(communityHoldSource)&&/payload\.communityMode==='open'/.test(communityHoldSource),
  communityHoldAvoidsStaleRouteToken:/const mode=await communityMode\(\);\s*\/\*[\s\S]*?if\(!isStillCommunity\(\)\)return;/.test(communityHoldSource),
  holdScreenBlocksSocialWorkWhenPaused:/const setCommunityMode=mode=>\{[\s\S]*window\.vlCommunityPaused=paused/.test(communityHoldSource)&&/setCommunityMode\('paused'\)/.test(communityHoldSource)&&/communityPaused\(\) && communityApiPath\(path\)\) return send\(res,423/.test(server),
  healthExposesCommunityMode:/communityMode:communityPaused\(\)\?'paused':'open'/.test(server),
  automatedCommunityAlertsStop:/if\(window\.vlCommunityPaused\)\{clearTimeout\(pollTimer\);return\}/.test(messageAlertSource)&&/if\(window\.vlCommunityPaused\)return/.test(readFileSync(join(root,'js/platform-notifications-v19.js'),'utf8')),
  pausedCommunityIsKnownBeforeNotificationPolling:/setCommunityMode\('paused'\);\s*void communityMode\(\);/.test(communityHoldSource),
  reopeningIsConfigDriven:/COMMUNITY_MODE=open/.test(server)&&/key: COMMUNITY_MODE[\s\S]{0,60}value: paused/.test(readFileSync(join(root,'render.yaml'),'utf8'))
};
const walletExperienceInvariants={
  walletExperienceLoaded:/platform-head-v114\.css\?v=114\.\d+/.test(dashboard)&&/platform-tail-v114\.css\?v=114\.\d+/.test(dashboard)&&/platform-bundle-v114\.js\?v=114\.\d+/.test(dashboard)&&/wallet-experience-v110\.css/.test(dashboardHeadStyles)&&/wallet-experience-v110\.js/.test(dashboardBundleSource),
  preservesExistingWalletStore:/const KEY='vl-wallet-v9'/.test(walletExperienceSource)&&/localStorage\.getItem\(KEY\)/.test(walletExperienceSource),
  clearNonFinancialRewardFraming:/not cryptocurrency, cash, an investment, or a tradable asset/.test(walletExperienceSource)&&/cannot be purchased, withdrawn, transferred for cash/.test(walletExperienceSource),
  dailySpinHasVisibleOutcomes:/const spinRewards=\[/.test(walletExperienceSource)&&/Every outcome is visible before you spin/.test(walletExperienceSource),
  spinCannotHijackNavigation:/const routeActive=.*vlRouteIsActive\('wallet'\)/.test(walletExperienceSource)&&/if\(!routeActive\(\)\)return/.test(walletExperienceSource),
  ownedRewardsCanApply:/window\.vlw110Apply/.test(walletExperienceSource)&&/window\.vl13Equip/.test(walletExperienceSource)
};
const launchPreparationInvariants={
  legalPagesPresentAndSemanticallyStructured:legalSources.every(source=>/<html lang="en">/.test(source)&&/<meta name="viewport"/.test(source)&&/<main>/.test(source)&&/<h1>/.test(source)),
  legalPagesRequirePreLaunchLegalReview:legalSources.every(source=>/Qualified Kenyan legal review is required before paid public launch\./.test(source)),
  backupDrillUsesIsolatedRestore:/isolated project or provider-approved recovery environment/.test(backupDrillSource)&&/never over the live database/.test(backupDrillSource)&&/Keep checkout and outbound transactional email disabled/.test(backupDrillSource),
  ownerEvidenceCoversEveryNonPaymentGate:['LEGAL_APPROVED_AT','BACKUP_RESTORE_VERIFIED_AT','DEVICE_MATRIX_VERIFIED_AT','SECURITY_REVIEW_APPROVED_AT','ACCESSIBILITY_REVIEW_APPROVED_AT'].every(name=>ownerEvidenceSource.includes(name)),
  ownerEvidenceRequiresRealProof:/Do \*\*not\*\* add a date to Render merely to turn the readiness screen green/.test(ownerEvidenceSource)
};
const checks={
  pages:pages.length,
  activeScripts:scripts.size,
  missingAssets:missing.length,
  syntaxFailures:syntax.length,
  inlineSyntaxFailures:inlineSyntax.length,
  fabricatedFallbacks,
  unresolvedCoinTitle:dashboard.includes("['How the ${profile.name} Network Works'"),
  securityHeaders:/content-security-policy/.test(server),
  serverInvariants,
  mobileAndAccountInvariants,
  curriculumPresentationInvariants,
  routePositionInvariants,
  learnerTwoFactorInvariants,
  accountJourneyInvariants,
  messageAlertInvariants,
  communityHoldInvariants,
  walletExperienceInvariants,
  launchPreparationInvariants,
  dashboardBundles:{
    singleHeadStylesheet:/platform-head-v114\.css\?v=114\.\d+/.test(dashboard),
    singleTailStylesheet:/platform-tail-v114\.css\?v=114\.\d+/.test(dashboard),
    singleScriptBundle:/platform-bundle-v114\.js\?v=114\.\d+/.test(dashboard),
    startupAssetHints:/rel="preconnect"\s+href="https:\/\/fonts\.googleapis\.com"/.test(dashboard)&&/rel="preconnect"\s+href="https:\/\/fonts\.gstatic\.com"\s+crossorigin/.test(dashboard)&&/rel="preload"\s+href="css\/platform-tail-v114\.css\?v=114\.\d+"\s+as="style"/.test(dashboard)&&/rel="preload"\s+href="js\/platform-bundle-v114\.js\?v=114\.\d+"\s+as="script"/.test(dashboard),
    communityIncluded:/community-profile-v38\.js/.test(dashboardBundleSource),
    singleChatSendOwner:[...communitySource.matchAll(/window\.v38Send=/g)].length===1&&[...communitySource.matchAll(/window\.v93Composer=/g)].length===1,
    routeSafetyIncluded:/route-position-v113\.js/.test(dashboardBundleSource),
    mobileStylesIncluded:/messages-mobile-v107\.css/.test(dashboardTailStyles)&&/mobile-first-v112\.css/.test(dashboardTailStyles)
  },
  warnings
};
console.log(JSON.stringify({checks,missing,syntax,inlineSyntax},null,2));
if(missing.length||syntax.length||inlineSyntax.length||fabricatedFallbacks.length||checks.unresolvedCoinTitle||Object.values(serverInvariants).some(value=>!value)||Object.values(mobileAndAccountInvariants).some(value=>!value)||Object.values(curriculumPresentationInvariants).some(value=>!value)||Object.values(routePositionInvariants).some(value=>!value)||Object.values(learnerTwoFactorInvariants).some(value=>!value)||Object.values(accountJourneyInvariants).some(value=>!value)||Object.values(messageAlertInvariants).some(value=>!value)||Object.values(communityHoldInvariants).some(value=>!value)||Object.values(walletExperienceInvariants).some(value=>!value)||Object.values(launchPreparationInvariants).some(value=>!value)||Object.values(checks.dashboardBundles).some(value=>!value))process.exitCode=1;
