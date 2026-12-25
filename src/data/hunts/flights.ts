/**
 * Die Flucht der Hauptleute: was jeder auf dem Weg vom Lager ins Versteck hinter sich wirft und wer ihm unterwegs den Rücken deckt.
 * Jeder bleibt dabei bei dem, was ihn auch im Kampf ausmacht: Wer hier aufpasst, kennt seine Gewohnheit, bevor es ernst wird. Den Lauf selbst führt data/quests/captain.
 */
import type { CaptainId, SoldierId } from '../../contracts/ids';
import type { Actor } from '../../contracts/sim';
import { angleTo, dist } from '../../core/math';
import { area, callMinions, ringWave, shot } from '../../sim/ai/kit';
import type { World } from '../../sim/World';
import { healOrb } from '../../sim/world/api';
import { lay } from '../bosses/cap_ferryman';

export interface Flight {
  /** Sekunden zwischen zwei Einlagen */ gap: number; /** `k` zählt mit, `h` = nächster Held */ act(w: World, a: Actor, k: number, h: Actor): void;
  /** Wer ihn unterwegs deckt, je bis zu vier Spieler */ rest: SoldierId[]; /** Meldung, wenn er dort stehen bleibt */ halt: string;
}
const at = (a: { x: number; z: number }, dir: number, d: number) => ({ x: a.x + Math.sin(dir) * d, z: a.z + Math.cos(dir) * d });
const say = (w: World, text: string) => { for (const p of w.players) w.toast(p.id, text, 'info'); };
/** Richtung vom Hauptmann zum Helden */ const to = (a: Actor, h: Actor) => angleTo(a.x, a.z, h.x, h.z);

