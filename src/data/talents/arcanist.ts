/** Talente des Arkanisten: Glut (Feuer), Frost (Kontrolle), Leere (Arkan, Blitz, Sog). */
import { spec } from './build';

spec('arcanist', { id: 'a_glut', name: 'Glut', desc: 'Stapelt Verbrennung, bis alles in Flammen steht.' }, [
  { id: 'a_glut_blood', name: 'Heißes Blut', row: 0, col: 0, kind: 'passive', max: 3, text: '+{0} % Feuerschaden. Brennende Gegner erleiden durch deine Treffer {1} % mehr Schaden.', fx: [['el_fire', 5], ['a_scorched', 5]] },
  { id: 'a_glut_ember', name: 'Zähe Glut', row: 0, col: 2, kind: 'passive', max: 3, text: 'Verbrennung verursacht {0} % mehr Schaden und hält {1} % länger.', fx: [['pow_burn', 15], ['dur_burn', 10]] },
  { id: 'a_glut_circle', name: 'Weiter Bannkreis', row: 1, col: 0, kind: 'upgrade', max: 2, requires: ['a_glut_blood'], text: 'Flammenkreis: +{0} % Schaden und +{1} % Radius.', fx: [['dmg_flame_circle', 25], ['area_flame_circle', 10]] },
  { id: 'a_glut_sparks', name: 'Funkenflug', row: 1, col: 2, kind: 'passive', max: 2, requires: ['a_glut_ember'], text: 'Setzt du einen Gegner in Brand, erhält er {0} Stapel Verbrennung mehr.', fx: [['add_burn', 1]] },
  { id: 'a_glut_mantle', name: 'Flammenmantel', row: 2, col: 0, kind: 'alternate', requires: ['a_glut_circle'], text: 'Der Flammenkreis entsteht um dich herum und folgt dir, solange er brennt.', fx: [['a_mantle', 1]] },
  { id: 'a_glut_meteor', name: 'Schwerer Stern', row: 2, col: 1, kind: 'upgrade', max: 2, requires: ['a_glut_circle'], text: 'Sternenfall: +{0} % Schaden, {1} % kürzere Abklingzeit.', fx: [['dmg_starfall', 20], ['cd_starfall', 10]] },
  { id: 'a_glut_death', name: 'Letzter Funke', row: 3, col: 2, kind: 'upgrade', max: 2, requires: ['a_glut_sparks'], text: 'Tötest du einen brennenden Gegner, explodiert er. Das verursacht {0} % Feuerschaden und Verbrennung im Umkreis von 3 m.', fx: [['a_deathfire', 60]] },
  { id: 'a_glut_split', name: 'Sternschauer', row: 4, col: 1, kind: 'alternate', requires: ['a_glut_meteor'], text: 'Statt eines Sterns fallen kurz nacheinander drei kleinere auf Gegner am Zielpunkt. Jeder verursacht 180 % Schaden im Umkreis von 3 m und einen Stapel Verbrennung. Es bleibt kein glühender Krater zurück.', fx: [['a_split', 1]] },
  { id: 'a_glut_syn', name: 'Schwarze Flamme', row: 5, col: 0, kind: 'synergy', requires: ['a_glut_mantle'], text: 'Schattenbrand, Toxische Explosion und Feuerwalze verursachen {0} % mehr Schaden.', fx: [['syn_shadowburn', 40], ['syn_toxic_blast', 40], ['syn_firestorm', 40]] },
  { id: 'a_glut_key', name: 'Weltenbrand', row: 6, col: 1, kind: 'keystone', requires: ['a_glut_death'], text: 'Feuertreffer auf Gegner mit fünf Stapeln Verbrennung lösen eine Explosion mit {0} % Feuerschaden im Umkreis von 3 m aus. Sie trifft jeden Gegner höchstens alle 2 s.', fx: [['a_ignite', 320]] },
]);

