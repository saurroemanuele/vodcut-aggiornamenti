// NoonFrame Studio · lettore video coi comandi nostri. Quelli del browser in Chrome si disegnavano più stretti del video
// (la barra finiva a tre quarti), e non si possono sistemare dall'esterno. Qui: play/pausa, tempo, barra trascinabile
// con l'anteprima del minuto, audio, schermo intero; i comandi spariscono mentre il video va e tornano muovendo il mouse.
import { t } from './core.js';
import { esc, ic, tabbed } from './ui.js';

const fmt = (s) => {
  s = Math.max(0, Math.floor(Number.isFinite(s) ? s : 0));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`;
};
const IDLE_MS = 2200;

// il riquadro del lettore: il video riempie il contenitore (object-fit: contain), i comandi stanno sopra in basso
// label = cosa si vede, per chi usa un lettore di schermo
export function playerHtml(src, o = {}) {
  return `<div class="vp" data-vp><video src="${esc(src)}" ${o.label ? `aria-label="${esc(o.label)}"` : ''} ${o.poster ? `poster="${esc(o.poster)}"` : ''} ${o.auto === false ? 'preload="metadata"' : 'autoplay preload="auto"'} ${o.loop === false ? '' : 'loop'} playsinline tabindex="-1"></video>
    <div class="vp-ui">
      <button type="button" class="vp-b vp-play" aria-label="${esc(t('vp.play'))}">${ic('play', 18, 1.6)}</button>
      <span class="vp-time num" aria-hidden="true"><span class="vp-cur">0:00</span><span class="vp-sep">/</span><span class="vp-dur">0:00</span></span>
      <div class="vp-seek" role="slider" tabindex="0" aria-label="${esc(t('vp.seek'))}" aria-valuemin="0" aria-valuemax="0" aria-valuenow="0">
        <span class="vp-trk"><span class="vp-buf"></span><span class="vp-fill"></span><span class="vp-at"><span class="vp-knob"></span></span></span><span class="vp-tip num" aria-hidden="true">0:00</span>
      </div>
      <button type="button" class="vp-b vp-vol" aria-label="${esc(t('vp.mute'))}">${ic('vol', 18, 1.7)}</button>
      <button type="button" class="vp-b vp-fs" aria-label="${esc(t('vp.full'))}">${ic('expand', 17, 1.8)}</button>
    </div></div>`;
}

const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement || null;

// collega i comandi a un riquadro fatto con playerHtml (dentro root). Non lascia ascoltatori sulla pagina:
// quando il riquadro sparisce (ridisegno, chiusura) se ne va tutto con lui
export function mountPlayer(root) {
  const vp = root && root.querySelector('[data-vp]');
  if (!vp || vp.dataset.on) return null;
  vp.dataset.on = '1';
  const v = vp.querySelector('video');
  const q = (s) => vp.querySelector(s);
  const play = q('.vp-play'), vol = q('.vp-vol'), fs = q('.vp-fs'), seek = q('.vp-seek');
  const cur = q('.vp-cur'), dur = q('.vp-dur'), fill = q('.vp-fill'), buf = q('.vp-buf'), at = q('.vp-at'), tip = q('.vp-tip');
  let idleT = 0, raf = 0, drag = null;

  const D = () => (Number.isFinite(v.duration) && v.duration > 0 ? v.duration : 0);
  // la barra si muove a ogni fotogramma senza rifare la pagina; scritte ed etichette cambiano una volta al secondo
  let told = '';
  const paintTime = (time) => {
    const d = D(), p = d ? Math.min(1, Math.max(0, time / d)) : 0, say = fmt(time) + '|' + fmt(d);
    fill.style.transform = `scaleX(${p})`;
    at.style.transform = `translateX(${p * 100}%)`;
    if (say === told) return;
    told = say;
    cur.textContent = fmt(time);
    seek.setAttribute('aria-valuenow', String(Math.floor(time)));
    seek.setAttribute('aria-valuetext', t('vp.of', { a: fmt(time), b: fmt(d) }));
  };
  const paintBuf = () => {
    const d = D();
    let end = 0;
    try { for (let i = 0; i < v.buffered.length; i++) if (v.buffered.start(i) <= v.currentTime + 0.5) end = Math.max(end, v.buffered.end(i)); } catch (e) { /* niente */ }
    buf.style.width = d ? `${Math.min(100, (end / d) * 100)}%` : '0';
  };
  const paintDur = () => { dur.textContent = fmt(D()); seek.setAttribute('aria-valuemax', String(Math.round(D()))); paintTime(v.currentTime); };
  const paintPlay = () => {
    const on = !v.paused;
    vp.classList.toggle('on', on);
    play.innerHTML = on ? ic('pause', 18, 2.2) : ic('play', 18, 1.6);
    play.setAttribute('aria-label', on ? t('tr.a.pause') : t('vp.play'));
    if (on) { loop(); wake(); } else { cancelAnimationFrame(raf); raf = 0; vp.classList.remove('idle'); clearTimeout(idleT); paintTime(v.currentTime); }
  };
  const paintVol = () => {
    const off = v.muted || v.volume === 0;
    vol.innerHTML = ic(off ? 'mute' : 'vol', 18, 1.7);
    vol.setAttribute('aria-label', off ? t('vp.unmute') : t('vp.mute'));
  };
  const paintFs = () => {
    const on = fsEl() === vp;
    vp.classList.toggle('fs', on);
    fs.innerHTML = ic(on ? 'shrink' : 'expand', 17, 1.8);
    fs.setAttribute('aria-label', on ? t('vp.exit') : t('vp.full'));
  };
  // avanzamento fluido mentre va (timeupdate arriva solo 4 volte al secondo)
  const loop = () => {
    cancelAnimationFrame(raf);
    const tick = () => {
      if (!vp.isConnected || v.paused) { raf = 0; return; }
      if (!drag) paintTime(v.currentTime);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  };
  // i comandi spariscono dopo un po' senza muovere il mouse, solo mentre il video va
  // (restano se li si sta usando da tastiera)
  const kb = () => { const a = document.activeElement; return !!(a && a !== v && vp.contains(a) && tabbed(a)); };
  const wake = () => {
    vp.classList.remove('idle');
    clearTimeout(idleT);
    if (!v.paused && !drag) idleT = setTimeout(() => { if (!v.paused && !drag && !kb()) vp.classList.add('idle'); }, IDLE_MS);
  };
  const toggle = () => { if (v.paused) v.play().catch(() => { v.muted = true; v.play().catch(() => {}); }); else v.pause(); };
  const goFs = () => {
    if (fsEl()) { (document.exitFullscreen || document.webkitExitFullscreen || (() => {})).call(document); return; }
    if (vp.requestFullscreen) vp.requestFullscreen().catch(() => {});
    else if (vp.webkitRequestFullscreen) vp.webkitRequestFullscreen();
    else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();   // iPhone: solo il video, coi comandi di sistema
  };
  const ratioAt = (x) => { const r = seek.getBoundingClientRect(); return r.width ? Math.min(1, Math.max(0, (x - r.left) / r.width)) : 0; };
  const tipAt = (x) => { const p = ratioAt(x); tip.textContent = fmt(p * D()); tip.style.left = `${p * 100}%`; };

  v.addEventListener('loadedmetadata', paintDur);
  v.addEventListener('durationchange', paintDur);
  v.addEventListener('progress', paintBuf);
  v.addEventListener('timeupdate', () => { if (!drag) paintTime(v.currentTime); paintBuf(); });
  v.addEventListener('seeked', () => { if (!drag) paintTime(v.currentTime); });
  v.addEventListener('play', paintPlay);
  v.addEventListener('pause', paintPlay);
  v.addEventListener('volumechange', paintVol);
  vp.addEventListener('fullscreenchange', paintFs);
  vp.addEventListener('webkitfullscreenchange', paintFs);

  // tocco sul video: col dito il primo tocco fa vedere i comandi, poi mette in pausa o fa ripartire
  v.addEventListener('click', (e) => {
    if (e.pointerType === 'touch' && vp.classList.contains('idle')) { wake(); return; }
    toggle(); wake();
  });
  v.addEventListener('dblclick', (e) => { e.preventDefault(); goFs(); });
  play.addEventListener('click', () => { toggle(); wake(); });
  vol.addEventListener('click', () => { v.muted = !v.muted; if (!v.muted && v.volume === 0) v.volume = 1; wake(); });
  fs.addEventListener('click', () => { goFs(); wake(); });
  vp.addEventListener('pointermove', wake);
  // uscendo col mouse spariscono subito (col dito no: staccarlo conta come «uscire» e li nasconderebbe appena comparsi)
  vp.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !v.paused && !drag && !kb()) { clearTimeout(idleT); vp.classList.add('idle'); } });
  vp.addEventListener('focusin', wake);

  // barra: si trascina col mouse o col dito; durante il trascinamento il video sta fermo e poi riparte
  seek.addEventListener('pointermove', (e) => { if (!drag) tipAt(e.clientX); });
  seek.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !D()) return;
    e.preventDefault();
    try { seek.setPointerCapture(e.pointerId); } catch (x) { /* niente */ }
    drag = { was: !v.paused };
    vp.classList.add('drag');
    v.pause();
    const p = ratioAt(e.clientX);
    tipAt(e.clientX); paintTime(p * D()); v.currentTime = p * D();
  });
  seek.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const p = ratioAt(e.clientX);
    tipAt(e.clientX); paintTime(p * D());
    if (v.fastSeek) v.fastSeek(p * D()); else v.currentTime = p * D();
  });
  const end = (e) => {
    if (!drag) return;
    const was = drag.was;
    v.currentTime = ratioAt(e.clientX) * D();
    drag = null;
    vp.classList.remove('drag');
    if (was) v.play().catch(() => {});
    wake();
  };
  seek.addEventListener('pointerup', end);
  seek.addEventListener('pointercancel', end);
  // con la barra scelta: frecce ±5 secondi, Inizio e Fine (le frecce non passano al risultato accanto)
  seek.addEventListener('keydown', (e) => {
    const d = D();
    if (!d) return;
    const go = { ArrowLeft: -5, ArrowRight: 5, ArrowDown: -5, ArrowUp: 5 }[e.key];
    if (go || e.key === 'Home' || e.key === 'End') {
      e.preventDefault(); e.stopPropagation();
      v.currentTime = e.key === 'Home' ? 0 : e.key === 'End' ? Math.max(0, d - 0.05) : Math.min(d, Math.max(0, v.currentTime + go));
      paintTime(v.currentTime); wake();
    }
  });

  paintVol(); paintFs(); paintPlay(); paintDur(); paintBuf();
  return { video: v, toggle };
}

// ------------------------------------------------------------ audio: l'onda è la barra (si colora mentre va, si tocca o si trascina per
// spostarsi), sotto play, tempo e volume. Quello del browser è una capsula grigia che non c'entra con il resto. Niente da collegare:
// gli ascoltatori stanno sulla pagina, così il riquadro si può ridisegnare quando serve. wave = l'onda di kit.js
export function audioHtml(src, wave, o = {}) {
  return `<span class="ap" data-apl><audio src="${esc(src)}" ${o.auto ? 'autoplay preload="auto"' : 'preload="metadata"'}></audio>
    <span class="ap-w" role="slider" tabindex="0" aria-label="${esc(t('vp.seek'))}" aria-valuemin="0" aria-valuemax="0" aria-valuenow="0">${wave}<span class="ap-on" aria-hidden="true">${wave}</span></span>
    <span class="ap-ui"><button type="button" class="vp-b vp-play" aria-label="${esc(t('vp.play'))}">${ic('play', 18, 1.6)}</button><span class="vp-time num" aria-hidden="true"><span class="vp-cur">0:00</span><span class="vp-sep">/</span><span class="vp-dur">0:00</span></span><button type="button" class="vp-b vp-vol" aria-label="${esc(t('vp.mute'))}">${ic('vol', 18, 1.7)}</button></span></span>`;
}
const apOf = (x) => (x && x.closest ? x.closest('[data-apl]') : null);
const apDur = (a) => (Number.isFinite(a.duration) && a.duration > 0 ? a.duration : 0);
function apTime(p, a) {
  const d = apDur(a), w = p.querySelector('.ap-w');
  p.style.setProperty('--p', `${d ? Math.min(100, (a.currentTime / d) * 100) : 0}%`);
  p.querySelector('.vp-cur').textContent = fmt(a.currentTime);
  p.querySelector('.vp-dur').textContent = fmt(d);
  w.setAttribute('aria-valuemax', String(Math.round(d)));
  w.setAttribute('aria-valuenow', String(Math.round(a.currentTime)));
  w.setAttribute('aria-valuetext', t('vp.of', { a: fmt(a.currentTime), b: fmt(d) }));
}
function apState(p, a) {
  const on = !a.paused, b = p.querySelector('.vp-play'), v = p.querySelector('.vp-vol'), off = a.muted || a.volume === 0;
  b.innerHTML = on ? ic('pause', 18, 2.2) : ic('play', 18, 1.6);
  b.setAttribute('aria-label', on ? t('tr.a.pause') : t('vp.play'));
  v.innerHTML = ic(off ? 'mute' : 'vol', 18, 1.7);
  v.setAttribute('aria-label', off ? t('vp.unmute') : t('vp.mute'));
  // avanzamento fluido (timeupdate arriva solo 4 volte al secondo)
  if (on && !p.dataset.raf) { p.dataset.raf = '1'; const tick = () => { if (!p.isConnected || a.paused) { delete p.dataset.raf; return; } apTime(p, a); requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
}
for (const n of ['loadedmetadata', 'durationchange', 'timeupdate', 'seeked', 'play', 'pause', 'volumechange']) {
  document.addEventListener(n, (e) => { const a = e.target, p = a && a.tagName === 'AUDIO' ? apOf(a) : null; if (p) { apTime(p, a); apState(p, a); } }, true);
}
document.addEventListener('click', (e) => {
  const p = apOf(e.target), b = p && e.target.closest('.vp-b');
  if (!b) return;
  const a = p.querySelector('audio');
  if (b.classList.contains('vp-vol')) { a.muted = !a.muted; if (!a.muted && a.volume === 0) a.volume = 1; } else if (a.paused) a.play().catch(() => {}); else a.pause();
});
document.addEventListener('pointerdown', (e) => {
  const w = e.target.closest && e.target.closest('.ap-w'), p = apOf(w);
  if (!w || e.button !== 0) return;
  const a = p.querySelector('audio');
  const to = (x) => { const r = w.getBoundingClientRect(), d = apDur(a); if (d && r.width) { a.currentTime = Math.min(1, Math.max(0, (x.clientX - r.left) / r.width)) * d; apTime(p, a); } };
  const end = () => { w.removeEventListener('pointermove', to); w.removeEventListener('pointerup', end); w.removeEventListener('pointercancel', end); };
  try { w.setPointerCapture(e.pointerId); } catch (x) { /* niente */ }
  w.addEventListener('pointermove', to); w.addEventListener('pointerup', end); w.addEventListener('pointercancel', end);
  to(e);
});
// con l'onda scelta: spazio play/pausa, frecce avanti e indietro (5 secondi, meno se l'audio è corto), Inizio e Fine
// (nel visore le frecce non passano al risultato accanto)
document.addEventListener('keydown', (e) => {
  const w = e.target.closest && e.target.closest('.ap-w'), go = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1 }[e.key];
  if (!w || e.ctrlKey || e.metaKey || e.altKey || !(go || e.key === 'Home' || e.key === 'End' || e.key === ' ')) return;
  const p = apOf(w), a = p.querySelector('audio'), d = apDur(a);
  e.preventDefault(); e.stopPropagation();
  if (e.key === ' ') { if (!e.repeat) p.querySelector('.vp-play').click(); return; }
  if (!d) return;
  a.currentTime = e.key === 'Home' ? 0 : e.key === 'End' ? Math.max(0, d - 0.05) : Math.min(d, Math.max(0, a.currentTime + go * Math.min(5, Math.max(1, d / 10))));
  apTime(p, a);
}, true);

// tasti del lettore aperto: spazio o K play/pausa, M audio, F schermo intero (non mentre si scrive o su un pulsante)
export function playerKey(root, e) {
  const vp = root && root.querySelector('[data-vp], [data-apl]');
  if (!vp || e.ctrlKey || e.metaKey || e.altKey) return false;
  const tg = e.target;
  if (tg && (/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName) || tg.isContentEditable)) return false;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  const v = vp.querySelector('video, audio'), fs = vp.querySelector('.vp-fs');
  if ((k === ' ' && !(tg && tg.closest && tg.closest('button, a, [role="slider"]'))) || k === 'k') {
    e.preventDefault();
    vp.querySelector('.vp-play').click();
    return true;
  }
  if (k === 'm') { e.preventDefault(); vp.querySelector('.vp-vol').click(); return true; }
  if (k === 'f' && fs) { e.preventDefault(); fs.click(); return true; }
  return !!(v && tg && tg.closest && tg.closest('.vp-seek, .ap-w') && /^Arrow|^Home$|^End$/.test(e.key));
}
