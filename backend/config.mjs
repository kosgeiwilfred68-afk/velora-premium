import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here=fileURLToPath(new URL('.',import.meta.url));
async function localEnv(){try{const raw=await readFile(join(here,'..','.env'),'utf8');return Object.fromEntries(raw.split(/\r?\n/).map(line=>line.trim()).filter(line=>line&&!line.startsWith('#')&&line.includes('=')).map(line=>{const i=line.indexOf('=');return[line.slice(0,i).trim(),line.slice(i+1).trim()]}))}catch{return{}}}
// Automated tests must never inherit production provider keys from the local
// .env file. Explicit process variables remain available to the test runner.
const fileEnv=String(process.env.NODE_ENV||'').toLowerCase()==='test'?{}:await localEnv();
export const env=new Proxy({}, {get:(_,key)=>process.env[key]||fileEnv[key]||''});
const supabaseServerKey=()=>env.SUPABASE_SECRET_KEY||env.SUPABASE_SERVICE_ROLE_KEY;
const selarConfigured=()=>String(env.SELAR_WEBHOOK_TOKEN||'').trim().length>=24;
export const resendEmailConfigured=()=>Boolean(env.RESEND_API_KEY&&env.RESEND_FROM);
export const smtpEmailConfigured=()=>Boolean(env.SMTP_HOST&&env.SMTP_USER&&env.SMTP_PASS);
// Brevo uses HTTPS, which remains available on Render's Free service while
// outbound SMTP ports are intentionally blocked there.
export const brevoEmailConfigured=()=>Boolean(env.BREVO_API_KEY&&env.BREVO_FROM);
export const transactionalEmailConfigured=()=>brevoEmailConfigured()||resendEmailConfigured()||smtpEmailConfigured();
// Google sign-in is optional. The application keeps it disabled until both
// server-only OAuth values are present, so learners never see a button that
// leads to a dead or partially configured flow.
export const googleOAuthConfigured=()=>Boolean(env.GOOGLE_OAUTH_CLIENT_ID&&env.GOOGLE_OAUTH_CLIENT_SECRET);
export const providerStatus=()=>({
  database:Boolean(env.SUPABASE_URL&&supabaseServerKey()),
  realtime:Boolean(env.SUPABASE_URL&&env.SUPABASE_PUBLISHABLE_KEY),
  media:Boolean(env.SUPABASE_URL&&supabaseServerKey()&&env.SUPABASE_MEDIA_BUCKET),
  payments:Boolean((env.STRIPE_SECRET_KEY&&env.STRIPE_WEBHOOK_SECRET&&env.STRIPE_PREMIUM_PRICE_ID&&env.STRIPE_PRO_PRICE_ID)||(env.MPESA_CONSUMER_KEY&&env.MPESA_CONSUMER_SECRET&&env.MPESA_SHORTCODE&&env.MPESA_PASSKEY&&env.MPESA_CALLBACK_URL&&env.MPESA_CALLBACK_TOKEN)||selarConfigured()),
  stripe:Boolean(env.STRIPE_SECRET_KEY&&env.STRIPE_WEBHOOK_SECRET&&env.STRIPE_PREMIUM_PRICE_ID&&env.STRIPE_PRO_PRICE_ID),
  mpesa:Boolean(env.MPESA_CONSUMER_KEY&&env.MPESA_CONSUMER_SECRET&&env.MPESA_SHORTCODE&&env.MPESA_PASSKEY&&env.MPESA_CALLBACK_URL&&env.MPESA_CALLBACK_TOKEN),
  selar:selarConfigured(),
  email:transactionalEmailConfigured(),
  googleOAuth:googleOAuthConfigured(),
  markets:true
});
const verifiedDate=value=>{
  const raw=String(value||'').trim(),time=Date.parse(raw);
  return Boolean(raw&&Number.isFinite(time)&&time<=Date.now());
};
export const launchReadiness=()=>{
  const providers=providerStatus(),publicOrigin=String(env.APP_ORIGIN||env.RENDER_EXTERNAL_URL||''),support=String(env.SUPPORT_EMAIL||'').trim();
  const checks={
    productionRuntime:String(env.NODE_ENV).toLowerCase()==='production',
    secureOrigin:/^https:\/\//i.test(publicOrigin),
    strongSessionSecret:Boolean(env.SESSION_SECRET&&env.SESSION_SECRET!=='development-only-change-before-production'&&env.SESSION_SECRET!=='replace-this-with-a-long-random-secret-before-production'&&String(env.SESSION_SECRET).length>=32),
    database:providers.database,
    transactionalEmail:providers.email,
    supportContact:/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(support),
    payments:providers.payments,
    marketData:providers.markets,
    paymentFlowVerified:verifiedDate(env.PAYMENT_E2E_VERIFIED_AT),
    legalApproval:verifiedDate(env.LEGAL_APPROVED_AT),
    backupRestoreVerified:verifiedDate(env.BACKUP_RESTORE_VERIFIED_AT),
    physicalDeviceMatrix:verifiedDate(env.DEVICE_MATRIX_VERIFIED_AT),
    independentSecurityReview:verifiedDate(env.SECURITY_REVIEW_APPROVED_AT),
    independentAccessibilityReview:verifiedDate(env.ACCESSIBILITY_REVIEW_APPROVED_AT)
  };
  return{ready:Object.values(checks).every(Boolean),checks};
};
