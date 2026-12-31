/** Nachbesserungen je Figur für nachbessern.mjs. Formen: { fill, box, tone } für offene Ränder, { drop, box } für lose Splitter, { cut: true, box } für Reste an einem größeren Stück, { from, to, box, keep, most } für Farben, { box, loose, to: { Knochen: Anteil } } für Kleinteile, { shorten, box } und { flat, box } für Überstände, { ease, box } für zerknitterte Haut, { clear, box } für eingebackene Schatten, { follow, tone, box } für Futter, das wie der Stoff darüber hängen soll, { draw, flush } für Gesichtszüge, { marks, box } für leuchtende Augen, die in den gröberen Netzstufen verloren gingen, { hem } für Säume, deren Kette unter dem Boden endet. Alle Maße in der Grundhaltung (m). */
import { brow, eye, eyes, light, lips, mouth, shut, slit, sockets } from './gesicht.mjs';
import { cloak, skirt, strand } from './haengen.mjs';
import { BOSS_FACES } from './gesichter-bosse.mjs';

const up = (lo, hi) => [[-0.6, 0.6], [lo, hi], [-0.6, 0.6]];

/** Dieselbe Person, zwei Dateien: Ratsherr Osric, ängstlich und müde von Reue. Weite, helle Augen mit kleiner Iris, fallende Winkel, schwere Tränensäcke, bebender Mund zwischen Schnauz- und Kinnbart */
const OSRIC = [
  ...[[-0.093, -0.028], [0.021, 0.076]].map((x) => ({ from: ['f7f1eb', '2a2024', 'a8967c', 'bd8d79', '86765f'], to: 'd2c9b3', box: [x, [1.757, 1.838], [0.15, 0.225]], dots: true })),
  { clear: 168, box: [[-0.105, 0.09], [1.755, 1.835], [0.16, 0.222]] },
  { draw: [...eyes(-0.007, 1.8005, 0.0555, { w: 0.0235, h: 0.0145, slant: -0.17, peak: -0.06, round: 2.3, droop: 0.1, bag: 0.6, big: 0.82, cover: 1.24, seal: 0.22, iris: '8a9a94', lash: '4a3a36', white: 'f3ece0', skin: 'c0b09a' }, { left: { w: 0.0205 } }), ...lips(-0.004, 1.6605, { w: 0.034, smile: -0.004, up: 0.003, low: 0.006, bow: 0.3, lip: '9a6a60', lipLow: 'b08272', rim: '4d302e' })] },
];
/** Frauke, junge Schmiedin, fest und wach: Mandelaugen in Bernstein mit Wimpern, geschwungener Mund mit Amorbogen */
/** Fraukes Brauen: kräftig, innen breit, nach außen schmaler. Die Vorlage hatte sie mit gezackter Unterkante */
const BROWS = [[[[-0.0985, -0.0945, -0.086, -0.076, -0.066, -0.056, -0.046, -0.038, -0.0325, -0.0305], [1.7315, 1.7288, 1.7283, 1.7278, 1.7275, 1.7277, 1.7284, 1.7297, 1.7322, 1.736], [1.7338, 1.7378, 1.7423, 1.7457, 1.7482, 1.7496, 1.7503, 1.7494, 1.7472, 1.744]]], [[[-0.0005, 0.002, 0.007, 0.014, 0.021, 0.028, 0.034, 0.0405], [1.7345, 1.7307, 1.7278, 1.7262, 1.7256, 1.7253, 1.726, 1.7285], [1.7378, 1.7403, 1.7418, 1.7422, 1.7416, 1.7402, 1.738, 1.735]]]].map(([[xs, low, high]], i) => ({ rows: [0, 0.2, 0.4, 0.6, 0.8, 1].map((v) => xs.map((x, k) => [x, low[k] + v * (high[k] - low[k])])), us: xs.map((_, k) => (2 * k) / (xs.length - 1) - 1), bind: [0, 1, 2, 3, 4, 5].map(() => () => ({ head: 1 })), lift: [0.0008, 0.0016, 0.002, 0.002, 0.0016, 0.0008], tight: true, tone: '7d3b34' /* nicht der Ton der Vorlage: Gezeichnetes färbt das Werkzeug nicht um */, group: `brow${i}` }));
const FRAUKE = [
  { from: '696566', to: '30355a', box: [[-0.2, 0.2], [1.03, 1.12], [-0.12, 0.04]], dots: true }, // graue Flecken hinten auf der Hose
  { slim: 700, spare: [[-0.25, 0.25], [1.45, 2.0], [-0.4, 0.5]] }, // Platz für die harten Kanten in der Spieldatei
  { ease: 60, box: [[-0.12, 0.16], [0.42, 0.76], [0.06, 0.45]] }, // Kerben in der Schürze, durch die das Licht fiel
  { ease: 40, box: [[-0.07, 0.09], [0.7, 0.87], [0.19, 0.3]] }, { ease: 25, box: [[0.11, 0.23], [0.66, 0.86], [0.13, 0.26]] }, // Falte darüber, deren Flanke hell aufblitzte, und die Stufe im Saum
  ...[[-0.103, -0.043], [0.0, 0.056]].map((x) => ({ from: ['f7f1ee', '161010', 'e6cdc3', 'b67d6c', '765246', 'd9d4d2', '994a3f', 'efb89f'], to: 'ecc6ad', box: [x, [1.665, 1.722], [0.13, 0.2]], dots: true })),
  { from: 'a0503f', to: 'ecc6ad', box: [[-0.06, 0.04], [1.59, 1.63], [0.15, 0.24]] },
  ...[[-0.0985, -0.028], [-0.001, 0.0345]].map((x) => ({ from: ['7c3a33', '994a3f'], to: 'ecc6ad', box: [x, [1.718, 1.7535], [0.165, 0.21]], dots: true })), // gezackte Brauen der Vorlage: Haut darüber, darauf neu gezeichnet
  { draw: [...eyes(-0.019, 1.6945, 0.0495, { w: 0.0215, h: 0.013, slant: 0.14, peak: 0.16, round: 2.4, droop: 0.04, lashes: 2, iris: 'c07f2c', lash: '3a1a16', white: 'f9f3ec', skin: 'd3a08a' }, { left: { w: 0.019 } }), ...lips(-0.0085, 1.614, { w: 0.029, smile: 0.0025, up: 0.0055, low: 0.0075, bow: 0.7, lip: 'b05c50', lipLow: 'c47566', rim: '60292a' }), ...BROWS] },
];
/** Arnulf, ihr Vater, seit hundert Jahren am Amboss: schmale, müde Augen in mattem Bernstein, schwere Lider, tiefe Tränensäcke. Der Bart verdeckt den Mund. `Z`: Tiefe des Gesichts, je Datei anders */
const arnulf = (Z) => [
  { from: '5a5c74', to: '54403c', box: [[-0.32, -0.22], [0.78, 0.88], [0.1, 0.25]] },
  ...[[-0.072, -0.03], [0.026, 0.066]].map((x) => ({ from: ['b8927a', '491a10', 'b27e6b', '8a6248', '54403c', '86705e', '5a5c74'], to: 'e3b898', box: [x, [1.503, 1.552], Z], dots: true })),
  { draw: eyes(-0.0005, 1.529, 0.0475, { w: 0.0185, h: 0.0108, slant: -0.14, peak: 0.02, round: 2.2, droop: 0.2, bag: 1, iris: 'a5793f', lash: '43302c', white: 'efe5d6', skin: 'c79a7e' }) },
];

