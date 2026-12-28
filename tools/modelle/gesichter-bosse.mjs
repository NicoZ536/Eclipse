/**
 * Eigene Augen und Münder der Bosse, Wärter und Hauptleute, für nachbesserungen.mjs. Mimik dazu: src/render/figures/models/faces.ts.
 * `deep` = so weit (m) darf ein Buckel der Haut unter den Zügen zurückweichen, sonst 0,012.
 * `rise` = so weit (m) darf ein Zug höchstens vortreten, um in keiner Miene unterzugehen, sonst 0,0105: mehr bei steiler Augenhöhle oder steilem Kinn.
 * `slim` = [Dreiecke, ab Höhe]: So viele gibt der Körper unterhalb des Kopfes ab, wo die Datei sonst über 150 kB käme.
 * `skin` = Hautton der Datei, `z` = ab dieser Tiefe wird überdeckt (dahinter liegen Hinterkopf und Kragen), `clean` = Kästen [x, y, Farbe statt Haut] mit alten Zügen,
 * `keep` = Farben, die darin bleiben (Brauen, Bart), `ease` = Kästen [x, y], deren Kerben glatt werden, `eyes` und `lips` = Angaben für gesicht.mjs.
 */
import { brow, eyes, lips } from './gesicht.mjs';

const face = ({ slim, deep, rise, skin, z, clean = [], keep = [], ease = [], eye, mouth, more = [] }) => [
  ...(slim ? [{ slim: slim[0], spare: [[-0.25, 0.25], [slim[1], slim[1] + 0.5], [-0.4, 0.5]] }] : []),
  ...clean.map(([x, y, to = skin]) => ({ from: '*', to, keep, dots: true, box: [x, y, [z, 0.6]] })),
  ...ease.map(([x, y]) => ({ ease: 12, box: [x, y, [z, 0.6]] })),
  { ...(deep ? { deep } : {}), ...(rise ? { rise } : {}), draw: [...(eye ? eyes(eye[0], eye[1], eye[2], { ...(slim ? { n: 8 } : {}), ...eye[3] }, eye[4]) : []), ...(mouth ? lips(mouth[0], mouth[1], { ...(slim ? { n: 10 } : {}), ...mouth[2] }) : []), ...more] },
];
/** nur das Auge der einen Seite (+1 = links der Figur) */ const only = (side, list) => list.filter((s) => s.group === `eye${side}`);
/** Hanno: elegant und überlegen, tiefblaues Auge unter schwerem Lid mit Wimpern, der Mundwinkel auf der freien Seite hebt sich spöttisch. Links sitzt die Spiegelmaske. */
const HANNO = face({ skin: 'e3d5bf', z: 0.06, keep: ['4c2412', '43363f'], clean: [[[-0.078, -0.016], [1.955, 1.9965]], [[-0.05, 0.05], [1.875, 1.895]]],
  mouth: [-0.004, 1.884, { w: 0.027, smile: 0.0025, skew: -0.003, up: 0.003, low: 0.0055, lip: '9a4f4c', lipLow: 'b56a60', rim: '4f2228' }],
  more: only(-1, eyes(-0.006, 1.977, 0.046, { w: 0.0195, h: 0.0105, slant: 0.18, peak: 0.2, droop: 0.28, lashes: 2, iris: '3f55a8', lash: '1f1620', white: 'f1ece4', skin: 'c9b69e' })) });

