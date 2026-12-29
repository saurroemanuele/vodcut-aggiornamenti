// NoonFrame · il cursore a scatti con cui si sceglie il pacchetto di crediti: lo usano i piani di Studio (paywall.js) e quelli della pagina d'ingresso
// (landing/piani.js). La maniglia segue il dito e si ferma sulla tacca più vicina. Si trascina da tutto il riquadro, numeri compresi. Sulla linea il mouse
// salta subito sotto il puntatore; sui numeri e col dito si aspetta un piccolo movimento: un clic resta un clic e la pagina si scorre (touch-action: pan-y). Ogni tacca è un pulsante role="radio": trascinando si preme quello più vicino.
let d = null;
export const sliding = () => !!d;                             // si sta trascinando qualcosa
export const dragged = (g) => !!d && d.on && d.g === g;          // si sta trascinando questo: --p lo decide il dito

// track: la linea; box: il riquadro che contiene linea e pulsanti, dove si scrive --p (0–1); pad: mezza maniglia; free: adesso si può; done: lasciata
export function slide({ track, box, pad = 11, free = () => true, done }) {
  let mine = false;
  const pull = (x) => {
    const p = Math.max(0, Math.min(1, (x - d.l) / d.w)), b = d.bs[Math.round(p * (d.bs.length - 1))];
    if (!d.on) { d.on = true; d.was = d.bs.find((n) => n.getAttribute('aria-checked') === 'true'); d.g.classList.add('drag'); try { d.g.setPointerCapture(d.id); } catch (e) { /* il puntatore non c'è già più */ } }
    d.g.style.setProperty('--p', p);
    if (b.getAttribute('aria-checked') !== 'true') b.click();
    d.to = b;
  };
  const drop = (e) => {
    if (!mine || !d || e.pointerId !== d.id) return;
    // un clic su un numero lo sceglie il pulsante; un dito che si è mosso senza trascinare la maniglia stava scorrendo la pagina
    if (!d.on && (!d.k || e.type !== 'pointerup' || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10)) { d = null; mine = false; return; }
    if (!d.on) pull(e.clientX);     // un tocco sulla linea
    if (e.type === 'pointercancel' && d.was && d.was !== d.to) { d.was.click(); d.to = null; }   // il browser si è preso il gesto per scorrere: torna il pacchetto di prima
    const o = d;
    d = null; mine = false;
    o.g.classList.remove('drag');
    if (o.to) o.to.focus({ preventScroll: true });
    done(o.to || null);
    // lasciata la maniglia, Firefox manda il clic a quello che sta sotto il puntatore: sullo sfondo chiuderebbe la finestra, su un pulsante o un altro numero lo premerebbe
    const no = (x) => { if (!o.k || !o.k.contains(x.target)) { x.stopPropagation(); x.preventDefault(); } };
    document.addEventListener('click', no, true);
    setTimeout(() => document.removeEventListener('click', no, true), 60);
  };
  document.addEventListener('pointerdown', (e) => {
    const g = e.target.closest && e.target.closest(box), l = g && g.querySelector(track);
    if (!l || e.button > 0 || !free()) return;
    const r = l.getBoundingClientRect(), k = l.contains(e.target) ? l : null;   // k: preso dalla linea, non dai numeri
    if (!k && (e.clientX < r.left - pad || e.clientX > r.right + pad)) return;
    d = { g, k, bs: [...g.querySelectorAll('[role="radio"]')], id: e.pointerId, l: r.left + pad, w: r.width - pad * 2, x: e.clientX, y: e.clientY, on: false };
    mine = true;
    if (k && e.pointerType === 'mouse') { e.preventDefault(); pull(e.clientX); }
  });
  document.addEventListener('pointermove', (e) => {
    if (!mine || !d || e.pointerId !== d.id) return;
    if (e.pointerType === 'mouse' && !e.buttons) { drop(e); return; }   // il tasto è stato lasciato dove la pagina non sente (fuori dal browser)
    // col dito si aspetta che vada davvero di lato: chi scorre la pagina parte spesso storto di qualche punto
    const X = Math.abs(e.clientX - d.x), Y = Math.abs(e.clientY - d.y), M = e.pointerType === 'mouse';
    if (!d.on && (X < (M ? 5 : 12) || Y * (M ? 1 : 1.5) > X)) return;
    pull(e.clientX);
  });
  document.addEventListener('pointerup', drop);
  document.addEventListener('pointercancel', drop);
}
