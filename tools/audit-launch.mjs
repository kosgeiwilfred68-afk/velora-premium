import { existsSync, readFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { spawnSync } from 'node:child_process';

const root=normalize(join(import.meta.dirname,'..'));
const pages=['index.html','login.html','register.html','verify-email.html','forgot-password.html','our-story.html','admin.html','velora-dashboard-upgraded.html'];
const missing=[],scripts=new Set(),warnings=[];
for(const page of pages){
  const full=join(root,page),html=readFileSync(full,'utf8');
  for(const match of html.matchAll(/(?:src|href)=["']([^"'?#]+)["']/g)){
    const ref=match[1];
    if(/^(?:https?:|mailto:|tel:|#|data:)/i.test(ref)||ref.includes('${'))continue;
    const asset=normalize(join(dirname(full),ref));
    if(!existsSync(asset))missing.push(`${page} -> ${ref}`);
    if(extname(asset)==='.js')scripts.add(asset);
  }
  if(html.includes('cdn.tailwindcss.com'))warnings.push(`${page}: Tailwind development CDN`);
}
const syntax=[];
for(const script of scripts){const result=spawnSync(process.execPath,['--check',script],{encoding:'utf8'});if(result.status!==0)syntax.push(`${script.slice(root.length+1)}: ${String(result.stderr).split('\n')[0]}`)}
for(const script of ['backend/server.mjs','backend/config.mjs','backend/providers.mjs']){const full=join(root,script),result=spawnSync(process.execPath,['--check',full],{encoding:'utf8'});if(result.status!==0)syntax.push(`${script}: ${String(result.stderr).split('\n')[0]}`)}
const dashboard=readFileSync(join(root,'velora-dashboard-upgraded.html'),'utf8');
const checks={
  pages:pages.length,
  activeScripts:scripts.size,
  missingAssets:missing.length,
  syntaxFailures:syntax.length,
  unresolvedCoinTitle:dashboard.includes("['How the ${profile.name} Network Works'"),
  securityHeaders:/content-security-policy/.test(readFileSync(join(root,'backend/server.mjs'),'utf8')),
  warnings
};
console.log(JSON.stringify({checks,missing,syntax},null,2));
if(missing.length||syntax.length||checks.unresolvedCoinTitle)process.exitCode=1;