export const BOSS_FACES = {
  // ---- Bosse
  // Albrecht: pflichtbewusst und traurig; graublaue Augen, die nach außen absinken, müde Lider, Tränensäcke, schmaler beherrschter Mund
  house_steward: face({ skin: 'e7c9b1', z: 0.12, clean: [[[-0.075, -0.03], [2.03, 2.06]], [[0.018, 0.065], [2.03, 2.06]], [[-0.045, 0.034], [1.9385, 1.9535]]], keep: ['e3ece4', 'f4ead4', 'e1d3c3'],
    eye: [-0.006, 2.046, 0.047, { w: 0.021, h: 0.0115, slant: -0.16, peak: -0.1, droop: 0.26, bag: 0.9, iris: '6d86a0', lash: '3a2f33', white: 'efe9e0', skin: 'cfab93' }],
    mouth: [-0.006, 1.9465, { w: 0.029, smile: -0.003, up: 0.0025, low: 0.004, bow: 0.2, lip: 'a8685f', lipLow: 'bf8274', rim: '6a3a38' }] }),
  // Edda: freundlich und voller Sorge, dass das Kind friert; große sanfte Augen mit hellem Frostschein, nach außen geneigt, weicher Mund
  frost_nurse: face({ skin: 'e8cfc1', z: -0.05, clean: [[[-0.132, -0.03], [2.082, 2.172]], [[0.012, 0.105], [2.082, 2.172]], [[-0.045, 0.03], [1.984, 2.014]]],
    eye: [-0.0115, 2.107, 0.0735, { w: 0.0275, h: 0.0165, slant: -0.14, peak: -0.05, round: 2.1, droop: 0.12, bag: 0.6, iris: '86cbea', glow: 0.55, lash: '4a4658', white: 'eef2f2', skin: 'cfb3a8', pupil: '27405e' }],
    mouth: [-0.009, 1.997, { w: 0.03, smile: 0.0045, up: 0.004, low: 0.0065, bow: 0.4, lip: 'a87680', lipLow: 'bf8f93', rim: '6c4650' }],
    more: [1, -1].map((g) => brow(g, -0.0115 + g * 0.074, 2.141, { w: 0.029, r: 0.0036, arch: 0.3, tone: 'a9a4ae' })) }),
  // Halvar: grober, treuer Dienstmann; schmale eisblaue Augen unter schweren Lidern (beide Augen: ein blindes ist nirgends erzählt), verkniffener Mund im Bart
  snow_warden: face({ deep: 0.022, slim: [180, 1.85], skin: 'dcae94', z: 0.05, keep: ['f4f6fa', 'dfe0ea'], clean: [[[-0.102, -0.012], [1.98, 2.0255]], [[0.022, 0.1], [1.98, 2.0255]], [[-0.07, 0.085], [1.835, 1.895], 'f4f6fa']],
    eye: [0, 2.0045, 0.0565, { w: 0.0235, h: 0.0125, slant: -0.05, round: 2.8, droop: 0.34, bag: 0.8, iris: '5fa6d2', glow: 0.35, lash: '35262a', white: 'e9ecec', skin: 'bd8d76' }],
    mouth: [0.006, 1.868, { w: 0.03, smile: -0.005, up: 0.002, low: 0.007, bow: 0.1, lip: '9c5f55', lipLow: 'b67a6c', rim: '4e2b2c' }] }),
  // Kapitänin Runa: tot und noch im Dienst; gerader, strenger Blick aus seegrünem Licht, blasser fester Mund
  fleet_captain: face({ skin: 'f1d1b8', z: 0.02, clean: [[[-0.09, 0.012], [1.945, 1.998]], [[0.035, 0.1], [1.945, 1.99]]],
    eye: [0.008, 1.972, 0.0615, { w: 0.0235, h: 0.0125, slant: 0.06, peak: 0.1, droop: 0.16, iris: '6fdcc6', glow: 0.6, lash: '2b3138', white: 'e6ebe4', skin: 'd2ab93', pupil: '123a40', lashes: 1 }],
    mouth: [0.009, 1.894, { w: 0.026, smile: -0.0015, up: 0.0035, low: 0.0055, bow: 0.6, lip: 'a5706c', lipLow: 'bd8a80', rim: '633c40' }],
    more: [1, -1].map((g) => brow(g, 0.008 + g * 0.062, 1.997, { w: 0.027, r: 0.0032, arch: 0.22, tone: '8f8b86' })) }),
  // Nesrin: uralt und wach, vom Licht fast blind; blassgoldene Iris, hellgraue Pupille, messingfarbene Lidkante, stiller weiser Mund
  light_keeper: face({ rise: 0.015, skin: 'd9b296', z: -0.06, clean: [[[-0.128, -0.036], [2.008, 2.073]], [[0.026, 0.1], [2.008, 2.0625]]], keep: ['6e3818'],
    eye: [-0.0095, 2.036, 0.0725, { w: 0.026, h: 0.0145, slant: 0.12, peak: 0.15, droop: 0.2, bag: 0.6, big: 1.05, iris: 'e2bb5c', glow: 0.35, lash: '7a4a1c', white: 'f6f0e2', skin: 'bd9276', pupil: 'a88f66' }],
    mouth: [-0.003, 1.902, { w: 0.029, smile: 0.002, up: 0.004, low: 0.006, bow: 0.5, lip: '9c5e50', lipLow: 'b47866', rim: '5a302c' }] }),
  // Karhaz: Herr der Esse; Glut in breiten, zornig geneigten Augen, dunkel wie Ruß, der Mund ein harter Strich im Bart
  ash_tyrant: face({ deep: 0.022, slim: [1350, 1.98], skin: 'ecd8b8', z: -0.09, keep: [], clean: [[[-0.135, -0.045], [2.186, 2.2425]], [[0.022, 0.118], [2.186, 2.2445]]],
    eye: [-0.01, 2.2205, 0.086, { w: 0.032, h: 0.016, slant: 0.2, peak: -0.1, round: 2.8, droop: 0.12, bag: 0.5, iris: 'ffb347', glow: 1, lash: '2a1512', white: 'c24e1e', shine: 0.55, skin: 'c4a284', pupil: '3a0f08', spark: 'ffe9b8' }],
    mouth: [-0.01, 2.074, { w: 0.038, smile: -0.006, up: 0.003, low: 0.008, bow: 0.1, lip: '94604e', lipLow: 'b07c64', rim: '4a2820' }] }),
  // Das Orakel: Die Binde bleibt. Blaugrüne, leicht geöffnete Lippen wie unter Wasser
  drowned_oracle: face({ skin: 'e9e3d1', z: -0.2, clean: [[[-0.035, 0.01], [1.936, 1.96]]],
    mouth: [-0.011, 1.947, { w: 0.02, smile: -0.0015, up: 0.0042, low: 0.0055, bow: 0.8, open: 0.0025, lip: '5f8f8c', lipLow: '7fa9a0', rim: '2f5658', cave: '1c3a40', teeth: 'dfe6da' }] }),
  // Osric: hat aus Angst abgeschlossen; große, schuldbewusste, wässrig graubraune Augen, tief hängende Säcke, kleiner Mund unter dem Schnurrbart
  councilman: face({ skin: 'e4c0a0', z: 0.14, keep: ['cfc8bc', '97827c'], clean: [[[-0.1, -0.025], [1.762, 1.832]], [[0.012, 0.088], [1.762, 1.832]], [[-0.06, 0.045], [1.643, 1.682], 'cfc8bc']],
    eye: [-0.007, 1.798, 0.0555, { w: 0.0235, h: 0.0165, slant: -0.2, peak: -0.1, round: 2, droop: 0.06, bag: 1, big: 0.85, iris: '8c8462', lash: '43363a', white: 'f3eee6', skin: 'c79f82' }],
    mouth: [-0.008, 1.66, { w: 0.026, smile: -0.004, up: 0.0015, low: 0.006, bow: 0.1, lip: 'a5655a', lipLow: 'bb7c6c', rim: '58302f' }] }),
  // Arnulf: alter Schmied, gutmütig; helle blaugraue Augen wie sein Enkel, Lachfalten, warmer Mund im weißen Bart
  chain_father: face({ deep: 0.022, rise: 0.02, skin: 'e3b898', z: 0.1, keep: ['efe8d8'], clean: [[[-0.075, -0.03], [1.505, 1.553]], [[0.03, 0.07], [1.505, 1.553]], [[-0.055, 0.055], [1.43, 1.449], 'efe8d8']],
    eye: [-0.001, 1.5275, 0.0455, { w: 0.0185, h: 0.0125, slant: -0.08, peak: 0.05, round: 2.4, droop: 0.16, bag: 0.8, iris: '6b8da0', lash: '3f2a24', white: 'f5eee2', skin: 'c79678' }],
    mouth: [0.001, 1.439, { w: 0.029, smile: 0.0045, up: 0.0015, low: 0.0065, bow: 0.1, lip: 'a65a4c', lipLow: 'bd7462', rim: '5c2c28' }] }),
  // Frauke: flink und mutig; große blaugrüne Augen mit Wimpern, voller Mund mit leichtem Lächeln
  chain_daughter: face({ slim: [420, 1.5], skin: 'ecc6ad', z: 0.1, keep: ['7c3a33', 'c4552f'], clean: [[[-0.1, -0.044], [1.667, 1.7195]], [[0.008, 0.055], [1.667, 1.7175]], [[-0.04, 0.022], [1.604, 1.622]]],
    eye: [-0.0195, 1.692, 0.052, { w: 0.0215, h: 0.0145, slant: 0.1, peak: 0.12, round: 2.2, droop: 0.02, lashes: 3, iris: '4f8f84', lash: '3a1a18', white: 'f8f3ec', skin: 'cf9f88' }, { right: { dx: -0.002 }, left: { w: 0.019, dx: -0.001 } }],
    mouth: [-0.009, 1.6135, { w: 0.0245, smile: 0.0035, skew: 0.0015, up: 0.0045, low: 0.0065, bow: 0.8, lip: 'a84f48', lipLow: 'c2695c', rim: '64282a' }] }),
  // ---- Zwischenbosse
  // Mechthild: kurzsichtig über dem Webrahmen; kleine violettgraue Augen hinter der Brille, zugekniffen, eingefallener schmaler Mund
  cloth_weaver: face({ skin: 'e2c7b1', z: -0.12, clean: [[[-0.0525, -0.0085], [1.603, 1.642]], [[0.037, 0.078], [1.6, 1.6405]]],
    eye: [0.0125, 1.6215, 0.0445, { w: 0.0165, h: 0.0105, slant: -0.06, round: 2.4, droop: 0.24, bag: 0.6, iris: '7f6aa0', lash: '3b2a30', white: 'f2ebe2', skin: 'c8a48e' }],
    mouth: [-0.002, 1.523, { w: 0.024, smile: 0.001, up: 0.0025, low: 0.004, bow: 0.2, lip: 'a26459', lipLow: 'b97d6e', rim: '633834' }] }),
  // Kasimir: Feldherr, kalt berechnend; schmale stahlgraue Augen unter schweren Lidern, herabgezogener Mund unter dem Schnurrbart
  chain_marshal: face({ skin: 'efb293', z: 0.03, keep: ['4c5068', '6a4c3c', '80684c'], clean: [[[-0.085, -0.052], [1.908, 1.9415]], [[0.015, 0.062], [1.908, 1.9425]]],
    eye: [-0.016, 1.928, 0.0505, { w: 0.0195, h: 0.0105, slant: 0.1, peak: -0.12, round: 2.9, droop: 0.3, bag: 0.4, iris: '8b99a4', lash: '2a1c22', white: 'eee6dc', skin: 'cd8f72' }],
    mouth: [-0.02, 1.794, { w: 0.026, smile: -0.004, up: 0.0015, low: 0.006, bow: 0.1, lip: '9d5348', lipLow: 'b96f5e', rim: '552625' }] }),
  // Wenzel: ruft ohne Pause; runde grüne Augen, weit aufgerissen, der Mund steht offen
  town_crier: face({ deep: 0.022, skin: 'e2c8b0', z: 0.04, clean: [[[-0.075, -0.04], [1.745, 1.786]], [[0.018, 0.055], [1.745, 1.786]], [[-0.035, 0.05], [1.652, 1.674]]], keep: ['4a3834'],
    eye: [-0.0105, 1.766, 0.0475, { w: 0.0195, h: 0.0145, slant: 0, peak: 0, round: 2, droop: 0, big: 0.78, bag: 0.3, iris: '5c9150', lash: '2e2224', white: 'f7f1e8', skin: 'c7a48c' }],
    mouth: [-0.008, 1.6655, { w: 0.027, smile: 0.0015, up: 0.0025, low: 0.0055, bow: 0.2, open: 0.007, lip: '9f4f48', lipLow: 'bd6f62', rim: '572629' }] }),
  // ---- Nebelmeer
  // Sönke: der tote Fischer, der seine Söhne sucht; große traurige graublaue Augen, der Mund eine müde Linie im Bart
  net_master: face({ deep: 0.022, skin: 'e6cab4', z: 0.14, clean: [[[-0.13, -0.052], [1.812, 1.8865]], [[0.022, 0.1], [1.812, 1.8865]], [[-0.075, 0.04], [1.672, 1.699], 'f8efd6']],
    eye: [-0.015, 1.8525, 0.0765, { w: 0.0275, h: 0.0175, slant: -0.18, peak: -0.12, round: 2.2, droop: 0.22, bag: 1, iris: '4f7490', lash: '39303a', white: 'eceae4', skin: 'c9a690' }],
    mouth: [-0.015, 1.681, { w: 0.032, smile: -0.005, up: 0.0015, low: 0.007, bow: 0.1, lip: '96645e', lipLow: 'ad7d72', rim: '503034' }] }),
  // Harm: zerschlägt Boote aus Wut und Angst; harte olivgrüne Augen, weit offen, gebleckte Zähne im braunen Bart
  wreck_bosun: face({ skin: 'e6c4ab', z: 0.1, keep: ['6a4c3e'], clean: [[[-0.07, -0.005], [1.866, 1.921]], [[0.04, 0.105], [1.866, 1.921]], [[-0.062, 0.105], [1.742, 1.802], '6a4c3e']],
    eye: [0.0165, 1.892, 0.0555, { w: 0.0215, h: 0.0135, slant: 0.16, peak: -0.15, round: 2.5, droop: 0.04, bag: 0.5, big: 0.9, iris: '87914a', lash: '2c1a18', white: 'f4ece0', skin: 'c89f85' }],
    mouth: [0.021, 1.781, { w: 0.036, smile: -0.006, up: 0.003, low: 0.0075, bow: 0.2, open: 0.005, lip: 'a3594c', lipLow: 'bd7462', rim: '4f2522' }] }),
  // Gesche: hört nur noch den Klang; hohle, weit geöffnete Augen mit bleichem Licht, kleine Iris, der Mund steht einen Spalt offen
  fog_ringer: face({ skin: 'eaccc0', z: 0.07, clean: [[[-0.12, -0.03], [1.846, 1.9145]], [[0.022, 0.095], [1.846, 1.911]]], keep: ['b8945c', 'faf5e8'],
    eye: [-0.004, 1.88, 0.0635, { w: 0.0245, h: 0.0165, slant: -0.1, peak: -0.08, round: 2, droop: 0.02, bag: 1, big: 0.72, iris: 'a6f2e2', glow: 0.7, lash: '4b4350', white: 'dfe8e4', skin: 'c9a49c', pupil: '2b6a6a' }],
    mouth: [-0.01, 1.787, { w: 0.0235, smile: -0.003, up: 0.003, low: 0.0045, bow: 0.4, open: 0.0035, lip: '9f7074', lipLow: 'b68886', rim: '5e3c42' }] }),
  // ---- Wärter
  // Gunnar: Eintreiber mit Eis im Blick; kleine listige Augen, halb zu, breiter höhnischer Mund unter dem Schnurrbart
  mill_warden: face({ deep: 0.022, rise: 0.02, skin: 'eab595', z: 0.14, keep: ['5e453c', '743b30', '8c97ae', '7f8c4c'], clean: [[[-0.112, -0.035], [1.915, 1.984]], [[0.022, 0.108], [1.921, 1.984]]],
    eye: [-0.0045, 1.951, 0.0695, { w: 0.0235, h: 0.0145, slant: 0.14, peak: -0.1, round: 3, droop: 0.3, bag: 0.9, big: 0.95, iris: '4fb4d6', glow: 0.35, lash: '3a2320', white: 'eef0ec', skin: 'c98f72' }],
    mouth: [-0.012, 1.853, { w: 0.042, smile: 0.003, skew: 0.004, up: 0.002, low: 0.01, bow: 0.1, lip: 'a8564a', lipLow: 'c47463', rim: '5a2925' }] }),
  // Wiebke: streng, duldet keinen Widerspruch; petrolblaue Augen unter geraden Lidern, voller gespitzter Mund
  bath_warden: face({ skin: 'efbd9a', z: 0.28, clean: [[[-0.115, -0.05], [1.7625, 1.7985]], [[0, 0.066], [1.7625, 1.7985]], [[-0.06, 0.005], [1.686, 1.704]]], keep: ['b8563a'],
    eye: [-0.0235, 1.781, 0.0585, { w: 0.0235, h: 0.0125, slant: 0.1, peak: 0.05, round: 2.7, droop: 0.22, bag: 0.3, lashes: 1, iris: '2f7f8c', lash: '38201c', white: 'f6eee4', skin: 'd09a7a' }],
    mouth: [-0.024, 1.6915, { w: 0.027, smile: -0.002, up: 0.0055, low: 0.008, bow: 0.7, lip: 'b0564c', lipLow: 'c96f60', rim: '6a2c2a' }] }),
  // Hakon: wettergegerbt, blinzelt gegen Schnee und Wasser; schmale tiefblaue Augen, trockener Mund im weißen Bart
  boat_warden: face({ deep: 0.022, skin: 'ecbf9e', z: 0.1, keep: ['dcdce4'], clean: [[[-0.085, -0.032], [1.966, 2.0035]], [[0.018, 0.072], [1.966, 2.0035]], [[-0.045, 0.045], [1.848, 1.875], 'f8f6f0']],
    eye: [-0.0085, 1.985, 0.0545, { w: 0.021, h: 0.0105, slant: -0.12, peak: 0.1, round: 2.5, droop: 0.2, bag: 0.7, iris: '3a68b0', lash: '3a2824', white: 'f1ebe2', skin: 'cb9a7c' }],
    mouth: [0, 1.861, { w: 0.028, smile: 0.0015, skew: 0.002, up: 0.0015, low: 0.0055, bow: 0.1, lip: 'a4624f', lipLow: 'ba7b66', rim: '5a3029' }] }),
  // Torge: hört nichts und starrt aus dem Schatten des Helms; bernsteinrote Augen, der Mund liegt ganz unter dem Bart
  belfry_warden: face({ skin: 'e9b094', z: 0.05, clean: [[[-0.083, -0.012], [1.996, 2.028]], [[0.05, 0.105], [1.996, 2.028]]],
    eye: [0.016, 2.0125, 0.0625, { w: 0.0215, h: 0.0105, slant: 0.08, round: 2.6, droop: 0.12, bag: 0.6, iris: 'b86a3a', lash: '2c1a1e', white: 'eee4d8', skin: 'c78c74' }] }),
  // Sigrun: Aufseherin, vom Feuer ausgelaugt und unnachgiebig; glutbraune Augen, gerade Lider, aufeinandergepresster Mund
  forge_warden: face({ skin: 'f0c09f', z: 0.05, clean: [[[-0.12, -0.03], [1.932, 1.977]], [[0.004, 0.085], [1.932, 1.977]], [[-0.045, 0.02], [1.848, 1.866]]], keep: ['76503a'],
    eye: [-0.0125, 1.9575, 0.0555, { w: 0.022, h: 0.012, slant: 0.05, peak: 0.08, round: 2.5, droop: 0.14, bag: 0.7, iris: 'a9562a', lash: '2b1816', white: 'f4eadd', skin: 'd09b7d' }],
    mouth: [-0.011, 1.8565, { w: 0.0275, smile: -0.0025, up: 0.003, low: 0.005, bow: 0.4, lip: 'a4604f', lipLow: 'bd7a67', rim: '5e302b' }] }),
  // Ulf: hager, lauert unter dem Wolfsschädel; schmale moosgrüne Augen, die ständig wandern, der Mund liegt unter dem Bart
  lodge_warden: face({ skin: 'f5bb98', z: 0.02, clean: [[[-0.085, -0.045], [2.008, 2.052]], [[0.025, 0.068], [2.003, 2.036]]],
    eye: [-0.009, 2.0265, 0.0565, { w: 0.0205, h: 0.0115, slant: 0.14, peak: -0.05, round: 2.4, droop: 0.18, bag: 0.5, iris: '6f8f3a', lash: '33201c', white: 'f2e8da', skin: 'c98d70' }] }),
  // ---- Hauptleute
  // Rurik: hager und wachsam wie seine Hunde; schmale hellgraue Wolfsaugen, dünner Mund
  cap_houndmaster: face({ skin: 'd1ae95', z: 0.06, clean: [[[-0.072, -0.018], [1.909, 1.9395], 'e3c3a8'], [[0, 0.065], [1.909, 1.943]], [[-0.024, 0.024], [1.836, 1.848]]],
    eye: [-0.0065, 1.918, 0.0385, { w: 0.0175, h: 0.009, slant: 0.16, peak: -0.08, round: 2.6, droop: 0.14, bag: 0.5, big: 1.05, iris: 'b4bfb8', lash: '2f1c1c', white: 'efe6da', skin: 'b98f78' }],
    mouth: [-0.004, 1.8415, { w: 0.0225, smile: -0.0025, up: 0.002, low: 0.0035, bow: 0.3, lip: '94534a', lipLow: 'ab6c5e', rim: '4f2826' }],
    more: [1, -1].map((g) => brow(g, -0.0065 + g * 0.0385, 1.9345, { w: 0.021, r: 0.0034, arch: 0.05, tone: '4e4149' })) }),
  // Gerlind: stolz und unbeugsam; klare kornblumenblaue Augen, steil geschnitten, harter gerader Mund
  cap_banner: face({ skin: 'e6cab0', z: 0.15, clean: [[[-0.085, -0.033], [1.984, 2.0165]], [[0.025, 0.085], [1.984, 2.0175]], [[-0.022, 0.035], [1.906, 1.92]]], keep: ['4e2418'],
    eye: [0.0005, 2.0005, 0.0525, { w: 0.0215, h: 0.0125, slant: 0.18, peak: 0.12, droop: 0.06, lashes: 2, iris: '4a82cc', lash: '21151c', white: 'f7f1e8', skin: 'c9a48a' }],
    mouth: [0.004, 1.9125, { w: 0.0265, smile: -0.0015, up: 0.004, low: 0.006, bow: 0.7, lip: 'a8524e', lipLow: 'c07066', rim: '622b2e' }] }),
  // Tjark: selbstgefällig im Takt; kleine schwarzbraune Augen in dicken Wangen, vorgeschobene Unterlippe
  cap_drummer: face({ deep: 0.022, skin: 'ffd3ae', z: 0.12, clean: [[[-0.086, -0.032], [1.654, 1.6935]], [[0.014, 0.068], [1.654, 1.6965]]], keep: ['e5b49a'],
    eye: [-0.0085, 1.6715, 0.054, { w: 0.0168, h: 0.0115, slant: 0.04, peak: 0, round: 3, droop: 0.18, bag: 1, big: 0.92, iris: '5a3626', lash: '2c1712', white: 'fbf2e4', skin: 'dda786' }, { left: { dx: 0.0055 } }],
    mouth: [-0.004, 1.5735, { w: 0.029, smile: -0.002, up: 0.002, low: 0.0105, bow: 0.1, lip: 'b05a4a', lipLow: 'cc7a66', rim: '672c26' }] }),
  // Imke: rücksichtslos und selbstsicher; meergrüne Augen mit Wetterfalten, breites schiefes Grinsen
  cap_ferryman: face({ skin: 'cca684', z: 0.13, clean: [[[-0.082, -0.036], [1.7295, 1.7775]], [[0.033, 0.078], [1.7295, 1.7765]]], keep: ['6a4c3a'],
    eye: [-0.0025, 1.7545, 0.0535, { w: 0.0195, h: 0.013, slant: 0.06, peak: 0.1, round: 2.4, droop: 0.12, bag: 0.4, iris: '3f9486', lash: '2b1c1c', white: 'f3ebdd', skin: 'ab8465' }],
    mouth: [0.002, 1.6675, { w: 0.036, smile: 0.005, skew: 0.004, up: 0.0045, low: 0.0075, bow: 0.5, lip: '8f4d42', lipLow: 'aa6a59', rim: '512724' }] }),
  // Alma: Die Schutzbrille verdeckt die Augen. Breites, verwegenes Grinsen mit Zähnen
  cap_powder: face({ ease: [[[-0.115, 0.12], [1.17, 1.275]]], skin: 'e2b697', z: 0.08, clean: [[[-0.1, 0.105], [1.185, 1.25]]],
    mouth: [0.004, 1.227, { w: 0.064, smile: 0.0165, skew: 0.004, up: 0.005, low: 0.0075, bow: 0.5, open: 0.019, line: 0.0015, lip: 'a8504a', lipLow: 'c06c5f', rim: '5f2729', teeth: 'f1e6d2' }] }),
  // Bodo: betrogen und müde; schwere Lider über dunkeloliven Augen, nach außen hängend, der Mund zieht nach unten
  cap_chainer: face({ skin: 'c79c7c', z: 0.1, clean: [[[-0.1, -0.038], [1.979, 2.0135]], [[0.006, 0.062], [1.979, 2.016]], [[-0.08, 0.036], [1.89, 1.93], '6a6068']], keep: ['7a4e3e', '5c5666'],
    eye: [-0.0185, 1.997, 0.0495, { w: 0.0205, h: 0.0115, slant: -0.14, peak: -0.1, round: 2.7, droop: 0.38, bag: 1, iris: '6e7038', lash: '2b1a1a', white: 'ece0d2', skin: 'a57a5e' }],
    mouth: [-0.02, 1.911, { w: 0.037, smile: -0.0055, up: 0.0035, low: 0.0075, bow: 0.2, lip: '96574b', lipLow: 'b17564', rim: '4a2624' }] }),
  // Selma: zielt lange und warnt niemanden; scharfe gelbe Falkenaugen, kleiner verschlossener Mund
  cap_watcher: face({ skin: 'e6c4ab', z: 0.11, clean: [[[-0.076, -0.019], [1.994, 2.0285]], [[0.02, 0.08], [1.994, 2.0275]], [[-0.02, 0.03], [1.92, 1.947]]], keep: ['4a1512', '3c3444'],
    eye: [0.0005, 2.0105, 0.0495, { w: 0.021, h: 0.0115, slant: 0.24, peak: 0.1, round: 2.5, droop: 0.1, big: 0.95, lashes: 2, iris: 'd39a2c', lash: '24141c', white: 'f5ede2', skin: 'c79d86' }],
    mouth: [0.003, 1.936, { w: 0.0215, smile: -0.0015, up: 0.0035, low: 0.005, bow: 0.8, lip: '9d4f4a', lipLow: 'b56a60', rim: '59282b' }] }),
  // Hanno und sein Spiegelbild
  cap_twins: HANNO, twin_image: HANNO,
  // Ottmar: hat selbst genug und gönnt keinem etwas; verschlagene goldbraune Augen halb unter den Lidern, satter Mund im Bart
  cap_quarter: face({ deep: 0.022, skin: 'e2be9d', z: 0.1, clean: [[[-0.075, -0.03], [1.667, 1.7025]], [[0.03, 0.065], [1.667, 1.7025]], [[-0.05, 0.046], [1.592, 1.626], '80563c']],
    eye: [-0.0045, 1.6845, 0.052, { w: 0.0205, h: 0.0115, slant: 0.02, peak: 0.16, round: 2.6, droop: 0.32, bag: 0.9, iris: 'b0802e', lash: '35211a', white: 'f3e9da', skin: 'c49a7a' }],
    mouth: [-0.003, 1.61, { w: 0.034, smile: 0.003, skew: 0.002, up: 0.003, low: 0.009, bow: 0.3, lip: 'a65848', lipLow: 'c0755f', rim: '562720' }] }),
};
