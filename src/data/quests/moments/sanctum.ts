/** Höhepunkte des Versunkenen Heiligtums: je Auftrag ein Moment, den es nur dort gibt. Rahmen: sim/world/quests/moments. */
import { exact as Math } from '../../../core/exact';
import type { Actor } from '../../../contracts/sim';
import type { Element } from '../../../contracts/ids';
import { TAU, angleTo, dist } from '../../../core/math';
import type { World } from '../../../sim/World';
import { fightIn, healOrb, roomById } from '../../../sim/world/api';
import { fightsOf, inRoom } from '../../../sim/world/encounters';
import { endRoom, markRooms, questOf, tell } from '../../../sim/world/quests';
import { beatAt } from '../../../sim/world/quests/beats';
import { addScene as add } from '../../../sim/world/quests/moments';
import { banish, fx, stalk } from '../../events/kit';

type At = { x: number; z: number };
const last = (w: World) => markRooms(w).at(-1)!;
const foes = (w: World, at: At, r: number): Actor[] => w.query(at.x, at.z, r, (a) => a.team === 'foes' && !a.dead);
/** Läuft im Raum die letzte Welle und steht sie schon? */
const lastWave = (w: World, roomId: number): boolean => { const f = fightIn(w, roomId); return !!f && f.active && f.wave >= f.waves.length - 1 && f.ids.some((i) => { const a = w.actor(i); return !!a && !a.dead; }); };
/** Die Beute steht im letzten Raum und hat höchstens noch diesen Anteil ihres Lebens */
const cornered = (share: number) => (w: World): boolean => { const a = w.actor(w.state.run.bossId), m = w.mem.hunt; return !!a && !a.dead && m?.at === markRooms(w).length - 1 && a.hp <= a.stats.maxHp * share; };
const prey = (w: World) => w.actor(w.state.run.bossId);
const plain = (w: World, a: Actor) => !a.elite.length && !a.boss && !a.midboss && a.id !== w.state.run.bossId;
/** Trifft Gegner mit einem Anteil ihres höchsten Lebens; Beute und Starke nur zu einem Bruchteil */
const hurt = (w: World, a: Actor, k: number, element: Element) => { w.damage(null, a, { amount: a.stats.maxHp * (plain(w, a) ? k : a.id === w.state.run.bossId ? k * 0.12 : k * 0.4), flat: true, element, canCrit: false, secondary: true }); };
const burst = (w: World, at: At, r: number, k: number, name: string, element: Element) => { fx(w, at, name, element, r); w.emit({ type: 'shake', x: at.x, z: at.z, power: 0.7 }); for (const a of foes(w, at, r)) hurt(w, a, k, element); };
/** Eine Welle läuft in Richtung `dir` durch den Raum und nimmt Gegner mit */
function surge(w: World, r: At & { r: number }, dir: number, k: number) {
  const v = 9, fxd = Math.sin(dir), fz = Math.cos(dir), seen: number[] = [];
  w.spawnZone({ look: 'tidal_wave', element: 'ice', team: 'heroes', ownerId: 0, x: r.x - fxd * (r.r + 3), z: r.z - fz * (r.r + 3), rot: dir, shape: { k: 'rect', l: 2.4, w: r.r * 2 }, arm: 0.8, life: (2 * r.r + 6) / v, tags: ['tide'], mem: { onTick: (w2: World, z: At, dt: number) => {
    z.x += fxd * v * dt; z.z += fz * v * dt; for (const a of foes(w2, r, r.r + 4)) { const along = (a.x - z.x) * fxd + (a.z - z.z) * fz; if (seen.includes(a.id) || along < -1.5 || along > 1.8) continue; seen.push(a.id); hurt(w2, a, k, 'ice'); if (!a.dead) w2.push(a, dir, plain(w2, a) ? 5 : 1); }
  } } });
}
/** Verbündete Seelen für den Rest des Kampfs */
function allies(w: World, at: At, names: string[], sec: number, npc?: string) { const lead = w.players.find((p) => w.isAlive(p)) ?? w.players[0]!; for (const [i, name] of names.entries()) { const a = (i / names.length) * TAU, p = w.freeSpot(at.x + Math.sin(a) * 2.4, at.z + Math.cos(a) * 2.4, 0.5), s = w.spawnSummon('spirit_guard', lead, p.x, p.z, sec); s.name = name; if (npc) s.npc = npc; fx(w, p, 'soul_rise', 'spirit', 1.6); } }
const lighten = (w: World, at: At, r: number, frac: number) => { for (const p of w.heroes) if (w.isAlive(p) && dist(p.x, p.z, at.x, at.z) < r) w.heal(null, p, p.stats.maxHp * frac); };

