import fs from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const html = fs.readFileSync(new URL('velora-dashboard-upgraded.html', root), 'utf8');
const start = html.indexOf('const curriculum = {');
const endMarker = 'Object.entries(coinProfiles).forEach(([key, profile]) => { curriculum[`${key}-academy`] = buildCoinAcademy(key, profile); });';
const end = html.indexOf(endMarker, start) + endMarker.length;
if (start < 0 || end < endMarker.length) throw new Error('Curriculum block not found.');

const context = {
  console,
  window: {},
  document: { readyState: 'loading', addEventListener() {}, getElementById() { return null; }, querySelectorAll() { return []; } },
  MutationObserver: class { observe() {} },
  requestAnimationFrame(callback) { callback(); },
  localStorage: { getItem() { return null; }, setItem() {} },
  setTimeout(callback) { callback(); }
};
vm.createContext(context);
let curriculumSource = html.slice(start, end)
  .replace('const curriculum =', 'globalThis.curriculum =')
  .replace('const coinProfiles =', 'globalThis.coinProfiles =');
vm.runInContext(curriculumSource, context, { filename: 'curriculum-inline.js' });
vm.runInContext(fs.readFileSync(new URL('js/academy-grounding-v58.js', root), 'utf8'), context, { filename: 'academy-grounding-v58.js' });
vm.runInContext(fs.readFileSync(new URL('js/academy-masterpiece-v26.js', root), 'utf8'), context, { filename: 'academy-masterpiece-v26.js' });

const audit = context.window.v26AuditCurriculum();
const courses = Object.entries(context.curriculum).map(([id, course]) => ({ id, title: course.title, lessons: course.lessons.length }));
const result = {
  ...audit,
  courseCount: courses.length,
  courses,
  duplicateQuestionCount: audit.questionCount - audit.uniqueQuestions,
  duplicateAnswerCount: audit.answerCount - audit.uniqueAnswers
};
if (process.argv.includes('--write-report')) {
  const lines = [
    '# VE LORA 204-Lesson Quality Audit',
    '',
    `Generated: ${new Date().toISOString().slice(0, 10)}`,
    '',
    '## Result',
    '',
    `- Courses: ${result.courseCount}`,
    `- Lessons: ${result.lessonCount}`,
    `- Mastery questions: ${result.questionCount} (${result.uniqueQuestions} unique)`,
    `- Answer choices: ${result.answerCount} (${result.uniqueAnswers} unique)`,
    `- Lessons below 6/7 before rebuild: ${result.belowSixBefore}`,
    `- Lessons below 6/7 after rebuild: ${result.belowSixAfter}`,
    '',
    '## Rating standard',
    '',
    'Each lesson is evaluated for topic specificity, conceptual mechanism, measurable evidence, trade-offs, realistic crypto context, safe interactive practice, tier-appropriate depth, retrieval practice, and lesson-grounded assessment. The rating is a curriculum-design audit, not a guarantee of investment outcomes or a substitute for independent specialist review of changing protocol facts.',
    '',
    '## Lesson-by-lesson record',
    '',
    '| # | Academy | Lesson | Tier | Before | After | Action |',
    '|---:|---|---|---|---:|---:|---|',
    ...result.lessons.map((item,index)=>`| ${index+1} | ${item.course.replaceAll('|','/')} | ${item.lesson.replaceAll('|','/')} | ${item.tier} | ${item.before}/7 | ${item.after}/7 | ${item.action} |`)
  ];
  fs.writeFileSync(new URL('CURRICULUM-204-QUALITY-AUDIT.md', root), lines.join('\n') + '\n');
}
console.log(JSON.stringify(result, null, 2));