export const FIXES = {
  ...BOSS_FACES,
  // Bodenlange Bahnen endeten bis 47 cm unter dem Boden und legten sich beim Aufsetzen um
  chain_master: [{ hem: ['robe'] }],
  house_steward: [...BOSS_FACES.house_steward, { hem: ['vorhang'] }],
  town_crier: [...BOSS_FACES.town_crier, { hem: ['mantel'] }],
  // Leuchtende Augen, die in der mittleren und fernen Netzstufe schrumpften oder verschwanden
  fallen_guardian: [...(BOSS_FACES.fallen_guardian ?? []), { marks: 'a46cf0', box: [[-0.14, 0.12], [2.19, 2.31], [0.1, 0.3]] }],
  wall_captain: [...(BOSS_FACES.wall_captain ?? []), { marks: 'c9a2ff', box: [[-0.14, 0.14], [1.5, 1.62], [0.1, 0.4]] }],
  high_priest: [...(BOSS_FACES.high_priest ?? []), { marks: '7fe0ff', box: [[-0.16, 0.14], [2.02, 2.14], [0.1, 0.3]] }],
  chain_smith: [...(BOSS_FACES.chain_smith ?? []), { marks: 'ffb04a', box: [[-0.14, 0.14], [1.84, 1.96], [0.3, 0.6]] }],
  kiln_warden: [...(BOSS_FACES.kiln_warden ?? []), { marks: 'ff9c3c', box: [[-0.16, 0.16], [1.7, 1.95], [0.2, 0.6]] }],
  cap_surgeon: [...(BOSS_FACES.cap_surgeon ?? []), { marks: '9fe07a', box: [[-0.12, 0.12], [2.03, 2.11], [0.12, 0.26]] }],
  // Erst der Schlitz hinten im Mantel. Dann das Futter: Es hing mit anderen Anteilen an den Mantelketten als das Segeltuch und stieß beim Ausschreiten als dunkler Fleck hindurch
  fleet_captain: [{ fill: true, box: [[-0.3, 0.3], [0.4, 1.0], [-0.3, 0]] }, ...BOSS_FACES.fleet_captain, { follow: 'f4ecd4', tone: 'd6c8a0', gap: 0.12, box: [[-0.8, 0.8], [0.1, 1.0], [-0.8, 0.8]] }],
  // Wo der Kopf aus dem Bauplan kommt, schnitt das Umwandeln Kragen und Schultern waagrecht auf
  npc_guest_chainforge: [{ from: '4a3f44', to: '5e6070', box: [[-0.2, 0.2], [0.7, 1.08], [-0.3, 0]], most: 0.012, dots: true }, { from: '4a3f44', to: '5e6070', box: [[-0.25, -0.12], [0.8, 0.98], [-0.05, 0.075]], dots: true } /* Lederreste auf der Hose */, { from: 'b49a72', to: 'cc9b7f', box: [[-0.6, 0.6], [0.8, 1.35], [-0.4, 0.5]] }, { from: '5e6070', to: '4a3f44', box: [[-0.14, 0.1], [0.83, 1.0], [0.15, 0.25]] }, { fill: true, box: up(1.4, 1.7) }],
  npc_swantje: [{ from: 'a8853f', to: 'a87a4c', box: [[-0.34, -0.24], [0.68, 0.88], [-0.2, 0.2]] }, { drop: 120, box: up(1.4, 1.5) }, { fill: true, box: up(1.25, 1.5), tone: '5a8278' }],
  npc_talla: [{ from: 'a0583e', to: '8a6248' }, { box: [[0.13, 0.19], [1.23, 1.33], [0.12, 0.22]], loose: 90, to: { chest: 1 } }, { fill: true, box: [[-0.05, 0.12], [1.47, 1.5], [-0.1, 0.1]], tone: 'dcb192' }, { fill: true, box: up(1.1, 1.6) }],
  // Lehnt er sich beim Wärmestehlen zurück, stößt der Rücken des Unterkleids durch den Umhang: Er trägt dort dessen Farbe, sonst klafft ein dunkler Schlitz
  warmth_thief: [{ from: ['62607e', '494c44', '414e64', '646c86'], to: '7c885a', box: [[-0.24, 0.24], [1.02, 1.46], [-0.4, -0.04]] }],
  // Dasselbe beim Schellenträger: braune Flecken im gelben Überwurf, wenn er sich beugt. Die offene Mitte vorn und die Seiten bleiben braun
  bell_bearer: [[[-0.19, 0.19], [0.5, 1.36], [-0.3, -0.05]], [[0.085, 0.19], [0.5, 1.3], [0.05, 0.3]], [[-0.19, -0.085], [0.5, 1.3], [0.05, 0.3]]].flatMap((box) => [{ from: '80684e', to: 'c4a55c', box }, { clear: 172, box }]), // auch ihr eingebackener Schatten fiele dort als Fleck auf
  // Die Pfähle auf dem Rücken hingen an den Armen und stießen beim Zuschlagen durch die Schulterplatten: Sie gehören an die Brust
  sol_sapper: [{ cut: true, box: [[0.712, 0.76], [1.625, 1.66], [-0.045, -0.01]] }, ...[[0.18, 0.8], [-0.8, -0.18]].flatMap((x) => ['8a6349', '6c6878', 'a37456'].map((tone) => ({ box: [x, [1.3, 2], [-0.3, 0.1]], tone, to: { chest: 1 } })))], // dazu ein Splitter an der linken Kappe
  // Violette Kleckse der Vorlage im roten Schurz
  cursed_knight: [{ from: '7a4478', to: '63362c', box: [[-0.32, 0.32], [0.5, 1.2], [-0.5, 0.5]] }],
  // Dieselben Kleckse auf Ärmel und Wappenrock
  sol_hook: [{ from: '714875', to: '706889' }],
  // Heller Unterrock, der durch die Risse im Kleid wie ein Loch aussah
  mist_witch: [{ from: ['a6c9c0', 'b4bfae', '63877c'], to: '477985', box: [[-0.6, 0.6], [0.1, 0.72], [-0.6, 0.6]] }],
  npc_maera: [{ fill: true, box: up(1.25, 1.6) }],
  npc_merchant: [{ from: ['b7ae4e', 'a69c40'], to: '7c7a50', box: up(0, 0.9) }, { drop: 8, box: up(1.3, 1.45) }, { fill: true, box: up(1.25, 1.6) }],
  c_hunter: [{ from: '936751', to: '6e5040', box: [[-0.25, 0], [0.1, 0.35], [-0.2, 0.15]], dots: true } /* rötlicher Fleck am rechten Stiefel */, { cut: true, box: [[-0.08, 0.08], [1.63, 1.67], [0.085, 0.2]] }, { fill: true, box: up(1.5, 1.8) }, { from: '8b9343', to: '6c8052' }, { from: ['94603c', '896c28'], to: '6c8052', box: [[0.05, 0.4], [1.45, 1.63], [-0.3, 0.05]] }],
  npc_guest_bath: [{ fill: true, box: up(1.3, 1.5) }],
  npc_guest_kiln: [{ fill: true, box: up(1.1, 1.3) }],
  npc_guest_lodge: [{ from: '545a40', to: '6e6e56', most: 0.0105 }, { from: '868687', to: '6c6474', most: 0.004 }, { fill: true, box: up(1.5, 1.8) }],
  npc_veyra: [{ fill: true, box: up(1.35, 1.6) }],
  c_arcanist: [{ from: ['a09691', '938e96'], to: '46558a', box: [[-0.4, -0.12], [1.3, 1.6], [-0.2, 0.2]] }, { box: [[-0.15, 0.25], [0.3, 0.62], [0.08, 0.3]], loose: 1200, to: { legL: 1 } }, { fill: true, box: up(1.45, 1.8) }],
  c_healer: [{ fill: true, box: up(1.4, 1.6) }],
  npc_ysolde: [...[['legR', [-0.52, -0.24]], ['legL', [0.24, 0.5]]].flatMap(([bone, x]) => [{ shorten: 0.275, box: [x, [0.56, 0.87], [-0.16, 0.05]], on: [bone] }, { from: ['a39170', 'cec1ae'], to: '4c5a7c', box: [[x[0] < 0 ? -0.52 : 0.2, x[0] < 0 ? -0.2 : 0.5], [0.56, 0.87], [-0.16, 0.05]], on: [bone], dots: true }]), /* Ärmelreste ragten aus der Hüfte */ ...['legR', 'legL', 'foreR', 'foreL'].map((bone) => ({ fill: true, box: up(0.5, 1.15), tone: '4c5a7c', on: [bone] })), /* Wo Ärmel und Kleid aneinanderklebten, klaffte ein Riss: jede Seite für sich schließen */ { fill: true, box: up(1.4, 1.6) }],
  // Knitterfalte unter dem Arm, die im Licht aufriss; Augen und Zähne waren Farbkleckse der Vorlage
  npc_corvin: [
    { ease: 12, box: [[-0.24, -0.09], [1.1, 1.4], [-0.02, 0.2]] }, { ease: 12, box: [[0.09, 0.24], [1.1, 1.4], [-0.02, 0.2]] },
    { ease: 10, box: [[-0.085, 0.06], [1.59, 1.675], [0.13, 0.24]] },
    ...[[-0.085, -0.036], [0.012, 0.062]].map((x) => ({ from: ['170705', '504336', 'beb2a1', 'd1af93', '46363c', '2a2a2e', '745240'], to: 'e5bc9b', box: [x, [1.7, 1.768], [0.08, 0.2]] })),
    { from: ['f6eedc', 'f2e9df', 'e8d7c9', 'beb2a1', 'dec4a7', 'd1af93', 'e5bc9b', 'b88e74', 'd3bcab', 'dcc89a', 'a18574'], to: '46363c', box: [[-0.08, 0.055], [1.59, 1.672], [0.14, 0.24]] },
    { draw: [...eyes(-0.012, 1.742, 0.048, { w: 0.0195, h: 0.0115, slant: 0.08, droop: 0.12, cover: 1.24, seal: 0.22, iris: '8a6428', lash: '2c2024', white: 'f3ebe0', skin: 'cf9d80' }), ...lips(-0.012, 1.647, { w: 0.037, smile: 0.004, skew: 0.002, open: 0.004, up: 0.003, low: 0.005, lip: '8f4f49', lipLow: 'b87a68', rim: '5b2c33', teeth: 'fffaf4' })] },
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
    { from: ['dca98f', 'c0ac8c'], to: '6b7078', exact: true, dots: true, box: [[0.16, 0.5], [0.6, 1.06], [-0.3, 0.4]] }, // Haut schaute durch die Eisenhand
    ...[[-0.078, -0.022], [0.012, 0.066]].map((x) => ({ from: ['4b2b1d', '170605', '3e3034', '6a4836', 'cd937d', 'c58a78', 'c29f89', 'caac9b'], to: 'e0af94', box: [x, [1.54, 1.582], [0.06, 0.13]], dots: true })),
    { from: ['e8c0a8', 'cd937d', 'caac9b', '84593f'], to: 'b0623e', box: [[-0.062, 0.062], [1.455, 1.508], [0.08, 0.2]], dots: true },
    { draw: [...eyes(-0.005, 1.561, 0.041, { w: 0.0175, h: 0.0095, slant: -0.04, peak: -0.1, round: 2.8, droop: 0.28, bag: 0.6, line: 1.2, iris: '6c8794', lash: '2f1d18', white: 'efe6da', skin: 'c48f76' }), ...lips(-0.002, 1.4885, { w: 0.032, smile: -0.003, up: 0.0035, low: 0.007, bow: 0.2, lip: 'a8604e', lipLow: 'c07a62', rim: '552720' })] },
  ],
  // Fischer und Koch, lacht gern: runde Augen in Seegrün unter halb gesenktem Lid; den Mund verdeckt der Schnauzbart ganz
  npc_onno: [
    { from: ['a4b49c', 'ccc59e'], to: 'ece0c4', box: [[-0.4, 0.4], [0.74, 0.9], [-0.35, 0.05]], dots: true }, // grünliche Flecken am Hemdschoß
    { from: '3f706c', to: '6a5044', box: [[-0.34, -0.23], [0.66, 0.785], [-0.24, -0.1]] }, { from: '3f706c', to: '6a5044', box: [[0.14, 0.3], [0.66, 0.785], [-0.24, -0.02]] }, { from: '365a26', to: '6a5044', box: up(0.3, 0.8) }, // Hemdfarbe auf der Hose
    ...[[-0.048, 0.0], [0.045, 0.086]].map((x) => ({ from: ['46383a', '170507', '5d2b17', '9e5f41', '6a5044', 'b87350', 'cf8468', 'd0b79c', 'abad96'], to: 'e4bb9b', box: [x, [1.41, 1.47], [0.12, x[0] > 0 ? 0.166 : 0.195]], dots: true })),
    { ease: 14, box: [[-0.066, 0.012], [1.395, 1.485], [0.12, 0.21]] }, { ease: 14, box: [[0.04, 0.105], [1.395, 1.485], [0.09, 0.172]] }, { clear: 172, box: [[-0.05, 0.004], [1.405, 1.47], [0.12, 0.2]] }, { clear: 172, box: [[0.05, 0.1], [1.405, 1.47], [0.09, 0.166]] }, // Wölbung der alten Knopfaugen
    { draw: eyes(0.022, 1.451, 0.0485, { w: 0.0208, h: 0.0125, slant: -0.02, peak: 0, round: 2, droop: 0.16, big: 0.92, cover: 1.24, seal: 0.22, iris: '5b8c80', lash: '3b2a26', white: 'f8f1e6', skin: 'dcae90' }, { left: { dx: -0.003, w: 0.0175, dy: 0.002 } }) },
  ],
  // Lampenmacher, jung und neugierig: große, offene Augen in warmem Braun mit Wimpern, breites Lachen mit Zähnen
  npc_tarik: [
    ...[[-0.075, -0.01], [0.015, 0.075]].map((x) => ({ from: ['f0e6cc', 'd5b6a5', 'eee0d6', '4c3e3c', '9b7557'], to: 'c08a64', box: [x, [1.55, 1.605], [0.05, 0.13]], dots: true })),
    { from: ['f0e6cc', 'aa6d4a'], to: 'c08a64', box: [[-0.055, 0.06], [1.455, 1.505], [0.05, 0.14]] },
    { ease: 24, box: [[-0.08, 0.08], [1.435, 1.515], [0.03, 0.14]] }, { clear: 176, box: [[-0.05, 0.05], [1.45, 1.503], [0.07, 0.14]] },
    { hug: 1, draw: [...eyes(0.0025, 1.579, 0.0435, { w: 0.022, h: 0.0145, slant: 0.1, peak: 0.1, round: 2.3, line: 0.7, cover: 1.24, seal: 0.22, iris: '8a5226', lash: '24140f', white: 'faf3e8', skin: 'a87350' }), ...lips(0.002, 1.484, { w: 0.041, smile: 0.0085, skew: 0.0015, open: 0.0085, up: 0.0032, low: 0.0055, bow: 0.25, lip: 'ae7053', lipLow: 'c28465', rim: '5a2f22', bite: 0.0017, teeth: 'fff8ec' })] },
  ],
  // Maeras toter Bruder, traurig: blasse Augen, deren äußere Winkel fallen, müde Lider, ein schmaler, gesenkter Mund in der Farbe der Haut
  npc_joren: [
    { from: '8395a2', to: '7d8688', box: [[0.2, 0.36], [0.92, 1.12], [-0.3, 0.3]] }, { from: '565560', to: '5e4b42', box: [[-0.4, 0.4], [0.045, 0.2], [-0.2, 0.5]] },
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
    { hug: 1, draw: [...eyes(-0.002, 1.476, 0.062, { w: 0.0215, h: 0.0135, slant: -0.1, peak: 0, round: 2.6, droop: 0.1, bag: 0.7, cover: 1.24, seal: 0.22, iris: '94602f', lash: '33211c', white: 'f6efe4', skin: 'c89a80' }), ...lips(-0.004, 1.388, { w: 0.032, smile: 0.008, up: 0.006, low: 0.0095, bow: 0.3, lip: 'b5645a', lipLow: 'c67c6e', rim: '6a322e' })] },
  ],

  // Stallknecht, der auf zwei Fingern pfeift: offene grünbraune Augen, die außen hochziehen, schiefes Grinsen
  npc_jost: [
    { from: '8b482a', to: '6a5138', box: [[-0.3, 0.3], [0.86, 0.95], [-0.25, 0.25]], dots: true }, // ausgefranster oranger Rand der Weste
    { from: ['2e2427'], to: 'd9aa8e', box: [[-0.07, 0.056], [1.535, 1.57], [0.03, 0.12]] }, { from: '8a5a34', to: 'd9aa8e', box: [[-0.07, 0.056], [1.533, 1.5675], [0.055, 0.12]] },
    { from: ['a0503f', 'b26a51'], to: 'd9aa8e', box: [[-0.06, 0.04], [1.45, 1.48], [0.07, 0.15]] },
    { level: [-0.0105, 1.465, 0.048, 0.016] }, ...sockets(-0.007, 1.553, 0.045, 0.024, 0.021), { hug: 1, draw: [...eyes(-0.007, 1.553, 0.045, { w: 0.0185, h: 0.0122, slant: 0.12, peak: 0.2, droop: 0.04, cover: 1.24, seal: 0.22, iris: '6c7a3a', lash: '33221a', white: 'f5eee2', skin: 'c4937a' }), ...lips(-0.0105, 1.4655, { w: 0.032, bite: 0.0018, smile: 0.0055, skew: 0.0035, up: 0.0045, low: 0.007, bow: 0.35, lip: 'b0604f', lipLow: 'c47a66', rim: '6b332b' })] },
  ],
  // Zimmermädchen, das lieber zuhört: große graublaue Augen mit Wimpern, kleiner Mund mit klarem Bogen
  npc_lore: [
    { from: 'dccfb4', to: 'deb394', box: [[-0.12, 0.12], [1.555, 1.66], [0.07, 0.13]], dots: true }, { from: '8a5a3b', to: '4a3426', box: [[-0.12, 0.12], [1.59, 1.68], [0.055, 0.085]], dots: true }, // helle Splitter über den Brauen und an den Schläfen, orange Flecken am Haubenrand
    { ease: 14, box: [[-0.32, 0.32], [0.3, 0.82], [0.08, 0.5]] }, { from: ['5e6c92', '4c5c86'], to: 'f6f0e2', box: [[-0.12, 0.1], [0.4, 0.62], [0.08, 0.5]] }, // Kerben in der Schürze, durch die das Kleid schaute
    { from: ['170605', '4a3426', '6e4e38', 'dccfb4', 'bea389'], to: 'deb394', box: [[-0.07, 0.072], [1.532, 1.569], [0.09, 0.14]] },
    { from: 'a45a4e', to: 'deb394', box: [[-0.04, 0.035], [1.46, 1.49], [0.09, 0.15]] },
    { level: [-0.0025, 1.4745, 0.035, 0.015] }, ...sockets(0.001, 1.5515, 0.0485, 0.027, 0.024), { draw: [...eyes(0.001, 1.5515, 0.0485, { w: 0.0205, h: 0.0142, slant: 0.1, peak: 0.05, round: 2.1, lashes: 3, iris: '7f8c96', lash: '2a1c1a', white: 'f7f1e8', skin: 'cb9b80' }), ...lips(-0.0025, 1.4745, { w: 0.0215, bite: 0.0018, smile: 0.002, up: 0.0058, low: 0.0078, bow: 0.9, lip: 'b06a62', lipLow: 'c98a7c', rim: '6e3832' })] },
  ],
  // Ruprecht, der alte Dachdecker, der seinen Namen sucht: helle, müde Augen, außen gesenkt, schwere Lider und Tränensäcke
  npc_nameless: [
    { from: ['3a2a2a', '884b36', 'a8684f', 'ac927c'], to: 'd0a183', box: [[-0.075, 0.055], [1.575, 1.6145], [0.09, 0.16]] },
    { from: ['853d36', 'a75444', 'b97f6b', 'ac927c', 'd6bda5', 'bebca8', 'c4beb0'], to: 'e4e0d6', box: [[-0.06, 0.045], [1.478, 1.502], [0.13, 0.2]] },
    ...sockets(-0.0105, 1.597, 0.0435, 0.024, 0.020), { draw: [...eyes(-0.0105, 1.597, 0.0435, { w: 0.0185, h: 0.0118, slant: -0.18, peak: -0.05, round: 2.3, droop: 0.26, bag: 1, iris: 'a0a6a2', lash: '43312c', white: 'eee6da', skin: 'b98a6e' }), ...lips(-0.0105, 1.492, { w: 0.034, bite: 0.0018, steep: 0.35, reach: 1, smile: -0.002, up: 0.0032, low: 0.0058, bow: 0.2, lip: 'a3625a', lipLow: 'bc7c6e', rim: '5e332f' })] },
  ],
  // Der Kräftige: dunkle, ruhige Augen unter dem Hutrand, breit und kantig, gerader Mund im Bart
  npc_woodcutter: [
    { from: 'a4493c', to: 'c89978', box: [[-0.08, 0.03], [1.51, 1.64], [0.1, 0.2]] }, // rote Hemdsplitter an Wange, Nase und Braue
    { from: ['a4493c', '6f2f2a'], to: '54423a', box: [[0.19, 0.32], [0.86, 0.99], [0.05, 0.26]] }, { from: '82766b', to: '4f4c55', box: up(0.3, 0.6) }, // Tasche und Hose
    { from: ['3a2c26', '6b4a30'], to: 'c89978', box: [[-0.056, 0.047], [1.556, 1.5885], [0.09, 0.16]] },
    { from: ['c89978', 'b68a69'], to: '6b4a30', box: [[-0.055, 0.05], [1.474, 1.497], [0.14, 0.21]] },
    { level: [-0.0025, 1.4855, 0.052, 0.015] }, ...sockets(-0.0045, 1.5745, 0.0385, 0.021, 0.017), { draw: [...eyes(-0.0045, 1.5745, 0.0385, { w: 0.0165, h: 0.0098, slant: 0.02, peak: 0.1, round: 3, droop: 0.14, bag: 0.35, big: 1.06, iris: '5d3b20', lash: '2a1d1a', white: 'efe6d8', skin: 'b2835f' }), ...lips(-0.0025, 1.4865, { w: 0.034, bite: 0.0018, steep: 0.35, reach: 1, smile: 0.0008, up: 0.0036, low: 0.0066, bow: 0.15, lip: 'a35c4a', lipLow: 'bd7a62', rim: '4a241d' })] },
  ],
  // Der Alte mit dem Strohhut: blaue Augen, vom Lachen schmal, Winkel gesenkt, heiterer Mund
  npc_woodcutter1: [
    { from: '6f4f3f', to: '4c3c36', box: [[0, 0.3], [0, 0.35], [-0.2, 0.3]], dots: true }, // rötliche Flecken am linken Stiefel
    { from: ['71442a', '573725', '6a5138'], to: 'c9c2b2', box: [[-0.005, 0.04], [1.48, 1.52], [0.13, 0.18]] }, // brauner Fleck neben der Nase
    { from: ['1d0f08', '573725', 'a87554', 'cbbf9f', 'c09f8a', '998c6e', 'bcb0a0'], to: 'd6aa8d', box: [[-0.071, 0.066], [1.521, 1.561], [0.06, 0.13]] },
    { from: ['998c6e', 'c09f8a', 'ad9281', 'bcb0a0', 'd6aa8d', 'd2a68b'], to: 'c9c2b2', box: [[-0.05, 0.045], [1.428, 1.4535], [0.11, 0.18]] },
    ...sockets(0, 1.5435, 0.0475, 0.025, 0.020), { draw: [...eyes(0, 1.5435, 0.0475, { w: 0.0195, h: 0.0115, slant: -0.12, peak: -0.1, round: 2.1, droop: 0.12, bag: 0.6, iris: '7c8a78', lash: '4a352c', white: 'f3ebde', skin: 'c2937a' }), ...lips(-0.004, 1.4425, { w: 0.032, bite: 0.0018, reach: 1, smile: 0.006, up: 0.003, low: 0.0062, bow: 0.2, lip: 'ae6757', lipLow: 'c58070', rim: '63362d' })] },
  ],
  // Der Junge mit dem roten Schopf: leuchtend grüne, wache Augen, ein Mundwinkel schon oben
  npc_woodcutter2: [
    { from: '8a3f22', to: '7a4e2f', exact: false, box: [[-0.25, 0.27], [1.36, 1.446], [-0.1, 0.1]], dots: true }, // Haarfarbe auf den Schultern der Weste
    { from: 'd3c3b2', to: 'ddb398', box: [[0.05, 0.12], [1.52, 1.6], [0, 0.14]], dots: true }, // bläulicher Fleck auf der linken Wange
    { from: '6289a4', to: '5f7a86', box: up(0.9, 1.4) }, { from: '2c3c4d', to: '40555f', box: up(0.9, 1.1) }, // sonst bleiben sie beim Umfärben blau
    { from: ['3a2c26', 'd3c3b2', 'c9a994', 'c0927b'], to: 'ddb398', box: [[-0.062, 0.062], [1.566, 1.5945], [0.1, 0.16]] },
    { level: [-0.0015, 1.508, 0.042, 0.015] }, ...sockets(-0.0015, 1.5815, 0.0385, 0.022, 0.021), { draw: [...eyes(-0.0015, 1.5815, 0.0385, { w: 0.0172, h: 0.0122, slant: 0.18, peak: 0.25, round: 2.2, iris: '4f8f52', lash: '4a2417', white: 'f6f0e6', skin: 'c79a80' }), ...lips(-0.0015, 1.5075, { w: 0.0265, bite: 0.0018, reach: 1, smile: 0.003, skew: 0.003, up: 0.0042, low: 0.0062, bow: 0.5, lip: 'bb6d5c', lipLow: 'cc8672', rim: '743c31' })] },
  ],
  // Kind: runde Augen, größer als bei Erwachsenen, aber natürlich; kleiner Mund mit Zähnen
  npc_kid: [
    { from: '3e4a55', to: '5a6a78', box: [[-0.09, -0.02], [0.2, 0.31], [0.03, 0.1]] }, // Fleck am Schienbein
    { from: ['3a2c26', 'd1ab92'], to: 'e6bfa3', box: [[-0.06, 0.058], [1.06, 1.096], [0.07, 0.14]] },
    { from: ['f8f2ed', 'e6ccbc', 'f2e6de'], to: 'e6bfa3', box: [[-0.04, 0.042], [1.0, 1.03], [0.09, 0.15]] },
    { level: [0.001, 1.0155, 0.043, 0.018] }, ...sockets(0, 1.079, 0.0415, 0.023, 0.025), { draw: [...eyes(0, 1.079, 0.0415, { w: 0.0178, h: 0.0148, slant: 0.05, peak: 0.02, round: 2, big: 0.9, line: 0.7, iris: '7d5a34', lash: '3f2a20', white: 'f8f3ea', skin: 'd3a78c' }), ...lips(0.001, 1.0165, { w: 0.0215, bite: 0.0018, smile: 0.004, open: 0.0028, up: 0.0032, low: 0.0048, bow: 0.6, lip: 'c4776a', lipLow: 'd68f7e', rim: '7e4238', teeth: 'fffaf2' })] },
  ],
  // Schreiberin: Die Brille bleibt, dahinter schmale, wache Augen in Tintengrün, ein feiner, etwas spitzer Mund
  npc_guest_archive: [
    { from: ['f2e8d2', '54403c', 'ead5b3', '3d2f19', 'e1dcc2'], to: 'e7c6ac', box: [[-0.083, -0.021], [1.375, 1.442], [0.07, 0.16]] }, { from: ['f2e8d2', '54403c', 'ead5b3', '3d2f19', 'e1dcc2'], to: 'e7c6ac', box: [[0.013, 0.079], [1.375, 1.442], [0.07, 0.16]] },
    { from: '5f618c', to: '54403c', box: [[0.02, 0.06], [1.44, 1.47], [0.05, 0.14]] }, { from: ['b39862', 'a0834e', 'ddbe97', 'ddbe97', 'ced5a0', 'e1dcc2'], to: 'e7c6ac', box: [[-0.07, 0.065], [1.3, 1.36], [0.05, 0.17]] }, { level: [-0.004, 1.336, 0.05, 0.02] }, ...sockets(-0.003, 1.409, 0.049, 0.0215, 0.0205, { dome: 0, most: 0.022, rim: 0.008 }), { draw: [...eyes(-0.003, 1.409, 0.049, { w: 0.0185, h: 0.0118, slant: 0.04, peak: 0.12, round: 2.5, droop: 0.12, bag: 0.6, iris: '5b6b46', lash: '3a2d30', white: 'f4ede2', skin: 'd0aa92' }), ...lips(-0.004, 1.332, { w: 0.0255, bite: 0.0018, smile: 0.0035, up: 0.0035, low: 0.0052, bow: 0.75, lip: 'b06a62', lipLow: 'c88679', rim: '6e3c39' })] },
  ],
  // Glöckner: große himmelblaue Augen, weit offen wie einer, der genau hinhört; Lachfalten. Den Mund verdeckt der Bart
  npc_guest_belfry: [
    { from: ['745240', '55352c', 'b28f82', 'd0b49a', '170605'], to: 'e5bfa4', box: [[-0.068, 0.064], [1.558, 1.5935], [0.13, 0.2]] },
    ...sockets(-0.002, 1.5775, 0.0475, 0.025, 0.022), { draw: eyes(-0.002, 1.5775, 0.0475, { w: 0.0195, h: 0.0132, slant: -0.08, peak: 0, round: 2.4, droop: 0.06, bag: 0.9, iris: '5f93b4', lash: '4c3a34', white: 'f6efe5', skin: 'cfa288' }) },
  ],
  // Fischer, der wenig redet: zusammengekniffene Augen in blassem Seegrau, gerader Mund im Bart
  npc_guest_boathouse: [
    { from: ['9c5030', 'a39a90', '947d48', 'd2b490', 'd1b9a6'], to: '64483c', box: [[-0.12, 0.12], [1.53, 1.7], [0, 0.2]], dots: true }, // rote Strähne und graue Splitter in Bart, Brauen und Schläfen
    { from: '996e22', to: '827658' },
    { from: ['582113', '64483c', 'ab8362'], to: 'c8946e', box: [[-0.062, 0.057], [1.632, 1.6655], [0.09, 0.14]] },
    { from: ['e6d8b8', 'f7ebdb'], to: '64483c', box: [[-0.055, 0.055], [1.555, 1.582], [0.11, 0.18]] },
    ...sockets(-0.0005, 1.65, 0.042, 0.024, 0.017), { draw: [...eyes(-0.0005, 1.65, 0.042, { w: 0.0185, h: 0.0098, slant: -0.04, peak: 0.18, round: 2.9, droop: 0.24, bag: 0.75, iris: '9ba39c', lash: '3a231b', white: 'e9dfd0', skin: 'ab7a55' }), ...lips(-0.001, 1.5695, { w: 0.03, bite: 0.0018, smile: -0.0006, up: 0.0032, low: 0.0058, bow: 0.1, lip: '9f5b47', lipLow: 'b5745c', rim: '45221a' })] },
  ],
  // Müller: kleine, runde Augen, von den Backen schmal gelacht, haselbraun
  npc_guest_mill: [
    { from: '6f666a', to: '75594a', box: up(0.05, 0.8) }, { from: '5e4840', to: '75594a', box: up(0.2, 0.8), most: 0.004 },
    { from: ['5e4840', '612115', '543125', 'c2ac8a', 'bf7962'], to: 'ddaf92', box: [[-0.072, 0.0365], [1.46, 1.4945], [0.1, 0.17]] },
    ...sockets(-0.0125, 1.481, 0.0455, 0.024, 0.0215, { most: 0.026 }), { draw: eyes(-0.0125, 1.483, 0.0455, { w: 0.0148, h: 0.0108, slant: -0.14, peak: -0.05, round: 2, droop: 0.02, bag: 0.85, big: 1.05, iris: '7f6430', lash: '3f2820', white: 'f4ebdd', skin: 'c99a80' }) },
  ],
  // Hirte: moosgrüne Augen, vom Wetter schmal, mit Lachfältchen; breites, gutmütiges Lächeln
  npc_guest_shepherd: [
    { from: '978d80', to: '66745f', box: [[-0.3, 0.3], [0.2, 0.4], [-0.1, 0.25]], dots: true }, // graue Scherbe im rechten Strumpf
    { from: '6e5138', to: 'b4aca0', box: [[-0.15, 0.13], [1.44, 1.59], [0, 0.22]], dots: true }, { from: 'b67455', to: 'd6ab8c', box: [[-0.13, 0.12], [1.55, 1.7], [0.05, 0.15]], dots: true }, // braune Splitter am Bartrand, dunkle Kante an der Schläfe
    { from: '170605', to: 'd6ab8c', box: [[0.03, 0.06], [1.63, 1.66], [0.1, 0.15]] }, { ease: 10, box: [[-0.045, 0.035], [1.575, 1.655], [0.12, 0.23]] }, // schwarzer Punkt über dem linken Auge, Knitter am Nasenrücken
    { from: '7f9079', to: '9a7a44', box: [[-0.1, 0.1], [0.66, 0.96], [0.19, 0.4]] }, // Gürtelschnalle in Hemdfarbe
    { from: ['6b5c40', 'bba48f', '5b2313', 'cabda6', '8c7a54', 'b67455'], to: 'd6ab8c', box: [[-0.09, 0.0725], [1.594, 1.6485], [0.1, 0.17]] },
    { from: ['deb18f', 'e6dcc6', 'dacdb4', 'cabda6', 'bba48f'], to: 'b4aca0', box: [[-0.075, 0.058], [1.48, 1.528], [0.14, 0.23]] },
    ...sockets(-0.0075, 1.6215, 0.0585, 0.032, 0.023), { draw: [...eyes(-0.0075, 1.6215, 0.0585, { w: 0.0245, h: 0.0138, slant: -0.13, peak: 0.08, round: 2.3, droop: 0.16, bag: 0.5, iris: '7a8648', lash: '45332a', white: 'f1e9db', skin: 'bf9273' }), ...lips(-0.0085, 1.51, { w: 0.041, bite: 0.0018, reach: 1, smile: 0.007, up: 0.0036, low: 0.0075, bow: 0.25, lip: 'a8644f', lipLow: 'c1806a', rim: '5c3227' })] },
  ],

  npc_mule: [{ from: ['4a3d3b', '75645a'], to: '8d7a68', box: [[0.2, 0.35], [1.08, 1.17], [-0.4, -0.29]], dots: true }, { from: ['4a3d3b', '75645a'], to: '8d7a68', box: [[-0.35, -0.2], [1.08, 1.17], [-0.45, -0.29]], dots: true } /* dunkle Knubbel auf der Kruppe */, { from: '6e403f', to: '75645a' }, { from: 'b04a36', to: '74464a', exact: true } /* Decke: das reine Rot leuchtete im warmen Licht grell orange */],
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
    { cling: '8d88a6', box: up(1.78, 1.84), outward: [0.007, 0.012, 0.05] }, // das äußere Brauenende stand an der Schläfe ab
  ],
  // Reste des Helmbuschs auf der Kuppel: blaue Flecken und ein schwarzer Schlitz; ringsum ist sie Stahl
  guardian: [{ from: ['c4c4d0', '130e11', '3a3a48', '555c6c', '6b7284', 'b5a78c'], to: 'ebdfc6', box: [[-0.2, 0.2], [1.8, 2.1], [-0.3, 0.14]] }, { from: ['c4c4d0', '3a3a48', '555c6c', '6b7284'], to: 'ebdfc6', box: [[-0.06, 0.06], [1.66, 1.8], [-0.3, -0.12]] } /* blaues Dreieck am Hinterkopf */, { from: ['c4c4d0', '130e11', '3a3a48', '555c6c', '6b7284'], to: 'ebdfc6', box: [[-0.2, 0.2], [1.87, 2.1], [0.1, 0.3]] },
    // Der Sehschlitz bestand aus verwaschenen Lichtflecken
    { from: ['ffd58a', 'b5a78c', '3a3a48', '555c6c', '6b7284'], to: 'ebdfc6', box: [[-0.16, 0.16], [1.74, 1.87], [0, 0.3]] }, { draw: [1, -1].flatMap((g) => slit(g, 0.003, 1.838, { from: 0.03, to: 0.108, h: 0.0095, tone: 'ffe3ae', glow: 0.8, frame: '2b2530' })) }],
  soulcaller: [{ flat: -0.078, box: [[-0.14, 0.14], [0.98, 1.15], [-0.2, -0.078]] } /* Gürtelknoten am Rücken stach durch den Umhang */, { from: '5ff0dc', to: '160f24' },
    { from: ['a08c70', '7d6a56', '4a4a58', '85705f'], to: '6c6a78', box: [[-0.25, 0.25], [0.4, 0.98], [-0.2, 0.2]] }, { from: ['5a4434', 'a36e3d'], to: '6c6a78', box: [[-0.25, 0.25], [0.34, 0.75], [-0.2, 0.2]] }, // Hose und Schaft stachen im Lauf hell durch die Robe
    { from: ['a08c70', '7a7758', '6c6a78', '95937b', '5e5a27', '4a4a58', 'd0d0b7', 'afaf9c', '7d6a56', '804f29'], to: 'fff2d2', box: [[-0.07, 0.07], [1.5, 1.77], [0.27, 0.42]] }, { draw: [1, -1].flatMap((g) => light(g, g > 0 ? 0.069 : -0.081, 1.83, 0.0135, { tone: '74ffe8', core: 'd8fff8', glow: 0.8 })) }],
  // Dunkle Splitter auf der Maske
  shade: [{ from: ['62596f', '8c80a4', 'c0bba1', 'c9bfae', '2a2236'], to: 'f2eaf8', box: [[-0.06, 0.06], [1.57, 1.69], [0.205, 0.3]] }],
};
// Linkes Auge des Matrosen: Ein Eck fehlte, seine Kante lag am Rand der Höhle. Jetzt das Gegenstück des rechten, gespiegelt an der Mitte des Schädels
FIXES.wreck_sailor = [{ from: '7fe8d8', to: 'f8efd2', box: [[0, 0.12], [1.49, 1.62], [0, 0.3]] }, { draw: [{ pts: [[0.092, 1.572], [0.062, 1.592], [0.022, 1.577], [0.03, 1.537], [0.063, 1.524], [0.099, 1.555]], tone: '80e9d9', glow: 0.9, lift: 0.0015, group: 'eye1', plane: true }] }];
/** Leuchtende Augen, die beim Vereinfachen schrumpften oder verschwanden: Ton und Kasten am Kopf. Am Telefon ist die Spielansicht (mittel, fern) der Normalfall, dort waren viele Gesichter leer. */
const head = (x, lo, hi) => [[-x, x], [lo, hi], [0, 0.8]];
const GLOW = {
  snow_lurker: ['8fdcff', head(0.2, 0.85, 1.0)], warmth_thief: ['8fe6ff', head(0.15, 1.8, 1.95)], night_moth: ['ffc070', head(0.1, 0.7, 0.82)], cave_bat: ['ffd070', head(0.1, 1.38, 1.45)],
  sol_pike: ['b98cff', head(0.2, 1.6, 1.8)], sol_crossbow: ['b98cff', head(0.2, 1.7, 1.86)], sol_drum: ['b98cff', head(0.2, 1.6, 1.78)], sol_medic: ['b98cff', head(0.2, 1.75, 1.92)], sol_hook: ['b98cff', head(0.2, 1.65, 1.82)],
  wreck_sailor: [['7fe8d8', '80e9d9'], head(0.2, 1.45, 1.65)], shell_crab: ['7fe8d8', [[-0.25, 0.25], [0.5, 0.7], [0.5, 0.9]]], storm_gull: ['8fe6f0', head(0.15, 1.5, 1.7)], anchor_hauler: ['7fe8d8', head(0.2, 1.5, 1.7)], fog_singer: ['8ff0e4', head(0.12, 1.6, 1.7)],
  lure_fisher: ['7fe8d8', head(0.25, 1.4, 1.62)], shadow_hunter: ['c07dff', head(0.25, 1.88, 2)], shadeling: ['c9a2ff', head(0.25, 0.65, 0.88)], ruin_archer: ['b98cff', head(0.15, 1.7, 1.88)], drowned: ['3fb4e6', head(0.2, 1.7, 1.9)],
  ash_shaman: ['ff941a', head(0.2, 1.55, 1.72)], lamp_moth: ['7fe8d8', head(0.15, 0.9, 1.05)], oil_carrier: ['6fe0d0', head(0.15, 1.52, 1.68)], dune_walker: ['6ad4d8', head(0.2, 1.6, 1.78)], cursed_knight: ['a35cff', [[-0.13, 0.12], [1.835, 1.9], [0.14, 0.4]], 0.09 /* sie liegen tief hinter der Maske */],
};
for (const [name, [marks, box, most]] of Object.entries(GLOW)) FIXES[name] = [...(FIXES[name] ?? []), { marks, box, most }];
// Saum der bodenlangen Roben: Die Kettenspitzen lagen 18 bis 54 cm unter dem Boden, der Rock klappte im Stand zufällig um
for (const [name, hem, floor] of [['mist_witch', ['robe'], 0.09], ['tide_priest', ['robe', 'cape']], ['eclipse_acolyte', ['robe']], ['npc_maera', ['cope']], ['c_healer', ['robe']], ['fleet_captain', ['schoss']], ['soulcaller', ['cape', 'robe', 'front']], ['arcanist', ['cape', 'robe', 'fp'], 0.02 /* höher kürzte es den Umhang, und im Sprung flöge er durchs Haar */]]) FIXES[name] = [...(FIXES[name] ?? []), { hem, ...(floor && { floor }) }];
// Farbreste der Vorlage: Kleckse von Kopfputz und Goldrand auf der linken Hälfte der Maske, Licht auf der Nase des Helms, ein heller Splitter im Brustpelz
FIXES.eclipse_acolyte.unshift({ from: ['e04fd6', 'ecc05c', 'd0a052', 'a99abf', 'cfc2dc', '8d7aa8'], to: 'fff8ec', box: [[-0.16, 0.17], [1.6, 1.9], [-0.18, 0.05]] });
FIXES.eclipse_acolyte.unshift({ from: ['e04fd6', 'ecc05c', 'a99abf', 'cfc2dc', 'eec8db'], to: 'fff8ec', box: [[0.07, 0.17], [1.84, 1.96], [-0.165, 0.05]] });
FIXES.cursed_knight.unshift({ from: 'a35cff', to: 'dcb14a', box: [[-0.035, 0.02], [1.79, 1.84], [0.2, 0.35]] });
FIXES.lamp_moth.unshift({ from: 'f2e8d0', to: 'b8925c', box: [[0.1, 0.25], [0.65, 0.8], [0.1, 0.25]] });
// Eine Augenhöhle der Motte liegt doppelt: Die Tusche ihrer Kehrseite verdeckte von nah das Leuchten
FIXES.lamp_moth.unshift({ single: true, box: [[-0.12, 0.12], [0.9, 1.0], [0.2, 0.3]] });
// Baldur: Das Weiß der Augen lief über die Wangen, die Pupillen waren Kleckse am Rand. Schmale, strenge Augen in Stahlblau unter schwerem Lid
const stern = (x, y, side, group) => { const at = (l) => l.map(([u, v]) => [x + side * u, y + v]), turn = (l) => (side < 0 ? [...l].reverse() : l); return [
  { pts: turn(at([[-0.0145, -0.002], [-0.005, -0.0065], [0.006, -0.006], [0.0145, 0.0005], [0.0085, 0.0055], [-0.004, 0.0045]])), tone: 'ece2d6' },
  { pts: turn(at([[-0.0065, 0.004], [-0.0055, -0.003], [0, -0.0062], [0.0055, -0.003], [0.006, 0.005]])), tone: '4d7ba3' },
  { pts: turn(at([[-0.0028, 0.0035], [-0.0024, -0.0012], [0, -0.0028], [0.0024, -0.0012], [0.0028, 0.004]])), tone: '1c1622' },
  { pts: turn(at([[-0.0165, -0.0015], [-0.004, 0.0038], [0.0085, 0.0046], [0.017, 0.0005], [0.0095, 0.0085], [-0.0045, 0.0078]])), tone: '4b3530' },
].map((shape) => ({ lift: 0.0015, group, plane: true, ...shape })); };
FIXES.cap_shield = [
  { from: ['c0b9ab', 'b78b78', 'a06047', '170905', 'c9b09b', '7c5c48', 'b2a799', 'a3978a'], to: 'e7c8ac', box: [[-0.079, 0.06], [1.876, 1.9165], [0.03, 0.3]] },
  { draw: [...stern(-0.05, 1.897, -1, 'eye1'), ...stern(0.036, 1.897, 1, 'eye2')] },
];
// Köpfe, die in der Vorlage zu ihrer linken Seite schauten (Grad, gemessen an der Spiegelachse des Gesichts): Sie sahen am Helden vorbei und kippten beim Nicken schräg weg
for (const [name, straight] of Object.entries({ npc_onno: 19, shadow_hunter: 16, sol_hook: 13, kiln_warden: 10, wreck_bosun: 9, npc_joren: 9, npc_frauke: 11, chain_daughter: 11, npc_guest_archive: 7, lodge_warden: 9, fleet_captain: 8, cloth_weaver: 10, belfry_warden: 14, npc_mule: 33, thorn_beast: -6, lure_fisher: 13, ice_hound: 8, wreck_sailor: 12, tunnel_digger: 15, shutter_guard: 10 })) FIXES[name] = [...(FIXES[name] ?? []), { straight, ...(['npc_joren', 'npc_frauke', 'chain_daughter'].includes(name) ? { iris: 0.0004 } : {}) }];

