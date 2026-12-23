/** Talentbäume des Schattenläufers: Klinge, Gift, Nebel. */
import { spec } from './build';

spec('shade', { id: 's_klinge', name: 'Klinge', desc: 'Du greifst schneller an und triffst öfter kritisch.' }, [
  { id: 's_k_edge', name: 'Geschliffene Schneide', row: 0, col: 0, kind: 'passive', max: 3, text: '+{0} % Kraft.', fx: [['st_power', 3]] },
  { id: 's_k_eye', name: 'Kaltes Auge', row: 0, col: 2, kind: 'passive', max: 3, text: '+{0} % kritische Trefferchance.', fx: [['st_crit', 2]] },
  { id: 's_k_pace', name: 'Rastlose Hände', row: 1, col: 0, kind: 'passive', max: 3, requires: ['s_k_edge'], text: '+{0} % Angriffstempo.', fx: [['st_haste', 3]] },
  { id: 's_k_wound', name: 'Tiefer Schnitt', row: 1, col: 2, kind: 'passive', max: 3, requires: ['s_k_eye'], text: '+{0} % kritischer Schaden.', fx: [['st_critdmg', 4]] },
  { id: 's_k_blades', name: 'Klingenregen', row: 2, col: 0, kind: 'upgrade', max: 2, requires: ['s_k_pace'], text: 'Todesklingen: {0} Hiebe mehr mit je 45 % Schaden in derselben Zeit.', fx: [['s_blades_more', 2]] },
  { id: 's_k_back', name: 'Zwischen die Wirbel', row: 2, col: 2, kind: 'upgrade', max: 2, requires: ['s_k_wound'], text: 'Schattenstoß verursacht {0} % mehr Schaden, jeder direkte Treffer in den Rücken weitere {1} %.', fx: [['dmg_shadowstrike', 15], ['s_back', 4]] },
  { id: 's_k_prey', name: 'Witterung', row: 3, col: 2, kind: 'upgrade', max: 2, requires: ['s_k_back'], text: '+{0} % kritische Trefferchance gegen markierte Ziele. Deine Markierung hält {1} % länger.', fx: [['s_prey_crit', 4], ['dur_mark', 15]] },
  { id: 's_k_verdict', name: 'Letztes Urteil', row: 4, col: 1, kind: 'alternate', requires: ['s_k_blades'], text: 'Mit Vollstreckung stürmst du 7 m weit durch alle Gegner hindurch. Der Hieb trifft jeden auf dem Weg, hat aber nur 300 % statt 400 % Grundschaden.', fx: [['s_verdict', 1]] },
  { id: 's_k_rite', name: 'Geteiltes Blut', row: 5, col: 2, kind: 'synergy', requires: ['s_k_prey'], text: 'Zangengriff und Blutritus wirken {0} % stärker. Nach jeder der beiden Synergien trifft dein nächster Angriff innerhalb von {2} s sicher kritisch.', fx: [['syn_pincer', 40], ['syn_blood_rite', 40], ['s_rite', 4]] },
  { id: 's_k_flow', name: 'Ohne Atempause', row: 6, col: 1, kind: 'keystone', requires: ['s_k_verdict'], text: 'Jeder kritische Treffer verkürzt alle laufenden Abklingzeiten um {0} s, höchstens fünfmal je Sekunde.', fx: [['s_flow', 0.2]] },
]);

spec('shade', { id: 's_gift', name: 'Gift', desc: 'Du vergiftest Gegner, sodass sie immer weiter Schaden erleiden.' }, [
  { id: 's_g_brew', name: 'Bitterer Sud', row: 0, col: 0, kind: 'passive', max: 3, text: '+{0} % Giftschaden.', fx: [['el_poison', 6]] },
  { id: 's_g_fester', name: 'Schwärende Wunden', row: 0, col: 2, kind: 'passive', max: 3, text: 'Gift verursacht {0} % mehr Schaden über Zeit.', fx: [['pow_poison', 10]] },
  { id: 's_g_touch', name: 'Benetzte Klingen', row: 1, col: 0, kind: 'passive', max: 3, requires: ['s_g_brew'], text: 'Leichte Angriffe verursachen mit {0} % Chance 1 Stapel Gift für 5 s.', fx: [['s_touch', 25]] },
  { id: 's_g_leech', name: 'Zehrendes Gift', row: 1, col: 2, kind: 'passive', max: 3, requires: ['s_g_fester'], text: 'Direkte Treffer auf vergiftete Gegner heilen dich um {0} % des Schadens.', fx: [['s_leech', 2]] },
  { id: 's_g_fan', name: 'Voller Gürtel', row: 2, col: 0, kind: 'upgrade', max: 2, requires: ['s_g_touch'], text: 'Giftfächer wirft {0} zusätzliche Dolche.', fx: [['s_fan_more', 2]] },
  { id: 's_g_spread', name: 'Ansteckung', row: 2, col: 2, kind: 'upgrade', max: 2, requires: ['s_g_leech'], text: 'Tötest du einen vergifteten Gegner, springen {0} % seiner Giftstapel für 6 s auf alle Gegner im Umkreis von 5 m über.', fx: [['s_spread', 35]] },
  { id: 's_g_blades', name: 'Natternzähne', row: 3, col: 0, kind: 'alternate', requires: ['s_g_fan'], text: 'Todesklingen verursachen Giftschaden und mit jedem Hieb 1 Stapel Gift für 6 s. Dafür verursachen sie keine Blutung mehr.', fx: [['s_venomblades', 1]] },
  { id: 's_g_snare', name: 'Giftige Dornen', row: 4, col: 2, kind: 'upgrade', max: 2, requires: ['s_g_spread'], text: 'Schattenfalle verursacht zusätzlich {0} Stapel Gift für 6 s. Ihre Abklingzeit ist {1} % kürzer.', fx: [['s_snare_poison', 2], ['cd_shadow_snare', 10]] },
  { id: 's_g_spark', name: 'Zündfunke', row: 5, col: 0, kind: 'synergy', requires: ['s_g_blades'], text: 'Toxische Explosion wirkt {0} % stärker. Das Ziel erhält danach {1} neue Stapel Gift für 6 s.', fx: [['syn_toxic_blast', 40], ['s_spark', 3]] },
  { id: 's_g_plague', name: 'Pesthauch', row: 6, col: 1, kind: 'keystone', requires: ['s_g_blades'], text: 'Erreicht dein Gift 8 Stapel, bricht es aus. Das Ziel erleidet 300 % Giftschaden, alle anderen im Umkreis von 3 m erleiden 100 %. Danach beginnt das Stapeln von vorn. Vergiftete Gegner verursachen {0} % weniger Schaden an dir.', fx: [['s_plague', 15]] },
]);

