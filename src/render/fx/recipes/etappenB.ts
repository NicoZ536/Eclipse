/**
 * Angriffe der elf Hauptleute (Jagdbrett): Alma, Bodo, Selma, Hanno, Ottmar, Rurik, Tjark, Imke, Gerlind, Baldur, Veit.
 * Ausholen zeigt der eigene Stoff an der Figur, der Schwung geht durch die wahre Trefferfläche. Den Aufprall benannter Ereignisse zeichnet hunts.ts.
 */
import { SPR } from '../types';
import { bits, cloud, drops, EISEN, fire, flakes, HOLZ, peal, rift, SCHNEE, shreds, sparks, STAUB, STEIN, surge, type Tone } from './doors';
import { breath, glint, splinters } from './frost';
import { beats, both, brace, clink, closing, downArc, flash, flurry, fwd, GOLD, hop, hurl, inhale, poke, rush, scrape, shed, shout, smash, strew, sweep, swirl, tip, weigh, when, whirl, type CastFx, type Cx, type Stuff } from './bossCraft';
import { ASTE, GLAS, KAESE, LEDER, LEINEN, PELZ, PULVER, ROST, SAFT, smash as shatter, TUCH } from './hunts';
import { GISCHT, splash } from './sea';
import { tall } from './util';

const sin = Math.sin, cos = Math.cos;
const KORB: Tone = ASTE, WEIN: Tone = ['#8c3440', '#3a1218'];