spec('arcanist', { id: 'a_frost', name: 'Frost', desc: 'Friert Gegner ein und zerschmettert sie. Die Kälte greift auf andere über.' }, [
  { id: 'a_frost_heart', name: 'Kaltes Herz', row: 0, col: 0, kind: 'passive', max: 3, text: '+{0} % Frostschaden.', fx: [['el_ice', 4]] },
  { id: 'a_frost_deep', name: 'Tiefer Winter', row: 0, col: 2, kind: 'passive', max: 3, text: 'Gegner bleiben {0} % länger eingefroren.', fx: [['dur_freeze', 8]] },
  { id: 'a_frost_nova', name: 'Schneidende Nova', row: 1, col: 0, kind: 'upgrade', max: 2, requires: ['a_frost_heart'], text: 'Frostnova: +{0} % Schaden, {1} % kürzere Abklingzeit.', fx: [['dmg_frost_nova', 20], ['cd_frost_nova', 8]] },
  { id: 'a_frost_crack', name: 'Haarrisse', row: 1, col: 2, kind: 'passive', max: 2, requires: ['a_frost_deep'], text: '+{0} % kritische Trefferchance gegen eingefrorene Gegner.', fx: [['a_crit_frozen', 10]] },
  { id: 'a_frost_far', name: 'Ferner Frost', row: 2, col: 0, kind: 'alternate', requires: ['a_frost_nova'], text: 'Die Frostnova entsteht am Zielpunkt statt um dich herum, bis zu 9 m entfernt.', fx: [['a_nova_far', 1]] },
  { id: 'a_frost_brittle', name: 'Spröde', row: 2, col: 2, kind: 'passive', max: 3, requires: ['a_frost_crack'], text: 'Unterkühlte und eingefrorene Gegner erleiden durch deine Treffer {0} % mehr Schaden.', fx: [['a_brittle', 4]] },
  { id: 'a_frost_skin', name: 'Eishaut', row: 3, col: 1, kind: 'upgrade', max: 2, requires: ['a_frost_nova'], text: 'Für jeden Gegner, den du einfrierst, erhältst du 5 s lang einen Schild in Höhe von {0} % deines maximalen Lebens.', fx: [['a_ice_skin', 3]] },
  { id: 'a_frost_echo', name: 'Nachhall', row: 4, col: 0, kind: 'upgrade', max: 2, requires: ['a_frost_nova'], text: 'Nach 2 s folgt an derselben Stelle eine zweite Frostnova. Sie verursacht {0} % des Schadens und zwei Stapel Unterkühlung.', fx: [['a_nova_echo', 40]] },
  { id: 'a_frost_syn', name: 'Splitterregen', row: 5, col: 2, kind: 'synergy', requires: ['a_frost_brittle'], text: 'Zerschmettern und Dampfstoß verursachen {0} % mehr Schaden.', fx: [['syn_shatter', 40], ['syn_steam_burst', 40]] },
  { id: 'a_frost_key', name: 'Endloser Winter', row: 6, col: 1, kind: 'keystone', requires: ['a_frost_skin'], text: 'Zerschmetterst du einen Gegner, allein oder mit einem Gefährten, gefrieren alle Gegner im Umkreis von 4 m für {0} s. Das gilt auch, wenn du einen eingefrorenen Gegner tötest.', fx: [['a_endless_winter', 1.5]] },
]);

spec('arcanist', { id: 'a_leere', name: 'Leere', desc: 'Sog, Blitz und arkane Wucht. Wer viel zaubert, wird immer stärker.' }, [
  { id: 'a_leere_script', name: 'Verbotene Schrift', row: 0, col: 0, kind: 'passive', max: 3, text: '+{0} % arkaner Schaden und +{1} % Blitzschaden.', fx: [['el_arcane', 6], ['el_lightning', 6]] },
  { id: 'a_leere_well', name: 'Bodenloser Brunnen', row: 0, col: 2, kind: 'passive', max: 3, text: '+{0} % maximale Energie und +{1} % Energieregeneration.', fx: [['st_energy', 5], ['st_energy_regen', 5]] },
  { id: 'a_leere_rift', name: 'Klaffender Riss', row: 1, col: 0, kind: 'upgrade', max: 2, requires: ['a_leere_script'], text: 'Riss der Leere: +{0} % Radius und +{1} % Schaden.', fx: [['area_void_rift', 12], ['dmg_void_rift', 12]] },
  { id: 'a_leere_jumps', name: 'Verästelung', row: 1, col: 2, kind: 'upgrade', max: 2, requires: ['a_leere_well'], text: 'Kettenblitz verursacht {1} % mehr Schaden. Er und die Blitzketten elektrisierter oder durchnässter Gegner treffen bis zu {0} Ziele mehr.', fx: [['chain_jumps', 1], ['dmg_chain_lightning', 10]] },
  { id: 'a_leere_lance', name: 'Komet der Leere', row: 2, col: 1, kind: 'alternate', requires: ['a_leere_script'], text: 'Die Arkanen Geschosse werden zu einem großen Geschoss, das geradeaus fliegt und alles durchschlägt. Es verursacht als schwerer Treffer 380 % Schaden.', fx: [['a_lance', 1]] },
  { id: 'a_leere_hungry', name: 'Hungrige Leere', row: 3, col: 0, kind: 'upgrade', max: 2, requires: ['a_leere_rift'], text: 'Der Einsturz des Risses verursacht für jeden Gegner darin {0} % mehr Schaden, höchstens sechsmal.', fx: [['a_hungry', 15]] },
  { id: 'a_leere_static', name: 'Spannungsbogen', row: 3, col: 2, kind: 'passive', max: 3, requires: ['a_leere_jumps'], text: 'Elektrisierte Gegner erleiden durch deine Treffer {0} % mehr Schaden.', fx: [['a_shocked', 5]] },
  { id: 'a_leere_step', name: 'Zweiter Schritt', row: 4, col: 1, kind: 'alternate', requires: ['a_leere_well'], text: 'Phasenschritt hat zwei Ladungen, und seine Explosion verursacht {1} % mehr Schaden.', fx: [['a_twin_step', 1], ['dmg_phase_step', 20]] },
  { id: 'a_leere_syn', name: 'Kettenreaktion', row: 5, col: 0, kind: 'synergy', requires: ['a_leere_hungry'], text: 'Kollaps, Überladung und Gewitterregen verursachen {0} % mehr Schaden.', fx: [['syn_collapse', 40], ['syn_overload', 40], ['syn_thunderstorm', 40]] },
  { id: 'a_leere_key', name: 'Vierte Wahrheit', row: 6, col: 1, kind: 'keystone', requires: ['a_leere_syn'], text: 'Jede vierte Fähigkeit kostet keine Energie, und ihre Treffer verursachen {0} % mehr Schaden. Ultimative Fähigkeiten zählen nicht mit.', fx: [['a_surge', 75]] },
]);
