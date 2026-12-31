/**
 * Lampen und Schatten im Shader von Three.js, gleiches Ergebnis mit weniger Arbeit je Bildpunkt. Gilt für Welt und Figuren und muss geladen sein, bevor der erste Stoff übersetzt wird:
 * - Der weiche Schattenrand tastet fünf Punkte einer Scheibe ab, je Bildpunkt gedreht. Statt zehnmal Sinus und Kosinus genügt ein Winkelpaar für fünf feste Punkte; der Radius steckt schon in der Drehung.
 * - Vom Mond abgewandte Flächen bekommen ohnehin kein Licht: kein Blick in die Schattenkarte.
 * - Punktlichter ohne Leuchtkraft oder außer Reichweite entfallen (der Vorrat in lights.ts ist selten ausgelastet, Effektlichter reichen nur wenige Meter).
 *   Dunkle entfallen vor jeder Rechnung: Das gilt für alle Bildpunkte gleich, der Zweig kostet also nichts.
 *   Das übliche quadratische Abklingen braucht weder Potenz noch Wurzel.
 * Ändert Three.js einen dieser Bausteine, bricht `swap` mit einer Meldung ab.
 */
import * as THREE from 'three';

const GOLDEN = 2.399963229728653, TAP = Array.from({ length: 5 }, (_, i) => { const r = Math.sqrt((i + 0.5) / 5), a = i * GOLDEN; return `vec2( ${(Math.cos(a) * r).toFixed(9)}, ${(Math.sin(a) * r).toFixed(9)} )`; });
function swap(chunk: 'shadowmap_pars_fragment' | 'lights_fragment_begin', from: RegExp, to: string | ((m: string, i: string) => string)) {
  const old = THREE.ShaderChunk[chunk], s = old.replace(from, to as string); if (s === old) throw new Error(`Baustein ${chunk} hat sich geändert`); THREE.ShaderChunk[chunk] = s;
}
swap('shadowmap_pars_fragment', /float phi = interleavedGradientNoise\( gl_FragCoord\.xy \) \* PI2;/g, '$& vec2 dial = vec2( cos( phi ), sin( phi ) ); mat2 turn = mat2( dial * radius, vec2( - dial.y, dial.x ) * radius );');
swap('shadowmap_pars_fragment', /vogelDiskSample\( (\d), 5, phi \) \* radius/g, (_, i) => `turn * ${TAP[+i]}`);
swap('lights_fragment_begin', /getPointLightInfo\( pointLight, geometryPosition, directLight \);/, `if ( max( pointLight.color.r, max( pointLight.color.g, pointLight.color.b ) ) > 0.0 ) { vec3 toLight = pointLight.position - geometryPosition; float dist2 = dot( toLight, toLight ), far = pointLight.distance > 0.0 ? dist2 / ( pointLight.distance * pointLight.distance ) : 0.0;
		if ( far < 1.0 && pointLight.color.r + pointLight.color.g + pointLight.color.b > 0.0 ) {

		directLight.direction = toLight * inversesqrt( dist2 ); directLight.visible = true;
		directLight.color = pointLight.color * ( pow2( 1.0 - far * far ) / max( pointLight.decay == 2.0 ? dist2 : pow( dist2, 0.5 * pointLight.decay ), 0.01 ) );`);
swap('lights_fragment_begin', /\( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap/, '( directLight.visible && receiveShadow && dot( geometryNormal, directLight.direction ) > 0.0 ) ? getShadow( directionalShadowMap');
swap('lights_fragment_begin', /vDirectionalShadowCoord\[ i \] \)/, 'vec4( vDirectionalShadowCoord[ i ].xyz, 1.0 ) )'); // das Mondlicht fällt parallel: w ist immer 1, die Division entfällt
swap('lights_fragment_begin', /(for \( int i = 0; i < NUM_POINT_LIGHTS;[^]*?RE_Direct\([^;]*;)/, '$1\n\n\t\t} }');
