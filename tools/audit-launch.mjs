import { existsSync, readFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';

const root=normalize(join(import.meta.dirname,'..'));
const pages=['index.html','login.html','register.html','verify-email.html','forgot-password.html','our-story.html','admin.html','velora-dashboard-upgraded.html'];
const missing=[],scripts=new Set(),warnings=[],inlineSyntax=[];
for(const page of pages){
  const full=join(root,page),html=readFileSync(full,'utf8');
  for(const match of html.matchAll(/(?:src|href)=["']([^"'?#]+)["']/g)){
    const ref=match[1];
    if(/^(?:https?:|mailto:|tel:|#|data:)/i.test(ref)||ref.includes('${'))continue;
    const asset=normalize(join(dirname(full),ref));
    if(!existsSync(asset))missing.push(`${page} -> ${ref}`);
    if(extname(asset)==='.js')scripts.add(asset);
  }
  let inlineIndex=0;
  for(const match of html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)){
    inlineIndex++;
    try{new vm.Script(match[1],{filename:`${page}:inline-${inlineIndex}`})}catch(error){inlineSyntax.push(`${page} inline script ${inlineIndex}: ${String(error.message).split('\n')[0]}`)}
  }
  if(html.includes('cdn.tailwindcss.com'))warnings.push(`${page}: Tailwind development CDN`);
}
const syntax=[];
for(const script of scripts){const result=spawnSync(process.execPath,['--check',script],{encoding:'utf8'});if(result.status!==0)syntax.push(`${script.slice(root.length+1)}: ${String(result.stderr).split('\n')[0]}`)}
for(const script of ['backend/server.mjs','backend/config.mjs','backend/providers.mjs']){const full=join(root,script),result=spawnSync(process.execPath,['--check',full],{encoding:'utf8'});if(result.status!==0)syntax.push(`${script}: ${String(result.stderr).split('\n')[0]}`)}
const dashboard=readFileSync(join(root,'velora-dashboard-upgraded.html'),'utf8');
const server=readFileSync(join(root,'backend/server.mjs'),'utf8');
const configSource=readFileSync(join(root,'backend/config.mjs'),'utf8');
const adminSessionFiles=['admin-login.html','js/admin-control-v21.js','js/admin-live-v36.js','js/admin-reports-v45.js','js/admin-feedback-v80.js','js/founder-control-v81.js'];
const adminSessionSources=adminSessionFiles.map(file=>readFileSync(join(root,file),'utf8'));
const trustSources=[dashboard,readFileSync(join(root,'js/platform-application.js'),'utf8'),readFileSync(join(root,'js/dashboard-premium-v2.js'),'utf8')].join('\n');
const fabricatedFallbackTokens=['1,284 members learning','CryptoKing','VeloraMaster','BlockHunter','Mentor Maya','Amina K.','Kelvin R.','Verification ID: VL-','Daily Login Bonus'];
const fabricatedFallbacks=fabricatedFallbackTokens.filter(token=>trustSources.includes(token));
const serverInvariants={
  authenticatedPrivateApi:/const user = requireUser\(req, res, db\); if \(!user\) return;/.test(server),
  adminMfaGate:/path\.startsWith\('\/api\/admin'\) && !requireAdmin\(user,res\)/.test(server),
  tierCheckedProgress:/reward\.denied[\s\S]{0,180}requires \$\{reward\.denied\} membership/.test(server),
  serverIssuedCertificates:/function issueEligibleCertificates\(db,user\)/.test(server)&&/certificateRequirements\(certificateId\)\.every/.test(server),
  serializedStateMutations:/serializeMutation\(work\)/.test(server)&&/mutatesState\(req\.method,url\.pathname\)/.test(server),
  requestTracing:/x-request-id/.test(server)&&/recordServerError\(error,req/.test(server),
  verifiedEmailRequired:/if\(!user\.emailVerifiedAt\)return send\(res,403/.test(server),
  paymentWebhookVerification:/stripeEvent\(await rawBody\(req\),req\.headers\['stripe-signature'\]\)/.test(server)&&/secureTextMatch\(query\.get\('token'\),env\.MPESA_CALLBACK_TOKEN\)/.test(server)&&/receipt uniqueness|duplicate/i.test(server),
  isolatedAdminSession:adminSessionSources.every(source=>source.includes('velora-admin-session-token')&&!source.includes("'velora-session-token'")),
  comprehensiveLaunchGate:['PAYMENT_E2E_VERIFIED_AT','LEGAL_APPROVED_AT','BACKUP_RESTORE_VERIFIED_AT','DEVICE_MATRIX_VERIFIED_AT','SECURITY_REVIEW_APPROVED_AT','ACCESSIBILITY_REVIEW_APPROVED_AT'].every(name=>configSource.includes(name))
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
  warnings
};
console.log(JSON.stringify({checks,missing,syntax,inlineSyntax},null,2));
if(missing.length||syntax.length||inlineSyntax.length||fabricatedFallbacks.length||checks.unresolvedCoinTitle||Object.values(serverInvariants).some(value=>!value))process.exitCode=1;
