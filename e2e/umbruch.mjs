/**
 * Sucht Wörter, die mitten im Wort umbrechen oder aus ihrem Kasten ragen: in allen Menüansichten (panels.mjs) oder Szenen (shots.mjs).
 * Erlaubt ist ein Umbruch nur am weichen Trennstrich aus src/ui/core/fold.ts, an Bindestrich, Schrägstrich und Leerzeichen.
 *   node e2e/umbruch.mjs <bildordner> ['auswahl'] [leiste,quer,flach]            jede Größe in Schrift 1 und 1,3, alles in je drei Teilen nebeneinander
 *   SZENEN=1 node e2e/umbruch.mjs <bildordner> 'hud,dTalk,dBoon' ip,leiste      Kampfanzeige, Gespräche, Segenswahl, Abrechnung …
 * Dazu setzt jeder Lauf über die Menüs in jede Art schmaler Kacheln nacheinander alle Namen, die dort stehen können ([Probe]).
 * KERN=webkit wie überall (Einrichtung: Kopf von webkit.mjs), einmal mit und einmal ohne apt-Paket `hyphen-de`: Das Ergebnis muss gleich sein. ZUGLEICH=2 Läufe auf einmal (sonst 4).
 * Jeden gemeldeten Umbruch am Bild gegenprüfen; die Bilder liegen je Lauf in einem eigenen Ordner.
 */
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/** In der Seite: jeder falsche Umbruch als „Sturmmöw|e“ mit Fundort */
export function breaks(root) {
  const out = new Set(), range = document.createRange(), walk = document.createTreeWalker(root ?? document.querySelector('#ui') ?? document.body, NodeFilter.SHOW_TEXT);
  const where = (e) => { const l = []; for (let q = e; q && q.id !== 'ui' && l.length < 3; q = q.parentElement) l.unshift(q.tagName.toLowerCase() + [...q.classList].slice(0, 2).map((c) => '.' + c).join('')); return l.join('>'); };
  /** nur für Vorleser */ const unseen = (e) => { for (let q = e; q && q.id !== 'ui'; q = q.parentElement) if (getComputedStyle(q).clipPath === 'inset(50%)') return true; return false; };
  /* Bei einem Umbruch am Trennstrich umfasst getBoundingClientRect eines Zeichens in WebKit beide Zeilen: Es zählt das letzte Rechteck. */
  const line = (t, i) => { range.setStart(t, i); range.setEnd(t, i + 1); const l = range.getClientRects(); return l[l.length - 1]; };
  for (let t = walk.nextNode(); t; t = walk.nextNode()) {
    const e = t.parentElement; if (!e || e.closest('.sr,svg,option,textarea') || !e.getClientRects().length || getComputedStyle(e).visibility === 'hidden' || unseen(e)) continue;
    for (const m of t.data.matchAll(/[\p{L}\p{M}\d\u00ad]{2,}/gu)) {
      range.setStart(t, m.index); range.setEnd(t, m.index + m[0].length); const rects = [...range.getClientRects()].filter((r) => r.width > 0.5); if (!rects.length) continue;
      const word = m[0].replaceAll('\u00ad', ''); let box = e; while (getComputedStyle(box).display.startsWith('inline') && !/inline-(block|flex|grid)/.test(getComputedStyle(box).display) && box.parentElement) box = box.parentElement;
      const b = box.getBoundingClientRect(), s = getComputedStyle(box); if (!/rotate|matrix/.test(s.transform) && rects.some((r) => r.right > b.right + 1.5 || r.left < b.left - 1.5)) out.add(`ragt hinaus: ${word} (${where(e)})`);
      if (new Set(rects.map((r) => Math.round(r.top))).size < 2) continue;
      let cut = '', bad = false, last = null;
      for (let i = 0; i < m[0].length; i++) { if (m[0][i] === '\u00ad') continue; const r = line(t, m.index + i); if (last && r && r.top > last.top + last.height * 0.5) { const soft = m[0][i - 1] === '\u00ad'; cut += soft ? '-' : '|'; bad ||= !soft; } if (r) last = r; cut += m[0][i]; }
      if (bad) out.add(`bricht: ${cut} (${where(e)})`);
    }
  }
  return [...out];
}

