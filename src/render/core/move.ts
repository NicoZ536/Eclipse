/**
 * Bewegung der Welt im Vertexschritt. Jeder Punkt trägt Art, Ausschlag, Phase und einen Zusatzwert (Attribut aMove, 4 Byte); die Grafikkarte rechnet
 * daraus die Lage. Kein eigener Zeichenaufruf, keine Arbeit auf dem Hauptfaden. Die Phase hängt zusätzlich am Standort, Nachbarn laufen daher nie im Gleichtakt.
 * Zwischengespeicherte Schatten kennen keine Bewegung: Ausschläge klein halten und an der Befestigung auf 0 auslaufen lassen.
 */
export const MOVE = {
  /** züngeln, strecken und stauchen im Takt des Feuerscheins (Lichtkarte) */ flame: 1, /** Tuch oder Ranke: Welle läuft zum freien Ende, Richtung `d`. Weht nach vorn (bis 1,5 a) und kaum zurück, damit nichts in die Wand dahinter schlägt */ cloth: 2, /** Plane: hebt und senkt sich, Wellen laufen darüber */ canopy: 3,
  /** starr pendeln; `a` = Abstand zum Aufhängepunkt mal Winkel */ hang: 4, /** schweben */ hover: 5, /** um eine senkrechte Achse durch `at` drehen, `a` = Schweben dabei */ turn: 6, /** in der x/y-Ebene um `at` drehen */ whirl: 7,
  /** Rauchschwaden, siehe Kit.smoke; `a` halbe Strichbreite, `d` Steighöhe bis 4 m */ smoke: 8, /** aufsteigende Funken, Kit.sparks */ spark: 9, /** dasselbe langsam: Sporen, Staub */ spore: 10, /** Licht wandert, die Form bleibt */ shine: 11,
} as const;
export type MoveKind = keyof typeof MOVE;
type Fn = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => number;
export interface Move {
  kind: MoveKind; /** Ausschlag in Metern, höchstens 1; bei shine Stärke */ a?: number | Fn; /** Phase in Umläufen */ ph?: number | Fn;
  /** cloth: Drehung der Auslenkung um y (0 = +z) · turn/whirl: Umlauf in rad/s, höchstens ±2 · smoke/spark/spore: Steighöhe bis 4 m · sonst Tempo 0..2 */ d?: number | Fn;
  /** Drehachse: [x, z] bei turn, [x, y] bei whirl */ at?: [number, number];
}
const TAU = Math.PI * 2, clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** Flamme mit Fuß y, Höhe h: Fuß fest, die Spitze züngelt am weitesten */
export const lick = (y: number, h: number, a: number, ph: number, d = 1): Move => ({ kind: 'flame', a: (_, py) => Math.min(a, 0.15) * clamp01((py - y) / h) ** 1.4, ph, d });
/** Pendel, aufgehängt in Höhe y; angle = Ausschlag im Bogenmaß */
export const swing = (y: number, angle: number, ph: number, d = 1): Move => ({ kind: 'hang', a: (_, py) => Math.max(0, y - py) * angle, ph, d });
/** Seil oder Kette zwischen zwei festen Punkten: zittert in der Mitte */
export const taut = (p: readonly number[], q: readonly number[], a = 0.03, ph = p[0]! * 0.37 + p[2]! * 0.61): Move => { const e = [0, 1, 2].map((i) => q[i]! - p[i]!), l = e[0]! ** 2 + e[1]! ** 2 + e[2]! ** 2 || 1; return { kind: 'hang', a: (x, y, z) => a * Math.sin(Math.PI * clamp01(((x - p[0]!) * e[0]! + (y - p[1]!) * e[1]! + (z - p[2]!) * e[2]!) / l)), ph, d: 1.5 }; };
/** Tuch, oben in Höhe y befestigt, h lang, Blick nach yaw */
export const flutter = (y: number, h: number, yaw: number, ph: number, a = Math.min(0.13, 0.02 + h * 0.05)): Move => ({ kind: 'cloth', a: (_, py) => a * clamp01((y - py) / h) ** 1.3, ph, d: yaw });
/** Glanz wandert über Wasser und Metall */
export const glint = (a = 0.35, d = 0.6): Move => ({ kind: 'shine', a, d, ph: (x, y, z) => x * 0.7 + z * 0.45 + y * 0.3 });
/** Licht läuft von der Mitte nach außen: Lava, Bodenrisse, Wasserringe */
export const spread = (a = 0.45, d = 0.8, x0 = 0, z0 = 0, k = 0.55): Move => ({ kind: 'shine', a, d, ph: (x, _, z) => Math.hypot(x - x0, z - z0) * k });
/** Licht steigt durch Zeichen und Adern */
export const rise = (a = 0.5, d = 0.7, k = 0.5, ph = 0): Move => ({ kind: 'shine', a, d, ph: (x, y) => y * k + x * 0.12 + ph });
const wrap = (x: number) => x - Math.floor(x), unit = clamp01, num = (v: number | Fn | undefined, d: number, q: Parameters<Fn>) => (v === undefined ? d : typeof v === 'number' ? v : v(...q));
/** Vier Werte 0..1 für das Attribut */
export function packMove(m: Move, ...q: Parameters<Fn>): [number, number, number, number] {
  const k = MOVE[m.kind], d = num(m.d, k === 2 ? 0 : k >= 8 && k <= 10 ? 1.2 : 1, q); return [k / 255, Math.sqrt(unit(num(m.a, k === 6 || k === 7 ? 0 : 0.05, q))), wrap(num(m.ph, 0, q)), k === 2 ? wrap(d / TAU) : k === 6 || k === 7 ? unit(0.5 + d / 4) : k >= 8 && k <= 10 ? unit(d / 4) : unit(d / 2)];
}
/** Zusatzwert nach einer Drehung des Modells um y */
export const turnMove = (kind: number, w: number, rot: number) => (Math.round(kind * 255) === MOVE.cloth ? wrap(w + rot / TAU) : w);
/** Eckversatz statt Mustermaß in aUv: [x, z] bzw. [x, y] zur Achse; Teilchen und Rauch bringen ihn selbst mit */
export const pivotOf = (m: Move, x: number, y: number, z: number): [number, number] | null => (m.at && (m.kind === 'turn' || m.kind === 'whirl') ? [x - m.at[0], (m.kind === 'turn' ? z : y) - m.at[1]] : null);

