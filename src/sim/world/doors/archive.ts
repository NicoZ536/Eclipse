/**
 * Archiv: Es ist dunkel. Im Dunkeln ist Sigmar unsichtbar und nicht zu treffen, nur beim Zuschlagen sieht man ihn; Helden sind dort leichter zu treffen.
 * Fünf Lampen geben 14 s Licht. Kommt er aus dem Dunkel hinein, blendet es ihn.
 */
import type { Actor, Interactable } from '../../../contracts/sim';
import { dist } from '../../../core/math';
import { spotsOf } from '../../../data/doors/layout';
import { clearOrder, giveOrder } from '../../ai/orders';
import type { World } from '../../World';
import { setBowl } from '../cold';
import { rule } from './rules';

/** Lichtkreis und Brenndauer einer Lampe */ export const LIGHT = 5, BURN = 14;
/** Nachglimmen am Rand, damit der Zustand nicht flackert */ const LINGER = 0.35;
/** So lange im Dunkeln, bis ihn Licht wieder blendet; Dauer der Blendung */ const NIGHT = 2.5, DAZZLE = 3; /** Schaden dabei, Anteil am Leben */ const BURNT = 0.08;
/** Zustände werden aufgefrischt und laufen kurz nach dem Wechsel ab. */ const KEEP = 0.4;
/** So lange wartet der Begleiter an einer Lampe, bevor er sie selbst anzündet */ const HELP = 3;

export const lamps = (w: World): Interactable[] => w.state.interactables.filter((i) => i.kind === 'firebowl' && i.data.lamp);
export const inLight = (w: World, x: number, z: number, more = 0): boolean => lamps(w).some((i) => i.state === 1 && dist(i.x, i.z, x, z) < LIGHT + more);
/** Zündet oder löscht eine Lampe. Der Lichtkreis ist eine Zone; ihre Restzeit ist die der Flamme. */
export function setLamp(w: World, i: Interactable, lit: boolean) {
  setBowl(w, i, lit); i.prompt = lit ? '' : 'Lampe anzünden'; for (const z of w.state.zones) if (z.look === 'lamp_light' && dist(z.x, z.z, i.x, i.z) < 0.5) z.life = z.t; // endet im nächsten Schritt
  if (lit) w.spawnZone({ look: 'lamp_light', element: 'fire', team: 'heroes', ownerId: 0, x: i.x, z: i.z, shape: { k: 'circle', r: LIGHT }, life: BURN, tags: ['mark'] });
}
/** Auftritt und Wandlung führt das Bossgerüst; so lange bleibt er, wie er ist. */
const staged = (a: Actor) => a.mem.introAt === undefined || a.action?.id === 'intro' || a.action?.id === 'phase' || !!a.mem.transEnd;
const unveil = (w: World, a: Actor) => { w.clearStatus(a, 'invisible'); w.clearStatus(a, 'invulnerable'); };

rule('archive', {
  enter({ w, room, m }) {
    for (const p of spotsOf('archive', 'lamps', room)) if (!lamps(w).some((i) => dist(i.x, i.z, p.x, p.z) < 2)) w.addInteractable({ kind: 'firebowl', x: p.x, z: p.z, rot: 0, radius: 0.8, state: 0, prompt: '', hold: 0.8, roomId: room.id, data: { lamp: true, door: 'archive' } });
    // Die Lampe am Eingang brennt noch: So sieht man, was Licht hier bewirkt.
    const l = lamps(w), first = l.reduce((a, b) => (b.z > a.z ? b : a)); for (const i of l) { i.state = 0; setLamp(w, i, i === first); } m.dark = 0; m.lit = 0;
  },
  tick({ w, warden: a, m, dt, t }) {
    const l = lamps(w); for (const i of l) { const zone = w.state.zones.some((z) => z.look === 'lamp_light' && dist(z.x, z.z, i.x, i.z) < 0.5 && z.t < z.life); if (i.state === 1 && !zone) setLamp(w, i, !m[`on${i.id}`]); else if (i.state === 0 && (zone || i.prompt !== 'Lampe anzünden')) setLamp(w, i, false); m[`on${i.id}`] = i.state === 1; }
    for (const h of w.heroes) if (w.isAlive(h)) { if (inLight(w, h.x, h.z)) { if (m.shade?.includes(h.id)) { w.clearStatus(h, 'mark'); m.shade = m.shade.filter((k: number) => k !== h.id); } } else { w.status(h, 'mark', KEEP); if (!(m.shade ??= []).includes(h.id)) m.shade.push(h.id); } }
    if (!a || staged(a)) return;
    if (inLight(w, a.x, a.z, a.radius * 0.4)) m.lit = t;
    if (t - m.lit < LINGER) {
      if (m.veiled) { m.veiled = false; unveil(w, a); if (m.dark > NIGHT) { w.emit({ type: 'fx', fx: 'light_burn', x: a.x, z: a.z, r: a.radius + 0.8, element: 'fire' }); w.damage(null, a, { amount: a.stats.maxHp * BURNT, flat: true, element: 'fire', heavy: true, secondary: true }); w.status(a, 'vulnerable', DAZZLE); } } m.dark = 0;
    } else { m.veiled = true; m.dark += dt; w.status(a, 'invulnerable', KEEP); if (a.action) w.clearStatus(a, 'invisible'); else w.status(a, 'invisible', KEEP); }
    // Begleiter bleiben im Licht. Brennt keines, geht einer zur nächsten Lampe.
    const on = l.filter((i) => i.state === 1); if ((m.orderT = (m.orderT ?? 0) - dt) <= 0) {
      m.orderT = 0.5; const p = w.players.find((h) => w.isAlive(h)) ?? a;
      if (on.length) giveOrder(w, { kind: 'safe', points: on.map((i) => ({ x: i.x, z: i.z, r: LIGHT - 1.2 })), r: LIGHT - 1.2, dur: 0.8, by: a.id }); else giveOrder(w, { kind: 'hold', points: [...l].sort((q, r) => dist(q.x, q.z, p.x, p.z) - dist(r.x, r.z, p.x, p.z)).slice(0, 1).map((i) => ({ x: i.x, z: i.z, r: 1.6 })), r: 1.6, dur: 0.8, by: a.id });
    }
    for (const h of w.heroes) { if (h.kind !== 'companion' || !w.isAlive(h)) continue; const i = on.length ? undefined : l.find((q) => dist(q.x, q.z, h.x, h.z) < 2); m.help = i ? (m.help ?? 0) + dt : 0; if (i && m.help > HELP) { m.help = 0; setLamp(w, i, true); m[`on${i.id}`] = true; } }
  },
  calm({ w, warden, m }) { clearOrder(w); if (warden) unveil(w, warden); for (const id of (m.shade ?? []) as number[]) { const h = w.actor(id); if (h) w.clearStatus(h, 'mark'); } for (const i of lamps(w)) { setLamp(w, i, true); } w.state.zones = w.state.zones.filter((z) => z.look !== 'snuff'); for (const z of w.state.zones) if (z.look === 'lamp_light') z.life = 1e5; },
});
