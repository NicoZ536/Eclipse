/**
 * Gibt offenen Schalen eine Innenseite (innenseiten.ts), in Spiel- und Nahdatei und in allen Netzstufen. Letzter Schritt nach umwandeln, haende, entspannen, bedecken und nachbessern:
 *   node tools/modelle/rueckseiten.mjs [name …] [--messen]     ohne Namen: alle Figuren (rund 90 s auf vier Kernen); --messen: nur rechnen, nichts schreiben
 *   node tools/modelle/rueckseiten.mjs --beute <kennung …>      Gegenstände; welche es brauchen, sagt durchblick.mjs --beute
 */
import { fork } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ROOT, withTools } from './start.mjs';

/** Zerfranste Modelle aus lauter losen Blättern brauchen so viele Rückseiten, dass ihr Deckel risse: Dafür wird das Netz selbst etwas gröber (Dreiecke nah, Spielansicht, fern). */
const SLIM = { creek_eel: [5600, 2350, 1550], /* Kleid und Ärmel wehen auf */ drowned_oracle: [7500, 3650, 2200] };
/** Erst ab so vielen offenen Bildpunkten: Beim Maultier liegen sie unter den Hufen der rechten Seite, dort blickt nur im Lauf jemand hin. Bei der Hexe zählt jeder, ihr Rock fällt jedes Mal anders */
const LATER = { /* knapp an der Dreiecksgrenze */ lure_fisher: 24, sol_hook: 12, npc_mule: 40, mist_witch: 1, /* Schlitz vorn im Schurz */ cap_chainer: 1, /* Futter weggenommen */ mill_warden: 1, forge_warden: 1, boat_warden: 1, kiln_warden: 1, lodge_warden: 1, snow_warden: 1, cap_banner: 1, cap_surgeon: 1, chain_master: 1, cap_twins: 1, twin_image: 1, cloth_weaver: 1, /* Saum im Liegen */ npc_arnulf: 1, npc_guest_mill: 1, npc_maera: 1 };
/** So oft spielt die Messung alle Bewegungen durch */ const ROUNDS = 4; /** Weite Röcke fallen je nach Zufall anders, auch im Tod: so viele Durchgänge mit eigenem Startwert */ const MORE = { mist_witch: 48, npc_lost_soul: 24, npc_arnulf: 12, npc_guest_mill: 48, npc_maera: 12, drowned_oracle: 10, twin_image: 48, cap_twins: 48, cap_chainer: 16, /* Futter weggenommen (shed), die Innenseite trägt allein */ mill_warden: 48, forge_warden: 48, cap_banner: 48, cap_surgeon: 48, lodge_warden: 48, chain_master: 48, boat_warden: 48, snow_warden: 48, kiln_warden: 48, cloth_weaver: 48 };
/** Stoff an diesen Ketten bekommt überall eine Innenseite, nicht nur an gemessenen Stellen: Er hat nur eine Lage (`sheet` in haengen.mjs), oder schmale Dreiecke klappen beim Schwingen um und fehlten sonst als Schlitz, zu klein für die Messung. `share`: So stark muss ein Dreieck im Mittel an den Ketten hängen, und die Nahdatei bleibt bei den gemessenen Stellen; ohne Angabe genügt, dass jede Ecke daran hängt */
const WHOLE = { mill_warden: { at: /^schoss/, share: 0.2 }, forge_warden: { at: /^mantel/, share: 0.2 }, cap_banner: { at: /^rock/, share: 0.2 }, chain_master: { at: /^robe/, share: 0.2 }, cap_surgeon: { at: /^kittel/, share: 0.2 }, c_arcanist: { at: /^(coat|umhang)/ }, /* im Liegen fallen Latz und Saum jedes Mal anders */ npc_arnulf: { at: /^(latz|schurz)/, close: true }, npc_maera: { at: /^(shin|foot|toe)/, close: true } };
/** Größe einer Spieldatei (Bytes) */
const MOST = 150_000;

