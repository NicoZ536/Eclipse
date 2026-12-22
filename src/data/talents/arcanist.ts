/** Talente des Arkanisten: Glut (Feuer), Frost (Kontrolle), Leere (Arkan, Blitz, Sog). */
import { spec } from './build';

spec('arcanist', { id: 'a_glut', name: 'Glut', desc: 'Verbrennung stapeln, bis die Luft selbst Feuer fängt.' }, [
  { id: 'a_glut_blood', name: 'Heißes Blut', row: 0, col: 0, kind: 'passive', max: 3, text: '+{0} % Feuerschaden. Deine Treffer richten {1} % mehr Schaden an brennenden Gegnern an.', fx: [['el_fire', 5], ['a_scorched', 5]] },
  { id: 'a_glut_ember', name: 'Zähe Glut', row: 0, col: 2, kind: 'passive', max: 3, text: 'Verbrennung richtet {0} % mehr Schaden an und hält {1} % länger.', fx: [['pow_burn', 15], ['dur_burn', 10]] },
  { id: 'a_glut_circle', name: 'Weiter Bannkreis', row: 1, col: 0, kind: 'upgrade', max: 2, requires: ['a_glut_blood'], text: 'Flammenkreis: +{0} % Schaden und +{1} % Umkreis.', fx: [['dmg_flame_circle', 25], ['area_flame_circle', 10]] },
  { id: 'a_glut_sparks', name: 'Funkenflug', row: 1, col: 2, kind: 'passive', max: 2, requires: ['a_glut_ember'], text: 'Jede Verbrennung, die du entfachst, trägt {0} Stapel mehr auf.', fx: [['add_burn', 1]] },
  { id: 'a_glut_mantle', name: 'Flammenmantel', row: 2, col: 0, kind: 'alternate', requires: ['a_glut_circle'], text: 'Flammenkreis entsteht um dich herum und folgt dir, solange er brennt.', fx: [['a_mantle', 1]] },
  { id: 'a_glut_meteor', name: 'Schwerer Stern', row: 2, col: 1, kind: 'upgrade', max: 2, requires: ['a_glut_circle'], text: 'Sternenfall: +{0} % Schaden, Abklingzeit {1} % kürzer.', fx: [['dmg_starfall', 20], ['cd_starfall', 10]] },
  { id: 'a_glut_death', name: 'Letzter Funke', row: 3, col: 2, kind: 'upgrade', max: 2, requires: ['a_glut_sparks'], text: 'Tötest du einen brennenden Gegner, zerbirst er: {0} % Feuerschaden im Umkreis von 3 m und Verbrennung.', fx: [['a_deathfire', 60]] },
  { id: 'a_glut_split', name: 'Sternschauer', row: 4, col: 1, kind: 'alternate', requires: ['a_glut_meteor'], text: 'Statt eines Sterns fallen kurz nacheinander drei kleinere auf Gegner am Zielpunkt: je 180 % Schaden im Umkreis von 3 m und ein Stapel Verbrennung, kein glühender Krater.', fx: [['a_split', 1]] },
  { id: 'a_glut_syn', name: 'Schwarze Flamme', row: 5, col: 0, kind: 'synergy', requires: ['a_glut_mantle'], text: 'Schattenbrand, Toxische Explosion und Feuerwalze richten {0} % mehr Schaden an.', fx: [['syn_shadowburn', 40], ['syn_toxic_blast', 40], ['syn_firestorm', 40]] },
  { id: 'a_glut_key', name: 'Weltenbrand', row: 6, col: 1, kind: 'keystone', requires: ['a_glut_death'], text: 'Feuertreffer auf Gegner mit fünf Stapeln Verbrennung zünden: {0} % Feuerschaden im Umkreis von 3 m. Jeder Gegner erleidet höchstens alle 2 s eine Zündung.', fx: [['a_ignite', 320]] },
]);

