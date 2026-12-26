/**
 * Alle Abläufe und die Auftragsarten, die nur ein Gebiet kennt: Wüste, Nebelmeer, Unterstadt, Land im Morgen. Der Titel lädt sie nicht: Der Kartenbau (sim/world/generator) bringt sie mit, weil er ihre Dinge aufstellt, und im Lauf
 * kommen sie mit den Höhepunkten (./moments) oder, ohne Auftrag wie auf der Kette ohne Ende, mit den späteren Ereignissen. Beides ist da, bevor eine Welt entsteht (`chartReady` in app/charts).
 */
import './beats';
import './light';
import './pilot';
import './beats/relay';
import './beats/shade';
import './beats/fog';
import './beats/tilt';
import './bell';
import './beats/hush';
import './beats/rush';
import './dawn';
import './beats/daybreak';
import './beats/lull';