// ---------------------------------------------------------------- Geschichte
add('sanctum_sluices', { when: (w) => lastWave(w, last(w).id), run(w) { const r = last(w); tell(w, 'Das große Tor bricht! Das Wasser reißt die Ertrunkenen mit!'); surge(w, r, Math.PI / 4, 0.75); } });
add('sanctum_brother', { when: (w) => lastWave(w, last(w).id), run(w) {
  const r = last(w), j = w.state.interactables.find((i) => i.data.npc === 'joren') ?? r; tell(w, 'Joren singt das Lied, mit dem Maera ihn als Kind zu Bett gebracht hat. Die Ertrunkenen legen sich hin.'); fx(w, j, 'shrine_bless', 'spirit', r.r);
  banish(w, foes(w, r, r.r + 4).filter((a) => plain(w, a)).map((a) => a.id), 'spirit'); for (const a of foes(w, r, r.r + 4)) { w.status(a, 'stun', 4); w.status(a, 'vulnerable', 10); }
} });
add('sanctum_priest', { when: cornered(0.2), run(w) { // die Wachen steigen von den Sockeln
  const r = last(w); tell(w, 'Die steinernen Wachen steigen von ihren Sockeln!', 'bad'); w.emit({ type: 'shake', x: r.x, z: r.z, power: 0.9 }); for (const k of [-1, 1]) { const p = w.freeSpot(r.x + 3, r.z + k * r.r * 0.6, 0.8), a = w.spawnEnemy('cursed_knight', p.x, p.z, { level: w.mem.level, look: 'emerge', roomId: r.id }); a.name = 'Steinerne Wache'; a.stats.maxHp *= 0.55; a.hp = a.stats.maxHp; a.mem.alert = true; fightIn(w, r.id)?.ids.push(a.id); fx(w, p, 'wall_crumble', 'physical', 2.4); }
} });
add('sanctum_notebooks', { when: (w) => lastWave(w, endRoom(w).id), for: 12, run(w) { const e = endRoom(w); tell(w, 'Elins Seele schlägt ihr Heft auf und liest laut vor. Die Angreifer bleiben stehen und hören zu!'); fx(w, e, 'shrine_bless', 'arcane', e.r); allies(w, e, ['Elins Seele'], 14, 'lost_soul'); },
  tick(w) { const e = endRoom(w); for (const a of foes(w, e, e.r + 3)) { w.status(a, 'slow', 0.5); w.status(a, 'vulnerable', 0.5); } } });
