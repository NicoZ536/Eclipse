/** Höhepunkte der Zitadelle, zweite Reihe der freien Aufträge. Eine Zeile je Auftrag steht in docs/MISSIONEN.md. */
import { exact } from '../../../core/exact';
import type { Actor, MapRoom } from '../../../contracts/sim';
import { TAU, dist } from '../../../core/math';
import type { World } from '../../../sim/World';
import { fightIn, healOrb } from '../../../sim/world/api';
import { inRoom } from '../../../sim/world/encounters';
import { endRoom, questOf, tell } from '../../../sim/world/quests';
import { addMoment } from '../../../sim/world/quests/moments';
import { aid, boss, every, foes, fx, glow, mid, once, ringOut, shake, up } from './citadel';

/** Mitte der dichtesten Gegnergruppe im Raum */
function crowd(w: World, r: MapRoom, reach = 4): Actor | null {
  const l = foes(w, r.x, r.z, r.r + 4); let best: Actor | null = null, most = 0; for (const a of l) { const n = l.filter((o) => dist(o.x, o.z, a.x, a.z) < reach).length; if (n > most) { most = n; best = a; } } return best;
}
/** Im Wäschehof hängen nasse Laken. Eines nach dem anderen fällt auf die Angreifer, und darunter sehen sie nichts mehr. */
addMoment('cit_blankets', {
  tick(w, dt, m) {
    const r = endRoom(w); if (questOf(w).done < questOf(w).need || !fightIn(w, r.id) || !every(m, 'drop', dt, 8, 3)) return; const a = crowd(w, r); if (!a) return;
    if (once(m, 'told')) tell(w, 'Ein nasses Laken fällt von der Leine auf die Angreifer. Darunter sehen sie nichts mehr!', 'good');
    aid(w, { x: a.x, z: a.z, shape: { k: 'circle', r: 3.4 }, look: 'falling_cloth', element: 'physical', arm: 0.9, hit: 0.6, status: [{ id: 'stun', dur: 2.6 }, { id: 'dazzled', dur: 5 }] });
  },
});
/** Mit jeder Welle ist ein Blech Brot fertig. Der Duft lässt die Angreifer stehen bleiben, und wer am Ofen kämpft, bekommt etwas ab. */
const TRAYS = ['Das erste Blech ist fertig! Die Angreifer bleiben stehen und schnuppern.', 'Das zweite Blech ist fertig! Wieder schnuppern alle.', 'Das dritte Blech ist fertig! Ein Ritter hält sich den Bauch.'];
addMoment('cit_bread', {
  tick(w, dt, m) {
    const h = w.mem.hold as { lit?: boolean; wave?: number } | undefined, r = mid(w, 2), k = questOf(w).marks[2]!; if (!h?.lit || !h.wave || h.wave < 2) return; if (m.tray !== h.wave) { m.tray = h.wave; m.wait = 3.5; } if (!m.wait || (m.wait -= dt) > 0) return; m.wait = 0;
    tell(w, TRAYS[h.wave - 2] ?? TRAYS[0]!, 'good'); for (const x of [-2.4, 2.4]) healOrb(w, k.x + x, k.z + 3, 0.15); glow(w, k.x, k.z, 5, 14, 'sun_patch', 0.015); fx(w, 'shrine_bless', k.x, k.z, 4, 'fire');
    for (const p of up(w)) w.status(p, 'haste', 8); for (const a of foes(w, r.x, r.z, r.r + 6)) { a.action = null; w.status(a, 'stun', 2.8); }
  },
});
/** Wird es eng, wirft Corvin mit vollen Händen Gold, und die Verlorenen bücken sich danach. */
const GROANS = ['Corvin wirft Gold! Die Verlorenen bücken sich danach.', 'Corvin wirft noch mehr Gold und schaut dabei lieber nicht hin.', 'Corvin wirft Gold und zählt laut mit, was ihn das kostet.'];
addMoment('cit_treasure', {
  tick(w, dt, m) {
    const c = w.actor((w.mem.escort as { id?: number } | undefined)?.id ?? 0); if (!questOf(w).done || !c || c.dead) return; m.next = (m.next ?? 0) - dt; if (m.next > 0) return;
    const l = foes(w, c.x, c.z, 9).filter((a) => a.mem.alert); if (l.length < 3) return; m.next = 13; m.n = (m.n ?? -1) + 1; const x = l.reduce((s, a) => s + a.x, 0) / l.length, z = l.reduce((s, a) => s + a.z, 0) / l.length;
    tell(w, GROANS[m.n % GROANS.length]!, 'good'); fx(w, 'break_crate', c.x, c.z, 1.5, 'physical'); aid(w, { x, z, shape: { k: 'circle', r: 5 }, look: 'light_drop', element: 'physical', arm: 0.5, status: [{ id: 'stun', dur: 3 }, { id: 'vulnerable', dur: 4 }] });
  },
});
/** Haben sich die beiden gefunden, blüht der Irrgarten um sie herum auf, und das Licht wirft ihre Verfolger zurück. Im Pavillon tanzen sie. */
addMoment('cit_bride', {
  tick(w, dt, m) {
    const bride = w.actor((w.mem.escort as { id?: number } | undefined)?.id ?? 0); if (questOf(w).done < questOf(w).need || !bride || bride.dead || !every(m, 'bloom', dt, 5, 0.5)) return;
    if (once(m, 'told')) tell(w, 'Braut und Bräutigam gehen nebeneinander, und die Hecken fangen an zu blühen! Bleibt bei ihnen.', 'good');
    glow(w, bride.x, bride.z, 4.4, 9, 'sun_patch', 0.03); if (foes(w, bride.x, bride.z, 9).length) ringOut(w, bride.x, bride.z, 'sound_ring', 'spirit', 3, 3, 0.16, { hit: 0.8, push: 4, status: [{ id: 'stun', dur: 1.4 }] });
  },
  won(w, m) { const e = endRoom(w); m.dance = 8; tell(w, 'Die beiden tanzen im Pavillon, als wäre es noch der Abend von damals.', 'good'); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; glow(w, e.x + exact.sin(a) * 6, e.z + exact.cos(a) * 6, 2.2, 30, 'sun_patch'); } },
  always(w, dt, m) { if (!m.dance || (m.dance -= dt) <= 0) { m.dance = 0; return; } const e = endRoom(w); if (every(m, 'step', dt, 1.2, 0)) fx(w, 'shrine_bless', e.x + exact.sin(m.dance) * 3, e.z + exact.cos(m.dance) * 3, 2.4, 'spirit'); },
});
/** Der Große Wagen, gesehen auf dem Boden der Kuppel: vier Sterne im Kasten, drei in der Deichsel */
const WAIN = [[-8, -3], [-4.6, -4.4], [-1.4, -2.6], [2, -1.2], [2.6, 3.4], [7.4, 3.8], [8, -1.4]] as const, LINES = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] as const;
addMoment('cit_telescope', {
  tick(w, dt, m) {
    const r = endRoom(w); if (questOf(w).done < questOf(w).need || !fightIn(w, r.id) || !every(m, 'star', dt, 1.7, 1.5)) return; const at = (i: number) => ({ x: r.x + WAIN[i]![0], z: r.z + WAIN[i]![1] });
    if (once(m, 'told')) tell(w, 'Die Kuppel geht auf! Im Boden leuchten nacheinander sieben Sterne auf.', 'good'); m.n ??= 0;
    if (m.n < WAIN.length) { const p = at(m.n++); aid(w, { ...p, shape: { k: 'circle', r: 2 }, look: 'light_drop', element: 'arcane', arm: 0.6, hit: 1.2, status: [{ id: 'dazzled', dur: 3 }] }); w.spawnZone({ look: 'signal_light', element: 'arcane', team: 'heroes', ownerId: 0, ...p, shape: { k: 'circle', r: 1 }, life: (WAIN.length - m.n + 1) * 1.7 + 0.8 }); return; }
    m.n = 0; if (once(m, 'wain')) tell(w, 'Alle sieben leuchten! Sie verbinden sich zum Großen Wagen und verbrennen, wer auf den Linien steht.', 'good'); shake(w, r.x, r.z, 0.5);
    for (const [i, k] of LINES.entries()) { const a = at(k[0]), b = at(k[1]); aid(w, { ...a, rot: exact.atan2(b.x - a.x, b.z - a.z), shape: { k: 'rect', l: dist(a.x, a.z, b.x, b.z), w: 2.2 }, look: 'prism_ray', element: 'arcane', arm: 0.2 + i * 0.08, hit: 3, status: [{ id: 'dazzled', dur: 4 }] }); }
  },
});
/** Die drei Novizen stoßen einen Eisblock an. Er rutscht quer über die Laderampe und nimmt mit, wer im Weg steht, erst hin, dann zurück. */
addMoment('cit_novices', {
  tick(w, dt, m) {
    const r = endRoom(w), block = w.state.interactables.find((i) => i.id === m.ice); if (questOf(w).done < questOf(w).need || !fightIn(w, r.id)) return; const far = 10.5;
    if (!block) { const side = up(w)[0] && up(w)[0]!.x > r.x ? -1 : 1; m.dir = -side; m.ice = w.addInteractable({ kind: 'beat', x: r.x + side * far, z: r.z, rot: Math.PI / 2, radius: 0.1, state: 0, prompt: '', hold: 0, roomId: -1, data: { beat: -1, role: 'ice', k: 0, look: 'blocks', scale: 2 } }).id; return; }
    if (!m.run) { if (!every(m, 'push', dt, 7, 2)) return; tell(w, once(m, 'told') ? 'Die drei Novizen stoßen zusammen einen Eisblock an. Bahn frei!' : 'Der Eisblock rutscht wieder zurück. Bahn frei!', 'good'); m.run = true; m.hit = []; aid(w, { x: block.x, z: r.z, rot: (m.dir * Math.PI) / 2, shape: { k: 'rect', l: far * 2, w: 3.6 }, look: 'ice_flood', element: 'ice', arm: 0.9, life: 1.8 }); m.wait = 0.9; return; }
    if ((m.wait -= dt) > 0) return; block.x += m.dir * 13 * dt; const p = up(w)[0];
    for (const a of foes(w, block.x, block.z, 2.6)) if (p && !m.hit.includes(a.id)) { m.hit.push(a.id); w.damage(p, a, { amount: 3.2, element: 'ice', heavy: true, knockback: 4, canCrit: false, secondary: true }); if (!a.dead) w.status(a, 'stun', 2); }
    if ((block.x - r.x) * m.dir >= far) { block.x = r.x + m.dir * far; m.dir = -m.dir; m.run = false; shake(w, block.x, block.z, 0.6); fx(w, 'wall_crash', block.x, block.z, 2.5, 'ice'); }
  },
});
/** Mit jedem geschlossenen Riss wird ein Spiegel mehr wieder klar. Das Licht springt von einem zum nächsten und trifft, wer dazwischensteht. */
addMoment('cit_mirrors', {
  mark(w, n) { const g = questOf(w).marks[n]!; fx(w, 'glass_clink', g.x, g.z, 5, 'arcane'); shake(w, g.x, g.z, 0.4); tell(w, n ? 'Noch mehr Spiegel sind wieder klar. Das Licht springt jetzt hin und her!' : 'Die Spiegel sind wieder klar! Sie werfen Licht auf eure Gegner.', 'good'); },
  tick(w, dt, m) {
    const n = questOf(w).done, p = up(w)[0]; if (!n || !p) return; const l = foes(w, p.x, p.z, 13).filter((a) => a.mem.alert); if (!l.length || !every(m, 'ray', dt, 6.4 - n, 1.2)) return;
    let from = { x: p.x + exact.sin(m.n ?? 0) * 7, z: p.z + exact.cos(m.n ?? 0) * 7 }; m.n = (m.n ?? 0) + 2.4; // jeder Strahl beginnt, wo der vorige endet
    for (let k = 0; k <= n; k++) { const a = l[(k * 2) % l.length]!, d = Math.max(4, dist(from.x, from.z, a.x, a.z) + 2), rot = exact.atan2(a.x - from.x, a.z - from.z); aid(w, { ...from, rot, shape: { k: 'rect', l: d, w: 1.8 }, look: 'prism_ray', element: 'arcane', arm: 0.45 + k * 0.18, hit: 1.4, status: [{ id: 'dazzled', dur: 4 }] }); from = { x: from.x + exact.sin(rot) * d, z: from.z + exact.cos(rot) * d }; }
  },
});
/** Hat der Puppenspieler auf der Bühne nur noch ein Fünftel seines Lebens, reißt sich die falsche Talla von den Fäden los und verprügelt ihn. */
addMoment('cit_puppets', {
  tick(w, _dt, m) {
    const a = boss(w), r = mid(w, 2); if (!a || !inRoom(r, a)) return; const lead = up(w)[0]; if (!lead || a.hp > a.stats.maxHp * 0.2 /* er kommt mit einem Drittel auf die Bühne */ || !once(m, 'free')) return;
    const p = w.freeSpot(r.x - 5, r.z - 8, 0.5, r), t = w.spawnSummon('beat_friend', lead, p.x, p.z); t.name = 'Die falsche Talla'; t.npc = 'talla'; t.stats.maxHp = Math.round(lead.stats.maxHp * 2.4); t.hp = t.stats.maxHp; t.stats.power *= 1.5;
    tell(w, 'Die falsche Talla reißt sich von ihren Fäden los und verprügelt den Puppenspieler!', 'good'); fx(w, 'chain_break', p.x, p.z, 4, 'physical'); shake(w, p.x, p.z, 0.6); a.action = null; w.status(a, 'stun', 3); w.status(a, 'vulnerable', 8);
    for (const e of foes(w, r.x, r.z, r.r + 4)) if (e !== a) w.status(e, 'stun', 3); // ohne Fäden stehen auch die anderen Puppen still
  },
});
