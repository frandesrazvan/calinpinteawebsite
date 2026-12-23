/*
  Motorul „carte” — calinpintea.ro, varianta E (ediție legată).
  Construiește paginile din CARTE_DATA, împarte textul pe pagini după mărimea ecranului
  și le răsfoiește: foaia se întoarce în 3D în jurul cotorului.
  Pe ecran lat se văd două pagini (1–2, 3–4, ...); pe ecran îngust, una singură.
  Capitolele sunt semne de carte deasupra paginilor: cele deja trecute stau pe pagina
  din stânga, cele care urmează pe pagina din dreapta.
*/
(function () {
  'use strict';
  var D = window.CARTE_DATA;
  var html = document.documentElement;
  var ROOT = html.getAttribute('data-root') || '';
  var REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var SECTIONS = [
    { id: 'acasa', label: 'Acasă', key: 'home' },
    { id: 'interviuri', label: 'Interviuri', key: 'interviuri', num: 'I' },
    { id: 'lansari', label: 'Lansări de carte', key: 'lansari', num: 'II' },
    { id: 'simpozioane', label: 'Simpozioane - Conferințe', key: 'simpozioane', num: 'III' },
    { id: 'soapta', label: 'O șoaptă', key: 'home' },
    { id: 'carti', label: 'Cărți', key: 'home', num: 'IV' },
    { id: 'contact', label: 'Contact', key: 'contact', num: 'V' }
  ];
  var SEC = {};
  SECTIONS.forEach(function (s) { SEC[s.id] = s; });

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }
  function H(str) {
    var t = document.createElement('template');
    t.innerHTML = str.trim();
    return t.content.firstElementChild;
  }
  function div(cls) { var d = document.createElement('div'); d.className = cls; return d; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  /* ---------- conținut ---------- */

  var gallery = {};

  function opener(sec, sub) {
    return H('<header class="ch-head opener keep" data-anchor="' + sec.id + '">' +
      '<h1 class="ch-title">' + esc(sec.label) + '</h1>' +
      (sub ? '<p class="ch-sub">' + esc(sub) + '</p>' : '') +
      '<div class="orn" aria-hidden="true">❦</div></header>');
  }
  function tocItem(anchor, title, place) {
    return H('<a class="toc" href="#' + anchor + '" data-goto="' + anchor + '">' +
      '<span class="toc-t">' + esc(title) + (place ? '<small>' + esc(place) + '</small>' : '') + '</span>' +
      '</a>');
  }
  function eventBlocks(list, secId) {
    var out = [];
    list.forEach(function (ev, i) {
      var key = secId + '/' + (i + 1);
      if (i > 0) out.push(H('<div class="orn sep keep" aria-hidden="true">⁂</div>'));
      var head = H('<header class="ev-head keep" data-anchor="' + key + '"' + (i === 0 ? ' data-newpage="1"' : '') + '>' +
        '<p class="ev-kind">' + esc(ev.kind) + '</p><h3 class="ev-title">' + esc(ev.title) + '</h3>' +
        (ev.place ? '<p class="ev-place">' + esc(ev.place) + '</p>' : '') + '</header>');
      out.push(head);
      gallery[key] = ev.photos.map(function (src) { return { src: ROOT + src, cap: ev.title + (ev.place ? ' · ' + ev.place : '') }; });
      if (!ev.photos.length) {
        out.push(H('<p class="soon">Fotografiile de la acest eveniment vor fi adăugate în curând.</p>'));
      }
      for (var k = 0; k < ev.photos.length; k += 2) {
        var row = ev.photos.slice(k, k + 2);
        out.push(H('<div class="ph-row n' + row.length + '">' + row.map(function (src, j) {
          return '<button type="button" class="ph" data-lb="' + key + '" data-i="' + (k + j) + '" aria-label="Mărește fotografia ' + (k + j + 1) + ' din ' + ev.photos.length + '">' +
            '<img src="' + ROOT + src + '" alt="' + esc(ev.title) + '" loading="lazy" decoding="async"></button>';
        }).join('') + '</div>'));
      }
    });
    return out;
  }

  function buildFlows() {
    gallery = {};
    var F = [];

    F.push({ section: 'front', cls: 'pg-frontis', noHead: true, noNum: true, blocks: [
      H('<figure class="frontis"><img src="' + ROOT + 'media/portret-prima-pagina.jpg" alt="Călin Pintea, vorbind la o conferință"></figure>')
    ] });
    F.push({ section: 'front', cls: 'pg-motto', noHead: true, noNum: true, blocks: [
      H('<figure class="motto"><img src="' + ROOT + 'media/citat-coperta.png" alt="„Dragostea este un lux, pe care și-l permit doar cei bogați în sentimente.” Călin Pintea"></figure>')
    ] });

    var acasa = [
      H('<header class="ch-head opener keep" data-anchor="acasa">' +
        '<h1 class="ch-title">Acasă, statornicii, vitralii</h1><div class="orn" aria-hidden="true">❦</div></header>'),
      H('<p class="first dropcap">Născut pe la mijlocul anilor ’60 (care secol, n-are importanță), într-o zodie pe cale de dispariție (a celor care mai cred în educație și cultură), T.C.M.-ist eșuat pe țărmuri literare, cu aptitudini și calități într-o dulce suferință, așterne pe hârtie poeme, eseuri, beletristică, teatru, foc viu din configurații spirituale și le face cuib între coperte. În rest...mult prea puțin.</p>')
    ];
    [
      ['Afinități', 'biblioteci, muzee și văpăile Sfântului Munte Athos.'],
      ['Juruințe', 'prietenia, empatia, dăruirea.'],
      ['Înrădăcinări', 'picătura de cultură, pelerinajele, rugăciunea la ceas de seară.'],
      ['Fidelități', 'Janis și Freddie, Nichita și Esenin, Noica, De Niro, dar...Caravaggio înaintea tuturor.'],
      ['Colecții personale', 'biroul cu vreo 8500 de volume, unele mărturisiri de taină și câțiva prieteni numai buni de pus pe rană.'],
      ['Preferințe', 'muntele, nu marea, vinul roșu, nu berea; intimitățile, nu congestia umană.'],
      ['Nostalgii, melancolii', 'Costineștiul, studenția, focul de tabără.'],
      ['Nevroze', 'timpul tot mai scurt pentru...toate, superficialitatea, Liverpool (ah, fotbalul, bată-l vina).'],
      ['Top 3 cărți favorite', 'Agonie și extaz, Jurnalul fericirii, Maestrul și...de ce nu top 300?']
    ].forEach(function (d) {
      acasa.push(H('<p class="detail">' +
        '<strong>' + d[0] + ':</strong> ' + d[1] + '</p>'));
    });
    // Acasă: imaginea întreagă pe pagina din stânga, tot textul pe cea din dreapta
    F.push({ section: 'acasa', anchor: 'acasa', startLeft: true, cls: 'pg-frontis', noHead: true, noNum: true, blocks: [
      H('<figure class="frontis frontis-whole"><img src="' + ROOT + 'imagini/000.webp" alt="Pană de scris, pergament și lumânare"></figure>')
    ] });
    F.push({ section: 'acasa', fit: true, blocks: acasa });

    // Interviuri
    var iv = [opener(SEC.interviuri, 'Selecție de texte și dialoguri publicate.')];
    D.interviews.forEach(function (x) { iv.push(tocItem('interviu/' + x.slug, x.title)); });
    F.push({ section: 'interviuri', blocks: iv });
    D.interviews.forEach(function (x) {
      var b = [H('<header class="art-head keep" data-anchor="interviu/' + x.slug + '"><p class="art-kicker">Interviu</p>' +
        '<h2 class="art-title">' + esc(x.title) + '</h2>' + (x.sub ? '<p class="art-sub">' + esc(x.sub) + '</p>' : '') +
        '<div class="orn small" aria-hidden="true">❦</div></header>')];
      if (x.body) {
        var t = document.createElement('template');
        t.innerHTML = x.body;
        var first = true;
        Array.prototype.slice.call(t.content.children).forEach(function (n) {
          if (n.tagName === 'P' && first && !n.classList.contains('intro')) { n.classList.add('first'); first = false; }
          b.push(n);
        });
        b.push(H('<p class="fin" aria-hidden="true">❧</p>'));
      } else {
        b.push(H('<p class="soon">Textul acestui interviu va fi adăugat în curând.</p>'));
      }
      F.push({ section: 'interviuri', key: 'interviu:' + x.slug, head: x.title, blocks: b });
    });

    // Lansări, simpozioane
    ['lansari', 'simpozioane'].forEach(function (id) {
      var list = D[id];
      var b = [opener(SEC[id], id === 'lansari'
        ? 'Lansări de carte, întâlniri cu cititorii și momente editoriale.'
        : 'Simpozioane, conferințe, întâlniri culturale și momente duhovnicești.')];
      list.forEach(function (ev, i) { b.push(tocItem(id + '/' + (i + 1), ev.title, ev.place)); });
      F.push({ section: id, blocks: b.concat(eventBlocks(list, id)) });
    });

    // O șoaptă: fotografia pe pagina din stânga, mesajul pe cea din dreapta (ca paginile 1–2)
    F.push({ section: 'soapta', anchor: 'soapta', startLeft: true, cls: 'pg-frontis', noHead: true, noNum: true, blocks: [
      H('<figure class="frontis"><img src="' + ROOT + 'media/soapta-foto.jpg" style="aspect-ratio:803/1070" alt="Cartea „Flori de dor”, ținută în mână într-o cameră de spital"></figure>')
    ] });
    F.push({ section: 'soapta', cls: 'pg-motto', noHead: true, noNum: true, blocks: [
      H('<figure class="motto"><img src="' + ROOT + 'media/soapta-mesaj-rama.png" alt="„Cea mai onorantă dovadă de încredere... cel mai frumos compliment... într-o cameră de spital unde puține lucruri mai contează...”"></figure>')
    ] });

    // Cărți
    var c = [opener(SEC.carti, 'Cărțile lui Călin Pintea se pot comanda online, direct de la editură.')];
    D.books.forEach(function (bk) {
      c.push(H('<div class="bk">' + (bk.img
        ? '<img src="' + ROOT + bk.img + '" alt="Coperta cărții „' + esc(bk.title) + '”" loading="lazy">'
        : '<div class="bk-ph" role="img" aria-label="Coperta urmează"><span>' + esc(bk.title) + '</span></div>') +
        '<div><p class="bk-meta">' + esc(bk.meta) + '</p><h3 class="bk-title">' + esc(bk.title) + '</h3>' +
        (bk.text ? '<p class="bk-text">' + esc(bk.text) + '</p>' : '') + '</div></div>'));
    });
    F.push({ section: 'carti', blocks: c });

    // Contact
    F.push({ section: 'contact', blocks: [
      opener(SEC.contact, 'Pentru invitații, lansări sau un gând despre cărți, scrieți aici.'),
      H('<form class="cform" data-demo-form novalidate>' +
        '<label><span>Nume</span><input name="name" autocomplete="name" maxlength="120" required></label>' +
        '<label><span>Email</span><input type="email" name="email" autocomplete="email" maxlength="160" required></label>' +
        '<label><span>Telefon</span><input type="tel" name="phone" autocomplete="tel" maxlength="40"></label>' +
        '<label><span>Mesaj</span><textarea name="message" rows="4" minlength="10" maxlength="3000" required></textarea></label>' +
        '<p class="cform-status" role="status" aria-live="polite"></p>' +
        '<p class="order"><button class="btn" type="submit">Trimite mesajul</button></p></form>')
    ] });
    return F;
  }

  /* ---------- paginare ---------- */

  var stage, book, measure, slotL, slotR, marksEl, flyEl, labelEl, prevBtn, nextBtn;
  var geo, lastAnchor = null, pages = [], anchors = {}, pos = 0, busy = false, openMark = null;

  function spread() { return geo.mode === 'spread'; }

  function newPage(flow) {
    var pg = div('pg');
    if (flow.cls) pg.classList.add(flow.cls);
    pg.appendChild(div('pg-head'));
    var body = div('pg-body');
    var fl = div('pg-flow');
    body.appendChild(fl);
    pg.appendChild(body);
    pg.appendChild(div('pg-foot'));
    pg._flow = fl;
    pg._body = body;
    pg._meta = { section: flow.section, key: flow.key || (SEC[flow.section] ? SEC[flow.section].key : 'home'), head: flow.head, noHead: flow.noHead, noNum: flow.noNum };
    measure.appendChild(pg);
    return pg;
  }
  function fits(pg) { return pg._flow.offsetHeight <= pg._body.clientHeight + 0.5; }

  function textOffsets(n) {
    var offs = [], base = 0, w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), t, m, re = /\s+/g;
    while ((t = w.nextNode())) {
      re.lastIndex = 0;
      while ((m = re.exec(t.data))) if (base + m.index > 0) offs.push(base + m.index);
      base += t.data.length;
    }
    return offs;
  }
  function locate(n, off) {
    var w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), t, base = 0;
    while ((t = w.nextNode())) {
      if (off <= base + t.data.length) return [t, off - base];
      base += t.data.length;
    }
    return null;
  }
  function cut(n, off, keepHead) {
    var c = n.cloneNode(true), at = locate(c, off), r = document.createRange();
    if (keepHead) { r.setStart(at[0], at[1]); r.setEnd(c, c.childNodes.length); }
    else { r.setStart(c, 0); r.setEnd(at[0], at[1]); }
    r.deleteContents();
    if (!keepHead) {
      var ft = locate(c, 0);
      if (ft) ft[0].data = ft[0].data.replace(/^\s+/, '');
      c.classList.add('cont');
      c.classList.remove('dropcap');
      c.removeAttribute('data-anchor');
    }
    return c;
  }

  function paginate(flows) {
    measure.replaceChildren();
    pages = [];
    anchors = {};
    flows.forEach(function (flow) {
      if (flow.startLeft && spread() && pages.length % 2) pages.push(blankPage());
      var pg = newPage(flow);
      pg._meta.noHead = true;
      pages.push(pg);
      if (flow.anchor) anchors[flow.anchor] = pages.length - 1;
      if (flow.fit) {
        flow.blocks.forEach(function (b) { pg._flow.appendChild(b); record(b); });
        for (var s = 1; !fits(pg) && s > .5; s -= .02) pg._flow.style.fontSize = s.toFixed(2) + 'em';
        return;
      }
      var queue = flow.blocks.slice();
      while (queue.length) {
        var blk = queue.shift();
        if (blk.getAttribute('data-newpage') && pg._flow.children.length) { pg = newPage(flow); pages.push(pg); }
        pg._flow.appendChild(blk);
        if (fits(pg)) { record(blk); continue; }
        pg._flow.removeChild(blk);
        if (blk.tagName === 'P' && !blk.classList.contains('keep')) {
          var offs = textOffsets(blk), lo = 0, hi = offs.length - 1, best = -1;
          while (lo <= hi) {
            var mid = (lo + hi) >> 1, head = cut(blk, offs[mid], true);
            pg._flow.appendChild(head);
            var ok = fits(pg);
            pg._flow.removeChild(head);
            if (ok) { best = mid; lo = mid + 1; } else hi = mid - 1;
          }
          if (best >= 3 || (best >= 0 && !pg._flow.children.length)) {
            var h = cut(blk, offs[best], true);
            pg._flow.appendChild(h);
            record(h);
            queue.unshift(cut(blk, offs[best], false));
            pg = newPage(flow); pages.push(pg);
            continue;
          }
        }
        if (!pg._flow.children.length) { pg._flow.appendChild(blk); record(blk); continue; }
        var carry = [];
        while (pg._flow.lastElementChild && pg._flow.lastElementChild.classList.contains('keep') && pg._flow.children.length > 1) {
          carry.unshift(pg._flow.removeChild(pg._flow.lastElementChild));
        }
        pg = newPage(flow); pages.push(pg);
        queue = carry.concat([blk], queue);
      }
    });
    if (spread() && pages.length % 2) pages.push(blankPage());

    function record(blk) {
      if (!blk.matches('[data-anchor]')) return;
      var a = blk.getAttribute('data-anchor');
      if (!(a in anchors)) anchors[a] = pages.length - 1;
    }

    pages.forEach(function (pg, i) {
      var m = pg._meta, left = spread() && i % 2 === 0;
      pg.classList.add(spread() ? (left ? 'is-left' : 'is-right') : 'is-single');
      if (m && !m.noHead) {
        var secLabel = SEC[m.section] ? SEC[m.section].label : '';
        pg.firstChild.textContent = left ? 'Călin Pintea' : (m.head || secLabel);
      }
    });
    measure.replaceChildren();
  }
  function blankPage() {
    var pg = H('<div class="pg pg-blank"><div class="orn" aria-hidden="true">❦</div></div>');
    pg._meta = null;
    return pg;
  }

  /* ---------- poziții ----------
     Pe două pagini, poziția k arată paginile 2k (stânga) și 2k+1 (dreapta).
     Pe o pagină, poziția i arată pagina i. */

  function maxPos() { return spread() ? pages.length / 2 - 1 : pages.length - 1; }
  function pageToPos(i) { return spread() ? Math.floor(i / 2) : i; }
  function visiblePages(p) { return spread() ? [2 * p, 2 * p + 1] : [p]; }

  /* ---------- afișare ---------- */

  function put(slot, pg) { slot.replaceChildren(); if (pg) slot.appendChild(pg); }

  function renderStatic() {
    if (spread()) { put(slotL, pages[2 * pos]); put(slotR, pages[2 * pos + 1]); }
    else { put(slotL, null); put(slotR, pages[pos]); }
    setStacks(pos);
    preload();
    book.classList.toggle('at-start', pos === 0);
    book.classList.toggle('at-end', pos === maxPos());
    updateUI();
  }
  function preload() {
    var c = visiblePages(pos)[0];
    for (var i = Math.max(0, c - 3); i <= Math.min(pages.length - 1, c + 5); i++) {
      pages[i].querySelectorAll('img[loading="lazy"]').forEach(function (im) { im.loading = 'eager'; });
    }
  }
  function setStacks(p) {
    var max = clamp(geo.w * 0.018, 4, 14), M = Math.max(1, maxPos());
    book.style.setProperty('--stackL', (spread() ? (p / M) * max + 2 : 0) + 'px');
    book.style.setProperty('--stackR', ((M - p) / M) * max + 2 + 'px');
  }

  /* ---------- animație ---------- */

  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function animate(from, to, dur, fn) {
    return new Promise(function (res) {
      if (REDUCED || dur <= 0) { fn(to); res(); return; }
      var t0 = performance.now();
      function step(t) {
        var k = Math.min(1, (t - t0) / dur);
        fn(from + (to - from) * ease(k));
        if (k < 1) requestAnimationFrame(step); else res();
      }
      requestAnimationFrame(step);
    });
  }

  function makeLeaf(frontPg, backPg) {
    var leaf = div('leaf');
    var f = div('face face-front'), b = div('face face-back');
    if (frontPg) f.appendChild(frontPg); else f.classList.add('face-paper');
    if (backPg) b.appendChild(backPg); else b.classList.add('face-paper');
    var sf = div('shade'), sb = div('shade');
    f.appendChild(sf); b.appendChild(sb);
    leaf.appendChild(f); leaf.appendChild(b);
    leaf._sf = sf; leaf._sb = sb;
    return leaf;
  }

  function makeFlip(a, b) {
    var fwd = b > a, leaf, castR = div('cast cast-r'), castL = div('cast cast-l');
    if (spread()) {
      put(slotL, pages[2 * Math.min(a, b)]);
      put(slotR, pages[2 * Math.max(a, b) + 1]);
      leaf = fwd ? makeLeaf(pages[2 * a + 1], pages[2 * b]) : makeLeaf(pages[2 * b + 1], pages[2 * a]);
    } else {
      put(slotL, null);
      put(slotR, pages[fwd ? b : a]);
      leaf = makeLeaf(pages[fwd ? a : b], null);
      leaf.classList.add('leaf-single');
    }
    slotR.appendChild(castR);
    slotL.appendChild(castL);
    book.appendChild(leaf);
    setStacks(Math.min(a, b));
    return {
      set: function (p) {
        var ang = fwd ? -180 * p : -180 * (1 - p), x = Math.abs(ang);
        leaf.style.transform = 'rotateY(' + ang + 'deg)';
        leaf._sf.style.opacity = x < 90 ? (x / 90) * 0.35 : 0;
        leaf._sb.style.opacity = x > 90 ? ((180 - x) / 90) * 0.35 : 0;
        castR.style.opacity = x < 90 ? Math.sin(x / 90 * Math.PI / 2) * (1 - x / 90) * 1.6 : 0;
        castL.style.opacity = x > 90 ? Math.sin((180 - x) / 90 * Math.PI / 2) * (1 - (180 - x) / 90) * 1.6 : 0;
        if (!spread()) leaf.style.opacity = x > 120 ? Math.max(0, (180 - x) / 60) : 1;
      },
      done: function () { leaf.remove(); castR.remove(); castL.remove(); }
    };
  }

  function go(to) {
    to = clamp(to, 0, maxPos());
    if (to === pos || busy) return Promise.resolve();
    busy = true;
    closeMenus();
    var fl = makeFlip(pos, to);
    fl.set(0);
    return animate(0, 1, 900, fl.set).then(function () {
      fl.done();
      pos = to;
      busy = false;
      renderStatic();
    });
  }
  function next() { lastAnchor = null; return go(pos + 1); }
  function prev() { lastAnchor = null; return go(pos - 1); }
  function goAnchor(a) {
    lastAnchor = a;
    if (a === 'inceput') return go(0);
    if (a in anchors) return go(pageToPos(anchors[a]));
    return Promise.resolve();
  }

  /* ---------- gest de tragere ---------- */

  function setupDrag() {
    var st = null;
    book.addEventListener('pointerdown', function (e) {
      if (busy || e.button !== 0) return;
      if (e.target.closest('a,button,input,textarea,select,label,.marks,.mark-fly')) return;
      var r = book.getBoundingClientRect(), x = e.clientX - r.left;
      var half = spread() ? geo.w : geo.w / 2;
      st = { x0: e.clientX, t0: performance.now(), dir: x >= half ? 1 : -1, fl: null, p: 0, id: e.pointerId };
    });
    book.addEventListener('pointermove', function (e) {
      if (!st || st.id !== e.pointerId) return;
      var dx = e.clientX - st.x0;
      if (!st.fl) {
        if (Math.abs(dx) < 10 || (st.dir === 1 ? dx > 0 : dx < 0)) return;
        var to = pos + st.dir;
        if (to < 0 || to > maxPos()) { st = null; return; }
        busy = true;
        closeMenus();
        st.to = to;
        st.fl = makeFlip(pos, to);
        try { book.setPointerCapture(e.pointerId); } catch (err) { /* ignorat */ }
      }
      st.p = clamp(Math.abs(dx) / (geo.w * 1.1), 0, 1);
      st.fl.set(st.p);
      e.preventDefault();
    });
    function end(e) {
      if (!st || st.id !== e.pointerId) return;
      var s = st;
      st = null;
      if (!s.fl) return;
      var speed = Math.abs(e.clientX - s.x0) / Math.max(1, performance.now() - s.t0);
      var commit = s.p > 0.3 || speed > 0.5;
      animate(s.p, commit ? 1 : 0, 520, s.fl.set).then(function () {
        s.fl.done();
        if (commit) { pos = s.to; lastAnchor = null; }
        busy = false;
        renderStatic();
      });
      book._dragged = true;
      setTimeout(function () { book._dragged = false; }, 50);
    }
    book.addEventListener('pointerup', end);
    book.addEventListener('pointercancel', end);
  }

  /* ---------- capitole: semne de carte sus, cuprins pe ecran îngust ---------- */

  function subItems(id) {
    if (id === 'interviuri') return D.interviews.map(function (x) { return { a: 'interviu/' + x.slug, t: x.title }; });
    if (id === 'lansari' || id === 'simpozioane') return D[id].map(function (x, i) { return { a: id + '/' + (i + 1), t: x.title, s: x.place }; });
    return [];
  }
  function subHtml(id) {
    return subItems(id).map(function (it) {
      return '<li>' + (it.href
        ? '<a href="' + it.href + '" target="_blank" rel="noopener noreferrer">' + esc(it.t) + '</a>'
        : '<a href="#' + it.a + '" data-goto="' + it.a + '">' + esc(it.t) + (it.s ? '<small>' + esc(it.s) + '</small>' : '') + '</a>') + '</li>';
    }).join('');
  }

  function buildNav() {
    var nav = document.getElementById('cuprins');
    var h = '<div class="cup-head"><p class="cup-kicker">Cuprins</p><a href="#" data-goto="inceput" class="cup-cover">Început</a></div><ol class="cup-list">';
    SECTIONS.forEach(function (s) {
      var sub = subItems(s.id);
      h += '<li class="cup-item" data-sec="' + s.id + '"><div class="cup-row"><a href="#' + s.id + '" data-goto="' + s.id + '" class="cup-link">' + esc(s.label) + '</a>' +
        (sub.length ? '<button type="button" class="cup-tog" aria-expanded="false" aria-label="Arată subcapitolele: ' + esc(s.label) + '"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>' : '') +
        '</div>' + (sub.length ? '<ul class="cup-sub" hidden>' + subHtml(s.id) + '</ul>' : '') + '</li>';
    });
    nav.innerHTML = h + '</ol>';
    nav.addEventListener('click', function (e) {
      var tog = e.target.closest('.cup-tog');
      if (!tog) return;
      var li = tog.closest('.cup-item'), ul = li.querySelector('.cup-sub'), open = ul.hidden;
      ul.hidden = !open;
      tog.setAttribute('aria-expanded', open ? 'true' : 'false');
      li.classList.toggle('open', open);
    });
    var btn = document.getElementById('cuprins-btn');
    btn.addEventListener('click', function () {
      var open = !html.classList.contains('nav-open');
      html.classList.toggle('nav-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    marksEl = div('marks');
    marksEl.setAttribute('role', 'navigation');
    marksEl.setAttribute('aria-label', 'Capitole');
    SECTIONS.forEach(function (s) {
      var m = H('<button type="button" class="mark" data-sec="' + s.id + '" aria-expanded="false">' +
        '<span class="mark-t">' + esc(s.label) + '</span></button>');
      if (subItems(s.id).length) m.classList.add('has-sub');
      marksEl.appendChild(m);
    });
    flyEl = H('<div class="mark-fly" hidden></div>');
    marksEl.addEventListener('click', function (e) {
      var m = e.target.closest('.mark');
      if (!m) return;
      var id = m.getAttribute('data-sec');
      if (!subItems(id).length) { closeMenus(); goAnchor(id); return; }
      if (openMark === m) { closeMenus(); return; }
      closeMenus();
      openMark = m;
      m.classList.add('open');
      m.setAttribute('aria-expanded', 'true');
      flyEl.innerHTML = '<a href="#' + id + '" data-goto="' + id + '" class="fly-main">' + esc(SEC[id].label) + ' →</a><ul>' + subHtml(id) + '</ul>';
      var here = flyEl.querySelector('[data-goto="' + currentAnchor() + '"]');
      if (here) here.classList.add('is-here');
      var x = parseFloat(m.style.left) || 0, wFly = Math.min(340, geo.w - 24);
      var left = m.classList.contains('on-right') ? x + m.offsetWidth - wFly : x;
      flyEl.style.width = wFly + 'px';
      flyEl.style.left = clamp(left, 8, book.offsetWidth - wFly - 8) + 'px';
      flyEl.hidden = false;
      if (here) here.scrollIntoView({ block: 'nearest' });
    });
    book.appendChild(marksEl);
    book.appendChild(flyEl);
  }
  function closeMenus() {
    if (openMark) {
      openMark.classList.remove('open');
      openMark.setAttribute('aria-expanded', 'false');
      openMark = null;
    }
    if (flyEl) flyEl.hidden = true;
    if (html.classList.contains('nav-open')) {
      html.classList.remove('nav-open');
      document.getElementById('cuprins-btn').setAttribute('aria-expanded', 'false');
    }
  }

  /* Semnul unui capitol stă pe pagina din stânga dacă începutul capitolului e pe pagina
     din stânga sau mai devreme; altfel pe cea din dreapta. Ordinea capitolelor rămâne
     aceeași; la răsfoire, semnul trece dintr-o parte în cealaltă. */
  function placeMarks() {
    if (!spread()) return;
    var leftPage = 2 * pos, groups = { left: [], right: [] };
    SECTIONS.forEach(function (s) {
      var start = s.id in anchors ? anchors[s.id] : Infinity;
      groups[start <= leftPage ? 'left' : 'right'].push(s.id);
    });
    var pad = 10, gap = 5, room = geo.w - 2 * pad;
    var n = Math.max(groups.left.length, groups.right.length, 3);
    var mw = Math.min(210, (room - (n - 1) * gap) / n);
    marksEl.style.setProperty('--mw', mw + 'px');
    marksEl.style.setProperty('--mfs', clamp(mw * 0.17, 14, 20) + 'px');
    groups.left.forEach(function (id, i) { setMark(id, pad + i * (mw + gap), false); });
    var nr = groups.right.length;
    groups.right.forEach(function (id, i) { setMark(id, 2 * geo.w - pad - (nr - i) * mw - (nr - i - 1) * gap, true); });
  }
  function setMark(id, x, right) {
    var m = marksEl.querySelector('[data-sec="' + id + '"]');
    m.style.left = x + 'px';
    m.classList.toggle('on-right', right);
    m.classList.toggle('on-left', !right);
  }

  /* ---------- stare UI ---------- */

  function currentMeta() {
    var vis = visiblePages(pos), m = null;
    for (var i = vis.length - 1; i >= 0 && !m; i--) m = pages[vis[i]] && pages[vis[i]]._meta;
    for (var k = vis[0]; k >= 0 && !m; k--) m = pages[k]._meta;
    return m;
  }
  function currentAnchor() {
    var vis = visiblePages(pos);
    if (vis[0] === 0) return '';
    if (lastAnchor && lastAnchor in anchors && vis.indexOf(anchors[lastAnchor]) > -1) return lastAnchor;
    var first = vis[0], last = vis[vis.length - 1], inView = null, before = null, bi = -1;
    Object.keys(anchors).forEach(function (a) {
      var i = anchors[a];
      if (i >= first && i <= last && (inView === null || i < anchors[inView])) inView = a;
      if (i <= first && (i > bi || (i === bi && a.indexOf('/') > -1))) { bi = i; before = a; }
    });
    return inView || before || '';
  }
  function updateUI() {
    var vis = visiblePages(pos);
    var lm = currentMeta();
    labelEl.textContent = lm && SEC[lm.section] ? SEC[lm.section].label + (lm.head ? ' · ' + lm.head : '') : 'Călin Pintea';
    prevBtn.disabled = pos === 0;
    nextBtn.disabled = pos === maxPos();
    var m = currentMeta(), sec = m && SEC[m.section] ? m.section : '';
    html.setAttribute('data-page', m ? m.key : 'home');
    document.querySelectorAll('[data-sec]').forEach(function (n) {
      var on = n.getAttribute('data-sec') === sec;
      n.classList.toggle('is-current', on);
      if (n.classList.contains('mark')) { if (on) n.setAttribute('aria-current', 'true'); else n.removeAttribute('aria-current'); }
    });
    placeMarks();
    var a = currentAnchor();
    var url = location.pathname + location.search + (a ? '#' + a : '');
    if (location.pathname + location.search + location.hash !== url) history.replaceState(null, '', url);
    document.querySelectorAll('#cuprins [data-goto]').forEach(function (n) { n.classList.toggle('is-here', !!a && n.getAttribute('data-goto') === a); });
  }

  /* ---------- fotografii mărite ---------- */

  var lb;
  function openLightbox(key, i) {
    var list = gallery[key];
    if (!list || !list.length) return;
    if (!lb) {
      lb = H('<div class="lb" role="dialog" aria-modal="true" aria-label="Fotografie" hidden>' +
        '<button type="button" class="lb-x" aria-label="Închide">×</button>' +
        '<button type="button" class="lb-p" aria-label="Fotografia anterioară">‹</button>' +
        '<figure><img alt=""><figcaption></figcaption></figure>' +
        '<button type="button" class="lb-n" aria-label="Fotografia următoare">›</button></div>');
      document.body.appendChild(lb);
      lb.addEventListener('click', function (e) {
        if (e.target === lb || e.target.closest('.lb-x')) closeLb();
        else if (e.target.closest('.lb-p')) showLb(lb._i - 1);
        else if (e.target.closest('.lb-n')) showLb(lb._i + 1);
      });
    }
    lb._list = list;
    lb.hidden = false;
    showLb(i);
    lb.querySelector('.lb-x').focus();
  }
  function showLb(i) {
    var l = lb._list;
    lb._i = (i + l.length) % l.length;
    lb.querySelector('img').src = l[lb._i].src;
    lb.querySelector('img').alt = l[lb._i].cap;
    lb.querySelector('figcaption').textContent = l[lb._i].cap + ' · ' + (lb._i + 1) + ' / ' + l.length;
    lb.querySelector('.lb-p').hidden = lb.querySelector('.lb-n').hidden = l.length < 2;
  }
  function closeLb() { if (lb) lb.hidden = true; }

  /* ---------- dimensiuni: paginile umplu ecranul ---------- */

  function computeGeo() {
    var vw = innerWidth, vh = innerHeight, narrow = vw < 900;
    var mode = narrow ? 'single' : 'spread';
    var side = narrow ? 6 : 10, top = narrow ? 56 : 80, ctrl = 64, cv = narrow ? 10 : 20, cvs = narrow ? 12 : 30;
    var aw = vw - side * 2 - cvs * 2, ah = vh - top - ctrl - 6 - cv;
    var w = Math.floor(narrow ? aw : aw / 2), h = Math.floor(ah);
    var fs = clamp(Math.min(h * 0.024, w * 0.034), 15, 24);
    var padx = Math.round(Math.max(w * 0.085, (w - fs * 36) / 2));
    return { mode: mode, w: w, h: h, narrow: narrow, top: top, cv: cv, cvs: cvs, fs: fs, padx: padx, pady: Math.round(h * 0.05) };
  }

  function layout(force) {
    var g = computeGeo();
    if (!force && geo && g.w === geo.w && g.h === geo.h && g.mode === geo.mode) return;
    var keepAnchor = geo ? currentAnchor() : null, keepFirst = geo ? visiblePages(pos)[0] : 0;
    geo = g;
    html.classList.toggle('is-spread', g.mode === 'spread');
    html.classList.toggle('is-single', g.mode !== 'spread');
    html.classList.toggle('is-narrow', g.narrow);
    var vars = { '--pw': g.w, '--ph': g.h, '--fs': g.fs, '--padx': g.padx, '--pady': g.pady, '--top': g.top, '--cv': g.cv, '--cvs': g.cvs };
    Object.keys(vars).forEach(function (k) { html.style.setProperty(k, vars[k] + 'px'); });
    book.style.width = (spread() ? g.w * 2 : g.w) + 'px';
    book.style.height = g.h + 'px';
    measure.style.width = g.w + 'px';
    measure.style.height = g.h + 'px';
    paginate(buildFlows());
    if (keepAnchor === null) return;
    pos = keepAnchor && keepAnchor in anchors ? pageToPos(anchors[keepAnchor]) : Math.min(pageToPos(keepFirst), maxPos());
    renderStatic();
  }

  /* ---------- pornire ---------- */

  function init() {
    stage = document.getElementById('stage');
    book = div('book');
    var binding = div('binding');
    binding.setAttribute('aria-hidden', 'true');
    binding.appendChild(div('board'));
    binding.appendChild(div('spine'));
    book.appendChild(binding);
    slotL = div('slot slot-l');
    slotR = div('slot slot-r');
    book.appendChild(slotL);
    book.appendChild(slotR);
    var hp = H('<button type="button" class="turn turn-prev" aria-label="Pagina anterioară"></button>');
    var hn = H('<button type="button" class="turn turn-next" aria-label="Pagina următoare"></button>');
    book.appendChild(hp);
    book.appendChild(hn);
    stage.appendChild(book);
    measure = div('measure');
    measure.setAttribute('aria-hidden', 'true');
    stage.appendChild(measure);

    var controls = document.getElementById('controls');
    controls.innerHTML = '<button type="button" class="c-prev" aria-label="Pagina anterioară">‹</button>' +
      '<span class="c-label" aria-live="polite"></span>' +
      '<button type="button" class="c-next" aria-label="Pagina următoare">›</button>';
    labelEl = controls.querySelector('.c-label');
    prevBtn = controls.querySelector('.c-prev');
    nextBtn = controls.querySelector('.c-next');
    prevBtn.addEventListener('click', prev);
    nextBtn.addEventListener('click', next);
    hp.addEventListener('click', prev);
    hn.addEventListener('click', next);

    buildNav();
    setupDrag();

    document.addEventListener('click', function (e) {
      var g = e.target.closest('[data-goto]');
      if (g) { e.preventDefault(); closeMenus(); goAnchor(g.getAttribute('data-goto')); return; }
      var ph = e.target.closest('[data-lb]');
      if (ph && !book._dragged) { openLightbox(ph.getAttribute('data-lb'), +ph.getAttribute('data-i')); return; }
      if (!e.target.closest('.marks,.mark-fly,#cuprins,#cuprins-btn')) closeMenus();
    });
    document.addEventListener('submit', function (e) {
      var f = e.target.closest('[data-demo-form]');
      if (!f) return;
      e.preventDefault();
      var st = f.querySelector('.cform-status');
      if (!f.checkValidity()) { f.reportValidity(); return; }
      st.textContent = 'Mesajul a fost trimis. Vă mulțumim!';
      st.classList.add('is-ok');
      f.reset();
    });
    document.addEventListener('keydown', function (e) {
      if (lb && !lb.hidden) {
        if (e.key === 'Escape') closeLb();
        if (e.key === 'ArrowRight') showLb(lb._i + 1);
        if (e.key === 'ArrowLeft') showLb(lb._i - 1);
        return;
      }
      if (e.key === 'Escape') { closeMenus(); return; }
      if (e.target.closest && e.target.closest('input,textarea,select')) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); next(); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); prev(); }
      else if (e.key === 'Home') { lastAnchor = null; go(0); }
      else if (e.key === 'End') { lastAnchor = null; go(maxPos()); }
    });
    window.addEventListener('hashchange', function () {
      var a = decodeURIComponent(location.hash.slice(1));
      if (a && a !== currentAnchor()) goAnchor(a);
    });
    var rt;
    function onResize() {
      clearTimeout(rt);
      rt = setTimeout(function () { if (busy) onResize(); else layout(false); }, 200);
    }
    window.addEventListener('resize', onResize);

    function start() {
      layout(true);
      var a = decodeURIComponent(location.hash.slice(1));
      lastAnchor = a || null;
      pos = a && a in anchors ? pageToPos(anchors[a]) : 0;
      renderStatic();
      setTimeout(function () { html.classList.add('is-ready'); }, 60);
    }
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(start);
  }

  window.Carte = { init: init, go: go, goAnchor: goAnchor };
})();
