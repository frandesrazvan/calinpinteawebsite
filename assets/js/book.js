/*
  Cartea: paginile umplu ecranul și se răsfoiesc cu o foaie care se întoarce în 3D în jurul cotorului.
  Pe ecran lat se văd două pagini (spread), pe ecran îngust una singură.
  Capitolele sunt semne de carte deasupra paginilor: cele deja trecute stau pe pagina din stânga,
  cele care urmează pe pagina din dreapta. Pe ecran îngust apare în locul lor un cuprins lateral.
*/
import { SECTIONS, SECTION_BY_ID, buildFlows, subItems } from './chapters.js';
import { clamp, div, esc, h } from './dom.js';
import { isLightboxOpen, openLightbox } from './lightbox.js';
import { paginate } from './paginate.js';

const root = document.documentElement;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FLIP_MS = 900;
const DRAG_SETTLE_MS = 520;

const stage = document.getElementById('stage');
const controls = document.getElementById('controls');
const nav = document.getElementById('cuprins');
const navButton = document.getElementById('cuprins-btn');

let book, measure, slotL, slotR, marksEl, flyEl, labelEl, prevBtn, nextBtn;
let geo = null;
let pages = [];
let anchors = {};
let gallery = {};
let pos = 0;
let busy = false;
let lastAnchor = null;
let openMark = null;
let suppressClick = false;

/* ---------- poziții ----------
   Pe două pagini, poziția k arată paginile 2k (stânga) și 2k+1 (dreapta). Pe o pagină, poziția i arată pagina i. */

const isSpread = () => geo.mode === 'spread';
const maxPos = () => (isSpread() ? pages.length / 2 - 1 : pages.length - 1);
const pageToPos = (i) => (isSpread() ? Math.floor(i / 2) : i);
const visiblePages = (p) => (isSpread() ? [2 * p, 2 * p + 1] : [p]);

/* ---------- dimensiuni: paginile umplu ecranul ---------- */

function computeGeo() {
  const vw = innerWidth;
  const vh = innerHeight;
  const narrow = vw < 900;
  const side = narrow ? 6 : 10;
  const top = narrow ? 56 : 80;
  const controlsHeight = 64;
  const cv = narrow ? 10 : 20;
  const cvs = narrow ? 12 : 30;
  const availW = vw - side * 2 - cvs * 2;
  const w = Math.floor(narrow ? availW : availW / 2);
  const hgt = Math.floor(vh - top - controlsHeight - 6 - cv);
  const fs = clamp(Math.min(hgt * 0.024, w * 0.034), 15, 24);
  const padx = Math.round(Math.max(w * 0.085, (w - fs * 36) / 2));
  return { mode: narrow ? 'single' : 'spread', narrow, w, h: hgt, top, cv, cvs, fs, padx, pady: Math.round(hgt * 0.05) };
}

function layout(force) {
  const g = computeGeo();
  if (!force && geo && g.w === geo.w && g.h === geo.h && g.mode === geo.mode) return;
  const keepAnchor = geo ? currentAnchor() : null;
  const keepFirst = geo ? visiblePages(pos)[0] : 0;
  geo = g;
  root.classList.toggle('is-spread', isSpread());
  root.classList.toggle('is-single', !isSpread());
  root.classList.toggle('is-narrow', g.narrow);
  const vars = { pw: g.w, ph: g.h, fs: g.fs, padx: g.padx, pady: g.pady, top: g.top, cv: g.cv, cvs: g.cvs };
  for (const [name, value] of Object.entries(vars)) root.style.setProperty(`--${name}`, `${value}px`);
  book.style.width = `${isSpread() ? g.w * 2 : g.w}px`;
  book.style.height = `${g.h}px`;
  measure.style.width = `${g.w}px`;
  measure.style.height = `${g.h}px`;

  const built = buildFlows();
  gallery = built.gallery;
  ({ pages, anchors } = paginate(built.flows, measure, isSpread()));

  if (keepAnchor === null) return;
  pos = keepAnchor && keepAnchor in anchors ? pageToPos(anchors[keepAnchor]) : Math.min(pageToPos(keepFirst), maxPos());
  render();
}

/* ---------- afișare ---------- */

const put = (slot, page) => slot.replaceChildren(...(page ? [page.el] : []));

