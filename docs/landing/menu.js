// NoonFrame · pagina d'ingresso: un menu solo, per i modelli e per la lingua. Sul computer si apre accanto al suo pulsante, dalla parte dove c'è
// posto; sul telefono è un foglio che sale dal basso. Si usa anche solo con la tastiera.
// Titolo e voci li dà già pronti chi lo apre.
import { t } from '../studio/js/core.js';
import { backShuts, stepIn, stepOut } from '../studio/js/ui.js';
import { TEL as PH } from './base.js';

let M = null;   // {b: il pulsante, n: il nodo, back: il fondo scuro, sheet: è un foglio}

export const menuOpen = () => !!M;
// sotto il foglio la pagina c'è ancora: finché è aperto non si raggiunge né col dito né con la tastiera
const below = (on) => { document.documentElement.classList.toggle('lk', on); for (const x of document.querySelectorAll('.tst, main, .ft')) x.inert = on; };
export function closeMenu(focus) {
  if (!M) return;
  const { b, n, back } = M;
  M = null;
  b.setAttribute('aria-expanded', 'false');
  b.removeAttribute('aria-controls');
  removeEventListener('resize', shut);
  removeEventListener('scroll', moved, true);
  document.removeEventListener('pointerdown', outside, true);
  n.classList.add('out');
  if (back) { back.classList.add('out'); below(false); }
  setTimeout(() => { n.remove(); if (back) back.remove(); }, 220);
  if (focus) b.focus({ preventScroll: true });
  stepOut();
}
// sul telefono «indietro» chiude il foglio, non la pagina
backShuts([() => !!M && M.sheet, () => closeMenu(true)]);
const shut = () => { if (!M || !M.sheet || !PH.matches) closeMenu(); };
const moved = (e) => { if (M && !M.sheet && !M.n.contains(e.target)) place(); };
const outside = (e) => { if (M && !M.n.contains(e.target) && !M.b.contains(e.target)) closeMenu(); };

// accanto al pulsante, allineato al bordo più vicino: sotto se ci sta, se no sopra, mai fuori dalla finestra. Se il pulsante esce dallo schermo il menu si chiude
function place() {
  const { b, n } = M, r = b.getBoundingClientRect(), gap = 8, edge = 12;
  if (r.bottom < 0 || r.top > innerHeight) { closeMenu(); return; }
  const under = innerHeight - r.bottom - gap - edge, over = r.top - gap - edge, up = under < Math.min(n.scrollHeight, 300) && over > under;
  n.style.maxHeight = Math.max(160, Math.min(440, up ? over : under)) + 'px';
  n.classList.toggle('up', up);
  n.style.top = up ? 'auto' : `${r.bottom + gap}px`;
  n.style.bottom = up ? `${innerHeight - r.top + gap}px` : 'auto';
  const x = r.left + r.width / 2 > innerWidth / 2 ? r.right - n.offsetWidth : r.left;
  n.style.left = `${Math.round(Math.max(edge, Math.min(x, innerWidth - n.offsetWidth - edge)))}px`;
}

// groups: [{t: titolo del gruppo ('' = senza), l: [{v, html}]}]; cur: la voce di adesso; pick(v)
export function openMenu(b, { title, groups, cur, pick, wide }) {
  if (M && M.b === b) { closeMenu(true); return; }
  closeMenu();
  const sheet = PH.matches, n = document.createElement('div'), all = groups.flatMap((g) => g.l);
  let i = 0;
  const opt = (o) => `<div class="mnu-o" role="option" id="mnu-${i}" data-i="${i++}" aria-selected="${o.v === cur}">${o.html}</div>`;
  n.className = `mnu${sheet ? ' sheet' : ''}${wide ? ' wide' : ''}`;
  n.id = 'mnu';
  n.innerHTML = `${sheet ? '<div class="mnu-t"></div>' : ''}<div class="mnu-l" role="listbox" tabindex="-1">${groups.map((g) => (g.t ? `<div class="mnu-g" role="presentation">${g.t}</div>` : '') + g.l.map(opt).join('')).join('')}</div>`;
  const list = n.querySelector('.mnu-l'), opts = [...n.querySelectorAll('.mnu-o')];
  if (sheet) n.querySelector('.mnu-t').textContent = title;
  list.setAttribute('aria-label', title);
  let back = null;
  if (sheet) {
    back = Object.assign(document.createElement('button'), { type: 'button', className: 'mnu-bg' });
    back.setAttribute('aria-label', t('a11y.close'));
    back.addEventListener('click', () => closeMenu(true));
    document.body.append(back);
    n.setAttribute('role', 'dialog');
    n.setAttribute('aria-label', title);
  }
  document.body.append(n);
  M = { b, n, back, sheet };
  if (sheet) below(true);
  b.setAttribute('aria-expanded', 'true');
  b.setAttribute('aria-controls', 'mnu');
  let at = Math.max(0, all.findIndex((o) => o.v === cur));
  const go = (k, move) => {
    opts[at].classList.remove('at');
    at = (k + opts.length) % opts.length;
    opts[at].classList.add('at');
    list.setAttribute('aria-activedescendant', opts[at].id);
    if (move) opts[at].scrollIntoView({ block: 'nearest' });
  };
  const choose = () => { const v = all[at].v; closeMenu(true); pick(v); };
  const over = (e) => { const o = e.target.closest('.mnu-o'); return o ? Number(o.dataset.i) : -1; };
  if (!sheet) place();
  go(at, false);
  list.scrollTop = Math.max(0, opts[at].offsetTop - list.clientHeight / 2 + opts[at].offsetHeight / 2);
  n.addEventListener('pointermove', (e) => { const k = over(e); if (k >= 0 && k !== at) go(k, false); });
  n.addEventListener('click', (e) => { const k = over(e); if (k >= 0) { go(k, false); choose(); } });
  let typed = '', wait = 0;
  list.addEventListener('keydown', (e) => {
    const step = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: opts.length - 1, PageDown: Math.min(opts.length - 1, at + 8), PageUp: Math.max(0, at - 8) }[e.key];
    if (step != null) { e.preventDefault(); go(step, true); return; }
    if (e.key === 'Enter' || (e.key === ' ' && !typed)) { e.preventDefault(); choose(); return; }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeMenu(true); return; }
    if (e.key === 'Tab') { closeMenu(true); return; }
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();   // scrivendo si salta alla voce che comincia così
    clearTimeout(wait);
    wait = setTimeout(() => { typed = ''; }, 700);
    typed += e.key.toLowerCase();
    const k = opts.findIndex((o) => o.textContent.trim().toLowerCase().startsWith(typed));
    if (k >= 0) go(k, true);
  });
  addEventListener('resize', shut);
  addEventListener('scroll', moved, true);
  document.addEventListener('pointerdown', outside, true);
  list.focus({ preventScroll: true });
  if (sheet) stepIn();
}
