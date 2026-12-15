// NoonFrame Studio · modifica del profilo (foto, nome, nome utente) e copertina.
// Il profilo è lo stesso dell'app per computer: funzioni del database app_profile, app_set_profile, app_set_avatar, app_username_free.
// La copertina usa app_cover e app_set_cover: finché non ci sono nel database, il tasto dice "In arrivo".
// Le foto si ridimensionano qui, nel browser: al server arriva solo un JPEG piccolo.
import { t, $, el, dfmt, toast, emit, ICON, svg } from './core.js';
import { rpc, user as gUser } from './session.js';
import { D, setProf, loadProfile } from './data.js';
import { openModal, closeModal } from './modals.js';
import { avIn } from './nav.js';

const ic = (d, size) => el('span', { class: 'pi-ic', html: svg(d, size || 18) });
const LONG = { day: 'numeric', month: 'long', year: 'numeric' };
const MAX_FILE = 25 * 1024 * 1024;
const USER_RE = /^[a-z0-9](?:[a-z0-9._]{1,18})[a-z0-9]$/;

// ------------------------------------------------------------ foto: file -> immagine -> JPEG ritagliato
function pickFile() {
  return new Promise((ok) => {
    let inp = $('#nf-file');
    if (!inp) { inp = el('input', { id: 'nf-file', type: 'file', accept: 'image/jpeg,image/png,image/webp', hidden: true, tabindex: '-1' }); document.body.append(inp); }
    inp.value = '';
    inp.onchange = () => ok(inp.files && inp.files[0] ? inp.files[0] : null);
    inp.click();
  });
}
function readImage(file) {
  return new Promise((ok, ko) => {
    if (!file || !/^image\//.test(file.type)) return ko(Object.assign(new Error('img'), { bad: true }));
    if (file.size > MAX_FILE) return ko(Object.assign(new Error('img'), { big: true }));
    const r = new FileReader();
    r.onerror = () => ko(Object.assign(new Error('img'), { bad: true }));
    r.onload = () => {
      const img = new Image();
      img.onload = () => (img.naturalWidth && img.naturalHeight ? ok(img) : ko(Object.assign(new Error('img'), { bad: true })));
      img.onerror = () => ko(Object.assign(new Error('img'), { bad: true }));
      img.src = r.result;   // data: (la pagina non permette blob:)
    };
    r.readAsDataURL(file);
  });
}
// ritaglio al centro con il rapporto tra minR e maxR (larghezza/altezza), al massimo maxW di larghezza;
// se il file è ancora troppo grande si abbassa la qualità, poi la misura
function toJpeg(img, maxW, minR, maxR, limit) {
  const sw = img.naturalWidth, sh = img.naturalHeight;
  const r = Math.min(maxR, Math.max(minR, sw / sh));
  let cw = sw, ch = sw / r;
  if (ch > sh) { ch = sh; cw = sh * r; }
  const sx = (sw - cw) / 2, sy = (sh - ch) / 2;
  let w = Math.min(maxW, Math.round(cw));
  for (let pass = 0; pass < 4; pass++) {
    const h = Math.max(1, Math.round(w / r));
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = '#111';   // le parti trasparenti dei PNG
    g.fillRect(0, 0, w, h);
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, sx, sy, cw, ch, 0, 0, w, h);
    for (const q of [0.86, 0.78, 0.68]) {
      const d = (c.toDataURL('image/jpeg', q).split(',')[1]) || '';
      if (d && d.length <= limit) return d;
    }
    w = Math.round(w * 0.75);
  }
  return '';
}

// ------------------------------------------------------------ errori del server -> frase per l'utente
function errMsg(e) {
  if (!navigator.onLine || (e && e.net)) return t('js.offline');
  if (e && (e.bad || e.big)) return e.big ? t('prof.img_big') : t('prof.img_bad');
  const m = (e && e.msg) || '';
  if (/username:taken/.test(m)) return t('prof.u_taken');
  if (/username:reserved/.test(m)) return t('prof.u_reserved');
  if (/username:format/.test(m)) return t('prof.u_rule');
  if (/username:wait/.test(m)) return D.prof && D.prof.next ? t('prof.u_next', { d: dfmt(D.prof.next, LONG) }) : t('prof.u_once');
  if (/name:length/.test(m)) return t('prof.n_len');
  if (/immagine non valida/.test(m)) return t('prof.img_bad');
  if (/bloccato/.test(m)) return t('prof.blocked');
  if (/troppi tentativi/.test(m)) return t('prof.too_many');
  return t('js.err');
}

