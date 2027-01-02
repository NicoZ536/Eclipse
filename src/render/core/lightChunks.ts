/**
 * Lampen und Schatten im Shader von Three.js, gleiches Ergebnis mit weniger Arbeit je Bildpunkt. Gilt für Welt und Figuren und muss geladen sein, bevor der erste Stoff übersetzt wird:
 * - Der weiche Schattenrand tastet fünf Punkte einer Scheibe ab, je Bildpunkt gedreht. Statt zehnmal Sinus und Kosinus genügt ein Winkelpaar für fünf feste Punkte; der Radius steckt schon in der Drehung.
 *   Den fünften liest nur, wer am Schattenrand liegt.
 * - Vom Mond abgewandte Flächen bekommen ohnehin kein Licht: kein Blick in die Schattenkarte.
 * - Punktlichter ohne Leuchtkraft oder außer Reichweite entfallen (der Vorrat in lights.ts ist selten ausgelastet, Effektlichter reichen nur wenige Meter).
 *   Dunkle entfallen vor jeder Rechnung: Das gilt für alle Bildpunkte gleich, der Zweig kostet also nichts.
 *   Das übliche quadratische Abklingen braucht weder Potenz noch Wurzel.
 * - Was ein Eckpunkt den Bildpunkten mitgibt, legt ein kachelnder Grafikchip für jede Ecke im Speicher ab und liest es für jedes Dreieck zurück. Darum geht nichts Festes mit: Die Schattenlage braucht drei Zahlen, der
 *   Schattendurchgang gar keine. Dort zählt nur die Tiefe, ein Farbbild hat er nicht (shadowPass.ts).
 * Ändert Three.js einen dieser Bausteine, bricht `swap` mit einer Meldung ab.
 */
import * as THREE from 'three';

const GOLDEN = 2.399963229728653, TAP = Array.from({ length: 5 }, (_, i) => { const r = Math.sqrt((i + 0.5) / 5), a = i * GOLDEN; return `vec2( ${(Math.cos(a) * r).toFixed(9)}, ${(Math.sin(a) * r).toFixed(9)} )`; });
function swap(chunk: 'shadowmap_pars_fragment' | 'shadowmap_pars_vertex' | 'shadowmap_vertex' | 'lights_fragment_begin', from: RegExp | string, to: string | ((m: string, i: string) => string)) {
  const old = THREE.ShaderChunk[chunk], s = old.replace(from, to as string); if (s === old) throw new Error(`Baustein ${chunk} hat sich geändert`); THREE.ShaderChunk[chunk] = s;
}
swap('shadowmap_pars_fragment', /float phi = interleavedGradientNoise\( gl_FragCoord\.xy \) \* PI2;/g, '$& vec2 dial = vec2( cos( phi ), sin( phi ) ); mat2 turn = mat2( dial * radius, vec2( - dial.y, dial.x ) * radius );');
swap('shadowmap_pars_fragment', /vogelDiskSample\( (\d), 5, phi \) \* radius/g, (_, i) => `turn * ${TAP[+i]}`);
// Der zweite Punkt liegt zwischen den übrigen vier. Sehen die alle Licht oder alle Schatten, sieht er dasselbe: Gelesen wird er nur am Schattenrand, auf allen anderen Flächen sind es vier Zugriffe statt fünf. Ausdrücklich ohne Verkleinerungsstufe, denn er steht in einem Zweig
swap('shadowmap_pars_fragment', /shadow = \(\s*(texture\( shadowMap, [^;]*?\) \)) \+\s*texture\( shadowMap, vec3\( shadowCoord\.xy \+ (turn \* vec2\([^)]*\)), shadowCoord\.z \) \) \+([^;]*?)\) \* 0\.2;/g, 'shadow = $1; vec2 between = $2; shadow +=$3; shadow = shadow > 0.0 && shadow < 4.0 ? ( shadow + textureLod( shadowMap, vec3( shadowCoord.xy + between, shadowCoord.z ), 0.0 ) ) * 0.2 : shadow * 0.25;');
swap('lights_fragment_begin', /getPointLightInfo\( pointLight, geometryPosition, directLight \);/, `if ( max( pointLight.color.r, max( pointLight.color.g, pointLight.color.b ) ) > 0.0 ) { vec3 toLight = pointLight.position - geometryPosition; float dist2 = dot( toLight, toLight ), far = pointLight.distance > 0.0 ? dist2 / ( pointLight.distance * pointLight.distance ) : 0.0;
		if ( far < 1.0 && pointLight.color.r + pointLight.color.g + pointLight.color.b > 0.0 ) {

		directLight.direction = toLight * inversesqrt( dist2 ); directLight.visible = true;
		directLight.color = pointLight.color * ( pow2( 1.0 - far * far ) / max( pointLight.decay == 2.0 ? dist2 : pow( dist2, 0.5 * pointLight.decay ), 0.01 ) );`);
swap('lights_fragment_begin', /\( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap/, '( directLight.visible && receiveShadow && dot( geometryNormal, directLight.direction ) > 0.0 ) ? getShadow( directionalShadowMap');
swap('lights_fragment_begin', /vDirectionalShadowCoord\[ i \] \)/, 'vec4( vDirectionalShadowCoord[ i ].xyz, 1.0 ) )'); // das Mondlicht fällt parallel: w ist immer 1, die Division entfällt
for (const part of ['shadowmap_pars_vertex', 'shadowmap_pars_fragment'] as const) swap(part, 'varying vec4 vDirectionalShadowCoord', 'varying vec3 vDirectionalShadowCoord');
swap('shadowmap_vertex', 'directionalShadowMatrix[ i ] * shadowWorldPosition;', '( directionalShadowMatrix[ i ] * shadowWorldPosition ).xyz;');
/** Nur die Tiefe. Ausschneiden (Blätter, Fotos) bleibt möglich */
{
  const { depth } = THREE.ShaderLib, cut = (text: string, from: RegExp, to = '') => { const s = text.replace(from, to); if (s === text) throw new Error('Shader `depth` hat sich geändert'); return s; }, HIGH = /varying vec2 vHighPrecisionZW;/;
  depth.vertexShader = cut(cut(depth.vertexShader, HIGH), /vHighPrecisionZW = gl_Position\.zw;/); depth.fragmentShader = cut(cut(depth.fragmentShader, HIGH), /#ifdef USE_REVERSED_DEPTH_BUFFER[^]*(?=\}\s*$)/, 'gl_FragColor = vec4( 1.0 );\n');
}
swap('lights_fragment_begin', /(for \( int i = 0; i < NUM_POINT_LIGHTS;[^]*?RE_Direct\([^;]*;)/, '$1\n\n\t\t} }');
