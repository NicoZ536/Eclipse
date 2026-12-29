/**
 * Angriffe der großen Etappenbosse: Wenzel und Osric (Unterstadt), Sönke, Gesche, Harm, Runa (Nebelmeer), Frauke und Arnulf (Himmelskette).
 * Ausholen zeigt der eigene Stoff an der Figur, der Schwung geht durch die wahre Trefferfläche. Den Aufprall benannter Ereignisse zeichnen under.ts, sea.ts, chain.ts.
 */
import { SPR } from '../types';
import { bits, cloud, drops, EISEN, fire, flakes, GRUS, HOLZ, peal, rift, shreds, sparks, stain, STAUB, STEIN, surge, upheave, type Tone } from './doors';
import { glint } from './frost';
import { beats, both, brace, clink, closing, downArc, flash, fwd, GOLD, hurl, inhale, poke, resound, rush, scrape, shed, shout, smash, strew, sweep, swirl, tip, weigh, when, whirl, type CastFx, type Cx, type Stuff } from './bossCraft';
import { GISCHT, mist, MUSCHEL, NEBEL, splash, TANG } from './sea';
import { PAPIER } from './under';
import { rnd, tall, TAU } from './util';

const sin = Math.sin, cos = Math.cos, GLUT = '#ff7a24';
export const PUTZ: Tone = ['#d8cdb8', '#7a6e60'], SAMT: Tone = ['#8c3440', '#3a1218'], TAU_: Tone = ['#cdb183', '#5f4a2c'], BLEI: Tone = ['#8b8f9c', '#34343f'];
/** Zettel lösen sich von ihm */
const papers = (c: Cx, w: number, u0 = 0.1, u1 = 0.95, gap = 0.12, size = 0.24) => beats(c, w, u0, u1, gap, (b, i) => { const q = i * 2.3; flakes(c.k, b.x + sin(q) * 0.6, b.z + cos(q) * 0.6, 1, size, PAPIER, { y: tall(b) * 0.6, dir: q, speed: 2.2, up: 4 }); });
const plaster = strew('bits', PUTZ, 0.18, STAUB), sheets = strew('flakes', PAPIER, 0.26, STAUB);

