/* Crestelier Selar handoff: preserve the tier selection before the hosted checkout opens. */
(()=>{'use strict';
  const products={premium:'https://selar.com/0579pwl4q9',pro:'https://selar.com/13s87cs642'};
  const previous=window.vlChoosePlan;
  window.vlChoosePlan=function(plan){
    if(!products[plan])return typeof previous==='function'?previous(plan):undefined;
    localStorage.setItem('crestelier-selar-plan',plan);
    window.location.assign(products[plan]);
  };
})();
