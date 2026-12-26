(() => {
  'use strict';
  const $ = sel => document.querySelector(sel);
  const all = sel => Array.from(document.querySelectorAll(sel));
  const en = document.documentElement.lang === 'en';
  const pick = all('[data-select]');
  const panels = all('.feature');
  const filters = all('[data-filter]');
  const dialog = $('#project');
  if (!dialog?.showModal || !pick.length || panels.length !== pick.length) return;
  const labels = pick.map(a => a.dataset.select);
  const alternate=$('.views-lang');
  const otherLanguage=alternate.getAttribute('href');
  function show(i, announce = true) {
    alternate.setAttribute('href',otherLanguage+(i?'#'+labels[i]:''));
    all('.lens').forEach(el=>{el.hidden=true});
    panels.forEach((el,j) => {
      el.hidden = j !== i;
      if (i === j) pick[j].setAttribute('aria-current', 'true');
      else pick[j].removeAttribute('aria-current');
    });
    if (announce) $('#selection').textContent=pick[i].querySelector('b').textContent;
  }
  function choose(i) {
    show(i);
    const id = labels[i];
    history.replaceState(null, '', '#' + id);
    if ($('#research').getBoundingClientRect().top < -24) {
      $('#research').scrollIntoView({block:'start'});
    }
  }
  pick.forEach((link,i) => {
    link.addEventListener('click', e => {
      if (e.button || e.metaKey || e.shiftKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      choose(i);
    });
    link.addEventListener('keydown', e => {
      const next = {ArrowLeft:(i+pick.length-1)%pick.length,ArrowRight:(i+1)%pick.length,Home:0,End:pick.length-1}[e.key];
      if (next === undefined) return;
      e.preventDefault();
      pick[next].focus({preventScroll:true});
      choose(next);
    });
  });
  function followHash() {
    const i = labels.indexOf(location.hash.slice(1));
    if (i >= 0) show(i,false);
  }
  show(Math.max(0,labels.indexOf(location.hash.slice(1))),false);
  window.addEventListener('hashchange',followHash);

  // No autoplay. Swiping over an illustration leaves normal vertical page scrolling intact.
  const stage = $('#features');
  let start;
  stage.addEventListener('pointerdown', e => {
    start = e.isPrimary && e.pointerType !== 'mouse' && e.target.tagName==='IMG' ? [e.clientX,e.clientY] : null;
  });
  stage.addEventListener('pointercancel',()=>{start=null});
  stage.addEventListener('pointerup',e=>{
    if (!start) return;
    const dx=e.clientX-start[0], dy=e.clientY-start[1];
    start=null;
    if (Math.abs(dx)>48 && Math.abs(dx)>Math.abs(dy)*1.6)
      choose((panels.findIndex(p=>!p.hidden)+(dx<0?1:-1)+panels.length)%panels.length);
  });
  for (const button of all('[data-project]')) {
    button.addEventListener('click',()=>{
      const source=document.getElementById(button.dataset.project);
      const image=source.querySelector('img');
      dialog.querySelector('img').src=image.src;
      dialog.querySelector('img').alt=image.alt;
      $('#project-name').textContent=source.dataset.heading;
      $('.project-body').replaceChildren(...Array.from(source.querySelectorAll('.fallback p'),p=>p.cloneNode(true)));
      dialog.showModal();
      dialog.scrollTop=0;
    });
  }
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) dialog.close();
  });
  // A pointer lens shows the original-resolution illustration. On touch screens
  // the same control opens the native project dialog without intercepting scroll.
  const precise = matchMedia('(hover: hover) and (pointer: fine)');
  for (const fig of all('.art')) {
    const image=fig.querySelector('img');
    const lens=document.createElement('span');
    lens.className='lens';
    lens.hidden=true;
    lens.setAttribute('aria-hidden','true');
    fig.append(lens);
    image.addEventListener('pointermove',e=>{
      if(!precise.matches || e.pointerType==='touch') return;
      const box=image.getBoundingClientRect();
      const x=e.clientX-box.left, y=e.clientY-box.top;
      const zoom=Math.min(2.15,image.naturalWidth/box.width);
      if(zoom<1.05) return;
      lens.hidden=false;
      const radius=lens.offsetWidth/2;
      lens.style.backgroundImage='url("'+image.src+'")';
      lens.style.backgroundSize=(box.width*zoom)+'px '+(box.height*zoom)+'px';
      lens.style.backgroundPosition=(radius-x*zoom)+'px '+(radius-y*zoom)+'px';
      lens.style.transform='translate('+(x-radius)+'px,'+(y-radius)+'px)';
    });
    const release=()=>{lens.hidden=true};
    image.addEventListener('pointerleave',release);
    image.addEventListener('pointercancel',release);
    image.addEventListener('click',()=>{if(precise.matches){release();fig.querySelector('button').click()}});
  }

  function filter(i){
    filters.forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));
    all('[data-list]').forEach((el,j)=>el.hidden=i!==j);
  }
  filters.forEach((el,i)=>el.addEventListener('click',()=>filter(i)));
  filter(0);
  for (const button of all('.copy')) {
    const span=button.querySelector('span'), original=span.textContent;
    let timer;
    button.addEventListener('click',async()=>{
      const p=button.parentElement.querySelector('p');
      try {
        await navigator.clipboard.writeText(p.textContent.trim());
        span.textContent=en?'Copied':'已复制';
      } catch {
        const range=document.createRange();
        range.selectNodeContents(p);
        const selection=window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        span.textContent=en?'Selected · copy manually':'已选中，请手动复制';
      }
      clearTimeout(timer);
      timer=setTimeout(()=>{span.textContent=original},2500);
    });
  }
  document.documentElement.classList.add('interactive');
  const menu=all('.sections a');
  const sections=menu.map(a=>document.getElementById(a.hash.slice(1)));
  function current(){
    const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
    const index = atEnd ? sections.length-1 : sections.reduce((s,el,i)=>el.getBoundingClientRect().top<=window.innerHeight*.3?i:s,0);
    menu.forEach((a,i)=>{
      if(i===index)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
    });
  }
  current();
  window.addEventListener('scroll',current,{passive:true});
  window.addEventListener('resize',current);
})();