export const FLIGHTS: Record<CaptainId, Flight> = {
  /** Rurik pfeift immer wieder einen Hund zurück, der die Verfolger aufhalten soll. */
  cap_houndmaster: { gap: 4.5, rest: ['war_hound', 'war_hound', 'war_hound', 'sol_pike', 'war_hound'], halt: 'Rurik lässt die Hunde von der Leine!', act(w, a) { w.emit({ type: 'fx', fx: 'hound_whistle', x: a.x, z: a.z, r: 6, element: 'physical' }); callMinions(w, a, 'war_hound', 1, 2); } },
  /** Gerlind wirft Wimpel mit Eisenspitzen auf den Weg. */
  cap_banner: { gap: 1.7, rest: ['sol_drum', 'sol_pike', 'sol_pike', 'sol_shield', 'sol_pike'], halt: 'Gerlind ruft ihre Leute zusammen!', act(w, a, k, h) { const p = k % 2 ? { x: a.x, z: a.z } : at(h, h.facing, 1.5); w.emit({ type: 'fx', fx: 'pennant_throw', x: a.x, z: a.z, r: 1, element: 'physical', x2: p.x, z2: p.z }); area(w, a, { ...p, shape: { k: 'circle', r: 1.9 }, look: 'pennant_drop', element: 'physical', arm: 1.2, dmg: 0.7, heavy: true }); } },
  /** Baldurs Schild reißt beim Schleifen das Pflaster auf. */
  cap_shield: { gap: 1.1, rest: ['sol_crossbow', 'sol_shield', 'sol_crossbow', 'sol_medic', 'sol_shield'], halt: 'Baldur stellt seinen Schild quer!', act(w, a, k, h) { const d = to(a, h); for (const o of k % 3 ? [0] : [-0.5, 0.5]) area(w, a, { ...at(a, d + o, 2.2), rot: d + o, shape: { k: 'rect', l: 3.4, w: 1.8 }, look: 'cobble_burst', element: 'physical', arm: 0.9, dmg: 0.6, heavy: true, knockback: 1 }); } },
  /** Tjark trommelt weiter: Drei Schläge hört man nur, der vierte ist eine Welle. */
  cap_drummer: { gap: 0.9, rest: ['sol_pike', 'sol_drum', 'sol_pike', 'sol_hook', 'sol_pike'], halt: 'Tjark trommelt seine Leute herbei!', act(w, a, k) { const n = (k % 4) + 1; w.emit({ type: 'fx', fx: 'kettle_beat', x: a.x, z: a.z, r: n, element: 'physical' }); if (n === 4) ringWave(w, a, { look: 'rust_ring', element: 'physical', radii: [2.4, 5.4, 8.4], width: 1.5, delay: 0.45, arm: 0.9, dmg: 0.6, heavy: true }); } },
  /** Imke zieht nasse Bahnen, auf denen die Verfolger wegrutschen. */
  cap_ferryman: { gap: 2.4, rest: ['sol_hook', 'sol_pike', 'sol_hook', 'sol_crossbow', 'sol_pike'], halt: 'Imke wirft den Anker und dreht sich um!', act(w, a, _k, h) { lay(w, a, to(a, h), 0.12); } },
  /** Veit verbindet sich: Er heilt, bis ihn ein Treffer stört. Hinter ihm bleiben Ätherwolken. */
  cap_surgeon: { gap: 1.5, rest: ['sol_medic', 'sol_shield', 'sol_pike', 'sol_medic', 'sol_hook'], halt: 'Veit lässt sich frisch verbinden. Stört ihn!', act(w, a, k) {
    const top = a.stats.maxHp * 0.55; if (a.hp >= (a.mem.fledHp ?? 0) - 1 && a.hp < top) { w.heal(null, a, Math.min(top - a.hp, a.stats.maxHp * 0.012)); w.emit({ type: 'fx', fx: 'bandage_beam', x: a.x, z: a.z, r: 0.6, element: 'spirit', x2: a.x, z2: a.z }); } a.mem.fledHp = a.hp;
    if (k % 2) area(w, a, { x: a.x, z: a.z, shape: { k: 'circle', r: 2.2 }, look: 'ether_cloud', element: 'poison', arm: 1.1, life: 3.5, every: 0.5, dmg: 0.12, status: [{ id: 'chill', dur: 1.5 }] });
  } },
  /** Alma legt eine Reihe Ladungen, die nacheinander hochgehen. */
  cap_powder: { gap: 1.3, rest: ['sol_sapper', 'sol_crossbow', 'sol_pike', 'sol_crossbow', 'sol_sapper'], halt: 'Alma schlägt neue Lunten an!', act(w, a, k, h) { const p = k % 3 === 2 ? { x: h.x, z: h.z } : { x: a.x, z: a.z }; if (k % 3 === 2) w.emit({ type: 'fx', fx: 'barrel_toss', x: a.x, z: a.z, r: 0.6, element: 'fire', x2: p.x, z2: p.z }); area(w, a, { ...p, shape: { k: 'circle', r: 2.4 }, look: 'fuse_charge', element: 'fire', arm: 1.35, dmg: 0.8, heavy: true, knockback: 1.6, mem: { onArm: (_w: World, z: { x: number; z: number }) => w.emit({ type: 'fx', fx: 'powder_blast', x: z.x, z: z.z, r: 2.1, element: 'fire' }) } }); } },
  /** Bodos Ketten peitschen beim Laufen rechts und links über den Weg; in der Mitte ist man sicher. */
  cap_chainer: { gap: 1.8, rest: ['sol_hook', 'sol_shield', 'sol_drum', 'sol_hook', 'sol_pike'], halt: 'Bodo bleibt stehen und holt weit aus!', act(w, a, _k, h) { const d = to(a, h), n = { x: Math.cos(d), z: -Math.sin(d) }; for (const s of [-1, 1]) area(w, a, { x: a.x + n.x * s * 1.9, z: a.z + n.z * s * 1.9, rot: d, shape: { k: 'rect', l: 8.5, w: 1.9 }, look: 'chain_lash', element: 'physical', arm: 1, dmg: 0.8, heavy: true, knockback: 1 }); } },
  /** Selma schießt im Laufen: ein Bolzen auf den Nächsten, dazwischen Krähenfüße. */
  cap_watcher: { gap: 1.9, rest: ['sol_shield', 'sol_crossbow', 'sol_shield', 'sol_crossbow', 'sol_medic'], halt: 'Selma legt an. Bleibt in Bewegung!', act(w, a, k, h) { const d = to(a, h); if (k % 2) area(w, a, { ...at(a, d, 1), shape: { k: 'circle', r: 2 }, look: 'caltrops', element: 'physical', arm: 0.5, life: 5, every: 0.6, dmg: 0.14, status: [{ id: 'chill', dur: 1 }] }); else { w.emit({ type: 'fx', fx: 'scope_glint', x: a.x, z: a.z, r: 1, element: 'physical', dir: d }); shot(w, a, { look: 'watch_bolt', element: 'physical', dir: d, speed: 13, dmg: 0.75, heavy: true, life: 1.8 }); } } },
  /** Hanno lässt Spiegelbilder in falsche Richtungen laufen. Sie zerspringen von selbst. */
  cap_twins: { gap: 2.6, rest: ['sol_pike', 'sol_shield', 'sol_crossbow', 'sol_drum', 'sol_pike'], halt: 'Hanno verbeugt sich und lässt andere kämpfen!', act(w, a, k, h) { const d = to(a, h) + (k % 2 ? 0.5 : -0.5); w.emit({ type: 'fx', fx: 'mirror_shatter', ...at(a, d, 2), r: 1.4, element: 'arcane' }); for (const o of [-0.45, 0, 0.45]) shot(w, a, { look: 'mirror_shard', element: 'arcane', dir: to(a, h) + o, speed: 9, dmg: 0.45, life: 1.7 }); } },
  /** Ottmar verliert Vorräte. Die Würste helfen den Verfolgern, die Kisten nicht. */
  cap_quarter: { gap: 1.8, rest: ['sol_shield', 'sol_pike', 'sol_sapper', 'sol_medic', 'sol_pike'], halt: 'Ottmar muss verschnaufen!', act(w, a, k, h) { if (k % 3 === 0) { healOrb(w, a.x, a.z, 0.06); if (k === 0) say(w, 'Ottmar verliert Würste. Greift zu!'); return; } const p = at(h, to(h, a), Math.min(2.5, dist(a.x, a.z, h.x, h.z))); w.emit({ type: 'fx', fx: 'stores_toss', x: a.x, z: a.z, r: 0.6, element: 'physical', x2: p.x, z2: p.z }); area(w, a, { ...p, shape: { k: 'circle', r: 1.9 }, look: 'stores_drop', element: 'physical', arm: 1.1, dmg: 0.7, heavy: true }); } },
};
