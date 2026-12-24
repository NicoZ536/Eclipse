/** Prüfungen am fertigen Bild, gemeinsam für shots.mjs (gestellte Zustände) und live.mjs (echter Dienst). Jede liefert höchstens ein paar Fundstellen als Text. */

/** Knöpfe, Überschriften und Felder außerhalb des Bildes */
export const over = (page) => page.evaluate(() => [...document.querySelectorAll('#ui *')].filter((e) => { const r = e.getBoundingClientRect(); return e.matches('button,h1,h2,h3,p,input') && r.width && !e.closest('.scroll,.tabs,.floaters,.plates') && getComputedStyle(e).visibility !== 'hidden' && (r.right > innerWidth + 1 || r.left < -1 || r.bottom > innerHeight + 1 || r.top < -1); }).slice(0, 4).map((e) => e.className + '|' + e.textContent.slice(0, 24)));

/** Knöpfe, die ein Vorfahr mit overflow:hidden abschneidet: im Bild leicht zu übersehen, für den Spieler unerreichbar */
export const cut = (page) => page.evaluate(() => [...document.querySelectorAll('.layer-panel button,.layer-modal button,.layer-account button,.layer-ask button,.layer-screen button')].filter((e) => { const r = e.getBoundingClientRect(); if (!r.width || e.closest('.tabs') || getComputedStyle(e).position === 'absolute') return false;
  for (let p = e.parentElement; p; p = p.parentElement) { const s = getComputedStyle(p); if (s.overflowX === 'visible' && s.overflowY === 'visible') continue; const q = p.getBoundingClientRect(), y = s.overflowY === 'auto' || s.overflowY === 'scroll'; if (r.right > q.right + 2 || r.left < q.left - 2 || (!y && (r.bottom > q.bottom + 2 || r.top < q.top - 2))) return true; if (y) return false; } return false; }).slice(0, 4).map((e) => `${e.dataset.fk ?? e.className}|${e.textContent.slice(0, 20)}`));

/** Schrift unter 11,4 px in Fenstern */
export const tiny = (page) => page.evaluate(() => [...new Map([...document.querySelectorAll('.layer-panel *,.layer-modal *,.layer-account *,.layer-ask *,.layer-screen *')].filter((e) => !e.closest('svg,[hidden]') && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && e.getClientRects().length && parseFloat(getComputedStyle(e).fontSize) < 11.4).map((e) => [e.tagName + e.className, `${parseFloat(getComputedStyle(e).fontSize).toFixed(1)} ${e.closest('[class]').className}|${e.textContent.trim().slice(0, 16)}`])).values()].slice(0, 6));

/**
 * Was sich im Weg liegt: verdeckte Knöpfe in der obersten Ebene, und Schrift auf Schrift, Meldungen auf Schrift, in der Spielanzeige auch Schrift auf Tasten.
 * An der Welt hängende Marken (Namen, Zahlen, Rufe) dürfen sich begegnen und zählen nicht, ebenso Inhalt, der unter fest Stehendes rollt.
 */
export const overlap = (page) => page.evaluate(() => {
  const seen = (e) => { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.right < 0 || r.bottom < 0 || r.left > innerWidth || r.top > innerHeight) return false; for (let p = e; p; p = p.parentElement) { const s = getComputedStyle(p); if (s.visibility === 'hidden' || +s.opacity < 0.15) return false; } return true; };
  const label = (e) => `${e.dataset.fk ?? e.dataset.id ?? String(e.className).split(' ').slice(0, 2).join('.')}|${(e.getAttribute('aria-label') ?? e.textContent).trim().slice(0, 18)}`, out = [];
  const top = ['.layer-ask', '.layer-modal', '.layer-account', '.layer-panel', '.layer-screen'].map((q) => document.querySelector(q)).find((l) => l && [...l.querySelectorAll('button')].some(seen));
  for (const b of top ? top.querySelectorAll('button:not(:disabled)') : []) {
    if (!seen(b)) continue; const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; let box = b.parentElement; while (box && !/auto|scroll|hidden/.test(getComputedStyle(box).overflowY + getComputedStyle(box).overflowX)) box = box.parentElement;
    if (box) { const q = box.getBoundingClientRect(); if (x < q.left || x > q.right || y < q.top || y > q.bottom) continue; } // weggerollt, nicht verdeckt
    const hit = document.elementFromPoint(x, y); if (hit && !b.contains(hit) && !hit.contains(b)) out.push(`${label(b)} unter ${label(hit)}`);
  }
  const spoken = (root, skip) => [...root.querySelectorAll('*')].filter((e) => !e.closest(skip) && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && seen(e)).map((e) => { const g = document.createRange(); g.selectNodeContents(e); return { e, r: g.getBoundingClientRect() }; });
  const meet = (a, b, k) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > k && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > k;
  const hud = top ? null : document.querySelector('.layer-hud .hud'), words = top ? spoken(top, '.scroll,.sr,svg') : hud ? spoken(hud, '.hud-world,.fps,svg,.hud-btn') : [];
  if (hud) for (const w of words) for (const b of [...document.querySelectorAll('.t-btn,.t-pill.on,.hud-btn')].filter(seen)) { const r = b.getBoundingClientRect(), k = b.classList.contains('t-btn') ? r.width * 0.15 : 0; if (meet(w.r, { left: r.left + k, right: r.right - k, top: r.top + k, bottom: r.bottom - k }, 3)) out.push(`${label(w.e)} auf ${label(b)}`); }
  words.forEach((a, i) => { for (const b of words.slice(i + 1)) if (a.e.parentElement !== b.e.parentElement && !a.e.contains(b.e) && !b.e.contains(a.e) && meet(a.r, b.r, 5)) out.push(`${label(a.e)} auf ${label(b.e)}`); });
  // Meldungen legen sich über alles, sollen aber keinen Namen und keine Taste unlesbar machen; ihr eigener Text zählt nicht
  const below = top ? [...top.querySelectorAll('*')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim().length > 1) && seen(e)) : words.map((w) => w.e);
  for (const m of document.querySelectorAll('.toast')) if (seen(m)) for (const e of below) { if (m.contains(e)) continue; const g = document.createRange(); g.selectNodeContents(e); if (meet(m.getBoundingClientRect(), g.getBoundingClientRect(), 5)) out.push(`Meldung auf ${label(e)}`); }
  return [...new Set(out)].slice(0, 6);
});