// ------------------------------------------------------------ modifica profilo
let ed = null;   // stato della finestra: foto scelta, controllo del nome utente
let editSeq = 0;
const haveProf = () => !!(D.user && D.prof && D.prof.for === D.user.id);
// se il profilo non è ancora arrivato (sessione da rinnovare, rete lenta) la finestra aspetta: mai un modulo a metà
export async function openEdit() {
  if (!D.user) return;
  const my = ++editSeq;
  if (haveProf()) { fillEdit(); openModal('pedit'); focusName(); return; }
  const sk = (w, h) => el('div', { class: 'skel', style: { width: w, height: h } });
  $('#pe-body').replaceChildren(el('div', { class: 'pe-wait', 'aria-busy': 'true', 'aria-label': t('acc.loading') },
    el('div', { class: 'pe-photo' }, sk('92px', '92px'), sk('150px', '34px')), sk('30%', '14px'), sk('100%', '46px'), sk('30%', '14px'), sk('100%', '46px')));
  openModal('pedit');
  // fino a 4 tentativi (subito, poi dopo 1,5, 3 e 4,5 secondi) finché la finestra resta aperta
  for (let i = 0; i < 4 && !haveProf(); i++) {
    if (i) await new Promise((r) => setTimeout(r, 1500 * i));
    if (my !== editSeq || $('#pedit').hidden || !D.user) return;
    await loadProfile(true);
  }
  if (my !== editSeq || $('#pedit').hidden || !D.user) return;
  if (!haveProf()) {
    $('#pe-body').replaceChildren(el('div', { class: 'pw-msg' }, navigator.onLine ? t('acc.err') : t('js.offline'),
      el('button', { class: 'b-glass', type: 'button', onclick: () => openEdit() }, t('pay.retry'))));
    return;
  }
  fillEdit();
  focusName();
}
function focusName() { setTimeout(() => { const n = $('#pe-name'); n && n.focus(); }, 40); }
function fillEdit() {
  const p = D.prof;
  const u = D.user;
  const nextOk = !(p && p.username && p.next && new Date(p.next) > new Date());
  ed = { photo: null, seq: 0, timer: 0, uOk: true, busy: false };   // photo: null = invariata, '' = togli, base64 = nuova

  const av = el('span', { class: 'pe-ring' }, avIn(u));
  const change = el('button', { class: 'b-glass', type: 'button' }, ic(ICON.image, 16), t('prof.photo_change'));
  const remove = el('button', { class: 'pe-link', type: 'button', text: t('prof.photo_remove'), hidden: !(p && p.photo) });
  const name = el('input', { class: 'pe-in', id: 'pe-name', type: 'text', maxlength: '40', autocomplete: 'name', spellcheck: 'false', value: (p && p.name) || u.name || '' });
  const user = el('input', { class: 'pe-in', id: 'pe-user', type: 'text', maxlength: '20', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false',
    value: (p && p.username) || '', placeholder: t('prof.u_ph'), disabled: !p || !nextOk, 'aria-describedby': 'pe-ustate' });
  const ustate = el('p', { class: 'pe-st', id: 'pe-ustate', role: 'status' });
  const err = el('p', { class: 'pe-err', role: 'alert', hidden: true });
  const save = el('button', { class: 'pw-go', type: 'button', disabled: true, text: t('prof.save') });
  const cancel = el('button', { class: 'pe-link', type: 'button', 'data-close': '', text: t('prof.cancel') });

  const baseState = () => {
    ustate.className = 'pe-st';
    if (!p) ustate.textContent = '';
    else if (!nextOk) ustate.textContent = t('prof.u_next', { d: dfmt(p.next, LONG) });
    else ustate.textContent = p.username ? t('prof.u_once') : t('prof.u_first');
  };
  const dirty = () => {
    const n = name.value.trim();
    const un = user.value.trim();
    const nameCh = n !== ((p && p.name) || u.name || '');
    const userCh = !!p && nextOk && un !== (p.username || '') && un !== '';
    const okName = n.length >= 1 && n.length <= 40;
    save.disabled = ed.busy || !okName || (userCh && !ed.uOk) || !(nameCh || userCh || ed.photo !== null);
    return { n, un, nameCh, userCh };
  };
  name.addEventListener('input', () => { err.hidden = true; dirty(); });
  user.addEventListener('input', () => {
    err.hidden = true;
    const v = user.value.toLowerCase().replace(/[^a-z0-9._]/g, '');
    if (v !== user.value) user.value = v;
    clearTimeout(ed.timer);
    const my = ++ed.seq;
    if (!v || v === (p && p.username)) { ed.uOk = true; baseState(); dirty(); return; }
    if (!USER_RE.test(v) || /[._]{2}/.test(v)) { ed.uOk = false; ustate.className = 'pe-st bad'; ustate.textContent = t('prof.u_rule'); dirty(); return; }
    ed.uOk = false;
    ustate.className = 'pe-st';
    ustate.textContent = t('prof.u_checking');
    dirty();
    ed.timer = setTimeout(async () => {
      try {
        const r = await rpc('app_username_free', { p_username: v });
        if (my !== ed.seq) return;
        ed.uOk = !!(r && r.ok);
        ustate.className = 'pe-st ' + (ed.uOk ? 'ok' : 'bad');
        ustate.textContent = ed.uOk ? t('prof.u_free') : r && r.why === 'reserved' ? t('prof.u_reserved') : r && r.why === 'format' ? t('prof.u_rule') : t('prof.u_taken');
      } catch (e) {
        if (my !== ed.seq) return;
        ed.uOk = true;   // il controllo vero lo rifà il salvataggio
        baseState();
      }
      dirty();
    }, 380);
  });

  change.addEventListener('click', async () => {
    const f = await pickFile();
    if (!f) return;
    err.hidden = true;
    try {
      const img = await readImage(f);
      const d = toJpeg(img, 384, 1, 1, 390000);
      if (!d) throw Object.assign(new Error('img'), { big: true });
      ed.photo = d;
      av.replaceChildren(avIn({ ...u, avatar: 'data:image/jpeg;base64,' + d }));
      remove.hidden = false;
    } catch (e) { err.textContent = errMsg(e); err.hidden = false; }
    dirty();
  });
  remove.addEventListener('click', () => {
    ed.photo = '';
    // senza la foto caricata torna quella di Google (o l'iniziale)
    av.replaceChildren(avIn({ ...u, avatar: (gUser() || {}).avatar || '' }));
    remove.hidden = true;
    dirty();
  });

  save.addEventListener('click', async () => {
    const s = dirty();
    if (save.disabled) return;
    ed.busy = true;
    save.disabled = true;
    save.textContent = t('prof.saving');
    err.hidden = true;
    try {
      if (ed.photo !== null) {
        setProf(await rpc('app_set_avatar', { p_mime: ed.photo ? 'image/jpeg' : '', p_data: ed.photo }));
        ed.photo = null;
        emit('data', D);
      }
      if (s.nameCh || s.userCh) {
        const body = {};
        if (s.nameCh) body.name = s.n;
        if (s.userCh) body.username = s.un;
        setProf(await rpc('app_set_profile', { p: body }));
        emit('data', D);
      }
      ed.busy = false;
      closeModal('pedit');
      toast(t('prof.saved'));
    } catch (e) {
      ed.busy = false;
      err.textContent = errMsg(e);
      err.hidden = false;
      save.textContent = t('prof.save');
      dirty();
    }
  });

  $('#pe-body').replaceChildren(
    el('div', { class: 'pe-photo' }, av,
      el('div', { class: 'pe-pa' }, change, remove, el('p', { class: 'pe-hint', text: t('prof.photo_hint') }))),
    el('label', { class: 'pe-f', for: 'pe-name' }, el('span', { class: 'pe-l', text: t('prof.name') }), name),
    p ? el('div', { class: 'pe-f' },
      el('label', { class: 'pe-l', for: 'pe-user', text: t('prof.username') }),
      el('div', { class: 'pe-at' + (user.disabled ? ' off' : '') }, el('span', { text: '@', 'aria-hidden': 'true' }), user),
      ustate) : null,
    err,
    el('div', { class: 'pe-acts' }, cancel, save));
  baseState();
  dirty();
}

