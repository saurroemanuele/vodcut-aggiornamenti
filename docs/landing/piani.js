// NoonFrame · pagina d'ingresso: i piani. Si sceglie ogni quanto si paga e, dove ce n'è più d'uno, quanti crediti al mese: cambiano solo le scritte (words in
// pezzi.js), i vetri non ripartono e niente si sposta. «Continua» porta in Studio con la scelta già fatta (docs/studio/js/arrivo.js).
import { $, $$, on } from '../studio/js/core.js';
import { salePlans } from '../studio/js/data.js';
import { slide, dragged } from '../studio/js/cursore.js';
import { words, buyLink, PER } from './pezzi.js';
import { group } from './barra.js';
import { seen } from './scene.js';

const SC = $('#piani'), BOX = $('.pz', SC), SW = $('.pz-per', SC), LV = {};   // LV: piano → crediti scelti
let X = {}, per = '';                                                       // per: il periodo scelto ('' finché vale quello da cui si parte)

function check(l, yes) { for (const b of l) { const y = yes(b); b.setAttribute('aria-checked', y); b.tabIndex = y ? 0 : -1; } }
function paint() {
  const ps = salePlans(), y = per || PER();
  check($$('button', SW), (b) => b.dataset.per === y);
  for (const c of $$('.pz-c', BOX)) {
    const p = ps.find((x) => x.id === c.dataset.p);
    if (!p) continue;
    const i = Math.max(0, p.levels.findIndex((l) => l.credits === LV[p.id])), l = p.levels[i], w = words(X, p, l, y);
    for (const n of $$('[data-s]', c)) { const s = w[n.dataset.s] || ''; if (n.textContent !== s) n.textContent = s; }
    check($$('.pz-n button', c), (b) => Number(b.dataset.cr) === l.credits);
    const n = $('.pz-n', c);
    if (!dragged(n)) n.style.setProperty('--p', p.levels.length > 1 ? i / (p.levels.length - 1) : 0);   // mentre si trascina la maniglia segue il dito
    $('.pz-b', c).href = buyLink(p, l, y);
  }
}
// «Consigliato» si dipinge quando la sezione arriva
const brush = () => { if (seen(SC)) for (const b of $$('.brl', SC)) b.classList.add('rv-in'); };

// dalla prima schermata, dove si legge il prezzo del primo mese: qui si ritrova quello
export function monthly() { per = 'month'; paint(); }
export function update(d) { X = d; paint(); }
export function init(d) {
  X = d;
  paint();
  group(SC, (b) => {
    const c = b.closest('.pz-c');
    if (c) LV[c.dataset.p] = Number(b.dataset.cr); else per = b.dataset.per;
    paint();
  });
  slide({ track: '.pz-tk', box: '.pz-n', done: paint });
  SC.addEventListener('pezzo', () => { paint(); brush(); });
  on('scena', (e) => { if (e.s === SC && e.on) brush(); });
}
