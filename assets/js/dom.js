const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

export const esc = (value) => String(value).replace(/[&<>"]/g, (c) => ESCAPES[c]);

/** Primul element din fragmentul HTML dat. */
export function h(markup) {
  const template = document.createElement('template');
  template.innerHTML = markup.trim();
  return template.content.firstElementChild;
}

export function div(className) {
  const el = document.createElement('div');
  el.className = className;
  return el;
}

export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