/** Schädel, Ohren und Geweih fest am Kopf: Schnittlinie [z, y] vom Nacken zur Kehle */
for (const [name, firm, width, jaw] of [
  ['hollow_stag', [[0.796, 1.9], [1.015, 1.42]], 0.16, true], ['sand_jackal', [[0.36, 1.223], [0.53, 0.963]], 0.1], ['npc_mule', [[0.86, 1.6], [0.86, 1]], 0.14], ['ice_hound', [[0.45, 1.15], [0.62, 0.93]], 0.1, true],
  ['war_hound', [[0.5, 1.36], [0.64, 1.06]], 0.09, true], ['thorn_beast', [[0.62, 1.35], [0.74, 0.8]], 0.15], ['tide_priest', [[0, 1.62], [0.45, 1.45]], 0.15], ['eclipse_acolyte', [[-0.3, 1.7], [0.1, 1.6]], 0.12], ['beam_carrier', [[-0.2, 1.47], [0.28, 1.17]], 0.08],
]) (FIXES[name] ??= []).push({ firm, width, jaw });
// Eine Ranke hing von der linken Flanke bis zum Boden und sah wie ein fünftes Bein aus
FIXES.thorn_beast.push({ cut: true, box: [[0.53, 1.2], [-0.2, 0.93], [-0.02, 0.6]] }, { fill: true, box: [[0.35, 0.7], [0.4, 1.05], [-0.1, 0.7]] });
// Der rechte Unterarm der Vorlage steht nach hinten ab, seine Hand umschloss den Hammer nicht
(FIXES.ash_tyrant ??= []).push({ mirror: 'L' });

