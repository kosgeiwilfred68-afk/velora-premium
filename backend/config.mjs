import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here=fileURLToPath(new URL('.',import.meta.url));
async function localEnv(){try{const raw=await readFile(join(here,'..','.env'),'utf8');return Object.fromEntries(raw.split(/\r?\n/).map(line=>line.trim()).filter(line=>line&&!line.startsWith('#')&&line.includes('=')).map(line=>{const i=line.indexOf('=');return[line.slice(0,i).trim(),line.slice(i+1).trim()]}))}catch{return{}}}
const fileEnv=await localEnv();
export const env=new Proxy({}, {get:(_,key)=>process.env[key]||fileEnv[key]||''});
const supabaseServerKey=()=>env.SUPABASE_SECRET_KEY||env.SUPABASE_SERVICE_ROLE_KEY;
export const providerStatus=()=>({
  ai:Boolean(env.OPENAI_API_KEY),
  database:Boolean(env.SUPABASE_URL&&supabaseServerKey()),
  realtime:Boolean(env.SUPABASE_URL&&env.SUPABASE_PUBLISHABLE_KEY),
  media:Boolean(env.SUPABASE_URL&&supabaseServerKey()&&env.SUPABASE_MEDIA_BUCKET),
  payments:Boolean((env.STRIPE_SECRET_KEY&&env.STRIPE_WEBHOOK_SECRET&&env.STRIPE_PREMIUM_PRICE_ID&&env.STRIPE_PRO_PRICE_ID)||(env.MPESA_CONSUMER_KEY&&env.MPESA_CONSUMER_SECRET&&env.MPESA_SHORTCODE&&env.MPESA_PASSKEY&&env.MPESA_CALLBACK_URL&&env.MPESA_PREMIUM_AMOUNT_KES&&env.MPESA_PRO_AMOUNT_KES)),
  stripe:Boolean(env.STRIPE_SECRET_KEY&&env.STRIPE_WEBHOOK_SECRET&&env.STRIPE_PREMIUM_PRICE_ID&&env.STRIPE_PRO_PRICE_ID),
  mpesa:Boolean(env.MPESA_CONSUMER_KEY&&env.MPESA_CONSUMER_SECRET&&env.MPESA_SHORTCODE&&env.MPESA_PASSKEY&&env.MPESA_CALLBACK_URL&&env.MPESA_PREMIUM_AMOUNT_KES&&env.MPESA_PRO_AMOUNT_KES),
  email:Boolean(env.RESEND_API_KEY&&env.RESEND_FROM),
  markets:true
});