spec('shade', { id: 's_nebel', name: 'Nebel', desc: 'Du weichst besser aus, täuschst Gegner und verursachst Schattenschaden.' }, [
  { id: 's_n_feet', name: 'Leise Sohlen', row: 0, col: 0, kind: 'passive', max: 3, text: '+{0} % Lauftempo, +{1} % Ausdauerregeneration.', fx: [['st_move', 3], ['st_stamina_regen', 5]] },
  { id: 's_n_breath', name: 'Leichter Atem', row: 0, col: 2, kind: 'passive', max: 3, text: 'Ausweichen kostet {0} % weniger Ausdauer.', fx: [['dodge_cost', 8]] },
  { id: 's_n_veil', name: 'Dunkle Haut', row: 1, col: 0, kind: 'passive', max: 3, requires: ['s_n_feet'], text: '+{0} % Schattenschaden. Du erleidest {1} % weniger Schaden.', fx: [['el_shadow', 5], ['dmg_taken', 3]] },
  { id: 's_n_instinct', name: 'Im letzten Augenblick', row: 1, col: 2, kind: 'upgrade', max: 2, requires: ['s_n_breath'], text: 'Weichst du im letzten Moment aus, verursachst du {0} s lang 30 % mehr Schaden.', fx: [['s_instinct', 2]] },
  { id: 's_n_linger', name: 'Zäher Nebel', row: 2, col: 0, kind: 'upgrade', max: 2, requires: ['s_n_veil'], text: 'Unsichtbarkeit, Eile und Nebelbank von Nebeltritt halten {0} s länger.', fx: [['s_mist_dur', 1]] },
  { id: 's_n_hunt', name: 'Weiter, nur weiter', row: 2, col: 2, kind: 'upgrade', max: 2, requires: ['s_n_instinct'], text: 'Tötest du einen Gegner, verkürzt sich die Abklingzeit von Schattenstoß um {0} s und du erhältst {1} Energie.', fx: [['s_kill_step', 2], ['s_kill_energy', 4]] },
  { id: 's_n_image', name: 'Falsches Gesicht', row: 3, col: 0, kind: 'alternate', requires: ['s_n_linger'], text: 'Nebeltritt lässt ein Schattenbild zurück, das 5 s lang kämpft. Es zieht deine Verfolger auf sich und fordert Gegner im Umkreis von 5 m für 2 s heraus.', fx: [['s_image', 1]] },
  { id: 's_n_twice', name: 'Doppelschritt', row: 4, col: 2, kind: 'alternate', requires: ['s_n_hunt'], text: 'Schattenstoß hat zwei Ladungen, die nacheinander nachladen.', fx: [['s_charges', 1]] },
  { id: 's_n_reap', name: 'Schwarze Ernte', row: 5, col: 0, kind: 'synergy', requires: ['s_n_image'], text: 'Schattenbrand und Nebelernte wirken {0} % stärker. Bist du an einer davon beteiligt, verkürzt sich die Abklingzeit von Nebeltritt um {2} s.', fx: [['syn_shadowburn', 40], ['syn_mist_reaping', 40], ['s_mist_rush', 3]] },
  { id: 's_n_ambush', name: 'Aus dem Nichts', row: 6, col: 1, kind: 'keystone', requires: ['s_n_twice'], text: 'Nach dem Ausweichen trifft dein nächster Angriff innerhalb von {0} s sicher kritisch. Höchstens alle 4 s.', fx: [['s_ambush', 3]] },
]);
