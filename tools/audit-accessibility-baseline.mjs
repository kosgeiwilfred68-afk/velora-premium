import { readFileSync } from 'node:fs';
import { join, normalize } from 'node:path';

const root = normalize(join(import.meta.dirname, '..'));
const pages = [
  'index.html',
  'login.html',
  'register.html',
  'verify-email.html',
  'forgot-password.html',
  'admin-login.html',
  'admin.html',
  'certificate-verify.html',
  'velora-dashboard-upgraded.html',
  'our-story.html',
  'terms.html',
  'privacy.html',
  'refunds.html',
  'disclaimer.html',
  'community-guidelines.html'
];

const failures = [];
const results = [];

for (const page of pages) {
  const source = readFileSync(join(root, page), 'utf8');
  const images = [...source.matchAll(/<img\b[^>]*>/gi)];
  const missingAlt = images.filter(match => !/\balt\s*=/i.test(match[0])).length;
  const checks = {
    language: /<html\s+lang=["'][^"']+["']/i.test(source),
    title: /<title>\s*[^<]+\s*<\/title>/i.test(source),
    viewport: /<meta\s+name=["']viewport["']/i.test(source),
    imageTextAlternatives: missingAlt === 0
  };
  for (const [name, passed] of Object.entries(checks)) {
    if (!passed) failures.push(`${page}: ${name}`);
  }
  results.push({ page, images: images.length, ...checks });
}

console.log(JSON.stringify({
  status: failures.length ? 'failed' : 'passed',
  scope: 'Automated baseline only. It does not replace independent keyboard, screen-reader, contrast, zoom/reflow, touch-target, or real-device testing.',
  pages: results,
  failures
}, null, 2));

if (failures.length) process.exitCode = 1;
