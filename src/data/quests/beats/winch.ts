/**
 * Kurbel: Sie hebt Tor, Käfig oder Last. Einmal angestoßen läuft sie von allein, solange kein Gegner an ihr steht; wer selbst dreht, macht sie schneller und lässt sich nicht
 * aufhalten. Ein Teil der Angreifer rennt darum nicht zu den Helden, sondern zur Kurbel. `mode: 'gate'` öffnet zusätzlich den Weg nach vorn, `mode: 'lower'` lässt das Ziel von oben herab, `mode: 'still'` lässt es stehen, `mode: 'lift'` zieht es vom Boden an den Haken, `mode: 'pool'` holt es aus dem Wasser statt aus einem Schacht.
 */
import { exact } from '../../../core/exact';
import type { Actor } from '../../../contracts/sim';
import { clamp, dist } from '../../../core/math';
import { walkTo } from '../../../sim/ai/nav';
import { Brains } from '../../../sim/registry';
import type { World } from '../../../sim/World';
import { HOIST_BACK, HOIST_TURNS, jammed, pitSpot, propSpot, thingSpot } from '../../../sim/world/gen/outline';
import { takenOf } from '../../../sim/world/gen/room';
import { beatThing, spots } from '../../../sim/world/quests/beatmap';
import { addBeat, endBeat, targetOf, thingsOf, type Beat, type BeatPlan } from '../../../sim/world/quests/beats';
import { fx } from '../../events/kit';
import { battle, placeSnares, running, say, tendSnares, troops, useSnare } from './kit';

