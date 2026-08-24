/* VE LORA v96 — keep the mobile Community message field reliably focusable. */
(()=>{
  'use strict';
  let blurTimer=0;
  const messageField=target=>target instanceof Element?target.closest('#v38-message'):null;
  const setComposerFocus=field=>{
    if(!(field instanceof HTMLTextAreaElement))return;
    document.documentElement.classList.add('v96-composer-focus');
    document.body.classList.add('v96-composer-focus');
    if(document.activeElement!==field)field.focus({preventScroll:true});
    window.v93Composer?.(field);
  };
  document.addEventListener('pointerdown',event=>{
    const field=messageField(event.target);
    if(field)requestAnimationFrame(()=>setComposerFocus(field));
  },true);
  document.addEventListener('focusin',event=>{
    const field=messageField(event.target);
    if(!field)return;
    clearTimeout(blurTimer);
    setComposerFocus(field);
  },true);
  document.addEventListener('focusout',event=>{
    if(!messageField(event.target))return;
    clearTimeout(blurTimer);
    blurTimer=window.setTimeout(()=>{
      if(document.activeElement?.id!=='v38-message'){
        document.documentElement.classList.remove('v96-composer-focus');
        document.body.classList.remove('v96-composer-focus');
      }
    },160);
  },true);
})();
