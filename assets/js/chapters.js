// Capitolele cărții și blocurile lor de conținut, gata de împărțit pe pagini.
import { books, events, interviews, profile } from './content.js';
import { esc, h } from './dom.js';

export const SECTIONS = [
  { id: 'acasa', label: 'Acasă' },
  { id: 'interviuri', label: 'Interviuri', sub: 'Selecție de texte și dialoguri publicate.' },
  { id: 'lansari', label: 'Lansări de carte', sub: 'Lansări de carte, întâlniri cu cititorii și momente editoriale.' },
  { id: 'simpozioane', label: 'Simpozioane - Conferințe', sub: 'Simpozioane, conferințe, întâlniri culturale și momente duhovnicești.' },
  { id: 'soapta', label: 'O șoaptă' },
  { id: 'carti', label: 'Cărți', sub: 'Cărțile lui Călin Pintea se pot comanda online, direct de la editură.' },
  { id: 'contact', label: 'Contact', sub: 'Pentru invitații, lansări sau un gând despre cărți, scrieți aici.' },
];

export const SECTION_BY_ID = Object.fromEntries(SECTIONS.map((s) => [s.id, s]));

/** Subcapitolele unui capitol, pentru semnele de carte și cuprins. */
export function subItems(id) {
  if (id === 'interviuri') return interviews.map((x) => ({ anchor: `interviu/${x.slug}`, title: x.title }));
  if (id in events) return events[id].map((x, i) => ({ anchor: `${id}/${i + 1}`, title: x.title, place: x.place }));
  return [];
}

/*
  Un „flow” e o secvență de blocuri care curge pe una sau mai multe pagini:
    section    capitolul (null pentru paginile de gardă)
    anchor     ancora primei pagini (opțional; altfel ancorele vin din [data-anchor] pe blocuri)
    startLeft  pe ecran lat, începe pe o pagină din stânga
    cls        clasă pusă pe fiecare pagină
    fit        totul pe o singură pagină, cu textul micșorat dacă e nevoie
    head       titlul din capul paginilor de continuare
*/

const figure = (cls, src, alt) => h(`<figure class="${cls}"><img src="${src}" alt="${esc(alt)}"></figure>`);

function opener(section) {
  return h(`<header class="ch-head keep" data-anchor="${section.id}">
    <h1 class="ch-title">${esc(section.label)}</h1>
    ${section.sub ? `<p class="ch-sub">${esc(section.sub)}</p>` : ''}
    <div class="orn" aria-hidden="true">❦</div>
  </header>`);
}

function tocItem({ anchor, title, place }) {
  return h(`<a class="toc" href="#${anchor}" data-goto="${anchor}">
    <span class="toc-t">${esc(title)}${place ? `<small>${esc(place)}</small>` : ''}</span>
  </a>`);
}

function eventBlocks(sectionId, gallery) {
  return events[sectionId].flatMap((ev, i) => {
    const key = `${sectionId}/${i + 1}`;
    const caption = ev.title + (ev.place ? ` · ${ev.place}` : '');
    gallery[key] = ev.photos.map((src) => ({ src, caption }));

    const blocks = [];
    if (i > 0) blocks.push(h('<div class="orn sep keep" aria-hidden="true">⁂</div>'));
    blocks.push(h(`<header class="ev-head keep" data-anchor="${key}"${i === 0 ? ' data-newpage' : ''}>
      <p class="ev-kind">${esc(ev.kind)}</p>
      <h3 class="ev-title">${esc(ev.title)}</h3>
      ${ev.place ? `<p class="ev-place">${esc(ev.place)}</p>` : ''}
    </header>`));
    if (!ev.photos.length) blocks.push(h('<p class="soon">Fotografiile de la acest eveniment vor fi adăugate în curând.</p>'));

    for (let k = 0; k < ev.photos.length; k += 2) {
      const row = ev.photos.slice(k, k + 2).map((src, j) => `
        <button type="button" class="ph" data-lb="${key}" data-i="${k + j}" aria-label="Mărește fotografia ${k + j + 1} din ${ev.photos.length}">
          <img src="${src}" alt="${esc(ev.title)}" loading="lazy" decoding="async">
        </button>`);
      blocks.push(h(`<div class="ph-row n${row.length}">${row.join('')}</div>`));
    }
    return blocks;
  });
}

