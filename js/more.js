// All content, links and disclosure controls also work without JavaScript.
(() => {
  const isEnglish = document.documentElement.lang === 'en';
  const switcher = document.querySelector('.switch');
  const localeURL = switcher.href;
  const header = document.querySelector('header');
  const nav = [...header.querySelectorAll('nav a')];
  const landmarks = [...document.querySelectorAll('.section, .topic, .work, .note')];
  const notes = landmarks.filter(el => el.matches('.note'));

  // Keep the other language at the same section, paper or open story.
  let pending = false;
  function updatePosition() {
    pending = false;
    const top = header.getBoundingClientRect().bottom;
    const line = top + 28;
    const bottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    let current = null;
    if (window.scrollY > 8) {
      for (const el of landmarks) {
        if (el.getBoundingClientRect().top > line) break;
        if (!el.matches('details:not([open])')) current = el;
      }
      if (bottom) {
        const hash = landmarks.find(el => '#' + el.id === location.hash);
        const nearEnd = hash && hash.getBoundingClientRect().top >= top - 1;
        current = nearEnd && hash.matches('.work') ? hash : document.getElementById('life');
      }
    }
    const story = notes.find(el => {
      if (!el.open) return false;
      const rect = el.getBoundingClientRect();
      return rect.bottom > line && rect.top < window.innerHeight - 32 &&
        (rect.top <= line || !current || current.matches('.topic'));
    });
    const target = story || current;
    const section = target && target.closest('.section');
    const next = localeURL + (target ? '#' + target.id : '');
    if (switcher.href !== next) switcher.href = next;
    for (const a of nav) {
      if (section && a.hash === '#' + section.id) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    }
  }
  function scheduleUpdate() {
    if (!pending) requestAnimationFrame(updatePosition);
    pending = true;
  }
  function revealNote() {
    const note = notes.find(el => '#' + el.id === location.hash);
    if (note) note.open = true;
    scheduleUpdate();
  }
  revealNote();
  window.addEventListener('hashchange', revealNote);
  window.addEventListener('scroll', scheduleUpdate, {passive: true});
  window.addEventListener('resize', scheduleUpdate);
  window.addEventListener('pageshow', scheduleUpdate);
  for (const el of document.querySelectorAll('details')) el.addEventListener('toggle', scheduleUpdate);
  switcher.addEventListener('click', updatePosition);

  for (const box of document.querySelectorAll('.citation')) {
    const text = box.querySelector('p');
    const button = box.querySelector('button');
    const status = box.querySelector('.feedback');
    if (!navigator.clipboard || !navigator.clipboard.writeText) continue;
    button.hidden = false;
    let timer;
    button.addEventListener('click', async () => {
      clearTimeout(timer);
      try {
        await navigator.clipboard.writeText(text.textContent);
        status.textContent = isEnglish ? 'Copied' : '已复制';
      } catch {
        const selection = window.getSelection();
        if (selection) selection.selectAllChildren(text);
        status.textContent = isEnglish ? 'Please copy the selected text.' : '请复制选中的引文。';
      }
      timer = setTimeout(() => { status.textContent = ''; }, 3400);
    });
  }
})();
