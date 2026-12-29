/** Stoff und Haar der gewöhnlichen Figuren hängen wirklich an ihren Ketten: Gemessen wird das fertige Netz im Spiel (tools/modelle/kettenflaeche.ts). Beim Umwandeln der Vorlagen ging die Bindung einmal verloren, und alles bewegte sich starr mit. */
import './packs.all';
import './modelle.dateien';
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MIDBOSS_IDS } from '../src/contracts/ids';
import { decodeModel } from '../src/render/imported/format';
import { hung } from '../tools/modelle/kettenflaeche';
import { figureFiles, modelOf, wearers } from '../tools/modelle/posen';
import { FILM } from '../tools/modelle/vorbild';
import { isBoss } from './figures.helper';

/** Ketten des Bauplans, zu denen die neue Vorlage kein hängendes Teil hat */
const NONE: Record<string, string> = {
  drowned: 'Kapuze statt Tang, die Hose liegt an', dune_walker: 'Pluderhose und kurzer Kragen statt Rock', shadow_hunter: 'glatter Leib ohne Bänder und Schweif', wreck_sailor: 'Hose und kurze Jacke statt Ölmantel',
};
/** … und einzelne Ketten bei Figuren, die sonst schwingen */
const PARTS: Record<string, [chains: RegExp, why: string]> = {
  arcanist: [/^(robe|fp|sl)/, 'das enge Kleid liegt an den Beinen, Umhang und Haar schwingen'], soulcaller: [/^robe/, 'an der Robe messen angelegte Stiefel und Beinlinge ihren Sitz; Umhang und Vorderbahn schwingen'], ash_shaman: [/^cen/, 'Räuchergefäße fehlen der Vorlage'],
  c_guardian: [/^rock/, 'eine Bahn vorn; der Rock hängt rundum an `schoss`'], c_healer: [/^stola/, 'liegt auf dem Kleid und hängt an dessen Bahnen'], c_hunter: [/^cape/, 'Kapuze statt Umhang'],
  crown_archer: [/^(coat|cape)/, 'Rückenpanzer statt Umhang; der Rock hängt rundum an `schoss`'], cursed_knight: [/^cape/, 'Rückenpanzer statt Umhang'], ember_fiend: [/^tail/, 'die Vorlage hat keinen Schweif'], fog_singer: [/^schleier/, 'Zöpfe statt Schleier, sie hängen an `zopfh` und `zopfv`'],
  frost_weaver: [/^tuch/, 'Webrahmen statt Tuch auf dem Rücken'], mist_witch: [/^(ve|slv)/, 'Geweih statt Schleier, enge Ärmel'], mirror_bearer: [/^tuch/, 'gewickelter Turban ohne loses Ende'], npc_brannoc: [/^glied/, 'gehört zur Schürze des Bauplans'], npc_frauke: [/^fessel/, 'sie ist frei'],
  npc_lost_soul: [/^mist/, 'Nebelschleppen fehlen der Vorlage'], npc_guest_kiln: [/^apron/, 'die Schürze liegt auf dem Rock und hängt an dessen Bahnen'], npc_maera: [/^stole/, 'fehlt der Vorlage'], npc_osric: [/^aermel/, 'enge Pelzärmel'], ruin_archer: [/^cape/, 'Rückenpanzer statt Umhang; der Helmbusch schwingt'], shadeling: [/^sm/, 'Rauchschweif fehlt der Vorlage'],
  npc_guest_bath: [/^apron/, 'Schürze und Kleid sind eins und hängen an `robe`'], sol_drum: [/^zopf/, 'Kettenhaube statt Zopf'], sol_medic: [/^tasche/, 'Tasche liegt fest am Gürtel'], soul_eater: [/^t[a-d]$/, 'Bahnen des Bauplans; der Schurz hängt an `lende`'], tide_priest: [/^cape/, 'Tangkragen liegt auf der Robe'],
  warmth_thief: [/^zipfel/, 'Decke ohne Schleppe'], npc_veyra: [/^robe/, 'nicht Teil dieser Runde, siehe docs/befunde/haar-leute.md'],
};
/** So viel Fläche (cm²) bewegt eine Kette mindestens */ const LEAST = 1;
const ours = figureFiles().filter((name) => !isBoss(name) && !MIDBOSS_IDS.includes(name as never) && name !== 'npc_arnulf' && !(name in FILM));

describe('Ketten der gewöhnlichen Figuren', () => {
  it.each(ours)('%s: jede Kette bewegt etwas', (name) => {
    const who = wearers(name)[0]!, m = modelOf(who.id, who.look), rows = hung(m.geometry, m.rig), idle = rows.filter((r) => r.area < LEAST).map((r) => r.name);
    expect(m.rig.names.length, 'Knochen').toBeLessThan(128);
    if (name in NONE) { expect(idle.length, NONE[name]).toBe(rows.length); return; }
    expect(idle.filter((c) => !PARTS[name]?.[0].test(c))).toEqual([]); if (rows.length) expect(idle.length, 'mindestens eine hängt').toBeLessThan(rows.length);
  });
  it.each(Object.keys(FILM))('%s: Haar oder Gewand der Filmfigur hängt an Ketten', (name) => {
    const d = decodeModel(Uint8Array.from(readFileSync(`src/render/imported/close/${name}.bin`)).buffer), rig = modelOf(name, null).rig, chained = new Set(rig.chains.flatMap((c) => rig.names.slice(c.first, c.first + c.count)));
    let on = 0; for (let v = 0; v < d.n; v++) { let w = 0; for (let k = 0; k < 4; k++) if (chained.has(d.bones![d.skinIndex[v * 4 + k]!]!)) w += d.skinWeight[v * 4 + k]!; if (w > 0.15) on++; } expect(on / d.n).toBeGreaterThan(0.1);
  });
  it('Spiel- und Nahdatei tragen dieselben Ketten', () => {
    const chains = (dir: string, name: string) => { const path = `src/render/imported/${dir}/${name}.bin`; if (!existsSync(path)) return null; const d = decodeModel(Uint8Array.from(readFileSync(path)).buffer), used = new Set<string>(); for (let i = 0; i < d.skinIndex.length; i++) if (d.skinWeight[i]!) used.add(d.bones![d.skinIndex[i]!]!); return [...used].filter((b) => /^(?!x_).*\d$/.test(b)).map((b) => b.replace(/\d$/, '')); };
    const odd: string[] = []; for (const name of ours) { const game = chains('data', name), near = chains('close', name); if (game && near && [...new Set(game)].sort().join() !== [...new Set(near)].sort().join()) odd.push(name); } expect(odd).toEqual([]);
  });
});
