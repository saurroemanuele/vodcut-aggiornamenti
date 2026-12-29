// Pagine legali (Termini, informativa, segnalazioni, recesso): menu della lingua, indice preso dai titoli e nome a puntini in fondo.
// Senza script le pagine si leggono lo stesso.
if (window.top !== window.self) { document.documentElement.style.display = 'none'; try { window.top.location = window.location.href; } catch (e) { /* */ } }

document.addEventListener('DOMContentLoaded', function () {
  'use strict';
  // il menu della lingua si chiude toccando fuori o con Esc
  var lang = document.querySelector('details.lang');
  document.addEventListener('click', function (e) { if (lang.open && !lang.contains(e.target)) lang.open = false; });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && lang.open) { lang.open = false; lang.querySelector('summary').focus(); } });
  // il nome a puntini, lo stesso di Studio: se non si carica, la pagina va lo stesso
  import('/studio/js/nome.js').then(function (m) { m.dots(document.getElementById('word'))(); }).catch(function () { /* */ });

  var idx = document.querySelector('.idx');
  if (!idx) return;
  var nav = idx.querySelector('nav'), box = idx.querySelector('details'), wide = matchMedia('(min-width: 901px)'), links = [], now = null, wait = 0;
  document.querySelectorAll('.doc article h2').forEach(function (h, i) {
    var a = document.createElement('a');
    if (!h.id) h.id = 'p' + (i + 1);
    a.href = '#' + h.id; a.textContent = h.textContent;
    nav.append(a); links.push([h, a]);
  });
  // sul computer l'indice sta di lato, sempre aperto; sul telefono sotto l'introduzione, si apre toccandolo e si richiude quando si sceglie
  function fit() { box.open = wide.matches; if (wide.matches) document.querySelector('.doc').prepend(idx); else document.querySelector('.lead').after(idx); }
  fit(); wide.addEventListener('change', fit);
  nav.addEventListener('click', function (e) { if (e.target.closest('a') && !wide.matches) box.open = false; });
  // la sezione che si sta leggendo
  function mark() {
    var on = links[0], end = innerHeight + scrollY > document.documentElement.scrollHeight - 60;
    wait = 0;
    links.forEach(function (x) { if (x[0].getBoundingClientRect().top < 140) on = x; });
    if (end) on = links[links.length - 1];
    if (on === now) return;
    if (now) now[1].removeAttribute('aria-current');
    now = on; now[1].setAttribute('aria-current', 'true');
    if (wide.matches) idx.scrollTo({ top: Math.max(0, now[1].offsetTop - idx.clientHeight / 2) });
  }
  addEventListener('scroll', function () { if (!wait) wait = requestAnimationFrame(mark); }, { passive: true });
  mark();
  // chi arriva con un'ancora fatta qui sopra (#p3) la trova adesso
  if (/^#p\d+$/.test(location.hash)) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
});
