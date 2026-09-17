import { env, brevoEmailConfigured, resendEmailConfigured, smtpEmailConfigured } from './config.mjs';
import tls from 'node:tls';

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));

const emailShell = ({ eyebrow, title, content }) => `<div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:auto;padding:34px;background:#0b1120;color:#eef1f8;border:1px solid #2c3851;border-radius:20px"><div style="color:#c3a4ff;font-weight:900;letter-spacing:2px">${eyebrow}</div><h1 style="font-size:25px;line-height:1.25">${title}</h1>${content}</div>`;

const cleanHeader=value=>String(value||'').replace(/[\r\n]+/g,' ').trim();
const smtpAddress=value=>{
  const match=String(value||'').match(/<\s*([^<>\s]+@[^<>\s]+)\s*>/)||String(value||'').match(/([^<>\s]+@[^<>\s]+)/);
  return match?match[1]:'';
};
const providerSender=value=>{
  const raw=cleanHeader(value),email=smtpAddress(raw);
  const display=raw.replace(/\s*<[^<>]+>\s*$/,'').replace(/^['"]|['"]$/g,'').trim();
  return { email, name: display || 'CRESTELIER' };
};
const smtpReply=(socket,buffer)=>new Promise((resolve,reject)=>{
  const timeout=setTimeout(()=>{cleanup();reject(Error('SMTP timed out while sending the verification email.'))},15_000);
  const cleanup=()=>{clearTimeout(timeout);socket.off('data',onData);socket.off('error',onError)};
  const onError=error=>{cleanup();reject(error)};
  const onData=chunk=>{
    buffer.value+=chunk.toString('utf8');
    const lines=buffer.value.split(/\r?\n/);
    buffer.value=lines.pop()||'';
    for(const line of lines){
      if(!/^\d{3}[ -]/.test(line))continue;
      if(line[3]===' '){cleanup();resolve({code:Number(line.slice(0,3)),line})}
    }
  };
  socket.on('data',onData);socket.once('error',onError);
});
const smtpExpect=async(socket,buffer,command,accepted)=>{
  if(command)socket.write(`${command}\r\n`);
  const reply=await smtpReply(socket,buffer);
  if(!accepted.includes(reply.code))throw Error(`SMTP rejected email delivery (${reply.code}).`);
  return reply;
};
async function deliverViaSmtp({to,subject,html,idempotencyKey}){
  const host=String(env.SMTP_HOST||'').trim(),port=Math.max(1,Math.min(65535,Number(env.SMTP_PORT)||465));
  const username=String(env.SMTP_USER||'').trim(),password=String(env.SMTP_PASS||'').replace(/\s/g,''),from=cleanHeader(env.SMTP_FROM||username),fromAddress=smtpAddress(from);
  if(!host||!username||!password||!fromAddress)return{configured:false};
  const recipient=smtpAddress(to);if(!recipient)throw Error('SMTP recipient is invalid.');
  const socket=tls.connect({host,port,servername:host,rejectUnauthorized:true});
  const buffer={value:''};
  try{
    await smtpExpect(socket,buffer,null,[220]);
    await smtpExpect(socket,buffer,'EHLO crestelier.app',[250]);
    await smtpExpect(socket,buffer,'AUTH LOGIN',[334]);
    await smtpExpect(socket,buffer,Buffer.from(username).toString('base64'),[334]);
    await smtpExpect(socket,buffer,Buffer.from(password).toString('base64'),[235]);
    await smtpExpect(socket,buffer,`MAIL FROM:<${fromAddress}>`,[250]);
    await smtpExpect(socket,buffer,`RCPT TO:<${recipient}>`,[250,251]);
    await smtpExpect(socket,buffer,'DATA',[354]);
    const encoded=Buffer.from(String(html),'utf8').toString('base64').match(/.{1,76}/g)?.join('\r\n')||'';
    const message=[`From: ${from}`,`To: ${recipient}`,`Subject: ${cleanHeader(subject)}`,'MIME-Version: 1.0','Content-Type: text/html; charset=UTF-8','Content-Transfer-Encoding: base64',`Message-ID: <${cleanHeader(idempotencyKey)}@crestelier.app>`,'',encoded,'.'].join('\r\n');
    await smtpExpect(socket,buffer,message,[250]);
    await smtpExpect(socket,buffer,'QUIT',[221]);
    return{configured:true,provider:'smtp'};
  }catch(error){
    console.error('Transactional SMTP delivery failed:',error.message);
    throw error;
  }finally{socket.destroy()}
}
async function deliverViaResend({ to, subject, html, idempotencyKey }) {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${env.RESEND_API_KEY}`,
      'content-type': 'application/json',
      'idempotency-key': idempotencyKey
    },
    body: JSON.stringify({ from: env.RESEND_FROM, to: [to], subject, html })
  });
  if (!response.ok) {
    const details=await response.json().catch(()=>({}));
    const message=cleanHeader(details.message||details.name||'Unknown provider error').slice(0,240);
    console.error(`Transactional Resend delivery failed (${response.status}): ${message}`);
    throw Error(`Email provider returned ${response.status}.`);
  }
  return { configured: true, provider:'resend', id: (await response.json()).id };
}
async function deliverViaBrevo({ to, subject, html, idempotencyKey }) {
  const sender=providerSender(env.BREVO_FROM),recipient=smtpAddress(to);
  if(!sender.email||!recipient)return { configured:false };
  const response=await fetch('https://api.brevo.com/v3/smtp/email',{
    method:'POST',
    headers:{
      accept:'application/json',
      'api-key':env.BREVO_API_KEY,
      'content-type':'application/json',
      'idempotency-key':cleanHeader(idempotencyKey)
    },
    body:JSON.stringify({sender,to:[{email:recipient}],subject,htmlContent:html}),
    signal:AbortSignal.timeout(15_000)
  });
  if(!response.ok){
    const details=await response.json().catch(()=>({}));
    const message=cleanHeader(details.message||details.code||'Unknown provider error').slice(0,240);
    console.error(`Transactional Brevo delivery failed (${response.status}): ${message}`);
    throw Error(`Email provider returned ${response.status}.`);
  }
  const result=await response.json().catch(()=>({}));
  return { configured:true, provider:'brevo', id:result.messageId||null };
}
async function deliver(message) {
  // Brevo uses HTTPS, so it works on Render's Free plan where SMTP ports are
  // blocked. Resend and SMTP remain fallbacks for a later verified domain or a
  // paid host.
  if(brevoEmailConfigured())return deliverViaBrevo(message);
  if(resendEmailConfigured())return deliverViaResend(message);
  if(smtpEmailConfigured())return deliverViaSmtp(message);
  return { configured: false };
}

const primaryButton = (href, label) => `<a href="${escapeHtml(href)}" style="display:inline-block;margin:18px 0;padding:13px 20px;border-radius:10px;background:linear-gradient(135deg,#8158e7,#5a37cc);color:white;text-decoration:none;font-weight:800">${label}</a>`;
const safetyNote = copy => `<p style="margin-top:25px;color:#8290aa;font-size:12px;line-height:1.6">${copy}</p>`;

export async function sendWelcomeEmail(user) {
  const origin = env.APP_ORIGIN || env.RENDER_EXTERNAL_URL || 'http://127.0.0.1:3000';
  return deliver({
    to: user.email,
    subject: 'Welcome to CRESTELIER',
    idempotencyKey: `welcome-${user.id}`,
    html: emailShell({
      eyebrow: 'CRESTELIER ACADEMY',
      title: `Welcome, ${escapeHtml(user.name)}.`,
      content: `<p style="color:#aab5c8;line-height:1.7">Your Explorer account is ready. Begin with Crypto Basics, build a verifiable learning process, and practise without risking capital.</p>${primaryButton(`${origin}/login.html`, 'Open CRESTELIER')}`
    })
  });
}

export async function sendEmailVerification(user, verifyUrl, requestId) {
  return deliver({
    to: user.email,
    subject: 'Verify your CRESTELIER email',
    idempotencyKey: `email-verification-${requestId}`,
    html: emailShell({
      eyebrow: 'CRESTELIER ACCOUNT',
      title: 'Verify your email address',
      content: `<p style="color:#aab5c8;line-height:1.7">Hello ${escapeHtml(user.name)}, confirm this email to activate your Explorer account and protect your learning identity.</p>${primaryButton(verifyUrl, 'Verify my email')}<p style="color:#aab5c8;line-height:1.7">This link expires in 24 hours and works once. If you did not create this account, ignore this email.</p>${safetyNote('CRESTELIER will never ask for your password, security code, private key or recovery phrase.')}`
    })
  });
}

export async function sendLearningCheckInEmail(user, kind, careId) {
  const origin = env.APP_ORIGIN || env.RENDER_EXTERNAL_URL || 'http://127.0.0.1:3000';
  const paused = kind === 'learning-pause';
  return deliver({
    to: user.email,
    subject: paused ? 'Your Crestelier learning space is here when you are ready' : 'Your first Crestelier lesson is ready',
    idempotencyKey: `student-care-${careId}`,
    html: emailShell({
      eyebrow: 'CRESTELIER STUDENT CARE',
      title: paused ? 'There is no pressure to rush.' : 'A gentle first step is waiting for you.',
      content: paused
        ? `<p style="color:#aab5c8;line-height:1.7">Hello ${escapeHtml(user.name)}, if life became busy, that is completely okay. Your learning progress is still here, and you can return whenever it feels right.</p>${primaryButton(`${origin}/login.html`, 'Continue learning')}<p style="color:#aab5c8;line-height:1.7">If something about Crestelier made it difficult to return, your honest feedback will help us improve. You can share feedback inside your account whenever you are ready.</p>${safetyNote('You are receiving this because you enabled Learning check-ins in Crestelier settings. You can turn them off anytime. Crestelier will never ask for your password, private key, recovery phrase or security code.')}`
        : `<p style="color:#aab5c8;line-height:1.7">Hello ${escapeHtml(user.name)}, you created your learning space, and we would love to make the first step feel easy. Start with one calm lesson—Evolution of Money—whenever you are ready.</p>${primaryButton(`${origin}/login.html`, 'Begin Lesson 1')}<p style="color:#aab5c8;line-height:1.7">If something about Crestelier made it difficult to begin, your honest feedback will help us improve. You can share feedback inside your account whenever you are ready.</p>${safetyNote('You are receiving this because you enabled Learning check-ins in Crestelier settings. You can turn them off anytime. Crestelier will never ask for your password, private key, recovery phrase or security code.')}`
    })
  });
}

export async function sendAdminLoginCode(user, code, challengeId) {
  return deliver({
    to: user.email,
    subject: `${code} is your CRESTELIER Admin security code`,
    idempotencyKey: `admin-login-${challengeId}`,
    html: emailShell({
      eyebrow: 'CRESTELIER FOUNDER CONTROL',
      title: 'Confirm your administrator sign-in',
      content: `<p style="color:#aab5c8;line-height:1.7">Hello ${escapeHtml(user.name)}, enter this one-time code on the secure CRESTELIER Admin page:</p><div style="margin:24px 0;padding:20px;text-align:center;border-radius:14px;background:#141d31;color:#f1c96c;font-size:34px;font-weight:900;letter-spacing:9px">${escapeHtml(code)}</div><p style="color:#aab5c8;line-height:1.7">The code expires in 10 minutes and works once. If you did not try to sign in, ignore this email and review your account security.</p>${safetyNote('Never share this code. CRESTELIER will never ask for your password or this code by message or phone.')}`
    })
  });
}

export async function sendPasswordResetEmail(user, resetUrl, requestId) {
  return deliver({
    to: user.email,
    subject: 'Reset your CRESTELIER password',
    idempotencyKey: `password-reset-${requestId}`,
    html: emailShell({
      eyebrow: 'CRESTELIER ACCOUNT SECURITY',
      title: 'Reset your password',
      content: `<p style="color:#aab5c8;line-height:1.7">Hello ${escapeHtml(user.name)}, use the secure button below to choose a new password. This link expires in 30 minutes and works once.</p>${primaryButton(resetUrl, 'Choose a new password')}<p style="color:#aab5c8;line-height:1.7">If you did not request this, you can safely ignore this email. Your current password remains unchanged.</p>${safetyNote('CRESTELIER will never ask you to send your password, security code, private key or recovery phrase.')}`
    })
  });
}

export async function sendStudentSecurityCode(user, code, challengeId, purpose = 'login') {
  const action = purpose === 'enable' ? 'enable two-step verification' : purpose === 'disable' ? 'disable two-step verification' : 'finish signing in';
  return deliver({
    to: user.email,
    subject: `${code} is your CRESTELIER security code`,
    idempotencyKey: `student-security-${challengeId}`,
    html: emailShell({
      eyebrow: 'CRESTELIER ACCOUNT SECURITY',
      title: 'Confirm it is you',
      content: `<p style="color:#aab5c8;line-height:1.7">Hello ${escapeHtml(user.name)}, enter this one-time code to ${action}:</p><div style="margin:24px 0;padding:20px;text-align:center;border-radius:14px;background:#141d31;color:#f1c96c;font-size:34px;font-weight:900;letter-spacing:9px">${escapeHtml(code)}</div><p style="color:#aab5c8;line-height:1.7">It expires in 10 minutes and works once. If you did not request this, ignore the email and change your password.</p>${safetyNote('Never share this code. CRESTELIER will never ask for it by message or phone.')}`
    })
  });
}
