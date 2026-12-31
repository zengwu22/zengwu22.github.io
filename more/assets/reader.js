'use strict';
// Keep URL fragments stable for readers of the previous academic page.
const qs=(s,root=document)=>root.querySelector(s);
const all=(s,root=document)=>[...root.querySelectorAll(s)];
const zh=document.documentElement.lang.startsWith('zh');
const here=new URL(location.href);
const alt=qs('[data-alternate]');
const canonicalAlternate=alt.href;
const inventory=qs('[data-inventory]');
let searchString='',choice='all';
function preservePlace(){
 const target=new URL(canonicalAlternate);
 target.hash=location.hash;
 if(choice!=='all')target.searchParams.set('show',choice);
 if(searchString)target.searchParams.set('q',searchString);
 if(inventory?.classList.contains('plate-mode'))target.searchParams.set('layout','gallery');
 alt.href=target.href;
}
function notice(text){
 const status=qs('[data-count]');
 if(status)status.textContent=text;
}
function anchor(){
 const hash=location.hash.slice(1);
 if(hash && !document.getElementById(hash) && document.body.classList.contains('pg-index')){
   const legacy={research:'research.html#research',about:'about.html#about',talks:'talks.html','papers-label':'publications.html#published','background-label':'about.html#about','life-label':'about.html#life','research-label':'research.html#research',papers:'publications.html#published',life:'about.html#life',background:'about.html#about',tsinghua:'about.html#about',pool:'about.html#life',journey:'note-ballast.html',speech:'about.html#life',sequencing:'about.html#libraries',diagnostics:'about.html#devices',organoids:'about.html#organoids',practice:'about.html#about',dicp:'about.html#about','first-lesson':'about.html#about'};
   const frontNote=hash.match(/^(?:entry|head)-([a-z][a-z0-9-]*)$/);
   const collections={notes:'notes.html','plot-vessel':'note-model.html#plot-vessel'};
   const next=frontNote?'notes.html#entry-'+frontNote[1]:Object.hasOwn(collections,hash)?collections[hash]:/^(paper|cite)-[a-z][a-z0-9-]*$/.test(hash)?'publications.html#'+hash:/^work-[a-z][a-z0-9-]*$/.test(hash)?'research.html#'+hash:(Object.hasOwn(legacy,hash)?legacy[hash]:null);
   if(next){location.replace(next);return}
 }
 const dest=document.getElementById(hash);
 if(dest?.matches('details.author-record'))dest.open=true;
 if(dest?.matches('details.cite'))dest.open=true;
 if(dest?.matches('.prose h2 + p[id]')){
  const section=dest.parentElement;
  // An engine can still apply native fragment scrolling after a deferred script.
  // Give the paragraph exactly the section's offset plus the real heading height.
  const sync=()=>{
   const h=dest.getBoundingClientRect().top-section.getBoundingClientRect().top;
   dest.style.setProperty('--section-prefix',Math.ceil(h)+'px');
  };
  const align=()=>{
   if(location.hash!=='#'+dest.id)return;
   sync();
   section.scrollIntoView({block:'start',behavior:'instant'});
  };
  sync();
  requestAnimationFrame(align);
  if(document.readyState!=='complete'){
   window.addEventListener('load',()=>requestAnimationFrame(()=>{
    if(dest.getBoundingClientRect().top>=0&&dest.getBoundingClientRect().top<innerHeight*.85)align();
   }),{once:true});
  }
  document.fonts.ready.then(()=>{
   sync();
   const heading=section.querySelector('h2').getBoundingClientRect();
   if(heading.top<qs('.top').getBoundingClientRect().bottom+6&&dest.getBoundingClientRect().top>=0)align();
  });
 }
 if(dest && (dest.matches('details.cite')||dest.matches('[data-item]'))){
   if(dest.closest('[hidden]')&&inventory)qs('[data-reset]',inventory).click();
   const target=dest.matches('details.cite')?dest.closest('article'):dest;
   requestAnimationFrame(()=>target.scrollIntoView({block:'start',behavior:'instant'}));
 }
 preservePlace();
}
if(inventory){
 const search=qs('[type=search]',inventory);
 const controls=qs('[data-controls]',inventory);
 const options=all('[data-show]',inventory);
 const rows=all('[data-item]',inventory);
 const keys=s=>s.toLowerCase().normalize('NFKC').replace(/[\s.,;:()/\\\-‐‑–—·*，。：]+/g,'');
 // Each entry keeps its original-language text and a shared paragraph anchor.
 const catalog=new Map(rows.map(row=>{
   const passages=JSON.parse(row.dataset.passages||'[]');
   const body=passages.flatMap(([id,cn,en])=>[zh?cn:en,zh?en:cn].map((text,i)=>({
     id,text,local:i===0,folded:keys(text)
   })));
   return [row,{body,haystack:[keys(row.dataset.key||''),...body.map(x=>x.folded)].join(' ')}];
 }));
 function markPassage(p,hit,words){
   // Fold only for comparison. Keep all original punctuation, spaces and case on screen.
   const offsets=[];
   let offset=0;
   for(const c of hit.text){
     const size=keys(c).length;
     for(let i=0;i<size;i++)offsets.push([offset,offset+c.length]);
     offset+=c.length;
   }
   const ranges=[];
   for(const word of words){
     const i=hit.folded.indexOf(word),j=i+word.length-1;
     if(i>=0&&offsets[i]&&offsets[j])ranges.push([offsets[i][0],offsets[j][1]]);
   }
   ranges.sort((a,b)=>a[0]-b[0]||b[1]-a[1]);
   let pos=0;
   for(const [start,end] of ranges){
     if(start<pos)continue;
     const mark=document.createElement('mark');
     mark.textContent=hit.text.slice(start,end);
     p.append(hit.text.slice(pos,start),mark);
     pos=end;
   }
   p.append(hit.text.slice(pos));
 }
 function showPassage(row,record,words){
   const box=qs('[data-match]',row);
   if(!box)return;
   box.hidden=true;
   box.previousElementSibling.hidden=false;
   box.replaceChildren();
   if(row.hidden||!words.length)return;
   // Prefer more matches, then the current language, then body text over a heading.
   let best=null,score=0;
   for(const hit of record.body){
     const matches=words.filter(word=>hit.folded.includes(word)).length;
     if(!matches)continue;
     const rank=matches*4+(hit.local?2:0)+Number(/-p\d+$/.test(hit.id));
     if(rank>score){score=rank;best=hit}
   }
   if(!best)return;
   const p=document.createElement('p'),link=document.createElement('a');
   p.lang=(best.local===zh)?'zh-CN':'en';
   markPassage(p,best,words);
   link.hreflang=p.lang;
   link.href=(best.local?'':zh?'en/':'../')+qs('h3 a',row).getAttribute('href')+'#'+best.id;
   link.textContent=best.local?(zh?'查看原文段落':'Read in context'):(zh?'查看英文原文':'Read in Chinese');
   const title=qs('h3 a',row).textContent.replace(/\s*→\s*$/,'');
   link.setAttribute('aria-label',link.textContent+' · '+title);
   const arrow=document.createElement('span');
   arrow.setAttribute('aria-hidden','true');
   arrow.textContent=' →';
   link.append(arrow);
   box.append(p,link);
   box.previousElementSibling.hidden=true;
   box.hidden=false;
 }
 const query=here.searchParams.get('show');
 const valid=options.some(b=>b.dataset.show===query);
 choice=valid?query:'all';
 if(search)search.value=here.searchParams.get('q')||'';
 controls.hidden=false;
 function apply(){
   searchString=search?.value.trim()||'';
   const phrase=inventory.dataset.inventory==='papers'
     ?searchString.replace(/^(?:doi:\s*|https?:\/\/(?:dx\.)?doi\.org\/)/i,'')
     :searchString;
   const tokens=[...new Set(phrase.split(/\s+/).map(keys).filter(Boolean))];
   let count=0;
   for(const row of rows){
     const record=catalog.get(row),haystack=record.haystack;
     row.hidden=(choice!=='all'&&row.dataset.type!==choice)||!tokens.every(word=>haystack.includes(word));
     if(!row.hidden)count++;
     showPassage(row,record,tokens);
   }
   for(const year of all('[data-year]',inventory))year.hidden=!qs('[data-item]:not([hidden])',year);
   if(inventory.dataset.inventory==='papers'){
     const jumps=qs('.subnav',inventory);
     for(const a of all('[data-jump]',jumps)){
       const group=document.getElementById(a.dataset.jump);
       const n=all('[data-item]:not([hidden])',group).length;
       group.dataset.results=n;
       qs('span',a).textContent=n;
       a.hidden=!n;
     }
     jumps.classList.toggle('empty-nav',!count);
   }
   for(const opt of options)opt.setAttribute('aria-pressed',String(opt.dataset.show===choice));
   qs('[data-empty]',inventory).hidden=!!count;
   notice(zh?`共 ${count} 条记录`:`${count} ${count===1?'record':'records'}`);
   if(['http:','https:'].includes(location.protocol)){
    const nav=new URL(location.href);
    if(choice==='all')nav.searchParams.delete('show');else nav.searchParams.set('show',choice);
    if(searchString)nav.searchParams.set('q',searchString);else nav.searchParams.delete('q');
    if(nav.hash&&document.getElementById(nav.hash.slice(1))?.closest('[hidden]'))nav.hash='';
    if(nav.href!==location.href)history.replaceState(history.state,'',nav.href);
   }
   preservePlace();
 }
 search?.addEventListener('input',apply);
 for(const option of options)option.addEventListener('click',()=>{choice=option.dataset.show;apply()});
 qs('[data-reset]',inventory).addEventListener('click',()=>{
   choice='all';if(search){search.value='';search.focus()}apply();
 });
 window.addEventListener('pageshow',apply);
 apply();
}
// A single set of records serves both views. Filter results and direct links
// keep working when the reader switches language or goes back to the gallery.
if(inventory?.dataset.inventory==='papers'){
 const controls=qs('[data-layout-controls]',inventory);
 const toggles=all('[data-layout]',controls);
 const local=location.protocol==='file:';
 function applyView(gallery,changeURL=false){
  inventory.classList.toggle('plate-mode',gallery);
  for(const btn of toggles)btn.setAttribute('aria-pressed',String(btn.dataset.layout===(gallery?'gallery':'list')));
  if(changeURL&&!local){
   const u=new URL(location.href);
   if(gallery){
    u.searchParams.set('layout','gallery');
    u.hash=u.hash.replace(/^#cite-/,'#paper-');
   }else u.searchParams.delete('layout');
   if(u.href!==location.href)history.replaceState(history.state,'',u.href);
  }
  preservePlace();
 }
 function followLocation(){
  const u=new URL(location.href),cite=/^#cite-/.test(u.hash);
  applyView(!cite&&u.searchParams.get('layout')==='gallery',cite);
 }
 for(const button of toggles)button.addEventListener('click',()=>applyView(button.dataset.layout==='gallery',true));
 for(const a of all('[data-detail]',inventory))a.addEventListener('click',e=>{
  if(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.defaultPrevented)return;
  e.preventDefault();
  const row=a.closest('[data-item]');
  if(!local){
   const next=new URL(location.href);
   next.searchParams.delete('layout');
   next.hash=row.id;
   history.pushState(null,'',next.href);
  }
  applyView(false);
  row.setAttribute('tabindex','-1');
  row.focus({preventScroll:true});
  row.scrollIntoView({block:'start',behavior:'instant'});
 });
 window.addEventListener('popstate',followLocation);
 window.addEventListener('hashchange',followLocation);
 window.addEventListener('pageshow',followLocation);
 controls.hidden=false;
 followLocation();
}


// File URLs are isolated in some browsers. The exact same bytes are embedded as an offline download.
if(location.protocol==='file:')for(const a of all('a[data-file]'))a.href=a.dataset.file;
for(const btn of all('[data-copy]')){
 btn.hidden=false;
 const pre=qs('pre',btn.closest('.citation'));
 const status=qs('[role=status]',btn.parentNode);
 let cleanup;
 btn.addEventListener('click',async()=>{
   let success=false;
   try{await navigator.clipboard.writeText(pre.textContent);success=true}
   catch{
     const selection=window.getSelection();
     const range=document.createRange();range.selectNodeContents(pre);
     selection.removeAllRanges();selection.addRange(range);
     try{success=document.execCommand('copy')}catch{}
     if(success)selection.removeAllRanges();
   }
   status.textContent=success?(zh?'已复制':'Copied'):(zh?'引文已选中，请手动复制':'Text selected. Copy with your keyboard.');
   clearTimeout(cleanup);
   if(success)cleanup=setTimeout(()=>{status.textContent=''},2600);
 });
}
// Keep an anchored paragraph, figure or source in view when changing language.
function readingTarget(){
 const head=qs('.top');
 const offset=getComputedStyle(head).position==='sticky'?Math.max(0,head.getBoundingClientRect().bottom):0;
 const marks=all('.prose p[id], .prose section[id] h2,.prose figure[id],.evidence[id],.footnotes li[id]');
 let best=null,dist=Infinity;
 for(const el of marks){
  const r=el.getBoundingClientRect();
  const line=Math.max(offset+25,innerHeight*.31);
  if(r.bottom<offset+10||r.top>innerHeight-15||!r.width)continue;
  const d= r.top<=line && r.bottom>=line?0:Math.min(Math.abs(r.top-line),Math.abs(r.bottom-line));
  if(d<dist){best=el.id||el.parentElement.id;dist=d}
 }
 return best;
}
if(qs('.essay')){
 // Restore a filtered index only for direct arrivals from our own notes page.
 // A shared article URL stays clean and contains no query history.
 if(document.referrer&&/^https?:$/.test(location.protocol)){
   const from=new URL(document.referrer);
   const paths=['notes.html',zh?'en/notes.html':'../notes.html'].map(k=>new URL(k,here).pathname);
   if(from.origin===here.origin&&paths.includes(from.pathname)&&(from.searchParams.get('q')||from.searchParams.get('show'))){
     const back=new URL(from.pathname,here);
     for(const key of ['q','show'])if(from.searchParams.get(key))back.searchParams.set(key,from.searchParams.get(key));
     const id=here.pathname.match(/\/note-([a-z0-9-]+)\.html$/);
     if(id)back.hash='entry-'+id[1];
     for(const a of all('.essay header .category a[href="notes.html"],.essay .endnotes a[href="notes.html"]')){
       a.href=back.href;
       a.textContent=zh?'返回检索结果':'Back to results';
     }
   }
 }
 let wide=innerWidth;
 // Browser reflow can move the summary that a reader just opened under the header.
 window.addEventListener('resize',()=>{
  const delta=innerWidth-wide;wide=innerWidth;
  if(Math.abs(delta)<8)return;
  const focus=document.activeElement;
  const el=focus?.matches('.essay summary,.essay button,.essay input')?focus:null;
  if(!el)return;
  requestAnimationFrame(()=>{
   const r=el.getBoundingClientRect(),y=Math.max(0,qs('.top').getBoundingClientRect().bottom);
   if(r.top<y+16||r.bottom>innerHeight-16)el.scrollIntoView({block:'center',behavior:'instant'});
  });
 });
}

let focusAuthor='';
for(const entry of all('details.author-record')){
 entry.addEventListener('toggle',()=>{
  if(entry.open)focusAuthor=entry.id;
  else if(focusAuthor===entry.id)focusAuthor='';
 });
}
let focusCitation='';
for(const d of all('details.cite')){
 d.addEventListener('toggle',()=>{
  if(d.open)focusCitation=d.id;
  else if(focusCitation===d.id)focusCitation='';
 });
}
alt.addEventListener('click',()=>{
 preservePlace();
 const target=new URL(alt.href);
 const dest=document.getElementById(location.hash.slice(1));
 const focus=document.getElementById(focusCitation);
 const author=document.getElementById(focusAuthor);
 // The language link can scroll a focused summary off screen before 'click'.
 const activeAuthor=qs('.one-author [data-person]:not([hidden])')||
  (author?.open&&!author.hidden?author:qs('.author-record[open]:not([hidden])'));
 const row=all('.publication[id], .talk[id], .work[id],.footnotes li[id],.teaser[id],.paper-entry[id]').find(el=>{
   const rect=el.getBoundingClientRect(), y=qs('.top').getBoundingClientRect().bottom;
   return rect.width && rect.top<Math.max(140,y+80)&&rect.bottom>Math.max(24,y+30);
 });
 const closestSection=()=>{
   const mast=qs('.top').getBoundingClientRect().bottom;
   const sections=all('[data-position][id]').filter(el=>{
    const r=el.getBoundingClientRect();
    return r.top<innerHeight-16&&r.bottom>Math.max(mast+32,innerHeight*.23);
   });
   const distance=el=>Math.abs(el.getBoundingClientRect().top-Math.max(mast+16,0));
   return sections.sort((a,b)=>distance(a)-distance(b))[0];
 };
 if(activeAuthor)target.hash=activeAuthor.id;
 else if(focus?.open&&focus.getClientRects().length&&!focus.closest('[hidden]'))target.hash=focus.id;
 else if(dest?.matches('details.cite:not([open])'))target.hash=dest.closest('article').id;
 else if(dest?.closest('[hidden]'))target.hash='';
 else if(dest?.matches('.prose p[id],.footnotes li[id],sup.fn[id]')&&dest.getBoundingClientRect().top>qs('.top').getBoundingClientRect().bottom&&dest.getBoundingClientRect().bottom<innerHeight)target.hash=dest.id;
 else if(qs('.essay')&&scrollY>90){
  const mark=readingTarget();
  if(mark)target.hash=mark;
 }else if(qs('[data-position]')){
  const rect=dest?.getBoundingClientRect();
  if(scrollY<45)target.hash='';
  else if(!rect||rect.bottom<60||rect.top>innerHeight){
   const active=closestSection();
   target.hash=active?active.id:'';
  }
 }else if(!dest&&row&&scrollY>44)target.hash=row.id;
 alt.href=target.href;
});
// A direct link and the language switch both preserve the selected co-author.
const directory=qs('[data-directory]');
if(directory){
 const picker=qs('#person-filter',directory);
 const people=all('[data-person]',directory);
 const choose=selected=>{
  picker.value=selected?.dataset.person||'';
  for(const item of people){
   item.hidden=Boolean(selected)&&selected!==item;
   if(selected||directory.classList.contains('one-author'))item.open=selected===item;
  }
  directory.classList.toggle('one-author',Boolean(selected));
 };
 const fromHash=()=>choose(people.find(person=>person.id===location.hash.slice(1)));
 const setChoice=()=>{
  const chosen=people.find(p=>p.dataset.person===picker.value);
  choose(chosen);
  const target=new URL(location.href);
  target.hash=chosen?.id||'coauthors';
  history.replaceState(null,'',target);
  preservePlace();
 };
 qs('[data-picker]',directory).hidden=false;
 picker.addEventListener('change',setChoice);
 window.addEventListener('hashchange',fromHash);
 window.addEventListener('pageshow',fromHash);
 fromHash();
}
window.addEventListener('hashchange',anchor);
anchor();
