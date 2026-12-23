// Împarte flow-urile pe pagini de mărimea ecranului. Paragrafele lungi se taie între cuvinte.
import { SECTION_BY_ID } from './chapters.js';
import { div, h } from './dom.js';

/** Pozițiile (în textul nodului) unde se poate tăia: începutul fiecărui spațiu. */
function breakOffsets(node) {
  const offsets = [];
  const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  let base = 0;
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    for (const m of t.data.matchAll(/\s+/g)) if (base + m.index > 0) offsets.push(base + m.index);
    base += t.data.length;
  }
  return offsets;
}

function locate(node, offset) {
  const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  let base = 0;
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    if (offset <= base + t.data.length) return [t, offset - base];
    base += t.data.length;
  }
  return null;
}

/** O copie a paragrafului: partea dinainte de `offset` (head) sau cea de după (continuarea). */
function cut(node, offset, head) {
  const copy = node.cloneNode(true);
  const [text, at] = locate(copy, offset);
  const range = document.createRange();
  if (head) {
    range.setStart(text, at);
    range.setEnd(copy, copy.childNodes.length);
  } else {
    range.setStart(copy, 0);
    range.setEnd(text, at);
  }
  range.deleteContents();
  if (!head) {
    const first = locate(copy, 0);
    if (first) first[0].data = first[0].data.trimStart();
    copy.classList.add('cont');
    copy.classList.remove('dropcap');
    copy.removeAttribute('data-anchor');
  }
  return copy;
}

const blankPage = () => ({ el: h('<div class="pg pg-blank"><div class="orn" aria-hidden="true">❦</div></div>'), meta: null });

/**
 * @param flows   din buildFlows()
 * @param measure element ascuns, de mărimea unei pagini, în care se măsoară
 * @param spread  două pagini alăturate (true) sau una singură
 * @returns {{ pages: {el: HTMLElement, meta: {section, head} | null}[], anchors: Record<string, number> }}
 */
export function paginate(flows, measure, spread) {
  measure.replaceChildren();
  const pages = [];
  const anchors = {};

  const newPage = (flow, first) => {
    const el = div('pg');
    if (flow.cls) el.classList.add(flow.cls);
    const body = div('pg-body');
    const content = div('pg-flow');
    body.append(content);
    el.append(div('pg-head'), body, div('pg-foot'));
    measure.append(el);
    const page = { el, body, content, meta: { section: flow.section, head: flow.head }, showHead: !first };
    pages.push(page);
    return page;
  };
  const fits = (page) => page.content.offsetHeight <= page.body.clientHeight + 0.5;
  const record = (block) => {
    const anchor = block.dataset.anchor;
    if (anchor && !(anchor in anchors)) anchors[anchor] = pages.length - 1;
  };

  for (const flow of flows) {
    if (flow.startLeft && spread && pages.length % 2) pages.push(blankPage());
    let page = newPage(flow, true);
    if (flow.anchor) anchors[flow.anchor] = pages.length - 1;

    if (flow.fit) {
      for (const block of flow.blocks) {
        page.content.append(block);
        record(block);
      }
      for (let scale = 1; !fits(page) && scale > 0.5; scale -= 0.02) page.content.style.fontSize = `${scale.toFixed(2)}em`;
      continue;
    }

    let queue = [...flow.blocks];
    while (queue.length) {
      const block = queue.shift();
      if (block.hasAttribute('data-newpage') && page.content.children.length) page = newPage(flow, false);
      page.content.append(block);
      if (fits(page)) {
        record(block);
        continue;
      }
      block.remove();

      // Paragraful nu încape: cât din el intră pe pagina asta? (căutare binară după cuvinte)
      if (block.tagName === 'P' && !block.classList.contains('keep')) {
        const offsets = breakOffsets(block);
        let lo = 0;
        let hi = offsets.length - 1;
        let best = -1;
        while (lo <= hi) {
          const mid = (lo + hi) >> 1;
          const head = cut(block, offsets[mid], true);
          page.content.append(head);
          const ok = fits(page);
          head.remove();
          if (ok) {
            best = mid;
            lo = mid + 1;
          } else {
            hi = mid - 1;
          }
        }
        if (best >= 3 || (best >= 0 && !page.content.children.length)) {
          const head = cut(block, offsets[best], true);
          page.content.append(head);
          record(head);
          queue.unshift(cut(block, offsets[best], false));
          page = newPage(flow, false);
          continue;
        }
      }

      if (!page.content.children.length) {
        page.content.append(block);
        record(block);
        continue;
      }
      // titlurile („keep”) nu rămân singure la capătul paginii: trec cu blocul pe pagina următoare
      const carry = [];
      while (page.content.lastElementChild?.classList.contains('keep') && page.content.children.length > 1) {
        carry.unshift(page.content.lastElementChild);
        page.content.lastElementChild.remove();
      }
      page = newPage(flow, false);
      queue = [...carry, block, ...queue];
    }
  }
  if (spread && pages.length % 2) pages.push(blankPage());

  pages.forEach((page, i) => {
    const left = spread && i % 2 === 0;
    page.el.classList.add(spread ? (left ? 'is-left' : 'is-right') : 'is-single');
    if (page.showHead) {
      page.el.firstChild.textContent = left ? 'Călin Pintea' : page.meta.head || SECTION_BY_ID[page.meta.section]?.label || '';
    }
  });
  measure.replaceChildren();
  return { pages: pages.map(({ el, meta }) => ({ el, meta })), anchors };
}