spec('arcanist', { id: 'a_frost', name: 'Frost', desc: 'Einfrieren, zerschmettern, und die Kälte wandert weiter.' }, [
  { id: 'a_frost_heart', name: 'Kaltes Herz', row: 0, col: 0, kind: 'passive', max: 3, text: '+{0} % Eisschaden.', fx: [['el_ice', 4]] },
  { id: 'a_frost_deep', name: 'Tiefer Winter', row: 0, col: 2, kind: 'passive', max: 3, text: 'Gegner bleiben {0} % länger eingefroren.', fx: [['dur_freeze', 8]] },
  { id: 'a_frost_nova', name: 'Schneidende Nova', row: 1, col: 0, kind: 'upgrade', max: 2, requires: ['a_frost_heart'], text: 'Frostnova: +{0} % Schaden, Abklingzeit {1} % kürzer.', fx: [['dmg_frost_nova', 20], ['cd_frost_nova', 8]] },
  { id: 'a_frost_crack', name: 'Haarrisse', row: 1, col: 2, kind: 'passive', max: 2, requires: ['a_frost_deep'], text: '+{0} % kritische Trefferchance gegen eingefrorene Gegner.', fx: [['a_crit_frozen', 10]] },
  { id: 'a_frost_far', name: 'Ferner Frost', row: 2, col: 0, kind: 'alternate', requires: ['a_frost_nova'], text: 'Frostnova bricht am Zielpunkt aus statt um dich herum, bis zu 9 m entfernt.', fx: [['a_nova_far', 1]] },
  { id: 'a_frost_brittle', name: 'Spröde', row: 2, col: 2, kind: 'passive', max: 3, requires: ['a_frost_crack'], text: 'Deine Treffer richten {0} % mehr Schaden an unterkühlten und eingefrorenen Gegnern an.', fx: [['a_brittle', 4]] },
  { id: 'a_frost_skin', name: 'Eishaut', row: 3, col: 1, kind: 'upgrade', max: 2, requires: ['a_frost_nova'], text: 'Für jeden Gegner, den du einfrierst, erhältst du 5 s lang einen Schild über {0} % deines maximalen Lebens.', fx: [['a_ice_skin', 3]] },
  { id: 'a_frost_echo', name: 'Nachhall', row: 4, col: 0, kind: 'upgrade', max: 2, requires: ['a_frost_nova'], text: 'Nach 2 s bricht an derselben Stelle eine zweite Frostnova mit {0} % ihres Schadens hervor und unterkühlt mit zwei Stapeln.', fx: [['a_nova_echo', 40]] },
  { id: 'a_frost_syn', name: 'Splitterregen', row: 5, col: 2, kind: 'synergy', requires: ['a_frost_brittle'], text: 'Zerschmettern und Dampfstoß richten {0} % mehr Schaden an.', fx: [['syn_shatter', 40], ['syn_steam_burst', 40]] },
  { id: 'a_frost_key', name: 'Endloser Winter', row: 6, col: 1, kind: 'keystone', requires: ['a_frost_skin'], text: 'Zerschmetterst du einen Gegner, allein oder gemeinsam mit einem Gefährten, oder tötest du einen Eingefrorenen, gefrieren alle Gegner im Umkreis von 4 m für {0} s.', fx: [['a_endless_winter', 1.5]] },
]);

spec('arcanist', { id: 'a_leere', name: 'Leere', desc: 'Sog, Blitz und arkane Wucht. Wer oft wirkt, wirkt stärker.' }, [
  { id: 'a_leere_script', name: 'Verbotene Schrift', row: 0, col: 0, kind: 'passive', max: 3, text: '+{0} % arkaner Schaden und +{1} % Blitzschaden.', fx: [['el_arcane', 6], ['el_lightning', 6]] },
  { id: 'a_leere_well', name: 'Bodenloser Brunnen', row: 0, col: 2, kind: 'passive', max: 3, text: '+{0} % maximale Energie und +{1} % Energieregeneration.', fx: [['st_energy', 5], ['st_energy_regen', 5]] },
  { id: 'a_leere_rift', name: 'Klaffender Riss', row: 1, col: 0, kind: 'upgrade', max: 2, requires: ['a_leere_script'], text: 'Riss der Leere: +{0} % Umkreis und +{1} % Schaden.', fx: [['area_void_rift', 12], ['dmg_void_rift', 12]] },
  { id: 'a_leere_jumps', name: 'Verästelung', row: 1, col: 2, kind: 'upgrade', max: 2, requires: ['a_leere_well'], text: 'Kettenblitz richtet {1} % mehr Schaden an. Er und die Blitzketten elektrisierter oder durchnässter Gegner erreichen bis zu {0} Ziele mehr.', fx: [['chain_jumps', 1], ['dmg_chain_lightning', 10]] },
  { id: 'a_leere_lance', name: 'Komet der Leere', row: 2, col: 1, kind: 'alternate', requires: ['a_leere_script'], text: 'Arkane Geschosse verschmelzen zu einem großen Geschoss, das geradeaus fliegt und alles durchschlägt: schwerer Treffer mit 380 % Schaden.', fx: [['a_lance', 1]] },
  { id: 'a_leere_hungry', name: 'Hungrige Leere', row: 3, col: 0, kind: 'upgrade', max: 2, requires: ['a_leere_rift'], text: 'Der Einsturz des Risses richtet je Gegner darin {0} % mehr Schaden an, höchstens sechsmal.', fx: [['a_hungry', 15]] },
  { id: 'a_leere_static', name: 'Spannungsbogen', row: 3, col: 2, kind: 'passive', max: 3, requires: ['a_leere_jumps'], text: 'Deine Treffer richten {0} % mehr Schaden an elektrisierten Gegnern an.', fx: [['a_shocked', 5]] },
  { id: 'a_leere_step', name: 'Zweiter Schritt', row: 4, col: 1, kind: 'alternate', requires: ['a_leere_well'], text: 'Phasenschritt hat zwei Ladungen, und seine Explosion richtet {1} % mehr Schaden an.', fx: [['a_twin_step', 1], ['dmg_phase_step', 20]] },
  { id: 'a_leere_syn', name: 'Kettenreaktion', row: 5, col: 0, kind: 'synergy', requires: ['a_leere_hungry'], text: 'Kollaps, Überladung und Gewitterregen richten {0} % mehr Schaden an.', fx: [['syn_collapse', 40], ['syn_overload', 40], ['syn_thunderstorm', 40]] },
  { id: 'a_leere_key', name: 'Vierte Wahrheit', row: 6, col: 1, kind: 'keystone', requires: ['a_leere_syn'], text: 'Jede vierte Fähigkeit, die du wirkst, kostet keine Energie, und ihre Treffer richten {0} % mehr Schaden an. Ultimates zählen nicht mit.', fx: [['a_surge', 75]] },
]);
