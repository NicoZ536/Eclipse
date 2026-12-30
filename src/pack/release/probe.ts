/** Probe eines Inhalts am echten Spiel: Verweise prüfen, Karten vergleichen, mit jeder Klasse eine Weile spielen. Benutzt von `npm run editor:einspielen` und vom Spielserver vor jeder Fassung. */
import '../../sim/content';
import '../../sim/world/generator';
import '../../data/npcs';
import '../../data/quests/moments';
import { EXPEDITION_REGIONS, type ClassId } from '../../contracts/ids';
import type { LevelMap, MapSpec, PlayerInput } from '../../contracts/sim';
import { BTN } from '../../contracts/sim';
import { newCharacter, newProfile } from '../../meta/profile';
import { buildSetup } from '../../meta/setup';
import * as registry from '../../sim/registry';
import { World, emptyInput } from '../../sim/World';
import { makeLevel, setTouch } from '../../sim/world/maker';
import { fill, takeBack } from '../live';
import { checkProject } from '../scripting/links';
import type { Finding, SimHost } from '../section';
import { simAppliers, useRules } from './rules';

export const spec = (regionId: MapSpec['regionId'], seed: number): MapSpec => ({ regionId, seed, difficulty: 'wanderer', buildings: { smithy: 2, archive: 2, sanctuary: 2, market: 2, training: 2, portal: 2 } });
/** Karten für den Vergleich: die Zuflucht und jedes Gebiet mit einem Startwert */ const SPECS = [spec('hub', 7), ...EXPEDITION_REGIONS.map((r) => spec(r, 5))];
const print = (m: LevelMap) => JSON.stringify(m, (_k, v: unknown) => (v instanceof Uint8Array ? [...v].join('') : v));
/** Karten des unveränderten Spiels: Von ihnen zählt nur eine kurze Summe, sonst lägen zwanzig Karten als Text im Speicher. */ let plain: number[] | null = null;
/** FNV-1a über den Text der Karte */ const mark = (s: string) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return h ^ s.length; };

/** Abschnitte der Geschichte: Sie legen Gebiete, Aufträge und Bewohner erst an */ const STORY = ['regions', 'quests', 'dialogue', 'campaign'];

export interface ProbeSection { id: string; title: string; data: object }
export interface Probe { findings: Finding[]; maps: string[] }
export interface ProbeOptions { /** Schritte je Gebiet mit einem Helden darin; 0 = nur kurz ohne Spieler */ play?: number; /** nach jedem Teilschritt, für die Fortschrittsanzeige */ tick?(done: number, of: number): void; /** Uhr (ms) für die Messung der Rechenzeit; ohne sie wird nicht gemessen */ now?(): number }
/** So viele ms darf ein Schritt der Welt im Mittel höchstens dauern: Sechzig davon je Sekunde teilen sich alle Missionen des Servers. */ const SLOW = { warn: 4, error: 12 };

/** Eingaben eines Prüflings: läuft umher und benutzt der Reihe nach alles. Nur aus dem Schritt gerechnet, damit die Probe jedes Mal gleich ausfällt. */
function drive(n: number, x: number, z: number): PlayerInput {
  const turn = Math.floor(n / 50), a = turn * 2.4, on = (every: number, at: number) => n % every === at, mx = Math.cos(a), mz = Math.sin(a);
  return { ...emptyInput(), seq: n + 1, mx, mz, aimX: x + mx * 4, aimZ: z + mz * 4, buttons: (n % 20 < 3 ? BTN.attack : 0) | (on(90, 40) ? BTN.dodge : 0) | (on(120, 60) ? BTN.a1 : 0) | (on(130, 70) ? BTN.a2 : 0) | (on(140, 80) ? BTN.a3 : 0) | (on(150, 90) ? BTN.a4 : 0) | (on(300, 200) ? BTN.ult : 0) | (on(170, 100) ? BTN.heavy : 0) | (on(60, 30) ? BTN.interact : 0) | (on(400, 250) ? BTN.special : 0) };
}