/** Zeit für den ganzen Weg, s; wie viel schneller mit Händen */ const TIME = 36, HANDS = 1.7, /** so viel schneller, wenn niemand mehr angreift: Sonst stünde man nur daneben */ QUIET = 4, /** So nah hält ein Gegner sie an, so nah dreht ein Held */ JAM = 2.7, REACH = 2.4;
/** Läuft zur Kurbel und klemmt sie fest, bis ihn jemand schlägt */
Brains.add('beat_jammer', (w, a) => {
  const m = a.mem, c = m.crank as { x: number; z: number }; m.alert = m.alarmed = true; m.jamHp ??= a.hp; if (!c || a.hp < m.jamHp - a.stats.maxHp * 0.08 || w.has(a, 'taunt')) { m.brain = undefined; return; }
  if (dist(a.x, a.z, c.x, c.z) > 1.7 + a.radius) walkTo(w, a, c.x, c.z, 1); else a.intent.face = exact.atan2(c.x - a.x, c.z - a.z);
});
const crankOf = (w: World, b: Beat) => thingsOf(w, b, 'crank')[0];
const questKind = (w: World) => w.state.spec.quest?.kind;
/** So hoch hängt, was heruntergelassen wird; so tief steckt, was heraufkommt (Zehntelmeter). Im Käfig sitzt jemand, sein Kopf soll herausschauen */ const HANGS = 20, DEEP = -17, CAGED = -12, /** so hoch hängt am Ende, was vom Boden gehoben wird */ LIFTED = 11;
/** Hohes steckt tiefer: aus dem Schacht schaut nichts heraus, aus Sand und Schnee noch die Spitze */ const DEPTH: Partial<Record<string, number>> = { cage: CAGED, crystal_blue: -28, rune_stone: -30, cogwheel: -19, rift: -36, banner_torn: -44, blind_mirror: -22 };
/** Hebt oder senkt diese Kurbel das Ziel selbst? Tor, großer Spiegel der Wüste und Räder, Brunnen oder Boote (`still`) bleiben, wo sie sind */
const moves = (kind: string | undefined, mode: string | undefined) => mode !== 'gate' && mode !== 'still' && kind !== 'light';
/** Höhe des Ziels beim Stand `p` der Kurbel, m */ const heightAt = (mode: string | undefined, look: unknown, p: number) => (mode === 'lift' ? Math.round(p * LIFTED) / 10 : Math.round((1 - p) * (mode === 'lower' ? HANGS : DEPTH[look as string] ?? DEEP)) / 10);
const hoist = (w: World, b: Beat) => { const t = targetOf(w, b); if (!t || b.quarry || !moves(questKind(w), b.opts.mode)) return; const y = heightAt(b.opts.mode, t.data.look, b.mem.p ?? 0); if (y) t.data.high = y; else delete t.data.high; };
/** Lasten, die durch einen Schacht heraufkommen. Anderes steckt im Boden, im Sand oder im Schnee */ const SMALL = new Set(['crate', 'barrel', 'sacks', 'firewood', 'cogwheel']), PIT = new Set([...SMALL, 'cage', 'crystal_blue', 'rune_stone', 'cogwheel', 'rift']); /** Daran zieht kein Seil: nur der Schacht, kein Kran */ const BARE = new Set(['rift']);
const AROUND = [[1, 0], [0.7, 0.7], [0, 1], [-0.7, 0.7], [-1, 0], [-0.7, -0.7], [0, -1], [0.7, -0.7]] as const;
/** Schon beim Kartenbau hängt die Last am Kran oder steckt im Schacht: Sonst spränge sie erst hoch, wenn die Helden kommen */
function rig(p: BeatPlan) {
  const t = p.s.c.interactables.find((i) => i.kind === 'quest' && i.data.n === p.n), look = t?.data.look as string | undefined, lower = p.opts.mode === 'lower' || p.opts.mode === 'lift' /* beides hängt frei, ohne Schacht */; if (!t || !look || !moves(p.kind, p.opts.mode)) return; const y = heightAt(p.opts.mode, look, 0); if (y) t.data.high = y;
  if (!lower && !PIT.has(look)) { if (y) t.data.sunk = true; return; } const small = SMALL.has(look), bare = BARE.has(look), back = HOIST_BACK[small ? 1 : 0]!;
  /* der Kran sucht sich die Seite, auf der nichts steht */ const c = p.s.c, all = takenOf(c), post = (rot: number) => ({ x: t.x - exact.sin(rot) * back, z: t.z - exact.cos(rot) * back }), fits = (rot: number, lane: boolean) => { const q = post(rot), s = thingSpot({ ...t, rot, kind: 'beat', data: { role: 'hoist', ...(small ? { small: true } : null) } }); return c.clear(q.x, q.z, 0.3, { lane }) && !!s && !all.hit(s, undefined, true) && (!lane /* dahinter bleibt Platz zum Vorbeigehen */ || AROUND.every(([a, b]) => c.open(q.x + a * 1.3, q.z + b * 1.3))); };
  const rot = HOIST_TURNS.find((a) => fits(a, false)) ?? HOIST_TURNS.find((a) => fits(a, true)) ?? HOIST_TURNS[0]!, foot = post(rot);
  if (!lower) { // was auf dem Rahmen des Schachts stünde, rückt davon ab
    const pit = pitSpot(t.x, t.z, rot, small ? 1 : 0);
    for (const o of c.props) { const far = exact.hypot(o.x - t.x, o.z - t.z); if (o.hidden || far > 3.5 || far < 0.3) continue; const ux = (o.x - t.x) / far, uz = (o.z - t.z) / far; for (let k = 0; k < 14; k++) { const s = propSpot(o); if (!s || !jammed(s, pit) || !c.open(o.x + ux * 0.1, o.z + uz * 0.1)) break; o.x += ux * 0.1; o.z += uz * 0.1; } }
  }
  beatThing(p, 'hoist', { x: t.x, z: t.z, rot }, { look: 'log' /* gezeichnet wird der Kran */, radius: t.radius /* so gilt er beim Kartenbau als erreichbar wie das Ziel selbst */, state: 1, data: { ...(small ? { small: true } : null), ...(lower ? null : { pit: true }), ...(p.opts.mode === 'pool' ? { wet: true } : null), ...(bare ? { bare: true } : null), ...(look === 'sun_link' ? { sling: true } : null) } }); if (bare) return;
  c.props.push({ kind: 'torch', x: foot.x, z: foot.z, rot: 0, scale: 1, variant: 0, collide: 0.2, hidden: true }); // der Pfosten hält auf. Ohne `prop`: Was danach gewürfelt wird, soll er nicht verschieben
}
addBeat('winch', {
  way: (p) => (p.opts.mode === 'gate' ? 'portcullis' : null), call: 'Dreht die Kurbel und haltet die Gegner von ihr fern!',
  place(p) { if (p.hunt) { placeSnares(p, p.opts.look ?? 'chain_pillar'); return; } rig(p); const [at] = spots(p, 1, { from: 0.3, to: 0.6, mark: 5, clear: 1.7 }); beatThing(p, 'crank', at ?? p.s.w(4, 3), { look: p.opts.look ?? 'gearwork', ...(p.opts.look ? null : { like: 'barrel' as const }), prompt: p.opts.prompt ?? 'Kurbel drehen', hold: 0.5, radius: 1.3, body: true, data: { p: 0, ...(p.opts.look ? null : { hand: true }) } }); },
  start(w, b) { hoist(w, b); },
  update(w, b, dt) {
    if (b.quarry) { tendSnares(w, b); return; } const i = crankOf(w, b); if (!i) { endBeat(w, b); return; } if (!b.mem.on) return;
    const hand = w.heroes.some((h) => w.isAlive(h) && dist(h.x, h.z, i.x, i.z) < REACH + 0.2 && (h.kind === 'player' ? !!h.mem.interactHeld : !!h.mem.order)), stuck = !hand && w.state.actors.some((a) => a.team === 'foes' && w.isAlive(a) && dist(a.x, a.z, i.x, i.z) < JAM); b.mem.hand = hand;
    if (stuck !== !!b.mem.stuck) { b.mem.stuck = stuck; if (stuck && !(w.state.spec.regionId === 'lightsands' && (b.mem.up || b.t < (b.mem.jamAt ?? 0))) /* in der Wüste nicht bei jedem Schritt */) { b.mem.jamAt = b.t + 12; say(w, 'Die Kurbel klemmt! Vertreibt den Gegner.', 'bad'); } }
    const p0 = b.mem.p ?? 0; b.mem.p = clamp(p0 + (stuck ? 0 : (dt / TIME) * (!running(w, b) ? QUIET : hand ? HANDS : 1)), 0, 1); if (Math.floor(b.mem.p * 14) > Math.floor(p0 * 14)) fx(w, i, 'crank_turn', 'physical', 1.2);
    const pct = Math.round(b.mem.p * 20) / 20; if (i.data.p !== pct) i.data.p = pct; i.data.spin = !stuck && b.mem.p < 1; hoist(w, b);
    if (b.mem.p >= 1 && !b.mem.up) { b.mem.up = true; i.prompt = ''; w.emit({ type: 'shake', x: i.x, z: i.z, power: 0.5 }); fx(w, targetOf(w, b) ?? i, 'chain_break', 'physical', 3); for (const a of w.state.actors) if (a.mem.brain === 'beat_jammer') a.mem.brain = undefined; }
    if (b.mem.up && !running(w, b)) endBeat(w, b);
  },
  can: (_w, b, i) => (i.data.role === 'snare' ? !i.data.wait : !b.mem.up),
  use(w, b, i) {
    if (i.data.role === 'snare') { useSnare(w, b, i); return; } fx(w, i, 'crank_turn', 'physical', 1.6); if (b.mem.on) return; b.mem.on = true;
    battle(w, b, troops(w, b, 0.75, 0.75), { onSpawn: (_w, a: Actor, k) => { if (k % 3 !== 0 || a.elite.length) return; a.mem.brain = 'beat_jammer'; a.mem.crank = { x: i.x, z: i.z }; } });
  },
  help: (w, b, a) => { const i = crankOf(w, b); return !b.quarry && b.mem.on && !b.mem.up && i && a.hp > a.stats.maxHp * 0.4 && !b.mem.handOf?.(w) && !w.players.some((p) => dist(p.x, p.z, i.x, i.z) < REACH + 1) ? { x: i.x + exact.sin(i.rot) * 1.9, z: i.z + exact.cos(i.rot) * 1.9 } : null; },
  aim(w, b) { if (b.quarry) return null; const i = crankOf(w, b); return b.mem.up ? { text: 'Besiegt die Übrigen', at: b.room } : { text: b.mem.on ? `${b.mem.stuck ? 'Macht die Kurbel frei' : b.opts.line ?? 'Beschützt die Kurbel'} · ${Math.round((b.mem.p ?? 0) * 100)} %` : 'Dreht die Kurbel', at: i }; },
  end(w, b) { b.mem.p = 1; hoist(w, b); },
});