add('sanctum_bells', { when: (w) => { if (w.mem.chase === undefined) return false; const e = endRoom(w), l = last(w), p = w.players.find((o) => w.isAlive(o)); return !!p && dist(p.x, p.z, e.x, e.z) < dist(l.x, l.z, e.x, e.z) * 0.62; }, run(w) {
  tell(w, 'Die große Glocke im See antwortet! Ihr Klang wirft alle Verfolger um.'); const p = w.players.find((o) => w.isAlive(o))!; fx(w, p, 'bell_ring', 'arcane', 18); w.emit({ type: 'shake', x: p.x, z: p.z, power: 1 }); for (const a of foes(w, p, 26)) { hurt(w, a, 0.45, 'arcane'); if (!a.dead) { w.status(a, 'stun', 4); w.push(a, angleTo(p.x, p.z, a.x, a.z), 3); } }
} });
/** Das Orakel sagt jede Gruppe an, bevor sie da ist: Was es sagt, stimmt immer. */
add('sanctum_oracle', { when: (w) => fightsOf(w).some((f) => f.active), for: 1e9, run(w) { w.mem.foretold = {}; foretell(w); }, tick: (w) => foretell(w) });
const WORD = ['niemand', 'einer', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'];
function foretell(w: World) {
  const f = fightsOf(w).find((o) => o.active && !o.done && roomById(w, o.roomId)?.type !== 'boss'), told = w.mem.foretold as Record<number, number>; if (!f || (told[f.roomId] ?? -1) >= f.wave) return; told[f.roomId] = f.wave; const next = f.waves[f.wave + 1];
  tell(w, next?.length ? `Das Orakel ruft: „Nach diesen ${next.length === 1 ? 'kommt noch einer' : `kommen noch ${WORD[next.length] ?? next.length}`}. Ich habe es gesehen!“` : 'Das Orakel ruft: „Das waren alle hier. Aber an mir kommt ihr nicht vorbei!“', next?.length ? 'bad' : 'info');
}

// ---------------------------------------------------------------- freie Aufträge
add('sanctum_pearls', { when: (w) => lastWave(w, last(w).id), for: 2.2, run(w) { const r = last(w); tell(w, 'Die Riesenmuschel holt Luft! Haltet Abstand, gleich klappt sie zu.', 'bad'); w.spawnZone({ look: 'undertow', element: 'ice', team: 'foes', ownerId: 0, x: r.x - 3, z: r.z - 8, shape: { k: 'circle', r: 9 }, arm: 0, life: 2.1, tags: ['global'], mem: {} }); },
  tick(w, t, dt) { const r = last(w), at = { x: r.x - 3, z: r.z - 7 }; for (const a of foes(w, r, r.r + 3)) if (dist(a.x, a.z, at.x, at.z) > 1) w.push(a, angleTo(a.x, a.z, at.x, at.z), (plain(w, a) ? 6 : 2) * dt); if (t > 2.1 && !w.mem.snapped) { w.mem.snapped = true; burst(w, at, 5.5, 0.85, 'wall_crumble', 'physical'); } } });
add('sanctum_water', { when: (w) => !!fightIn(w, last(w).id) && questOf(w).done >= 3, for: 30, run(w) { tell(w, 'Der Krug tropft! Die Verlorenen folgen den Tropfen und rutschen auf den Pfützen aus.'); w.mem.drip = 0; }, // Pfützen auf der Spur der Helden
  tick(w, _t, dt) { if ((w.mem.drip -= dt) > 0) return; w.mem.drip = 1.4; const p = w.players.find((o) => w.isAlive(o)); if (!p) return; w.spawnZone({ look: 'cold_spring', element: 'ice', team: 'heroes', ownerId: 0, x: p.x, z: p.z, shape: { k: 'circle', r: 1.7 }, arm: 0, life: 9, tags: ['puddle'], mem: { onTick: (w2: World, z: At) => { for (const a of foes(w2, z, 1.7)) { w2.status(a, 'slow', 0.6); if (!w2.has(a, 'wet')) { w2.status(a, 'wet', 5); if (plain(w2, a)) w2.status(a, 'stun', 0.8); } } } } }); } });
add('sanctum_fishers', { when: (w) => questOf(w).done >= 1 /* den zweiten Käfig darf man auch später öffnen */ && !!fightIn(w, markRooms(w)[2]!.id), run(w) { const r = markRooms(w)[2]!; tell(w, 'Der leere Käfig reißt sich am Ladebaum los und fegt über das Deck!'); surge(w, r, 0, 0.6); w.emit({ type: 'shake', x: r.x, z: r.z, power: 0.9 }); } });
add('sanctum_pilgrims', { when: (w) => lastWave(w, endRoom(w).id), for: 14, run(w) { const e = endRoom(w); tell(w, 'Die Pilger beten zusammen. In ihrem Lichtkreis seid ihr sicher!', 'good'); w.spawnZone({ look: 'protect_field', element: 'spirit', team: 'heroes', ownerId: 0, x: e.x, z: e.z, shape: { k: 'circle', r: 5 }, arm: 0, life: 14, tags: [], mem: {} }); w.mem.prayer = 0; },
  tick(w, _t, dt) { if ((w.mem.prayer -= dt) > 0) return; w.mem.prayer = 1; const e = endRoom(w); lighten(w, e, 5, 0.05); for (const a of foes(w, e, 5)) { hurt(w, a, 0.12, 'spirit'); if (!a.dead) w.push(a, angleTo(e.x, e.z, a.x, a.z), 1.2); } } });
add('sanctum_painters', { when: (w) => lastWave(w, endRoom(w).id), run(w) { const e = endRoom(w); tell(w, 'Ein Zeichner malt schnell einen Ritter an die Wand. Der Ritter steigt heraus und kämpft für euch!', 'good'); fx(w, e, 'eclipse_burst', 'arcane', 4); allies(w, e, ['Der gezeichnete Ritter', 'Der zweite Entwurf'], 25); } });
add('sanctum_altars', { when: (w) => w.mem.chase !== undefined, run(w) { const r = last(w), p = w.players.find((o) => w.isAlive(o))!; tell(w, 'Alle Särge gehen gleichzeitig auf! Lauft!', 'bad'); w.emit({ type: 'shake', x: r.x, z: r.z, power: 1 }); for (const c of w.map.props.filter((o) => o.kind === 'coffin' && dist(o.x, o.z, r.x, r.z) < r.r + 1)) fx(w, c, 'dirt_burst', 'shadow', 1.6); const ids = stalk(w, p, 'shadeling', 6, 8); w.mem.chasers = [...((w.mem.chasers as number[]) ?? []), ...ids]; } });
add('sanctum_crystals', { when: (w) => w.mem.chase !== undefined, for: 16, run(w) { tell(w, 'Der letzte Kristall splittert und reißt die anderen mit! Lauft, hinter euch fliegt alles in die Luft!', 'bad'); w.mem.shards = 0.4; w.mem.shattered = []; },
  tick(w, _t, dt) { // immer der nächste Kristall hinter den Helden: Er trifft nur Verfolger
    if ((w.mem.shards -= dt) > 0) return; w.mem.shards = 0.8; const p = w.players.find((o) => w.isAlive(o)); if (!p) return; const e = endRoom(w), done = w.mem.shattered as number[], own = dist(p.x, p.z, e.x, e.z);
    let best = -1, bd = 22; w.map.props.forEach((o, i) => { if (o.kind !== 'crystal_blue' || done.includes(i) || dist(o.x, o.z, e.x, e.z) < own) return; const d = dist(o.x, o.z, p.x, p.z); if (d < bd) { bd = d; best = i; } }); if (best < 0) return; done.push(best); burst(w, w.map.props[best]!, 5, 0.6, 'ice_break', 'ice');
  } });
add('sanctum_ferryman', { when: (w) => { const m = w.mem.hunt; return !!prey(w) && m?.at === markRooms(w).length - 1; }, for: 1e9, run(w) { tell(w, 'Das Floß treibt mitten im Strom und schaukelt. Haltet euch von der tiefen Seite fern!', 'bad'); w.mem.rock = 6; w.mem.tilt = 0; }, // das Deck kippt abwechselnd zu beiden Seiten
  tick(w, _t, dt) { const r = last(w); if (!prey(w)) return; if (w.mem.tilt > 0) { w.mem.tilt -= dt; for (const a of w.query(r.x, r.z, r.r + 4, (o) => !o.dead && o.stats.moveSpeed > 0)) w.push(a, w.mem.lean, (a.team === 'foes' ? 2.6 : 1.7) * dt); return; } if ((w.mem.rock -= dt) > 0) return; w.mem.rock = 7; w.mem.tilt = 1.6; w.mem.lean = (w.mem.lean ?? 0) + Math.PI; w.emit({ type: 'shake', x: r.x, z: r.z, power: 0.6 }); fx(w, { x: r.x + Math.sin(w.mem.lean) * r.r, z: r.z + Math.cos(w.mem.lean) * r.r }, 'water_burst', 'ice', 5); } });
add('sanctum_liar', { when: cornered(0.22), run(w) { const r = last(w); tell(w, 'Seine Zuhörer haben genug gehört. Sie glauben ihm nicht mehr und helfen euch!', 'good'); banish(w, foes(w, r, r.r + 5).filter((a) => plain(w, a)).map((a) => a.id), 'spirit'); allies(w, r, ['Enttäuschter Zuhörer', 'Enttäuschte Zuhörerin', 'Enttäuschter Zuhörer'], 30, 'lost_soul'); } });
add('sanctum_shell', { when: cornered(0.24), run(w) { const r = last(w), a = prey(w)!; tell(w, 'Der Muschelriese zieht sich in seine Muscheln zurück und rollt los, mitten durch seine eigenen Leute!', 'bad'); surge(w, r, angleTo(a.x, a.z, r.x, r.z), 0.9); w.status(a, 'vulnerable', 10); w.status(a, 'stun', 3); w.emit({ type: 'shake', x: r.x, z: r.z, power: 1 }); } });
add('sanctum_visit', { when: (w) => lastWave(w, last(w).id) || (beatAt(w, 2)?.phase === 'run' && beatAt(w, 2)!.t > 8), for: 9, run(w) { tell(w, 'Ysolde liest die Inschrift laut vor, und die Runen im Wasser fangen an zu leuchten. Sie treffen eure Gegner!', 'good'); w.mem.runes = 0; },
  tick(w, _t, dt) { if ((w.mem.runes -= dt) > 0) return; w.mem.runes = 1.5; const r = last(w); for (const a of foes(w, r, r.r + 4)) { fx(w, a, 'seal_break', 'arcane', 1.6); hurt(w, a, 0.16, 'arcane'); } } });
add('sanctum_boat', { when: (w) => (w.mem.hold?.wave ?? 0) >= 6, run(w) { const r = last(w), d = Math.PI / 2; tell(w, 'Corvins Boot taucht im Dunkeln auf, rammt den Steg und wirft die Angreifer ins Wasser!'); const at = { x: r.x + r.r * 0.75, z: r.z + 6 }; w.addInteractable({ kind: 'quest', x: r.x + r.r + 4, z: r.z + 7, rot: d, radius: 0.1, state: 2, prompt: '', hold: 0, roomId: -1, data: { n: -1, look: 'boat', scale: 1.6 } }); surge(w, r, -d, 0.45); fx(w, at, 'water_burst', 'ice', 6); } });
add('sanctum_copper', { when: (w) => lastWave(w, endRoom(w).id), for: 1.7, run(w) { const e = endRoom(w), l = foes(w, e, e.r + 3), at = l.map((a) => ({ x: a.x, z: a.z, n: l.filter((o) => dist(o.x, o.z, a.x, a.z) < 5).length })).sort((a, b) => b.n - a.n)[0] ?? e; tell(w, 'Der letzte Dachbalken knirscht. Gleich fällt er auf die Angreifer!'); w.mem.beam = { x: at.x, z: at.z }; w.spawnZone({ look: 'boulder', element: 'physical', team: 'heroes', ownerId: 0, x: at.x, z: at.z, shape: { k: 'circle', r: 5.5 }, arm: 1.6, life: 0.4, tags: [], mem: {} }); },
  tick(w, t) { if (t > 1.6 && w.mem.beam) { burst(w, w.mem.beam, 5.5, 0.85, 'wall_crumble', 'physical'); w.mem.beam = undefined; } } });
add('sanctum_blackwater', { when: (w) => questOf(w).done >= 1 && !!w.mem.dark?.busy, run(w) { // je Held ein Schatten mit seinem Namen
  const p = w.players.find((o) => w.isAlive(o)); if (!p) return; const r = markRooms(w).find((o) => inRoom(o, p, 3)) ?? last(w); tell(w, 'Aus dem schwarzen Becken steigen eure eigenen Schatten!', 'bad'); for (const h of w.players) { const s = w.freeSpot(h.x - 4, h.z - 4, 0.5), a = w.spawnEnemy('shadow_hunter', s.x, s.z, { level: w.mem.level, look: 'emerge', roomId: r.id }); a.name = `Schatten von ${h.name}`; a.stats.maxHp *= 0.6; a.hp = a.stats.maxHp; a.stats.power *= 0.8; a.mem.alert = true; a.mem.threat = { [h.id]: 30 }; fightIn(w, r.id)?.ids.push(a.id); fx(w, s, 'eclipse_burst', 'shadow', 2); }
} });
add('sanctum_talla', { when: (w) => lastWave(w, last(w).id), run(w) { tell(w, 'Jonna, Pell und Oda stehen noch einmal auf. Diesmal kämpfen sie an eurer Seite!', 'good'); allies(w, last(w), ['Jonna', 'Pell', 'Oda'], 40); } });
add('ash_corals', { when: (w) => lastWave(w, last(w).id), for: 10, run(w) { const r = last(w); tell(w, 'Die Heilkorallen blühen auf! Ihr Duft schließt eure Wunden.', 'good'); lighten(w, r, r.r + 5, 0.3); healOrb(w, r.x, r.z, 0.2); w.spawnZone({ look: 'life_thread', element: 'spirit', team: 'heroes', ownerId: 0, x: r.x, z: r.z, shape: { k: 'circle', r: 7 }, arm: 0, life: 10, tags: [], mem: {} }); w.mem.bloom = 1; }, tick(w, _t, dt) { if ((w.mem.bloom -= dt) > 0) return; w.mem.bloom = 1; lighten(w, last(w), 7, 0.03); } });
add('ash_netman', { when: cornered(0.22), run(w) { const a = prey(w)!; tell(w, 'Der Netzfischer wirft sein Netz und verfängt sich selbst darin. Schlagt zu!', 'good'); fx(w, a, 'chain_break', 'physical', 3); w.spawnZone({ look: 'snare', element: 'physical', team: 'heroes', ownerId: 0, x: a.x, z: a.z, shape: { k: 'circle', r: 2 }, arm: 0, life: 6, tags: [], mem: {} }); w.status(a, 'stun', 5); w.status(a, 'vulnerable', 8); } });
/** Die Glocke in der Mitte bleibt trocken, der Rest der Kammer läuft voll. */
add('cit_divers', { when: (w) => lastWave(w, endRoom(w).id), for: 7, run(w) { const e = endRoom(w); tell(w, 'Die Kammer läuft voll! Stellt euch in die Mitte unter die Taucherglocke.', 'bad'); w.spawnZone({ look: 'safe_bubble', element: 'spirit', team: 'heroes', ownerId: 0, x: e.x, z: e.z, shape: { k: 'circle', r: 3.6 }, arm: 0, life: 6.6, tags: ['bubble'], mem: {} }); w.spawnZone({ look: 'drowning_flood', element: 'ice', team: 'foes', ownerId: 0, x: e.x, z: e.z, shape: { k: 'circle', r: e.r + 3 }, arm: 6, life: 0.8, tags: ['global', 'flood'], mem: {} }); w.mem.bell = false; },
  tick(w, t) { if (t < 6 || w.mem.bell) return; w.mem.bell = true; const e = endRoom(w); fx(w, e, 'flood_burst', 'ice', e.r); w.emit({ type: 'shake', x: e.x, z: e.z, power: 1 }); for (const a of foes(w, e, e.r + 4)) if (dist(a.x, a.z, e.x, e.z) > 3.6 || plain(w, a)) hurt(w, a, 1, 'ice'); for (const h of w.heroes) if (w.isAlive(h) && dist(h.x, h.z, e.x, e.z) > 3.9 && dist(h.x, h.z, e.x, e.z) < e.r + 3) w.damage(null, h, { amount: h.stats.maxHp * 0.25, flat: true, element: 'ice', canCrit: false, secondary: true }); } });
