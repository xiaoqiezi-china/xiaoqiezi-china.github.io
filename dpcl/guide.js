(() => {
  'use strict';
  // Without JS the image links still go directly to the original files.
  for (const link of document.querySelectorAll('figure > a')) {
    link.dataset.zoom = '';
    link.addEventListener('click', event => event.preventDefault());
  }

  const toc = document.querySelector('.doc-toc');
  const toggle = document.querySelector('#toc-toggle');
  const chapters = document.querySelector('#chapters');
  const query = document.querySelector('#query');
  const matches = document.querySelector('#matches');
  const results = matches.querySelector('nav');
  const mobile = matchMedia('(max-width: 980px)');
  const anchors = [...chapters.querySelectorAll('a')].map(link => ({
    link, target: document.getElementById(link.hash.slice(1))
  }));

  let active;
  function highlight() {
    const cutoff = mobile.matches ? 150 : 105;
    const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    const current = atEnd ? anchors.at(-1) : anchors.filter(a => a.target.getBoundingClientRect().top <= cutoff).pop() || anchors[0];
    if (current === active) return;
    if (active) {
      active.link.classList.remove('is-active');
      active.link.removeAttribute('aria-current');
    }
    current.link.classList.add('is-active');
    current.link.setAttribute('aria-current', 'location');
    active = current;
    if (!mobile.matches && !chapters.hidden) {
      const box = toc.getBoundingClientRect();
      const row = current.link.getBoundingClientRect();
      if (row.bottom > box.bottom || row.top < box.top + 55) toc.scrollTop += row.top - box.top - box.height / 2;
    }
  }

  function setMenu(open) {
    toggle.hidden = !mobile.matches;
    toggle.setAttribute('aria-expanded', String(open));
    chapters.hidden = !matches.hidden || (mobile.matches && !open);
    if (mobile.matches) toc.scrollTop = 0;
  }

  // Index each heading and the paragraphs below it, not the entire parent chapter.
  const index = [];
  for (const section of document.querySelectorAll('article section')) {
    let part;
    for (const node of section.children) {
      if (node.matches('h2, h3, details[id]')) {
        const title = node.querySelector('summary') || node;
        part = {id: node.id || section.id, title: title.textContent.trim(), text: ''};
        index.push(part);
      }
      part.text += ' ' + node.textContent.replace(/\s+/g, ' ').trim();
    }
  }

  function search() {
    const term = query.value.trim().toLowerCase();
    matches.hidden = !term;
    setMenu(false);
    results.replaceChildren();
    if (!term) return;
    const found = index.filter(p => p.text.toLowerCase().includes(term))
      .sort((a, b) => Number(b.title.toLowerCase().includes(term)) - Number(a.title.toLowerCase().includes(term)));
    matches.querySelector('p').textContent = found.length ? `找到 ${found.length} 处` : '没找到，试试短一点的关键词。';
    for (const part of found) {
      const link = document.createElement('a');
      link.href = '#' + part.id;
      link.textContent = part.title;
      const snippet = document.createElement('small');
      const start = part.text.toLowerCase().indexOf(term);
      const end = start + term.length;
      const mark = document.createElement('mark');
      mark.textContent = part.text.slice(start, end);
      snippet.append((start > 14 ? '…' : '') + part.text.slice(Math.max(0, start - 14), start),
        mark, part.text.slice(end, end + 25) + (end + 25 < part.text.length ? '…' : ''));
      link.append(snippet);
      results.append(link);
    }
    toc.scrollTop = 0;
  }

  function closeMenu() {
    query.value = '';
    search();
    query.blur();
  }
  function reveal(hash) {
    const target = document.getElementById(hash.slice(1));
    if (target instanceof HTMLDetailsElement) target.open = true;
  }
  query.parentElement.hidden = false;
  query.addEventListener('input', search);
  query.addEventListener('keydown', event => {
    if (event.isComposing) return;
    if (event.key === 'Enter') results.querySelector('a')?.click();
  });
  toggle.addEventListener('click', () => {
    const open = chapters.hidden;
    closeMenu();
    setMenu(open);
  });
  toc.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link) return;
    reveal(link.hash);
    closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !event.isComposing) closeMenu();
  });
  document.addEventListener('pointerdown', event => {
    if (mobile.matches && !toc.contains(event.target)) closeMenu();
  });
  mobile.addEventListener('change', closeMenu);
  window.addEventListener('hashchange', () => reveal(location.hash));
  window.addEventListener('scroll', highlight, {passive: true});
  window.addEventListener('resize', highlight);
  reveal(location.hash);
  setMenu(false);
  highlight();
})();
