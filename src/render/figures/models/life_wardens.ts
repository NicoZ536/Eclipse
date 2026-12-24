/** Leben der acht Türwärter. Schläge und Haltungen stehen bei den Figuren; hier steht, womit jeder Anlauf nimmt und wie jeder wieder hochkommen will. */
import { C } from '../anim/pose';
import { also, type Add } from './bosses_labour';
import { bell, cast, draw, heft, inhale, reelAs, scrape, swing, type Life } from './life_kit';

/** Stein, Kette, Glocke: Die Last pendelt nach, bis sie steht, und zieht den Leib mit */
const tow = (k: number, f = 5.5): Add => (p, t, u) => { const w = bell(u, 1.4, 1.6, 2.3, 2.9) * k, s = Math.sin(t * f); p[C.hip]! += 0.05 * s * w; p[C.hipR + 2]! += 0.05 * s * w; p[C.chest + 1]! += 0.12 * Math.sin(t * f - 0.5) * w; p[C.R]! += 0.1 * Math.sin(t * f - 0.8) * w; p[C.head + 2]! += 0.08 * Math.sin(t * f - 1.2) * w; };

export const WARDEN_LIFE: Record<string, Life> = {
  // Gunnar: Der Bauch führt, der Stein zieht
  mill_warden: { usual: 1, wind: { sweep: also(swing(1.1), tow(0.8)), gu_chain: draw(1.2), spin: swing(1.3), throw: swing(0.4) }, stagger: reelAs('dizzy', 0.9), fall: 1.4 },
  // Ulla: Jägerin, tief und leise
  lodge_warden: { usual: 0.8, wind: { sweep: swing(0.4), leap: scrape(0.9), dodge: draw(0.4) }, stagger: reelAs('shake', 0.8), fall: 0.8 },
  // Archivar: hoch, steif, sucht im Stürzen nach seiner Brille
  archive_warden: { usual: 0.8, wind: { castUp: cast(1.1, 2.5), roar: cast(1, 2) }, stagger: reelAs('grope', 1), fall: 0.8 },
  // Glöckner: unter der Glocke geduckt, die Schläge kommen aus den Beinen
  belfry_warden: { usual: 1.1, wind: { thrust: also(draw(1), scrape(0.5)), dash: scrape(1.4), to_toll: heft(1.1), castUp: heft(0.9), sweep: also(swing(1), tow(0.7, 4.6)) }, stagger: reelAs('dizzy', 1), fall: 1.4 },
  // Bademagd: schöpft und schwappt
  bath_warden: { usual: 1, wind: { throw: also(swing(1), tow(0.5)), bw_pump: heft(1.2), dash: scrape(1.2), castGround: swing(0.8) }, stagger: reelAs('rise', 1), fall: 1 },
  // Bootsmann: steht wie auf Planken, wiegt sich in jeden Schlag
  boat_warden: { usual: 1, wind: { sweep: heft(0.5), slam: swing(0.5), bo_net: swing(1.1), dash: scrape(1.3), throw: also(draw(1), tow(0.5, 4)) }, stagger: reelAs('rise', 0.9), fall: 1 },
  // Kettenschmied: wirft den ganzen Leib in die Kette, prügelt im Knien auf den Boden ein
  forge_warden: { usual: 1.1, wind: { slam: heft(1.3), castUp: heft(1), thrust: also(swing(0.8), tow(0.8, 6)), spin: also(swing(1.3), tow(0.9)), roar: inhale(1.2) }, stagger: reelAs('rage', 1), fall: 1.3 },
  // Köhler: trägt den Ofen, alles ist mühsam
  kiln_warden: { usual: 1, wind: { dash: scrape(1.4), slam: heft(1.2), roar: heft(0.9), sweep: also(swing(1), tow(0.5)) }, stagger: reelAs('shake', 0.9), fall: 1.4 },
};
