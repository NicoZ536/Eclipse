/**
 * Auftragsarten und Abläufe, die nur die Wüste, die Unterstadt oder das Land im Morgen kennt. Der Titel lädt sie nicht: Der Kartenbau (sim/world/generator) bringt sie mit, weil er ihre Dinge aufstellt, und im Lauf
 * kommen sie mit den Höhepunkten (./moments). Beides ist da, bevor die Welt eines Auftrags entsteht (`chartReady` in app/charts).
 */
import './light';
import './beats/relay';
import './beats/shade';
import './bell';
import './beats/hush';
import './beats/rush';
import './dawn';
import './beats/daybreak';
import './beats/lull';
import '../events/morning'; // Ereignisse im Land im Morgen: gibt es nur dort
