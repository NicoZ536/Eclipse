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
const LATER = { /* knapp an der Dreiecksgrenze */ lure_fisher: 24, sol_hook: 12, npc_mule: 40, mist_witch: 1, /* Schlitz vorn im Schurz */ cap_chainer: 1 };
/** So oft spielt die Messung alle Bewegungen durch */ const ROUNDS = 4; /** Weite Röcke fallen je nach Zufall anders, auch im Tod: so viele Durchgänge mit eigenem Startwert */ const MORE = { mist_witch: 48, drowned_oracle: 10, twin_image: 16, cap_twins: 16, cap_chainer: 16 };
/** Stoff aus einer einzigen Lage (`sheet` in haengen.mjs): Diese Ketten bekommen überall eine Rückseite, nicht nur an gemessenen Stellen */
const WHOLE = { c_arcanist: /^(coat|umhang)/ };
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
  const { stagesOf, standOf } = await load('durchsicht.ts'), { openBacks, openItem, lined, fitted, slimmed } = await load('innenseiten.ts'), { decodeModel } = await load('/../../src/render/imported/format.ts'), { importedFile } = await load('/../../src/render/imported/index.ts');
  const list = (names.length ? names : figureFiles()).filter((_, i) => i % PARTS === part);
  for (const name of list) {
    if (goods) {
      const was = lined(read(path('data', name)), []), d = decodeModel(was.slice().buffer), { file: now, added } = fitted(was, openItem(d, /^w_|^o_shield|^o_knives/.test(name)), MOST); if (!dry) writeFileSync(path('data', name), now);
      console.log(`${name}: ${added.map((n, k) => `+${n} von ${d.lists[k].length / 3}`).join(' / ')}, ${was.length} → ${now.length} Bytes`); continue;
    }
    // Alte Innenseiten ablegen: Gemessen wird das bloße Netz, sonst fielen sie beim zweiten Durchgang weg
    const bare = (was) => was && lined(was, []), before = bare(read(path('data', name))), file = SLIM[name] ? await slimmed(before, SLIM[name]) : before, fine = bare(read(path('close', name))), data = file && decodeModel(file.slice().buffer);
    if (data) importedFile(name).data = data;
    const near = fine && decodeModel(fine.slice().buffer), backs = [0, 1, 2, 3].map(() => new Map());
    for (const { id, look } of wearers(name)) {
      const who = { name: id, id, look }, stand = standOf(who); /* Hiebe wechseln von Mal zu Mal ihre Fassung: mehrere Durchgänge, sonst fehlt die Rückseite in einer davon */ for (let i = 1; i < (MORE[name] ?? ROUNDS); i++) stand.moves.push(...standOf(who, false, MORE[name] ? 7 + i * 7919 : undefined).moves);
      for (const [stage, g] of stagesOf(who, (n) => (n === name ? fine : read(path('close', n))))) {
        const level = stage === 'close' && !near ? 0 /* dort liegt die Spieldatei, nur das Zubehör des Bauplans ist feiner */ : ['near', 'mid', 'far', 'close'].indexOf(stage), count = (level === 3 ? near.lists[0] : data.lists[level]).length / 3;
        for (const [t, n] of openBacks(g, count, stand)) backs[level].set(t, (backs[level].get(t) ?? 0) + n);
      }
    }
    if (WHOLE[name]) for (const [level, d, T] of [...(data ? data.lists.map((l, k) => [k, data, l]) : []), ...(near ? [[3, near, near.lists[0]]] : [])]) {
      const cloth = d.bones.map((b) => WHOLE[name].test(b)), worn = (v) => [0, 1, 2, 3].some((k) => d.skinWeight[v * 4 + k] > 0 && cloth[d.skinIndex[v * 4 + k]]);
      for (let t = 0; t < T.length; t += 3) if (worn(T[t]) && worn(T[t + 1]) && worn(T[t + 2])) backs[level].set(t / 3, Infinity);
    }
    const notes = [];
    if (file) {
      const { file: now, added } = fitted(file, backs.slice(0, 3), MOST, LATER[name]); if (!dry) writeFileSync(path('data', name), now);
      notes.push(`data +${added.map((n, k) => `${n} (${((n / (data.lists[k].length / 3)) * 100).toFixed(1)} %)`).join(' / ')}, ${before.length} → ${now.length} Bytes`);
    }
    if (fine) { const { file: now, added } = fitted(fine, [backs[3]]); if (!dry) writeFileSync(path('close', name), now); notes.push(`close +${added[0]} (${((added[0] / (near.lists[0].length / 3)) * 100).toFixed(1)} %), ${fine.length} → ${now.length} Bytes`); }
    console.log(`${name}: ${notes.join('; ')}`);
  }
});
process.exit(0);