/** In der Seite, nur im Entwicklungsdienst: setzt in die schmalste Kachel jeder Art nacheinander jeden Namen, der dort stehen kann. */
export async function everyName(find, skip = []) {
  const [{ fold }, R, items, { AFFIXES }, { inflect, itemName }, { Rng }, { SETS }, { LORE }, ids] = await Promise.all(['ui/core/fold', 'sim/registry', 'data/items/index', 'data/affixes', 'data/items/names', 'core/rng', 'data/legendaries', 'data/lore', 'contracts/ids'].map((f) => import(`/src/${f}.ts`)));
  const of = (l) => [...new Set(l.map((x) => x.name ?? x.title).filter(Boolean))], foes = R.Enemies.all(), able = R.Abilities.all().filter((a) => !foes.some((f) => f.abilities?.includes(a.id)));
  const gear = () => { const rng = new Rng(3), out = new Set([...of(SETS), ...of(items.ITEM_BASES)]); for (const a of AFFIXES) for (const g of 'mfnp') out.add(inflect(a.adj, g)); for (let i = 0; i < 2500; i++) out.add(itemName(rng, items.ITEM_BASES[i % items.ITEM_BASES.length], 'epic', [AFFIXES[0].stat])); for (let i = 0; i < 400; i++) out.add(items.generateItem(rng, { itemLevel: 20, classId: 'guardian', rarity: i % 2 ? 'legendary' : 'mythic' }).name); return [...out]; }, wares = gear(), res = Object.values(ids.RESOURCE_NAME);
  const POOLS = { '.rm-foes li>span': of(foes.filter((f) => !f.boss && !f.midboss)), '.lib-beast.common:not(.unknown)>b': of(foes.filter((f) => !f.boss && !f.midboss)), '.lib-beast.mid:not(.unknown)>b': of(foes.filter((f) => f.midboss)), '.lib-beast.boss:not(.unknown)>b': of(foes.filter((f) => f.boss)), '.stall-name>b': wares, '.item-name>h3': wares, '.cmp-heads b': wares, '.plan-name>b': wares, '.fo-title>h3': wares, '.fo-could li': wares, '.lib-book.ability>b': of(able), '.lib-book.special>b': of(able), '.lib-book.ultimate>b': of(able), '.ab-head h3': of(able), '.lib-recipe>b': of(R.Synergies.all()), '.lib-leaf>b': of(LORE), '.gift>b': of(R.Boons.all()), '.alms-good>span': res, '.rm-facts li:last-child b': res };
  const out = new Set(), done = []; let tried = 0;
  for (const [sel, names] of Object.entries(POOLS)) {
    if (skip.includes(sel)) continue;
    const el = [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length).sort((a, b) => a.offsetWidth - b.offsetWidth)[0], text = el && [...el.childNodes].find((n) => n.nodeType === 3); if (!text) continue; done.push(sel);
    const was = text.data; for (const n of names) { text.data = fold(n); tried++; for (const l of find(el)) out.add(`${l} [Probe]`); } text.data = was;
  }
  return { tried, done, found: [...out] };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const scenes = !!process.env.SZENEN, [dir, want = 'alle', sizes = scenes ? 'ip,leiste' : 'leiste,quer,flach'] = process.argv.slice(2); if (!dir) { console.error('Aufruf: node e2e/umbruch.mjs <bildordner> [auswahl] [größen]'); process.exit(2); }
  const jobs = sizes.split(',').flatMap((size) => ['1', '1.3'].flatMap((big) => (want === 'alle' || scenes ? [1, 2, 3] : [1]).map((n, _, all) => ({ size, big, part: `${n}/${all.length}` })))), found = new Map(), broken = []; let views = 0, tried = 0;
  const run = ({ size, big, part }) => new Promise((done) => {
    const own = `${dir}/${size}-${big}`, tool = scenes ? 'src/ui/dev/shots.mjs' : 'src/ui/dev/panels.mjs'; mkdirSync(own, { recursive: true });
    const p = spawn(process.execPath, [tool, own, want, size], { env: { ...process.env, UMBRUCH: '1', TEIL: part, GROSS: big, ...(big !== '1' ? { SCALE: big } : {}) }, stdio: ['ignore', 'pipe', 'inherit'] }); let text = '';
    p.stdout.on('data', (b) => (text += b)); p.on('close', () => {
      for (const l of text.split('\n')) { const m = /^UMBRUCH (\S+) (.+)$/.exec(l); tried += +(/^PROBE (\d+)$/.exec(l)?.[1] ?? 0); if (m) found.set(m[2], [...(found.get(m[2]) ?? []), `${m[1]}×${big}`]); else if (/ [\d.]+ s$/.test(l)) views++; else if (/GESCHEITERT|FEHLER/.test(l)) broken.push(`${size}×${big}: ${l}`); } done();
    });
  });
  await Promise.all(Array.from({ length: +(process.env.ZUGLEICH ?? 4) }, async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await run(j); }));
  for (const [what, at] of [...found].sort()) console.log(`${what}  ${at.slice(0, 4).join(', ')}${at.length > 4 ? ` und ${at.length - 4} weitere` : ''}`); for (const l of broken) console.log(l);
  console.log(`${views} Ansichten, ${tried} Namen in Kacheln probiert, ${found.size} Funde, ${broken.length} gescheitert`); process.exit(found.size || broken.length || !views ? 1 : 0);
}
