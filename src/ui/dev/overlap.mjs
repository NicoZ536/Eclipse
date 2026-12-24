/**
 * Findet Überdeckungen in der Spielanzeige: Jede Art von Anzeige hat ihren Platz, darum darf sich nichts aus dieser Liste schneiden.
 * Läuft in der Seite und liefert Zeilen wie „toast „Dein Gepäck …“ auf fd „Eidbrecher …“ 40×18“.
 */
export const overlaps = (page) => page.evaluate(() => {
  /** Art → Teile; Schrift zählt nach ihren Zeilen, `box` nach ihrem Kasten, `disc` als Kreis */
  const KINDS = {
    toast: ['.toasts .toast', 1], titel: ['.zone h2,.zone h3,.zone p', 1], aufstieg: ['.levelup.on .lu-n,.levelup.on .lu-text'], fund: ['.fd'], chat: ['.soc-heard', 1], chatknopf: ['.soc-key.on', 0, 1], hinweis: ['.hint.on'], bossname: ['.intro.on .intro-band'],
    auftrag: ['.objective'], bossleiste: ['.bossbar.on'], leitung: ['.linkbar.on'], meer: ['.sea-strip'], gruppe: ['.hp-row'], gefährte: ['.partner'], leben: ['.vitals'], karte: ['.minimap', 0, 1], menü: ['.hud-btn'], markieren: ['.hud-ping.on'], boden: ['.downed.on .dn-dial,.downed.on h2,.downed.on p'],
    taste: ['.t-btn:not(.off)', 0, 1], stick: ['.t-stick-ring', 0, 1], aktion: ['.t-pill.on'], leiste: ['.wings,.disc,.medals>*'], einladung: ['.soc-card'],
  };
  const ui = document.querySelector('#ui'), W = innerWidth, H = innerHeight, all = [], out = [];
  const seen = (e) => { let o = 1; for (let q = e; q && q !== ui.parentElement; q = q.parentElement) { const s = getComputedStyle(q); if (s.display === 'none' || s.visibility === 'hidden') return false; o *= +s.opacity; } return o > 0.35; };
  for (const [kind, [sel, text, disc]] of Object.entries(KINDS)) for (const el of ui.querySelectorAll(sel)) {
    if (!seen(el)) continue; let rects = [el.getBoundingClientRect()]; if (text) { const g = document.createRange(); g.selectNodeContents(el); const [b] = rects; /* was der Kasten abschneidet, ist nicht zu sehen */ rects = [...g.getClientRects()].map((r) => { const left = Math.max(r.left, b.left), right = Math.min(r.right, b.right), top = Math.max(r.top, b.top), bottom = Math.min(r.bottom, b.bottom); return { left, right, top, bottom, width: right - left, height: bottom - top }; }); }
    rects = rects.filter((r) => r.width > 2 && r.height > 2).map((r) => ({ x0: r.left, y0: r.top, x1: r.right, y1: r.bottom })); if (rects.length) all.push({ kind, el, disc, rects, name: `${kind} „${el.textContent.trim().replace(/\s+/g, ' ').slice(0, 22)}“` });
  }
  const hit = (a, b, A, B) => {
    const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0); if (w < 3 || h < 3) return 0;
    for (const [d, r, on] of [[a, b, A.disc], [b, a, B.disc]]) if (on) { const x = (d.x0 + d.x1) / 2, y = (d.y0 + d.y1) / 2, R = (d.x1 - d.x0) / 2; if (Math.hypot(Math.max(r.x0, Math.min(r.x1, x)) - x, Math.max(r.y0, Math.min(r.y1, y)) - y) > R - 2) return 0; } return `${Math.round(w)}×${Math.round(h)}`;
  };
  all.forEach((A, i) => {
    if (['toast', 'titel', 'fund', 'chat', 'hinweis', 'aufstieg'].includes(A.kind) && A.rects.some((r) => r.x0 < -2 || r.y0 < -2 || r.x1 > W + 2 || r.y1 > H + 2)) out.push(`${A.name} ragt aus dem Bild`);
    for (const B of all.slice(i + 1)) { if (A.kind === B.kind && ['taste', 'leiste', 'menü', 'leben', 'titel', 'aufstieg', 'boden'].includes(A.kind)) continue; if (A.disc && B.disc && ['taste', 'stick'].includes(A.kind) && ['taste', 'stick'].includes(B.kind)) continue; if (A.el.contains(B.el) || B.el.contains(A.el)) continue; const h = A.rects.map((a) => B.rects.map((b) => hit(a, b, A, B)).find(Boolean)).find(Boolean); if (h) out.push(`${A.name} auf ${B.name} ${h}`); }
  });
  return out;
});
