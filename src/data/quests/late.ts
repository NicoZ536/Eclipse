/**
 * Auftragsarten und Abläufe, die nur die Wüste und das Nebelmeer kennen. Der Titel lädt sie nicht: Der Kartenbau (sim/world/generator) bringt sie mit, weil er ihre Dinge aufstellt, und im Lauf
 * kommen sie mit den Höhepunkten (./moments). Beides ist da, bevor die Welt eines Auftrags entsteht (`chartReady` in app/charts).
 */
import './light';
import './pilot';
import './beats/relay';
import './beats/shade';
import './beats/fog';
import './beats/tilt';