// ------------------------------------------------------------ copertina
// COVER.src: la copertina caricata (data:); state: '' (da chiedere), 'busy', 'ok', 'missing' (il database non la gestisce ancora)
export const COVER = { for: '', src: '', state: '' };
export async function loadCover(force) {
  const u = D.user;
  if (!u || COVER.state === 'busy' || (!force && COVER.for === u.id && COVER.state)) return;
  COVER.state = 'busy';
  try {
    const c = await rpc('app_cover');
    COVER.src = c && c.data && c.mime === 'image/jpeg' && /^[A-Za-z0-9+/]+={0,2}$/.test(c.data) ? 'data:image/jpeg;base64,' + c.data : '';
    COVER.state = 'ok';
  } catch (e) {
    COVER.src = '';
    COVER.state = e.missing ? 'missing' : 'ok';
  }
  COVER.for = u.id;
  if (D.user && D.user.id === u.id) emit('data', D);
  else { COVER.for = ''; COVER.state = ''; }
}
export function forgetCover() { COVER.for = ''; COVER.src = ''; COVER.state = ''; }

let coverBusy = false;
export async function pickCover() {
  if (!D.user || coverBusy) return;
  if (COVER.state === 'missing') { toast(t('js.soon')); return; }
  const f = await pickFile();
  if (!f) return;
  let d = '';
  try {
    const img = await readImage(f);
    d = toJpeg(img, 2000, 2, 6, 880000);
    if (!d) throw Object.assign(new Error('img'), { big: true });
  } catch (e) { toast(errMsg(e)); return; }
  await saveCover(d);
}
export async function removeCover() {
  if (!D.user || coverBusy || !COVER.src) return;
  await saveCover('');
}
async function saveCover(d) {
  const before = COVER.src;
  coverBusy = true;
  COVER.src = d ? 'data:image/jpeg;base64,' + d : '';   // si vede subito; se il server dice no, torna com'era
  emit('data', D);
  toast(t('prof.cover_saving'));
  try {
    await rpc('app_set_cover', { p_mime: d ? 'image/jpeg' : '', p_data: d });
    toast(d ? t('prof.cover_saved') : t('prof.cover_gone'));
  } catch (e) {
    COVER.src = before;
    if (e.missing) COVER.state = 'missing';
    toast(e.missing ? t('js.soon') : errMsg(e));
  }
  coverBusy = false;
  emit('data', D);
}