// ------------------------------------------------------------ Wenzel
const CRIER: Record<string, CastFx> = {
  wz_bell: { windup: (c, w) => { resound(c, w); brace(c, w * 0.35, STAUB); flash(c, w, GOLD); }, active: (c, t) => { sweep(5.2, 2.3, 'gold', 'dust', sheets, '#a8946a', 2)(c, t); const p = tip(c.st, c.a); peal(c.k, c.a.x, p.y, c.a.z, 4.4, 2); } },
  wz_staff: { windup: (c, w) => { brace(c, w * 0.25, STAUB); papers(c, w, 0.3, 0.9, 0.16); flash(c, w); }, active: poke(5.8, 2, '#f0e2c4', sheets) },
  wz_shout: { windup: (c, w) => { inhale(c, w, STAUB); resound(c, w, GOLD, 0.4, 0.13); }, active: (c) => { shout(c, 7.4, 0.45, GOLD, 4); flakes(c.k, c.a.x, c.a.z, 6, 0.26, PAPIER, { y: 1.8, dir: c.aim, spread: 0.4, speed: 9, up: 2 }); c.k.ctx.kick(c.aim, 0.14); } },
  wz_toll: { windup: (c, w) => { closing(c, w, 6, GOLD); resound(c, w, GOLD, 0.05, 0.12); flash(c, w, GOLD); }, active: (c) => { const p = tip(c.st, c.a); peal(c.k, c.a.x, p.y, c.a.z, 5, 3); glint(c.k, p.x, p.y, p.z, 2, '#fff2c8'); c.k.ctx.shake(c.a.x, c.a.z, 0.18); } },
  wz_plaster: { windup: (c, w) => { resound(c, w, GOLD, 0.05, 0.12); beats(c, w, 0.15, 0.95, 0.08, (b, i) => { const q = i * 2.4, r = 2 + (i % 4); bits(c.k, b.x + sin(q) * r, b.z + cos(q) * r, 1, 0.12, PUTZ, { y: 6, speed: 0.2, up: 0 }); }); }, active: (c) => { cloud(c.k, c.a.x, c.a.z, 10, 0.9, PUTZ, { y: 5, r: 4, speed: 0.6, up: -1 }); bits(c.k, c.a.x, c.a.z, 14, 0.16, PUTZ, { y: 6, r: 4, speed: 0.4, up: 0 }); c.k.ctx.shake(c.a.x, c.a.z, 0.22); } },
  wz_gather: { windup: (c, w) => { inhale(c, w, STAUB); closing(c, w, 7, GOLD); }, active: (c) => { shout(c, 6, 3.1, GOLD, 3); papers(c, 0.6, 0, 1, 0.05); } },
  /** sechs Sekunden Lesung: Mit jedem Satz geht ein Ring ab, Blatt um Blatt fällt */
  wz_proclaim: { windup: (c, w) => { inhale(c, w, STAUB); papers(c, w, 0, 0.95, 0.07, 0.32); closing(c, w, 9, GOLD); }, active: (c, t) => c.st.beats(c.on, c.t, c.t + t, 0.55, (b, i) => { const h = c.st.socket(b, 'head'); c.k.emit({ sprite: SPR.ring, n: 1, x: h.x, y: h.y, z: h.z, life: 0.5, size: 0.7, grow: 4, color: GOLD, hdr: 1.2, alpha: 0.7, keep: true }); c.k.decal({ sprite: SPR.ring, x: b.x, z: b.z, r: 3.4 + (i % 3), color: GOLD, life: 0.5, from: 0.3, form: 0, alpha: 0.6 }); flakes(c.k, b.x, b.z, 2, 0.3, PAPIER, { y: tall(b) * 0.7, speed: 3, up: 3 }); }) },
};
// ------------------------------------------------------------ Osric
/** Akten und Siegel: Er ist Amtsperson, kein Zauberer */
const files = both(sheets, (c, x, z, q, i) => { if (i % 3 === 0) flakes(c.k, x, z, 1, 0.12, SAMT, { dir: q, speed: 5 }); });
const COUNCIL: Record<string, CastFx> = {
  os_gavel: { windup: (c, w) => { brace(c, w * 0.3, STAUB, 6); papers(c, w, 0.4, 0.9, 0.12); downArc(c, w, 4.7, 'gold'); flash(c, w, GOLD); }, active: smash(2.6, 2.8, 'dust') },
  os_keys: { windup: (c, w) => { clink(c, w, 0.05, 0.92, 0.09); brace(c, w * 0.4, STAUB); flash(c, w, GOLD); }, active: (c, t) => { sweep(6, 2.5, 'brass', 'dust', both(sheets, (q, x, z, d, i) => { if (i % 2) sparks(q.k, x, 0.8, z, 3, 6, { dir: d }); }), '#8a7a58')(c, t); } },
  os_decree: { windup: (c, w) => { papers(c, w, 0, 0.95, 0.06, 0.3); flash(c, w, '#fff2d0'); }, active: (c) => { hurl(c, PAPIER, 1.8); flakes(c.k, c.a.x, c.a.z, 8, 0.32, PAPIER, { y: 1.7, dir: c.aim, spread: 0.7, speed: 8, up: 3 }); } },
  os_locks: { windup: (c, w) => { clink(c, w, 0, 0.95, 0.07, 3); closing(c, w, 5.5, GOLD); }, active: (c) => { hurl(c, EISEN, 2); sparks(c.k, c.a.x, tall(c.a) * 0.8, c.a.z, 12, 6); c.k.ctx.shake(c.a.x, c.a.z, 0.16); } },
  /** „Ruhe im Saal!“: drei Schläge mit dem Hammer, danach hängt der Staub still in der Luft */
  os_hush: { windup: (c, w) => { for (const u of [0.3, 0.58, 0.86]) when(c, w * u, (b) => { const p = fwd(b, b.facing, 1.5); sparks(c.k, p.x, 0.4, p.z, 6, 5); bits(c.k, p.x, p.z, 5, 0.16, HOLZ); peal(c.k, p.x, 0.8, p.z, 2.4 + u * 3, 1); c.k.ctx.shake(p.x, p.z, 0.1 + u * 0.12); }); }, active: (c, t) => { c.f.add({ form: 'wave', x: c.a.x, z: c.a.z, w: 7, life: 0.6, pal: 'gold', over: true }); weigh(c, 0.05); c.st.beats(c.on, c.t + 0.2, c.t + t, 0.4, (b, i) => { const q = i * 2.4; c.k.emit({ sprite: SPR.ash, n: 5, x: b.x + sin(q) * 2.6, y: 1.8, z: b.z + cos(q) * 2.6, r: 1.6, speed: 0.05, up: [-0.3, 0], life: [0.9, 1.4], size: [0.1, 0.2], color: PUTZ[0], color2: PUTZ[1] }); }); } },
  os_crowd: { windup: (c, w) => { inhale(c, w, STAUB); beats(c, w, 0.2, 0.96, 0.24, (b, i) => { const q = b.facing + Math.PI + (i % 3 - 1) * 0.5, p = fwd(b, q, 3.4); cloud(c.k, p.x, p.z, 3, 0.9, STAUB, { dir: q + Math.PI, speed: 3 }); shreds(c.k, p.x, p.z, 2, 0.24, HOLZ, { y: 1, dir: q + Math.PI, speed: 4 }); c.k.ctx.shake(b.x, b.z, 0.06 + i * 0.025); }); }, active: (c) => { shout(c, 7, 3.1, GOLD, 3); c.k.ctx.shake(c.a.x, c.a.z, 0.4); c.k.ctx.kick(c.aim, 0.2); } },
  os_witness: { windup: (c, w) => { papers(c, w); inhale(c, w, STAUB); closing(c, w, 6, GOLD); }, active: (c) => { shout(c, 5.4, 3.1, GOLD, 2); files(c, c.a.x, c.a.z, c.aim, 0); } },
  /** er schließt sich ein: siebzehn Sekunden nur ab und zu ein Schlüsselklirren */
  os_shut: { windup: (c, w) => { clink(c, w, 0, 0.98, 0.7, 4); beats(c, w, 0.02, 0.98, 1.4, (b) => cloud(c.k, b.x, b.z, 3, 0.7, STAUB, { r: 1 })); }, active: (c) => { upheave(c.st, 'plank', c.a.x, c.a.z, 1.8, 8, 0.9, 1); cloud(c.k, c.a.x, c.a.z, 10, 1.1, STAUB, { speed: 5 }); } },
};
// ------------------------------------------------------------ Sönke
const wet: Stuff = strew('drops', ['#d9ecec', '#5f8f9c'], 0.26, GISCHT, 3), leads = both(wet, (c, x, z, q, i) => { if (i % 2) bits(c.k, x, z, 1, 0.18, BLEI, { dir: q, speed: 6 }); });
const drip = (c: Cx, w: number, gap = 0.09) => beats(c, w, 0.05, 0.95, gap, (b) => { const p = tip(c.st, b); drops(c.k, p.x, p.z, 2, 0.16, { y: p.y, speed: 0.6, up: 0.4 }); });
const NETS: Record<string, CastFx> = {
  nm_hook: { windup: (c, w) => { drip(c, w); brace(c, w * 0.3, GISCHT); flash(c, w); }, active: poke(5.4, 1.7, '#d6ecea', wet, '#2d5f68') },
  nm_swing: { windup: (c, w) => { whirl(c, w, 2.4, 'water', (b, x, z, q, y) => { drops(c.k, x, z, 2, 0.18, { y, dir: q, speed: 5, up: 1 }); void b; }); flash(c, w); }, active: sweep(5.1, 2.9, 'water', 'dust', leads, '#4a7f88') },
  nm_net: { windup: (c, w) => whirl(c, w, 2.8, 'linen', (b, x, z, q, y) => { drops(c.k, x, z, 1, 0.18, { y, dir: q, speed: 5, up: 1 }); shreds(c.k, x, z, 1, 0.18, TAU_, { y, dir: q, speed: 4, up: 1 }); void b; }), active: (c) => { hurl(c, GISCHT, 2.2); drops(c.k, c.a.x, c.a.z, 12, 0.24, { y: 2.2, dir: c.aim, speed: 8, up: 4 }); } },
  nm_drag: { windup: (c, w) => { scrape(GISCHT)(c, w); drip(c, w); }, active: rush('water', wet, (c, x, z) => { splash(c.k, x, z, 16, 1.2, 0.8); surge(c.st, x, z, 0.9, 7, 1.4, 4.4, 'water', 0.5, c.aim, 2.8); }, '#2d5f68') },
  nm_rows: { windup: (c, w) => { closing(c, w, 7, '#d6ecea'); for (const u of [0.3, 0.6, 0.88]) when(c, w * u, (b) => { const p = fwd(b, b.facing, 1.2); splash(c.k, p.x, p.z, 7, 0.7); flakes(c.k, p.x, p.z, 3, 0.16, TANG, { up: 5 }); c.k.ctx.shake(b.x, b.z, 0.1); }); }, active: (c) => { surge(c.st, c.a.x, c.a.z, 1.2, 10, 1.3, 6, 'water', 0.55); c.f.add({ form: 'wave', x: c.a.x, z: c.a.z, w: 5.4, life: 0.5, pal: 'water', over: true }); flakes(c.k, c.a.x, c.a.z, 8, 0.2, TANG, { up: 6 }); c.k.ctx.shake(c.a.x, c.a.z, 0.3); } },
};
// ------------------------------------------------------------ Gesche
const foggy: Stuff = strew('flakes', MUSCHEL, 0.18, NEBEL), swathe = (c: Cx, w: number, R: number) => swirl(c, w, R, (b, x, z, q) => { cloud(c.k, x, z, 1, 1.1, NEBEL, { dir: q, speed: 3, life: 0.9 }); void b; }, 0.1);
const RINGER: Record<string, CastFx> = {
  fr_swing: { windup: (c, w) => { resound(c, w); brace(c, w * 0.35, NEBEL); flash(c, w, GOLD); }, active: (c, t) => { sweep(5.2, 2.4, 'brass', 'smoke', foggy, '#a08a70')(c, t); peal(c.k, c.a.x, 1.4, c.a.z, 4, 1); } },
  fr_drop: { windup: (c, w) => { resound(c, w, GOLD, 0.1, 0.13); brace(c, w * 0.3, NEBEL, 6); downArc(c, w, 4.6, 'brass'); flash(c, w, GOLD); }, active: smash(2.5, 2.8, 'brass') },
  fr_rings: { windup: (c, w) => { closing(c, w, 6, GOLD, 3); swathe(c, w, 3.4); flash(c, w, GOLD); }, active: (c) => { const y = tall(c.a); glint(c.k, c.a.x, y, c.a.z, 2.2, '#fff2c8'); cloud(c.k, c.a.x, c.a.z, 8, 1, NEBEL, { speed: 5 }); c.k.ctx.shake(c.a.x, c.a.z, 0.18); } },
  fr_notes: { windup: (c, w) => { resound(c, w, '#fff0c0', 0.05, 0.1); swathe(c, w, 2.4); flash(c, w, '#fff0c0'); }, active: (c) => { shout(c, 5, 0.6, GOLD, 3); c.k.ctx.kick(c.aim, 0.1); } },
  /** 2,8 s: Der Nebel zieht sich auf sie zusammen, der Boden summt immer stärker */
  fr_toll: { windup: (c, w) => { swathe(c, w, 6); closing(c, w, 8, GOLD, 5); beats(c, w, 0.2, 0.97, 0.2, (b, i) => { const q = i * 2.4, r = rnd(1, 3.4); bits(c.k, b.x + sin(q) * r, b.z + cos(q) * r, 1 + Math.floor(i / 4), 0.1, MUSCHEL, { speed: 0.3, up: 1.5 + i * 0.2 }); c.k.ctx.shake(b.x, b.z, 0.02 + i * 0.012); }); flash(c, w, '#fff2c8'); }, active: (c) => { c.f.add({ form: 'wave', x: c.a.x, z: c.a.z, w: 9, life: 0.6, pal: 'brass', over: true }); cloud(c.k, c.a.x, c.a.z, 16, 1.4, NEBEL, { speed: 9, r: 1.2 }); surge(c.st, c.a.x, c.a.z, 1.6, 12, 1.2, 8, 'snow', 0.6); weigh(c, 0.09); c.k.ctx.shock(c.a.x, c.a.z, 0.6); } },
  fr_echo: { windup: (c, w) => { resound(c, w, '#cfe8ea', 0.05, 0.12); closing(c, w, 7, '#cfe8ea'); }, active: (c) => { for (let i = 0; i < 3; i++) when(c, i * 0.06, (b) => peal(c.k, b.x, 1.6, b.z, 3 + i * 1.6, 1, '#cfe8ea')); bits(c.k, c.a.x, c.a.z, 10, 0.16, STEIN, { y: 5, r: 3, speed: 0.4, up: 0 }); } },
};
// ------------------------------------------------------------ Harm
const chips: Stuff = strew('shreds', HOLZ, 0.32, GISCHT), hull = both(chips, (c, x, z, q, i) => { if (i % 3 === 0) drops(c.k, x, z, 2, 0.22, { dir: q, speed: 5 }); });
const BOSUN: Record<string, CastFx> = {
  wb_chop: { windup: (c, w) => { brace(c, w * 0.3, GISCHT, 6); shed(c, w, HOLZ); flash(c, w); }, active: sweep(5.3, 2.5, 'physical', 'dust', hull, '#5f4a2c') },
  wb_split: { windup: (c, w) => { brace(c, w * 0.25, GISCHT, 7); shed(c, w, HOLZ, 0.4, 0.9, 0.16); downArc(c, w, 5.4, 'physical'); flash(c, w); }, active: (c) => { smash(3, 2, 'dust')(c, 0); const { k, a, aim } = c; for (let i = 0; i < 6; i++) when(c, i * 0.022, () => { const s = i % 2 ? 0.7 : -0.7, p = fwd(a, aim, 1.2 + i * 0.85, s); k.forms.solid({ kind: 'plank', x: p.x, z: p.z, yaw: aim + (i % 2 ? 1.3 : -1.3), from: 0, tilt: -rnd(0.5, 0.9), s: 0.95, life: 0.9, rise: 0.07 }); }); } },
  wb_ram: { windup: scrape(GISCHT), active: rush('water', hull, (c, x, z) => { surge(c.st, x, z, 0.9, 7, 1.5, 4.4, 'water', 0.5, c.aim, 2.8); shreds(c.k, x, z, 12, 0.4, HOLZ, { dir: c.aim, spread: 0.9, speed: 8, up: 6 }); }, '#3f382f') },
  /** 1,7 s: Er reißt eine Planke aus dem Deck und hebt sie über den Kopf */
  wb_hail: { windup: (c, w) => { for (const u of [0.18, 0.36]) when(c, w * u, (b) => { const p = fwd(b, b.facing, 0.9); upheave(c.st, 'plank', p.x, p.z, 0.7, 4, 0.8, 0.8); shreds(c.k, p.x, p.z, 6, 0.3, HOLZ, { up: 6 }); c.k.ctx.shake(p.x, p.z, 0.16); }); shed(c, w, HOLZ, 0.5, 0.95, 0.16); inhale(c, w, STAUB, 0.5); flash(c, w); }, active: (c) => { hurl(c, HOLZ, 2.4); shout(c, 9, 0.85, '#e6cda0', 3); shreds(c.k, c.a.x, c.a.z, 14, 0.36, HOLZ, { y: 2, dir: c.aim, spread: 0.8, speed: 11, up: 3 }); weigh(c, 0.05); c.k.ctx.shake(c.a.x, c.a.z, 0.3); } },
  wb_masts: { windup: (c, w) => { inhale(c, w, GISCHT); beats(c, w, 0.1, 0.95, 0.12, (b, i) => { const q = i * 2.4; shreds(c.k, b.x + sin(q) * 3.4, b.z + cos(q) * 3.4, 1, 0.2, HOLZ, { y: 6, speed: 0.4, up: 0 }); }); }, active: (c) => { shout(c, 7, 3.1, '#e6cda0', 3); shreds(c.k, c.a.x, c.a.z, 12, 0.3, HOLZ, { y: 6, r: 4, speed: 0.6, up: 0 }); c.k.ctx.shake(c.a.x, c.a.z, 0.35); } },
  wb_crew: { windup: (c, w) => { inhale(c, w, NEBEL); closing(c, w, 7, '#cfe8ea'); }, active: (c) => { shout(c, 6.4, 3.1, '#cfe8ea', 3); for (let i = 0; i < 6; i++) splash(c.k, c.a.x + sin(i * 1.05) * 3, c.a.z + cos(i * 1.05) * 3, 4, 0.7, 0.3); } },
};
// ------------------------------------------------------------ Runa
const keen: Stuff = both(strew('drops', ['#d9ecec', '#5f8f9c'], 0.22, NEBEL), (c, x, z, q, i) => { if (i % 3 === 0) sparks(c.k, x, 0.9, z, 2, 6, { dir: q }); });
/** Nebel kriecht aus ihrem Mantel */
const cloak = (c: Cx, w: number, R = 1.6) => swirl(c, w, R, (b, x, z, q) => { mist(c.k, x, z, 1, 0.2, 0.9); void b; void q; }, 0.12);
const point = (c: Cx, color: string) => { const p = tip(c.st, c.a); glint(c.k, p.x, p.y, p.z, 1.8, '#f4fbff'); c.k.lance(c.a.x, 1.6, c.a.z, c.aim, 5, 0.18, color, 0.24, 1.6); c.k.ctx.kick(c.aim, 0.12); };
const CAPTAIN: Record<string, CastFx> = {
  fc_saber: { windup: (c, w) => { cloak(c, w); clink(c, w, 0.45, 0.8, 0.12); flash(c, w); }, active: sweep(5.8, 2.3, 'physical', 'smoke', keen, '#7f979c') },
  fc_lunge: { windup: (c, w) => { brace(c, w * 0.3, NEBEL); brace(c, w * 0.62, NEBEL); cloak(c, w, 1.2); flash(c, w); }, active: (c, t) => { const s = fwd(c.a, c.aim, 0.6); cloud(c.k, c.a.x, c.a.z, 6, 0.9, NEBEL, { dir: c.aim + Math.PI, speed: 5 }); c.k.lance(s.x, 1.3, s.z, c.aim, 4.4, 0.3, '#e6f2f4', 0.24, 1.6); when(c, Math.max(0.02, t - 0.08), (b) => poke(5.4, 1.9, '#e6f2f4', keen, '#2d4650')({ ...c, a: b, aim: b.action?.aim ?? c.aim }, 0)); } },
  fc_salvo: { windup: (c, w) => { inhale(c, w, NEBEL); closing(c, w, 7, '#ffcf8a'); flash(c, w, '#ffcf8a'); }, active: (c) => { shout(c, 6, 1.4, '#ffcf8a', 3); point(c, '#ffe2b0'); } },
  fc_board: { windup: (c, w) => { cloak(c, w, 3); closing(c, w, 7, '#cfe8ea'); flash(c, w, '#cfe8ea'); }, active: (c) => { point(c, '#cfe8ea'); mist(c.k, c.a.x, c.a.z, 10, 2.4, 1.3); } },
  fc_tilt: { windup: (c, w) => { brace(c, w * 0.3, GISCHT, 7); beats(c, w, 0.2, 0.95, 0.1, (b, i) => { const q = i * 2.4; splash(c.k, b.x + sin(q) * 3, b.z + cos(q) * 3, 3, 0.5, 0.2); c.k.ctx.shake(b.x, b.z, 0.03 + i * 0.015); }); }, active: (c) => { upheave(c.st, 'plank', c.a.x, c.a.z, 1.8, 9, 0.9, 0.9); surge(c.st, c.a.x, c.a.z, 1.2, 10, 1.2, 6, 'water', 0.55); c.k.ctx.shake(c.a.x, c.a.z, 0.45); } },
  fc_crew: { windup: (c, w) => { cloak(c, w, 3.4); inhale(c, w, NEBEL); closing(c, w, 6, '#cfe8ea'); }, active: (c) => { shout(c, 6, 3.1, '#cfe8ea', 3); mist(c.k, c.a.x, c.a.z, 12, 3, 1.3); } },
  fc_fogstep: { windup: (c, w) => { swirl(c, w, 4.4, (b, x, z, q) => { cloud(c.k, x, z, 2, 1.1, NEBEL, { dir: q, speed: 5 }); void b; }); downArc(c, w, 4, 'smoke'); flash(c, w); }, active: smash(0, 3.6, 'smoke') },
};
// ------------------------------------------------------------ Frauke und Arnulf
const anvil: Stuff = both(strew('bits', GRUS, 0.16, GRUS, 1), (c, x, z, q) => sparks(c.k, x, 0.7, z, 3, 7, { dir: q })), glowHead = (c: Cx, w: number) => beats(c, w, 0.1, 0.95, 0.08, (b, i) => { const p = tip(c.st, b); c.k.emit({ sprite: SPR.glow, n: 1, ...p, life: 0.18, size: 0.55 + i * 0.03, color: GLUT, hdr: 1.9, keep: true }); if (i % 2) sparks(c.k, p.x, p.y, p.z, 2, 2.4); });
/** Kette straffen: Glieder springen in seiner Faust */
const chainPull = (c: Cx, w: number) => { for (const u of [0.25, 0.52, 0.8]) when(c, w * u, (b) => { const p = c.st.socket(b, 'hand'), x = p.x, y = p.y, z = p.z; sparks(c.k, x, y, z, 7, 5); flakes(c.k, x, z, 2, 0.16, EISEN, { y, speed: 3 }); brace(c, 0, GRUS, 3); c.k.ctx.shake(b.x, b.z, 0.08); }); };
const yank: CastFx['active'] = (c) => { sparks(c.k, c.a.x, 1.4, c.a.z, 18, 9); surge(c.st, c.a.x, c.a.z, 1, 9, 1, 5, 'grit', 0.45); for (let i = 0; i < 4; i++) { const p = fwd(c.a, c.aim, 1.4 + i * 0.8); c.k.forms.solid({ kind: 'link', x: p.x, z: p.z, y: 0.9, yaw: c.aim + (i % 2) * 1.57, s: 0.34, life: 0.5, rise: 0.06 }); } shout(c, 5, 3.1, '#ffc98a', 2); weigh(c, 0.05); c.k.ctx.shake(c.a.x, c.a.z, 0.4); };
const SMITHS: Record<string, CastFx> = {
  wk_swing: { windup: (c, w) => { glowHead(c, w); brace(c, w * 0.35, GRUS); flash(c, w, '#ffd36a'); }, active: sweep(3.6, 2.3, 'physical', 'grit', anvil, '#3f3947') },
  wk_strike: { windup: (c, w) => { glowHead(c, w); downArc(c, w, 3.9, 'fire'); flash(c, w, '#ffd36a'); }, active: smash(2.1, 2.1, 'grit') },
  wk_throw: { windup: (c, w) => { whirl(c, w, 1.8, 'physical', (b, x, z, q, y) => { sparks(c.k, x, y, z, 1, 3, { dir: q }); void b; }); flash(c, w, '#ffd36a'); }, active: (c) => { hurl(c, GRUS, 1.8); sparks(c.k, c.a.x, 1.8, c.a.z, 8, 7, { dir: c.aim }); } },
  wk_dash: { windup: scrape(GRUS), active: rush('grit', anvil, (c, x, z) => { surge(c.st, x, z, 0.8, 6, 1.1, 4, 'grit', 0.45, c.aim, 2.8); sparks(c.k, x, 0.4, z, 14, 8, { dir: c.aim }); }, '#1d181c') },
  wk_lanes: { windup: (c, w) => { glowHead(c, w); closing(c, w, 6, '#ffb45a'); chainPull(c, w); }, active: (c) => { sparks(c.k, c.a.x, 1.2, c.a.z, 18, 9); fire(c.k, c.a.x, 0.5, c.a.z, 6, 0.9, { r: 0.8 }); c.f.add({ form: 'wave', x: c.a.x, z: c.a.z, w: 4.6, life: 0.45, pal: 'fire', over: true }); c.k.ctx.shake(c.a.x, c.a.z, 0.22); } },
  wk_tug: { windup: chainPull, active: yank },
  ar_slam: { windup: (c, w) => { brace(c, w * 0.25, GRUS, 7); glowHead(c, w); downArc(c, w, 4.8, 'fire'); flash(c, w, '#ffd36a'); }, active: smash(2.5, 2.7, 'grit') },
  ar_sweep: { windup: (c, w) => { glowHead(c, w); brace(c, w * 0.4, GRUS, 6); flash(c, w, '#ffd36a'); }, active: sweep(5, 2.6, 'physical', 'grit', anvil, '#3f3947') },
  ar_rings: { windup: (c, w) => { closing(c, w, 7, '#ffb45a', 4); glowHead(c, w); downArc(c, w, 4.2, 'fire'); beats(c, w, 0.4, 0.95, 0.12, (b, i) => c.k.ctx.shake(b.x, b.z, 0.04 + i * 0.02)); }, active: (c) => { smash(0, 2.6, 'grit')(c, 0); peal(c.k, c.a.x, 1, c.a.z, 6, 2, '#ffc98a'); } },
  ar_whirl: { windup: (c, w) => { whirl(c, w, 3, 'rust', (b, x, z, q, y) => { sparks(c.k, x, y, z, 2, 4, { dir: q }); void b; }); brace(c, w * 0.5, GRUS, 6); }, active: (c, t) => { for (const u of [0.03, 0.48]) when(c, u, (b) => { c.f.add({ form: 'arc', x: b.x, y: 1.2, z: b.z, w: 6.3, life: 0.45, pal: 'rust', on: 'flat', dir: b.facing, a: -3, b: 3 }); c.k.ctx.shake(b.x, b.z, 0.22); weigh(c, 0.02); }); c.st.beats(c.on, c.t, c.t + t, 0.05, (b, i) => { const q = i * 0.95, p = fwd(b, q, 5.4); anvil(c, p.x, p.z, q + 1.5, i); if (i % 2 === 0) c.k.forms.solid({ kind: 'link', x: p.x, z: p.z, y: 1, yaw: q + 1.57, s: 0.36, life: 0.22, rise: 0.03 }); }); } },
  ar_ingots: { windup: (c, w) => { glowHead(c, w); beats(c, w, 0.2, 0.95, 0.1, (b) => { const p = tip(c.st, b); fire(c.k, p.x, p.y, p.z, 1, 0.6); }); flash(c, w, '#ffd36a'); }, active: (c) => { hurl(c, GRUS, 2.2); fire(c.k, c.a.x, 2.2, c.a.z, 5, 0.9, { dir: c.aim, speed: 4 }); sparks(c.k, c.a.x, 2.2, c.a.z, 14, 8, { dir: c.aim }); } },
  ar_tug: { windup: chainPull, active: yank },
};
export const CAST_A: Record<string, CastFx> = { ...CRIER, ...COUNCIL, ...NETS, ...RINGER, ...BOSUN, ...CAPTAIN, ...SMITHS };

