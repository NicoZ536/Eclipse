/** Nebenhände der Erweiterung: achtzehn je Klasse, dazu je zwei aus der Frostkrone und eine aus der Wüste und eine vom Nebelmeer und dem Land im Morgen. */
import type { ClassId } from '../../contracts/ids';
import type { ItemBase } from './bases';
import { homePalette } from './arsenal';
import { banner, bell, device, hooks, knives, lantern, mantle, mask, orb, reliquary, shield, talisman, tome, urn, vials, wardstone, warhorn } from './looks/offhands';
import { caravanFlag, oilJugs, sextant, towerLamp } from './looks/desert';
import { crampons, hornDrip, musicBox, peltMantle, sledgeLamp, sledgeShield, sleighBells, snowGlobe } from './looks/winter';
import { messageBottle, netMantle, portholeShield, spyglass } from './looks/sea';
import { cornDolly, deskBell, ghostSheet, herbalBook, honeyJar, mothMask, sheetBanner, trayShield } from './looks/morning';
import type { ItemLook, Palette, PaletteId, Solid } from './looks/solids';
import { SIDE_COST, base, weigh, worthOf, type Named } from './make';

type Row = [kind: string, ...Named, () => Solid[], o?: { pal?: PaletteId; tint?: Partial<Palette> }];
const SUM = 1.74;
const side = (classId: ClassId, rows: Row[]): ItemBase[] => rows.map(([kind, id, name, g, from, mix, main, o]) => base('offhand', kind, [`o_${id}`, name, g, from], weigh(mix, SUM * worthOf(from), SIDE_COST), (): ItemLook => ({ pal: homePalette(from), ...o, main: main() }), { classId }));

