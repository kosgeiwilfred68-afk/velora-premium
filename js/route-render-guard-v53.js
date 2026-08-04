/* Keep delayed live-data responses inside the page that requested them. */
(()=>{
  'use strict';

  function install(){
    const area=document.getElementById('content-area');
    if(!area||area.dataset.vlRouteGuard==='1')return;
    const descriptor=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');
    if(!descriptor?.get||!descriptor?.set)return;

    Object.defineProperty(area,'innerHTML',{
      configurable:true,
      get(){return descriptor.get.call(this)},
      set(value){
        const html=String(value??'');
        const view=typeof currentView==='undefined'?'':currentView;
        const marketMarkup=/\bvl31(?:-|\b)/.test(html);
        const simulatorMarkup=/\bvlex(?:-|\b)/.test(html);
        if((marketMarkup&&view!=='market')||(simulatorMarkup&&view!=='simulator'))return;
        descriptor.set.call(this,value);
      }
    });
    area.dataset.vlRouteGuard='1';
  }

  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',install):install();
})();
