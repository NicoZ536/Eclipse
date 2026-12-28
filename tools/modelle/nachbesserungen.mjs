/** Nachbesserungen je Figur für nachbessern.mjs. Formen: { fill, box, tone } für offene Ränder, { drop, box } für lose Splitter, { from, to, box, most } für Farben, { box, loose, to: { Knochen: Anteil } } für Kleinteile, { shorten, box } und { flat, box } für Überstände, { ease, box } für zerknitterte Haut, { level } für Knopfaugen im Netz, { draw } für Gesichtszüge. Alle Maße in der Grundhaltung (m). */
import { brow, eye, eyes, light, lips, mouth, slit, sockets } from './gesicht.mjs';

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
  // Farbflecken aus dem Bild der Vorlage
  // Köchin: runde, warme Augen mit Lachfältchen, kleine Tränensäcke, breiter herzlicher Mund
  npc_berta: [
    { from: '4c626d', to: '5f7a86', box: up(0, 1.35) },
    { from: ['160c08', '2e2427', '49372d', '481c10', 'd8c6b0', 'a0503f'], to: 'dbae92', box: [[-0.11, 0.11], [1.37, 1.51], [0.12, 0.27]] },
    { ease: 14, box: [[-0.11, 0.1], [1.345, 1.43], [0.1, 0.28]] }, // Kerben der alten Mundwinkel
    { draw: [...eyes(-0.002, 1.476, 0.062, { w: 0.0215, h: 0.0135, slant: -0.1, peak: 0, round: 2.6, droop: 0.1, bag: 0.7, iris: '94602f', lash: '33211c', white: 'f6efe4', skin: 'c89a80' }), ...lips(-0.004, 1.388, { w: 0.032, smile: 0.008, up: 0.006, low: 0.0095, bow: 0.3, lip: 'b5645a', lipLow: 'c67c6e', rim: '6a322e' })] },
  ],

  // Stallknecht, der auf zwei Fingern pfeift: offene grünbraune Augen, die außen hochziehen, schiefes Grinsen
  npc_jost: [
    { from: ['2e2427'], to: 'd9aa8e', box: [[-0.07, 0.056], [1.535, 1.57], [0.03, 0.12]] }, { from: '8a5a34', to: 'd9aa8e', box: [[-0.07, 0.056], [1.533, 1.5675], [0.055, 0.12]] },
    { from: ['a0503f', 'b26a51'], to: 'd9aa8e', box: [[-0.06, 0.04], [1.45, 1.48], [0.07, 0.15]] },
    { level: [-0.0105, 1.465, 0.048, 0.016] }, ...sockets(-0.007, 1.553, 0.045, 0.024, 0.021), { draw: [...eyes(-0.007, 1.553, 0.045, { w: 0.0185, h: 0.0122, slant: 0.12, peak: 0.2, droop: 0.04, iris: '6c7a3a', lash: '33221a', white: 'f5eee2', skin: 'c4937a' }), ...lips(-0.0105, 1.4655, { w: 0.032, tooth: 0.0018, smile: 0.0055, skew: 0.0035, up: 0.0045, low: 0.007, bow: 0.35, lip: 'b0604f', lipLow: 'c47a66', rim: '6b332b' })] },
  ],
  // Zimmermädchen, das lieber zuhört: große graublaue Augen mit Wimpern, kleiner Mund mit klarem Bogen
  npc_lore: [
    { from: ['170605', '4a3426', '6e4e38', 'dccfb4', 'bea389'], to: 'deb394', box: [[-0.07, 0.072], [1.532, 1.569], [0.09, 0.14]] },
    { from: 'a45a4e', to: 'deb394', box: [[-0.04, 0.035], [1.46, 1.49], [0.09, 0.15]] },
    { level: [-0.0025, 1.4745, 0.035, 0.015] }, ...sockets(0.001, 1.5515, 0.0485, 0.027, 0.024), { draw: [...eyes(0.001, 1.5515, 0.0485, { w: 0.0205, h: 0.0142, slant: 0.1, peak: 0.05, round: 2.1, lashes: 3, iris: '7f8c96', lash: '2a1c1a', white: 'f7f1e8', skin: 'cb9b80' }), ...lips(-0.0025, 1.4745, { w: 0.0215, tooth: 0.0018, smile: 0.002, up: 0.0058, low: 0.0078, bow: 0.9, lip: 'b06a62', lipLow: 'c98a7c', rim: '6e3832' })] },
  ],
  // Ruprecht, der alte Dachdecker, der seinen Namen sucht: helle, müde Augen, außen gesenkt, schwere Lider und Tränensäcke
  npc_nameless: [
    { from: ['3a2a2a', '884b36', 'a8684f', 'ac927c'], to: 'd0a183', box: [[-0.075, 0.055], [1.575, 1.6145], [0.09, 0.16]] },
    { from: ['853d36', 'a75444', 'b97f6b', 'ac927c', 'd6bda5', 'bebca8', 'c4beb0'], to: 'e4e0d6', box: [[-0.06, 0.045], [1.478, 1.502], [0.13, 0.2]] },
    ...sockets(-0.0105, 1.597, 0.0435, 0.024, 0.020), { draw: [...eyes(-0.0105, 1.597, 0.0435, { w: 0.0185, h: 0.0118, slant: -0.18, peak: -0.05, round: 2.3, droop: 0.26, bag: 1, iris: 'a0a6a2', lash: '43312c', white: 'eee6da', skin: 'b98a6e' }), ...lips(-0.0105, 1.492, { w: 0.034, tooth: 0.0018, steep: 0.35, row: 1, smile: -0.002, up: 0.0032, low: 0.0058, bow: 0.2, lip: 'a3625a', lipLow: 'bc7c6e', rim: '5e332f' })] },
  ],
  // Der Kräftige: dunkle, ruhige Augen unter dem Hutrand, breit und kantig, gerader Mund im Bart
  npc_woodcutter: [
    { from: ['3a2c26', '6b4a30'], to: 'c89978', box: [[-0.056, 0.047], [1.556, 1.5885], [0.09, 0.16]] },
    { from: ['c89978', 'b68a69'], to: '6b4a30', box: [[-0.055, 0.05], [1.474, 1.497], [0.14, 0.21]] },
    { level: [-0.0025, 1.4855, 0.052, 0.015] }, ...sockets(-0.0045, 1.5745, 0.0385, 0.021, 0.017), { draw: [...eyes(-0.0045, 1.5745, 0.0385, { w: 0.0165, h: 0.0098, slant: 0.02, peak: 0.1, round: 3, droop: 0.14, bag: 0.35, big: 1.06, iris: '5d3b20', lash: '2a1d1a', white: 'efe6d8', skin: 'b2835f' }), ...lips(-0.0025, 1.4865, { w: 0.034, tooth: 0.0018, steep: 0.35, row: 1, smile: 0.0008, up: 0.0036, low: 0.0066, bow: 0.15, lip: 'a35c4a', lipLow: 'bd7a62', rim: '4a241d' })] },
  ],
  // Der Alte mit dem Strohhut: blaue Augen, vom Lachen schmal, Winkel gesenkt, heiterer Mund
  npc_woodcutter1: [
    { from: ['1d0f08', '573725', 'a87554', 'cbbf9f', 'c09f8a', '998c6e', 'bcb0a0'], to: 'd6aa8d', box: [[-0.071, 0.066], [1.521, 1.561], [0.06, 0.13]] },
    { from: ['998c6e', 'c09f8a', 'ad9281', 'bcb0a0', 'd6aa8d', 'd2a68b'], to: 'c9c2b2', box: [[-0.05, 0.045], [1.428, 1.4535], [0.11, 0.18]] },
    ...sockets(0, 1.5435, 0.0475, 0.025, 0.020), { draw: [...eyes(0, 1.5435, 0.0475, { w: 0.0195, h: 0.0115, slant: -0.12, peak: -0.1, round: 2.1, droop: 0.12, bag: 0.6, iris: '7c8a78', lash: '4a352c', white: 'f3ebde', skin: 'c2937a' }), ...lips(-0.004, 1.4425, { w: 0.032, tooth: 0.0018, row: 1, smile: 0.006, up: 0.003, low: 0.0062, bow: 0.2, lip: 'ae6757', lipLow: 'c58070', rim: '63362d' })] },
  ],
  // Der Junge mit dem roten Schopf: leuchtend grüne, wache Augen, ein Mundwinkel schon oben
  npc_woodcutter2: [
    { from: ['3a2c26', 'd3c3b2', 'c9a994', 'c0927b'], to: 'ddb398', box: [[-0.062, 0.062], [1.566, 1.5945], [0.1, 0.16]] },
    { level: [-0.0015, 1.508, 0.042, 0.015] }, ...sockets(-0.0015, 1.5815, 0.0385, 0.022, 0.021), { draw: [...eyes(-0.0015, 1.5815, 0.0385, { w: 0.0172, h: 0.0122, slant: 0.18, peak: 0.25, round: 2.2, iris: '4f8f52', lash: '4a2417', white: 'f6f0e6', skin: 'c79a80' }), ...lips(-0.0015, 1.5075, { w: 0.0265, tooth: 0.0018, row: 1, smile: 0.003, skew: 0.003, up: 0.0042, low: 0.0062, bow: 0.5, lip: 'bb6d5c', lipLow: 'cc8672', rim: '743c31' })] },
  ],
  // Kind: runde Augen, größer als bei Erwachsenen, aber natürlich; kleiner Mund mit Zähnen
  npc_kid: [
    { from: ['3a2c26', 'd1ab92'], to: 'e6bfa3', box: [[-0.06, 0.058], [1.06, 1.096], [0.07, 0.14]] },
    { from: ['f8f2ed', 'e6ccbc', 'f2e6de'], to: 'e6bfa3', box: [[-0.04, 0.042], [1.0, 1.03], [0.09, 0.15]] },
    { level: [0.001, 1.0155, 0.043, 0.018] }, ...sockets(0, 1.079, 0.0415, 0.023, 0.025), { draw: [...eyes(0, 1.079, 0.0415, { w: 0.0178, h: 0.0148, slant: 0.05, peak: 0.02, round: 2, big: 0.9, line: 0.7, iris: '7d5a34', lash: '3f2a20', white: 'f8f3ea', skin: 'd3a78c' }), ...lips(0.001, 1.0165, { w: 0.0215, tooth: 0.0018, smile: 0.004, open: 0.0028, up: 0.0032, low: 0.0048, bow: 0.6, lip: 'c4776a', lipLow: 'd68f7e', rim: '7e4238', teeth: 'fffaf2' })] },
  ],
  // Schreiberin: Die Brille bleibt, dahinter schmale, wache Augen in Tintengrün, ein feiner, etwas spitzer Mund
  npc_guest_archive: [
    { from: ['f2e8d2', '54403c', 'ead5b3', '3d2f19', 'e1dcc2'], to: 'e7c6ac', box: [[-0.083, -0.021], [1.375, 1.442], [0.07, 0.16]] }, { from: ['f2e8d2', '54403c', 'ead5b3', '3d2f19', 'e1dcc2'], to: 'e7c6ac', box: [[0.013, 0.079], [1.375, 1.442], [0.07, 0.16]] },
    { from: '5f618c', to: '54403c', box: [[0.02, 0.06], [1.44, 1.47], [0.05, 0.14]] }, { from: ['b39862', 'a0834e', 'ddbe97', 'ddbe97', 'ced5a0', 'e1dcc2'], to: 'e7c6ac', box: [[-0.07, 0.065], [1.3, 1.36], [0.05, 0.17]] }, { level: [-0.004, 1.336, 0.05, 0.02] }, ...sockets(-0.003, 1.409, 0.049, 0.0215, 0.0205, { dome: 0, most: 0.022, rim: 0.008 }), { draw: [...eyes(-0.003, 1.409, 0.049, { w: 0.0185, h: 0.0118, slant: 0.04, peak: 0.12, round: 2.5, droop: 0.12, bag: 0.6, iris: '5b6b46', lash: '3a2d30', white: 'f4ede2', skin: 'd0aa92' }), ...lips(-0.004, 1.332, { w: 0.0255, tooth: 0.0018, smile: 0.0035, up: 0.0035, low: 0.0052, bow: 0.75, lip: 'b06a62', lipLow: 'c88679', rim: '6e3c39' })] },
  ],
  // Glöckner: große himmelblaue Augen, weit offen wie einer, der genau hinhört; Lachfalten. Den Mund verdeckt der Bart
  npc_guest_belfry: [
    { from: ['745240', '55352c', 'b28f82', 'd0b49a', '170605'], to: 'e5bfa4', box: [[-0.068, 0.064], [1.558, 1.5935], [0.13, 0.2]] },
    ...sockets(-0.002, 1.5775, 0.0475, 0.025, 0.022), { draw: eyes(-0.002, 1.5775, 0.0475, { w: 0.0195, h: 0.0132, slant: -0.08, peak: 0, round: 2.4, droop: 0.06, bag: 0.9, iris: '5f93b4', lash: '4c3a34', white: 'f6efe5', skin: 'cfa288' }) },
  ],
  // Fischer, der wenig redet: zusammengekniffene Augen in blassem Seegrau, gerader Mund im Bart
  npc_guest_boathouse: [
    { from: '996e22', to: '827658' },
    { from: ['582113', '64483c', 'ab8362'], to: 'c8946e', box: [[-0.062, 0.057], [1.632, 1.6655], [0.09, 0.14]] },
    { from: ['e6d8b8', 'f7ebdb'], to: '64483c', box: [[-0.055, 0.055], [1.555, 1.582], [0.11, 0.18]] },
    ...sockets(-0.0005, 1.65, 0.042, 0.024, 0.017), { draw: [...eyes(-0.0005, 1.65, 0.042, { w: 0.0185, h: 0.0098, slant: -0.04, peak: 0.18, round: 2.9, droop: 0.24, bag: 0.75, iris: '9ba39c', lash: '3a231b', white: 'e9dfd0', skin: 'ab7a55' }), ...lips(-0.001, 1.5695, { w: 0.03, tooth: 0.0018, smile: -0.0006, up: 0.0032, low: 0.0058, bow: 0.1, lip: '9f5b47', lipLow: 'b5745c', rim: '45221a' })] },
  ],
  // Müller: kleine, runde Augen, von den Backen schmal gelacht, haselbraun
  npc_guest_mill: [
    { from: '6f666a', to: '75594a', box: up(0.05, 0.8) }, { from: '5e4840', to: '75594a', box: up(0.2, 0.8), most: 0.004 },
    { from: ['5e4840', '612115', '543125', 'c2ac8a', 'bf7962'], to: 'ddaf92', box: [[-0.072, 0.0365], [1.46, 1.4945], [0.1, 0.17]] },
    ...sockets(-0.0125, 1.481, 0.0455, 0.024, 0.0215, { most: 0.026 }), { draw: eyes(-0.0125, 1.483, 0.0455, { w: 0.0148, h: 0.0108, slant: -0.14, peak: -0.05, round: 2, droop: 0.02, bag: 0.85, big: 1.05, iris: '7f6430', lash: '3f2820', white: 'f4ebdd', skin: 'c99a80' }) },
  ],
  // Hirte: moosgrüne Augen, vom Wetter schmal, mit Lachfältchen; breites, gutmütiges Lächeln
  npc_guest_shepherd: [
    { from: ['6b5c40', 'bba48f', '5b2313', 'cabda6', '8c7a54', 'b67455'], to: 'd6ab8c', box: [[-0.09, 0.0725], [1.594, 1.6485], [0.1, 0.17]] },
    { from: ['deb18f', 'e6dcc6', 'dacdb4', 'cabda6', 'bba48f'], to: 'b4aca0', box: [[-0.075, 0.058], [1.48, 1.528], [0.14, 0.23]] },
    ...sockets(-0.0075, 1.6215, 0.0585, 0.032, 0.023), { draw: [...eyes(-0.0075, 1.6215, 0.0585, { w: 0.0245, h: 0.0138, slant: -0.13, peak: 0.08, round: 2.3, droop: 0.16, bag: 0.5, iris: '7a8648', lash: '45332a', white: 'f1e9db', skin: 'bf9273' }), ...lips(-0.0085, 1.51, { w: 0.041, tooth: 0.0018, row: 1, smile: 0.007, up: 0.0036, low: 0.0075, bow: 0.25, lip: 'a8644f', lipLow: 'c1806a', rim: '5c3227' })] },
  ],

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
    { draw: [1, -1].flatMap((g) => [...eye(g, 0.007 + g * 0.047, 1.785, { w: 0.019, h: 0.009, iris: '7d5fe0', glow: 0.5, lash: '2b1f45', white: 'f4eef4' }), brow(g, 0.007 + g * 0.047, 1.807, { w: 0.023, r: 0.0032, tone: '8d88a6' })]).concat(mouth(0.006, 1.697, { w: 0.022, h: 0.0085, upper: 'b26f7c', lower: 'c78590', seam: '6d3d4c' })) },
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
