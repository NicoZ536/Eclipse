/** Talentbäume des Wächters. */
import { spec } from './build';

spec('guardian', { id: 'g_bollwerk', name: 'Bollwerk', desc: 'Du hältst mehr aus und schützt deine Gefährten, mit Rüstung, Paraden und Schutzfeldern.' }, [
  { id: 'g_bw_plate', name: 'Geschmiedete Haut', row: 0, col: 0, kind: 'passive', max: 3, text: '+{0} % Rüstung.', fx: [['st_armor', 6]] },
  { id: 'g_bw_vigor', name: 'Zähes Blut', row: 0, col: 2, kind: 'passive', max: 3, text: '+{0} % Leben.', fx: [['st_hp', 4]] },
  { id: 'g_bw_parry', name: 'Wacher Blick', row: 1, col: 0, kind: 'passive', max: 3, requires: ['g_bw_plate'], text: 'Das Zeitfenster zum Parieren ist {0} % länger. Die Ausdauerkosten beim Blocken sinken um die Hälfte dieses Werts. Paraden heilen dich um weitere {1} % deines Lebens.', fx: [['parry_window', 10], ['g_parry_heal', 1]] },
  { id: 'g_bw_will', name: 'Eherner Wille', row: 1, col: 2, kind: 'upgrade', max: 2, requires: ['g_bw_vigor'], text: 'Unerschütterlich hält {1} s länger, und sein Schild steigt um {0} % deines maximalen Lebens. Solange du unerschütterlich bist, auch in deinem Bollwerk, verursachst du {2} % mehr Schaden.', fx: [['g_uny_shield', 4], ['g_uny_dur', 0.5], ['g_uny_might', 10]] },
  { id: 'g_bw_banner', name: 'Weite Wacht', row: 2, col: 1, kind: 'upgrade', max: 2, requires: ['g_bw_parry'], text: 'Banner der Wacht: +{0} % Radius. Verbündete darin erleiden weitere {1} % weniger Schaden.', fx: [['area_warding_banner', 12], ['g_banner_ward', 5]] },
  { id: 'g_bw_thorns', name: 'Dornenwall', row: 3, col: 0, kind: 'passive', max: 2, requires: ['g_bw_parry'], text: 'Wer dich aus höchstens 4 m Entfernung verletzt, erleidet {0} % Schaden. Höchstens alle 0,5 s.', fx: [['g_thorns', 30]] },
  { id: 'g_bw_share', name: 'Geteilter Schutz', row: 3, col: 2, kind: 'upgrade', max: 2, requires: ['g_bw_will'], text: 'Unerschütterlich schützt auch den nächsten Gefährten im Umkreis von 10 m. Er erhält {0} % deines Schilds.', fx: [['g_uny_share', 35]] },
  { id: 'g_bw_standard', name: 'Getragene Standarte', row: 4, col: 0, kind: 'alternate', requires: ['g_bw_banner'], text: 'Du trägst das Banner der Wacht auf dem Rücken. Sein Schutzfeld folgt dir, ist aber 25 % kleiner. Statt Ausdauer erhalten Verbündete darin 1 % Leben je Sekunde.', fx: [['g_banner_carried', 1]] },
  { id: 'g_bw_wave', name: 'Schildwelle', row: 5, col: 1, kind: 'synergy', requires: ['g_bw_banner'], text: 'Bollwerk-Aufladung wirkt {0} % stärker. Stellst du Banner oder Bollwerk auf, erhalten Helden darin 6 s lang einen Schild in Höhe von {1} % ihres maximalen Lebens.', fx: [['syn_charged_bulwark', 50], ['g_ward_shield', 8]] },
  { id: 'g_bw_stand', name: 'Letzter Stand', row: 6, col: 1, kind: 'keystone', requires: ['g_bw_wave'], text: 'Du überlebst tödlichen Schaden mit 1 Lebenspunkt und bist danach 3 s lang unverwundbar. Höchstens alle {0} s.', fx: [['g_last_stand', 120]] },
]);

