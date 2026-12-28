/** Grenzen für alle Gegner, Hauptleute, Wärter und Bosse in jeder Bewegung, Fähigkeit und Phase. Gemessen wird in figures.alle.kit.ts, auf vier Testdateien verteilt. */
import { describe, expect, it, vi } from 'vitest';
import { FOES, measure, type Report } from './figures.alle.kit';

/** Größter erlaubter Wert je Größe. Grad, Anteile der Körpergröße oder Zeitanteile, siehe Messgerät */
const LIMITS: Record<string, number> = {
  /* Änderung der Winkelgeschwindigkeit von Bild zu Bild (rad/s), wie in figures.motion */ sprung: 160,
  'handgelenk L': 92, 'handgelenk R': 92, ellbogen: 152, knie: 157, 'knie verkehrt': 0.3, 'kopf dreht': 78, 'kopf kippt': 66, 'rumpf dreht': 72, 'rumpf beugt': 82,
  boden: 0.02, 'rutscht im Stand': 0.02, /* Abstand der zweiten Hand vom Schaft, solange sie ihn hält */ 'zweite hand': 0.15,
  /* so tief (Körpergröße) und so lange (Zeitanteil) */ 'waffe im leib R': 0.17, 'waffe im leib L': 0.17, 'waffe steckt R': 0.6, 'waffe steckt L': 0.6, 'hand steckt R': 0.5, 'hand steckt L': 0.5, 'waffe unter': 0.17,
};
/** Begründete Ausnahmen: Figur, Größe, betroffene Abläufe, Grenze */
const INTENDED: readonly [id: string, what: string, scene: RegExp, limit: number, why: string][] = [
  ['snow_lurker', 'boden', /^(sn_erupt|death)/, 0.3, 'bricht aus dem Schnee hervor'], ['tunnel_digger', 'boden', /^td_erupt/, 0.05, 'bricht aus dem Boden hervor'], ['cap_quarter', 'boden', /^ot_belly/, 0.03, 'rutscht auf dem Bauch, die Zehen schleifen'], ['bell_bearer', 'boden', /^death/, 0.03, 'liegt, die Zehen im Saum'],
  ['chain_father', 'waffe steckt R', /^spawn/, 0.7, 'steht auf den Hammer gestützt auf'], ['frost_nurse', 'waffe im leib R', /./, 0.19, 'der Stab streift den weiten Rock'],
  ['shadeling', 'hand steckt L', /^stun/, 1, 'greift sich in die Mähne, die ihn ganz umhüllt'],
  ['sol_sapper', 'hand steckt L', /./, 0.8, 'führt den Hammer dicht vor Bart und Schürze'],
  ['cap_quarter', 'waffe unter', /^ot_/, 0.45, 'wälzt sich auf dem Bauch, der Schlüsselbund liegt darunter'],
  ['lure_fisher', 'waffe unter', /^death/, 0.4, 'die Rute ist länger als er und federt beim Sturz durch'],
  ['shutter_guard', 'waffe unter', /^death/, 0.3, 'der Fensterladen schlägt im Fallen mit der Kante auf'],
  ['ruin_archer', 'waffe unter', /^death/, 0.25, 'der Bogen schlägt im Fallen mit dem Ende auf'],
  ['sol_shield', 'waffe unter', /^death/, 0.25, 'der Schild schlägt im Fallen mit der Kante auf'],
  ['sol_crossbow', 'waffe unter', /^death/, 0.25, 'der Bügel schlägt im Fallen auf'],
  ['wall_captain', 'waffe unter', /^wc_plant/, 0.25, 'rammt den Schild in den Boden'],
  ['drowned_oracle', 'knie', /./, 180, 'schwebt mit angezogenen Beinen, sie stecken ganz im Gewand'], ['mirror_image', 'knie', /./, 180, 'wie das Orakel'],
  ['drowned_oracle', 'knie verkehrt', /^death/, 1, 'siehe oben'], ['mirror_image', 'knie verkehrt', /^death/, 1, 'siehe oben'],
  ['storm_gull', 'knie', /./, 180, 'Vogelbeine, angezogen'], ['storm_gull', 'knie verkehrt', /./, 1, 'Vogelbeine knicken nach vorn'],
];
/** Auftritte aus dem Boden: Dort stehen die Füße mit Absicht darunter */
const RISES = /^spawn/;

export function checkPart(part: number, of: number): void {
  describe(`Gegner und Bosse, Teil ${part + 1} von ${of}`, () => {
    it.each(FOES.filter((_, i) => i % of === part))('%s: kein Glied springt oder knickt, Füße, Griffe und Waffen sitzen', (id) => {
      const chance = vi.spyOn(Math, 'random').mockReturnValue(0.5), found: string[] = [];
      const judge = (scene: string, r: Report) => {
        for (const [what, limit] of Object.entries(LIMITS)) {
          const p = r[what]; if (!p || (what === 'boden' && RISES.test(scene))) continue;
          const allowed = Math.max(limit, ...INTENDED.filter(([i, w, s]) => i === id && w === what && s.test(scene)).map((e) => e[3]));
          if (!(p.value <= allowed)) found.push(`${what} ${p.value.toFixed(3)} > ${allowed} (${p.at})`);
        }
        const off = r.losgelassen; if (scene === 'idle' && off && off.value > 0) found.push('die zweite Hand hält die Waffe im Stand nicht');
      };
      try { measure(id, judge); } finally { chance.mockRestore(); }
      expect(found, id).toEqual([]);
    }, 60_000);
  });
}
