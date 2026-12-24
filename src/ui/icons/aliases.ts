/** Zuordnung fremder Inhalts-IDs zu vorhandenen Zeichnungen. */
export const ALIASES: Record<string, string> = {
  ring1: 'ring', ring2: 'ring', inventory: 'bag', npc: 'silence', building: 'door', chest_loot: 'chestbox', merchant: 'market', lost_soul: 'spirit', blood_altar: 'bleed',
  shrine: 'sanctuary', cursed_shrine: 'curse', sealed_gate: 'lock', rune_plate: 'runefocus', lore: 'scroll', resource: 'shards', exit_portal: 'portal', secret_wall: 'eye', breakable: 'salvage', boat: 'oar', landing: 'anchor', harbor: 'anchor', signal_fire: 'campfire',
  strength: 'hammer', dexterity: 'dodge', intelligence: 'arcanist', vitality: 'heart', c_guardian: 'guardian', c_arcanist: 'arcanist', c_hunter: 'bow', c_healer: 'soulcaller',
  boss: 'crown', level: 'hammerup', time: 'clock', revive: 'life_return', legendary: 'star', mythic: 'eclipse', set: 'chest', armor: 'chest', secret: 'eye', forge: 'smithy',
};
/** Reihenfolge entscheidet: spezifische Wörter zuerst. */
export const KEYWORDS: [string, string][] = [
  ['shield_bash', 'shield_bash'], ['execut', 'skull'], ['finish', 'skull'], ['reap', 'skull'], ['skull', 'skull'], ['death', 'skull'], ['grave', 'skull'],
  ['firebomb', 'sp_firebomb'], ['bomb', 'sp_firebomb'], ['meteor', 'eclipse_nova'], ['inferno', 'flame_circle'], ['burn', 'fire'], ['ember', 'fire'], ['flame', 'fire'], ['fire', 'fire'], ['ash', 'fire'], ['pyro', 'fire'],
  ['shatter', 'freeze'], ['frozen', 'freeze'], ['freeze', 'freeze'], ['frost', 'ice'], ['ice', 'ice'], ['chill', 'ice'], ['winter', 'ice'], ['glaci', 'freeze'],
  ['storm', 'shock'], ['shock', 'shock'], ['chain_l', 'lightning'], ['light_n', 'lightning'], ['lightning', 'lightning'], ['thunder', 'lightning'], ['spark', 'soul_spark'],
  ['poison', 'poison'], ['venom', 'poison'], ['toxi', 'poison'], ['plague', 'poison'], ['bleed', 'bleed'], ['blood', 'bleed'], ['wound', 'bleed'], ['leech', 'bleed'], ['vamp', 'bleed'],
  ['army', 'army_of_lost'], ['swarm', 'army_of_lost'], ['choir', 'army_of_lost'], ['summon', 'spirit_guardian'], ['guardian_spirit', 'spirit_guardian'], ['link', 'soul_bind'], ['bind', 'soul_bind'], ['tether', 'soul_bind'], ['anchor', 'soul_bind'],
  ['heal', 'life_return'], ['mend', 'regen'], ['regen', 'regen'], ['life', 'heart'], ['vital', 'heart'], ['health', 'heart'], ['revive', 'life_return'], ['soul', 'essence'], ['spirit', 'spirit'], ['ghost', 'spirit'],
  ['parry', 'invulnerable'], ['reflect', 'invulnerable'], ['thorn', 'root'], ['block', 'fortify'], ['bulwark', 'bulwark'], ['aegis', 'bulwark'], ['shield', 'fortify'], ['armor', 'chest'], ['ward', 'sp_ward'], ['guard', 'fortify'], ['protect', 'bulwark'], ['stand', 'unyielding'], ['resist', 'sp_ward'],
  ['quake', 'earthsplitter'], ['slam', 'earthsplitter'], ['split', 'earthsplitter'], ['earth', 'earthsplitter'], ['heavy', 'basic_heavy'], ['hammer', 'hammer'], ['charge', 'haste'], ['whirl', 'dance_of_darkness'], ['spin', 'dance_of_darkness'], ['cyclone', 'dance_of_darkness'], ['dance', 'dance_of_darkness'],
  ['banner', 'flag'], ['shout', 'challenge'], ['taunt', 'challenge'], ['cry', 'challenge'], ['roar', 'challenge'], ['rage', 'enrage'], ['fury', 'enrage'], ['frenzy', 'enrage'], ['berserk', 'enrage'],
  ['dagger', 'daggers'], ['knife', 'deathblades'], ['blade', 'deathblades'], ['throw', 'deathblades'], ['trap', 'mark'], ['mark', 'mark'], ['hunt', 'markprey'], ['prey', 'markprey'], ['crit', 'mark'], ['precis', 'mark'], ['weak', 'weaken'], ['expose', 'vulnerable'], ['vulner', 'vulnerable'],
  ['clone', 'duo'], ['partner', 'duo'], ['duo', 'duo'], ['twin', 'duo'], ['mirror', 'duo'], ['synergy', 'arcane_missiles'], ['smoke', 'sp_smoke'], ['mist', 'miststep'], ['stealth', 'invisible'], ['invis', 'invisible'], ['vanish', 'invisible'], ['cloak', 'invisible'], ['step', 'miststep'], ['dodge', 'dodge'], ['evade', 'dodge'], ['dash', 'dodge'], ['blink', 'haste'], ['speed', 'haste'], ['haste', 'haste'], ['swift', 'haste'], ['quick', 'haste'], ['move', 'boots'],
  ['rift', 'void_rift'], ['void', 'void_rift'], ['gravity', 'void_rift'], ['pull', 'void_rift'], ['eclipse', 'eclipse'], ['nova', 'eclipse_nova'], ['shadow', 'shadow'], ['dark', 'shadow'], ['night', 'shadow'], ['curse', 'curse'], ['hex', 'curse'], ['silence', 'silence'], ['bell', 'sp_soulbell'],
  ['missile', 'arcane_missiles'], ['orb', 'voidcore'], ['beam', 'arcane'], ['arcan', 'arcane'], ['rune', 'runefocus'], ['mana', 'essence'], ['energy', 'essence'], ['focus', 'runefocus'], ['crystal', 'crystal'], ['cooldown', 'clock'], ['time', 'clock'], ['ult', 'eclipse'], ['power', 'empower'], ['damage', 'empower'], ['strength', 'hammer'], ['stamina', 'dodge'], ['potion', 'potion'], ['gold', 'gold'], ['loot', 'chestbox'], ['luck', 'dice'], ['poise', 'stun'], ['stagger', 'stun'], ['stun', 'stun'], ['root', 'root'], ['nature', 'root'], ['strike', 'physical'], ['slash', 'physical'], ['sword', 'sword'], ['king', 'crown'], ['master', 'crown'],
  ['lantern', 'sp_lantern'], ['warm', 'warm'], ['hearth', 'warm'], ['cold', 'cold'],
];