spec('guardian', { id: 'g_zorn', name: 'Zorn', desc: 'Du schlägst härter zu, mit schweren Treffern, Feuer und mehr Schaden an verletzten Gegnern.' }, [
  { id: 'g_zo_grudge', name: 'Schwelender Groll', row: 0, col: 0, kind: 'passive', max: 3, text: '+{0} % Kraft.', fx: [['st_power', 3]] },
  { id: 'g_zo_verdict', name: 'Scharfes Urteil', row: 0, col: 2, kind: 'passive', max: 3, text: '+{0} % kritische Trefferchance, +{1} % kritischer Schaden.', fx: [['st_crit', 2], ['st_critdmg', 5]] },
  { id: 'g_zo_weight', name: 'Wucht des Eides', row: 1, col: 0, kind: 'passive', max: 3, requires: ['g_zo_grudge'], text: 'Schwere Treffer verursachen {0} % mehr Schaden.', fx: [['dmg_heavy', 4]] },
  { id: 'g_zo_scar', name: 'Tiefe Narbe', row: 1, col: 2, kind: 'upgrade', max: 2, requires: ['g_zo_verdict'], text: 'Erdspalter: +{0} % Schaden, {1} % kürzere Abklingzeit.', fx: [['dmg_earthsplitter', 12], ['cd_earthsplitter', 8]] },
  { id: 'g_zo_toll', name: 'Blutzoll', row: 2, col: 1, kind: 'passive', max: 2, requires: ['g_zo_weight'], text: '+{0} % Schaden gegen Gegner unter 35 % Leben. Tötest du einen Gegner, heilt dich das um {1} % deines Lebens.', fx: [['dmg_low', 10], ['g_kill_heal', 1.5]] },
  { id: 'g_zo_crush', name: 'Zermalmender Stoß', row: 3, col: 0, kind: 'alternate', requires: ['g_zo_weight'], text: 'Schildstoß stößt nicht mehr zurück, verursacht dafür aber 375 % statt 250 % Schaden.', fx: [['g_bash_crush', 1]] },
  { id: 'g_zo_trail', name: 'Glutspur', row: 3, col: 2, kind: 'upgrade', max: 2, requires: ['g_zo_scar'], text: 'Eiserner Ansturm hinterlässt 3 s lang eine Feuerspur, die alle 0,5 s {0} % Feuerschaden verursacht.', fx: [['g_charge_fire', 15]] },
  { id: 'g_zo_endless', name: 'Endloser Zorn', row: 4, col: 1, kind: 'upgrade', max: 2, requires: ['g_zo_toll'], text: 'Zorn des Eides hält {1} s länger, und jede Schockwelle verursacht am Ziel zusätzlich {0} % Schaden.', fx: [['g_wrath_wave', 10], ['g_wrath_dur', 1]] },
  { id: 'g_zo_fracture', name: 'Sollbruchstelle', row: 5, col: 1, kind: 'synergy', requires: ['g_zo_toll'], text: 'Zerschmettern und Erdrutsch wirken {0} % stärker. Betäubte, festgesetzte und eingefrorene Gegner erleiden durch deine Angriffe {2} % mehr Schaden.', fx: [['syn_shatter', 40], ['syn_landslide', 40], ['g_dmg_controlled', 12]] },
  { id: 'g_zo_fury', name: 'Eid der Raserei', row: 6, col: 1, kind: 'keystone', requires: ['g_zo_fracture'], text: 'Landest du einen schweren Treffer, sind deine Angriffe 6 s lang {0} % stärker, bis zu fünfmal. Dafür hast du 20 % weniger Rüstung.', fx: [['g_fury', 5], ['st_armor', -20]] },
]);

spec('guardian', { id: 'g_beben', name: 'Erschütterung', desc: 'Du bringst Gegner ins Taumeln, betäubst sie und ziehst sie zusammen.' }, [
  { id: 'g_be_hand', name: 'Schwere Hand', row: 0, col: 0, kind: 'passive', max: 3, text: '+{0} % Haltungsschaden, +{1} % Schaden gegen taumelnde Gegner.', fx: [['poise_damage', 8], ['dmg_stagger', 5]] },
  { id: 'g_be_stance', name: 'Fester Stand', row: 0, col: 2, kind: 'passive', max: 3, text: '+{0} % eigene Haltung, +{1} % Leben.', fx: [['st_poise', 10], ['st_hp', 3]] },
  { id: 'g_be_echo', name: 'Dröhnender Schädel', row: 1, col: 0, kind: 'passive', max: 2, requires: ['g_be_hand'], text: 'Deine Betäubungen halten {0} % länger. Betäubte Gegner erleiden durch deine Angriffe {1} % mehr Schaden.', fx: [['dur_stun', 12], ['g_dmg_stunned', 6]] },
  { id: 'g_be_edge', name: 'Schildkante', row: 1, col: 2, kind: 'upgrade', max: 2, requires: ['g_be_stance'], text: 'Schildstoß: +{0} % Schaden, Betäubung {1} s länger.', fx: [['dmg_shield_bash', 20], ['g_bash_stun', 0.2]] },
  { id: 'g_be_after', name: 'Nachbeben', row: 2, col: 1, kind: 'alternate', requires: ['g_be_echo'], text: 'Erdspalter verursacht zunächst nur 320 % Schaden. Dafür bebt die Spalte nach 0,7 s und 1,4 s noch einmal und verursacht je 200 % Schaden.', fx: [['g_split_after', 1]] },
  { id: 'g_be_roar', name: 'Donnerruf', row: 3, col: 0, kind: 'upgrade', max: 2, requires: ['g_be_echo'], text: 'Herausforderung lässt den Boden beben und verursacht bei allen Gegnern im Umkreis {0} % Schaden und {1} Haltungsschaden.', fx: [['g_roar_dmg', 75], ['g_roar_poise', 20]] },
  { id: 'g_be_fall', name: 'Himmelssturz', row: 3, col: 2, kind: 'upgrade', max: 2, requires: ['g_be_edge'], text: 'Urteilssprung: +{0} % Schaden, +{1} % Radius.', fx: [['dmg_judgement_leap', 15], ['area_judgement_leap', 10]] },
  { id: 'g_be_well', name: 'Schwerkraft der Schuld', row: 4, col: 2, kind: 'alternate', requires: ['g_be_fall'], text: 'Urteilssprung zieht schon im Flug alle Gegner im Umkreis von 6 m zum Zielpunkt. Dafür verursacht der Aufschlag nur 500 % Schaden.', fx: [['g_leap_pull', 1]] },
  { id: 'g_be_maw', name: 'Hungrige Spalte', row: 5, col: 1, kind: 'synergy', requires: ['g_be_after'], text: 'Kollaps wirkt {0} % stärker. Erdspalter erzeugt 4 m vor dir für 2 s einen Sog mit 3 m Radius.', fx: [['syn_collapse', 40], ['g_split_pull', 1]] },
  { id: 'g_be_center', name: 'Epizentrum', row: 6, col: 1, kind: 'keystone', requires: ['g_be_maw'], text: 'Taumelt ein Gegner im Umkreis von 12 m, bebt unter ihm der Boden. Das verursacht {0} % Schaden im Umkreis von 4 m. Höchstens alle 1,5 s.', fx: [['g_epicenter', 150]] },
]);