/**
 * moveVert(p, n, A, M, uv): Weltlage p und Normale n auslenken. A = Standort, M = Drehung und Maßstab des Modells, uv = Attribut aUv.
 * moveShine(A) = Stärke und Welle 0..1 der wandernden Lichter. uMotion = 1, bei verringerter Bewegung kleiner. Der Feuertakt gleicht worldLight in world.ts.
 */
export const MOVE_GLSL = /* glsl */`
attribute vec4 aMove; uniform float uMotion; uniform vec3 uClear;
void moveVert(inout vec3 p,inout vec3 n,vec3 A,mat3 M,vec2 uv){
 int k=int(aMove.x*255.+.5); float t=uTime,a=aMove.y*aMove.y*length(M[1])*uMotion,w=aMove.w,ph=aMove.z*6.2832+A.x*1.7+A.z*2.3,g=.5+.5*sin(t*.7-A.x*.17-A.z*.11+1.3*sin(t*.23+A.z*.04)),W=min(uMood.w,1.6);
 if(k==1){ float T=t*w*2.,b=.1*sin(t*11.+A.x*.21)+.08*sin(t*17.3+A.z*.17); float y=p.y;
  p.x+=a*(.62*sin(T*7.1-y*5.2+ph)+.38*sin(T*12.3-y*9.1+ph*2.3)); p.z+=a*(.62*sin(T*6.3-y*4.7+ph*1.7+1.)+.38*sin(T*11.1-y*8.3+ph*.7)); p.y+=a*(sin(T*8.7+ph*3.1)+.45*sin(T*14.9+ph)-b*10.*w); }
 else if(k==2){ float y=w*6.2832; vec3 d=normalize((M*vec3(sin(y),0.,cos(y)))*vec3(1.,0.,1.)); float u=dot(p.xz,vec2(d.z,-d.x)),q=t*3.1+ph+p.y*2.4-u*1.7,r=t*5.3+ph*1.7+p.y*4.9+u*3.1; a*=W*(.5+.5*g);
  p+=d*a*(.5*sin(q)+.2*sin(r)+.55*g+.25); float cq=.5*cos(q),cr=.2*cos(r),du=a*(3.1*cr-1.7*cq); n=normalize(n-dot(n,d)*vec3(d.z*du,a*(2.4*cq+4.9*cr),-d.x*du)); }
 else if(k==3){ float q=t*1.9+ph-p.x*1.9-p.z*1.3,r=t*3.7+ph*1.3+p.x*2.7-p.z*3.3; a*=W*(.45+.55*g); p.y+=a*(.6*sin(q)+.25*sin(r)+.35*g); float cq=.6*cos(q),cr=.25*cos(r); n=normalize(n-n.y*a*vec3(2.7*cr-1.9*cq,0.,-1.3*cq-3.3*cr)); }
 else if(k==4){ float T=t*w*2.; a*=W*(.45+.55*g); p.xz+=a*vec2(.75*sin(T*1.9+ph)+.35*sin(T*1.23+ph*2.1),.6*cos(T*1.63+ph*1.3)); }
 else if(k==5){ float T=t*w*2.; p+=a*vec3(.3*sin(T*.7+ph*1.9),sin(T*1.1+ph),.3*cos(T*.6+ph*.7)); }
 else if(k==6||k==7){ float o=(w-.5)*4.*t*uMotion,c=cos(o),s=sin(o); if(k==6){ vec3 q=M*vec3(uv.x,0.,uv.y); p+=vec3(q.x*c+q.z*s-q.x,0.,q.z*c-q.x*s-q.z); n=vec3(n.x*c+n.z*s,n.y,n.z*c-n.x*s); } else p+=M*vec3(uv.x*c-uv.y*s-uv.x,uv.x*s+uv.y*c-uv.y,0.); p.y+=a*sin(t*.9+ph); }
 else if(k<11){ vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]); n=vec3(0.,1.,0.);

  /* Schwade: ein geschwungener Strich, uv.x = Seite -1..1, uv.y = Lage 0..1 entlang. Die Spitze eilt voraus, das Ende holt oben auf: Er quillt aus der Öffnung, zieht sich lang und läuft dünn aus */
  if(k==8){ float L=length(M[1]),h=max(w*4.*L,.2),q=fract(t*.42*uMotion/h+aMove.z+fract(A.x*.27+A.z*.37)),r=1.-q,y=mix(q*sqrt(q),1.-r*r,uv.y),e=A.x*1.7+A.z*2.3+aMove.z*2.6,m=h*(.02+.11*y),v=t*uMotion;
   p.y+=h*y; p.xz+=m*vec2(sin(y*8.-v*1.3+e),cos(y*6.3-v+e*1.3))+h*y*y*vec2(.13,-.08)*(.5+.9*g)*W; p+=R*uv.x*aMove.y*aMove.y*L*pow(4.*uv.y*(1.-uv.y),.75)*(.45+.9*q)*(1.-q*q*q)*(1.-uClear.z); } // in der Nahaufnahme zöge er angeschnitten durchs Bild
  else { vec3 U=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); float q=t*uMotion*(k==9?.42+.3*fract(aMove.z*7.3):.13)+ph*.61,i=floor(q),z,e=i*2.4+ph; q-=i; p.y+=w*4.*q*(1.3-.3*q); p.xz+=a*q*vec2(sin(e+q*5.),cos(e*1.3+q*4.))+vec2(.5,-.3)*q*q*w*g*W*uMotion; z=smoothstep(0.,.06,q)*(1.-q*q*q*q); p+=(R*uv.x+U*uv.y)*z; } } }
vec2 moveShine(vec3 A){ float s=.5+.5*sin(uTime*aMove.w*4.2-aMove.z*6.2832+A.x*1.7+A.z*2.3); s*=s; return vec2(aMove.y*aMove.y*mix(.3,1.,uMotion),s*s); }
`;