// ───── Stoff und Haar der Bosse, Wärter, Hauptleute und Zwischengegner an ihren Ketten (behang.mjs, Bericht docs/befunde/haar-bosse.md) ─────
const all = (lo, hi, z = [-2, 2], x = [-2, 2]) => [x, [lo, hi], z];
/** Farben des Mooses und Fells, das am Hirsch herabhängt */ const STAG_COAT = ['61784a', '50643e', '414116', '9ddcb8'], ARMS = ['armL', 'foreL', 'handL', 'armR', 'foreR', 'handR'];
/** Schurz des Schmieds und sein Bart: als Boss und als Bewohner dasselbe, nur die Tiefe `z` der Datei ist anders */
const father = (z) => [
  { hang: ['schurz*'], az: [-80, 0, 80], tones: ['8a6248', '54403c'], box: all(0.26, 0.86, [0.0 + z, 1], [-0.33, 0.31]), hold: 0.14 },
  { hang: ['latz*'], az: [102, 180, -102], tones: ['8a6248', '54403c'], box: all(0.26, 0.86, [-1, 0.0 + z], [-0.33, 0.31]), hold: 0.14 },
  { hang: ['bart'], tones: ['efe8d8'], box: all(0.98, 1.44, [0.08 + z, 1], [-0.16, 0.16]), top: 1.4, hold: 0.16 },
  { under: ['schurz*', 'latz*'] },
];
const HANGING = {
  archive_warden: [{ hang: ['robe*'], box: all(-0.1, 1.16), shoes: ['33364a'] }],
  ash_tyrant: [{ hang: ['cape*'], tones: ['8f5e44', '80583e'], box: all(0.48, 1.06, [-1, -0.1]), az: [-115, -160, 160, 115], hold: 0.12, blend: 3, share: 0.75 }, { hang: ['bart'], tones: ['e0d2b8', 'bdb09a', 'ecd8b8'], box: all(1.5, 2.06, [0.0, 1], [-0.22, 0.22]), top: 2.02, hold: 0.2, off: [] }],
  bath_warden: [{ hang: ['rock*'], box: all(0.18, 1.12), not: ['deb192', '7a4c38'] }, { hang: ['tuch'], tones: ['f4e4c0'], box: all(1.1, 1.52, [0.22, 1]) }, { hang: ['tuchb'], tones: ['f4e4c0'], box: all(1.1, 1.52, [-1, 0.08]) }, { hang: ['zopf'], tones: ['c05a3c'], box: all(1.45, 1.72, [-1, 0.06]), off: [], hold: 0.08 }],
  belfry_warden: [{ hang: ['latz'], tones: ['6f9a8c', '86ae9e', '4d7268'], box: all(0.5, 1.08, [0.02, 1], [-0.15, 0.15]) }],
  boat_warden: [{ hang: ['schoss*'], tones: ['d6a43a', 'dcab3c', 'a07434', 'b88a34', 'b08234', 'ecc050'], box: all(0.5, 1.2) }, { hang: ['bart'], tones: ['f8f6f0', 'dcdce4'], box: all(1.5, 1.85, [0.12, 1], [-0.16, 0.16]), hold: 0.12, off: [] }, { shed: ['schoss*'] }],
  cap_banner: [{ hang: ['rock*'], tones: ['77708e', 'a69db4'], box: all(0.4, 1.2) }, { hang: ['zopf'], tones: ['e0c070'], box: all(1.3, 1.82, [0.08, 1], [-0.2, -0.03]), off: [], hold: 0.1 }, { shed: ['rock*'] }, { under: ['rock*'] }],
  cap_chainer: [{ hang: ['schurz*'], tones: ['46404e', '6a4a40'], box: all(0.55, 1.06), hold: 0.12, shell: 0.86 }, { ease: 5, box: all(1.17, 1.3, [-1, -0.05], [-0.36, 0.36]) } /* Stufe über dem Gurt fing als heller Strich das Kantenlicht */],
  cap_drummer: [{ hang: ['schoss*'], not: ['4a3e44'], box: all(0.34, 0.74), hold: 0.08 }],
  cap_ferryman: [{ hang: ['zopfa'], tones: ['6a4c3c', '4a3e44'], box: all(1.25, 1.74, [0, 1], [0.03, 0.3]), off: [], hold: 0.1, low: 1.42, share: 0.35 /* an der Brust mit dem Hemd verwachsen */ }, { hang: ['zopfb'], tones: ['6a4c3c', '4a3e44'], box: all(1.25, 1.74, [0, 1], [-0.3, -0.03]), off: [], hold: 0.1, low: 1.42, share: 0.35 }],
  cap_houndmaster: [{ hang: ['schoss*'], tones: ['5c6852'], box: all(0.6, 1.08), hold: 0.1 }],
  cap_powder: [{ hang: ['schoss*'], tones: ['7a5638', '4a4044', 'a8784c', '653321'], box: all(0.26, 0.68, [0.05, 1], [-0.24, 0.12]), hold: 0.08 }, { under: ['schoss*'] }],
  cap_shield: [{ hang: ['schurz*'], tones: ['4c5a80'], box: all(0.36, 1.0) }],
  cap_surgeon: [{ hang: ['kittel*', 'schurz'], tones: ['5e4638'], box: all(0.5, 1.22) }, { shed: ['kittel*', 'schurz'] }],
  cap_twins: [{ hang: ['schossl*', 'schossr*'], not: ['463a42'], box: all(0.48, 1.12), spare: [[[-0.14, 0.14], [0.4, 1.1], [0.04, 0.4]], [[-0.2, 0.2], [0.4, 0.64], [-0.1, 0.4]]] }, { shed: ['schossl*', 'schossr*'] }],
  cap_watcher: [{ hang: ['rock*'], tones: ['827d98', '716c80', '565160', '8d8998'], box: all(0.64, 1.14) }],
  chain_daughter: [{ hang: ['schurz*'], tones: ['a46336', '8f562d'], box: all(0.64, 1.06, [0.1, 1]), hold: 0.12 }, { hang: ['zopf'], tones: ['c4552f', 'ab5046'], box: all(1.3, 1.66, [-1, 1], [0.05, 0.3]), off: [], hold: 0.08 }],
  chain_father: father(0),
  npc_arnulf: father(0.07),
  chain_marshal: [{ hang: ['schoss*'], tones: ['a08458', '6a4c3c', '80684c'], box: all(0.5, 1.16), spare: [[[-0.2, 0.2], [0.4, 1.0], [-0.12, 0.12]]] }],
  chain_master: [{ hang: ['robe*'], not: ['cbbfe2', 'dcb878', 'eec25e', 'a999c0', 'f0c052'], box: all(0.12, 1.06) }, { shed: ['robe*'] }],
  chain_smith: [{ hang: ['schurz'], tones: ['c08d4e'], box: all(0.46, 0.98, [0.05, 1]) }],
  cloth_weaver: [{ hang: ['rock*'], shoes: ['2e2740'], box: all(0.02, 0.98), low: 0.2, hold: 0.16 }, { ease: 30, box: all(0.08, 0.56, [-0.8, -0.38], [0.38, 0.8]) } /* Buckel der Vorlage hinten links in der Borte */],
  councilman: [{ hang: ['rock*'], shoes: ['4a3c38'], box: all(0.03, 1.1) }],
  drowned_oracle: [{ hang: ['robe*'], tones: ['558690', '48747c'], box: all(-0.1, 1.16), off: ARMS }, { hang: ['slvL'], tones: ['558690', '48747c'], on: ['foreL', 'handL'] }, { hang: ['slvR'], tones: ['558690', '48747c'], on: ['foreR', 'handR'] }, { hang: ['hair*'], tones: ['5d8a88', '558690', '48747c', '456a66'], box: all(1.24, 1.86, [-1, -0.3], [-0.17, 0.17]), low: 1.46, off: ARMS, hold: 0.12, share: 0.6, axis: [0, -0.22], az: [150, -150, 165, -165, 180] }],
  eclipse_heart: [{ hang: ['robe*'], box: all(-0.1, 1.28), off: ARMS, hold: 0.18 }],
  // Stiefelschäfte und Hose unter dem Mantel tragen dessen Farbe: Streift ein Knie doch den Stoff, sieht man keinen dunklen Fleck
  forge_warden: [{ from: ['76503a', '1c0c06', '624944', '6a5672'], to: '8e6a50', box: all(0.32, 0.9), on: ['legL', 'legR', 'shinL', 'shinR'], dots: true }, { hang: ['mantel*'], not: ['76503a', '1c0c06', '5e453c'], box: all(0.12, 1.04) }, { shed: ['mantel*'] }],
  // Der flache Boden innen in der Glocke hing an Schienbeinen und Saum zugleich und zog Fäden; zu sehen ist er nie
  frost_nurse: [{ cut: true, any: true, box: [[-0.42, 0.42], [0.165, 0.32], [-0.42, 0.1]] }, { hang: ['gown*'], shoes: ['0d0d0f', '111111', '4a332c'], box: all(-0.1, 1.2), hold: 0.16, axis: [0, -0.16], low: 0.14 }, ...[['zopfl', [0.03, 0.3]], ['zopfr', [-0.3, -0.03]]].map(([strand, x]) => ({ hang: [strand], tones: ['eeebe4', 'fffaf0', 'c9c6cc'], box: all(1.5, 1.94, [-0.12, 1], x), off: [], hold: 0.12, share: 0.5 })),
    // Die Borte liegt auf dem Rock und muss genau mit ihm gehen, sonst zackt der Rock hindurch
    { follow: '43598a', tone: 'f6e8c4', box: all(0.45, 0.85, [-1, 0.1]) }],
  high_priest: [{ hang: ['robe*'], box: all(-0.1, 1.1), off: ARMS, hold: 0.16 }],
  house_steward: [{ hang: ['frack*'], tones: ['5c5678'], box: all(0.7, 1.18, [-1, 0.06]) }],
  kiln_warden: [{ from: ['544c60', '62586e', '4a4050', '6a6076'], to: '96643f', box: all(0.5, 0.95, [0.06, 0.4], [-0.27, 0.27]), on: ['legL', 'legR', 'shinL', 'shinR'], dots: true } /* Hose unter der Schürze, wie beim Mantel der Schmiedewärterin */, { hang: ['kittel*'], box: all(0.5, 0.94), spare: [all(0.4, 0.59, [-1, 0.17])], tones: ['96643f', '544c60', '62586e', 'c48a48', 'b47e44', 'bc9058', 'a26e48'], hold: 0.1 }, { shed: ['kittel*'] }],
  light_keeper: [{ hang: ['kleid*'], box: all(0.05, 1.14), not: ['d8b294', 'd9b294'] }],
  lodge_warden: [{ hang: ['mantel*'], tones: ['ad7c4e', 'f0d8a8', 'd6b07a', '80624a'], box: all(0.48, 1.1) }, { hang: ['bart'], tones: ['c8c4c0', '918d83'], box: all(1.4, 1.95, [-0.02, 1], [-0.2, 0.2]), hold: 0.16, off: [] }, { shed: ['mantel*'], gap: 0.28 }],
  mill_warden: [{ hang: ['schoss*'], tones: ['7f8c4c', '8d9670', '4a4d26'], box: all(0.28, 0.84), hold: 0.1 }, { shed: ['schoss*'], gap: 0.28 }, { under: ['schoss*'] }, { from: ['5e453c', '4a4d26'], to: '7f8c4c', box: all(0.28, 0.76, [-1, 0.04], [-0.47, 0.47]), dots: true } /* Hose unter dem Rock, deren Ecken halb an ihm hängen */],
  net_master: [{ hang: ['schoss*'], tones: ['4a777c', '4f746c'], box: all(0.44, 1.04) }, { hang: ['bart'], tones: ['f8efd6'], box: all(1.15, 1.72, [0.06, 1], [-0.22, 0.22]), top: 1.68, hold: 0.18, off: [] }],
  raven_hunter: [{ hang: ['robe*'], tones: ['7e8a5a', '454a5c'], box: all(0.46, 0.84), hold: 0.08 }, { under: ['robe*'] }],
  snow_warden: [{ hang: ['rock*'], tones: ['53719a', 'a88a6c', '9c7c60', '716360', '5e5a68'], box: all(0.53, 1.1), hold: 0.1 }, { hang: ['bart'], tones: ['f4f6fa'], box: all(1.4, 1.93, [0.06, 1], [-0.17, 0.14]), hold: 0.16, off: [] }, { shed: ['rock*'] }],
  town_crier: [{ hang: ['rock*'], tones: ['a07c42', '4e767c', 'c69c50'], box: all(0.6, 1.02), hold: 0.08 }],
  wreck_bosun: [{ hang: ['schurz*'], tones: ['8c6a50', '6a4c3e'], box: all(0.46, 1.0, [0.02, 1]) }, { hang: ['zopf'], tones: ['689088'], box: all(1.6, 1.95, [-1, -0.14]), along: 'z', hold: 0.08, off: [] }, { under: ['schurz*'] }],
  fog_ringer: [{ hang: ['robe*'], not: ['bc9860'], box: all(-0.1, 1.06), off: ARMS, spare: [all(0.24, 1.1, [-1, -0.13])] }, { hang: ['haar*'], tones: ['fbf6ea', 'dcd6c4'], box: all(0.2, 1.24, [-1, -0.1], [-0.4, 0.4]), hold: 0.2 }],
  hollow_stag: [
    /* fast schwarze Splitter am Widerrist: Rindenbraun */ { from: '170d05', to: '463b36', box: all(1.4, 2.2, [-0.5, 0.5]) },
    ...[['L', [0.06, 0.5]], ['R', [-0.5, -0.06]]].flatMap(([side, x]) => [
      { hang: ['mane' + side], tones: STAG_COAT, box: [x, [0.95, 1.5], [0.44, 0.92]], hold: 0.16, off: [] },
      { hang: ['drape' + side], tones: STAG_COAT, box: [x, [0.95, 1.45], [0.02, 0.44]], hold: 0.14, off: [] },
      { hang: ['loin' + side], tones: STAG_COAT, box: [x, [1.1, 1.45], [-0.6, 0.02]], hold: 0.14, off: [] },
    ]),
    { hang: ['beard'], tones: STAG_COAT, box: [[-0.08, 0.08], [0.9, 1.5], [0.5, 1.2]], hold: 0.14, off: [] },
    { hang: ['tail'], box: [[-0.12, 0.12], [0.9, 1.6], [-1, -0.58]], along: 'z', hold: 0.06, off: [] },
  ],
};
// Das Spiegelbild der Zwillinge ist eine eigene Datei
HANGING.twin_image = HANGING.cap_twins;
for (const [name, list] of Object.entries(HANGING)) FIXES[name] = [...(FIXES[name] ?? []), ...list];

