/**
 * Von Hand komponierte Motive: Einzelstücke (`u_…`) und Set-Teile (`s_…`). Der Körper kommt aus dem Bauplan, damit Bild und Figur dasselbe Stück zeigen;
 * Oben links stehen im Gepäck die Prägungen, oben rechts der Stärker-Pfeil: Wichtiges gehört in die Mitte oder nach unten.
 * `under` und `over` sind Beigaben (Noten, Splitter, Funken), `behind` und `work` gehören zum Stück selbst und entfallen, sobald seine Form aus einer Modelldatei kommt.
 * Lage, Ausschnitt und alles Erzählende – was die Wirkung oder die Geschichte des Stücks zeigt – ist hier für jedes einzeln gesetzt.
 */
import { antler, bar, bell, chain, crown, drop, eye, feather, flake, flame, hoop, icicle, leaf, moon, note, orb, plank, rays, shard, skull, spike, star, strand, wave, type Patch } from './wareTools';

export interface Study { /** Drehung im Bogenmaß */ tilt?: number; zoom?: number; at?: readonly [number, number]; /** was um das Stück schwebt oder hinter ihm steht; bleibt auch bei einer Modelldatei */ under?: () => Patch[]; over?: () => Patch[]; /** Arbeit am Stück selbst, hinter und auf ihm: Eine Modelldatei bringt sie mit */ behind?: () => Patch[]; work?: () => Patch[] }
const GOLD = '#d8ac52', BONE = '#f4efe2', BRASS = '#c07a44', EMBER = '#ff9a3c', TIDE = '#6fd8f0', MOSS = '#7f9a56', DUSK = '#d28cff', NIGHT = '#2a2140', STEEL = '#a7a9b8', SOUL = '#6fe0c8', ASH = '#4a4340', ROSE = '#b79ad8', SNOW = '#f4fbff', FROST = '#c8f2ff', WARM = '#ffc46a', SILVER = '#d3dae2', SMOKE = '#8d8790', STROH = '#e6cd86', INKY = '#2a2230', PLUM = '#7f5a72', LEINEN = '#efe5cf', WACHS = '#8d6c4b', SONNE = '#ffd98a', SALBEI = '#8a9e7d', PFIRSICH = '#e6b08a';
export const STUDIES: Record<string, Study> = {
  // ---------------------------------------------------------------- Waffen
  u_oak_oath: { zoom: 0.92, at: [0, 2], over: () => [...leaf(16, 84, 16, -60, MOSS), ...leaf(16, 84, 15, 10, MOSS), ...orb(22, 85, 4, '#8f7a48')] },
  u_death_knell: { zoom: 0.94, at: [-3, 3], over: () => [...strand([[78, 44], [86, 36], [88, 24]], 3, GOLD), ...strand([[66, 60], [80, 58], [91, 47]], 3, GOLD), ...skull(76, 80, 13)] },
  u_horizon: { under: () => [...rays(30, 34, 15, 29, 14, GOLD), ...orb(30, 34, 15, '#ffc46a', true)], over: () => bar(4, 44, 40, 44, 3, DUSK, true) },
  u_anvil_song: { zoom: 0.94, at: [-3, 4], over: () => [...star(82, 22, 11, '#ffcf70'), ...star(88, 45, 6, '#ffcf70'), ...star(62, 11, 6, '#ffcf70')] },
  u_long_debt: { under: () => chain(8, 14, 50, 88, 9, BRASS, 5.4), over: () => [...drop(80, 66, 5, EMBER), ...drop(70, 80, 4, EMBER)] },
  u_needle_thread: { zoom: 0.96, over: () => strand([[20, 80], [6, 56], [30, 44], [52, 54], [74, 40], [88, 62], [68, 86], [46, 78]], 3.2, '#e8d49a', { lit: true }) },
  u_last_word: { zoom: 0.96, under: () => plank([[46, 58], [92, 54], [93, 84], [66, 88], [56, 95], [57, 88], [47, 87]], '#efe4c8'), over: () => [...bar(66, 68, 86, 66, 3, NIGHT), ...bar(66, 76, 80, 75, 3, NIGHT)] },
  u_second_moon: { zoom: 0.94, under: () => moon(50, 44, 40, 180, '#e6ecff') },
  u_kindled_crown: { zoom: 0.96, at: [-3, 5], over: () => [...flame(80, 28, 25), ...flame(66, 21, 17, EMBER, -20), ...flame(88, 42, 15, EMBER, 30)] },
  u_flood_staff: { zoom: 0.9, at: [-4, 5], under: () => [...wave(66, 52, 28, '#3f8fa8'), ...wave(46, 82, 22, '#3f8fa8', -1)], over: () => [...drop(88, 60, 5, TIDE), ...drop(24, 40, 4, TIDE)] },
  u_clockwork: { zoom: 0.92, over: () => [...star(16, 16, 9, '#cfe0ff'), ...star(80, 80, 9, '#cfe0ff'), ...star(16, 80, 6, '#cfe0ff')] },
  u_hollow_star: { zoom: 0.96, over: () => [...orb(48, 48, 12, '#0c0618'), ...hoop(48, 48, 13, 2.4, DUSK), ...shard(20, 22, 12, -45, DUSK), ...shard(77, 75, 12, -45, DUSK)] },
  u_ferryman: { zoom: 0.92, at: [2, -3], under: () => [...wave(24, 88, 20, '#3f8fa8'), ...wave(68, 90, 18, '#3f8fa8')], over: () => [...orb(76, 47, 3.4, SOUL, true), ...orb(86, 58, 2.6, SOUL, true)] },
  u_ancestor_drum: { zoom: 0.94, over: () => [...bar(10, 66, 34, 40, 4.4, BONE), ...orb(35, 39, 5, BRASS), ...bar(86, 66, 62, 40, 4.4, BONE), ...orb(61, 39, 5, BRASS)] },
  u_unwritten_name: { zoom: 0.94, at: [0, 5], over: () => [...feather(64, 62, 58, 24, '#8a6ad0'), ...strand([[64, 63], [54, 68], [44, 62], [34, 69]], 2.4, DUSK, { lit: true })] },
  // ---------------------------------------------------------------- Nebenhände
  u_half_gate: { at: [-12, 0], under: () => [...rays(52, 48, 12, 42, 9, '#ffe2a0', 30, 120)], over: () => [...hoop(66, 58, 8, 3, GOLD), ...bar(66, 66, 66, 80, 4, GOLD), ...bar(66, 78, 74, 78, 4, GOLD)] },
  u_living_bark: { zoom: 0.94, work: () => [...strand([[14, 88], [30, 66], [42, 48], [66, 24]], 6, '#6d5a3c', { taper: true }), ...leaf(30, 66, 18, -50, '#8fc06a'), ...leaf(42, 48, 18, 78, '#8fc06a'), ...leaf(56, 34, 16, -38, '#8fc06a')] },
  u_smoke_mirror: { zoom: 0.94, over: () => [...strand([[26, 84], [14, 70], [26, 56], [12, 42], [20, 26]], 9, '#8d88a4', { taper: true }), ...strand([[70, 86], [84, 74], [74, 60], [86, 44]], 8, '#8d88a4', { taper: true })] },
  u_venom_ledger: { zoom: 0.94, work: () => [...skull(48, 25, 13)], over: () => [...drop(84, 82, 7, '#a9d26c'), ...drop(12, 86, 5, '#a9d26c')] },
  u_borrowed_hour: { zoom: 0.94, over: () => [...hoop(48, 48, 44, 3, BRASS), ...spike(48, 9, 9, 6, 180, EMBER, true), ...spike(87, 48, 9, 6, 270, EMBER, true), ...spike(9, 48, 9, 6, 90, EMBER, true)] },
  u_name_lantern: { zoom: 0.92, over: () => [...plank([[4, 46], [22, 44], [23, 58], [5, 60]], BONE), ...bar(8, 52, 19, 51, 2, NIGHT), ...plank([[74, 42], [92, 44], [91, 58], [73, 56]], BONE), ...bar(77, 49, 88, 50, 2, NIGHT)] },
  u_kings_promise: { zoom: 0.9, at: [0, 5], under: () => rays(48, 48, 34, 46, 16, GOLD), over: () => [...crown(48, 14, 34), ...orb(48, 13, 3, '#ffd58a', true)] },
  // ---------------------------------------------------------------- Kopf
  u_white_antlers: { zoom: 1, over: () => [...star(48, 20, 10, '#e8fff4'), ...leaf(12, 88, 14, 30, MOSS), ...leaf(84, 88, 14, -30, MOSS)] },
  u_judges_hood: { zoom: 0.94, over: () => [...bar(12, 30, 84, 30, 3.4, GOLD), ...plank([[4, 46], [22, 46], [17, 54], [9, 54]], GOLD), ...plank([[74, 46], [92, 46], [87, 54], [79, 54]], GOLD), ...bar(13, 30, 13, 46, 1.8, GOLD), ...bar(83, 30, 83, 46, 1.8, GOLD)] },
  u_flood_crown: { zoom: 0.9, at: [0, 4], over: () => [...wave(24, 36, 17, TIDE, -1), ...wave(72, 36, 17), ...drop(48, 16, 6, TIDE), ...drop(14, 66, 4, TIDE), ...drop(83, 68, 4, TIDE)] },
  u_ashen_wreath: { zoom: 0.92, at: [0, 4], under: () => [...flame(28, 40, 32, EMBER, -14), ...flame(68, 40, 32, EMBER, 14)], over: () => [...orb(16, 20, 2.6, EMBER, true), ...orb(82, 14, 2.6, EMBER, true), ...orb(10, 44, 2, EMBER, true)] },
  u_open_eye: { zoom: 0.94, work: () => eye(48, 52, 25, '#f0e2ff', '#5a2a90') },
  u_deep_voice: { zoom: 0.94, over: () => [...hoop(48, 78, 8, 2.4, TIDE), ...strand([[22, 90], [30, 78], [24, 68]], 4, '#3f7a86', { taper: true }), ...strand([[74, 90], [66, 78], [72, 68]], 4, '#3f7a86', { taper: true })] },
  // ---------------------------------------------------------------- Brust
  u_bramble_mail: { zoom: 0.94, work: () => [...strand([[20, 90], [40, 72], [34, 54], [62, 42], [76, 22]], 4, '#5a4a30'), ...spike(37, 66, 9, 5, 60, '#5a4a30'), ...spike(50, 47, 9, 5, -20, '#5a4a30'), ...orb(66, 66, 5, '#6a3f8a'), ...orb(73, 72, 5, '#6a3f8a'), ...orb(64, 75, 5, '#6a3f8a')] },
  u_quiet_robe: { zoom: 0.94, work: () => [...moon(48, 58, 15, -30, '#e4e0ff'), ...star(70, 80, 5, '#e4e0ff'), ...star(27, 74, 4, '#e4e0ff')] },
  u_pearl_coat: { zoom: 0.92, work: () => [...[[26, 58], [33, 68], [43, 74], [54, 74], [64, 68], [70, 58]].flatMap(([x, y]) => orb(x!, y!, 4.4, '#f2fbff', true)), ...orb(48, 84, 6.4, '#bfeaf6', true)] },
  u_oven_heart: { zoom: 0.94, work: () => [...plank([[30, 46], [66, 46], [66, 78], [30, 78]], ASH), ...flame(48, 77, 28), ...bar(40, 46, 40, 78, 3, '#2a2422'), ...bar(56, 46, 56, 78, 3, '#2a2422')] },
  u_mended_sky: { zoom: 0.96, work: () => [...plank([[30, 40], [52, 38], [54, 60], [32, 62]], '#6f8fd8'), ...star(43, 50, 7, '#fff2c8'), ...plank([[54, 58], [70, 56], [72, 76], [56, 78]], '#3c4a86'), ...star(63, 67, 5, '#fff2c8'), ...bar(26, 44, 34, 44, 2, BONE), ...bar(50, 66, 58, 66, 2, BONE)] },
  u_white_heart: { zoom: 0.94, work: () => [...plank([[48, 82], [30, 62], [28, 50], [35, 43], [43, 44], [48, 51], [53, 44], [61, 43], [68, 50], [66, 62]], '#f6fff8', true), ...strand([[48, 51], [44, 60], [51, 66], [47, 76]], 2, '#8fb8a4')] },
  // ---------------------------------------------------------------- Hände
  u_juggler: { zoom: 0.86, at: [-4, 10], over: () => [...spike(70, 38, 26, 9, 24, STEEL), ...bar(69, 39, 65, 49, 5, '#7f5f9a'), ...spike(84, 66, 22, 8, 60, STEEL), ...bar(83, 67, 74, 72, 5, '#7f5f9a'), ...spike(42, 22, 18, 8, -14, STEEL), ...bar(42, 22, 45, 31, 5, '#7f5f9a')] },
  u_root_grip: { zoom: 0.94, tilt: 0.35, work: () => [...strand([[14, 92], [22, 70], [40, 62], [60, 68], [70, 54]], 6, '#6d5a3c', { taper: true }), ...strand([[34, 94], [44, 78], [66, 80], [84, 66]], 5.4, '#6d5a3c', { taper: true }), ...leaf(84, 66, 14, 50, '#8fc06a')] },
  u_slag_hands: { zoom: 0.94, tilt: -0.3, work: () => [...strand([[36, 40], [46, 52], [40, 64], [52, 76]], 4, EMBER, { lit: true }), ...strand([[56, 36], [60, 50], [54, 60]], 3.4, EMBER, { lit: true })], over: () => [...drop(24, 78, 6, EMBER), ...drop(38, 90, 4.6, EMBER)] },
  u_borrowed_hands: { zoom: 0.8, at: [13, 8], under: () => [...plank([[14, 88], [30, 84], [28, 56], [36, 44], [31, 40], [26, 46], [25, 22], [20, 22], [19, 40], [16, 18], [11, 19], [12, 41], [7, 25], [3, 28], [8, 56]], '#cfe4dc', true)], work: () => bar(50, 72, 76, 68, 4, '#e8d49a') },
  u_final_link: { zoom: 0.92, at: [0, -2], work: () => [...hoop(48, 66, 21, 8, EMBER), ...hoop(48, 66, 21, 2.4, '#ffe9b0')], over: () => [...chain(10, 90, 30, 78, 3, ASH, 5), ...chain(86, 90, 66, 78, 3, ASH, 5)] },
  // ---------------------------------------------------------------- Beine
  u_long_march: { zoom: 0.9, at: [0, -4], under: () => strand([[2, 92], [30, 84], [62, 90], [94, 82]], 9, '#c9a878'), work: () => [...plank([[60, 8], [48, 38], [58, 38], [46, 68], [74, 30], [62, 30], [74, 8]], '#ffe27a', true)] },
  u_drowned_train: { zoom: 0.94, at: [0, -4], over: () => [...wave(24, 90, 20, TIDE, -1), ...wave(66, 91, 21), ...drop(40, 56, 4, TIDE), ...drop(60, 46, 4, TIDE)] },
  u_ember_apron: { zoom: 0.96, work: () => [...plank([[30, 26], [66, 26], [70, 72], [48, 88], [26, 72]], '#4a3a32'), ...flame(48, 74, 36), ...bar(28, 27, 68, 27, 5, BRASS)] },
  // ---------------------------------------------------------------- Füße
  u_hare_leap: { zoom: 0.82, at: [-4, 10], tilt: -0.25, work: () => [...leaf(38, 34, 34, 8, BONE), ...leaf(48, 34, 34, 34, BONE), ...leaf(39, 31, 20, 8, '#d9a8b0'), ...leaf(49, 31, 20, 34, '#d9a8b0')], over: () => [...strand([[8, 78], [4, 64], [14, 56]], 3.4, '#e8fff4', { taper: true }), ...strand([[16, 92], [6, 90], [2, 80]], 3, '#e8fff4', { taper: true })] },
  u_star_steps: { zoom: 0.88, at: [6, -4], over: () => [...star(20, 78, 11, '#e6c8ff', 5), ...star(10, 54, 7, '#e6c8ff', 5), ...star(52, 34, 10, '#f6e8ff', 5), ...star(38, 90, 7, '#e6c8ff', 5)] },
  u_gravewalker: { zoom: 0.86, at: [4, -6], under: () => plank([[4, 94], [6, 78], [30, 72], [66, 74], [90, 78], [92, 94]], '#5a5248'), work: () => [...skull(44, 34, 13)], over: () => [...flame(16, 80, 20, SOUL)] },
  u_black_sun: { zoom: 0.96, work: () => [...rays(40, 36, 15, 28, 14, GOLD), ...orb(40, 36, 16, '#0c0618'), ...hoop(40, 36, 16, 2.6, '#ffd58a')] },
  // ---------------------------------------------------------------- Schmuck
  u_empty_locket: { zoom: 0.96, work: () => [...orb(48, 74, 9, '#120c1e'), ...strand([[70, 86], [80, 90], [90, 84]], 2.4, '#8d88a4')] },
  u_frozen_tear: { zoom: 0.94, tilt: 0, over: () => [...shard(22, 70, 22, 24, '#c8f2ff'), ...shard(74, 70, 22, -24, '#c8f2ff'), ...shard(13, 86, 12, 40, '#c8f2ff'), ...shard(83, 86, 12, -40, '#c8f2ff')] },
  u_tyrants_chain: { zoom: 0.94, work: () => [...crown(48, 53, 26, BRASS)], over: () => [...chain(8, 92, 30, 74, 4, ASH, 5), ...chain(88, 92, 66, 74, 4, ASH, 5)] },
  u_wager: { zoom: 0.96, over: () => [...plank([[20, 78], [34, 74], [38, 88], [24, 92]], '#7d2f8a'), ...orb(29, 83, 2, '#ffffff', true)] },
  u_last_coal: { zoom: 0.94, at: [0, 4], over: () => [...flame(48, 22, 20), ...orb(30, 14, 2.4, EMBER, true), ...orb(68, 10, 2.4, EMBER, true)] },
  u_two_shadows: { zoom: 0.94, work: () => [...moon(26, 30, 16, 180, '#2a2140', false), ...moon(70, 30, 16, 0, '#2a2140', false)], over: () => [...star(48, 62, 13, '#fff2c8')] },
  // ---------------------------------------------------------------- Fährte des Weißen Hirsches: weißes Geweih und Birkenlaub
  s_white_trail_helm: { zoom: 0.78, at: [0, 14], behind: () => [...antler(56, 52, 38, 1), ...antler(40, 52, 38, -1)], work: () => [...leaf(48, 40, 13, 0, MOSS), ...leaf(44, 42, 12, -50, MOSS), ...leaf(52, 42, 12, 50, MOSS)] },
  s_white_trail_chest: { zoom: 0.94, work: () => [...antler(49, 76, 24, 1), ...antler(47, 76, 24, -1), ...orb(48, 78, 5, '#e8fff4', true)] },
  s_white_trail_legs: { zoom: 0.94, work: () => [...strand([[14, 20], [48, 34], [82, 20]], 5, BONE), ...leaf(48, 32, 24, 180, MOSS), ...leaf(40, 32, 20, 205, MOSS), ...leaf(56, 32, 20, 155, MOSS)] },
  s_white_trail_boots: { zoom: 0.84, at: [2, -8], tilt: 0.2, work: () => [...plank([[20, 92], [16, 80], [24, 72], [28, 84]], BONE), ...plank([[32, 92], [31, 84], [36, 72], [44, 80], [40, 92]], BONE)], over: () => [...leaf(74, 90, 18, 60, MOSS)] },
  // ---------------------------------------------------------------- Wacht am Königstor: Zinnen und Krone
  s_kings_gate_helm: { zoom: 0.9, at: [0, 6], work: () => [...crown(48, 15, 34), ...bar(30, 30, 66, 30, 4, GOLD)] },
  s_kings_gate_chest: { zoom: 0.94, work: () => [...plank([[34, 82], [34, 58], [40, 50], [48, 47], [56, 50], [62, 58], [62, 82]], '#4a5080'), ...[41, 48, 55].flatMap((x) => bar(x, 52, x, 82, 2.6, GOLD)), ...bar(34, 66, 62, 66, 2.6, GOLD)] },
  s_kings_gate_gloves: { zoom: 0.94, tilt: 0.3, work: () => [...plank([[24, 74], [24, 60], [31, 60], [31, 66], [38, 66], [38, 60], [45, 60], [45, 66], [52, 66], [52, 60], [59, 60], [59, 76]], '#c2bba6')] },
  s_kings_gate_ring: { zoom: 0.92, at: [0, 4], work: () => [...crown(48, 15, 34), ...plank([[40, 92], [40, 80], [48, 74], [56, 80], [56, 92]], '#4a5080')] },
  // ---------------------------------------------------------------- Gebete der Ertrunkenen: Welle und betende Hände
  s_drowned_prayers_helm: { zoom: 0.94, over: () => [...wave(28, 92, 18, TIDE, -1), ...wave(66, 92, 18), ...drop(20, 34, 5, TIDE), ...drop(78, 40, 4, TIDE)] },
  s_drowned_prayers_chest: { zoom: 0.94, work: () => [...plank([[47, 80], [38, 76], [40, 58], [46, 40]], '#e9dccb'), ...plank([[49, 80], [58, 76], [56, 58], [50, 40]], '#e9dccb'), ...bar(36, 78, 60, 78, 5, '#7fae96')] },
  s_drowned_prayers_amulet: { zoom: 0.94, over: () => [...wave(24, 94, 15, TIDE, -1), ...wave(72, 94, 15), ...star(48, 74, 7, '#eafcff')] },
  s_drowned_prayers_ring: { zoom: 0.94, over: () => [...wave(48, 68, 15), ...drop(82, 80, 5, TIDE), ...drop(14, 78, 4, TIDE)] },
  // ---------------------------------------------------------------- Kette des Aschefürsten: Glieder und Glut
  s_ash_chain_gloves: { zoom: 0.9, tilt: 0.45, work: () => [...chain(6, 50, 52, 92, 7, BRASS, 5.4)], over: () => [...orb(64, 56, 4, EMBER, true)] },
  s_ash_chain_legs: { zoom: 0.94, work: () => [...chain(12, 34, 84, 34, 9, BRASS, 5), ...chain(24, 44, 40, 86, 5, BRASS, 5), ...hoop(48, 34, 9, 5, EMBER)] },
  s_ash_chain_boots: { zoom: 0.92, at: [2, -4], work: () => [...chain(20, 92, 78, 88, 8, BRASS, 5.2), ...chain(26, 40, 54, 48, 4, BRASS, 5)], over: () => [...orb(84, 74, 3, EMBER, true)] },
  s_ash_chain_amulet: { zoom: 0.94, work: () => [...hoop(40, 68, 10, 5, EMBER), ...hoop(56, 76, 10, 5, BRASS)] },
  // ---------------------------------------------------------------- Halbe Finsternis: halb verdeckte Scheibe
  s_half_dark_helm: { zoom: 0.92, at: [0, 5], under: () => orb(48, 34, 30, GOLD, true), work: () => moon(48, 56, 17, 200, DUSK) },
  s_half_dark_gloves: { zoom: 0.9, tilt: -0.4, work: () => [...orb(66, 70, 14, GOLD, true), ...moon(64, 70, 14, 0, NIGHT, false)], over: () => [...feather(22, 88, 26, -20, '#5a5072')] },
  s_half_dark_boots: { zoom: 0.92, at: [2, -2], work: () => [...orb(38, 36, 14, NIGHT), ...moon(38, 36, 15, 180, GOLD)], over: () => [...feather(74, 76, 28, 20, '#5a5072')] },
  s_half_dark_ring: { zoom: 0.94, over: () => [...orb(48, 58, 16, GOLD, true), ...moon(50, 58, 17, 0, NIGHT, false)] },
  // ---------------------------------------------------------------- Totengräberzunft: Spaten, Erde, Schädel
  s_gravediggers_chest: { zoom: 0.92, over: () => [...bar(74, 12, 26, 72, 4.4, '#7a5a40'), ...plank([[31, 66], [22, 58], [10, 74], [8, 90], [24, 88], [36, 76]], STEEL)] },
  s_gravediggers_gloves: { zoom: 0.92, tilt: 0.55, over: () => [...plank([[4, 94], [12, 82], [30, 78], [50, 84], [60, 94]], '#5a4a38'), ...skull(28, 74, 10)] },
  s_gravediggers_legs: { zoom: 0.94, work: () => [...plank([[22, 60], [44, 58], [44, 78], [22, 80]], '#5a5648'), ...plank([[52, 58], [74, 60], [74, 80], [52, 78]], '#5a5648'), ...bar(26, 64, 40, 74, 2, BONE), ...bar(40, 64, 26, 74, 2, BONE), ...skull(48, 32, 9)] },
  s_gravediggers_boots: { zoom: 0.84, at: [4, -8], over: () => [...plank([[2, 94], [10, 80], [34, 76], [68, 80], [92, 86], [94, 94]], '#5a4a38'), ...bar(20, 84, 34, 90, 4, BONE), ...bar(72, 90, 84, 84, 4, BONE), ...bar(12, 78, 12, 58, 3.4, '#7a5a40'), ...bar(5, 65, 19, 65, 3.4, '#7a5a40')] },
  // ---------------------------------------------------------------- Straße ohne Ende: Weg und Wegstern
  s_endless_road_legs: { zoom: 0.94, work: () => [...plank([[14, 22], [82, 22], [80, 32], [16, 32]], '#a08a68'), ...plank([[60, 28], [80, 28], [82, 54], [58, 54]], '#7a5a40'), ...star(70, 42, 7, '#fff2c8'), ...strand([[24, 30], [22, 52], [30, 66]], 3, BONE)] },
  s_endless_road_boots: { zoom: 0.84, at: [4, -8], work: () => [...feather(22, 46, 26, -50, '#d8ccac'), ...feather(24, 54, 22, -70, '#d8ccac')], over: () => [...strand([[4, 93], [30, 84], [56, 92], [92, 82]], 8, '#c9a878')] },
  s_endless_road_amulet: { zoom: 0.94, work: () => [...rays(48, 72, 13, 24, 8, '#a08a68'), ...hoop(48, 72, 14, 3, GOLD), ...spike(48, 72, 13, 7, 30, '#fff2c8', true), ...spike(48, 72, 11, 7, 210, STEEL)] },
  s_endless_road_ring: { zoom: 0.94, over: () => [...strand([[26, 66], [42, 58], [54, 68], [72, 58]], 6, '#c9a878'), ...star(48, 46, 6, '#fff2c8')] },
  // ---------------------------------------------------------------- Rücken an Rücken: zwei halbe Sonnen
  s_back_to_back_helm: { zoom: 0.94, work: () => [...rays(48, 60, 8, 18, 5, GOLD, 200, 140), ...moon(43, 60, 9, 180, GOLD), ...moon(53, 60, 9, 0, DUSK)] },
  s_back_to_back_chest: { zoom: 0.94, work: () => [...moon(40, 62, 14, 180, GOLD), ...moon(56, 62, 14, 0, DUSK), ...rays(40, 62, 14, 22, 4, GOLD, 210, 120), ...rays(56, 62, 14, 22, 4, DUSK, 30, 120)] },
  s_back_to_back_legs: { zoom: 0.94, work: () => [...moon(42, 34, 12, 180, GOLD), ...moon(54, 34, 12, 0, DUSK), ...bar(48, 48, 48, 84, 4, ROSE)] },
  s_back_to_back_amulet: { zoom: 0.94, work: () => [...moon(40, 74, 15, 180, GOLD), ...moon(56, 74, 15, 0, DUSK)] },
  // ---------------------------------------------------------------- Frostkrone
  u_snow_shovel: { zoom: 0.92, at: [-3, 2], over: () => [...orb(86, 44, 3.6, SNOW), ...orb(78, 52, 2.6, SNOW), ...orb(89, 57, 2.2, SNOW), ...orb(56, 14, 2.6, SNOW), ...flake(70, 78, 13, FROST)] },
  u_sledge_runners: { zoom: 0.86, at: [5, -4], over: () => [...strand([[2, 90], [30, 87], [62, 90], [93, 86]], 5, FROST, { lit: true, taper: true }), ...strand([[8, 80], [26, 78], [44, 80]], 3, FROST, { lit: true, taper: true }), ...flake(17, 34, 11, FROST), ...orb(30, 62, 2.4, SNOW)] },
  u_lullaby: { zoom: 0.94, at: [0, -2], over: () => [...note(17, 62, 13, WARM), ...note(80, 52, 11, WARM, 14), ...note(30, 90, 10, WARM, -10), ...flake(82, 82, 9, FROST)] },
  // ---------------------------------------------------------------- Hinter vereisten Türen
  u_millrun: { zoom: 0.92, at: [2, -4], over: () => [...strand([[4, 92], [28, 95], [54, 91], [80, 94]], 3.4, '#efe4c8', { taper: true }), ...strand([[13, 40], [22, 25], [38, 20]], 4, '#efe4c8', { taper: true }), ...strand([[78, 82], [68, 90]], 3.4, '#efe4c8', { taper: true }), ...icicle(86, 26, 15, SNOW)] },
  u_bear_trap: { zoom: 0.94, at: [0, -4], tilt: 0.12, over: () => [...chain(66, 88, 90, 91, 4, BRASS, 4), ...drop(22, 88, 3.6, FROST), ...icicle(12, 66, 14, FROST)] },
  u_snuffer: { zoom: 0.9, at: [4, 3], over: () => [...bar(15, 90, 15, 70, 10, '#efe4c8'), ...bar(15, 70, 15, 65, 1.8, INKY), ...strand([[15, 63], [9, 53], [19, 43], [12, 30], [20, 20]], 5, SMOKE, { taper: true }), ...orb(15, 65, 2.4, EMBER, true)] },
  u_clapper: { zoom: 0.94, under: () => [...hoop(48, 68, 23, 2.6, GOLD), ...hoop(48, 68, 32, 2, GOLD)], over: () => [...spike(12, 88, 13, 4, 300, STROH, true), ...spike(18, 91, 13, 4, 330, STROH, true), ...spike(84, 88, 13, 4, 60, STROH, true), ...spike(78, 91, 13, 4, 30, STROH, true), ...star(42, 66, 5, SNOW)] },
  u_ladle: { zoom: 0.94, at: [0, -3], over: () => [...wave(24, 90, 17, TIDE, -1), ...wave(78, 91, 14), ...drop(38, 70, 4, TIDE), ...drop(86, 62, 4.4, TIDE)] },
  u_harpoon: { zoom: 0.94, at: [0, -1], over: () => [...strand([[20, 60], [30, 72], [16, 82], [28, 92]], 4, '#b08a58'), ...shard(76, 76, 18, 30, FROST), ...shard(87, 88, 11, 50, FROST), ...drop(68, 90, 3.6, TIDE)] },
  u_hammer_beat: { zoom: 0.9, at: [0, 5], over: () => [...star(20, 34, 9, '#ffcf70'), ...star(78, 34, 9, '#ffcf70'), ...star(89, 50, 5, '#ffcf70'), ...strand([[14, 52], [8, 46], [9, 37]], 3, EMBER, { lit: true }), ...hoop(48, 70, 9, 2.4, EMBER)] },
  u_smoke_kettle: { zoom: 0.86, at: [-2, 8], under: () => [...strand([[76, 34], [88, 24], [74, 14], [88, 4]], 15, SMOKE, { taper: true }), ...strand([[62, 30], [70, 20], [60, 12]], 11, '#aaa4ac', { taper: true })], work: () => [...orb(48, 70, 11, '#3a3230'), ...hoop(48, 70, 11, 3, BRASS), ...flame(48, 78, 15)], over: () => [...orb(85, 48, 2, EMBER, true), ...orb(12, 34, 2, EMBER, true)] },
  // ---------------------------------------------------------------- Nebelmeer
  u_cast_net: { zoom: 0.94, at: [-2, 0], over: () => [...bar(42, 90, 74, 48, 3.2, '#c9a878'), ...spike(40, 92, 13, 10, 217, STEEL), ...feather(72, 51, 13, 60, SNOW), ...feather(70, 53, 13, 15, SNOW)] },
  u_coast_fires: { zoom: 0.92, at: [0, 7], work: () => [...flame(23, 24, 21), ...flame(73, 24, 21), ...strand([[31, 20], [48, 14], [65, 20]], 3.4, '#ffe6b0', { lit: true })], over: () => [...wave(48, 90, 14, TIDE)] },
  u_captains_coat: { zoom: 0.9, at: [0, -3], over: () => [...wave(26, 91, 19, TIDE), ...wave(64, 92, 17, '#d6f1f4'), ...drop(86, 72, 4, TIDE), ...orb(12, 66, 2.6, TIDE, true)] },
  // ---------------------------------------------------------------- Unterstadt: leise Sohlen auf Moos, die Glocke des Ausrufers, Schlüssel am Ring
  u_felt_soles: { zoom: 0.92, at: [0, -3], under: () => [...orb(48, 88, 9, MOSS), ...orb(26, 90, 8, MOSS), ...orb(70, 90, 8, MOSS)], over: () => [...leaf(14, 90, 13, -40, '#8fc06a'), ...leaf(82, 90, 13, 40, '#8fc06a')] },
  u_crier_hat: { zoom: 0.88, at: [-2, 7], over: () => [...bell(80, 76, 10, GOLD), ...bar(80, 58, 80, 67, 3.4, '#6a4c34'), ...note(16, 76, 9, SOUL), ...note(32, 86, 7, SOUL)] },
  u_key_ring: { zoom: 0.86, at: [0, -6], work: () => [...hoop(48, 74, 13, 3.4, STEEL), ...bar(38, 82, 22, 92, 4, GOLD), ...bar(26, 90, 22, 84, 3.4, GOLD), ...bar(58, 82, 74, 92, 4, BRASS), ...bar(70, 90, 75, 84, 3.4, BRASS)] },
  // ---------------------------------------------------------------- Linns Schlittenfahrt: Pelz, Schelle, Decke mit Schneestern
  s_sledge_ride_helm: { zoom: 0.92, at: [0, 2], work: () => [...flake(48, 30, 11, FROST), ...bell(24, 86, 5), ...bell(72, 86, 5)], over: () => [...orb(14, 30, 3, SNOW), ...orb(84, 38, 2.6, SNOW), ...orb(10, 54, 2.2, SNOW)] },
  s_sledge_ride_chest: { zoom: 0.92, work: () => [...bell(38, 68, 8), ...bell(50, 73, 8), ...bell(62, 68, 8), ...strand([[24, 58], [38, 66], [50, 70], [62, 66], [74, 57]], 3.4, '#6a4c34')] },
  s_sledge_ride_legs: { zoom: 0.92, work: () => [...plank([[20, 34], [74, 28], [79, 74], [26, 82]], PLUM), ...bar(22, 41, 75, 35, 3.4, SILVER), ...bar(27, 73, 78, 66, 3.4, SILVER), ...flake(50, 55, 14, FROST), ...bar(30, 82, 30, 90, 2, SILVER), ...bar(42, 80, 42, 88, 2, SILVER), ...bar(54, 79, 54, 87, 2, SILVER), ...bar(66, 77, 66, 85, 2, SILVER)] },
  s_sledge_ride_amulet: { zoom: 0.92, work: () => [...plank([[34, 42], [20, 32], [22, 50]], PLUM), ...plank([[62, 42], [76, 32], [74, 50]], PLUM)], over: () => [...flake(82, 80, 10, FROST), ...star(41, 64, 4, SNOW)] },
  // ---------------------------------------------------------------- Wüste am Leuchtturm
  u_marshal_chain: { zoom: 0.9, at: [-5, -4], over: () => [...chain(16, 88, 64, 90, 5, STEEL, 5.4), ...orb(74, 90, 2.4, EMBER, true), ...orb(86, 84, 2, EMBER, true)] },
  u_nesrin_lens: { zoom: 0.8, at: [0, -9], under: () => [...plank([[40, 62], [56, 62], [80, 93], [16, 93]], '#ffe2a0', true)], over: () => [...star(48, 88, 6, SNOW), ...star(30, 86, 3.4, SNOW), ...star(66, 86, 3.4, SNOW)] },
  u_last_daylight: { zoom: 0.88, at: [0, 6], under: () => [...rays(48, 50, 30, 45, 14, '#ffd27a', -90, 180)], over: () => [...plank([[50, 55], [92, 44], [92, 66]], '#ffe9b0', true), ...orb(48, 55, 5, SNOW, true), ...star(16, 82, 5, NIGHT), ...star(30, 90, 4, NIGHT)] },
  s_lampwrights_helm: { zoom: 0.92, at: [0, 2], over: () => [...star(22, 26, 7, SNOW), ...star(75, 26, 7, SNOW), ...star(48, 12, 8, SNOW)] },
  s_lampwrights_chest: { zoom: 0.92, work: () => [...hoop(48, 62, 12, 3, GOLD), ...orb(48, 62, 10, '#a8e0d2', true), ...bar(43, 66, 53, 57, 3, SNOW, true), ...rays(48, 62, 16, 25, 8, WARM)], over: () => [...star(24, 88, 5, SNOW), ...star(74, 88, 5, SNOW)] },
  s_lampwrights_gloves: { zoom: 0.92, at: [-3, 0], over: () => [...star(50, 50, 8, SNOW), ...bar(56, 46, 90, 26, 4, '#ffe2a0', true), ...bar(57, 51, 91, 44, 3, '#ffe2a0', true)] },
  s_lampwrights_ring: { zoom: 0.92, at: [0, 3], work: () => [...rays(48, 34, 26, 36, 7, WARM, -80, 160)], over: () => [...star(43, 30, 6, SNOW)] },
  // ---------------------------------------------------------------- Land im Morgen: Garn, Sonnenfleck, Schlüssellöcher
  u_shuttle: { zoom: 0.94, under: () => [...strand([[6, 34], [26, 12], [48, 26], [70, 12], [90, 34]], 3, LEINEN, { lit: true })], over: () => [...orb(48, 86, 7, LEINEN), ...bar(42, 84, 54, 82, 1.5, WACHS), ...bar(42, 88, 54, 86, 1.5, WACHS)] },
  u_straw_hat: { zoom: 0.9, at: [-2, -8], over: () => [...plank([[58, 50], [68, 47], [92, 90], [60, 92]], WARM, true), ...rays(76, 88, 9, 15, 7, SONNE, 270, 180), ...orb(76, 88, 6, SONNE, true)] },
  u_key_bunch: { zoom: 0.94, at: [0, -2], work: () => [...orb(48, 52, 9, '#46382f'), ...orb(48, 50, 3, SONNE, true), ...plank([[46, 51], [50, 51], [52, 58], [44, 58]], SONNE, true)], over: () => [...star(82, 56, 6, SONNE), ...star(14, 58, 5, SONNE)] },
  // ---------------------------------------------------------------- Der Sommergarten: Blüten, Äpfel, Leiter
  s_summer_garden_helm: { zoom: 0.94, at: [0, 4], over: () => [...petal(15, 80, 8), ...petal(82, 74, 6), ...leaf(24, 90, 14, 60, SALBEI), ...leaf(88, 88, 13, -50, SALBEI)] },
  s_summer_garden_chest: { zoom: 0.92, over: () => [...fruit(78, 82, 9), ...fruit(62, 87, 7), ...leaf(80, 70, 10, 40, SALBEI)] },
  s_summer_garden_gloves: { zoom: 0.88, at: [-6, 0], over: () => [...fruit(74, 58, 14), ...leaf(76, 42, 15, 50, SALBEI)] },
  s_summer_garden_amulet: { zoom: 0.94, over: () => [...bar(12, 60, 20, 94, 3, WACHS), ...bar(26, 58, 34, 92, 3, WACHS), ...bar(14, 68, 28, 66, 2.6, WACHS), ...bar(16, 77, 30, 75, 2.6, WACHS), ...bar(18, 86, 32, 84, 2.6, WACHS), ...petal(80, 84, 8)] },
};
/** Apfelblüte aus fünf Blättern */
function petal(x: number, y: number, r: number): Patch[] { return [...[0, 72, 144, 216, 288].flatMap((a) => orb(x + Math.sin((a * Math.PI) / 180) * r * 0.62, y - Math.cos((a * Math.PI) / 180) * r * 0.62, r * 0.48, LEINEN)), ...orb(x, y, r * 0.32, SONNE, true)]; }
/** Apfel mit Stiel und Glanz */
function fruit(x: number, y: number, r: number): Patch[] { return [...bar(x, y - r * 0.6, x + r * 0.25, y - r * 1.35, r * 0.2, '#5f4b3e'), ...orb(x, y, r, PFIRSICH), ...orb(x - r * 0.35, y - r * 0.35, r * 0.22, LEINEN, true)]; }
