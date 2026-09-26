import { env } from './config.mjs';

const positiveInt=(value,fallback)=>{const number=Number(value);return Number.isInteger(number)&&number>0?number:fallback};
const dateValue=value=>{const time=Date.parse(String(value||''));return Number.isFinite(time)?time:null};

export function pricingConfig(now=Date.now()){
  const normal={premium:positiveInt(env.PREMIUM_NORMAL_PRICE_KES,2499),pro:positiveInt(env.PRO_NORMAL_PRICE_KES,4999)};
  const launch={premium:positiveInt(env.PREMIUM_LAUNCH_PRICE_KES,1499),pro:positiveInt(env.PRO_LAUNCH_PRICE_KES,2999)};
  const startsAt=dateValue(env.LAUNCH_PRICE_START),endsAt=dateValue(env.LAUNCH_PRICE_END);
  const mode=String(env.LAUNCH_OFFER_MODE||'first-50').trim().toLowerCase();
  const allocationLaunch=mode==='first-50';
  const dateLaunch=mode==='date-window'&&Boolean(startsAt&&endsAt&&startsAt<=now&&now<=endsAt);
  const launchActive=allocationLaunch||dateLaunch;
  // Selar's first-50 allocation is monitored manually until an entitlement webhook exists.
  return{currency:'KES',oneTime:true,normal,launch,active:launchActive?launch:normal,launchActive,launchMode:allocationLaunch?'first-50':(dateLaunch?'date-window':'standard'),launchLimit:allocationLaunch?50:null,startsAt:startsAt?new Date(startsAt).toISOString():null,endsAt:endsAt?new Date(endsAt).toISOString():null};
}

export function pricingQuote(db,user,plan,now=Date.now()){
  if(!['premium','pro'].includes(plan))throw Error('Choose Premium or Pro.');
  const pricing=pricingConfig(now),current=user?.plan||'explorer';
  if(current==='pro'||(current==='premium'&&plan==='premium'))throw Error('This account already has this access level.');
  let amount=pricing.active[plan],upgradeCredit=0,kind='new-access';
  if(current==='premium'&&plan==='pro'){
    const paid=(db?.purchases||[]).filter(item=>item.userId===user.id&&item.plan==='premium'&&item.status==='paid'&&item.currency==='KES').sort((a,b)=>Date.parse(b.paidAt||b.createdAt)-Date.parse(a.paidAt||a.createdAt))[0];
    upgradeCredit=Math.min(amount,Math.max(0,Math.round(Number(paid?.amount)||0)));
    amount=Math.max(1,amount-upgradeCredit);kind='premium-to-pro';
  }
  return{plan,currentPlan:current,amount,currency:'KES',kind,upgradeCredit,quotedAt:new Date(now).toISOString(),launchActive:pricing.launchActive};
}

export function stripePriceId(quote){
  if(quote.kind==='premium-to-pro')return env.STRIPE_PREMIUM_TO_PRO_PRICE_ID||'';
  if(quote.launchActive)return quote.plan==='pro'?(env.STRIPE_PRO_LAUNCH_PRICE_ID||env.STRIPE_PRO_PRICE_ID):(env.STRIPE_PREMIUM_LAUNCH_PRICE_ID||env.STRIPE_PREMIUM_PRICE_ID);
  return quote.plan==='pro'?env.STRIPE_PRO_PRICE_ID:env.STRIPE_PREMIUM_PRICE_ID;
}
