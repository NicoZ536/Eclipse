/** Hirne der Gegner der Frostkrone. Eispanzer, Rudel, Graben und der Streit ums Feuer. */
import type { World } from '../World';
import type { Actor } from '../../contracts/sim';
import { dist, hypot } from '../../core/math';
import { clearsight, mound } from './frostKit';
import { AFTERMATH, brain, press, shelter } from './enemies';
import { approach, holdsSlot, keepDistance, orbit, requestSlot, retreat, sidestep, use, weakestAlly, type Ctx } from './tactics';
import { navOf, walkTo } from './nav';
import { iceOver, litBowl } from '../../data/enemies/frostcrown';
import { warmUp } from '../world/cold';

/** Bricht der Panzer, steht der Träger kurz offen da. */
function crack(w: World, a: Actor) { if (!a.mem.iced || a.shield > 0) return; a.mem.iced = false; w.emit({ type: 'fx', fx: 'ice_break', x: a.x, z: a.z, r: a.radius + 0.7, element: 'ice' }); w.status(a, 'vulnerable', 2.5); }
/** Eis von Anfang an; `share` = Anteil am Leben */
const frozen = (share: number) => (w: World, a: Actor) => { if (!a.mem.froze) { a.mem.froze = true; iceOver(w, a, share); } crack(w, a); };
/** Der Leithund hat für euch gebürgt: Die Hunde kehren um und verschwinden im Schnee. */
function leave({ w, a, now }: Ctx) { const m = a.mem; m.goAt ??= now + 1.6; a.intent.face = now < m.goAt - 0.8 ? a.facing : a.facing + 1; if (now < m.goAt) return; w.emit({ type: 'fx', fx: 'snow_step', x: a.x, z: a.z, r: 1.2, element: 'ice' }); a.dead = true; a.hp = 0; }
const pack = (c: Ctx) => c.w.query(c.a.x, c.a.z, 9, (b) => b.team === c.a.team && b.defId === 'ice_hound' && b !== c.a);

// Schneegänger stapfen geradewegs auf dich zu. Solange das Eis hält, bringt sie nichts vom Weg ab.
brain('rime_walker', (c) => {
  if (requestSlot(c)) { if (c.w.rng.chance(0.4) && use(c, 'rw_crush', [1, 1.9])) return; if (use(c, 'rw_wedge', [0.9, 1.8])) return; }
  press(c, 2.4 + (c.a.id % 3) * 0.5);
}, frozen(0.4));

// Hunde kreisen zu mehreren und springen, wenn ein anderer schon zubeißt. Allein halten sie Abstand.
brain('ice_hound', (c) => {
  const { a } = c, m = a.mem, mates = pack(c);
  if (c.w.mem.houndFriend && !a.ownerId) return leave(c);
  if (c.gap > 3 && mates.length && use(c, 'ih_howl', [0.4, 0.9], { sight: false })) return;
  const busy = mates.some((b) => b.mem.target === c.t.id && (b.action?.id === 'ih_bite' || b.action?.id === 'ih_pounce'));
  if (c.gap > 1.8 && (busy || c.w.rng.chance(0.03)) && navOf(c.w).walkable(a.x, a.z, c.t.x, c.t.z, a.radius) && requestSlot(c) && use(c, 'ih_pounce', [0.7, 1.5])) return;
  if (m.lastCast === 'ih_bite') { m.lastCast = ''; m.backUntil = c.now + (mates.length ? 0.9 : 1.7); }
  if (c.now < (m.backUntil ?? 0) && c.gap < 4 && retreat(c)) return;
  if (!mates.length && !holdsSlot(c) && c.w.rng.chance(0.985)) return orbit(c, 4.2, 0.8);
  if (requestSlot(c) && use(c, 'ih_bite', [0.6, 1.3])) return; press(c, 3.6);
});

