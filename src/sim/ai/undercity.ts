/** Hirne der Unterstadt. Was die Gegner hören und verlieren, regelt world/noise; hier steht, was sie daraus machen. */
import type { World } from '../World';
import type { Actor } from '../../contracts/sim';
import { brain, press, shelter } from './enemies';
import { approach, holdsSlot, keepDistance, orbit, requestSlot, retreat, sidestep, use, type Ctx } from './tactics';
import { navOf, walkTo } from './nav';
import { clearsight, mound } from './frostKit';

const mates = (c: Ctx, id: string, r = 9) => c.w.query(c.a.x, c.a.z, r, (b) => b.team === c.a.team && b.defId === id && b !== c.a);

// Kellerbewohner gehen mit ausgestreckten Armen geradewegs auf das Geräusch zu.
brain('cellar_dweller', (c) => {
  if (requestSlot(c)) { if (c.w.rng.chance(0.35) && use(c, 'cd_clutch', [1, 1.9])) return; if (use(c, 'cd_grope', [0.9, 1.8])) return; }
  press(c, 2.2 + (c.a.id % 3) * 0.5);
});

// Die Horcherin ruft, sobald sie etwas hört, und hält sich danach heraus.
brain('wall_listener', (c) => {
  if (use(c, 'wl_shriek', [0.8, 1.6], { sight: false })) return;
  if (c.gap < 1.2 && use(c, 'wl_poke', [0.2, 0.6])) return; if (sidestep(c, false)) return;
  if (requestSlot(c, true) && use(c, 'wl_throw', [0.9, 1.8])) return;
  if (c.gap < 4 || !shelter(c)) keepDistance(c);
});

// Der Gräber folgt dem Geräusch unter der Erde. Wer still steht, dem bricht er daneben hervor.
brain('tunnel_digger', (c) => {
  const { w, a, now } = c, m = a.mem;
  if (m.under) {
    const spot = m.digTo as { x: number; z: number } | undefined, heard = now - (m.ear?.[c.t.id] ?? -9) < 0.5; if (heard || !spot) m.digTo = { x: c.t.x, z: c.t.z }; const p = m.digTo as { x: number; z: number }, near = Math.hypot(p.x - a.x, p.z - a.z) < 0.8;
    if ((near && now - m.under > 1.1) || now - m.under > 4) { surface(w, a); m.next = 0; delete a.cooldowns.td_erupt; Object.assign(a.intent, { cast: 'td_erupt', targetId: c.t.id, aimX: p.x, aimZ: p.z }); m.diveAt = now + w.rng.range(5, 8); return; }
    walkTo(w, a, p.x, p.z, 1.35); return;
  }
  if (now > (m.diveAt ?? 0) && clearsight(c) && use(c, 'td_dive', [0, 0], { sight: false })) { m.digTo = undefined; return; }
  if (requestSlot(c)) { if (c.gap > 1.4 && c.gap < 3.6 && use(c, 'td_shovel', [0.6, 1.2])) return; if (use(c, 'td_pick', [0.8, 1.6])) return; } press(c, 2.8);
}, (w, a) => {
  const m = a.mem; // unterbrochen oder ohne Ziel: nie in der Erde stecken bleiben
  if (a.y < 0 && !m.under && a.action?.id !== 'td_dive' && a.action?.id !== 'td_erupt') a.y = Math.min(0, a.y + 0.12);
  if (m.under && (w.state.time - m.under > 5.5 || a.action?.id === 'stagger')) surface(w, a);
});
function surface(w: World, a: Actor) { a.mem.under = 0; mound(w, a); w.clearStatus(a, 'invulnerable'); }

// Schellenträger halten Abstand. Kommt ihnen jemand nah, läuten sie Sturm.
brain('bell_bearer', (c) => {
  if (c.gap < 1.3 && use(c, 'bb_yoke', [0.2, 0.6])) return; if (c.gap < 6 && use(c, 'bb_toll', [0.9, 1.7], { sight: false })) return; if (sidestep(c, false)) return;
  if (c.gap > 1.5 && requestSlot(c, true) && use(c, 'bb_wave', [0.9, 1.8])) return; keepDistance(c);
});

// Fledermäuse flattern im Kreis und stoßen nacheinander zu.
brain('cave_bat', (c) => {
  const { a, w } = c, m = a.mem, busy = mates(c, 'cave_bat').some((b) => b.action?.id === 'cb_swoop');
  if (c.gap > 1.6 && !busy && navOf(w).walkable(a.x, a.z, c.t.x, c.t.z, a.radius) && requestSlot(c) && use(c, 'cb_swoop', [0.6, 1.4])) return;
  if (m.lastCast) { m.lastCast = ''; m.backUntil = c.now + w.rng.range(0.7, 1.3); } if (c.now < (m.backUntil ?? 0) && c.gap < 4 && retreat(c)) return;
  if (requestSlot(c) && c.gap < 1.4 && use(c, 'cb_bite', [0.6, 1.3])) return; if (holdsSlot(c)) approach(c); else orbit(c, 3.6 + (a.id % 3) * 0.4, 0.85);
});

brain('beam_carrier', (c) => {
  const { w, a } = c; requestSlot(c, false, 2.6, true); if (c.gap > 5 && use(c, 'bc_hurl', [0.9, 1.7])) return;
  if (w.rng.chance(0.5) && use(c, 'bc_ram', [0.9, 1.7])) return; if (use(c, 'bc_sweep', [0.9, 1.7])) return; if (use(c, 'bc_ram', [0.9, 1.7])) return;
  if (c.gap > 1.2) approach(c); else a.intent.face = c.dir;
});
