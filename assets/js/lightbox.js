// Fotografia mărită: un <dialog> modal cu săgeți între fotografiile aceluiași eveniment.
import { h } from './dom.js';

let dialog;
let photos = [];
let index = 0;

function create() {
  dialog = h(`<dialog class="lb" aria-label="Fotografie">
    <button type="button" class="lb-x" aria-label="Închide">×</button>
    <button type="button" class="lb-p" aria-label="Fotografia anterioară">‹</button>
    <figure><img alt=""><figcaption></figcaption></figure>
    <button type="button" class="lb-n" aria-label="Fotografia următoare">›</button>
  </dialog>`);
  document.body.append(dialog);
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog || e.target.closest('.lb-x')) dialog.close();
    else if (e.target.closest('.lb-p')) show(index - 1);
    else if (e.target.closest('.lb-n')) show(index + 1);
  });
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') show(index + 1);
    else if (e.key === 'ArrowLeft') show(index - 1);
  });
}

function show(i) {
  index = (i + photos.length) % photos.length;
  const { src, caption } = photos[index];
  const img = dialog.querySelector('img');
  img.src = src;
  img.alt = caption;
  dialog.querySelector('figcaption').textContent = `${caption} · ${index + 1} / ${photos.length}`;
  dialog.querySelector('.lb-p').hidden = dialog.querySelector('.lb-n').hidden = photos.length < 2;
}

export function openLightbox(list, i) {
  if (!list?.length) return;
  if (!dialog) create();
  photos = list;
  show(i);
  dialog.showModal();
  dialog.querySelector('.lb-x').focus();
}

export const isLightboxOpen = () => Boolean(dialog?.open);
