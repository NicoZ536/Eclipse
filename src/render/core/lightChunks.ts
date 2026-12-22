/**
 * Lampen und Schatten im Shader von Three.js, gleiches Ergebnis mit weniger Arbeit je Bildpunkt. Gilt für Welt und Figuren:
 * - Der weiche Schattenrand tastet fünf Punkte einer Scheibe ab, je Bildpunkt gedreht. Statt zehnmal Sinus und Kosinus genügt eine Drehung fester Punkte.
 * - Vom Mond abgewandte Flächen bekommen ohnehin kein Licht: kein Blick in die Schattenkarte.
 * - Ruhende Punktlichter des festen Vorrats (lights.ts) sind schwarz und werden übersprungen.
 */
import * as THREE from 'three';

const chunk = THREE.ShaderChunk as Record<'shadowmap_pars_fragment' | 'lights_fragment_begin' | 'lights_pars_begin', string>;
function swap(name: keyof typeof chunk, from: string | RegExp, to: string) { const old = chunk[name], next = old.replace(from, () => to); if (next === old) throw new Error(`Licht-Shader: Three.js ist in ${name} anders als erwartet`); chunk[name] = next; }
const TAPS = [0, 1, 2, 3, 4], disk = TAPS.map((i) => { const r = Math.sqrt((i + 0.5) / 5), a = i * 2.399963229728653; return `vec2(${(Math.cos(a) * r).toFixed(8)},${(Math.sin(a) * r).toFixed(8)})`; });
const BOTH = /float phi = interleavedGradientNoise\( gl_FragCoord\.xy \) \* PI2;\s+shadow = \([^;]+?texture\( shadowMap, vec3\( shadowCoord\.xy[^;]+?\) \* 0\.2;/;
swap('shadowmap_pars_fragment', BOTH, `float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2, co = cos( phi ), si = sin( phi ); mat2 turn = mat2( co, si, - si, co );
				#define SHADOW_TAP( p ) texture( shadowMap, vec3( shadowCoord.xy + turn * p * radius, shadowCoord.z ) )
				shadow = ( ${disk.map((p) => `SHADOW_TAP( ${p} )`).join(' + ')} ) * 0.2;`);
swap('lights_fragment_begin', 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]', 'directLight.color *= ( directLight.visible && receiveShadow && dot( geometryNormal, directLight.direction ) > 0.0 ) ? getShadow( directionalShadowMap[ i ]');
swap('lights_fragment_begin', /getPointLightInfo\( pointLight, geometryPosition, directLight \);/, 'if ( pointLight.color != vec3( 0.0 ) ) {\n\t\tgetPointLightInfo( pointLight, geometryPosition, directLight );');
swap('lights_fragment_begin', /(?<=getPointShadow[^;]+;\s+#endif\s+)RE_Direct\(([^;]+)\);/, 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );\n\t\t}');
swap('lights_pars_begin', 'pow( lightDistance, decayExponent )', '( decayExponent == 2.0 ? lightDistance * lightDistance : pow( lightDistance, decayExponent ) )');