function render() {
  if (isSpread()) {
    put(slotL, pages[2 * pos]);
    put(slotR, pages[2 * pos + 1]);
  } else {
    put(slotL, null);
    put(slotR, pages[pos]);
  }
  setStacks(pos);
  preloadNearby();
  book.classList.toggle('at-start', pos === 0);
  book.classList.toggle('at-end', pos === maxPos());
  updateUI();
}

function preloadNearby() {
  const first = visiblePages(pos)[0];
  for (const page of pages.slice(Math.max(0, first - 3), first + 6)) {
    for (const img of page.el.querySelectorAll('img[loading="lazy"]')) img.loading = 'eager';
  }
}

/** Grosimea teancului de pagini din stânga și din dreapta, după cât s-a citit. */
function setStacks(p) {
  const max = clamp(geo.w * 0.018, 4, 14);
  const last = Math.max(1, maxPos());
  book.style.setProperty('--stackL', `${isSpread() ? (p / last) * max + 2 : 0}px`);
  book.style.setProperty('--stackR', `${((last - p) / last) * max + 2}px`);
}

/* ---------- întoarcerea foii ---------- */

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

function animate(from, to, duration, apply) {
  return new Promise((resolve) => {
    if (reducedMotion || duration <= 0) {
      apply(to);
      resolve();
      return;
    }
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / duration);
      apply(from + (to - from) * ease(k));
      if (k < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
}

function makeLeaf(front, back) {
  const leaf = div('leaf');
  const faces = [[div('face face-front'), front], [div('face face-back'), back]].map(([face, page]) => {
    if (page) face.append(page.el);
    else face.classList.add('face-paper');
    const shade = div('shade');
    face.append(shade);
    leaf.append(face);
    return shade;
  });
  return { leaf, shadeFront: faces[0], shadeBack: faces[1] };
}

/** Pregătește întoarcerea de la poziția a la b; set(p) o desenează la progresul p ∈ [0, 1]. */
function makeFlip(a, b) {
  const forward = b > a;
  const castR = div('cast cast-r');
  const castL = div('cast cast-l');
  let parts;
  if (isSpread()) {
    put(slotL, pages[2 * Math.min(a, b)]);
    put(slotR, pages[2 * Math.max(a, b) + 1]);
    parts = forward ? makeLeaf(pages[2 * a + 1], pages[2 * b]) : makeLeaf(pages[2 * b + 1], pages[2 * a]);
  } else {
    put(slotL, null);
    put(slotR, pages[forward ? b : a]);
    parts = makeLeaf(pages[forward ? a : b], null);
  }
  const { leaf, shadeFront, shadeBack } = parts;
  slotR.append(castR);
  slotL.append(castL);
  book.append(leaf);
  setStacks(Math.min(a, b));

  return {
    set(p) {
      const angle = forward ? -180 * p : -180 * (1 - p);
      const x = Math.abs(angle);
      leaf.style.transform = `rotateY(${angle}deg)`;
      shadeFront.style.opacity = x < 90 ? (x / 90) * 0.35 : 0;
      shadeBack.style.opacity = x > 90 ? ((180 - x) / 90) * 0.35 : 0;
      castR.style.opacity = x < 90 ? Math.sin((x / 90) * (Math.PI / 2)) * (1 - x / 90) * 1.6 : 0;
      castL.style.opacity = x > 90 ? Math.sin(((180 - x) / 90) * (Math.PI / 2)) * (1 - (180 - x) / 90) * 1.6 : 0;
      if (!isSpread()) leaf.style.opacity = x > 120 ? Math.max(0, (180 - x) / 60) : 1;
    },
    done() {
      leaf.remove();
      castR.remove();
      castL.remove();
    },
  };
}

async function go(to) {
  to = clamp(to, 0, maxPos());
  if (to === pos || busy) return;
  busy = true;
  closeMenus();
  const flip = makeFlip(pos, to);
  flip.set(0);
  await animate(0, 1, FLIP_MS, flip.set);
  flip.done();
  pos = to;
  busy = false;
  render();
}

function turn(delta) {
  lastAnchor = null;
  go(pos + delta);
}

function goAnchor(anchor) {
  lastAnchor = anchor;
  if (anchor === 'inceput') go(0);
  else if (anchor in anchors) go(pageToPos(anchors[anchor]));
}

/* ---------- gest de tragere ---------- */

function setupDrag() {
  let drag = null;

  book.addEventListener('pointerdown', (e) => {
    if (busy || e.button !== 0) return;
    if (e.target.closest('a, button, input, textarea, select, label, .marks, .mark-fly')) return;
    const x = e.clientX - book.getBoundingClientRect().left;
    const half = isSpread() ? geo.w : geo.w / 2;
    drag = { id: e.pointerId, x0: e.clientX, t0: performance.now(), dir: x >= half ? 1 : -1, flip: null, p: 0 };
  });

  book.addEventListener('pointermove', (e) => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x0;
    if (!drag.flip) {
      if (Math.abs(dx) < 10 || (drag.dir === 1 ? dx > 0 : dx < 0)) return;
      const to = pos + drag.dir;
      if (to < 0 || to > maxPos()) {
        drag = null;
        return;
      }
      busy = true;
      closeMenus();
      drag.to = to;
      drag.flip = makeFlip(pos, to);
      book.setPointerCapture(e.pointerId);
    }
    drag.p = clamp(Math.abs(dx) / (geo.w * 1.1), 0, 1);
    drag.flip.set(drag.p);
    e.preventDefault();
  });

  const end = async (e) => {
    if (drag?.id !== e.pointerId) return;
    const d = drag;
    drag = null;
    if (!d.flip) return;
    const speed = Math.abs(e.clientX - d.x0) / Math.max(1, performance.now() - d.t0);
    const commit = d.p > 0.3 || speed > 0.5;
    suppressClick = true;
    setTimeout(() => { suppressClick = false; }, 50);
    await animate(d.p, commit ? 1 : 0, DRAG_SETTLE_MS, d.flip.set);
    d.flip.done();
    if (commit) {
      pos = d.to;
      lastAnchor = null;
    }
    busy = false;
    render();
  };
  book.addEventListener('pointerup', end);
  book.addEventListener('pointercancel', end);
}

/* ---------- capitole: semne de carte sus, cuprins pe ecran îngust ---------- */

const subList = (id) => subItems(id).map(({ anchor, title, place }) =>
  `<li><a href="#${anchor}" data-goto="${anchor}">${esc(title)}${place ? `<small>${esc(place)}</small>` : ''}</a></li>`).join('');

function buildNav() {
  nav.innerHTML = `
    <div class="cup-head"><p class="cup-kicker">Cuprins</p><a href="#" data-goto="inceput" class="cup-cover">Început</a></div>
    <ol class="cup-list">${SECTIONS.map(({ id, label }) => {
      const hasSub = subItems(id).length > 0;
      return `<li class="cup-item" data-sec="${id}">
        <div class="cup-row">
          <a href="#${id}" data-goto="${id}" class="cup-link">${esc(label)}</a>
          ${hasSub ? `<button type="button" class="cup-tog" aria-expanded="false" aria-label="Arată subcapitolele: ${esc(label)}"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>` : ''}
        </div>
        ${hasSub ? `<ul class="cup-sub" hidden>${subList(id)}</ul>` : ''}
      </li>`;
    }).join('')}</ol>`;

  nav.addEventListener('click', (e) => {
    const toggle = e.target.closest('.cup-tog');
    if (!toggle) return;
    const item = toggle.closest('.cup-item');
    const sub = item.querySelector('.cup-sub');
    const open = sub.hidden;
    sub.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    item.classList.toggle('open', open);
  });
  navButton.addEventListener('click', () => {
    const open = !root.classList.contains('nav-open');
    root.classList.toggle('nav-open', open);
    navButton.setAttribute('aria-expanded', String(open));
  });

  marksEl = h('<div class="marks" role="navigation" aria-label="Capitole"></div>');
  for (const { id, label } of SECTIONS) {
    const mark = h(`<button type="button" class="mark" data-sec="${id}" aria-expanded="false"><span class="mark-t">${esc(label)}</span></button>`);
    mark.classList.toggle('has-sub', subItems(id).length > 0);
    marksEl.append(mark);
  }
  flyEl = h('<div class="mark-fly" hidden></div>');
  marksEl.addEventListener('click', (e) => {
    const mark = e.target.closest('.mark');
    if (!mark) return;
    const id = mark.dataset.sec;
    if (!subItems(id).length) {
      closeMenus();
      goAnchor(id);
      return;
    }
    if (openMark === mark) {
      closeMenus();
      return;
    }
    closeMenus();
    openMark = mark;
    mark.classList.add('open');
    mark.setAttribute('aria-expanded', 'true');
    flyEl.innerHTML = `<a href="#${id}" data-goto="${id}" class="fly-main">${esc(SECTION_BY_ID[id].label)} →</a><ul>${subList(id)}</ul>`;
    const here = flyEl.querySelector(`[data-goto="${currentAnchor()}"]`);
    here?.classList.add('is-here');
    const x = parseFloat(mark.style.left) || 0;
    const width = Math.min(340, geo.w - 24);
    const left = mark.classList.contains('on-right') ? x + mark.offsetWidth - width : x;
    flyEl.style.width = `${width}px`;
    flyEl.style.left = `${clamp(left, 8, book.offsetWidth - width - 8)}px`;
    flyEl.hidden = false;
    here?.scrollIntoView({ block: 'nearest' });
  });
  book.append(marksEl, flyEl);
}

function closeMenus() {
  if (openMark) {
    openMark.classList.remove('open');
    openMark.setAttribute('aria-expanded', 'false');
    openMark = null;
  }
  if (flyEl) flyEl.hidden = true;
  if (root.classList.contains('nav-open')) {
    root.classList.remove('nav-open');
    navButton.setAttribute('aria-expanded', 'false');
  }
}

/* Semnul unui capitol stă pe pagina din stânga dacă începutul capitolului e pe pagina din stânga
   sau mai devreme; altfel pe cea din dreapta. La răsfoire, semnul trece dintr-o parte în cealaltă. */
function placeMarks() {
  if (!isSpread()) return;
  const leftPage = 2 * pos;
  const left = [];
  const right = [];
  for (const { id } of SECTIONS) ((anchors[id] ?? Infinity) <= leftPage ? left : right).push(id);

  const pad = 10;
  const gap = 5;
  const count = Math.max(left.length, right.length, 3);
  const width = Math.min(210, (geo.w - 2 * pad - (count - 1) * gap) / count);
  marksEl.style.setProperty('--mw', `${width}px`);
  marksEl.style.setProperty('--mfs', `${clamp(width * 0.17, 14, 20)}px`);
  left.forEach((id, i) => setMark(id, pad + i * (width + gap), false));
  right.forEach((id, i) => {
    const after = right.length - i;
    setMark(id, 2 * geo.w - pad - after * width - (after - 1) * gap, true);
  });
}

function setMark(id, x, onRight) {
  const mark = marksEl.querySelector(`[data-sec="${id}"]`);
  mark.style.left = `${x}px`;
  mark.classList.toggle('on-right', onRight);
  mark.classList.toggle('on-left', !onRight);
}

/* ---------- starea interfeței ---------- */

/** Metadatele paginii vizibile (dreapta înaintea stângii), sau ale ultimei pagini cu conținut dinainte. */
function currentMeta() {
  const visible = visiblePages(pos);
  for (const i of [...visible].reverse()) if (pages[i]?.meta) return pages[i].meta;
  for (let k = visible[0]; k >= 0; k--) if (pages[k].meta) return pages[k].meta;
  return null;
}

/** Ancora care descrie ce se vede acum: cea cerută explicit, prima de pe paginile vizibile, sau ultima dinainte. */
function currentAnchor() {
  const visible = visiblePages(pos);
  const first = visible[0];
  const last = visible.at(-1);
  if (first === 0) return '';
  if (lastAnchor in anchors && visible.includes(anchors[lastAnchor])) return lastAnchor;
  let inView = null;
  let before = null;
  let beforePage = -1;
  for (const [anchor, i] of Object.entries(anchors)) {
    if (i >= first && i <= last && (inView === null || i < anchors[inView])) inView = anchor;
    if (i <= first && (i > beforePage || (i === beforePage && anchor.includes('/')))) {
      beforePage = i;
      before = anchor;
    }
  }
  return inView || before || '';
}

function updateUI() {
  const meta = currentMeta();
  const section = SECTION_BY_ID[meta?.section];
  labelEl.textContent = section ? section.label + (meta.head ? ` · ${meta.head}` : '') : 'Călin Pintea';
  prevBtn.disabled = pos === 0;
  nextBtn.disabled = pos === maxPos();

  for (const el of document.querySelectorAll('[data-sec]')) {
    const current = el.dataset.sec === section?.id;
    el.classList.toggle('is-current', current);
    if (!el.classList.contains('mark')) continue;
    if (current) el.setAttribute('aria-current', 'true');
    else el.removeAttribute('aria-current');
  }
  placeMarks();

  const anchor = currentAnchor();
  const url = location.pathname + location.search + (anchor ? `#${anchor}` : '');
  if (location.pathname + location.search + location.hash !== url) history.replaceState(null, '', url);
  for (const el of nav.querySelectorAll('[data-goto]')) el.classList.toggle('is-here', Boolean(anchor) && el.dataset.goto === anchor);
}

/* ---------- pornire ---------- */

function buildBook() {
  book = div('book');
  const binding = div('binding');
  binding.setAttribute('aria-hidden', 'true');
  binding.append(div('board'), div('spine'));
  slotL = div('slot slot-l');
  slotR = div('slot slot-r');
  const cornerPrev = h('<button type="button" class="turn turn-prev" aria-label="Pagina anterioară"></button>');
  const cornerNext = h('<button type="button" class="turn turn-next" aria-label="Pagina următoare"></button>');
  cornerPrev.addEventListener('click', () => turn(-1));
  cornerNext.addEventListener('click', () => turn(1));
  book.append(binding, slotL, slotR, cornerPrev, cornerNext);

  measure = div('measure');
  measure.setAttribute('aria-hidden', 'true');
  stage.append(book, measure);

  controls.innerHTML = `
    <button type="button" class="c-prev" aria-label="Pagina anterioară">‹</button>
    <span class="c-label" aria-live="polite"></span>
    <button type="button" class="c-next" aria-label="Pagina următoare">›</button>`;
  labelEl = controls.querySelector('.c-label');
  prevBtn = controls.querySelector('.c-prev');
  nextBtn = controls.querySelector('.c-next');
  prevBtn.addEventListener('click', () => turn(-1));
  nextBtn.addEventListener('click', () => turn(1));
}

function onClick(e) {
  const link = e.target.closest('[data-goto]');
  if (link) {
    e.preventDefault();
    closeMenus();
    goAnchor(link.dataset.goto);
    return;
  }
  const photo = e.target.closest('[data-lb]');
  if (photo && !suppressClick) {
    openLightbox(gallery[photo.dataset.lb], Number(photo.dataset.i));
    return;
  }
  if (!e.target.closest('.marks, .mark-fly, #cuprins, #cuprins-btn')) closeMenus();
}

// Formularul nu are încă un server: arată confirmarea după validare.
function onSubmit(e) {
  const form = e.target.closest('.cform');
  if (!form) return;
  e.preventDefault();
  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }
  const status = form.querySelector('.cform-status');
  status.textContent = 'Mesajul a fost trimis. Vă mulțumim!';
  status.classList.add('is-ok');
  form.reset();
}

