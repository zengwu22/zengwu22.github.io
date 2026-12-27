// The document, disclosures, links and .bib downloads also work without this file.
(() => {
  'use strict';
  const english = document.documentElement.lang === 'en';
  const header = document.querySelector('.masthead');
  const switcher = header.querySelector('.switch');
  const alternate = switcher.href;
  const nav = Array.from(header.querySelectorAll('nav a'));
  const sections = Array.from(document.querySelectorAll('main .section'));
  const landmarks = Array.from(document.querySelectorAll('main .section, main article[id], main li[id], main p[id], main details[id], #contact'));
  const byId = new Map(landmarks.map(el => [el.id, el]));
  const dialog = document.getElementById('viewer');
  let preferred = null;
  let pending = false;

  const currentHashTarget = () => byId.get(location.hash.slice(1)) || null;

  // On a long page a reader can follow a permanent link or simply scroll.
  // Keep the other language on the same paper, research topic or story.
  function updatePosition() {
    pending = false;
    if (dialog.open) return;
    const top = header.getBoundingClientRect().bottom;
    const edge = top + 36;
    const atBottom = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    const nearTop = el => el.getBoundingClientRect().top <= edge;
    let section = sections[0];
    for (const el of sections) {
      if (nearTop(el)) section = el;
    }
    // At the end of a tall viewport, the last section can start below the header.
    if (atBottom) section = sections[sections.length - 1];
    let target = section;
    for (const el of landmarks) {
      if (!nearTop(el)) continue;
      if (el === section || !section.contains(el) || el.matches('details:not([open])')) continue;
      if (el.getBoundingClientRect().bottom > top) target = el;
    }
    // Prefer the reader’s explicit choice while it remains in view.
    if (preferred) {
      const rect = preferred.getBoundingClientRect();
      const visible = rect.bottom > top + 3 && rect.top < innerHeight - 12;
      const aligned = rect.top >= top - 2 || (rect.top < top && !preferred.matches('.section'));
      if (visible && aligned && !preferred.matches('details:not([open])')) {
        target = preferred;
        section = preferred.closest('.section, #contact');
      } else if (!visible) preferred = null;
    }
    if (atBottom && !preferred) target = section;
    const url = alternate + (target.id === 'about' ? '' : '#' + target.id);
    if (switcher.href !== url) switcher.href = url;
    for (const link of nav) {
      if (link.hash === '#' + (section.id === 'contact' ? 'life' : section.id)) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
  }

  function schedule() {
    if (!pending) {
      pending = true;
      requestAnimationFrame(updatePosition);
    }
  }

  function select(el) {
    preferred = el;
    if (el && el.matches('details')) el.open = true;
    schedule();
  }

  function visitHash() {
    const target = currentHashTarget();
    select(target);
    if (target?.matches('.cite')) {
      // Show the full record with an expanded citation, including its title.
      requestAnimationFrame(() => target.closest('.work').scrollIntoView({block:'start'}));
    }
  }
  window.addEventListener('hashchange', visitHash);
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', e => {
    if (!e.persisted && currentHashTarget()?.matches('.cite')) visitHash();
    else schedule();
  });
  switcher.addEventListener('click', updatePosition);
  for (const link of document.querySelectorAll('a[href^="#"]')) {
    link.addEventListener('click', e => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      select(byId.get(link.hash.slice(1)) || null);
    });
  }
  for (const box of document.querySelectorAll('main details')) {
    box.querySelector('summary').addEventListener('click', () => {
      preferred = box.open ? null : box;
      schedule();
    });
    box.addEventListener('toggle', schedule);
  }
  visitHash();

  for (const box of document.querySelectorAll('.citation')) {
    const text = box.querySelector('p');
    const button = box.querySelector('button');
    const message = box.querySelector('.feedback');
    if (!navigator.clipboard?.writeText) continue;
    button.hidden = false;
    let timer;
    button.addEventListener('click', async () => {
      clearTimeout(timer);
      try {
        await navigator.clipboard.writeText(text.textContent);
        message.textContent = english ? 'Copied' : '已复制';
      } catch {
        window.getSelection()?.selectAllChildren(text);
        message.textContent = english ? 'Please copy the selected text.' : '请复制选中的引文。';
      }
      timer = setTimeout(() => { message.textContent = ''; }, 3400);
    });
  }

  if (typeof dialog.showModal === 'function') {
    const expanded = dialog.querySelector('img');
    const caption = dialog.querySelector('#view-caption');
    const close = dialog.querySelector('button');
    let opener;
    for (const figure of document.querySelectorAll('figure.photo')) {
      const trigger = figure.querySelector('.enlarge');
      const source = figure.querySelector('img');
      trigger.hidden = !source.naturalWidth;
      source.addEventListener('load', () => { trigger.hidden = false; });
      source.addEventListener('error', () => { trigger.hidden = true; });
      trigger.addEventListener('click', () => {
        opener = trigger;
        trigger.focus({preventScroll:true});
        expanded.src = source.src;
        expanded.alt = source.alt;
        caption.textContent = figure.querySelector('.photo-title').textContent + ' · ' +
          figure.querySelector('.credit').textContent;
        dialog.showModal();
        close.focus({preventScroll:true});
      });
    }
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => {
      expanded.removeAttribute('src');
      opener?.focus({preventScroll:true});
      opener = null;
      schedule();
    });
  }
})();