// ================================================================ Stoff und Haar der gewöhnlichen Figuren hängen an ihren Ketten (`drape`, haengen.mjs)
/** Hosen, Hemd und Stiefel tragen eigene Farben; genannt ist je Figur, was hängt */
const LOOSE_FOLK = {
  anchor_hauler: [{ drape: 'schurz*', most: 1, tone: ['f4e8c4', 'd2bd90'], on: ['hips', 'leg*'] }],
  ash_shaman: [{ drape: 'robe*', legs: [0.14, 0.14, 0.15], even: 0.14, tone: ['c8b69a', '7c5a5c', 'dc9444', 'a87a50'], inner: 0.06 }],
  bell_bearer: [{ drape: 'rock*', most: 0.68, even: 0.26, core: 0.85, inner: 0.06, legs: [0.15, 0.15, 0.16], tone: ['c4a55c', '80684e', '927450'], off: ['hand*', 'fore*', 'arm*'] }],
  candle_snuffer: [{ drape: 'schoss*', legs: [0.13, 0.12, 0.13], even: 0.16, most: 1, tone: ['6076a0', 'c8a868'] }],
  cellar_dweller: [{ drape: 'rock*', legs: [0.14, 0.14, 0.15], even: 0.14, tone: ['80684e', '5e4c40'], on: ['hips', 'leg*', 'spine'] }],
  fog_singer: [{ drape: 'kleid*', legs: [0.14, 0.14, 0.15], even: 0.14, tone: ['8fb0a8', 'f4ecce'], off: ['hand*', 'fore*', 'arm*', 'toe*'] }],
  lost: [{ drape: 'rock*', legs: [0.14, 0.14, 0.15], even: 0.14, tone: ['9c7f58', 'b0935f'], on: ['hips', 'leg*', 'spine'] }],
  lure_fisher: [{ drape: 'kittel*', legs: [0.13, 0.12, 0.13], even: 0.16, most: 1, tone: ['667f6e'] }],
  mirror_bearer: [{ drape: 'rock*', most: 0.72, even: 0.2, core: 0.85, legs: [0.12, 0.11, 0.12], tone: ['8a644c', '4c8288', '4c4038'] }],
  npc_brannoc: [{ drape: 'apron*', most: 0.8, even: 0.2, core: 0.85, legs: [0.12, 0.11, 0.12], tone: ['84593f', '6a4836'], box: [[-0.4, 0.4], [0.38, 1.2], [-0.4, 0.4]] }],
  npc_guest_archive: [{ drape: 'robe*', most: 0.8, even: 0.2, core: 0.85, legs: [0.14, 0.14, 0.15], tone: ['b39862', '5f618c', '4c4c70', 'f2e8d2'], inner: 0.06 }],
  npc_guest_chainforge: [{ drape: 'apron*', most: 0.8, even: 0.2, core: 0.85, legs: [0.12, 0.11, 0.12], tone: ['4a3f44', '5c5058'], on: ['leg*', 'hips', 'spine'], box: [[-0.3, 0.3], [0.38, 1.2], [0.085, 0.4]] }],
  npc_guest_kiln: [{ drape: ['robe*'], legs: [0.13, 0.12, 0.13], even: 0.16, most: 1, tone: ['705648', 'dccfae'], inner: 0.06 }],
  npc_guest_lodge: [{ drape: 'coat*', legs: [0.14, 0.14, 0.15], even: 0.14, tone: ['6e6e56', '545a40'] }],
  npc_lost_soul: [{ drape: 'robe*', tone: ['7fa9b2', '5f8790', 'c4c2b4', '3f616a'], off: ['hand*', 'fore*', 'arm*'] }],
  npc_osric: [{ drape: 'rock*', most: 0.4, even: 0.26, tone: ['5e3646', 'a8967c'], inner: 0.06, off: ['hand*', 'fore*', 'arm*'] }],
  oil_carrier: [{ drape: 'rock*', legs: [0.14, 0.14, 0.15], even: 0.14, tone: ['544236', '80604a', 'a8784c', 'c08c52'], inner: 0.06, box: [[-0.6, 0.6], [0.26, 1.2], [-0.6, 0.6]] }],
  rime_walker: [{ drape: 'coat*', legs: [0.14, 0.14, 0.15], even: 0.14, tone: ['5a719c'] }],
  scarecrow: [{ drape: 'mantel*', legs: [0.14, 0.14, 0.15], even: 0.14, tone: ['7486a4', '75627e'], on: ['leg*', 'hips', 'spine', 'shin*'] }],
  shutter_guard: [{ drape: 'schurz*', legs: [0.14, 0.14, 0.15], even: 0.14, tone: ['86644a'] }],
  sol_crossbow: [{ drape: 'rock*', most: 0.74, legs: [0.15, 0.16, 0.21], even: 0.26, core: 0.85, inner: 0.06, tone: ['cdb27a', '9088b4'] }],
  sol_drum: [{ drape: 'rock*', legs: [0.13, 0.12, 0.13], even: 0.16, most: 1, tone: ['cdb27a'], inner: 0.06 }],
  sol_medic: [{ drape: 'rock*', legs: [0.13, 0.12, 0.13], even: 0.16, most: 1, tone: ['706889', 'dccba4', 'f6ebcf', 'aea089'], inner: 0.06 }],
  sol_pike: [{ drape: 'rock*', most: 0.8, legs: [0.15, 0.16, 0.21], even: 0.26, core: 0.85, inner: 0.06, tone: ['cdb27a'] }],
  sol_sapper: [{ drape: 'rock*', tone: ['754734'], on: ['leg*', 'hips', 'spine'], box: [[-0.4, 0.4], [0.31, 1.1], [-0.6, 0.6]], legs: [0.16, 0.12, 0.1] }],
  sol_shield: [{ drape: 'rock*', legs: [0.14, 0.14, 0.15], even: 0.14, tone: ['cdb27a'], inner: 0.06 }],
  sol_hook: [{ drape: 'rock*', legs: [0.14, 0.14, 0.15], even: 0.14, tone: ['cdb27a', 'b8995f', 'a4672e'] }],
  wall_listener: [{ drape: 'rock*', legs: [0.13, 0.12, 0.13], most: 1, tone: ['93584a', 'e8d8b4', '74463e'], box: [[-0.4, 0.4], [0.17, 1.2], [-0.4, 0.4]] }],
  c_arcanist: [{ drape: 'coat*', most: 1, sheet: 0.06, legs: [0.13, 0.12, 0.13], tone: ['eceef0', 'c4cedd', '46558a', '8ea6c6', '566da0'], on: ['leg*', 'hips', 'spine', 'shin*'], /* ohne die Stiefelschäfte in der Mitte, die das Blau des Saums tragen */ box: [[[-0.6, 0.6], [0.9, 1.2], [-0.6, 0.6]], [[-0.6, 0.6], [0.15, 0.9], [-0.6, -0.08]], [[-0.6, 0.6], [0.15, 0.9], [0.115, 0.6]], [[-0.6, -0.155], [0.15, 0.9], [-0.08, 0.115]], [[0.155, 0.6], [0.15, 0.9], [-0.08, 0.115]]] }],
  c_hunter: [{ drape: 'tun*', legs: [0.14, 0.14, 0.15], even: 0.14, tone: ['6c8052', '556a44', '5c5038'] }],
  npc_corvin: [{ drape: 'coat*', legs: [0.13, 0.12, 0.13], even: 0.16, most: 1, tone: ['4c7a6c', '3f6258'] }],
  npc_frauke: [{ drape: 'schurz*', legs: [0.13, 0.12, 0.13], tone: ['8f562d', 'a46336'], on: ['leg*', 'hips', 'spine'] }],
  npc_guest_belfry: [{ drape: 'coat*', most: 0.72, even: 0.2, core: 0.85, legs: [0.12, 0.11, 0.12], tone: ['6a7680', '76838e'] }],
  npc_guest_mill: [{ drape: 'apron*', legs: [0.14, 0.14, 0.15], even: 0.14, tone: ['e8dcc0'] }],
  npc_maera: [{ drape: 'robe*', most: 0.72, even: 0.2, core: 0.85, legs: [0.12, 0.11, 0.12], tone: ['f0e4c6'], off: ['hand*', 'fore*', 'arm*'] }],
  npc_merchant: [{ drape: 'coat*', most: 0.8, even: 0.2, core: 0.85, legs: [0.12, 0.11, 0.12], tone: ['b89c62', '7c7a50', '967c50'] }],
  npc_onno: [{ drape: 'schuerze*', legs: [0.14, 0.14, 0.15], even: 0.14, tone: ['3f706c', 'ece0c4'], on: ['leg*', 'hips', 'spine'] }],
  npc_swantje: [{ drape: 'schurz*', legs: [0.14, 0.14, 0.15], even: 0.14, tone: ['8a6040'] }],
  npc_talla: [{ drape: 'schurz*', idle: ['kilt*'], chain: skirt('schurz', 6, 1), tone: ['8a6248'], on: ['leg*', 'hips', 'spine'] }],
  npc_ysolde: [{ drape: 'robe*', most: 0.68, even: 0.26, core: 0.85, inner: 0.06, legs: [0.15, 0.15, 0.16], tone: ['4c5a7c', 'a08a5e', '434e6c', '8f7650', 'f4ead4', 'be9d6c'], off: ['hand*', 'fore*', 'arm*'] }],
  c_guardian: [{ drape: 'schoss*', legs: [0.14, 0.14, 0.15], even: 0.14, chain: skirt('schoss', 6, 2), tone: ['b98d42'], inner: 0.06 }, { drape: 'cape*', tone: ['7a5a42'], box: [[-0.5, 0.5], [0.8, 1.32], [-0.4, -0.04]], top: 1.32, most: 0.6 }],
  crown_archer: [{ drape: 'schoss*', legs: [0.14, 0.14, 0.15], even: 0.14, idle: ['coat*', 'cape*'], chain: skirt('schoss', 6, 2), tone: ['6c84b0', '98a2ba', 'c2c8d8', 'e0d8c4'], on: ['leg*', 'hips', 'spine'], box: [[-0.4, 0.4], [0.45, 1.1], [-0.4, 0.4]] }],
  cursed_knight: [{ drape: 'coat*', legs: [0.14, 0.14, 0.15], even: 0.14, tone: ['63362c'] }],
  soul_eater: [{ drape: 'lende*', legs: [0.14, 0.14, 0.15], even: 0.14, chain: skirt('lende', 6, 2), tone: ['8a78b2'], on: ['hips', 'leg*'] }, { drape: 'lt*', tone: ['8a78b2'], box: [[-0.4, 0.4], [0.72, 1.18], [-0.4, -0.03]], top: 1.18, on: ['spine', 'chest', 'sh*'], most: 0.55 }],
  tunnel_digger: [{ drape: 'rock*', tone: ['846a4a'], on: ['leg*', 'hips', 'spine'], box: [[-0.4, 0.4], [0.5, 1.1], [-0.4, 0.4]], most: 0.5 }],
  warmth_thief: [{ drape: 'decke*', tone: ['96a070', '7c885a'], top: 1.25, off: ['hand*'] }],
  npc_guest_bath: [{ drape: 'robe*', most: 0.8, even: 0.2, core: 0.85, legs: [0.14, 0.14, 0.15], tone: ['5f868e', 'f0e8d0'], off: ['hand*', 'fore*', 'arm*'] }],
  npc_berta: [{ drape: 'rock*', most: 0.8, even: 0.2, core: 0.85, legs: [0.12, 0.11, 0.12], chain: skirt('rock', 6, 3), tone: ['5f7a86', 'f4ecd8', '5f788c'], off: ['hand*', 'fore*', 'arm*'] }],
  npc_greta: [{ drape: 'rock*', most: 0.8, even: 0.2, core: 0.85, legs: [0.12, 0.11, 0.12], chain: skirt('rock', 6, 3), tone: ['6b4a3a', 'f2ead6', 'dccdb0'] }],
  npc_lore: [{ drape: 'rock*', most: 0.8, even: 0.2, core: 0.85, legs: [0.12, 0.11, 0.12], chain: skirt('rock', 6, 3), tone: ['4c5c86', 'f6f0e2'], off: ['hand*', 'fore*', 'arm*'] }],
  npc_kid: [{ drape: 'kittel*', legs: [0.14, 0.14, 0.15], even: 0.14, chain: skirt('kittel', 6, 1), tone: ['c9a050', '94733a'] }],
  npc_tarik: [{ drape: 'schurz*', most: 0.72, even: 0.2, core: 0.85, legs: [0.12, 0.11, 0.12], chain: skirt('schurz', 6, 2), tone: ['96653f'], on: ['leg*', 'hips', 'spine'], box: [[-0.3, 0.3], [0.45, 1.1], [-0.3, 0.3]] }],
  film_keeper_b: [{ drape: 'robe*', tone: ['fff0cf', 'f2dcae'], on: ['hips', 'leg*', 'spine'] }],
  film_keeper_s: [{ drape: 'robe*', most: 0.3, even: 0.3, on: ['hips', 'leg*', 'shin*', 'spine'] }],
  film_linn: [{ drape: 'robe*', tone: ['e4e8ef', '48648f', '5f7fae'], legs: [0.11, 0.1, 0.14], off: ['hand*', 'fore*', 'arm*'] }],
};
/** Bart, Mähne, Zopf, Umhang und Helmbusch. Die Gelenke folgen der Form der Vorlage, darum stehen sie hier von Hand */
const LOOSE_HAIR = {
  anchor_hauler: [{ drape: 'bart', chain: strand('bart', 3, { radial: [0, 0, 1], onto: 'chest' }), tone: ['75874e'], on: ['head', 'sh*'], box: [[-0.4, 0.4], [0.9, 1.4], [0.18, 0.7]], path: [[[-0.02, 1.4, 0.33], [-0.02, 1.28, 0.38], [-0.02, 1.16, 0.44], [-0.02, 1.05, 0.46]]], most: 0.95 }],
  ash_shaman: [{ drape: 'maehne*', chain: cloak('maehne', 3, 2, { hair: true, stiff: 0.09 }), tone: ['c0b4aa', '948880'], box: [[-0.32, 0.32], [0.95, 1.42], [-0.4, -0.06]], top: 1.42 }],
  beam_carrier: [{ drape: 'rock*', tone: ['8a6c4c', '64503e'], box: [[-0.5, 0.5], [0.4, 0.9], [-0.5, 0.5]], most: 0.6 }, { drape: 'bart', chain: strand('bart', 3, { radial: [0, 0, 1], onto: 'chest' }), tone: ['dcd4c6', 'efe2c0'], on: ['head'], box: [[-0.2, 0.2], [0.95, 1.38], [0.12, 0.5]], path: [[[0, 1.36, 0.22], [0, 1.26, 0.27], [0, 1.16, 0.3], [0, 1.07, 0.31]]], most: 0.95 }],
  npc_brannoc: [{ drape: 'bart', chain: strand('bart', 2, { radial: [0, 0, 1], onto: 'chest', stiff: 0.12 }), tone: ['b0623e', 'b8944e'], on: ['head'], box: [[-0.12, 0.12], [1.05, 1.36], [0.08, 0.5]], path: [[[0, 1.35, 0.18], [0, 1.24, 0.24], [0, 1.12, 0.29]]], most: 0.95 }],
  npc_guest_belfry: [{ drape: 'haar', chain: strand('haar', 2, { radial: [0, 0, -1], onto: 'chest', stiff: 0.1 }), tone: ['eee8dc', 'd6cec4'], box: [[-0.3, 0.3], [1.2, 1.5], [-0.4, -0.02]], path: [[[0, 1.49, -0.17], [0, 1.39, -0.22], [0, 1.28, -0.25]]] }],
  shadeling: [{ drape: ['ea', 'eb'], tone: ['7563b4'], on: ['head', 'x_haar'], box: [[-0.9, 0.4], [0.74, 1.5], [-0.4, 0.12]], path: [[[-0.12, 0.8, 0], [-0.3, 0.98, -0.08], [-0.48, 1.12, -0.14], [-0.74, 1.29, -0.2]], [[0.1, 0.84, 0], [0.05, 1, -0.1], [-0.08, 1.16, -0.17], [-0.28, 1.36, -0.23]]], soft: 0.22 }],
  fog_singer: [{ drape: 'zopfh', idle: ['schleier*'], chain: strand('zopfh', 4, { radial: [0.3, 0, -1], onto: 'chest', stiff: 0.16, gravity: 12, drag: 1.6 }), tone: ['94829e'], off: ['hand*'], box: [[-0.2, 0.4], [0.4, 1.45], [-0.4, 0.03]], path: [[[0.05, 1.43, -0.1], [0.09, 1.2, -0.12], [0.16, 0.96, -0.11], [0.21, 0.72, -0.12], [0.24, 0.46, -0.16]]], most: 0.6, seam: 0.11 }, { drape: 'zopfv', chain: strand('zopfv', 2, { radial: [0.5, 0, 1], onto: 'chest' }), tone: ['94829e'], off: ['hand*'], box: [[0.02, 0.4], [1, 1.45], [0.03, 0.4]], path: [[[0.2, 1.43, 0.1], [0.2, 1.28, 0.14], [0.17, 1.1, 0.16]]], most: 0.8, seam: 0.06 }],
  film_linn: [{ drape: 'haar*', tone: ['d9c08a', 'b0925a'], on: ['head', 'sh*', 'chest', 'arm*'], box: [[-0.25, 0.25], [1.05, 1.42], [-0.3, 0.03]], top: 1.42 }],
  ember_fiend: [{ drape: 'hairflamme', idle: ['mane'], chain: strand('hairflamme', 2, { stiff: 0.25, gravity: -5, collide: false }), tone: ['ff941a', 'ff7a24', 'ffb52e'], on: ['head'], box: [[-0.3, 0.3], [1.26, 1.8], [-0.3, 0.16]], path: [[[0, 1.28, 0.05], [0, 1.48, 0.02], [0.01, 1.69, 0]]], most: 1 }],
  c_arcanist: [{ drape: 'umhang*', idle: ['half*'], chain: cloak('umhang', 3, 3, { stiff: 0.14, gravity: 11, drag: 5 }), tone: ['46558a'], on: ['armR', 'chest', 'shR'], box: [[-0.5, 0.45], [0.5, 1.36], [-0.5, -0.02]], top: 1.36, most: 1, sheet: 0.06 }],
  ruin_archer: [{ drape: 'busch', chain: strand('busch', 2, { gravity: 3, stiff: 0.12, collide: false }), tone: ['75629c'], on: ['head'], box: [[-0.3, 0.3], [1.85, 2.3], [-0.5, 0.06]], path: [[[0, 2.08, 0.04], [0, 2.12, -0.16], [0, 2, -0.35]]], legs: [0.1, 0.08, 0.07] }],
};
for (const [name, list] of [...Object.entries(LOOSE_FOLK), ...Object.entries(LOOSE_HAIR)]) FIXES[name] = [...(FIXES[name] ?? []), ...list]; // neue Liste: manche teilen sich zwei Figuren
/** Letzte Reste im Gesicht (docs/befunde/figuren-reste.md). Zuerst Punktierung der Haut dort, wo alte Züge ohne `dots` überdeckt wurden: Die Strichlage der Vorlage stand als Kratzer an Lidern und Mundwinkeln */
const SKIN = { npc_berta: 'dbae92', c_guardian: ['d09d82', 'b09b8c'], cap_shield: 'e7c8ac', npc_corvin: 'e5bc9b', npc_greta: 'e0b89d', npc_guest_archive: 'e7c6ac', npc_guest_belfry: 'e5bfa4', npc_guest_boathouse: 'c8946e', npc_guest_mill: 'ddaf92', npc_guest_shepherd: 'd6ab8c', npc_jost: 'd9aa8e', npc_kid: 'e6bfa3', npc_lore: 'deb394', npc_nameless: 'd0a183', npc_tarik: 'c08a64', npc_woodcutter: 'c89978', npc_woodcutter1: 'd6aa8d', npc_woodcutter2: 'ddb398' };
const REST = {
  npc_woodcutter2: [{ from: ['c9a994', 'c0927b'], to: 'ddb398', box: [[-0.12, 0.12], [1.53, 1.665], [0.04, 0.2]], dots: true }], // dunkler Fleck auf der Stirn und an der Wange
  npc_guest_boathouse: [{ from: 'ab8362', to: 'c8946e', box: [[-0.09, 0.09], [1.63, 1.7], [0.055, 0.15]], dots: true }, { from: 'a1894a', to: '64483c', box: [[-0.12, 0.12], [1.64, 1.691], [0, 0.11]], dots: true }, { from: ['a1894a', 'c8946e'], to: 'b08f5e', box: [[-0.15, 0.13], [1.7, 1.76], [-0.14, 0.18]], dots: true }], // Splitter um die Brauen, Haut auf der Mütze
  npc_kid: [{ from: 'c3a99d', to: 'e6bfa3', box: [[-0.05, 0.05], [1, 1.03], [0.09, 0.2]], dots: true }],
  npc_guest_shepherd: [{ from: ['bba48f', '66745f'], to: 'd6ab8c', box: [[-0.14, 0.14], [1.605, 1.685], [0.05, 0.2]], dots: true }, { from: ['bba48f', 'cabda6'], to: 'b4aca0', box: [[-0.07, 0.09], [1.5, 1.565], [0.12, 0.24]], dots: true }, { ease: 25, box: [[0.005, 0.1], [1.545, 1.616], [0.09, 0.2]] }, { clear: 175, box: [[-0.075, 0.06], [1.465, 1.508], [0.1, 0.26]] }], // graue Punkte über dem Auge, helle Splitter an Nase und Schnurrbart
  chain_marshal: [{ from: ['180805', '6a4c3c', 'ac6a55', 'b58271'], to: '4c5068', box: [[0.005, 0.1], [1.935, 1.99], [0.02, 0.12]], dots: true }, { from: '6a4c3c', to: '4c5068', box: [[-0.11, -0.03], [1.93, 1.97], [0.07, 0.12]], dots: true }, { from: ['d9a68d', 'bc9784'], to: 'efb293', box: [[-0.11, 0.1], [1.93, 1.985], [0.03, 0.12]], dots: true }], // Brauen in einer Farbe
  house_steward: [{ from: 'cfab93', to: '8e7680', over: true, exact: true, box: [[-0.09, 0.08], [2.02, 2.0385], [0.1, 0.25]] }, { ease: 10, box: [[0.035, 0.095], [1.965, 2.025], [0.08, 0.2]] }], // Tränensäcke fingen das Licht und standen als gelbe Pünktchen unter den Augen; Knick in der Wange
  mill_warden: [{ from: ['7f8c4c', '8d9670'], to: '8c97ae', box: [[-0.17, 0.17], [1.82, 1.935], [0.2, 0.34]], dots: true }, { bite: 0.0024, corner: 0.004 }], // Mantelgrün im Schnurrbart; Zahnkante beim Lächeln
  // ---- Kleidung und Körper
  boat_warden: [{ thin: 0.72, on: ['legL', 'shinL'], box: [[0.02, 0.22], [0.6, 1.0], [-0.12, 0.15]] }, { thin: 0.72, on: ['legR', 'shinR'], box: [[-0.22, -0.02], [0.6, 1.0], [-0.12, 0.15]] }], // Hosenknie stieß beim Ausholen durch den Mantel
  high_priest: [{ from: ['d99f9c', 'b98488'], to: '4a7884', box: [[-0.36, 0.36], [1.37, 1.72], [-0.26, -0.03]], dots: true }], // Ärmel unter dem Kragen: Im Sturz drückte ein Zipfel hindurch
  scarecrow: [{ ease: 14, box: [[0.08, 0.32], [1.0, 1.36], [-0.3, 0.02]] }, { ease: 14, box: [[-0.32, -0.08], [1.0, 1.36], [-0.3, 0.02]] }], // Knick zwischen Ärmel und Rücken, dessen Flanke hell aufriss
  npc_maera: [...[[-0.32, -0.085], [0.085, 0.32]].map((x) => ({ from: ['f0e4c6', '7c749c', 'a79bb4', 'ae8ab2', 'd1c5b1'], to: '6f6a9c', box: [x, [1.36, 1.6], [-0.2, 0.2]], dots: true })), { shift: [0, -0.045, -0.01], box: [[-0.32, -0.045], [1.33, 1.6], [-0.2, 0.2]] }, { shift: [0, -0.045, -0.01], box: [[0.045, 0.32], [1.33, 1.6], [-0.2, 0.2]] }, { shift: [0, 0, 0.03], box: [[-0.34, 0.34], [1.15, 1.45], [-0.28, -0.05]] }, ...[[-0.2, -0.04], [0.04, 0.2]].map((x) => ({ cut: true, box: [x, [1.33, 1.5], [0.035, 0.2]] }))], // Schultern und Rücken des Gewands stießen als Splitter durch Kragen und Chormantel
  npc_corvin: [{ ease: 12, box: [[-0.42, -0.12], [1.12, 1.52], [-0.2, 0.2]] }, { ease: 12, box: [[0.12, 0.42], [1.12, 1.52], [-0.2, 0.2]] }], // Zacken im Licht am Oberärmel
  sol_hook: [{ from: 'a4672e', to: 'b8995f', box: [[-0.3, 0.3], [0.45, 0.85], [0.1, 0.35]] }], // orange Flecken im Rock
  sol_crossbow: [{ berth: [0.15, 0.17, 0.25] }, ...[['L', [0, 0.35]], ['R', [-0.35, 0]]].map(([g, x]) => ({ thin: 0.7, on: [`foot${g}`, `toe${g}`, `shin${g}`], box: [x, [-0.05, 0.45], [-0.3, 0.35]] }))], // Stiefel stach beim Hocken und im Sturz hinten durch den Rock
  rime_walker: [{ berth: [0.18, 0.18, 0.17] }], // Knie stach im Lauf vorn durch den Mantel
  sol_medic: [{ berth: [0.19, 0.19, 0.16] }, ...[['L', [0.02, 0.24]], ['R', [-0.24, -0.02]]].map(([g, x]) => ({ thin: 0.8, on: [`legL`, `shinL`].map((b) => b.replace('L', g)), box: [x, [0.36, 0.78], [-0.12, 0.2]] }))], // Knie stieß im Lauf als dunkler Schlitz durch die Schürze
  c_hunter: [{ from: '4c3c36', to: '6e5040', box: [[-0.46, 0.46], [1.0, 1.27], [-0.1, 0.1]], most: 0.0045, dots: true }, { ease: 8, box: [[-0.46, -0.24], [1.03, 1.27], [-0.1, 0.08]] }, { ease: 8, box: [[0.24, 0.46], [1.03, 1.27], [-0.1, 0.08]] }], // ausgefranste Stulpen
  cave_bat: [['L', [0, 0.4]], ['R', [-0.4, 0]]].map(([g, x]) => ({ root: ['chest', 'x_w1' + g], span: [0.12, 0.3], box: [x, [0.9, 1.5], [-0.35, 0.06]] })), // Flügelansatz drehte starr mit dem Flügel und stand beim Heben als helle Scherbe ab
  npc_talla: [{ shift: [0.035, -0.01, 0.055], fade: 0.02, box: [[-0.4, -0.1], [1.12, 1.52], [-0.2, 0.0]] }, { shift: [0.012, -0.035, 0.03], fade: 0.02, on: ['shR', 'armR'], box: [[-0.4, -0.05], [1.3, 1.56], [-0.2, 0.08]] }], // gefütterte Schulter stieß hinten durch den Halbmantel
  tunnel_digger: [{ grip: { L: [0.367, 0.592, -0.077], R: [-0.368, 0.6, -0.075] } }],
};
/** Münder, die im Profil vor Bart oder Haut standen (m) */
for (const [name, inset] of Object.entries({ npc_guest_shepherd: 0.008, npc_corvin: 0.006 })) FIXES[name] = [...(FIXES[name] ?? []), { inset }];
for (const [name, dotted] of Object.entries(SKIN)) FIXES[name] = [...(FIXES[name] ?? []), { dotted }];
for (const [name, list] of Object.entries(REST)) FIXES[name] = [...(FIXES[name] ?? []), ...list];
for (const name of ['boat_warden', 'cap_banner', 'cap_surgeon', 'cap_twins', 'chain_master', 'forge_warden', 'mill_warden', 'snow_lurker', 'sol_crossbow', 'twin_image']) FIXES[name] = [...(FIXES[name] ?? []), { stray: 0.012 }]; // einzelne Dreiecke, die nach dem Nachbinden frei in der Luft standen
/** Handschuhe und Armstücke mit Splittern, die frei neben oder in der Hülse schwebten */
const GLOVES = 'a_gloves_apprentice a_gloves_banner a_gloves_dunes a_gloves_fernwitch a_gloves_goad a_gloves_hull a_gloves_iceweave a_gloves_kiln a_gloves_merchant a_gloves_patchwork a_gloves_prism a_gloves_rampart a_gloves_rimeguard a_gloves_smith a_gloves_stag a_gloves_tyrant s_ash_chain_gloves s_lampwrights_gloves s_summer_garden_gloves u_bear_trap u_root_grip u_slag_hands'.split(' ');
for (const name of GLOVES) FIXES[name] = [...(FIXES[name] ?? []), { stray: 0.003, most: 16 }];
for (const name of ['boat_warden', 'lodge_warden', 'mill_warden', 'snow_warden', 'shadeling']) FIXES[name] = [...(FIXES[name] ?? []), { footing: 120 }]; // in der Fernstufe fehlten Waden und Füße
