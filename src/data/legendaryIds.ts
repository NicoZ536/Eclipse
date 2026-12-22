/** Vertrag zwischen A (Verhalten als EffectDef) und D (Gegenstände). `value` ist die Stärke in Prozent (Standardwert je Eintrag). */
export interface LegendarySpec { id: string; item: string; slot: 'weapon' | 'offhand' | 'helm' | 'chest' | 'gloves' | 'legs' | 'boots' | 'amulet' | 'ring'; value: number; text: string; mythic?: boolean }
export const LEGENDARIES: LegendarySpec[] = [
  { id: 'lg_fallen_king', item: 'Herz des gefallenen Königs', slot: 'amulet', value: 80, text: 'Schwere Angriffe erzeugen eine zusätzliche Schockwelle ({v} % Schaden).' },
  { id: 'lg_thousand_shadows', item: 'Schleier der tausend Schatten', slot: 'chest', value: 60, text: 'Ausweichrollen hinterlassen einen Schatten, der mit {v} % Schaden angreift.' },
  { id: 'lg_eclipse_eye', item: 'Auge der Eclipse', slot: 'helm', value: 120, text: 'Magische Treffer lösen gelegentlich eine Schattenexplosion aus ({v} % Schaden).' },
  { id: 'lg_soul_anchor', item: 'Seelenanker', slot: 'ring', value: 40, text: 'Deine Heilung wirkt auf deinen Partner {v} % stärker.' },
  { id: 'lg_ember_oath', item: 'Glutschwur', slot: 'gloves', value: 50, text: 'Verbrennung springt beim Tod des Ziels über und richtet {v} % mehr Schaden an.' },
  { id: 'lg_winters_grip', item: 'Griff des letzten Winters', slot: 'gloves', value: 25, text: 'Kritische Treffer unterkühlen; gefrorene Ziele erleiden {v} % mehr Schaden.' },
  { id: 'lg_storm_crown', item: 'Sturmkrone', slot: 'helm', value: 70, text: 'Jeder fünfte Treffer ruft einen Kettenblitz mit {v} % Schaden.' },
  { id: 'lg_mirror_bulwark', item: 'Spiegelbollwerk', slot: 'offhand', value: 150, text: 'Parieren schleudert {v} % Schaden als Strahl zurück.' },
  { id: 'lg_wanderer_boots', item: 'Stiefel der namenlosen Straße', slot: 'boots', value: 30, text: 'Nach dem Ausweichen verursacht dein nächster Angriff {v} % mehr Schaden.' },
  { id: 'lg_blood_moon', item: 'Blutmondsiegel', slot: 'ring', value: 35, text: 'Unter halbem Leben verursachst du {v} % mehr Schaden und stiehlst Leben.' },
  { id: 'lg_grave_choir', item: 'Chor der Gräber', slot: 'offhand', value: 45, text: 'Getötete Gegner erheben sich kurz als Verlorene Seele ({v} % Stärke).' },
  { id: 'lg_plague_thread', item: 'Pestfaden', slot: 'legs', value: 40, text: 'Gift stapelt schneller und wirkt {v} % stärker.' },
  { id: 'lg_last_watch', item: 'Die Letzte Wache', slot: 'chest', value: 30, text: 'Tödlicher Schaden heilt dich stattdessen auf {v} % (alle 90 s).' },
  { id: 'lg_twin_fates', item: 'Zwillingsschicksal', slot: 'amulet', value: 20, text: 'In der Nähe deines Partners verursacht ihr beide {v} % mehr Schaden.' },
  { id: 'lg_kingbreaker', item: 'Königsbrecher', slot: 'weapon', value: 35, text: 'Taumelnde Gegner und Bosse erleiden {v} % mehr Schaden.' },
  { id: 'lg_hunger', item: 'Der Hunger', slot: 'weapon', value: 6, text: 'Jeder Kill gibt {v} % Schaden für 10 s, bis zu fünfmal.' },
  { id: 'lg_echo_blade', item: 'Echoklinge', slot: 'weapon', value: 50, text: 'Der letzte Schlag jeder Angriffskette wiederholt sich mit {v} % Schaden.' },
  { id: 'lg_void_heart', item: 'Leerenherz', slot: 'amulet', value: 100, text: 'Deine Ultimate zieht Gegner heran und endet mit einer Implosion ({v} % Schaden).', mythic: true },
  { id: 'lg_unbroken_sun', item: 'Die Ungebrochene Sonne', slot: 'weapon', value: 60, text: 'Synergien wirken {v} % stärker und verkürzen deine Abklingzeiten.', mythic: true },
  { id: 'lg_first_shadow', item: 'Der Erste Schatten', slot: 'legs', value: 100, text: 'Perfektes Ausweichen verlangsamt nahe Gegner und garantiert kritische Treffer für 3 s.', mythic: true },
];