/** Tippflächen unter 44 px: Zählt, was der Finger wirklich trifft, also auch unsichtbar vergrößerte Ränder. Was gerade weggerollt ist, bleibt außen vor. */
export const small = (page) => page.evaluate(() => {
  const top = ['.layer-ask', '.layer-modal', '.layer-account', '.layer-panel', '.layer-screen'].map((q) => document.querySelector(q)).find((l) => l && l.querySelector('button')), out = []; if (!top || !navigator.maxTouchPoints) return out;
  for (const b of top.querySelectorAll('button,[role=radio],[role=tab],input,select,a[href]')) {
    const r = b.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || (r.width >= 43.5 && r.height >= 43.5)) continue; const x = r.left + r.width / 2, y = r.top + r.height / 2, hits = (px, py) => { const e = document.elementFromPoint(px, py); return !!e && (b.contains(e) || e.closest('label')?.control === b); }; if (!hits(x, y)) continue;
    const span = (dx, dy) => { let n = 0; for (const s of [1, -1]) for (let k = 1; k <= 24 && hits(x + dx * s * k, y + dy * s * k); k++) n++; return n; }, w = Math.max(r.width, span(1, 0)), t = Math.max(r.height, span(0, 1));
    let box = b.parentElement; while (box && !/auto|scroll|hidden/.test(getComputedStyle(box).overflowY)) box = box.parentElement; if (box) { const q = box.getBoundingClientRect(); if (r.top < q.top - 1 || r.bottom > q.bottom + 1) continue; }
    if (w < 43 || t < 43) out.push(`${b.dataset.fk ?? b.className}|${(b.getAttribute('aria-label') ?? b.textContent).trim().slice(0, 18)} ${Math.round(w)}×${Math.round(t)}`);
  }
  return [...new Set(out)].slice(0, 8);
});

/** Schrift, die ihr eigener Kasten abschneidet, auch mit Auslassungspunkten */
export const clipped = (page) => page.evaluate(() => [...new Set([...document.querySelectorAll('.layer-panel *,.layer-modal *,.layer-account *,.layer-ask *,.layer-screen *')].filter((e) => { if (e.closest('svg,.sr') || !e.textContent.trim() || !e.getClientRects().length) return false; const s = getComputedStyle(e); if (s.visibility === 'hidden' || e.clientWidth < 4) return false; const x = s.overflowX === 'hidden' || s.overflowX === 'clip', y = s.overflowY === 'hidden' || s.overflowY === 'clip'; if (!x && !y) return false;
  const own = [...e.querySelectorAll('*'), e].filter((q) => [...q.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && q.getClientRects().length); const b = e.getBoundingClientRect(); return own.some((q) => { if (q !== e && getComputedStyle(q).position === 'absolute') return false; for (let p = q; p !== e; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY + getComputedStyle(p).overflowX)) return false; const g = document.createRange(); g.selectNodeContents(q); const r = g.getBoundingClientRect(); return (x && (r.right > b.right + 1.5 || r.left < b.left - 1.5)) || (y && (r.bottom > b.bottom + 3 || r.top < b.top - 3)); }); }).map((e) => `${String(e.className).split(' ').slice(0, 2).join('.') || e.tagName}|${e.textContent.trim().slice(0, 30)}`))].slice(0, 6));

/** Alle Prüfungen: [Bezeichnung, Fundstellen] mit Fund */
export async function inspect(page, more = false, fine = false) {
  const all = [['ragt hinaus', await over(page)], ['abgeschnitten', await cut(page)], ['kleine Schrift', await tiny(page)]]; if (more) all.push(['liegt übereinander', await overlap(page)]); if (fine) all.push(['Tippfläche', await small(page)], ['Schrift abgeschnitten', await clipped(page)]); return all.filter(([, l]) => l.length);
}