const SHIELD = 'Schildbeschlag', HORN = 'Kriegshorn', BANNER = 'Feldzeichen', RELIC = 'Reliquie', VIALS = 'Giftphiolen', CLOAK = 'Rauchmantel', KNIVES = 'Wurfmesser', TOOL = 'Fanggerät', MASK = 'Maske', TOME = 'Foliant', WARD = 'Schutzrune', ORB = 'Zauberkugel', DEVICE = 'Gerät', LANTERN = 'Seelenlaterne', CHARM = 'Talisman', BELL = 'Totenglocke', URN = 'Urne';
/** Schilde (Kennung `o_shield_…`) ersetzen an der Figur den Schild von „Schwert und Schild“. */
export const SIDEARMS: ItemBase[] = [
  ...side('guardian', [
    [SHIELD, 'shield_barkface', 'Rindenschild', 'm', 'woods', { armor: 1.3, hpRegen: 0.7 }, () => shield('bark', 'wood', 'tree', { edge: 'grip' })], [SHIELD, 'shield_antler', 'Geweihschild', 'm', 'hollow_stag', { armor: 1.2, critDamage: 0.7 }, () => shield('round', 'bone', 'stag', { spikes: 8, edge: 'wood' })],
    [SHIELD, 'shield_gate', 'Torflügel', 'm', 'valtheris', { armor: 1.9 }, () => shield('tower', 'steel', 'key', { bars: true, edge: 'dark' })], [SHIELD, 'shield_king', 'Königsschild', 'm', 'fallen_guardian', { armor: 1.2, maxHp: 0.5, cdr: 0.35 }, () => shield('heater', 'cloth', 'crown', { edge: 'trim' })],
    [SHIELD, 'shield_shell', 'Riesenmuschel', 'f', 'sanctum', { armor: 1.1, resist: 0.9 }, () => shield('shell', 'bone', 'wave', { edge: 'steel' })], [SHIELD, 'shield_slag', 'Schlackenschild', 'm', 'ashlands', { armor: 1.3, elem_fire: 0.7 }, () => shield('hex', 'dark', 'flame', { spikes: 6, edge: 'trim' })],
    [SHIELD, 'shield_corona', 'Strahlenschild', 'm', 'citadel', { armor: 1.1, cdr: 0.4, resist: 0.5 }, () => shield('blossom', 'steel', 'sun', { spikes: 12, edge: 'trim', k: 0.9 })], [SHIELD, 'shield_buckler', 'Faustschild', 'm', 'market', { armor: 0.8, attackSpeed: 0.5, moveSpeed: 0.3 }, () => shield('round', 'steel', null, { boss: true, k: 0.7, edge: 'dark' })],
    [SHIELD, 'shield_masterwork', 'Brannocs Bollwerk', 'n', 'smithy2', { armor: 1.5, strength: 0.5 }, () => shield('notch', 'steel', 'links', { edge: 'trim' })], [SHIELD, 'shield_coffin', 'Sargdeckel', 'm', 'chest', { armor: 1.1, maxHp: 0.6, lifesteal: 0.25 }, () => shield('kite', 'wood', 'skull', { edge: 'dark', bars: true })],
    [HORN, 'warhorn_stag', 'Brunfthorn', 'n', 'woods', { power: 1, hpRegen: 0.7 }, () => warhorn('bone', { bands: 2, bell: 0.09, flags: true })], [HORN, 'warhorn_ram', 'Widderhorn', 'n', 'ashlands', { power: 1.05, strength: 0.6 }, () => warhorn('dark', { turns: 1, bands: 3, bell: 0.12 })], [HORN, 'warhorn_conch', 'Meerhorn', 'n', 'drowned_oracle', { power: 0.9, energyRegen: 0.8 }, () => warhorn('bone', { turns: 1.3, bands: 1, bell: 0.17, m2: 'glow' })],
    [BANNER, 'banner_tails', 'Königsbanner', 'n', 'valtheris', { power: 0.8, cdr: 0.5, armor: 0.5 }, () => banner('crown', 'tails', { top: 'spear' })], [BANNER, 'banner_torn', 'Zerrissenes Banner', 'n', 'chest', { power: 0.9, critChance: 0.8 }, () => banner('raven', 'torn', { top: 'antler' })], [BANNER, 'banner_dusk', 'Banner der letzten Stunde', 'n', 'eclipse_heart', { power: 1, cdr: 0.4, elem_physical: 0.35 }, () => banner('sun', 'point', { top: 'ball' })],
    [RELIC, 'relic_gable', 'Knochenschrein', 'm', 'sanctum', { maxHp: 0.9, healPower: 0.9 }, () => reliquary('hand', 'gable')], [RELIC, 'relic_dome', 'Glutschrein', 'm', 'ash_tyrant', { maxHp: 0.7, power: 0.7, elem_fire: 0.4 }, () => reliquary('flame', 'dome')],
  ]),
  ...side('shade', [
    [VIALS, 'poison_spore', 'Sporenphiolen', 'p', 'woods', { elem_poison: 1.1, hpRegen: 0.6 }, () => vials('gourd', 3)], [VIALS, 'poison_eel', 'Aalgift', 'n', 'sanctum', { elem_poison: 0.8, energyRegen: 0.9 }, () => vials('drop', 4, 'trim')], [VIALS, 'poison_ember', 'Flüssige Glut', 'f', 'ashlands', { elem_fire: 1, power: 0.7 }, () => vials('bulb', 2, 'dark')], [VIALS, 'poison_courtly', 'Höfisches Gift', 'n', 'fallen_guardian', { elem_poison: 0.7, critDamage: 1 }, () => vials('tube', 4, 'trim')],
    [CLOAK, 'shroud_leaf', 'Laubumhang', 'm', 'hollow_stag', { armor: 0.8, moveSpeed: 0.4, hpRegen: 0.5 }, () => mantle('leaf', 'thorn')], [CLOAK, 'shroud_torn', 'Bettlermantel', 'm', 'valtheris', { armor: 0.9, critChance: 0.5, resist: 0.4 }, () => mantle('torn', 'key')], [CLOAK, 'shroud_scales', 'Schuppenumhang', 'm', 'drowned_oracle', { armor: 1, resist: 0.8 }, () => mantle('scales', 'eye')], [CLOAK, 'shroud_raven', 'Rabenumhang', 'm', 'chest', { armor: 0.7, moveSpeed: 0.5, critDamage: 0.5 }, () => mantle('feather', 'raven')],
    [KNIVES, 'knives_thorn', 'Dornwürfe', 'p', 'woods', { power: 0.9, critChance: 0.8 }, () => knives(4, 'thorn')], [KNIVES, 'knives_leaf', 'Messergurt', 'm', 'market', { power: 1, attackSpeed: 0.65 }, () => knives(5, 'leaf')], [KNIVES, 'knives_star', 'Wurfsterne', 'p', 'smithy', { power: 0.85, dexterity: 0.75 }, () => knives(3, 'star')], [KNIVES, 'knives_shard', 'Splitterwürfe', 'p', 'citadel', { power: 0.6, elem_shadow: 0.5, critDamage: 0.7 }, () => knives(4, 'shard')],
    [TOOL, 'tool_grapple', 'Enterhaken', 'm', 'sanctum', { power: 0.8, strength: 0.5, moveSpeed: 0.3 }, () => hooks('grapple')], [TOOL, 'tool_claws', 'Handkrallen', 'p', 'ash_tyrant', { power: 0.8, lifesteal: 0.7 }, () => hooks('claws')], [TOOL, 'tool_whip', 'Dornpeitsche', 'f', 'ashlands', { attackSpeed: 0.8, critDamage: 0.8 }, () => hooks('whip')],
    [MASK, 'mask_fox', 'Fuchsmaske', 'f', 'market2', { critChance: 0.8, dexterity: 0.7 }, () => mask('fox')], [MASK, 'mask_moon', 'Mondmaske', 'f', 'eclipse_heart', { elem_shadow: 0.8, cdr: 0.8 }, () => mask('moon')], [MASK, 'mask_smile', 'Lachende Maske', 'f', 'valtheris', { critChance: 0.7, critDamage: 0.8 }, () => mask('smile')],
  ]),
  ...side('arcanist', [
    [TOME, 'codex_moss', 'Mooskodex', 'm', 'woods', { power: 0.9, hpRegen: 0.8 }, () => tome('tree', 'cloth', { ragged: true, straps: true })], [TOME, 'codex_law', 'Gesetzbuch', 'n', 'valtheris', { power: 0.9, resist: 0.9 }, () => tome('key', 'dark', { corners: true, straps: true })], [TOME, 'codex_tide', 'Tidenbuch', 'n', 'sanctum', { power: 0.8, elem_ice: 0.9 }, () => tome('wave', 'steel', { corners: true, spine: 'bone' })], [TOME, 'codex_cinder', 'Zunderbuch', 'n', 'ashlands', { power: 0.8, elem_fire: 0.9 }, () => tome('flame', 'dark', { ragged: true, spine: 'trim' })], [TOME, 'codex_eye', 'Buch der Augen', 'n', 'eclipse_heart', { power: 0.9, critChance: 0.8 }, () => tome('eye', 'cloth', { corners: true })],
    [WARD, 'wardstone_menhir', 'Hinkelstein', 'm', 'hollow_stag', { maxHp: 0.9, armor: 0.9 }, () => wardstone('menhir', 'stag')], [WARD, 'wardstone_ring', 'Steinring', 'm', 'chest', { resist: 0.8, cdr: 0.9 }, () => wardstone('ring', 'star')], [WARD, 'wardstone_cross', 'Grabzeichen', 'n', 'valtheris', { maxHp: 0.7, resist: 0.6, elem_shadow: 0.6 }, () => wardstone('cross', 'moon')], [WARD, 'wardstone_tile', 'Tempelfliese', 'f', 'drowned_oracle', { resist: 0.7, energyRegen: 1 }, () => wardstone('tile', 'shell')],
    [ORB, 'orb_nest', 'Nestkugel', 'f', 'woods', { maxEnergy: 1, elem_poison: 0.7 }, () => orb('nest')], [ORB, 'orb_claw', 'Klauenkugel', 'f', 'fallen_guardian', { critDamage: 0.9, power: 0.8 }, () => orb('claw')], [ORB, 'orb_wave', 'Wellenkugel', 'f', 'sanctum', { maxEnergy: 0.8, energyRegen: 0.9 }, () => orb('wave')], [ORB, 'orb_chain', 'Kettenkugel', 'f', 'ash_tyrant', { power: 0.9, elem_fire: 0.4, armor: 0.5 }, () => orb('chain')], [ORB, 'orb_rings', 'Ringkugel', 'f', 'citadel', { elem_arcane: 0.9, cdr: 0.8 }, () => orb('rings')],
    [DEVICE, 'device_astrolabe', 'Astrolabium', 'n', 'market2', { cdr: 0.8, intelligence: 0.8 }, () => device('astrolabe')], [DEVICE, 'device_hourglass', 'Sanduhr', 'f', 'smithy2', { cdr: 1.1, maxHp: 0.7 }, () => device('hourglass')], [DEVICE, 'device_quill', 'Feder und Tinte', 'f', 'market', { power: 0.9, maxEnergy: 0.5, cdr: 0.4 }, () => device('quill')], [DEVICE, 'device_mirror', 'Handspiegel', 'm', 'citadel', { resist: 0.8, critChance: 1 }, () => device('mirror')],
  ]),
  ...side('soulcaller', [
    [LANTERN, 'lamp_antler', 'Geweihlaterne', 'f', 'woods', { healPower: 0.9, hpRegen: 0.8 }, () => lantern('horned', 4, 'wood')], [LANTERN, 'lamp_crown', 'Kronleuchte', 'f', 'valtheris', { healPower: 0.8, resist: 0.9 }, () => lantern('crown', 6)], [LANTERN, 'lamp_shell', 'Muschellampe', 'f', 'sanctum', { healPower: 0.8, energyRegen: 0.9 }, () => lantern('shell', 5, 'bone')], [LANTERN, 'lamp_miner', 'Grubenlampe', 'f', 'ashlands', { healPower: 0.6, elem_fire: 0.5, armor: 0.7 }, () => lantern('cap', 4)], [LANTERN, 'lamp_spire', 'Turmlicht', 'n', 'citadel', { healPower: 0.8, cdr: 0.8 }, () => lantern('spire', 6, 'steel')],
    [CHARM, 'fetish_jaw', 'Kieferknochen', 'm', 'woods', { power: 0.9, critDamage: 0.8 }, () => talisman('jaw', 'teeth')], [CHARM, 'fetish_stag', 'Hirschfetisch', 'm', 'hollow_stag', { power: 0.8, energyRegen: 0.6, moveSpeed: 0.4 }, () => talisman('stag', 'feathers')], [CHARM, 'fetish_bundle', 'Knochenbündel', 'n', 'chest', { power: 0.8, lifesteal: 0.7 }, () => talisman('bundle', 'rags')], [CHARM, 'fetish_eye', 'Augenfetisch', 'm', 'drowned_oracle', { power: 0.7, elem_spirit: 0.6, critChance: 0.4 }, () => talisman('eye', 'beads')], [CHARM, 'fetish_star', 'Sternfetisch', 'm', 'market', { power: 0.9, intelligence: 0.7 }, () => talisman('star', 'beads')],
    [BELL, 'bell_hand', 'Leichenglocke', 'f', 'valtheris', { elem_spirit: 0.9, power: 0.8 }, () => bell('hand')], [BELL, 'bell_twin', 'Zwillingsglocken', 'p', 'fallen_guardian', { elem_spirit: 0.7, attackSpeed: 0.9 }, () => bell('twin')], [BELL, 'bell_shell', 'Nebelglocke', 'f', 'sanctum', { elem_spirit: 0.6, elem_ice: 0.5, maxHp: 0.7 }, () => bell('shell', 'steel')], [BELL, 'bell_cage', 'Käfigglocke', 'f', 'eclipse_heart', { elem_spirit: 0.8, cdr: 0.4, power: 0.5 }, () => bell('cage')],
    [URN, 'urn_tall', 'Ahnenurne', 'f', 'market2', { maxHp: 1, energyRegen: 0.8 }, () => urn('tall', 'stone', 'tree')], [URN, 'urn_ash', 'Aschenurne', 'f', 'ash_tyrant', { elem_shadow: 0.8, power: 0.9 }, () => urn('round', 'dark', 'flame')], [URN, 'urn_skull', 'Schädelurne', 'f', 'chest', { elem_shadow: 0.9, critChance: 0.7 }, () => urn('skull', 'bone', 'skull')], [URN, 'urn_canopic', 'Wächterurne', 'f', 'smithy', { maxHp: 0.8, armor: 1 }, () => urn('canopic', 'stone', 'links')],
  ]),
  // ---------------------------------------------------------------- Frostkrone
  ...side('guardian', [
    [SHIELD, 'shield_sledge', 'Schlittenbug', 'm', 'frostcrown', { armor: 1.4, moveSpeed: 0.35 }, sledgeShield, { tint: { glow: '#ffc46a' } }], [HORN, 'warhorn_ice', 'Eishorn', 'n', 'frostcrown', { power: 0.9, elem_ice: 0.7 }, () => [...warhorn('stone', { bands: 3, bell: 0.13 }), ...hornDrip()]],
  ]),
  ...side('shade', [
    [CLOAK, 'shroud_pelt', 'Pelzumhang', 'm', 'frostcrown', { armor: 0.9, resist: 0.4, vitality: 0.4 }, peltMantle], [TOOL, 'tool_crampons', 'Steigeisen', 'n', 'frostcrown', { critChance: 0.8, elem_ice: 0.6 }, crampons],
  ]),
  ...side('arcanist', [
    [ORB, 'orb_snow', 'Schneekugel', 'f', 'frost_nurse', { maxEnergy: 0.9, elem_ice: 0.7 }, snowGlobe, { tint: { glow: '#ffc46a' } }], [DEVICE, 'device_musicbox', 'Spieldose', 'f', 'frost_nurse', { cdr: 0.9, energyRegen: 0.6 }, musicBox],
  ]),
  ...side('soulcaller', [
    [LANTERN, 'lamp_sledge', 'Schlittenlaterne', 'f', 'frostcrown', { healPower: 0.9, elem_ice: 0.5 }, sledgeLamp, { tint: { glow: '#ffc46a' } }], [BELL, 'bell_sleigh', 'Schlittengeläut', 'n', 'frostcrown', { elem_spirit: 0.8, moveSpeed: 0.35 }, sleighBells],
  ]),
  // ---------------------------------------------------------------- Wüste am Leuchtturm
  ...side('guardian', [[BANNER, 'banner_caravan', 'Karawanenwimpel', 'm', 'lightsands', { power: 0.8, moveSpeed: 0.35, vitality: 0.4 }, caravanFlag]]),
  ...side('shade', [[VIALS, 'poison_oil', 'Ölkrüge', 'p', 'lightsands', { elem_fire: 0.9, critDamage: 0.6 }, oilJugs]]),
  ...side('arcanist', [[DEVICE, 'device_sextant', 'Winkelmesser', 'm', 'light_keeper', { critChance: 0.8, cdr: 0.6 }, sextant]]),
  ...side('soulcaller', [[LANTERN, 'lamp_tower', 'Kleiner Leuchtturm', 'm', 'light_keeper', { healPower: 0.8, elem_fire: 0.4, critChance: 0.3 }, towerLamp]]),
  // ---------------------------------------------------------------- Nebelmeer
  ...side('guardian', [[SHIELD, 'shield_porthole', 'Bullaugenschild', 'm', 'mistsea', { armor: 1.2, energyRegen: 0.6 }, portholeShield]]),
  ...side('shade', [[CLOAK, 'shroud_net', 'Netzumhang', 'm', 'mistsea', { armor: 0.9, energyRegen: 0.6, critChance: 0.3 }, netMantle]]),
  ...side('arcanist', [[DEVICE, 'device_spyglass', 'Runas Fernrohr', 'n', 'fleet_captain', { critChance: 0.9, energyRegen: 0.7 }, spyglass]]),
  ...side('soulcaller', [[CHARM, 'fetish_bottle', 'Flaschenpost', 'f', 'mistsea', { healPower: 0.8, moveSpeed: 0.4 }, messageBottle]]),
  // ---------------------------------------------------------------- Land im Morgen
  ...side('guardian', [
    [SHIELD, 'shield_tray', 'Silbertablett', 'n', 'house_steward', { armor: 1.2, critChance: 0.6 }, trayShield], [BANNER, 'banner_sheet', 'Bettlaken', 'n', 'morningland', { power: 0.8, moveSpeed: 0.3, maxHp: 0.5 }, sheetBanner],
  ]),
  ...side('shade', [
    [CLOAK, 'shroud_sheet', 'Leintuch', 'n', 'morningland', { armor: 0.8, maxHp: 0.5, elem_shadow: 0.4 }, ghostSheet], [MASK, 'mask_moth', 'Faltermaske', 'f', 'morningland', { critDamage: 0.8, moveSpeed: 0.4 }, mothMask],
  ]),
  ...side('arcanist', [
    [TOME, 'codex_herbal', 'Herbarium', 'n', 'morningland', { power: 0.8, hpRegen: 0.5, maxEnergy: 0.4 }, herbalBook], [ORB, 'orb_honey', 'Honigglas', 'n', 'morningland', { maxEnergy: 0.7, hpRegen: 0.6, resist: 0.4 }, honeyJar, { tint: { glow: '#f7b040' } }],
  ]),
  ...side('soulcaller', [
    [CHARM, 'fetish_corn', 'Kornpuppe', 'f', 'morningland', { power: 0.8, hpRegen: 0.5, energyRegen: 0.4 }, cornDolly], [BELL, 'bell_desk', 'Tischglocke', 'f', 'house_steward', { elem_spirit: 0.7, energyRegen: 0.8 }, deskBell],
  ]),
];
