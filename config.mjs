import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here=fileURLToPath(new URL('.',import.meta.url));
async function localEnv(){try{const raw=await readFile(join(here,'..','.env'),'utf8');return Object.fromEntries(raw.split(/\r?\n/).map(line=>line.trim()).filter(line=>line&&!line.startsWith('#')&&line.includes('=')).map(line=>{const i=line.indexOf('=');return[line.slice(0,i).trim(),line.slice(i+1).trim()]}))}catch{return{}}}
const fileEnv=await localEnv();
export const env=new Proxy({}, {get:(_,key)=>process.env[key]??fileEnv[key]??''});
export const providerStatus=()=>({
  database:Boolean(env.SUPABASE_URL&&env.SUPABASE_SERVICE_ROLE_KEY),
  realtime:Boolean(env.SUPABASE_URL&&env.SUPABASE_PUBLISHABLE_KEY),
  media:Boolean(env.SUPABASE_URL&&env.SUPABASE_SERVICE_ROLE_KEY&&env.SUPABASE_MEDIA_BUCKET),
  payments:Boolean(env.STRIPE_SECRET_KEY&&env.STRIPE_WEBHOOK_SECRET&&env.STRIPE_PREMIUM_PRICE_ID&&env.STRIPE_PRO_PRICE_ID),
  email:Boolean(env.RESEND_API_KEY&&env.RESEND_FROM),
  markets:Boolean(env.COINGECKO_API_KEY)
});
