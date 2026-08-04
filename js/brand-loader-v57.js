/* VE LORA branded page transition. */
(()=>{const reveal=()=>requestAnimationFrame(()=>setTimeout(()=>document.documentElement.classList.remove('vl-brand-loading'),180));if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',reveal,{once:true});else reveal();setTimeout(()=>document.documentElement.classList.remove('vl-brand-loading'),5000)})();
