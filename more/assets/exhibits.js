'use strict';
// Links remain ordinary full-size image links in browsers without <dialog>.
(()=>{
 const one=(s,root=document)=>root.querySelector(s), many=(s,root=document)=>[...root.querySelectorAll(s)];
 const zh=document.documentElement.lang.startsWith('zh');
 const nav=one('[data-alternate]');
 const gallery=one('[data-carousel]');
 const viewer=one('dialog[data-viewer]');
 const sequence=i=>String(i).padStart(2,'0');
 let active=0, panels=[], panel=0, opener, epoch=0;
 const keyStep=(e,callback)=>{
  if(e.altKey||e.metaKey||e.ctrlKey||e.shiftKey)return;
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault();callback(e.key==='ArrowLeft'?-1:1);
  }
 };
 function touch(area,fn){
  let point;
  area.addEventListener('touchstart',e=>{
   point=e.touches.length===1?e.touches[0]:null;
  },{passive:true});
  area.addEventListener('touchend',e=>{
   if(!point||e.touches.length)return;
   const dx=e.changedTouches[0].clientX-point.clientX,dy=e.changedTouches[0].clientY-point.clientY;
   point=null;
   if(Math.abs(dx)>52&&Math.abs(dx)>Math.abs(dy)*1.65)fn(dx<0?1:-1);
  },{passive:true});
  area.addEventListener('touchcancel',()=>{point=null},{passive:true});
 }
 if(gallery){
  const slides=many('[data-slide]',gallery),controls=one('.gallery-nav',gallery);
  const current=one('[data-current]',gallery);
  const select=i=>{
   active=(i+slides.length)%slides.length;
   slides.forEach((item,j)=>item.hidden=j!==active);
   current.textContent=sequence(active+1);
  };
  const go=step=>select(active+step);
  const initial=slides.findIndex(s=>s.dataset.slide===new URL(location.href).searchParams.get('view'));
  if(initial>0)select(initial);
  if(slides.length>1){
   controls.hidden=false;
   many('[data-step]',controls).forEach(b=>b.addEventListener('click',()=>go(+b.dataset.step)));
   gallery.addEventListener('keydown',e=>{
    const inPlate=e.target.closest('[data-slide]');
    keyStep(e,s=>{
     go(s);
     if(inPlate)one('a',slides[active]).focus({preventScroll:true});
    });
   });
   touch(gallery,go);
   nav.addEventListener('click',()=>{
    const url=new URL(nav.href);
    if(active)url.searchParams.set('view',slides[active].dataset.slide);else url.searchParams.delete('view');
    nav.href=url.href;
   });
  }
 }
 // Labels and bars share one millimetre range. With scripting disabled the
 // same numbers appear as a small table, which is also used for printing.
 const pair=one('[data-edges]');
 if(pair){
  const scale=Number(pair.dataset.maximum),buttons=many('[data-axis]',pair);
  const readings=many('[data-measures]',pair).map(o=>o.dataset.measures.split(' ').map(Number));
  const measures=many('.edge-measure',pair);
  const set=(axis,amend=false)=>{
   const index=Math.max(0,buttons.findIndex(b=>b.dataset.axis===axis));
   buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
   measures.forEach((el,i)=>{
    const mm=readings[i][index];
    one('i',el).style.setProperty('width',(mm*100/scale)+'%');
    one('.edge-value',el).textContent=mm+(zh?' 毫米':' mm');
   });
   pair.dataset.axis=buttons[index].dataset.axis;
   if(amend&&['https:','http:'].includes(location.protocol)){
    const url=new URL(location.href);
    if(index===0)url.searchParams.delete('edge');else url.searchParams.set('edge',pair.dataset.axis);
    history.replaceState(history.state,'',url.href);
   }
  };
  buttons.forEach(btn=>btn.addEventListener('click',()=>set(btn.dataset.axis,true)));
  set(new URL(location.href).searchParams.get('edge'));
  pair.classList.add('has-rulers');
  one('[data-edge-select]',pair).hidden=one('[data-measure-output]',pair).hidden=false;
  nav.addEventListener('click',()=>{
   const url=new URL(nav.href);
   if(pair.dataset.axis!=='long')url.searchParams.set('edge',pair.dataset.axis);
   const r=pair.getBoundingClientRect();
   if(r.top<innerHeight*.43&&r.bottom>innerHeight*.46)url.hash=pair.id;
   nav.href=url.href;
  });
 }


 if(!viewer||typeof viewer.showModal!=='function')return;
 const media=one('[data-present]',viewer),caption=one('#plate-caption',viewer);
 const file=one('[data-filelink]',viewer),byline=one('[data-creditlink]',viewer),permission=one('[data-permission]',viewer);
 const title=one('#plate-title',viewer),controls=one('[data-browse]',viewer);
 const pages=one('[data-page]',viewer);
 function present(i){
  panel=(i+panels.length)%panels.length;
  const a=panels[panel],data=a.dataset,stamp=++epoch;
  const preview=one('img',a), graphic=new Image();
  graphic.alt=preview.alt;graphic.src=preview.currentSrc||preview.src;
  media.replaceChildren(graphic);
  const large=new Image();
  large.alt=preview.alt;
  large.onload=()=>{if(epoch===stamp)media.replaceChildren(large)};
  large.src=a.href;
  viewer.scrollTop=0;
  caption.textContent=data.part+' · '+preview.alt;
  title.textContent=data.title;
  file.href=a.href;
  file.setAttribute('aria-label',(zh?'另开窗口查看大图，':'Open full image in a new tab, ')+data.title);
  if(data.source){
   const credit=document.createElement('a');credit.lang='en';
   credit.href=data.source;credit.textContent=data.credit+' ↗';byline.replaceChildren(credit);
  }else byline.textContent=data.credit;
  permission.replaceChildren();
  if(data.rights){
   permission.append(' · ');
   if(data.license){
    const link=document.createElement('a');link.href=data.license;link.textContent=data.rights;permission.append(link);
   }else permission.append(data.rights);
  }
  pages.textContent=sequence(panel+1)+' / '+sequence(panels.length);
  controls.hidden=panels.length<2;
 }
 function open(a){
  opener=a;
  const group=a.closest('[data-carousel],.front-grid,.works,[data-inventory]');
  panels=many('[data-image]',group||document).filter(x=>!x.closest('[data-item][hidden]'));
  present(panels.indexOf(a));
  if(!viewer.open)viewer.showModal();
  viewer.scrollTop=0;
  document.documentElement.classList.add('viewing-figure');
 }
 many('a[data-image]').forEach(a=>a.addEventListener('click',e=>{
  if(e.defaultPrevented||e.button||e.metaKey||e.shiftKey||e.altKey||e.ctrlKey)return;
  e.preventDefault();open(a);
 }));
 const shift=step=>present(panel+step);
 many('[data-step]',viewer).forEach(b=>b.addEventListener('click',()=>shift(+b.dataset.step)));
 one('[data-close]',viewer).addEventListener('click',()=>viewer.close());
 viewer.addEventListener('keydown',e=>keyStep(e,shift));
 viewer.addEventListener('click',e=>{if(e.target===viewer)viewer.close()});
 viewer.addEventListener('close',()=>{
  epoch++;media.replaceChildren();document.documentElement.classList.remove('viewing-figure');
  if(opener?.isConnected&&opener.getClientRects().length)opener.focus({preventScroll:true});
 });
 touch(media,shift);
})();
