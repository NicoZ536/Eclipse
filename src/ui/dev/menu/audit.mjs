/** Läuft in der Seite: misst die oberste sichtbare Ebene und nennt, was nicht stimmt. Keine Abhängigkeiten, wird als Text übertragen. */
export function audit() {
  const out = [], W = innerWidth, H = innerHeight, root = getComputedStyle(document.documentElement), px = (k) => parseFloat(root.getPropertyValue(k)) || 0, safe = { l: px('--sl'), r: W - px('--sr'), t: px('--st'), b: H - px('--sb') };
  const layers = ['.layer-system', '.layer-ask', '.acc-layer', '.layer-modal', '.layer-panel', '.layer-screen'].map((s) => document.querySelector(s)).filter(Boolean), top = layers.find((l) => [...l.children].some((c) => { const r = c.getBoundingClientRect(); return !c.hidden && r.width > 60 && r.height > 60; })) ?? document.querySelector('#ui');
  const name = (e) => `${e.tagName.toLowerCase()}${e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/)[0] : ''} „${(e.getAttribute('aria-label') ?? e.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 34)}“`;
  const shown = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (!r.width || !r.height || s.visibility === 'hidden' || +s.opacity === 0) return false; for (let q = e; q && q !== document.body; q = q.parentElement) if (q.hidden || q.inert || +getComputedStyle(q).opacity === 0) return false; return true; };
  /** Rollbarer Vorfahr: Was darin unten weitergeht, ist erreichbar. */
  const roller = (e, axis = 'Y') => { for (let q = e.parentElement; q && q !== document.body; q = q.parentElement) { const s = getComputedStyle(q); if (/(auto|scroll)/.test(s['overflow' + axis]) && (axis === 'Y' ? q.scrollHeight > q.clientHeight + 1 : q.scrollWidth > q.clientWidth + 1)) return q; } return null; };
  const buttons = [...top.querySelectorAll('button,a[href],input,textarea,select,[role=button],[role=slider],[role=switch]')].filter(shown), say = new Set(), add = (t) => { if (!say.has(t)) { say.add(t); out.push(t); } };
  for (const e of buttons) {
    const r = e.getBoundingClientRect(); if (!roller(e) && !roller(e, 'X') && (r.left < safe.l - 1 || r.right > safe.r + 1 || r.top < safe.t - 1 || r.bottom > safe.b + 1)) add(`ragt hinaus: ${name(e)} ${Math.round(r.left)},${Math.round(r.top)}–${Math.round(r.right)},${Math.round(r.bottom)}`);
    // Tippfläche samt unsichtbarer Vergrößerung über ::before/::after mit negativem Abstand
    let w = r.width, h = r.height; for (const k of ['::before', '::after']) { const s = getComputedStyle(e, k); if (s.content !== 'none' && s.position === 'absolute' && s.pointerEvents !== 'none') { w = Math.max(w, parseFloat(s.width) || 0); h = Math.max(h, parseFloat(s.height) || 0); } }
    if (Math.round(h) < 44 || Math.round(w) < 44) add(`Tippfläche ${Math.round(w)}×${Math.round(h)}: ${name(e)}`);
    if (e.matches('input:not([type=checkbox],[type=radio],[type=range]),textarea') && parseFloat(getComputedStyle(e).fontSize) < 16) add(`Feld unter 16 px (Safari zoomt): ${name(e)}`);
  }
  for (let i = 0; i < buttons.length; i++) for (let j = i + 1; j < buttons.length; j++) {
    const a = buttons[i], b = buttons[j]; if (a.contains(b) || b.contains(a) || roller(a) !== roller(b)) continue; const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(), x = Math.min(p.right, q.right) - Math.max(p.left, q.left), y = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top); if (x > 2 && y > 2) add(`überlappen ${Math.round(x)}×${Math.round(y)}: ${name(a)} / ${name(b)}`);
  }
  /** Zeilen echter Textknoten */ const lines = [], walk = document.createTreeWalker(top, NodeFilter.SHOW_TEXT);
  for (let t = walk.nextNode(); t; t = walk.nextNode()) {
    const e = t.parentElement; if (!t.textContent.trim() || !e || e.closest('.sr,svg,option,[role=img]') || !shown(e)) continue; const s = getComputedStyle(e), size = parseFloat(s.fontSize); if (size < 11.95) add(`Schrift ${size.toFixed(1)} px: ${name(e)}`);
    const g = document.createRange(); g.selectNodeContents(t); for (const r of g.getClientRects()) if (r.width > 1) lines.push({ e, r });
    if (e.closest('.menu-hero')) continue; // langer Name: Die Auslassung ist gewollt
    if (e.scrollWidth > e.clientWidth + 1 && s.overflowX !== 'visible' && e.clientWidth) add(`abgeschnitten: ${name(e)}`);
  }
  for (const { e, r } of lines) if (!roller(e) && !roller(e, 'X') && (r.left < safe.l - 1 || r.right > safe.r + 1 || r.top < safe.t - 2 || r.bottom > safe.b + 3)) add(`Text ragt hinaus: ${name(e)}`);
  for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) {
    const a = lines[i], b = lines[j]; if (a.e === b.e || (a.e.closest('.menu-hero') && b.e.closest('.menu-hero')) || a.e.contains(b.e) || b.e.contains(a.e) || roller(a.e) !== roller(b.e)) continue; const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top); if (x > 3 && y > Math.min(a.r.height, b.r.height) * 0.35) add(`Texte übereinander: ${name(a.e)} / ${name(b.e)}`);
  }
  if (document.scrollingElement.scrollHeight > H + 1 || document.scrollingElement.scrollWidth > W + 1) add('die Seite selbst rollt');
  return out;
}