// Der Schneegräber taucht ab, folgt als Hügel und bricht unter dem Ziel hervor.
brain('snow_lurker', (c) => {
  const { w, a, now } = c, m = a.mem;
  if (m.under) {
    const long = now - m.under > 4; if ((c.gap < 0.45 && now - m.under > 1.1) || long) { m.under = 0; mound(w, a); w.clearStatus(a, 'invulnerable'); m.next = 0; delete a.cooldowns.sn_erupt; a.intent.cast = 'sn_erupt'; a.intent.targetId = c.t.id; a.intent.aimX = c.t.x; a.intent.aimZ = c.t.z; m.diveAt = now + w.rng.range(5, 8); return; }
    if (c.gap > 0.2) walkTo(w, a, c.t.x, c.t.z, 1.35, c.t.id); return;
  }
  if (now > (m.diveAt ?? 0) && clearsight(c) && use(c, 'sn_dive', [0, 0], { sight: false })) return;
  if (requestSlot(c) && use(c, 'sn_claw', [0.7, 1.5])) return; press(c, 3);
}, (w, a) => {
  const m = a.mem; // unterbrochen oder ohne Ziel: nie im Schnee stecken bleiben
  if (a.y < 0 && !m.under && a.action?.id !== 'sn_dive' && a.action?.id !== 'sn_erupt') a.y = Math.min(0, a.y + 0.12);
  if (m.under && (w.state.time - m.under > 5.5 || a.action?.id === 'stagger')) { m.under = 0; mound(w, a); w.clearStatus(a, 'invulnerable'); }
});

// Die Zinnenwache sucht freie Schussbahn. Wer stehen bleibt, bekommt die Eiszapfen vom Dach.
brain('crown_archer', (c) => {
  if (c.gap < 1.2 && use(c, 'wa_butt', [0.1, 0.4])) return; if (sidestep(c, false)) return;
  if (c.gap > 2.2 && requestSlot(c, true)) { if (hypot(c.t.vx, c.t.vz) < 1.5 && use(c, 'wa_icicles', [0.8, 1.5])) return; if (c.gap < 8 && use(c, 'wa_volley', [0.9, 1.7])) return; if (use(c, 'wa_bolt', [0.9, 1.8])) return; }
  keepDistance(c);
});

// Die Weberin geht zuerst dem Feuer nach, dann den Ihren.
brain('frost_weaver', (c) => {
  const { w, a } = c, fire = litBowl(w, a);
  if (fire && c.gap > 2.5 && (a.cooldowns.we_snuff ?? 0) <= 0 && (a.mem.next ?? 0) <= c.now) { a.mem.fire = c.now; if (use(c, 'we_snuff', [0.6, 1.2], { aim: fire, sight: false })) return; }
  const bare = weakestAlly(c, 11, 1.01); if (bare && bare.shield <= 0 && use(c, 'we_shell', [0.5, 1], { target: bare })) return;
  if (sidestep(c, false)) return;
  if (requestSlot(c, true)) { if (use(c, 'we_threads', [0.7, 1.5])) return; if (use(c, 'we_needle', [0.9, 1.8])) return; }
  if (c.gap < 4 || !shelter(c)) keepDistance(c);
}, crack);

// Der Dieb hängt sich an den, der am wärmsten ist. Satt geht er aufs Ganze.
brain('warmth_thief', (c) => {
  const { w, a } = c, m = a.mem;
  if ((m.heat ?? 0) >= 4) { if (c.gap < 1.4 && requestSlot(c, false, 2.6, true) && use(c, 'wt_flare', [0.8, 1.6])) return; approach(c, 1.2); return; }
  if (c.gap > 1.2 && !w.state.actors.some((b) => b !== a && b.action?.id === 'wt_sap' && b.action.targetId === c.t.id) && requestSlot(c, true) && use(c, 'wt_sap', [0.6, 1.2])) return;
  if (requestSlot(c) && use(c, 'wt_grab', [0.8, 1.6])) return; if (c.gap < 5) { orbit(c, 4, 0.7); return; } press(c, 3.6);
});

brain('glacier', (c) => {
  const { w, a } = c; requestSlot(c, false, 2.6, true);
  if (c.gap > 5 && use(c, 'gl_roll', [0.9, 1.7])) return;
  if (w.rng.chance(0.5) && use(c, 'gl_slam', [0.9, 1.7])) return; if (use(c, 'gl_sweep', [0.9, 1.7])) return; if (use(c, 'gl_slam', [0.9, 1.7])) return;
  if (c.gap > 1.2) approach(c); else a.intent.face = c.dir;
}, frozen(0.22));

/** Gibt die gestohlene Wärme frei: Wer danebensteht, ist sofort durchgewärmt. */
AFTERMATH.warmth_thief = (w, a) => {
  w.emit({ type: 'fx', fx: 'warmth_free', x: a.x, z: a.z, r: 4, element: 'fire' });
  for (const p of w.players) if (w.isAlive(p) && dist(p.x, p.z, a.x, a.z) < 4.5 && w.state.spec.regionId === 'frostcrown') warmUp(w, p);
};
