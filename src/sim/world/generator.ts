/** Der ganze Kartenbau am Stück, mit allen Gebieten: für Spielserver, Tests und Entwicklung. Die gebaute Seite lädt den Kern und je Karte nur ihre Teile (./builder, app/maps). */
import './gen/parts/all';
export { bareLevel, finish, generateLevel } from './builder';
