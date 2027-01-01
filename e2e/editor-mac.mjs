// Der Editor, wie ihn Safari am Mac zeigt: Kürzel, Trackpad, Dateien, Zwischenablage und jedes Fenster einmal.
// KERN=webkit node e2e/editor-mac.mjs [Ordner für Bilder] [fenster | tasten | hand | dateien | speicher]   (npm run dev läuft; W= und H= ändern die Größe)
// Ohne KERN=webkit läuft derselbe Ablauf in Chromium; die Prüfungen zu Zeichen des Mac entfallen dort.
import { mkdirSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { chromium } from './browser.mjs'; import { launch as _l, openEditor, serve } from './editor-dienst.mjs';
void _l; const [ordner = join(tmpdir(), 'editor-mac'), ...nur] = process.argv.slice(2); mkdirSync(ordner, { recursive: true });
const size = { width: +(process.env.W ?? 1440), height: +(process.env.H ?? 900) }, failed = [], browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
/** Beschriftungen, die es am Mac nicht gibt */ const FREMD = /Strg|Entf\b|Pos1|\((Umschalt\+)?F\d+\)|Umschalt\+|\bAlt\+/;
const TEILE = {
  async fenster() {
    const c = await browser.newContext({ viewport: size }), srv = await serve(c), t = await openEditor(c, 'fenster', failed, size), { p, ask, ok, run } = t, mac = await ask(() => /Mac/.test(navigator.platform)); void srv; await t.scene('scene.start woods "" wanderer 7'); await run('ai.spawn lost 3 3').catch(() => {});
    const ids = await ask(({ e }) => e.dock.panels.map((x) => x.id).filter((x) => x !== 'viewport')); ok(`${ids.length} Fenster angemeldet`, ids.length > 20, ids);
    for (const id of ids) {
      if (nur.length > 1 && !nur.slice(1).includes(id)) continue; const before = t.noise.length, r = await run(`window.open "${id}"`); await ask(({ e, a }) => { e.dock.maximize(a); }, id); await p.waitForTimeout(450);
      const s = await ask(({ a }) => {
        const host = document.querySelector(`[data-panel="${a}"]`); if (!host) return null; const box = host.getBoundingClientRect(), all = [...host.querySelectorAll('*')].filter((x) => x.checkVisibility?.({ visibilityProperty: true }) ?? true), words = [];
        for (const x of all) { for (const k of ['title', 'aria-label', 'placeholder']) { const v = x.getAttribute(k); if (v) words.push(v); } if (!/^(PRE|CODE|TEXTAREA|OPTION)$/.test(x.tagName)) for (const n of x.childNodes) if (n.nodeType === 3 && n.data.trim()) words.push(n.data.trim()); }
        /* Text, der senkrecht abgeschnitten ist */ const cut = all.filter((x) => x.childElementCount === 0 && x.textContent.trim() && /hidden|clip/.test(getComputedStyle(x).overflowY) && x.scrollHeight > x.clientHeight + 2 && x.clientHeight > 4).map((x) => `${x.tagName}.${x.className}: ${x.textContent.trim().slice(0, 40)} (${x.clientHeight}/${x.scrollHeight})`);
        const out = all.filter((x) => /^(BUTTON|SELECT|INPUT)$/.test(x.tagName)).filter((x) => { const q = x.getBoundingClientRect(); return q.width && (q.left < box.left - 2 || q.right > box.right + 2) && !x.closest('.gr, .tl, .ed-scroll, [style*=overflow]'); }).map((x) => `${x.textContent.trim().slice(0, 24) || x.title || x.ariaLabel}`);
        return { words, cut, out, n: all.length };
      }, id);
      const bad = s ? s.words.filter((w) => FREMD.test(w) && !/„[^“]*(Strg|Entf)/.test(w)) : ['Fenster fehlt'];
      ok(`${id}: offen${mac ? ', Kürzel wie am Mac' : ''}, nichts abgeschnitten, kein Fehler`, r === true && !!s && s.words.length > 0 && (!mac || !bad.length) && !s.cut.length && !s.out.length && t.noise.length === before, { r, bad: mac ? bad.slice(0, 4) : 0, cut: s?.cut.slice(0, 4), out: s?.out.slice(0, 4), noise: t.noise.slice(before, before + 2) });
      await p.screenshot({ path: join(ordner, `fenster-${id.replace(/\W/g, '_')}-${size.width}.png`) }); await ask(({ e, a }) => { e.dock.maximize(a); e.dock.close(a); }, id);
    }
    await t.done(); await c.close();
  },
};
for (const [k, f] of Object.entries(TEILE)) if (!nur.length || nur.includes(k)) { try { await f(); } catch (e) { failed.push(`${k}: ${e.message}`); console.error(`✗ ${k}: ${e.stack}`.slice(0, 1500)); } }
await browser.close(); void writeFileSync; console.log(failed.length ? `\n${failed.length} Fehler:\n${failed.join('\n')}` : '\nAlles bestanden.'); process.exit(failed.length ? 1 : 0);