const args = process.argv.slice(2), dry = args.includes('--messen'), goods = args.includes('--beute'), at = args.indexOf('--teil'), part = at < 0 ? -1 : +args.splice(at, 2)[1], PARTS = 4, names = args.filter((a) => !a.startsWith('--'));
if (goods && !names.length) { console.error('Kennungen der Gegenstände angeben'); process.exit(1); }
process.chdir(ROOT);
if (part < 0) {
  const codes = await Promise.all(Array.from({ length: PARTS }, (_, i) => new Promise((done) => fork(fileURLToPath(import.meta.url), [...args, '--teil', `${i}`]).on('exit', done))));
  process.exit(codes.some((c) => c) ? 1 : 0);
}
const path = (dir, name) => `src/render/imported/${dir}/${name}.bin`, read = (p) => (existsSync(p) ? new Uint8Array(readFileSync(p)) : null);
await withTools(async (load) => {
  const { loadFigures, figureFiles, wearers } = await load('posen.ts'); await loadFigures();
  const { stagesOf, standOf } = await load('durchsicht.ts'), { openBacks, openItem, lined, fitted, slimmed } = await load('innenseiten.ts'), { KEEP, unbridged } = await load('steg.ts'), { decodeModel } = await load('/../../src/render/imported/format.ts'), { importedFile } = await load('/../../src/render/imported/index.ts');
  const list = (names.length ? names : figureFiles()).filter((_, i) => i % PARTS === part);
  for (const name of list) {
    if (goods) {
      const was = lined(read(path('data', name)), []), d = decodeModel(was.slice().buffer), { file: now, added } = fitted(was, openItem(d, /^w_|^o_shield|^o_knives/.test(name)), MOST); if (!dry) writeFileSync(path('data', name), now);
      console.log(`${name}: ${added.map((n, k) => `+${n} von ${d.lists[k].length / 3}`).join(' / ')}, ${was.length} → ${now.length} Bytes`); continue;
    }
    // Alte Innenseiten ablegen: Gemessen wird das bloße Netz, sonst fielen sie beim zweiten Durchgang weg
    const bare = (was, hull) => was && (KEEP.has(name) ? lined(was, []) : unbridged(lined(was, []), hull).file) /* grobe Stufen ohne Stege zwischen Hand und Leib */, before = bare(read(path('data', name)), false), file = SLIM[name] ? await slimmed(before, SLIM[name]) : before, fine = bare(read(path('close', name)), true), data = file && decodeModel(file.slice().buffer);
    if (data) importedFile(name).data = data;
    const near = fine && decodeModel(fine.slice().buffer), backs = [0, 1, 2, 3].map(() => new Map());
    for (const { id, look } of wearers(name)) {
      const who = { name: id, id, look }, stand = standOf(who); /* Hiebe wechseln von Mal zu Mal ihre Fassung: mehrere Durchgänge, sonst fehlt die Rückseite in einer davon */ for (let i = 1; i < (MORE[name] ?? ROUNDS); i++) stand.moves.push(...standOf(who, false, MORE[name] ? 7 + i * 7919 : undefined).moves);
      for (const [stage, g] of stagesOf(who, (n) => (n === name ? fine : read(path('close', n))))) {
        const level = stage === 'close' && !near ? 0 /* dort liegt die Spieldatei, nur das Zubehör des Bauplans ist feiner */ : ['near', 'mid', 'far', 'close'].indexOf(stage), count = (level === 3 ? near.lists[0] : data.lists[level]).length / 3;
        for (const [t, n] of openBacks(g, count, stand)) backs[level].set(t, (backs[level].get(t) ?? 0) + n);
      }
    }
    if (WHOLE[name]) {
      const { at, share, close } = WHOLE[name];
      for (const [level, d, T] of [...(data && !close /* nur die Nahstufe */ ? data.lists.map((l, k) => [k, data, l]) : []), ...(near && !share ? [[3, near, near.lists[0]]] : [])]) {
        const cloth = d.bones.map((b) => at.test(b)), hung = (v) => [0, 1, 2, 3].reduce((sum, k) => sum + (cloth[d.skinIndex[v * 4 + k]] ? d.skinWeight[v * 4 + k] : 0), 0);
        for (let t = 0; t < T.length; t += 3) { const [a, b, c] = [hung(T[t]), hung(T[t + 1]), hung(T[t + 2])]; if (share ? a + b + c > share * 3 : a && b && c) backs[level].set(t / 3, Infinity); }
      }
    }
    const notes = [];
    if (file) {
      const { file: now, added } = fitted(file, backs.slice(0, 3), MOST, LATER[name]); if (!dry) writeFileSync(path('data', name), now);
      notes.push(`data +${added.map((n, k) => `${n} (${((n / (data.lists[k].length / 3)) * 100).toFixed(1)} %)`).join(' / ')}, ${before.length} → ${now.length} Bytes`);
    }
    if (fine) { const { file: now, added } = fitted(fine, [backs[3]], Infinity, LATER[name]); if (!dry) writeFileSync(path('close', name), now); notes.push(`close +${added[0]} (${((added[0] / (near.lists[0].length / 3)) * 100).toFixed(1)} %), ${fine.length} → ${now.length} Bytes`); }
    console.log(`${name}: ${notes.join('; ')}`);
  }
});
process.exit(0);
