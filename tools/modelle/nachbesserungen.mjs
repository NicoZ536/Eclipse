/** Nachbesserungen je Figur für nachbessern.mjs. Formen: { fill, box, tone } für offene Ränder, { drop, box } für lose Splitter, { from, to, box, most } für Farben, { box, loose, to: { Knochen: Anteil } } für Kleinteile, { shorten, box } und { flat, box } für Überstände, { ease, box } für zerknitterte Haut, { clear, box } für eingebackene Schatten, { draw, flush } für Gesichtszüge. Alle Maße in der Grundhaltung (m). */
import { brow, eye, eyes, light, lips, mouth, shut, slit } from './gesicht.mjs';

/** Dieselbe Person, zwei Dateien: Ratsherr Osric, ängstlich und müde von Reue. Weite, helle Augen mit kleiner Iris, fallende Winkel, schwere Tränensäcke, bebender Mund zwischen Schnauz- und Kinnbart */
const OSRIC = [
  ...[[-0.096, -0.028], [0.021, 0.076]].map((x) => ({ from: ['f7f1eb', '2a2024', 'a8967c', 'bd8d79', '86765f'], to: 'd2c9b3', box: [x, [1.757, 1.84], [0.17, 0.23]], dots: true })),
  { clear: 168, box: [[-0.105, 0.09], [1.755, 1.835], [0.16, 0.222]] },
  { draw: [...eyes(-0.007, 1.8005, 0.0555, { w: 0.0235, h: 0.0145, slant: -0.17, peak: -0.06, round: 2.3, droop: 0.1, bag: 0.6, big: 0.82, iris: '8a9a94', lash: '4a3a36', white: 'f3ece0', skin: 'c0b09a' }, { left: { w: 0.0205 } }), ...lips(-0.004, 1.6605, { w: 0.034, smile: -0.004, up: 0.003, low: 0.006, bow: 0.3, lip: '9a6a60', lipLow: 'b08272', rim: '4d302e' })] },
];
/** Frauke, junge Schmiedin, fest und wach: Mandelaugen in Bernstein mit Wimpern, geschwungener Mund mit Amorbogen */
const FRAUKE = [
  ...[[-0.103, -0.043], [0.0, 0.056]].map((x) => ({ from: ['f7f1ee', '161010', 'e6cdc3', 'b67d6c', '765246', 'd9d4d2', '994a3f', 'efb89f'], to: 'ecc6ad', box: [x, [1.665, 1.722], [0.13, 0.2]], dots: true })),
  { from: 'a0503f', to: 'ecc6ad', box: [[-0.06, 0.04], [1.59, 1.63], [0.15, 0.24]] },
  { draw: [...eyes(-0.019, 1.6945, 0.0495, { w: 0.0215, h: 0.013, slant: 0.14, peak: 0.16, round: 2.4, droop: 0.04, lashes: 2, iris: 'c07f2c', lash: '3a1a16', white: 'f9f3ec', skin: 'd3a08a' }, { left: { w: 0.019 } }), ...lips(-0.0085, 1.614, { w: 0.029, smile: 0.0025, up: 0.0055, low: 0.0075, bow: 0.7, lip: 'b05c50', lipLow: 'c47566', rim: '60292a' })] },
];
/** Arnulf, ihr Vater, seit hundert Jahren am Amboss: schmale, müde Augen in mattem Bernstein, schwere Lider, tiefe Tränensäcke. Der Bart verdeckt den Mund. `Z`: Tiefe des Gesichts, je Datei anders */
const arnulf = (Z) => [
  ...[[-0.072, -0.03], [0.026, 0.066]].map((x) => ({ from: ['b8927a', '491a10', 'b27e6b', '8a6248', '54403c', '86705e', '5a5c74'], to: 'e3b898', box: [x, [1.503, 1.552], Z], dots: true })),
  { draw: eyes(-0.0005, 1.529, 0.0475, { w: 0.0185, h: 0.0095, slant: -0.16, peak: 0.02, round: 2.2, droop: 0.32, bag: 1, iris: 'a5793f', lash: '43302c', white: 'efe5d6', skin: 'c79a7e' }) },
];

