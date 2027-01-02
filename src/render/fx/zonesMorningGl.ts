/** Aussehen und Shader der hellen Plätze (gezeichnet in zonesMorning.ts). Ohne eigene Abhängigkeiten, denn zonesLooks, zonesGround und zonesUpright lesen von hier. */
import type { ZoneLook } from './zonesLooks';

export type MorningForm = 'pool' | 'beam';
/** Zuordnung für zonesLooks.ts */
export const MORNING_LOOKS: Record<'daylight_pool' | 'daylight_beam', ZoneLook> = {
  daylight_pool: { ground: 'day', pal: 'gold', morn: 'pool', calm: true, still: true, light: 5, fade: 0.6 }, daylight_beam: { ground: 'day', pal: 'gold', morn: 'beam', calm: true, still: true, light: 5, fade: 0.6 },
};
/** Bodenbild: aufgehelltes Papier, Lichtstriche in Richtung der Sonne, goldener Saum. Kreis mit Strahlenkranz, Rechteck mit dem Schatten der Fenstersprossen. */
export const MORNING_GROUND = /* glsl */`
void sDay(){
 bool win=int(vShp.x+.5)==2; float s_=sin(vPos.w),c_=cos(vPos.w); vec2 wp=vPos.xz+vec2(c_*vP.x+s_*vP.y,c_*vP.y-s_*vP.x); float n=nz(wp*.19),e=D_+.08+(n-.5)*.14,in_=inside(e),lit=1.; if(in_<=0.&&D_>.2) return;
 if(win){ float w=vShp.z*.5,v=vP.y/vShp.y,wide=.05+.1*v; lit=1.-.75*max(ln(vP.x,wide),ln(fract(vP.y*.25+.02)*4.-2.,wide)*step(vP.y,vShp.y-1.)); lit*=mix(1.,.62,smoothstep(.55,1.,v)); }
 lay(vec3(1.02,.94,.78),in_*.17*lit); /* sparsam: Mehr Zugabe überstrahlte alles Flache, Strohmatten und Käfigböden waren im Licht einfach weg */ L.rgb+=vec3(.1,.065,.0)*in_*lit*(win?1.:1.-.35*rr/R);
 float br=smoothstep(.42,.6,nz(vec2(wp.x*.045,wp.y*.31)+3.)); lay(vec3(1.32,1.16,.82),engLines(wp.y*.62+.25*n,.05+.2*br)*in_*lit*.42);
 lay(uInk,ln(D_+.01,.07)*.75); lay(vec3(1.3,.8,.2),ln(D_+.15,.095)); lay(vec3(1.5,1.24,.7),ln(D_+.15,.03));
 if(win) lay(vec3(1.3,.9,.34),ln(D_+.32,.02)*.9);
 else { float m=2.*floor(R*3.6),a=pol(C)*m,k=mod(floor(a+.5),2.),x=abs(fract(a+.5)-.5)/m*TAU*rr,l=.2+.34*k,q=clamp((-D_-.18)/l,0.,1.); lay(vec3(1.36,.94,.36),ln(x,.11*(1.-q))*step(.18,-D_)*step(-D_,.18+l)); } }
`;
/** Schräger Lichtstrahl von links oben: Bündel paralleler Striche, die nach oben auslaufen */
export const SHAFT_VERT = 'else if(k==12){ q=r; f=vec3(-.6428,.766,0.); }';
export const SHAFT_FRAG = /* glsl */`
void shaft(){ float x=vU.x*vSz.x*.5,y=vU.y,e=(1.-vU.x*vU.x)*smoothstep(0.,.14,y)*smoothstep(1.,.2,y),n=nz(vec2(x*.4+vSz.z*7.,y*.13-T*.006)); float a=e*(.09+.34*engLines(x*1.7+vSz.z*3.,.44*e*(.35+n)))*(.5+.9*n); L=vec4(vec3(1.2,1.,.66)*a,a*.3); }
`;