// ------------------------------------------------------------ Alma
const soot: Stuff = both(strew('flakes', PULVER, 0.16, PULVER), (c, x, z, q, i) => { if (i % 2) sparks(c.k, x, 0.8, z, 3, 5, { dir: q }); });
/** Die Lunte brennt: Funken an der Spitze, ein Rauchfaden */
const lit = (c: Cx, w: number, n = 2) => beats(c, w, 0.05, 0.96, 0.07, (b, i) => { const p = tip(c.st, b); sparks(c.k, p.x, p.y, p.z, n + Math.floor(i / 4), 2.4); if (i % 3 === 0) c.k.emit({ sprite: SPR.smoke, n: 1, ...p, up: [0.8, 1.6], life: 0.6, size: 0.4, grow: 1.8, color: PULVER[0], color2: PULVER[1], alpha: 0.7, keep: true }); });
const POWDER: Record<string, CastFx> = {
  ap_poke: { windup: (c, w) => { lit(c, w); brace(c, w * 0.35, PULVER); flash(c, w, '#ffd36a'); }, active: (c, t) => { poke(4.4, 1.5, '#ffc070', soot)(c, t); const p = fwd(c.a, c.aim, 4.2); fire(c.k, p.x, 1.2, p.z, 7, 0.9, { speed: 2 }); sparks(c.k, p.x, 1.2, p.z, 14, 8, { dir: c.aim }); } },
  ap_barrel: { windup: (c, w) => { brace(c, w * 0.3, STAUB); lit(c, w); }, active: (c) => { hurl(c, STAUB, 1.6); c.k.ctx.shake(c.a.x, c.a.z, 0.1); } },
  ap_crackers: { windup: (c, w) => { lit(c, w, 3); flash(c, w, '#ffd36a'); }, active: (c) => { hurl(c, PULVER, 1.8); sparks(c.k, c.a.x, 1.8, c.a.z, 16, 8, { dir: c.aim, spread: 0.9 }); } },
  ap_fuse: { windup: (c, w) => { lit(c, w, 3); closing(c, w, 5, '#ffcf8a'); }, active: (c) => { sparks(c.k, c.a.x, 0.3, c.a.z, 14, 6); cloud(c.k, c.a.x, c.a.z, 5, 0.8, PULVER, { speed: 3 }); hurl(c, PULVER, 1); } },
  ap_hop: { windup: (c, w) => { lit(c, w, 4); for (const u of [0.3, 0.6, 0.85]) brace(c, w * u, PULVER, 4); }, active: hop(PULVER, 'soot') },
  ap_roll: { windup: (c, w) => { scrape(STAUB, 4)(c, w); lit(c, w); }, active: (c) => { const p = fwd(c.a, c.aim, 1.4); cloud(c.k, p.x, p.z, 8, 0.9, STAUB, { dir: c.aim, speed: 5 }); surge(c.st, p.x, p.z, 0.6, 4, 0.8, 3, 'dust', 0.35, c.aim, 1.6); c.k.ctx.kick(c.aim, 0.16); } },
};
// ------------------------------------------------------------ Bodo
const rust: Stuff = both(strew('flakes', ROST, 0.2, STAUB), (c, x, z, q, i) => { sparks(c.k, x, 0.7, z, 2, 6, { dir: q }); if (i % 3 === 0) c.k.forms.solid({ kind: 'ring', x, z, y: 0.7, yaw: q, tilt: 0.4, s: 1.1, life: 0.35, rise: 0.05 }); });
const chains = (c: Cx, w: number, R = 2.6) => whirl(c, w, R, 'rust', (b, x, z, q, y) => { sparks(c.k, x, y, z, 1, 3, { dir: q }); flakes(c.k, x, z, 1, 0.12, ROST, { y, dir: q, speed: 3, up: 1 }); void b; });
const CHAINER: Record<string, CastFx> = {
  kn_swing: { windup: (c, w) => { chains(c, w); brace(c, w * 0.4, STAUB, 6); flash(c, w); }, active: sweep(5.2, 2.8, 'rust', 'dust', rust, '#40241c') },
  kn_lash: { windup: (c, w) => { chains(c, w, 2.2); brace(c, w * 0.5, STAUB, 6); flash(c, w); }, active: (c, t) => { for (const u of [0.02, t * 0.5]) when(c, u, (b) => { c.f.add({ form: 'arc', x: b.x, y: b.y + b.scale * 1.15, z: b.z, w: 4.8, h: 4.8, life: 0.32, pal: 'rust', on: 'swing', dir: c.aim, a: -0.8, b: 2 }); const p = fwd(b, c.aim, 2.6); sparks(c.k, p.x, 0.3, p.z, 10, 8, { dir: c.aim }); c.k.ctx.shake(p.x, p.z, 0.18); weigh(c, 0.03); }); } },
  kn_shackle: { windup: (c, w) => { chains(c, w, 1.8); flash(c, w, GOLD); }, active: (c) => { hurl(c, ROST, 2.2); sparks(c.k, c.a.x, 2.2, c.a.z, 9, 7, { dir: c.aim }); } },
  kn_haul: { windup: (c, w) => { clink(c, w, 0, 0.95, 0.08, 3); for (const u of [0.35, 0.7]) brace(c, w * u, STAUB, 6); flash(c, w); }, active: (c) => { const p = fwd(c.a, c.aim, -0.7); cloud(c.k, p.x, p.z, 7, 0.9, STAUB, { dir: c.aim + Math.PI, speed: 4 }); c.k.ctx.kick(c.aim + Math.PI, 0.2); weigh(c, 0.05); } },
  kn_charge: { windup: (c, w) => { scrape(ROST, 7)(c, w); clink(c, w, 0.2, 0.9, 0.1, 3); }, active: rush('dust', rust, (c, x, z) => { surge(c.st, x, z, 0.9, 7, 1.3, 4.4, 'dust', 0.5, c.aim, 2.8); rift(c.k, x, z, 1.8, 1.8); sparks(c.k, x, 0.4, z, 14, 8, { dir: c.aim }); }, '#40241c') },
  kn_stomp: { windup: (c, w) => { closing(c, w, 5, '#e6bf98'); brace(c, w * 0.3, STAUB, 6); clink(c, w, 0.3, 0.95, 0.09, 3); beats(c, w, 0.5, 0.95, 0.1, (b, i) => c.k.ctx.shake(b.x, b.z, 0.05 + i * 0.02)); }, active: smash(0, 3.2, 'rust') },
};
// ------------------------------------------------------------ Selma
/** Winde der Armbrust: Zähne klicken, die Sehne spannt sich */
const crank = (c: Cx, w: number, u1 = 0.8) => beats(c, w, 0.05, u1, 0.17, (b, i) => { const p = tip(c.st, b); c.k.emit({ sprite: SPR.ring, n: 1, ...p, life: 0.2, size: 0.7 - Math.min(0.4, i * 0.04), grow: 0.5, color: '#d8dcea', hdr: 1.2, keep: true }); sparks(c.k, p.x, p.y, p.z, 1, 2); });
/** Rückstoß des Schusses */
const recoil: CastFx['active'] = (c) => { const p = tip(c.st, c.a), q = fwd(c.a, c.aim, -0.6); glint(c.k, p.x, p.y, p.z, 1.7, '#fff2cc'); cloud(c.k, p.x, p.z, 5, 0.6, STAUB, { y: p.y, dir: c.aim, speed: 5 }); cloud(c.k, q.x, q.z, 4, 0.7, STAUB, { dir: c.aim + Math.PI, speed: 3 }); shreds(c.k, p.x, p.z, 3, 0.14, ASTE, { y: p.y, speed: 2 }); c.k.ctx.kick(c.aim, 0.2); weigh(c, 0.03); };
const wood: Stuff = strew('shreds', HOLZ, 0.24, STAUB);
const WATCHER: Record<string, CastFx> = {
  tw_aim: { windup: (c, w) => { crank(c, w, 0.6); brace(c, w * 0.15, STAUB, 6); flash(c, w, '#fff2cc'); }, active: recoil }, tw_snap: { windup: (c, w) => { crank(c, w); flash(c, w, '#fff2cc'); }, active: recoil },
  tw_volley: { windup: (c, w) => { crank(c, w, 0.9); brace(c, w * 0.4, STAUB); flash(c, w); }, active: (c, t) => { recoil(c, t); for (const o of [-0.5, -0.25, 0, 0.25, 0.5]) { const p = fwd(c.a, c.aim + o, 1.2); c.k.lance(p.x, 1.2, p.z, c.aim + o, 2.6, 0.14, '#fff2cc', 0.18, 1.5); } } },
  tw_butt: { windup: (c, w) => { brace(c, w * 0.3, STAUB, 6); shed(c, w, HOLZ); flash(c, w); }, active: sweep(3.4, 2, 'physical', 'dust', wood, '#5f4a2c') },
  tw_shift: { windup: (c, w) => { clink(c, w, 0.1, 0.95, 0.08, 2); brace(c, w * 0.6, STAUB); }, active: (c, t) => { hop(STAUB, 'dust')(c, t); flakes(c.k, c.a.x, c.a.z, 10, 0.14, EISEN, { speed: 5, up: 4 }); } },
  tw_baskets: { windup: (c, w) => { beats(c, w, 0.05, 0.95, 0.1, (b, i) => { const q = i * 2.4; bits(c.k, b.x + sin(q) * 1.4, b.z + cos(q) * 1.4, 2, 0.14, i % 2 ? KORB : STEIN, { up: 3 }); cloud(c.k, b.x + sin(q) * 1.4, b.z + cos(q) * 1.4, 1, 0.7, STAUB); }); closing(c, w, 5, '#e6cda0'); }, active: (c) => { hurl(c, STAUB, 1.6); shreds(c.k, c.a.x, c.a.z, 10, 0.2, KORB, { up: 6 }); } },
};
// ------------------------------------------------------------ Hanno (seine Spiegelbilder benutzen dieselben Rezepte: Am Effekt darf man ihn nicht erkennen)
const glass: Stuff = (c, x, z, q, i) => { splinters(c.k, x, 0.9, z, 2, 4.5, 3, { dir: q, spread: 0.5, size: 0.18 }); if (i % 3 === 0) flakes(c.k, x, z, 1, 0.18, TUCH, { dir: q, speed: 4 }); };
/** Spiegellicht wandert über ihn */
const gleam = (c: Cx, w: number, gap = 0.12) => beats(c, w, 0.05, 0.92, gap, (b, i) => { const p = fwd(b, b.facing + Math.PI / 2, 0, sin(i * 1.7) * 0.6); c.k.emit({ sprite: SPR.star, n: 1, x: p.x, y: tall(b) * (0.35 + (i % 4) * 0.16), z: p.z, life: 0.2, size: 0.7, grow: 0.5, spin: 0, color: '#e8f0ff', hdr: 2, keep: true }); });
/** Ausfall: kurzer Strich nach vorn, der Stich sitzt am Ende */
const lunge = (L: number, at: number, run: number): CastFx['active'] => (c) => { cloud(c.k, c.a.x, c.a.z, 4, 0.7, STAUB, { dir: c.aim + Math.PI, speed: 4 }); const s = fwd(c.a, c.aim, 0.4); c.k.lance(s.x, 1.2, s.z, c.aim, run, 0.2, '#e0e8fc', 0.2, 1.4); when(c, at - 0.02, (b) => poke(L, 1.4, '#e8f0ff', glass)({ ...c, a: b, aim: b.action?.aim ?? c.aim }, 0)); };
const TWINS: Record<string, CastFx> = {
  ha_lunge: { windup: (c, w) => { gleam(c, w); brace(c, w * 0.4, STAUB); flash(c, w); }, active: lunge(4, 0.18, 2.4) }, ha_feint: { windup: (c, w) => { gleam(c, w, 0.18); brace(c, w * 0.5, STAUB, 3); flash(c, w); }, active: lunge(2.8, 0.25, 4) },
  ha_bow: { windup: (c, w) => { gleam(c, w); brace(c, w * 0.3, STAUB); flash(c, w); }, active: sweep(4.4, 2.4, 'physical', 'dust', glass, '#6f7fb4') },
  ha_shards: { windup: (c, w) => { swirl(c, w, 2.2, (b, x, z, q) => { splinters(c.k, x, tall(b) * 0.7, z, 1, 2, 1.4, { dir: q, size: 0.2 }); }); flash(c, w, '#e8f0ff'); }, active: (c, t) => c.st.beats(c.on, c.t, c.t + t, 0.3, (b) => { const p = tip(c.st, b); glint(c.k, p.x, p.y, p.z, 1.1, '#f0f5ff'); shatter(c.k, p.x, p.z, 4, 4, p.y); c.k.ctx.kick(b.action?.aim ?? c.aim, 0.06); }) },
  ha_split: { windup: (c, w) => { closing(c, w, 6, '#dfe9fb'); gleam(c, w, 0.07); }, active: (c) => { shatter(c.k, c.a.x, c.a.z, 14, 6, 1.4); cloud(c.k, c.a.x, c.a.z, 6, 0.9, GLAS, { speed: 4 }); } },
  ha_swap: { windup: (c, w) => { gleam(c, w, 0.07); closing(c, w, 4, '#dfe9fb', 2); }, active: (c) => { shatter(c.k, c.a.x, c.a.z, 8, 4, 1.3); cloud(c.k, c.a.x, c.a.z, 4, 0.8, GLAS, { speed: 3 }); } },
};
// ------------------------------------------------------------ Ottmar
const furry: Stuff = both(strew('flakes', PELZ, 0.18, SCHNEE), (c, x, z, q, i) => { if (i % 3 === 0) bits(c.k, x, z, 1, 0.14, KAESE, { dir: q, speed: 5 }); });
const QUARTER: Record<string, CastFx> = {
  ot_keys: { windup: (c, w) => { clink(c, w, 0.05, 0.92, 0.08); brace(c, w * 0.4, SCHNEE); flash(c, w, GOLD); }, active: (c, t) => { sweep(4.8, 2.5, 'brass', 'snow', both(furry, (q, x, z, d, i) => { if (i % 2) sparks(q.k, x, 0.8, z, 3, 6, { dir: d }); }), '#5a66a0')(c, t); } },
  ot_ladle: { windup: (c, w) => { beats(c, w, 0.1, 0.92, 0.1, (b) => { const p = tip(c.st, b); drops(c.k, p.x, p.z, 2, 0.16, { y: p.y, speed: 0.6, up: 0.3 }, ['#d8b078', '#6a4422']); c.k.emit({ sprite: SPR.smoke, n: 1, ...p, up: [0.8, 1.6], life: 0.5, size: 0.45, grow: 1.7, color: '#f0ece4', color2: '#9aa2b4', alpha: 0.6, keep: true }); }); downArc(c, w, 4, 'dust'); flash(c, w); }, active: smash(2.4, 2.2, 'snow') },
  ot_belly: { windup: (c, w) => { for (const u of [0.25, 0.5, 0.75]) brace(c, w * u, SCHNEE, 6); beats(c, w, 0.4, 0.9, 0.2, (b) => breath(c.st, b, 1.6)); closing(c, w, 4.4, '#f4f9ff', 2); }, active: hop(SCHNEE, 'snow', false) },
  ot_stores: { windup: (c, w) => { beats(c, w, 0.05, 0.95, 0.1, (b, i) => { const p = fwd(b, b.facing, -0.5, sin(i * 2) * 0.6); bits(c.k, p.x, p.z, 1, 0.16, i % 3 ? KAESE : LEINEN, { y: tall(b) * 0.7, up: 3, speed: 1.4 }); }); flash(c, w); }, active: (c) => { hurl(c, LEINEN, 2); bits(c.k, c.a.x, c.a.z, 7, 0.18, KAESE, { y: 1.8, dir: c.aim, speed: 7, up: 4 }); } },
  ot_tumble: { windup: scrape(SCHNEE, 7), active: rush('snow', furry, (c, x, z) => { surge(c.st, x, z, 0.9, 7, 1.5, 4.4, 'snow', 0.5, c.aim, 2.8); flakes(c.k, x, z, 12, 0.24, PELZ, { dir: c.aim, speed: 6, up: 6 }); }, '#5a66a0') },
  ot_dress: { windup: (c, w) => swirl(c, w, 2, (b, x, z, q, i) => { flakes(c.k, x, z, 1, 0.2, PELZ, { y: tall(b) * 0.5, dir: q, speed: 2, up: 2 }); if (i % 6 === 0) breath(c.st, b, 1.4); }, 0.1), active: (c) => { cloud(c.k, c.a.x, c.a.z, 9, 1, PELZ, { speed: 3 }); surge(c.st, c.a.x, c.a.z, 0.8, 7, 0.8, 3, 'snow', 0.4); } },
};
// ------------------------------------------------------------ Rurik
const lash: Stuff = strew('flakes', LEDER, 0.16, STAUB), slack = (c: Cx, w: number) => beats(c, w, 0.1, 0.94, 0.09, (b, i) => { const p = tip(c.st, b); c.k.emit({ sprite: SPR.ring, n: 1, ...p, life: 0.18, size: 1 + 0.3 * sin(i * 1.3), grow: 1.1, color: '#c9a06c', hdr: 1.1, keep: true }); if (i % 3 === 0) { const g = fwd(b, b.facing + sin(i) * 0.8, 1.4); cloud(c.k, g.x, g.z, 1, 0.6, STAUB, { speed: 2 }); } });
/** Pfiff: helle dünne Bögen nach vorn */
const pfiff = (r: number, arc: number): CastFx['active'] => (c) => { shout(c, r, arc, '#fff4d8', 3); const h = c.st.socket(c.a, 'head'); c.k.emit({ sprite: SPR.streak, n: 6, x: h.x, y: h.y, z: h.z, dir: c.aim, spread: 0.4, speed: [7, 11], life: [0.18, 0.3], size: [0.3, 0.5], stretch: 1.6, color: '#fff4d8', hdr: 1.6 }); };
const HOUND: Record<string, CastFx> = {
  rk_leash: { windup: (c, w) => { slack(c, w); brace(c, w * 0.4, STAUB); flash(c, w); }, active: (c) => { for (let i = 0; i < 4; i++) when(c, 0.02 + i * 0.016, () => { const p = fwd(c.a, c.aim, 2 + i * 1.8); lash(c, p.x, p.z, c.aim + (i % 2 ? 0.9 : -0.9), i); }); const m = fwd(c.a, c.aim, 4); c.k.decal({ sprite: SPR.fissure, x: m.x, z: m.z, r: 3.8, rot: -c.aim, form: 0.05, color: '#35231a', life: 1.2, from: 0.8, alpha: 0.8 }); c.k.ctx.kick(c.aim, 0.14); weigh(c, 0.02); } },
  rk_three: { windup: (c, w) => { slack(c, w); slack(c, w * 0.9); brace(c, w * 0.3, STAUB); brace(c, w * 0.6, STAUB); flash(c, w); }, active: flurry(5, 2.6, [0.02, 0.19, 0.36], 'dust', lash, '#35231a') },
  rk_whistle: { windup: (c, w) => { inhale(c, w, STAUB); closing(c, w, 6, '#fff4d8'); }, active: pfiff(6, 3.1) }, rk_fetch: { windup: (c, w) => { inhale(c, w, STAUB); flash(c, w, '#fff4d8'); }, active: (c, t) => { pfiff(7, 0.6)(c, t); c.k.ctx.kick(c.aim, 0.1); } },
  rk_snare: { windup: (c, w) => { whirl(c, w, 2, 'straw', (b, x, z, q, y) => { shreds(c.k, x, z, 1, 0.14, LEDER, { y, dir: q, speed: 3, up: 1 }); void b; }); flash(c, w); }, active: (c) => { hurl(c, STAUB, 2); const p = fwd(c.a, c.aim, 1.2); c.k.lance(p.x, 1.3, p.z, c.aim, 3.4, 0.14, '#c9a06c', 0.2, 1.3); } },
  rk_run: { windup: (c, w) => { scrape(STAUB)(c, w); slack(c, w); }, active: rush('dust', both(lash, strew('bits', ASTE, 0.12, STAUB, 1)), (c, x, z) => surge(c.st, x, z, 0.8, 6, 1, 4, 'dust', 0.45, c.aim, 2.6), '#35231a') },
};
// ------------------------------------------------------------ Tjark
const beaten: Stuff = strew('shreds', LEINEN, 0.18, STAUB);
/** Er schlägt sich den Takt: Das Fell springt, Ringe laufen über den Boden */
const drumroll = (c: Cx, w: number, ats: readonly number[]) => { for (const u of ats) when(c, w * u, (b) => { const p = fwd(b, b.facing, 0.8), y = tall(b) * 0.5; c.k.emit({ sprite: SPR.ring, n: 1, x: p.x, y, z: p.z, life: 0.26, size: 0.6, grow: 3, color: '#f0dfb8', hdr: 1.1, keep: true }); c.k.decal({ sprite: SPR.ring, x: b.x, z: b.z, r: 1.6 + u * 2.4, color: '#f0dfb8', life: 0.34, from: 0.4, form: 0, alpha: 0.7 }); bits(c.k, p.x, p.z, 3, 0.1, STAUB, { up: 3 }); c.k.ctx.shake(b.x, b.z, 0.04 + u * 0.05); }); };
const DRUM: Record<string, CastFx> = {
  tj_mallet: { windup: (c, w) => { drumroll(c, w, [0.2, 0.45, 0.7]); brace(c, w * 0.4, STAUB); flash(c, w, GOLD); }, active: flurry(3.9, 2, [0.03, 0.44], 'dust', beaten, '#7a6c58') },
  tj_belly: { windup: (c, w) => { scrape(STAUB)(c, w); drumroll(c, w, [0.35, 0.8]); }, active: (c, t) => { rush('dust', beaten, () => undefined, '#4e4030')(c, t); when(c, 0.29, (b) => { const p = fwd(b, c.aim, 1.2); peal(c.k, p.x, 1.2, p.z, 3.4, 2, '#f0dfb8'); surge(c.st, p.x, p.z, 0.8, 8, 1.2, 4.4, 'dust', 0.45); weigh(c, 0.06); }); } },
  tj_roll: { windup: (c, w) => drumroll(c, w, [0.05, 0.2, 0.34, 0.47, 0.59, 0.7, 0.8, 0.89]), active: (c) => { c.f.add({ form: 'wave', x: c.a.x, z: c.a.z, w: 4.4, life: 0.45, pal: 'dust', over: true }); bits(c.k, c.a.x, c.a.z, 12, 0.14, STEIN, { r: 2, up: 5, speed: 1 }); c.k.ctx.shake(c.a.x, c.a.z, 0.3); } },
  tj_throw: { windup: (c, w) => { drumroll(c, w, [0.15, 0.4]); whirl(c, w, 1.6, 'dust', () => undefined, 0.4); flash(c, w, GOLD); }, active: (c) => { hurl(c, STAUB, 1.8); weigh(c, 0.02); } },
  tj_march: { windup: (c, w) => { drumroll(c, w, [0.1, 0.32, 0.54, 0.76]); closing(c, w, 7, GOLD); }, active: (c) => { shout(c, 6.4, 3.1, GOLD, 3); surge(c.st, c.a.x, c.a.z, 1, 9, 0.9, 5, 'dust', 0.45); } },
};
// ------------------------------------------------------------ Imke
const river: Stuff = strew('drops', ['#cfe6ee', '#4a7f98'], 0.26, GISCHT, 3), drip = (c: Cx, w: number, n = 2) => beats(c, w, 0.05, 0.95, 0.08, (b) => { const p = tip(c.st, b); drops(c.k, p.x, p.z, n, 0.16, { y: p.y, speed: 0.6, up: 0.4 }); });
const FERRY: Record<string, CastFx> = {
  im_pole: { windup: (c, w) => { drip(c, w); brace(c, w * 0.35, GISCHT); flash(c, w); }, active: poke(6.4, 1.6, '#d6ecf4', river, '#2d5f78') }, im_sweep: { windup: (c, w) => { drip(c, w, 3); brace(c, w * 0.4, GISCHT, 6); flash(c, w); }, active: sweep(4.9, 3.2, 'water', 'ice', river, '#4a7f98') },
  im_anchor: { windup: (c, w) => { whirl(c, w, 2.6, 'physical', (b, x, z, q, y) => { drops(c.k, x, z, 2, 0.18, { y, dir: q, speed: 5, up: 1 }); void b; }); brace(c, w * 0.6, GISCHT, 6); flash(c, w); }, active: (c) => { hurl(c, GISCHT, 2.2); c.k.ctx.shake(c.a.x, c.a.z, 0.16); weigh(c, 0.03); } },
  im_haul: { windup: (c, w) => { for (const u of [0.25, 0.5, 0.75]) brace(c, w * u, GISCHT, 5); drip(c, w); flash(c, w); }, active: (c) => { const p = fwd(c.a, c.aim, -0.8); splash(c.k, p.x, p.z, 8, 0.8); c.k.ctx.kick(c.aim + Math.PI, 0.2); weigh(c, 0.05); } },
  im_glide: { windup: (c, w) => { scrape(GISCHT)(c, w); drip(c, w); }, active: rush('water', river, (c, x, z) => { splash(c.k, x, z, 14, 1.1, 0.8); surge(c.st, x, z, 0.9, 7, 1.4, 4.4, 'water', 0.5, c.aim, 2.8); }, '#2d5f78') },
  im_tide: { windup: (c, w) => { drip(c, w, 3); swirl(c, w, 3.6, (b, x, z, q) => { drops(c.k, x, z, 2, 0.2, { dir: q, speed: 4, up: 2 }); void b; }); downArc(c, w, 4.4, 'water'); flash(c, w); }, active: (c) => { smash(1.6, 2.2, 'water')(c, 0); for (const o of [-0.45, 0, 0.45]) { const p = fwd(c.a, c.aim + o, 1.7); splash(c.k, p.x, p.z, 7, 0.9, 0.4); } c.k.ctx.shake(c.a.x, c.a.z, 0.3); } },
};
// ------------------------------------------------------------ Gerlind
const cloth: Stuff = strew('flakes', TUCH, 0.22, STAUB), flutter = (c: Cx, w: number, u0 = 0.1) => beats(c, w, u0, 0.94, 0.1, (b, i) => { const p = tip(c.st, b); c.k.forms.add({ kind: 'swath', x: p.x, z: p.z, y: p.y, w: 1.8, h: 0.6, yaw: b.facing + i, pal: 'dust', life: 0.3, rise: 0.05, vx: sin(b.facing + i) * 2, vz: cos(b.facing + i) * 2, alpha: 0.6 }); if (i % 3 === 0) flakes(c.k, p.x, p.z, 1, 0.14, ['#e0b45a', '#7a4a12'], { y: p.y, speed: 2, up: 1 }); });
const BANNER: Record<string, CastFx> = {
  gl_pole: { windup: (c, w) => { flutter(c, w); brace(c, w * 0.35, STAUB); flash(c, w, GOLD); }, active: poke(6.8, 1.6, '#f6dc9a', cloth) }, gl_wave: { windup: (c, w) => { flutter(c, w, 0); swirl(c, w, 3.6, (b, x, z, q, i) => { cloud(c.k, x, z, 1, 0.8, STAUB, { dir: q, speed: 4 }); void b; void i; }); flash(c, w, GOLD); }, active: (c, t) => { c.st.beats(c.on, c.t + 0.06, c.t + t, 0.05, (b, i) => { const q = b.facing + i * 1.1, p = fwd(b, q, 4.2); cloth(c, p.x, p.z, q + 1.4, i); }); surge(c.st, c.a.x, c.a.z, 2.4, 9, 0.9, 4.4, 'dust', 0.45); c.k.ctx.shake(c.a.x, c.a.z, 0.22); weigh(c, 0.03); } },
  gl_plant: { windup: (c, w) => { flutter(c, w); brace(c, w * 0.4, STAUB, 6); closing(c, w, 5, GOLD, 2); downArc(c, w, 3.8, 'gold'); flash(c, w, GOLD); }, active: smash(1.6, 2.4, 'gold') }, gl_sabre: { windup: (c, w) => { clink(c, w, 0.3, 0.8, 0.12); brace(c, w * 0.4, STAUB); flash(c, w); }, active: flurry(3.4, 1.9, [0.08, 0.38], 'physical', cloth, '#4a4356') },
  gl_pennant: { windup: (c, w) => { flutter(c, w); flash(c, w, GOLD); }, active: (c) => { hurl(c, STAUB, 2); flakes(c.k, c.a.x, c.a.z, 6, 0.24, TUCH, { y: 1.8, dir: c.aim, speed: 7, up: 3 }); } }, gl_vault: { windup: (c, w) => { flutter(c, w); for (const u of [0.35, 0.7]) brace(c, w * u, STAUB, 5); flash(c, w, GOLD); }, active: hop(STAUB, 'dust') },
};
// ------------------------------------------------------------ Baldur
const oak: Stuff = strew('shreds', HOLZ, 0.26, STAUB), creak = (c: Cx, w: number) => beats(c, w, 0.1, 0.92, 0.12, (b, i) => { const p = fwd(b, b.facing, 0.8, i % 2 ? 0.7 : -0.7); shreds(c.k, p.x, p.z, 1, 0.16, HOLZ, { y: tall(b) * 0.5, speed: 1.6, up: 2 }); bits(c.k, p.x, p.z, 1, 0.1, EISEN, { y: tall(b) * 0.4, speed: 1, up: 1 }); });
const gate = (c: Cx, x: number, z: number) => { surge(c.st, x, z, 1, 7, 1.4, 4.6, 'dust', 0.55, c.aim, 2.8); shreds(c.k, x, z, 10, 0.4, HOLZ, { dir: c.aim, spread: 0.9, speed: 7, up: 6 }); rift(c.k, x, z, 1.8, 1.8); };
const SHIELD: Record<string, CastFx> = {
  bd_bash: { windup: (c, w) => { creak(c, w); brace(c, w * 0.3, STAUB, 6); brace(c, w * 0.65, STAUB, 4); flash(c, w); }, active: (c, t) => { sweep(3.4, 1.7, 'physical', 'dust', oak, '#5f4a2c')(c, t); for (let i = 0; i < 2; i++) { const p = fwd(c.a, c.aim, 1.3 + i * 0.4); c.k.forms.add({ kind: 'crest', x: p.x, z: p.z, w: 2.8, h: 1.4 - i * 0.3, yaw: c.aim, pal: 'dust', life: 0.4, rise: 0.05, vx: sin(c.aim) * (7 - i * 2), vz: cos(c.aim) * (7 - i * 2), grow: 1.2 }); } } },
  bd_gate: { windup: (c, w) => { creak(c, w); brace(c, w * 0.25, STAUB, 7); shed(c, w, HOLZ, 0.4, 0.9, 0.16); downArc(c, w, 5, 'dust'); flash(c, w); }, active: smash(2.6, 2.4, 'dust') }, bd_ram: { windup: (c, w) => { scrape(STAUB, 8)(c, w); creak(c, w); }, active: rush('dust', oak, gate, '#2a1a14') }, bd_shove: { windup: (c, w) => { scrape(STAUB)(c, w); creak(c, w); }, active: rush('dust', oak, gate, '#2a1a14') },
  bd_swing: { windup: (c, w) => { creak(c, w); swirl(c, w, 3, (b, x, z, q) => { cloud(c.k, x, z, 1, 0.9, STAUB, { dir: q, speed: 4 }); void b; }); flash(c, w); }, active: (c, t) => { c.st.beats(c.on, c.t, c.t + t, 0.05, (b, i) => { const q = b.facing + i * 1.1, p = fwd(b, q, 3.2); oak(c, p.x, p.z, q + 1.4, i); }); c.k.ctx.shake(c.a.x, c.a.z, 0.24); weigh(c, 0.03); } },
  bd_planks: { windup: (c, w) => { creak(c, w); beats(c, w, 0.3, 0.9, 0.16, (b) => { const p = fwd(b, b.facing, 0.8); shreds(c.k, p.x, p.z, 3, 0.3, HOLZ, { y: 1.2, up: 4 }); c.k.ctx.shake(p.x, p.z, 0.06); }); flash(c, w); }, active: (c) => { hurl(c, HOLZ, 1.8); shreds(c.k, c.a.x, c.a.z, 10, 0.34, HOLZ, { y: 1.6, dir: c.aim, speed: 9, up: 3 }); } },
};
// ------------------------------------------------------------ Veit
const lint: Stuff = both(strew('flakes', LEINEN, 0.18, STAUB), (c, x, z, q, i) => { if (i % 4 === 0) drops(c.k, x, z, 2, 0.14, { dir: q, speed: 5, y: 0.9 }, WEIN); });
const glug = (c: Cx, w: number, tone: Tone, n = 1) => beats(c, w, 0.05, 0.95, 0.09, (b, i) => { const p = c.st.socket(b, 'hand'), x = p.x, y = p.y, z = p.z; drops(c.k, x, z, n, 0.12, { y, speed: 0.6, up: 1 }, tone); if (i % 2) c.k.emit({ sprite: SPR.smoke, n: 1, x, y, z, up: [0.8, 1.5], life: 0.5, size: 0.4, grow: 1.8, color: tone[0], color2: tone[1], alpha: 0.65, keep: true }); });
const SURGEON: Record<string, CastFx> = {
  vt_scalpel: { windup: (c, w) => { clink(c, w, 0.2, 0.7, 0.16, 1); brace(c, w * 0.4, STAUB, 3); flash(c, w); }, active: flurry(3.1, 1.5, [0.08, 0.38], 'physical', lint, '#9a8a6a') }, vt_saw: { windup: (c, w) => { clink(c, w, 0.1, 0.9, 0.07, 3); for (const u of [0.35, 0.7]) brace(c, w * u, STAUB); flash(c, w); }, active: (c) => { cloud(c.k, c.a.x, c.a.z, 5, 0.8, STAUB, { dir: c.aim + Math.PI, speed: 4 }); when(c, 0.22, (b) => { const aim = b.action?.aim ?? c.aim; poke(4, 1.9, '#e6e9f2', lint)({ ...c, a: b, aim }, 0); for (let i = 0; i < 4; i++) { const p = fwd(b, aim, 1.2 + i * 0.8); sparks(c.k, p.x, 0.4, p.z, 4, 6, { dir: aim }); } }); } },
  vt_syringe: { windup: (c, w) => { glug(c, w, SAFT); flash(c, w, '#d8ff9a'); }, active: (c) => { hurl(c, SAFT, 1.6); drops(c.k, c.a.x, c.a.z, 8, 0.16, { y: 1.6, dir: c.aim, speed: 8, up: 2 }, SAFT); } }, vt_ether: { windup: (c, w) => { glug(c, w, ['#f0e8f6', '#8a78a4'], 2); closing(c, w, 5, '#e0d4ec'); }, active: (c) => { cloud(c.k, c.a.x, c.a.z, 10, 1.1, ['#f0e8f6', '#8a78a4'], { speed: 4 }); splinters(c.k, c.a.x, 0.6, c.a.z, 8, 4, 4, { size: 0.14 }); } },
  vt_flasks: { windup: (c, w) => { glug(c, w, SAFT, 2); closing(c, w, 6, '#d8ff9a'); }, active: (c) => { hurl(c, SAFT, 1.8); glint(c.k, c.a.x, 1.8, c.a.z, 1.4, '#eaffc4'); } }, vt_step: { windup: (c, w) => { brace(c, w * 0.2, STAUB, 4); brace(c, w * 0.6, STAUB, 6); }, active: hop(STAUB, 'dust') },
};

export const CAST_B: Record<string, CastFx> = { ...POWDER, ...CHAINER, ...WATCHER, ...TWINS, ...QUARTER, ...HOUND, ...DRUM, ...FERRY, ...BANNER, ...SHIELD, ...SURGEON };