/** Wendet die Regeln an, vergleicht Karten mit dem unveränderten Spiel und nimmt alles wieder zurück. Abschnitte ohne Regeln zählen nur bei den Verweisen. */
export function probeSections(sections: readonly ProbeSection[], o: ProbeOptions = {}): Probe {
  const findings: Finding[] = [], maps: string[] = [], sim = sections.filter((s) => simAppliers.has(s.id)), refs = () => checkProject(Object.fromEntries(sections.map((s) => [s.id, s.data]))).map((f) => ({ ...f, section: 'scripts' }));
  if (!sim.length) return { findings: refs(), maps }; takeBack(); // was hier sonst gilt, verfälschte den Vergleich
  const host: SimHost = { registry }, blame = (e: unknown, id: string) => findings.push({ level: 'error', section: id, text: `Abschnitt „${sections.find((s) => s.id === id)?.title ?? id}“ lässt sich nicht anwenden: ${e instanceof Error ? e.message : e}` });
  // Erst alle prüfen: `verify` soll die ursprünglichen Register sehen, nicht die schon veränderten.
  // Blaupausen dürfen eigene Gebiete, Aufträge und Gespräche nennen: Für ihre Prüfung liegt die Geschichte schon darunter.
  const tale = sim.filter((s) => STORY.includes(s.id)), base = tale.length ? fill<SimHost>(host, tale.map((s) => [simAppliers.get(s.id)!, s.data as never] as const), () => { /* meldet unten die eigentliche Probe */ }) : null, bare = () => { for (const s of tale) base?.set(s.id, simAppliers.get(s.id)!.shape.empty()); }; bare();
  for (const s of sim) { const told = s.id === 'scripts' && base; if (told) for (const q of tale) base.set(q.id, q.data); try { findings.push(...(simAppliers.get(s.id)!.verify?.(s.data as never, host) ?? []).map((f) => ({ level: f.level, section: s.id, text: `${s.title}: ${f.text}` }))); } catch (e) { blame(e, s.id); } finally { if (told) bare(); } }
  findings.push(...refs());
  // Mit kaputten Verweisen sagen Karten nichts aus: gleich melden, statt lange zu rechnen.
  if (findings.some((f) => f.level === 'error')) return { findings, maps }; setTouch(null); /** eigene Gebiete, im gebauten Spiel gibt es sie nicht */ const own = Object.keys((sections.find((s) => s.id === 'regions')?.data as { own?: object } | undefined)?.own ?? {}).map((r) => spec(r as MapSpec['regionId'], 5)), steps = (SPECS.length + own.length) * 2; let done = 0; const tick = () => o.tick?.(++done, steps), before = (plain ??= SPECS.map((s) => mark(print(makeLevel(s)))));
  const pack = fill<SimHost>(host, sim.map((s) => [simAppliers.get(s.id)!, s.data as never] as const), blame); setTouch((map, sp) => pack.map(map, sp)); if (findings.some((f) => f.level === 'error')) { undo(); return { findings, maps }; }
  function undo() { setTouch(null); for (const s of sim) pack.set(s.id, simAppliers.get(s.id)!.shape.empty()); useRules(null); }
  try {
    const classes = registry.Classes.all().map((c) => c.id as ClassId); let spent = 0, ran = 0;
    [...SPECS, ...own].forEach((s, i) => {
      let one: number, map: LevelMap; try { map = makeLevel(s); one = mark(print(map)); } catch (e) { findings.push({ level: 'error', text: `Die Karte „${s.regionId}“ entsteht nicht mehr: ${e instanceof Error ? e.message : e}` }); tick(); tick(); return; }
      /* unverändert heißt schon zweimal gleich gerechnet */ if (one !== before[i] && one !== mark(print(makeLevel(s)))) findings.push({ level: 'error', text: `Die Karte „${s.regionId}“ kommt jedes Mal anders heraus. Gruppen liefen auseinander.` }); if (one !== before[i]) maps.push(s.regionId); tick();
      const cls = classes[i % classes.length]!; let n = 0;
      try {
        const w = new World(s, map); let me = 0; if (o.play) { const p = newProfile(), c = newCharacter('Probe', cls); p.characters.push(c); p.activeCharacter = c.id; me = w.addPlayer(buildSetup(p, c)).id; } pack.enter(w); pack.enter(null); const from = o.now?.() ?? 0;
        for (const most = o.play || 30; n < most; n++) { const a = me ? w.actor(me) : undefined; if (a) { if (![a.x, a.z, a.hp].every(Number.isFinite)) throw new Error('Der Held hat keinen gültigen Ort oder keine gültigen Werte mehr'); w.inputs.set(me, drive(n, a.x, a.z)); } w.step(); w.drain(); }
        if (o.now && s.regionId !== 'hub') { spent += o.now() - from; ran += n; }
      } catch (e) { findings.push({ level: 'error', text: `Im Gebiet „${s.regionId}“ hält die Welt nach ${(n / 60).toFixed(1).replace('.', ',')} s an${o.play ? ` (Klasse ${registry.Classes.find(cls)?.name ?? cls})` : ''}: ${e instanceof Error ? e.message : e}` }); }
      tick();
    });
    const each = ran ? spent / ran : 0; if (each > SLOW.warn) findings.push({ level: each > SLOW.error ? 'error' : 'warn', text: `Ein Schritt der Welt dauert im Mittel ${each.toFixed(1).replace('.', ',')} ms. ${each > SLOW.error ? 'Der Spielserver käme nicht mehr mit.' : 'Das ist viel: In der Gruppe kann es ruckeln.'} Weniger Figuren oder einfachere Abläufe helfen.` });
  } finally { undo(); }
  return { findings, maps };
}
