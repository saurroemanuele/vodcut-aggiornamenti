// NoonFrame Studio · piede uguale in tutte le pagine. È un nodo solo, fatto una volta e rimesso in fondo a ogni ridisegno: non riparte e non lampeggia.
// Sopra i link. Sotto il nome, largo quanto la pagina: pieno in alto, scendendo si scioglie in puntini, e tre strisce blu ne ripetono il fondo come fotogrammi.
import { t, CFG, $, $$ } from './core.js';
import { esc, ic, DSC, cookieA } from './ui.js';
import { S, navTitle } from './kit.js';
import { dots } from './nome.js';

const L = CFG.links || {};

// ------------------------------------------------------------ i link
const link = (h, n, at = '') => `<a href="${esc(h)}"${/^(#|mailto:)/.test(h) ? '' : ' target="_blank" rel="noopener"'}${at}>${n}</a>`;
const go = (r) => link('#' + r, `<span>${esc(navTitle(r))}</span>`);
const row = (k, l, cls = '') => `<div class="ft-i${cls}" role="group" aria-label="${esc(k)}">${l.join('')}</div>`;
const links = () => row(t('sb.g.new'), ['crea', 'foto', 'voce', 'musica', 'sfx'].map(go), ' tl') + row(t('sb.g.video'), ['clip', 'muovi', 'sostituisci', 'modifica'].map(go), ' tl')
  + row(t('foot.brand'), [...['piani', 'mcp', 'assistenza'].map(go), link(L.contact, `<span>${esc(t('foot.contact'))}</span>`)]);
const social = () => `<span class="ft-s">${[['Instagram', L.instagram, ic('s-ig', 20, 1.6)], ['Discord', L.discord, DSC(20)]].map(([n, u, i]) => link(u, i, ` aria-label="${n}" title="${n}"`)).join('')}</span>`;
function lang() {
  const n = (CFG.langNames || {})[CFG.lang] || CFG.lang;
  return `<button type="button" class="ft-l" data-dd="lang" aria-haspopup="listbox" aria-expanded="false" aria-label="${esc(`${t('s.lang')}: ${n}`)}">${ic('globe', 17, 1.6)}<span>${esc(n)}</span></button>`;
}
const legal = () => `<span class="ft-c">${esc(t('foot.copy', { y: new Date().getFullYear() }))}</span><span class="ft-lg">${link(L.terms, esc(t('foot.terms')))}${link(L.privacy, esc(t('foot.privacy')))}${cookieA()}${link(L.report, esc(t('foot.report')))}${link(L.withdraw, esc(t('foot.withdraw')), ' class="ft-wd"')}</span>`;
const html = () => `<div class="ft-t"><nav aria-label="${esc(t('foot.nav'))}">${links()}</nav><div class="ft-e">${legal()}<span class="ft-x">${social()}${lang()}</span></div></div><div class="ft-w" aria-hidden="true"><canvas></canvas></div>`;

// ------------------------------------------------------------ il nodo, e dove va in ogni pagina
let FT = null, fit = null;
export function mountFoot() {
  if (!FT) { FT = document.createElement('footer'); FT.className = 'ft'; FT.innerHTML = html(); fit = dots($('.ft-w', FT)); }
  $$('[aria-current]', FT).forEach((a) => a.removeAttribute('aria-current'));
  $$(`nav a[href="#${S.r}"]`, FT).forEach((a) => a.setAttribute('aria-current', 'page'));
  ($('#cv > .tpg') || $('#cv')).append(FT);
  fit();
}
