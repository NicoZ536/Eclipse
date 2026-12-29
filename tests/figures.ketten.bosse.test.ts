/**
 * Stoff und Haar der Bosse, Wärter, Hauptleute und Zwischengegner hängen wirklich an ihren Ketten. Beim Umwandeln ging die Bindung einmal verloren: Die Ketten rechneten,
 * bewegten aber keinen Punkt. Nachgetragen wird sie mit `hang` in tools/modelle/nachbesserungen.mjs, nachgezählt mit `node tools/modelle/ketten.mjs <kennung …>`.
 */
import './packs.all';
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import { BOSS_IDS, MIDBOSS_IDS, MINI_BOSS_IDS } from '../src/contracts/ids';
import { figureModel } from '../src/render/figures';
import { MODELS } from '../src/render/figures/models';
import { hungOn } from '../tools/modelle/behangen';

const IDS = [...new Set([...BOSS_IDS, ...MINI_BOSS_IDS, ...MIDBOSS_IDS, 'chain_father', 'chain_daughter', 'npc_arnulf', 'mirror_image', 'twin_image'])].filter((id) => id in MODELS);
/** Bahnen nebeneinander heißen gleich bis auf den letzten Buchstaben oder die letzte Zahl */
const stem = (name: string) => name.replace(/_$/, '').slice(0, -1);
const groupsOf = (all: { name: string; area: number; tip: number }[]) => { const out = new Map<string, { area: number; tip: number }>(); for (const c of all) { const many = all.filter((o) => stem(o.name) === stem(c.name)).length > 1, key = many ? stem(c.name) : c.name, g = out.get(key) ?? { area: 0, tip: 0 }; g.area += c.area * 1e4; g.tip += c.tip * 1e4; out.set(key, g); } return [...out]; };
/** So viel Fläche (cm²) hängt mindestens an einer Gruppe, sonst wäre es nur ein Rest am Rand */ const LEAST = 60;

/** Ketten des bisherigen Modells, für die es an der neuen Vorlage kein Stück Stoff gibt. Ohne Fläche rechnet das Spiel sie nicht mit (anim/worn.ts). */
const NOTHING: Record<string, Record<string, string>> = {
  archive_warden: { cape: 'kein Umhang, die Robe reicht bis an die Schultern', stola: 'Die Stola ist mit der Robe ein Stück und schwingt an deren Bahnen' },
  ash_tyrant: { kette: 'keine Gürtelkette' },
  belfry_warden: { rock: 'Beinplatten aus Metall statt Rock' },
  cap_watcher: { zopf: 'Haar ganz unter der Kapuze' },
  chain_marshal: { cape: 'Der kurze Kragen liegt fest auf den Schultern und geht mit den Armen' },
  chain_master: { cape: 'Sonnenscheibe auf dem Rücken statt Umhang' },
  councilman: { aermel: 'Pelzstulpen sitzen eng am Handgelenk' },
  drowned_oracle: { stole: 'keine Stola, das Kleid ist vorn geschlossen' }, mirror_image: { stole: 'wie beim Orakel' },
  eclipse_heart: { bahn: 'Kleid aus einem Stück, keine zweite Lage', schleier: 'keine Schleier an den Armen' },
  fallen_guardian: { cape: 'Rückenpanzer ohne Umhang' },
  fleet_captain: { segel: 'Die Schultern des Mantels liegen an, es gibt kein zweites Segel', zopf: 'Haar bis zum Kinn, kein Zopf', kette: 'keine Kette' },
  fog_ringer: { umhang: 'kurze Pelerine liegt auf den Schultern' },
  forge_warden: { zopf: 'kurzes Haar unter dem Helm' },
  light_keeper: { mantel: 'Kleid aus einem Stück, kein Mantel darüber', tuch: 'kein Schleier' },
  lodge_warden: { schweif: 'Das Fell endet am Rücken, einen Schweif hat die Vorlage nicht' },
  mill_warden: { sack: 'Der Beutel sitzt fest am Gürtel', geld: 'Der Geldbeutel sitzt fest am Gürtel' },
  raven_hunter: { cape: 'Kapuze und Federkragen liegen fest an' },
  snow_warden: { schal: 'kein Schal, dort liegt Schnee' },
  wall_captain: { cape: 'Rüstung ohne Umhang', wimpel: 'Speer ohne Wimpel' },
  hollow_stag: { moss: 'Vom Geweih hängt kein Moos' },
  npc_arnulf: { fessel: 'Als Bewohner ist er frei, die Kette ist fort' },
};

describe('Ketten der Bosse', () => {
  it('erfasst alle Bosse, Wärter, Hauptleute und Zwischengegner', () => { expect(IDS.length).toBeGreaterThan(42); for (const id of Object.keys(NOTHING)) expect(IDS, id).toContain(id); });
  it.each(IDS)('%s: An jeder Kette hängt Stoff oder Haar', (id) => {
    const without = NOTHING[id] ?? {}, bare = groupsOf(hungOn(id)).filter(([, g]) => g.area < LEAST).map(([name]) => name);
    expect(bare.sort(), `${id}: Ketten ohne Netz`).toEqual(Object.keys(without).sort());
  });
  it.each(IDS)('%s: Die Spitzen tragen mit, und das Skelett bleibt klein', (id) => {
    // Hinge alles nur am ersten Glied, bewegte sich das Stück starr wie ein Brett
        expect(groupsOf(hungOn(id)).filter(([, g]) => g.area >= LEAST && g.tip < g.area * 0.03).map(([name]) => name)).toEqual([]);
    expect(figureModel(id, null, 1).rig.names.length).toBeLessThan(128);
  });
});