const up = (lo, hi) => [[-0.6, 0.6], [lo, hi], [-0.6, 0.6]];
export const FIXES = {
  // Wo der Kopf aus dem Bauplan kommt, schnitt das Umwandeln Kragen und Schultern waagrecht auf
  npc_guest_chainforge: [{ fill: true, box: up(1.4, 1.7) }],
  npc_swantje: [{ drop: 120, box: up(1.4, 1.5) }, { fill: true, box: up(1.25, 1.5), tone: '5a8278' }],
  npc_talla: [{ from: 'a0583e', to: '8a6248' }, { box: [[0.13, 0.19], [1.23, 1.33], [0.12, 0.22]], loose: 90, to: { chest: 1 } }, { fill: true, box: [[-0.05, 0.12], [1.47, 1.5], [-0.1, 0.1]], tone: 'dcb192' }, { fill: true, box: up(1.1, 1.6) }],
  npc_maera: [{ fill: true, box: up(1.25, 1.6) }],
  npc_merchant: [{ drop: 8, box: up(1.3, 1.45) }, { fill: true, box: up(1.25, 1.6) }],
  c_hunter: [{ fill: true, box: up(1.5, 1.8) }, { from: '8b9343', to: '6c8052' }, { from: ['94603c', '896c28'], to: '6c8052', box: [[0.05, 0.4], [1.45, 1.63], [-0.3, 0.05]] }],
  npc_guest_bath: [{ fill: true, box: up(1.3, 1.5) }],
  npc_guest_kiln: [{ fill: true, box: up(1.1, 1.3) }],
  npc_guest_lodge: [{ fill: true, box: up(1.5, 1.8) }],
  npc_veyra: [{ fill: true, box: up(1.35, 1.6) }],
  c_arcanist: [{ from: ['a09691', '938e96'], to: '46558a', box: [[-0.4, -0.12], [1.3, 1.6], [-0.2, 0.2]] }, { box: [[-0.15, 0.25], [0.3, 0.62], [0.08, 0.3]], loose: 1200, to: { legL: 1 } }, { fill: true, box: up(1.45, 1.8) }],
  c_healer: [{ fill: true, box: up(1.4, 1.6) }],
  npc_ysolde: [{ fill: true, box: up(1.4, 1.6) }],
  // Knitterfalte unter dem Arm, die im Licht aufriss; Augen und Zähne waren Farbkleckse der Vorlage
  npc_corvin: [
    { ease: 12, box: [[-0.24, -0.09], [1.1, 1.4], [-0.02, 0.2]] }, { ease: 12, box: [[0.09, 0.24], [1.1, 1.4], [-0.02, 0.2]] },
    { ease: 10, box: [[-0.085, 0.06], [1.59, 1.675], [0.13, 0.24]] },
    ...[[-0.085, -0.036], [0.012, 0.062]].map((x) => ({ from: ['170705', '504336', 'beb2a1', 'd1af93', '46363c', '2a2a2e', '745240'], to: 'e5bc9b', box: [x, [1.7, 1.768], [0.08, 0.2]] })),
    { from: ['f6eedc', 'f2e9df', 'e8d7c9', 'beb2a1', 'dec4a7', 'd1af93', 'e5bc9b', 'b88e74', 'd3bcab', 'dcc89a', 'a18574'], to: '46363c', box: [[-0.08, 0.055], [1.59, 1.672], [0.14, 0.24]] },
    { draw: [...eyes(-0.012, 1.742, 0.048, { w: 0.0195, h: 0.0115, slant: 0.08, droop: 0.12, iris: '8a6428', lash: '2c2024', white: 'f3ebe0', skin: 'cf9d80' }), ...lips(-0.012, 1.647, { w: 0.037, smile: 0.004, skew: 0.002, open: 0.004, up: 0.003, low: 0.005, lip: '8f4f49', lipLow: 'b87a68', rim: '5b2c33', teeth: 'fffaf4' })] },
  ],
  // Aldric, alter Ritter: brummig und treu. Kleine stahlblaue Augen unter schwerem Lid, tiefe Tränensäcke, schmaler Mund im Bart
  c_guardian: [
    { from: ['241f2b', '4c3a34'], to: 'd09d82', box: [[-0.07, 0.06], [1.675, 1.709], [0.04, 0.2]] }, { ease: 10, box: [[-0.075, 0.062], [1.665, 1.712], [0.03, 0.11]] },
    { from: ['4a4552', '5c4238'], to: 'b09b8c', box: [[-0.055, 0.045], [1.565, 1.615], [0.09, 0.2]] }, { from: ['d09d82', 'b09b8c', 'c3a192', '8f8a8c', 'a58c80'], to: 'cbc8c6', box: [[-0.06, 0.05], [1.545, 1.585], [0.09, 0.2]] }, // Hautzipfel im Bart
    { draw: [...eyes(-0.0065, 1.6905, 0.0405, { w: 0.0182, h: 0.0092, slant: -0.13, peak: -0.05, round: 2.1, droop: 0.3, bag: 1, big: 0.98, line: 0.7, iris: '4d7ba3', lash: '4b3530', white: 'ece2d6', skin: 'd09a80' }), ...lips(-0.007, 1.5955, { w: 0.021, smile: -0.003, up: 0.0025, low: 0.0055, bow: 0.1, lip: 'a4665a', lipLow: 'b87c6c', rim: '5b322e', teeth: '4b2726' /* unter dem Schnurrbart bleibt der Mund dunkel */ })] },
  ],
  // Fürst Karhaz, der um seine Tochter trauert: tiefliegende graublaue Augen, außen gesenkt, dunkle Ringe, Mundwinkel unten
  film_karhaz: [
    { from: ['46607a', 'b099a0', 'efdcd6', 'f0e7e8', 'e2cec9', '47376d', '8a7a6c', 'a57c3c', '6f6157'], to: 'd8b296', box: [[-0.075, 0.056], [1.795, 1.829], [0.06, 0.2]] }, { ease: 10, box: [[-0.07, 0.052], [1.79, 1.826], [0.06, 0.15]] },
    { from: 'a5695c', to: '4a372e', box: [[-0.05, 0.04], [1.72, 1.745], [0.1, 0.2]] },
    { flush: true, draw: [...eyes(-0.006, 1.8125, 0.0375, { w: 0.0188, h: 0.0098, slant: -0.12, peak: -0.15, round: 2.4, droop: 0.22, bag: 0.9, big: 0.95, line: 1.1, cover: 1.32 /* der Film sieht ihn von unten */, iris: '6b8696', lash: '2c1f1e', white: 'efe8e0', skin: 'c9a18a' }), ...lips(-0.008, 1.731, { w: 0.028, smile: -0.003, up: 0.0042, low: 0.0065, bow: 0.4, lip: '9c5c51', lipLow: 'b57464', rim: '54292a' })] },
  ],
  // Sonnenhüter, Gestalten aus Licht: der Bruder streng und gerade, die Schwester mild mit großen, gesenkten Augen; beide mit glühender Iris
  film_keeper_b: [
    { from: ['d8ac70', 'b98848'], to: 'f6deb4', box: [[-0.068, 0.052], [1.69, 1.7085], [0.03, 0.2]] },
    { draw: [...eyes(-0.007, 1.7, 0.0395, { w: 0.0185, h: 0.0088, slant: 0.12, peak: 0.1, round: 2.8, line: 1.3, iris: 'dd8a1c', glow: 0.5, pupil: '6a3c10', lash: '7c4c1a', white: 'fffaee', skin: 'f1d8a6' }), ...lips(-0.007, 1.63, { w: 0.025, smile: -0.001, up: 0.004, low: 0.006, bow: 0.2, lip: 'cf9450', lipLow: 'e0ae6c', rim: '7e4e1c' })] },
  ],
  film_keeper_s: [
    { from: ['b98848', 'ecc890', 'b79880'], to: 'fff3dc', box: [[-0.066, 0.053], [1.638, 1.6645], [0.05, 0.2]] },
    { draw: [...eyes(-0.006, 1.6505, 0.036, { w: 0.0192, h: 0.0122, slant: -0.08, round: 2, droop: 0.1, lashes: 3, iris: 'f2a634', glow: 0.5, pupil: '7a4814', lash: '8c5c26', white: 'fffcf4', skin: 'f9e6c0' }), ...lips(-0.0095, 1.582, { w: 0.021, smile: 0.003, up: 0.0056, low: 0.0076, bow: 0.8, lip: 'dda05e', lipLow: 'ebba80', rim: '8e5e28' })] },
  ],
  // Linn, erfroren: geschlossene Lider mit feinen Wimpern, blasse, bläuliche Lippen; vorher ausgefranste Goldstriche
  film_linn: [
    { from: ['b0925a', '8d7a68', 'ba9984', 'b68a6a', '986645', 'd9c08a', '874e23', 'cd9c85'], to: 'dccbc4', box: [[-0.09, 0.085], [1.56, 1.592], [0.1, 0.3]] }, { from: ['b0925a', 'cd9c85'], to: 'dccbc4', box: [[-0.05, 0.04], [1.48, 1.5], [0.1, 0.3]] },
    { draw: [1, -1].flatMap((g) => shut(g, -0.005 + g * 0.054, 1.5785, { w: 0.0225, sag: 0.0055, r: 0.0012, lash: '7d6650', skin: 'bba6a6', lashes: 4 })).concat(mouth(-0.004, 1.4925, { w: 0.0265, h: 0.0095, smile: 0.02, upper: 'b59ca8', lower: 'c3aeb6', seam: '84707e' })) },
  ],
  // Schmied, brummig und ehrlich: tiefliegende, kantige Augen in Stahlblau unter schwerem Lid, schmaler, fest geschlossener Mund im Bart
  npc_brannoc: [
    ...[[-0.078, -0.022], [0.012, 0.066]].map((x) => ({ from: ['4b2b1d', '170605', '3e3034', '6a4836', 'cd937d', 'c58a78', 'c29f89', 'caac9b'], to: 'e0af94', box: [x, [1.54, 1.582], [0.06, 0.13]], dots: true })),
    { from: ['e8c0a8', 'cd937d', 'caac9b', '84593f'], to: 'b0623e', box: [[-0.062, 0.062], [1.455, 1.508], [0.08, 0.2]], dots: true },
    { draw: [...eyes(-0.005, 1.561, 0.041, { w: 0.0175, h: 0.0095, slant: -0.04, peak: -0.1, round: 2.8, droop: 0.28, bag: 0.6, line: 1.2, iris: '6c8794', lash: '2f1d18', white: 'efe6da', skin: 'c48f76' }), ...lips(-0.002, 1.4885, { w: 0.032, smile: -0.003, up: 0.0035, low: 0.007, bow: 0.2, lip: 'a8604e', lipLow: 'c07a62', rim: '552720' })] },
  ],
  // Fischer und Koch, lacht gern: runde Augen in Seegrün unter halb gesenktem Lid; den Mund verdeckt der Schnauzbart ganz
  npc_onno: [
    ...[[-0.048, 0.0], [0.045, 0.086]].map((x) => ({ from: ['46383a', '170507', '5d2b17', '9e5f41', '6a5044', 'b87350', 'cf8468', 'd0b79c', 'abad96'], to: 'e4bb9b', box: [x, [1.41, 1.47], [0.12, x[0] > 0 ? 0.166 : 0.195]], dots: true })),
    { ease: 14, box: [[-0.066, 0.012], [1.395, 1.485], [0.12, 0.21]] }, { ease: 14, box: [[0.04, 0.105], [1.395, 1.485], [0.09, 0.172]] }, { clear: 172, box: [[-0.05, 0.004], [1.405, 1.47], [0.12, 0.2]] }, { clear: 172, box: [[0.05, 0.1], [1.405, 1.47], [0.09, 0.166]] }, // Wölbung der alten Knopfaugen
    { draw: eyes(0.022, 1.451, 0.0485, { w: 0.0208, h: 0.0125, slant: -0.02, peak: 0, round: 2, droop: 0.16, big: 0.92, iris: '5b8c80', lash: '3b2a26', white: 'f8f1e6', skin: 'dcae90' }, { left: { dx: -0.003, w: 0.0175, dy: 0.002 } }) },
  ],
  // Lampenmacher, jung und neugierig: große, offene Augen in warmem Braun mit Wimpern, breites Lachen mit Zähnen
  npc_tarik: [
    ...[[-0.075, -0.01], [0.015, 0.075]].map((x) => ({ from: ['f0e6cc', 'd5b6a5', 'eee0d6', '4c3e3c', '9b7557'], to: 'c08a64', box: [x, [1.55, 1.605], [0.05, 0.13]], dots: true })),
    { from: ['f0e6cc', 'aa6d4a'], to: 'c08a64', box: [[-0.055, 0.06], [1.455, 1.505], [0.05, 0.14]] },
    { ease: 24, box: [[-0.08, 0.08], [1.435, 1.515], [0.03, 0.14]] }, { clear: 176, box: [[-0.05, 0.05], [1.45, 1.503], [0.07, 0.14]] },
    { draw: [...eyes(0.0025, 1.579, 0.0435, { w: 0.022, h: 0.0145, slant: 0.1, peak: 0.1, round: 2.3, line: 0.7, iris: '8a5226', lash: '24140f', white: 'faf3e8', skin: 'a87350' }), ...lips(0.002, 1.484, { w: 0.041, smile: 0.0085, skew: 0.0015, open: 0.0085, up: 0.0032, low: 0.0055, bow: 0.25, lip: 'ae7053', lipLow: 'c28465', rim: '5a2f22', bite: 0.0017, teeth: 'fff8ec' })] },
  ],
  // Maeras toter Bruder, traurig: blasse Augen, deren äußere Winkel fallen, müde Lider, ein schmaler, gesenkter Mund in der Farbe der Haut
  npc_joren: [
    ...[[-0.06, -0.004], [0.034, 0.084]].map((x) => ({ from: ['f1f5f0', '0c100e', 'dae3e7', '9faca3'], to: 'a9b9b0', box: [x, [1.51, 1.565], [0.1, 0.19]], dots: true })),
    { ease: 14, box: [[-0.05, 0.065], [1.41, 1.462], [0.14, 0.215]] },
    { draw: [...eyes(0.014, 1.5405, 0.0455, { w: 0.0205, h: 0.013, slant: -0.2, peak: -0.12, round: 2.1, droop: 0.15, bag: 0.6, big: 0.98, iris: '6f8fa8', lash: '2b2c33', white: 'e6ecea', skin: '8b9a98' }, { left: { w: 0.019 } }), ...lips(0.011, 1.4385, { w: 0.0265, smile: -0.0045, up: 0.004, low: 0.006, bow: 0.6, lip: '847c80', lipLow: '948c8e', rim: '474650' })] },
  ],
  // Bäckerin mit Augenbinde: nur der Mund, voll und herzlich, ein Winkel höher
  npc_greta: [
    { from: ['b5654a', 'c9a993'], to: 'e0b89d', box: [[-0.05, 0.05], [1.455, 1.497], [0.12, 0.22]] },
    { ease: 12, box: [[-0.06, 0.06], [1.45, 1.502], [0.1, 0.24]] },
    { draw: lips(-0.001, 1.4755, { w: 0.031, smile: 0.007, skew: 0.0015, up: 0.0055, low: 0.008, bow: 0.45, lip: 'c07c6c', lipLow: 'd0937f', rim: '6f3a34' }) },
  ],
  npc_osric: OSRIC, councilman: OSRIC, npc_frauke: FRAUKE, chain_daughter: FRAUKE, npc_arnulf: arnulf([0.19, 0.25]), chain_father: arnulf([0.12, 0.175]),
  // Farbflecken aus dem Bild der Vorlage
  // Köchin: runde, warme Augen mit Lachfältchen, kleine Tränensäcke, breiter herzlicher Mund
  npc_berta: [
    { from: '4c626d', to: '5f7a86', box: up(0, 1.35) },
    { from: ['160c08', '2e2427', '49372d', '481c10', 'd8c6b0', 'a0503f'], to: 'dbae92', box: [[-0.11, 0.11], [1.37, 1.51], [0.12, 0.27]] },
    { ease: 14, box: [[-0.11, 0.1], [1.345, 1.43], [0.1, 0.28]] }, // Kerben der alten Mundwinkel
    { draw: [...eyes(-0.002, 1.476, 0.062, { w: 0.0215, h: 0.0135, slant: -0.1, peak: 0, round: 2.6, droop: 0.1, bag: 0.7, iris: '94602f', lash: '33211c', white: 'f6efe4', skin: 'c89a80' }), ...lips(-0.004, 1.388, { w: 0.032, smile: 0.008, up: 0.006, low: 0.0095, bow: 0.3, lip: 'b5645a', lipLow: 'c67c6e', rim: '6a322e' })] },
  ],
  npc_guest_mill: [{ from: '6f666a', to: '75594a', box: up(0.05, 0.8) }, { from: '5e4840', to: '75594a', box: up(0.2, 0.8), most: 0.004 }],
  npc_guest_boathouse: [{ from: '996e22', to: '827658' }],
  npc_mule: [{ from: '6e403f', to: '75645a' }],
  // Dunkle Kehlen unter den Schultern: Seit der Arm starr ist, liegen sie beim Ausholen frei und sähen aus wie ein Loch
  colossus: [{ from: '5c5674', to: '8d88a0', box: [[0.38, 0.95], [1.38, 1.95], [-0.6, 0.6]], dots: true }, { from: '5c5674', to: '8d88a0', box: [[-0.95, -0.38], [1.38, 1.95], [-0.6, 0.6]], dots: true }],
  tomb_guard: [{ from: '4d434b', to: 'a98e68', box: [[-0.8, 0.8], [1.0, 1.95], [-0.5, 0.5]], dots: true }],
  // Ärmelspitzen hingen an den Beinen
  npc_lost_soul: [{ box: [[0.2, 0.3], [0.55, 0.7], [-0.2, -0.08]], loose: 120, to: { foreL: 1 } }, { box: [[-0.3, -0.2], [0.55, 0.7], [-0.2, -0.08]], loose: 120, to: { foreR: 1 } }],
  // Hornspitze stach durch die Frontbahn des Wächters
  a_legs_goad: [{ shorten: 0.108, box: [[-0.2, -0.02], [-0.16, 0], [0, 0.2]] }],
  // Augen, Brauen und Mund waren Farbkleckse der Vorlage: Haut darüber, dann sauber gezeichnet
  arcanist: [
    { from: ['9a86e8', 'a4a0ba', '9c6a49', 'd8ac52', 'a98448', 'f6e6d6', 'cf9c96', 'b4664a'], to: 'f0d9c8', box: [[-0.075, 0.085], [1.68, 1.818], [0.1, 0.2]] },
    { from: ['d8ac52', 'a98448', 'f0d9c8', 'dcbfae', 'f6e6d6'], to: 'c0aedd', box: [[-0.27, 0.27], [1.2, 1.6], [-0.3, 0.03]] }, // hinterer Saum des Schulterkragens: zackiges Gold mit Hautsplittern, jetzt wie die Kante vorn
    // ruhig und überlegen: große, leicht ansteigende Mandelaugen mit leuchtend violetter Iris, schmaler voller Mund
    { flush: true, draw: [...eyes(0.007, 1.7845, 0.047, { w: 0.0205, h: 0.0099, slant: 0.17, peak: 0.24, round: 2.3, droop: 0.12, big: 1.02, line: 0.9, cover: 1.25, iris: '7f60e2', glow: 0.45, pupil: '1c1134', lash: '2c2046', white: 'f3edf5', spark: 'fcfaff', skin: 'e8cabd' }), ...[1, -1].flatMap((g) => brow(g, 0.007 + g * 0.047, 1.807, { w: 0.023, r: 0.0032, tone: '8d88a6' })), ...lips(0.006, 1.697, { w: 0.0235, smile: 0.0015, up: 0.0052, low: 0.0078, bow: 0.75, lip: 'b56f7e', lipLow: 'c98693', rim: '6e3e4d' })] },
  ],
  // Reste des Helmbuschs auf der Kuppel: blaue Flecken und ein schwarzer Schlitz; ringsum ist sie Stahl
  guardian: [{ from: ['c4c4d0', '130e11', '3a3a48', '555c6c', '6b7284', 'b5a78c'], to: 'ebdfc6', box: [[-0.2, 0.2], [1.8, 2.1], [-0.3, 0.14]] }, { from: ['c4c4d0', '130e11', '3a3a48', '555c6c', '6b7284'], to: 'ebdfc6', box: [[-0.2, 0.2], [1.87, 2.1], [0.1, 0.3]] },
    // Der Sehschlitz bestand aus verwaschenen Lichtflecken
    { from: ['ffd58a', 'b5a78c', '3a3a48', '555c6c', '6b7284'], to: 'ebdfc6', box: [[-0.16, 0.16], [1.74, 1.87], [0, 0.3]] }, { draw: [1, -1].flatMap((g) => slit(g, 0.003, 1.838, { from: 0.03, to: 0.108, h: 0.0095, tone: 'ffe3ae', glow: 0.8, frame: '2b2530' })) }],
  soulcaller: [{ flat: -0.078, box: [[-0.14, 0.14], [0.98, 1.15], [-0.2, -0.078]] } /* Gürtelknoten am Rücken stach durch den Umhang */, { from: '5ff0dc', to: '160f24' },
    { from: ['a08c70', '7d6a56', '4a4a58', '85705f'], to: '6c6a78', box: [[-0.25, 0.25], [0.4, 0.98], [-0.2, 0.2]] }, { from: ['5a4434', 'a36e3d'], to: '6c6a78', box: [[-0.25, 0.25], [0.34, 0.75], [-0.2, 0.2]] }, // Hose und Schaft stachen im Lauf hell durch die Robe
    { from: ['a08c70', '7a7758', '6c6a78', '95937b', '5e5a27', '4a4a58', 'd0d0b7', 'afaf9c', '7d6a56', '804f29'], to: 'fff2d2', box: [[-0.07, 0.07], [1.5, 1.77], [0.27, 0.42]] }, { draw: [1, -1].flatMap((g) => light(g, g > 0 ? 0.069 : -0.081, 1.83, 0.0135, { tone: '74ffe8', core: 'd8fff8', glow: 0.8 })) }],
  // Dunkle Splitter auf der Maske
  shade: [{ from: ['62596f', '8c80a4', 'c0bba1', 'c9bfae', '2a2236'], to: 'f2eaf8', box: [[-0.06, 0.06], [1.57, 1.69], [0.205, 0.3]] }],
};
