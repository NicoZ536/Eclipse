/** Läuft in der Seite: misst die oberste sichtbare Ebene und nennt, was nicht stimmt. Keine Abhängigkeiten, wird als Text übertragen. */
export function audit() {
  const out = [], W = innerWidth, H = innerHeight, root = getComputedStyle(document.documentElement), px = (k) => parseFloat(root.getPropertyValue(k)) || 0, safe = { l: px('--sl'), r: W - px('--sr'), t: px('--st'), b: H - px('--sb') };
  const layers = ['.layer-system', '.layer-ask', '.layer-account', '.layer-modal', '.layer-panel', '.layer-screen'].map((s) => document.querySelector(s)).filter(Boolean), top = layers.find((l) => [...l.children].some((c) => { const r = c.getBoundingClientRect(); return !c.hidden && r.width > 60 && r.height > 60; })) ?? document.querySelector('#ui');
  const name = (e) => `${e.tagName.toLowerCase()}${e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/)[0] : ''} „${(e.getAttribute('aria-label') ?? e.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 34)}“`;
  const shown = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (!r.width || !r.height || s.visibility === 'hidden' || +s.opacity === 0) return false; for (let q = e; q && q !== document.body; q = q.parentElement) if (q.hidden || q.inert || +getComputedStyle(q).opacity === 0 || getComputedStyle(q).clipPath === 'inset(50%)' /* nur für Vorleser */) return false; return true; };
  /** Rollbarer Vorfahr: Was darin unten weitergeht, ist erreichbar. */
  const roller = (e, axis = 'Y') => { for (let q = e.parentElement; q && q !== document.body; q = q.parentElement) { const s = getComputedStyle(q); if (/(auto|scroll)/.test(s['overflow' + axis]) && (axis === 'Y' ? q.scrollHeight > q.clientHeight + 1 : q.scrollWidth > q.clientWidth + 1)) return q; } return null; };
  /** haftet im Rollbereich: Was darunter durchläuft, ist kein Fehler */ const sticks = (e) => { for (let q = e; q && q !== top; q = q.parentElement) if (getComputedStyle(q).position === 'sticky') return true; return false; };
  const buttons = [...top.querySelectorAll('button,a[href],input,textarea,select,[role=button],[role=slider],[role=switch]')].filter(shown), say = new Set(), add = (t) => { if (!say.has(t)) { say.add(t); out.push(t); } };
  for (const e of buttons) {
    const r = e.getBoundingClientRect(); if (!roller(e) && !roller(e, 'X') && (r.left < safe.l - 1 || r.right > safe.r + 1 || r.top < safe.t - 1 || r.bottom > safe.b + 1)) add(`ragt hinaus: ${name(e)} ${Math.round(r.left)},${Math.round(r.top)}–${Math.round(r.right)},${Math.round(r.bottom)}`);
    // Tippfläche samt unsichtbarer Vergrößerung über ::before/::after mit negativem Abstand
    let w = r.width, h = r.height; for (const k of ['::before', '::after']) { const s = getComputedStyle(e, k); if (s.content !== 'none' && s.position === 'absolute' && s.pointerEvents !== 'none') { w = Math.max(w, parseFloat(s.width) || 0); h = Math.max(h, parseFloat(s.height) || 0); } }
    if (Math.round(h) < 44 || Math.round(w) < 44) add(`Tippfläche ${Math.round(w)}×${Math.round(h)}: ${name(e)}`);
    if (e.matches('input:not([type=checkbox],[type=radio],[type=range]),textarea') && parseFloat(getComputedStyle(e).fontSize) < 16) add(`Feld unter 16 px (Safari zoomt): ${name(e)}`);
  }
  for (let i = 0; i < buttons.length; i++) for (let j = i + 1; j < buttons.length; j++) {
    const a = buttons[i], b = buttons[j]; if (a.contains(b) || b.contains(a) || roller(a) !== roller(b) || /* Knopf im Feld: Das Feld hält ihm rechts den Platz frei */ (a.matches('input') && a.parentElement === b.parentElement && parseFloat(getComputedStyle(a).paddingRight) >= b.offsetWidth)) continue; const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(), x = Math.min(p.right, q.right) - Math.max(p.left, q.left), y = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top); if (x > 2 && y > 2) add(`überlappen ${Math.round(x)}×${Math.round(y)}: ${name(a)} / ${name(b)}`);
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
    const a = lines[i], b = lines[j]; if (a.e === b.e || (a.e.closest('.menu-hero') && b.e.closest('.menu-hero')) || a.e.contains(b.e) || b.e.contains(a.e) || roller(a.e) !== roller(b.e) || (roller(a.e) && sticks(a.e) !== sticks(b.e))) continue; const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top); if (x > 3 && y > Math.min(a.r.height, b.r.height) * 0.35) add(`Texte übereinander: ${name(a.e)} / ${name(b.e)}`);
  }
  /** Fläche, die ein Element im Bild wirklich zeigt: von allen beschneidenden Vorfahren begrenzt */
  const clip = (e) => { let l = 0, t = 0, r = W, b = H; for (let q = e; q && q !== document.body; q = q.parentElement) { const s = getComputedStyle(q); if ((s.overflowX === 'visible' && s.overflowY === 'visible') || s.display === 'contents' || s.display === 'inline') continue; const k = q.getBoundingClientRect(); l = Math.max(l, k.left); t = Math.max(t, k.top); r = Math.min(r, k.right); b = Math.min(b, k.bottom); } return { l, t, r, b }; };
  // Über Rollbereiche hinweg zählt, was davon wirklich zu sehen ist: Was aus seinem Kasten in den Nachbarn läuft, liegt dort über fremdem Text
  const seen = lines.map(({ e, r }) => { const c = clip(e); return { e, top: Math.max(r.top, c.t), bottom: Math.min(r.bottom, c.b), left: Math.max(r.left, c.l), right: Math.min(r.right, c.r) }; });
  for (let i = 0; i < seen.length; i++) for (let j = i + 1; j < seen.length; j++) { const a = seen[i], b = seen[j]; if (roller(a.e) === roller(b.e) || sticks(a.e) || sticks(b.e) || a.e.closest('.toasts') || b.e.closest('.toasts')) continue; if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 6) add(`Texte übereinander (über Kästen hinweg): ${name(a.e)} / ${name(b.e)}`); }
  for (const { e, r } of lines) {
    const c = clip(e), up = roller(e), y = Math.max(c.t - r.top, r.bottom - c.b), x = (r.left + r.right) / 2, m = (r.top + r.bottom) / 2; if ((!up || (up.scrollTop < 2 && c.t - r.top > 0 && r.bottom > c.t + 2)) && y > r.height * 0.3) { // im ungerollten Bereich darf oben nichts fehlen
      add(`Zeile angeschnitten: ${name(e)}`); continue; }
    if (x < c.l || x > c.r || m < c.t || m > c.b) continue; const over = document.elementFromPoint(x, m); if (!over || over === e || over.contains(e) || e.contains(over) || over.closest('label')?.contains(e) || (up && sticks(over))) continue;
    const bg = getComputedStyle(over).backgroundColor.match(/[\d.]+/g) ?? []; if (over.matches('button,input,img') || (bg.length && +(bg[3] ?? 1) > 0.6)) if (+getComputedStyle(over).opacity) add(`verdeckt: ${name(e)} von ${name(over)}`);
  }
  for (const e of top.querySelectorAll('.ask,.window,.dialog')) { const r = e.getBoundingClientRect(); if (shown(e) && (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1)) add(`Rahmen ragt aus dem Bild: ${name(e)} ${Math.round(r.top)}–${Math.round(r.bottom)} von ${H}`); }
  // Rückfragen rollen ohne Zeichen, und zwei Reiter müssen ganz zu sehen sein: Beides muss ohne Rollen passen
  for (const e of top.querySelectorAll('.ask:not(.scroll)')) if (shown(e) && e.scrollHeight > e.clientHeight + 4) add(`rollt ohne Zeichen (${e.scrollHeight - e.clientHeight} px): ${name(e)}`);
  for (const e of top.querySelectorAll('.acc-sheet .tabs')) if (shown(e) && e.scrollWidth > e.clientWidth + 1) add(`Reiter angeschnitten (${e.scrollWidth - e.clientWidth} px): ${name(e)}`);
  // Knöpfe und Reiter bleiben einzeilig; Zeilen einer Liste dürfen umbrechen
  for (const e of buttons.filter((q) => q.matches('.btn,.tab,.folio-tab,.menu-entry') && !q.closest('.acc-list-acts'))) { const by = new Map(); for (const l of lines) if (e.contains(l.e)) by.set(l.e, [...(by.get(l.e) ?? []), l.r.top]); if ([...by.values()].some((t) => Math.max(...t) - Math.min(...t) > 6)) add(`Umbruch im Knopf: ${name(e)}`); }
  // Zeichen untereinander stehender Knöpfe liegen in einer Flucht
  for (const box of new Set(buttons.map((e) => e.parentElement))) {
    const col = [...box.children].filter((e) => buttons.includes(e) && e.firstElementChild?.matches('.icon')).map((e) => ({ e, r: e.getBoundingClientRect(), i: e.firstElementChild.getBoundingClientRect() })).filter((q, _, all) => Math.abs(q.r.left - all[0].r.left) < 3 && getComputedStyle(q.e).justifyContent !== 'center' && getComputedStyle(q.e).flexDirection !== 'column');
    for (const q of col.slice(1)) if (q.r.top > col[0].r.bottom - 2 && Math.abs(q.i.left + q.i.width / 2 - col[0].i.left - col[0].i.width / 2) > 1) add(`Zeichen außer Flucht: ${name(q.e)}`);
  }
  // Breite Blöcke einer Ansicht halten links und rechts denselben Abstand (Telefone sind auf beiden Seiten gleich ausgespart)
  for (const e of top.querySelectorAll('.screen>*,.window,.window>*,.ask,.title-body>*')) {
    if (!shown(e)) continue; const r = e.getBoundingClientRect(), s = getComputedStyle(e), up = e.parentElement.getBoundingClientRect(); if (s.position === 'absolute' || r.width < W * 0.8 || r.left < up.left - 1) continue;
    if (Math.abs(r.left - (W - r.right)) > 2) add(`ungleiche Ränder ${Math.round(r.left)}/${Math.round(W - r.right)}: ${name(e)}`);
  }
  if (document.scrollingElement.scrollHeight > H + 1 || document.scrollingElement.scrollWidth > W + 1) add('die Seite selbst rollt');
  return out;
}