/** Schlag am Boden, den die Simulation nur `slam` nennt: Hier bekommt er den Stoff dessen, der schlägt */
export const OWN_SLAM: Record<string, (c: Cx, x: number, z: number, r: number) => void> = {
  os_gavel: (c, x, z, r) => { rift(c.k, x, z, r, 2, 7); upheave(c.st, 'slab', x, z, r * 0.5, 8, 0.9, 1); bits(c.k, x, z, 12, 0.24, STEIN, { speed: 6, up: 6 }); flakes(c.k, x, z, 12, 0.3, PAPIER, { speed: 5, up: 8 }); cloud(c.k, x, z, 9, 1, STAUB, { speed: 5 }); peal(c.k, x, 0.8, z, r * 1.2, 1); c.k.ctx.shake(x, z, 0.4); },
  fr_drop: (c, x, z, r) => { rift(c.k, x, z, r, 2, 7); peal(c.k, x, 1, z, r * 1.5, 3); bits(c.k, x, z, 14, 0.22, STEIN, { speed: 6, up: 6 }); flakes(c.k, x, z, 8, 0.2, MUSCHEL, { speed: 5, up: 6 }); surge(c.st, x, z, r * 0.6, 9, 1.1, 4, 'snow', 0.45); c.k.ctx.shake(x, z, 0.42); },
  wb_split: (c, x, z) => { const { k, aim } = c; for (const o of [-1.4, 0, 1.4]) rift(k, x + sin(aim) * o, z + cos(aim) * o, 1.5, 2.2, 5, '#2a1a14'); shreds(k, x, z, 20, 0.5, HOLZ, { r: 1, speed: 7, up: 8 }); splash(k, x, z, 12, 0.9, 0.8); cloud(k, x, z, 7, 1, STAUB, { speed: 5 }); k.ctx.shake(x, z, 0.45); },
  fc_fogstep: (c, x, z, r) => { surge(c.st, x, z, r * 0.5, 12, 1.5, 5.5, 'snow', 0.5); mist(c.k, x, z, 12, r * 0.6, 1.4); splash(c.k, x, z, 14, 1, r * 0.4); for (let i = 0; i < 6; i++) { const q = (i / 6) * TAU; c.k.lance(x + sin(q) * 0.6, 0.8, z + cos(q) * 0.6, q, r * 0.85, 0.24, '#eaf4f6', 0.22, 1.5); } rift(c.k, x, z, r * 0.8, 1.6, 6, '#2d4650'); stain(c.k, x, z, r * 0.8, '#5f8f9c', 1.4, 0.35); c.k.ctx.shake(x, z, 0.4); },
};