function interviewFlow(x) {
  const blocks = [h(`<header class="art-head keep" data-anchor="interviu/${x.slug}">
    <p class="art-kicker">Interviu</p>
    <h2 class="art-title">${esc(x.title)}</h2>
    ${x.sub ? `<p class="art-sub">${esc(x.sub)}</p>` : ''}
    <div class="orn small" aria-hidden="true">❦</div>
  </header>`)];

  if (x.body) {
    const template = document.createElement('template');
    template.innerHTML = x.body;
    const paragraphs = [...template.content.children];
    paragraphs.find((n) => n.tagName === 'P' && !n.classList.contains('intro'))?.classList.add('first');
    blocks.push(...paragraphs, h('<p class="fin" aria-hidden="true">❧</p>'));
  } else {
    blocks.push(h('<p class="soon">Textul acestui interviu va fi adăugat în curând.</p>'));
  }
  return { section: 'interviuri', head: x.title, blocks };
}

function bookBlock(book) {
  const cover = book.img
    ? `<img src="${book.img}" alt="Coperta cărții „${esc(book.title)}”" loading="lazy">`
    : `<div class="bk-ph" role="img" aria-label="Coperta urmează"><span>${esc(book.title)}</span></div>`;
  return h(`<div class="bk">${cover}<div>
    <p class="bk-meta">${esc(book.meta)}</p>
    <h3 class="bk-title">${esc(book.title)}</h3>
    ${book.text ? `<p class="bk-text">${esc(book.text)}</p>` : ''}
  </div></div>`);
}

const contactForm = () => h(`<form class="cform" novalidate>
  <label><span>Nume</span><input name="name" autocomplete="name" maxlength="120" required></label>
  <label><span>Email</span><input type="email" name="email" autocomplete="email" maxlength="160" required></label>
  <label><span>Telefon</span><input type="tel" name="phone" autocomplete="tel" maxlength="40"></label>
  <label><span>Mesaj</span><textarea name="message" rows="4" minlength="10" maxlength="3000" required></textarea></label>
  <p class="cform-status" role="status" aria-live="polite"></p>
  <p class="order"><button class="btn" type="submit">Trimite mesajul</button></p>
</form>`);

/** Toate flow-urile cărții, în ordine, plus fotografiile fiecărui eveniment (pentru vizualizatorul de imagini). */
export function buildFlows() {
  const gallery = {};
  const { interviuri, lansari, simpozioane, carti, contact } = SECTION_BY_ID;

  const flows = [
    { section: null, cls: 'pg-frontis', blocks: [figure('frontis', 'media/portret-prima-pagina.jpg', 'Călin Pintea, vorbind la o conferință')] },
    { section: null, cls: 'pg-motto', blocks: [figure('motto', 'media/citat-coperta.png', '„Dragostea este un lux, pe care și-l permit doar cei bogați în sentimente.” Călin Pintea')] },

    // Acasă: imaginea întreagă pe pagina din stânga, tot textul pe cea din dreapta
    { section: 'acasa', anchor: 'acasa', startLeft: true, cls: 'pg-frontis', blocks: [figure('frontis frontis-whole', 'imagini/000.webp', 'Pană de scris, pergament și lumânare')] },
    { section: 'acasa', fit: true, blocks: [
      h(`<header class="ch-head keep" data-anchor="acasa"><h1 class="ch-title">${esc(profile.title)}</h1><div class="orn" aria-hidden="true">❦</div></header>`),
      h(`<p class="first dropcap">${esc(profile.intro)}</p>`),
      ...profile.details.map((d) => h(`<p class="detail"><strong>${esc(d.term)}:</strong> ${esc(d.text)}</p>`)),
    ] },

    { section: 'interviuri', blocks: [opener(interviuri), ...subItems('interviuri').map(tocItem)] },
    ...interviews.map(interviewFlow),

    ...[lansari, simpozioane].map((s) => ({
      section: s.id,
      blocks: [opener(s), ...subItems(s.id).map(tocItem), ...eventBlocks(s.id, gallery)],
    })),

    // O șoaptă: fotografia pe pagina din stânga, mesajul pe cea din dreapta (ca paginile 1–2)
    { section: 'soapta', anchor: 'soapta', startLeft: true, cls: 'pg-frontis', blocks: [figure('frontis frontis-soapta', 'media/soapta-foto.jpg', 'Cartea „Flori de dor”, ținută în mână într-o cameră de spital')] },
    { section: 'soapta', cls: 'pg-motto', blocks: [figure('motto', 'media/soapta-mesaj-rama.png', '„Cea mai onorantă dovadă de încredere... cel mai frumos compliment... într-o cameră de spital unde puține lucruri mai contează...”')] },

    { section: 'carti', blocks: [opener(carti), ...books.map(bookBlock)] },
    { section: 'contact', blocks: [opener(contact), contactForm()] },
  ];
  return { flows, gallery };
}