/**
 * Läuft in einer leeren Hilfsseite: liest die Randzeilen einer Aufnahme. Ein Streifen ist eine einfarbige Kante, hinter der über die ganze Länge etwas anderes
 * beginnt: Dort endet eine Fläche vor dem Bildrand. `ground` ist der Seitengrund, den Safari hochkant unter seiner schwebenden Leiste zeigt; er muss zum unteren Rand passen.
 */
export async function borders({ png, ground, dpr }) {
  const im = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob()), W = im.width, H = im.height, c = new OffscreenCanvas(W, H), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, W, H).data, out = [], at = (px, py) => { const i = (py * W + px) * 4; return [d[i], d[i + 1], d[i + 2]]; }, off = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]), hex = (q) => `#${q.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  const sides = { oben: [W, (i, k) => at(i, k)], unten: [W, (i, k) => at(i, H - 1 - k)], links: [H, (i, k) => at(k, i)], rechts: [H, (i, k) => at(W - 1 - k, i)] }, line = (len, get, k) => Array.from({ length: 80 }, (_, i) => get(Math.min(len - 1, Math.round((i + 0.5) * len / 80)), k)), share = (a, b, min) => a.filter((q, i) => off(q, b[i]) > min).length / a.length;
  for (const [side, [len, get]] of Object.entries(sides)) {
    const depth = Math.min(70 * dpr, Math.floor((side === 'links' || side === 'rechts' ? W : H) / 3)), rows = Array.from({ length: depth }, (_, k) => line(len, get, k)), first = rows[0]; if (share(first, first.map(() => first[40]), 9) > 0.1) continue; // kein einfarbiger Rand
    const k = rows.findIndex((r) => share(r, first, 9) > 0.98); if (k < 1 || k + 6 * dpr >= depth || !rows.slice(k, k + 6 * dpr).every((r) => share(r, first, 9) > 0.98)) continue; // Linien sind keine Flächen
    out.push(`Streifen ${side}: ${(k / dpr).toFixed(1)} px in ${hex(first[40])}, dahinter ${hex(rows[k][40])}`);
  }
  const g = (ground.match(/\d+/g) ?? []).slice(0, 3).map(Number), foot = line(W, sides.unten[1], 0); if (H > W && share(foot, foot.map(() => g), 24) > 0.5) out.push(`Seitengrund ${hex(g)} passt nicht zum unteren Rand ${hex(foot[40])}`);
  return out;
}