function onKeydown(e) {
  if (isLightboxOpen()) return;
  if (e.key === 'Escape') {
    closeMenus();
    return;
  }
  if (e.target.closest?.('input, textarea, select')) return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown') {
    e.preventDefault();
    turn(1);
  } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
    e.preventDefault();
    turn(-1);
  } else if (e.key === 'Home') {
    lastAnchor = null;
    go(0);
  } else if (e.key === 'End') {
    lastAnchor = null;
    go(maxPos());
  }
}

let resizeTimer;
function onResize() {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => (busy ? onResize() : layout(false)), 200);
}

const hashAnchor = () => decodeURIComponent(location.hash.slice(1));

buildBook();
buildNav();
setupDrag();
document.addEventListener('click', onClick);
document.addEventListener('submit', onSubmit);
document.addEventListener('keydown', onKeydown);
addEventListener('hashchange', () => {
  const anchor = hashAnchor();
  if (anchor && anchor !== currentAnchor()) goAnchor(anchor);
});
addEventListener('resize', onResize);

// Paginarea depinde de mărimea textului, deci așteaptă fonturile.
await document.fonts.ready;
layout(true);
const initial = hashAnchor();
lastAnchor = initial || null;
pos = initial in anchors ? pageToPos(anchors[initial]) : 0;
render();
setTimeout(() => root.classList.add('is-ready'), 60);
