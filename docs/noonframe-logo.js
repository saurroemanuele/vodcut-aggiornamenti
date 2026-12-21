/* Logo NoonFrame animato al passaggio del mouse. Nessuna dipendenza.
   Uso:  <script src="/noonframe-logo.js" defer></script>
         <a href="/"><nf-logo size="20" effect="clip"></nf-logo> NoonFrame</a>
   effect: "clip" (tre clip verticali), "mazzo" (si chiude e si riapre), "traccia" (si ridisegna)
   Parte passando sul link intero, scritta compresa. Fermo se l'utente ha ridotto le animazioni. */
(() => {
  // Ogni pannello: 6 punti (alto sx, alto centro, alto dx, basso dx, basso centro, basso sx) e il raggio di ogni angolo.
  const REST = [
    { p: [[2, 119], [212, 56], [422, -9], [422, 352], [136, 449], [2, 418]], r: [44, 0, 46, 40, 20, 46] },
    { p: [[131, 151], [214, 118], [331, 152], [331, 424], [231, 460], [131, 494]], r: [40, 46, 14, 30, 0, 40] },
    { p: [[197, 192], [354, 150], [512, 106], [512, 388], [354, 456], [197, 524]], r: [40, 0, 40, 42, 0, 42] },
  ];
  const card = (x, y, w, h, r) => ({ p: [[x, y], [x + w / 2, y], [x + w, y], [x + w, y + h], [x + w / 2, y + h], [x, y + h]], r: [r, 0, r, r, 0, r] });
  const CLIP = [card(4, 48, 150, 416, 40), card(181, 48, 150, 416, 40), card(358, 48, 150, 416, 40)];
  const DECK = [0, 1, 2].map(() => ({ p: [[66, 134], [256, 88], [446, 42], [446, 366], [256, 422], [66, 478]], r: [46, 0, 46, 46, 0, 46] }));
  const SPLIT = 0.42; // la linea di taglio sul pannello davanti

  const clamp = (x) => Math.min(1, Math.max(0, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const spring = (t, w = 17, z = 0.52) => { // molla: 0 -> 1 con un piccolo rimbalzo
    if (t <= 0) return 0;
    const d = w * Math.sqrt(1 - z * z);
    return 1 - Math.exp(-z * w * t) * (Math.cos(d * t) + ((z * w) / d) * Math.sin(d * t));
  };
  const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
  const morph = (a, b, k) => ({ p: a.p.map((q, i) => [lerp(q[0], b.p[i][0], k), lerp(q[1], b.p[i][1], k)]), r: a.r.map((r, i) => Math.max(0, lerp(r, b.r[i], clamp(k)))) });

  // poligono con angoli stondati
  function path({ p, r }) {
    let d = "";
    for (let i = 0; i < p.length; i++) {
      const a = p[(i + p.length - 1) % p.length], b = p[i], c = p[(i + 1) % p.length];
      const la = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, lc = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, k = Math.min(r[i], la * 0.48, lc * 0.48);
      const s = [b[0] + ((a[0] - b[0]) / la) * k, b[1] + ((a[1] - b[1]) / la) * k], e = [b[0] + ((c[0] - b[0]) / lc) * k, b[1] + ((c[1] - b[1]) / lc) * k];
      d += `${i ? "L" : "M"}${s[0].toFixed(1)} ${s[1].toFixed(1)}Q${b[0].toFixed(1)} ${b[1].toFixed(1)} ${e[0].toFixed(1)} ${e[1].toFixed(1)}`;
    }
    return d + "Z";
  }

  // Ogni effetto: durata in secondi e stato dei tre pannelli all'istante t.
  const EFFECTS = {
    clip: { time: 1.55, at: (t) => REST.map((q, i) => {
      const k = spring(t - i * 0.055, 19, 0.6) - spring(t - 0.72 - (2 - i) * 0.055, 16, 0.6);
      return { shape: morph(q, CLIP[i], k), split: i === 2 ? SPLIT * (1 - clamp(k)) : 0 };
    }) },
    mazzo: { time: 1.35, at: (t) => REST.map((q, i) => {
      const k = smooth(t / 0.2) - spring(t - 0.24 - (2 - i) * 0.085, 15, 0.46);
      return { shape: morph(q, DECK[i], k), split: i === 2 ? lerp(1, SPLIT, smooth((t - 0.3) / 0.55)) * smooth(t / 0.2) + SPLIT * (1 - smooth(t / 0.2)) : 0 };
    }) },
    traccia: { time: 1.35, at: (t) => REST.map((q, i) => {
      const d = i * 0.13, draw = smooth((t - 0.08 - d) / 0.5), back = smooth((t - 0.56 - d) / 0.3);
      return { shape: q, split: i === 2 ? SPLIT * back : 0, fill: Math.max(1 - smooth(t / 0.12), back), line: draw, lineOn: draw < 0.01 ? 0 : 1 - smooth((t - 0.72 - d) / 0.28) };
    }) },
  };

  class NFLogo extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return;
      const root = this.attachShadow({ mode: "open" }), s = (n, d, c, v = 1) => c.map((q, i) => `<stop offset="${n[i]}" stop-color="${q}"${v < 1 ? ` stop-opacity="${v}"` : ""}/>`).join("");
      root.innerHTML = `<style>:host{display:inline-block;flex:none;line-height:0;width:var(--s,20px);height:var(--s,20px)}svg{width:100%;height:100%;overflow:visible;display:block}</style>
<svg viewBox="0 0 512 512" aria-hidden="true"><defs>
<linearGradient id="b" x1=".75" y1="0" x2=".25" y2="1">${s([0, 0.5, 1], 0, ["#0a8bff", "#0560ff", "#0226b8"])}</linearGradient>
<linearGradient id="m" x1=".3" y1="0" x2=".4" y2="1">${s([0, 0.45, 1], 0, ["#3bb4ff", "#0f86ff", "#0561ff"])}</linearGradient>
<linearGradient id="f" x1=".5" y1="0" x2=".5" y2="1">${s([0, 0.5, 1], 0, ["#ffffff", "#e3ebff", "#f6faff"])}</linearGradient>
<linearGradient id="t" x1=".3" y1="0" x2=".5" y2="1">${s([0, 0.45, 1], 0, ["#b4ecf7", "#7fc3fb", "#48a0ff"])}</linearGradient>
<linearGradient id="e" x1="0" y1="0" x2=".6" y2="1">${s([0, 0.5, 1], 0, ["#5fe0ff", "#2f9bff", "#1a6cff"])}</linearGradient>
<linearGradient id="w" x1="0" y1="0" x2=".6" y2="1">${s([0, 0.5, 1], 0, ["#e9fbff", "#ffffff", "#bfe4ff"])}</linearGradient>
<clipPath id="c"><rect y="-300" height="1200"/></clipPath></defs>
${["b", "m", "f"].map((f, i) => `<g><path fill="url(#${f})" stroke="url(#${i < 2 ? "e" : "w"})" stroke-width="6"/>${i === 2 ? '<path fill="url(#t)" clip-path="url(#c)"/>' : ""}</g><path fill="none" stroke="${["#1b7bff", "#53bdff", "#ffffff"][i]}" stroke-width="30" stroke-linecap="round" pathLength="1" opacity="0"/>`).join("")}</svg>`;
      const svg = root.querySelector("svg"), kids = [...svg.children].slice(1);
      this.parts = [0, 1, 2].map((i) => ({ g: kids[i * 2], fills: kids[i * 2].children, line: kids[i * 2 + 1] }));
      this.rect = root.querySelector("rect");
      if (this.getAttribute("size")) this.style.setProperty("--s", this.getAttribute("size") + "px");
      this.draw(0);
      this.host = this.closest("a,button") || this;
      this.go = () => this.play();
      this.host.addEventListener("pointerenter", this.go);
      this.host.addEventListener("focus", this.go);
    }
    disconnectedCallback() { cancelAnimationFrame(this.raf); this.raf = 0; }
    draw(t, name = "clip") {
      const state = t ? EFFECTS[name].at(t) : REST.map((shape, i) => ({ shape, split: i === 2 ? SPLIT : 0 }));
      state.forEach((q, i) => {
        const d = path(q.shape), part = this.parts[i];
        for (const f of part.fills) f.setAttribute("d", d);
        part.g.setAttribute("opacity", q.fill ?? 1);
        part.line.setAttribute("opacity", q.lineOn ?? 0);
        if (q.lineOn) { part.line.setAttribute("d", d); part.line.setAttribute("stroke-dasharray", `${q.line} 2`); }
        if (i === 2) { const xs = q.shape.p.map((v) => v[0]), x = Math.min(...xs), w = Math.max(...xs) - x; this.rect.setAttribute("x", x - 20); this.rect.setAttribute("width", Math.max(0, q.split > 0.004 ? 20 + w * q.split : 0)); }
      });
    }
    play(speed = 1) {
      if (this.raf || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const name = EFFECTS[this.getAttribute("effect")] ? this.getAttribute("effect") : "clip";
      const start = performance.now(), tick = (n) => {
        const t = ((n - start) / 1000) * speed;
        if (t >= EFFECTS[name].time) { this.raf = 0; this.draw(0); return; }
        this.draw(Math.max(0.001, t), name); this.raf = requestAnimationFrame(tick);
      };
      this.raf = requestAnimationFrame(tick);
    }
  }
  if (!customElements.get("nf-logo")) customElements.define("nf-logo", NFLogo);
})();
