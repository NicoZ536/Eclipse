/** Das Objekt eines Auftragsziels auf der Karte. Getrennt vom Kartenbau (map.ts): Die Auftragsarten brauchen nur dies, und mit ihnen lädt es schon der Start. */
import type { QuestMark } from '../../../data/chapters';
import { COLLIDE } from '../gen/canvas';
import type { Stage } from '../gen/stage';
import { facing } from './facing';

/** Größe, damit man das Ziel auch zwischen anderen Requisiten erkennt */
const SIZE: Partial<Record<QuestMark['look'], number>> = { bread_oven: 1.3, rune_stone: 1.5, altar: 1.3, gravestone: 1.7, roots: 2.1, mushroom_glow: 1.7, crate: 1.1, cage: 1.2, brazier: 1.4, bookshelf: 1.1, banner_torn: 1.5, rift: 1.2, coffin: 1.3, lantern: 1.3, crystal_violet: 1.3, urn: 1.5, coral: 1.6, weapon_rack: 1.2, crystal_blue: 1.6, blind_mirror: 1.35, brass_lamp: 1.5, shells: 1.3, banner: 1.2, sun_link: 0.75, fire_bowl: 0.8, glass_kiln: 0.75, telescope: 1.3, toy_dog: 1.5, cogwheel: 1.25, sundial: 1.3, snow_drift: 1.9 };
/** Das Objekt eines Ziels samt freiem Platz davor. Sein Bild zeichnet das Objekt selbst, die Karte trägt nur den Körper. */
export function putMark(s: Stage, m: QuestMark, n: number, lx = 0, lz = 0) {
  const scale = SIZE[m.look] ?? 1, turn = facing(m.look, s.rot) - s.rot; s.put(m.look, lx, lz, turn, { tall: true, onLane: true, inSolid: true, light: false, hidden: true, variant: 0, scale });
  return s.thing('quest', lx, lz, { rot: s.rot + turn, radius: Math.max(m.look === 'cage' ? 1.4 : 0.9, (COLLIDE[m.look] ?? 0) * scale + 0.4) /* bis vor den Körper, sonst gälte ein großes Ziel als versperrt und der Raum würde leergeräumt */, prompt: m.prompt, hold: m.hold ?? 1, data: { n, look: m.look, ...(scale !== 1 ? { scale } : {}), ...(m.lit ? { lit: true } : {}), ...(m.open ? { open: true } : {}), ...(m.raise ? { raise: true } : {}), ...(m.buried ? { buried: true } : {}), ...(m.form !== undefined ? { form: m.form } : {}) } });
}
