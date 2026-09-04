import { env } from './config.mjs';

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));

const emailShell = ({ eyebrow, title, content }) => `<div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:auto;padding:34px;background:#0b1120;color:#eef1f8;border:1px solid #2c3851;border-radius:20px"><div style="color:#c3a4ff;font-weight:900;letter-spacing:2px">${eyebrow}</div><h1 style="font-size:25px;line-height:1.25">${title}</h1>${content}</div>`;

async function deliver({ to, subject, html, idempotencyKey }) {
  if (!env.RESEND_API_KEY || !env.RESEND_FROM) return { configured: false };
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${env.RESEND_API_KEY}`,
      'content-type': 'application/json',
      'idempotency-key': idempotencyKey
    },
    body: JSON.stringify({ from: env.RESEND_FROM, to: [to], subject, html })
  });
  if (!response.ok) throw Error(`Email provider returned ${response.status}.`);
  return { configured: true, id: (await response.json()).id };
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
