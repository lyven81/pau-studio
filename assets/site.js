// Shared behaviour for the four design trials. Reads the live showcase index
// (../../assets/work.json) so every design shows the same real, cleared work.
(function () {
  const BASE = document.documentElement.dataset.base || '../../';
  const NAMES = {
    'product-still': 'Product Still', 'carousel': 'Carousel', 'slideshow': 'Slideshow',
    'product-skit': 'Product Skit', 'product-reel': 'Product Reel', 'sharing-video': 'Sharing Video', 'story-skit': 'Story Skit', 'influencer-content': 'Influencer Content'
  };
  const ORDER = ['product-still', 'carousel', 'slideshow', 'product-reel', 'product-skit', 'sharing-video', 'story-skit', 'influencer-content'];
  const src = p => (p ? BASE + p : '');

  function el(tag, attrs, text) {
    const e = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => e.setAttribute(k, v));
    if (text) e.textContent = text;
    return e;
  }
  const full = it => src(it.type === 'image' ? it.media : it.type === 'carousel' ? it.slides[0] : it.poster); // the post's own picture
  const wide = it => (it.card ? src(it.card) : full(it)); // service cards: presenter picture chosen by service_card.py
  const thumb = it => (it.thumb ? src(it.thumb) : full(it)); // work cards: optional close crop
  const brandOf = it => (it.label || '').split(' studio work')[0].split(' skit')[0];

  // Menu toggles (hamburger designs)
  document.querySelectorAll('[data-menu]').forEach(btn => {
    const panel = document.getElementById(btn.getAttribute('aria-controls'));
    if (!panel) return;
    const set = open => { btn.setAttribute('aria-expanded', String(open)); panel.hidden = !open; document.body.classList.toggle('menu-open', open); };
    btn.addEventListener('click', () => set(panel.hidden));
    panel.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { set(false); btn.focus(); } });
  });

  const PER_FORMAT = 3; // each format shows its 3 newest works only
  function groups(data) {
    const g = {};
    for (const it of data.items || []) {
      if (!it.cleared_for_public || !NAMES[it.category]) continue;
      (g[it.category] = g[it.category] || []).push(it);
    }
    for (const c in g) g[c] = g[c].sort((a, b) => Date.parse(b.completed_at) - Date.parse(a.completed_at)).slice(0, PER_FORMAT);
    return ORDER.filter(c => g[c]).map(c => [c, g[c]]);
  }

  function card(it, cls) {
    const a = el('a', { class: cls || 'work-card', href: 'work.html#' + it.category });
    const fig = el('span', { class: 'work-card-media' });
    const img = el('img', { src: thumb(it), alt: it.alt || it.title, loading: 'lazy' });
    if (it.focus_pick) img.style.objectPosition = it.focus_pick;
    fig.append(img, el('span', { class: 'work-tag' }, NAMES[it.category]));
    const txt = el('span', { class: 'work-card-text' });
    txt.append(el('strong', {}, it.title), el('small', {}, brandOf(it)));
    a.append(fig, txt);
    return a;
  }

  function mediaFor(it) {
    const box = el('div', { class: 'media' });
    if (it.type === 'image') { box.appendChild(el('img', { src: src(it.media), alt: it.alt || it.title })); return [box]; }
    if (it.type === 'video') {
      const v = el('video', { controls: '', playsinline: '', preload: 'none', poster: src(it.poster) });
      v.appendChild(el('source', { src: src(it.media), type: 'video/mp4' }));
      v.setAttribute('aria-label', it.alt || it.title);
      box.appendChild(v);
      return [box];
    }
    let i = 0;
    const img = el('img', { src: src(it.slides[0]), alt: it.alt || it.title });
    box.appendChild(img);
    const nav = el('div', { class: 'slides-nav' });
    const prev = el('button', { type: 'button', 'aria-label': 'Previous slide' }, 'Prev');
    const next = el('button', { type: 'button', 'aria-label': 'Next slide' }, 'Next');
    const count = el('span', { 'aria-live': 'polite' });
    const show = n => { i = (n + it.slides.length) % it.slides.length; img.src = src(it.slides[i]); count.textContent = `${i + 1} / ${it.slides.length}`; };
    prev.onclick = () => show(i - 1); next.onclick = () => show(i + 1);
    nav.append(prev, count, next); show(0);
    return [box, nav];
  }

  function renderWork(root, gs) {
    const tabs = root.querySelector('[data-tabs]'), viewer = root.querySelector('[data-viewer]'), cards = root.querySelector('[data-cards]');
    const show = it => {
      const left = el('div', { class: 'viewer-media' }); left.append(...mediaFor(it));
      const right = el('div', { class: 'viewer-text' });
      right.append(el('span', { class: 'work-tag' }, NAMES[it.category]));
      if (root.hasAttribute('data-format-demo') && window.PAU_FMT && PAU_FMT[it.category]) right.append(el('p', { class: 'fmt-desc' }, PAU_FMT[it.category]));
      right.append(el('h3', {}, it.title), el('p', {}, it.caption), el('span', { class: 'label' }, it.label || ''));
      viewer.replaceChildren(left, right);
    };
    const select = cat => {
      const [c, list] = gs.find(g => g[0] === cat) || gs[0];
      [...tabs.children].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cat === c)));
      cards.replaceChildren();
      list.forEach(it => {
        const b = el('button', { class: 'pick', type: 'button' });
        const im = el('img', { src: thumb(it), alt: it.alt || it.title, loading: 'lazy' }); if (it.focus_pick) im.style.objectPosition = it.focus_pick;
        b.append(im, el('span', {}, it.title));
        b.onclick = () => { show(it); viewer.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
        cards.appendChild(b);
      });
      show(list[0]);
      history.replaceState(null, '', '#' + c);
    };
    gs.forEach(([c]) => { const b = el('button', { type: 'button', 'aria-pressed': 'false' }, NAMES[c]); b.dataset.cat = c; b.onclick = () => select(c); tabs.appendChild(b); });
    select(location.hash.slice(1));
  }

  // A muted reel that plays the newest video of each video format in turn
  function renderReel(box, gs) {
    const vids = gs.map(([, l]) => l.find(it => it.type === 'video')).filter(Boolean);
    const want = (box.dataset.reel || '').split(',').filter(Boolean);
    const list = want.length ? want.map(c => vids.find(v => v.category === c)).filter(Boolean) : vids;
    if (!list.length) return;
    let i = 0;
    const v = el('video', { muted: '', playsinline: '', autoplay: '', preload: 'metadata' });
    v.muted = true;
    const tag = el('span', { class: 'work-tag reel-tag' });
    const play = () => { const it = list[i]; v.poster = src(it.poster); v.src = src(it.media); tag.textContent = NAMES[it.category] + ' · ' + it.title; v.play().catch(() => {}); };
    v.addEventListener('ended', () => { i = (i + 1) % list.length; play(); });
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { v.controls = true; v.autoplay = false; }
    box.replaceChildren(v, tag);
    play();
  }

  const needs = document.querySelector('[data-svc-page],[data-latest],[data-recent],[data-work],[data-reel],[data-thumb],[data-format-demo]');
  if (!needs) return;
  fetch(BASE + 'assets/work.json', { cache: 'no-cache' }).then(r => r.json()).then(data => {
    const gs = groups(data);
    const latest = gs.map(([, l]) => l[0]);
    document.querySelectorAll('[data-latest]').forEach(b => { b.replaceChildren(...latest.map(it => card(it, b.dataset.latest || undefined))); });
    document.querySelectorAll('[data-recent]').forEach(b => {
      const n = Number(b.dataset.recent) || 12;
      const all = gs.flatMap(([, l]) => l).sort((a, c) => Date.parse(c.completed_at) - Date.parse(a.completed_at));
      // interleave formats so the row is varied
      const picked = [], seen = {};
      for (const it of all) { if ((seen[it.category] = (seen[it.category] || 0) + 1) <= 2) picked.push(it); if (picked.length >= n) break; }
      b.replaceChildren(...picked.map(it => card(it)));
    });
    document.querySelectorAll('[data-thumb]').forEach(img => {
      const g = gs.find(([c]) => c === img.dataset.thumb); const n = Number(img.dataset.n || 0);
      if (g) { const it = g[1][Math.min(n, g[1].length - 1)]; img.src = wide(it); img.alt = it.alt || it.title; if (it.focus_card) img.style.objectPosition = it.focus_card; }
    });
    // Arrow version: formats A to Z, three in view (one on phones); the arrows move one format at a time, wrapping round
    document.querySelectorAll('[data-svc-page]').forEach(grid => {
      const box = grid.parentElement;
      const cards = [...grid.querySelectorAll(':scope > .svc')].sort((a, b) => a.querySelector('h3').textContent.localeCompare(b.querySelector('h3').textContent));
      grid.replaceChildren(...cards);
      let start = 0;
      const per = () => (window.matchMedia('(max-width:760px)').matches ? 1 : 3);
      const show = () => { const n = per(); cards.forEach((c, i) => { c.hidden = ((i - start + cards.length) % cards.length) >= n; });
        const order = cards.map((c, i) => [(i - start + cards.length) % cards.length, c]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
        grid.replaceChildren(...order); };
      box.querySelector('[data-svc-prev]')?.addEventListener('click', () => { start = (start - 1 + cards.length) % cards.length; show(); });
      box.querySelector('[data-svc-next]')?.addEventListener('click', () => { start = (start + 1) % cards.length; show(); });
      window.addEventListener('resize', show);
      show();
    });
    document.querySelectorAll('[data-reel]').forEach(b => renderReel(b, gs));
    document.querySelectorAll('[data-work]').forEach(b => renderWork(b, gs));
    document.querySelectorAll('[data-format-demo]').forEach(b => renderWork(b, gs));
  }).catch(() => {});

  // Horizontal scrollers with arrow buttons
  document.querySelectorAll('[data-scroll-prev],[data-scroll-next]').forEach(btn => {
    btn.addEventListener('click', () => {
      const t = document.getElementById(btn.dataset.scrollPrev || btn.dataset.scrollNext);
      t.scrollBy({ left: (btn.dataset.scrollPrev ? -1 : 1) * t.clientWidth * 0.8, behavior: 'smooth' });
    });
  });
})();
