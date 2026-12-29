// NoonFrame · pagina d'ingresso: i provini, un foglio con tutti i modelli. I fotogrammi accesi sono i modelli nuovi, ognuno col suo video. Toccandone uno
// la barra è già su quel modello. Le caselle sono già nella pagina (pezzi.js): qui si decide solo dove va ognuna, perché il foglio non abbia buchi.
import { $, $$, reducedMotion } from '../studio/js/core.js';
import { setModel, openBar } from './barra.js';
import { TEL, lim } from './base.js';

const BOX = $('#modelli .sc-in');
let only = '';      // uno strumento solo

// i posti dei fotogrammi accesi, in ordine: larghi e alti due caselle. Si saltano quelli occupati o fuori dal foglio
const PHONE = (r) => [[1, 1], [3, 3], [1, r - 1], [5, 1], [6, 4], [8, 2], [4, 6], [10, 4], [11, 1], [13, 3], [8, 7], [15, 1]];
const DESK = (c, tc) => [[tc + 2, 1], [c - 1, 2], [3, 4], [c - 4, 4], [6, 6], [c - 1, 6], [1, 7], [tc + 4, 2], [c - 3, 7], [1, 4], [4, 7], [c - 5, 8]];
function spots(l, n, cols, rows, tc) {
  const took = new Set(), k = (c, r) => c * 100 + r, out = [];
  for (let c = 1; c <= tc; c++) { took.add(k(c, 1)); took.add(k(c, 2)); }
  for (const [c, r] of l) {
    if (out.length >= n) break;
    const q = [k(c, r), k(c + 1, r), k(c, r + 1), k(c + 1, r + 1)];
    if (c < 1 || r < 1 || c + 1 > cols || r + 1 > rows || q.some((x) => took.has(x))) continue;
    q.forEach((x) => took.add(x));
    out.push([c, r]);
  }
  return out;
}

export function layout() {
  const P = $('.prov', BOX);
  if (!P) return;
  const all = $$('.pv', P), films = all.filter((n) => n.classList.contains('film')), tel = TEL.matches;
  $$('i', P).forEach((n) => n.parentNode === P && n.remove());
  // sul telefono i modelli degli altri strumenti non ci sono, sul computer si spengono e il foglio resta fermo
  for (const n of all) { const no = !!only && n.dataset.t !== only; n.classList.toggle('no', no && !tel); n.hidden = no && tel; n.inert = no; }
  for (const b of $$('[data-f]', BOX)) b.setAttribute('aria-pressed', b.dataset.f === only);
  const st = BOX.style, on = films.filter((n) => !n.hidden);
  let at, rest;
  if (tel) {
    // quante righe: lo dice l'altezza della prima scena, che non cambia quando le barre del browser si ritirano
    const cells = all.filter((n) => !n.hidden).length + on.length * 3, high = $('#sala').offsetHeight - 246, R = Math.min(9, Math.max(2, Math.min(Math.round(high / 82), Math.ceil(cells / 4))));
    at = spots(PHONE(R), on.length, 40, R, 0);
    P.classList.remove('basse');
    st.setProperty('--righe', R);
    st.setProperty('--rig', `${Math.round(lim(high / R, 74, 104))}px`);
    rest = (R - (cells % R)) % R;
  } else {
    const W = P.clientWidth || innerWidth, C = W < 1120 ? 11 : 13, xl = parseFloat(getComputedStyle($('h2', BOX)).fontSize), m = parseFloat(getComputedStyle($('.prov-t', BOX)).paddingLeft);
    // il titolo occupa le prime caselle: quante, dipende da quanto è lungo in questa lingua
    const tc = Math.min(C - 3, Math.ceil((m + Math.max(405, xl * 5.5)) / (W / C))), cells = tc * 2 + on.length * 4 + (all.length - on.length), R = Math.ceil(cells / C), rig = Math.floor(lim((innerHeight - 164) / R, 60, 112));
    at = spots(DESK(C, tc), on.length, C, R, tc);
    st.setProperty('--col', C);
    st.setProperty('--tit', tc);
    st.setProperty('--rig', `${rig}px`);
    P.classList.toggle('basse', rig < 78);
    rest = Math.max(0, R * C - cells);
  }
  on.forEach((n, i) => { n.style.gridArea = at[i] ? `${at[i][1]} / ${at[i][0]} / span 2 / span 2` : 'auto / auto / span 2 / span 2'; });
  for (let i = 0; i < rest; i++) P.append(document.createElement('i'));
}

export function init() {
  BOX.addEventListener('click', (e) => {
    const f = e.target.closest('[data-f]'), p = e.target.closest('.pv');
    if (f) { only = only === f.dataset.f ? '' : f.dataset.f; layout(); if (TEL.matches) $('.prov-x', BOX).scrollLeft = 0; return; }
    if (p) { setModel(p.dataset.m); openBar('crea', !TEL.matches); }
  });
  BOX.addEventListener('pezzo', layout);
  // la luce del tavolo segue il puntatore: i loghi vicini si accendono
  let raf = 0;
  BOX.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || raf || reducedMotion()) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const l = $$('.pv:not(.film)', BOX), b = l.map((n) => n.getBoundingClientRect());
      l.forEach((n, i) => {
        const k = Math.round(lim(1 - Math.hypot(b[i].left + b[i].width / 2 - e.clientX, b[i].top + b[i].height / 2 - e.clientY) / 210) * 12) / 12;
        if (n.lit !== k) { n.lit = k; n.style.setProperty('--l1', k); }
      });
    });
  });
}
