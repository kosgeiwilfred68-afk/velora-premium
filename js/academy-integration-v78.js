/* VE LORA v78 — final 204-lesson sequencing and studio connection layer. */
(()=>{'use strict';
const plan=()=>window.vlApp?.read?.().plan||'explorer';
const allowed=tier=>window.vlApp?.allowed?.(plan(),tier||'free')??(!tier||tier==='free');
const normalizeLevel=level=>{
  if(!level?.lessons)return;
  level.lessons.forEach((lesson,index)=>{
    if(!index||lesson.status==='completed')return;
    const previous=level.lessons[index-1];
    if(previous?.status==='completed'&&allowed(lesson.requiredTier)&&lesson.status==='locked')lesson.status='current';
  });
  level.progress=Math.round(level.lessons.filter(x=>x.status==='completed').length/level.lessons.length*100);
};
const normalizeAll=()=>Object.values(window.curriculum||curriculum||{}).forEach(normalizeLevel);
const priorShowLevel=window.showLevel;
window.showLevel=function(levelId){normalizeLevel((window.curriculum||curriculum)?.[levelId]);return priorShowLevel.apply(this,arguments)};
const studioSelector='[data-v77],[data-v76],[data-v75],[data-v74],[data-v73],[data-v72],[data-v71],[data-v70],[data-v69],[data-v67],[data-v66],[data-v65],[data-v64],[data-v63],[data-v62],[data-v61],[data-v60],[data-v26-lab]';
const connectStudioShortcut=()=>{
  const launch=[...document.querySelectorAll('.v26-lab-launch footer button')].at(-1),studio=document.querySelector(studioSelector);
  if(!launch||!studio)return;
  launch.onclick=()=>studio.scrollIntoView({behavior:'smooth',block:'start'});
  launch.dataset.v78Connected='true';
};
const priorOpenLesson=window.openLesson;
window.openLesson=function(levelId,index){
  const level=(window.curriculum||curriculum)?.[levelId],lesson=level?.lessons?.[index];
  if(lesson?.status==='locked'&&index>0&&level.lessons[index-1]?.status==='completed'&&allowed(lesson.requiredTier))lesson.status='current';
  const result=priorOpenLesson.apply(this,arguments);
  requestAnimationFrame(()=>setTimeout(connectStudioShortcut,50));
  return result;
};
const priorComplete=window.vlCompleteAcademyLesson;
if(typeof priorComplete==='function')window.vlCompleteAcademyLesson=async function(levelId,index){
  const result=await priorComplete.apply(this,arguments),level=(window.curriculum||curriculum)?.[levelId],next=level?.lessons?.[index+1];
  if(level?.lessons?.[index]?.status==='completed'&&next?.status==='locked'&&allowed(next.requiredTier))next.status='current';
  return result;
};
document.addEventListener('DOMContentLoaded',()=>{normalizeAll();setTimeout(normalizeAll,500)});
})();
