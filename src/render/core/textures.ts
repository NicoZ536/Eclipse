import * as THREE from 'three';

/** Kachelbares Rauschen: alle Funktionen sind periodisch über p∈[0,1). */
const NOISE = /* glsl */`
precision highp float; varying vec2 vUv; uniform float uLayer; out vec4 o;
float h1(vec2 p){ p=fract(p*vec2(.1031,.11369)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.y*7.3); }
vec2 h2(vec2 p){ return vec2(h1(p+3.1),h1(p+71.7)); }
float pn(vec2 p,float per){ p*=per; vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); 
 return mix(mix(h1(mod(i,per)),h1(mod(i+vec2(1,0),per)),f.x),mix(h1(mod(i+vec2(0,1),per)),h1(mod(i+1.,per)),f.x),f.y); }
float pn2(vec2 p,vec2 per){ p*=per; vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); 
 return mix(mix(h1(mod(i,per)),h1(mod(i+vec2(1,0),per)),f.x),mix(h1(mod(i+vec2(0,1),per)),h1(mod(i+1.,per)),f.x),f.y); }
float fb(vec2 p,float per,int n){ float a=.5,s=0.,t=0.; for(int i=0;i<n;i++){ s+=a*pn(p+float(i)*.137,per); t+=a; a*=.5; per*=2.; } return s/t; }
/** x = Abstand zur Zellkante, y = Zellzufall, z = Abstand zum Punkt */
vec3 vor(vec2 p,float per,float j){ p*=per; vec2 i=floor(p),f=fract(p); float d=9.,d2=9.; vec2 id,mr;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),r=g+mix(vec2(.5),h2(mod(i+g,per)),j)-f; float l=dot(r,r); if(l<d){d=l;mr=r;id=mod(i+g,per);} }
 for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ vec2 g=vec2(x,y),r=g+mix(vec2(.5),h2(mod(i+g,per)),j)-f; if(dot(mr-r,mr-r)>1e-5)d2=min(d2,dot(.5*(mr+r),normalize(r-mr))); }
 return vec3(d2,h1(id+5.),sqrt(d)); }
`;
const DETAIL = NOISE + /* glsl */`
void main(){ vec2 p=vUv; float pits=smoothstep(.55,.85,fb(p,48.,3));
 float r=clamp(.5+(fb(p,10.,5)-.5)*1.5-pits*.35,0.,1.);
 vec2 w=p+vec2(fb(p,8.,3),fb(p+.4,8.,3))*.05; float cr=1.-smoothstep(0.,.045,vor(w,5.,1.).x); cr*=smoothstep(.42,.6,fb(p+.2,6.,2));
 float st=pn2(p+vec2(fb(p,5.,2)*.05,0.),vec2(46.,5.)); st=mix(st,pn2(p+.3,vec2(110.,9.)),.4); st=mix(st,pn2(p,vec2(18.,3.)),.3);
 o=vec4(r,cr,st,fb(p,4.,4)); }`;
const GROUND_GLSL = NOISE + /* glsl */`
/** gerundete Steine: Kuppelhöhe 0..1, y = Zufall */ vec2 peb(vec2 p,float per,float keep){ vec3 v=vor(p,per,.8); float r=mix(.2,.42,h1(vec2(v.y*91.,7.))); return vec2(sqrt(max(0.,1.-pow(v.z/r,2.)))*step(keep,v.y),v.y); }
vec2 H(vec2 p){ /* x Höhe/Ton, y Maske */ float n=fb(p,8.,5);
 if(uLayer<.5){ float s=0.; for(int k=0;k<3;k++){ float fk=float(k); vec2 q=p+fk*.31; float a=k==0?0.:1.; vec2 w=vec2(fb(q,10.,2),fb(q+.5,10.,2))*.09; vec2 e=q+w; s=max(s,(k==0?pn2(e,vec2(120.,26.)):k==1?pn2(e,vec2(30.,110.)):pn2(vec2(e.x+e.y,e.y),vec2(100.,30.)))*(.55+.6*pn(q,14.))); } return vec2(s*.75+n*.35,smoothstep(.62,.8,fb(p+.7,12.,3))); }
 if(uLayer<1.5){ vec2 w=p+n*.02; vec2 a=peb(w,20.,.72),b=peb(w+.37,44.,.6); float rut=.5+.5*sin((p.x+fb(p,4.,3)*.25)*6.2832*3.); float tr=fb(p+.2,16.,3); return vec2(clamp(.22+n*.5+(tr-.5)*.35+rut*.08+a.x*.34*(.6+.4*a.y)+b.x*.2,0.,1.),a.x*.45*step(.86,a.y)); }
 if(uLayer<2.5){ vec2 w=p+vec2(fb(p,12.,2),fb(p+.3,12.,2))*.018; vec3 v=vor(w,6.,.85); float e=smoothstep(.015,.075,v.x+(n-.5)*.05); float cr=1.-smoothstep(0.,.03,vor(w+.13,5.,1.).x); cr*=smoothstep(.5,.6,fb(p+.6,5.,2)); return vec2(e*(.45+v.y*.3+(n-.5)*.55-cr*.28),1.-e); }
 if(uLayer<3.5){ vec3 v=vor(p+n*.03,34.,1.); float s=smoothstep(.0,.3,v.x)*step(.8,v.y); float c=fb(p+.2,22.,3); return vec2(clamp(n*.7+c*.25+s*.35-.08,0.,1.),smoothstep(.55,.75,fb(p+.9,6.,3))); }
 if(uLayer<4.5){ float rp=.5+.5*sin((p.y+fb(p,5.,3)*.16)*6.2832*22.); vec2 a=peb(p+n*.02,14.,.74); vec2 b=peb(p+.3,34.,.8); return vec2(rp*.14+n*.55+a.x*.3+b.x*.16,a.x*.4); }
 if(uLayer<5.5){ float d=fb(p+vec2(fb(p,4.,3)*.12,0.),7.,5); float f=step(.86,pn(p,90.)); return vec2(d*.85+f*.12,smoothstep(.6,.75,fb(p+.35,9.,3))); }
 if(uLayer<6.5){ vec2 wp=(vec2(fb(p,5.,2),fb(p+.4,5.,2))-.5)*.02; vec2 q=(p+wp)*6.; vec2 c=mod(floor(q),6.),f=fract(q)-.5; float id=h1(c+2.),id2=h1(c+9.); if(id2>.72){ vec2 g=f*2.; c+=floor(g+1.)*.31; id=h1(c+4.); f=(fract(g)-.5); f*=.985; } float b=max(abs(f.x),abs(f.y)); float chip=(fb(p+.1,30.,3)-.5)*.09; float e=1.-smoothstep(.45,.482,b+chip); float dm=abs(f.x)+abs(f.y),rr=length(f); float orn=0.; if(id>.8&&id2<=.72) orn=smoothstep(.03,.0,abs(rr-.36)-.012)+smoothstep(.03,.0,abs(rr-.2)-.01)+smoothstep(.025,.0,min(abs(f.x),abs(f.y))-.004)*step(.2,rr)*step(rr,.36); else if(id>.6&&id2<=.72) orn=smoothstep(.03,.0,abs(dm-.38)-.012); orn*=smoothstep(.3,.55,fb(p+.6,9.,3)); float cr=1.-smoothstep(0.,.03,vor(p+n*.03+id*.2,7.,1.).x); cr*=step(.55,id2)*step(b,.47); float wear=fb(p+.3,20.,3); return vec2(e*(.42+id*.26+(n-.5)*.4+(wear-.5)*.25-orn*.2-cr*.3),max(1.-e,smoothstep(.62,.75,fb(p+.8,7.,4))*.55)); }
 if(uLayer<7.5){ vec2 w=p+vec2(fb(p,6.,4),fb(p+.4,6.,4))*.14; float r=abs(fb(w,7.,3)*2.-1.); float v=1.-smoothstep(.0,.035,r); float r2=1.-smoothstep(.0,.05,abs(fb(w+.3,15.,2)*2.-1.)); return vec2(clamp(n*.6+.1-v*.3+smoothstep(.06,.4,r)*.3,0.,1.),clamp(v*.9*smoothstep(.35,.65,fb(p+.5,5.,2))+r2*.16,0.,1.)); }
 if(uLayer<8.5){ vec3 v=vor(p+n*.05,20.,1.); float c=1.-v.z; vec3 v2=vor(p+.4+n*.04,46.,1.); float f=pn(p,130.); return vec2(clamp(c*.4+(1.-v2.z)*.22+f*.16+n*.3,0.,1.),.45*smoothstep(.55,.9,fb(p+.1,24.,4))); }
 if(uLayer<9.5){ vec2 w=p+vec2(fb(p,9.,3),fb(p+.2,9.,3))*.07; vec3 v=vor(w,8.,1.); vec3 v2=vor(w+.21,21.,1.); float c=1.-smoothstep(.0,.07,v.x); float c2=(1.-smoothstep(.0,.06,v2.x))*.45; float k=smoothstep(.02,.2,v.x); return vec2(k*(.35+n*.55+v.y*.15)-c2*.15,clamp(c+c2*step(.5,v.y),0.,1.)); }
 vec2 q=vec2(p.x*12.,p.y*3.); float row=floor(q.x); q.y+=h1(vec2(row,3.))*3.; float fx=abs(fract(q.x)-.5),fy=abs(fract(q.y)-.5); float gap=max(smoothstep(.44,.49,fx),smoothstep(.485,.497,fy)); float id=h1(vec2(row,mod(floor(q.y),3.))); float gr=pn2(p+vec2(fb(p,6.,2)*.02,id),vec2(110.,8.)); return vec2((1.-gap)*(.4+id*.3+(gr-.5)*.5),gap); }
void main(){ float e=1./512.; vec2 a=H(vUv); float k=uLayer<.5||uLayer>6.5&&uLayer<8.5?2.2:3.2; float x=H(fract(vUv+vec2(e,0))).x-a.x,y=H(fract(vUv+vec2(0,e))).x-a.x; vec2 n=clamp(-vec2(x,y)*k*2.,-1.,1.); o=vec4(n*.5+.5,clamp(a.x,0.,1.),clamp(a.y,0.,1.)); }`;
/** Sprites: 4×4-Atlas für Partikel (weiß, Form im Alphakanal; r = Kernhelligkeit). */
const SPRITE = NOISE + /* glsl */`
void main(){ vec2 g=vUv*4.; float id=floor(g.x)+floor(g.y)*4.; vec2 f=fract(g); vec2 p=f*2.-1.; float r=length(p),a=atan(p.y,p.x),v=0.; vec2 q=(floor(g)+f*.98+.01)/4.; float edge=smoothstep(1.,.8,max(abs(p.x),abs(p.y)));
 if(id<.5) v=pow(max(0.,1.-r),2.2)+smoothstep(.22,.0,r)*.8; /* Glimmen */
 else if(id<1.5){ float n=fb(q*1.7,16.,5); v=smoothstep(.95,.1,r+(n-.5)*1.1)*(.35+n*.9); } /* Rauch */
 else if(id<2.5){ v=pow(max(0.,1.-abs(p.x)*5.),1.5)*pow(max(0.,1.-abs(p.y)),1.2)*1.4; } /* Funkenstrich */
 else if(id<3.5){ v=max(0.,1.-abs(p.x)*9.)*(1.-abs(p.y))+max(0.,1.-abs(p.y)*9.)*(1.-abs(p.x))+pow(max(0.,1.-r),4.)*1.2; } /* Stern */
 else if(id<4.5){ v=smoothstep(.12,.0,abs(r-.82))+smoothstep(.82,.3,abs(r-.45))*.0+pow(clamp(r,0.,1.),6.)*step(r,.82)*.5; } /* Ring */
 else if(id<5.5){ float w=.42*(1.-p.y*p.y)*(1.-.3*p.y); v=smoothstep(w,w-.1,abs(p.x))*(.55+.45*smoothstep(.0,.06,abs(p.x))); } /* Blatt */
 else if(id<6.5){ vec2 d=abs(p*vec2(1.7,1.)); float m=d.x+d.y; v=smoothstep(.95,.85,m)*(.55+.45*step(0.,p.x+p.y*.3)); } /* Splitter */
 else if(id<7.5){ float n=fb(q*1.3+.3,20.,4); float s=p.y*.5+.5; float w=(1.-s)*.62*(.5+.5*smoothstep(0.,.25,s)); v=smoothstep(w,w*.25,abs(p.x+(n-.5)*.7*s))*smoothstep(1.,.4,s+(n-.5)*.7)*smoothstep(0.,.12,s)*1.3; } /* Flamme */
 else if(id<8.5){ float n=fb(vec2(a/6.2832+.5,.3)*1.,8.,3); float w=.5+.5*sin(a*9.+n*8.); v=smoothstep(.0,.5,(1.-r)*(.35+.9*w))*smoothstep(.02,.2,r+.1); } /* Aufschlag */
 else if(id<9.5){ float x=0.; for(int i=0;i<3;i++){ float fi=float(i); float l=(fb(vec2(q.y*.9+fi*.21,.1+fi*.3),18.,3)-.5)*1.1*(1.-p.y*p.y); x+=(.035+.02*fi)/(abs(p.x-l)+.03)*.28; } v=x*smoothstep(1.,.75,abs(p.y))*smoothstep(1.,.5,abs(p.x)); } /* Blitz */
 else if(id<10.5){ float s=smoothstep(.05,.0,abs(r-.86)-.02)+smoothstep(.04,.0,abs(r-.62)-.01); float k=floor((a/6.2832+.5)*10.); float fa=fract((a/6.2832+.5)*10.)-.5; float gl=step(.68,r)*step(r,.8)*step(abs(fa),.28)*step(.35,h1(vec2(k,floor(r*24.)))); vec2 t=abs(p); float tri=smoothstep(.03,.0,abs(max(p.y*-1.-.28,abs(p.x)*.866+p.y*.5-.28))-.01); v=s+gl*.8+tri; } /* Runenkreis */
 else if(id<11.5){ float n=fb(q*2.,24.,4); v=smoothstep(.7,.3,r+(n-.5)*.9)*step(.45,n+.25*(1.-r)); } /* Klecks */
 else if(id<12.5){ v=(smoothstep(.72,.62,r)*(1.-smoothstep(.5,.62,r)*.45)+smoothstep(.14,.0,length(p-vec2(-.25,.28)))*.8); } /* Blase/Perle */
 else if(id<13.5){ float w=.13*(1.-pow(abs(p.y),2.)); v=smoothstep(w,w*.2,abs(p.x+sin(p.y*3.)*.12)); } /* Nadel/Asche */
 else if(id<14.5){ v=pow(max(0.,1.-r),1.1); } /* weicher Hof */
 else { float c=vor(q*1.+.2,40.,1.).x; v=(1.-smoothstep(0.,.05,c))*smoothstep(1.,.35,r); } /* Risse */
 v=clamp(v*edge,0.,1.); o=vec4(vec3(1.),v); }`;

function quad(gl: THREE.WebGLRenderer, frag: string, uniforms: Record<string, THREE.IUniform>, rt: THREE.WebGLRenderTarget, layer = 0) {
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'out vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: frag.replace(/\bvarying\b/g, 'in'), uniforms, depthTest: false, depthWrite: false, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), s = new THREE.Scene(); mesh.frustumCulled = false; s.add(mesh);
  const old = gl.getRenderTarget(), au = gl.autoClear; gl.setRenderTarget(rt, layer); gl.render(s, new THREE.Camera()); gl.setRenderTarget(old); gl.autoClear = au; m.dispose(); mesh.geometry.dispose();
}
const opts = { depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true } as const;
export interface BakedTextures { detail: THREE.WebGLRenderTarget; ground: THREE.WebGLArrayRenderTarget; sprites: THREE.WebGLRenderTarget; bake(gl: THREE.WebGLRenderer): void; dispose(): void }
/** Prozedurale Texturen werden einmalig auf der GPU erzeugt (nach Kontextverlust erneut `bake` aufrufen). */
export function createTextures(gl: THREE.WebGLRenderer): BakedTextures {
  const an = Math.min(4, gl.capabilities.getMaxAnisotropy());
  const detail = new THREE.WebGLRenderTarget(512, 512, { ...opts, anisotropy: an }), sprites = new THREE.WebGLRenderTarget(1024, 1024, { ...opts, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping }), ground = new THREE.WebGLArrayRenderTarget(512, 512, 11, { ...opts, anisotropy: an });
  const t: BakedTextures = { detail, ground, sprites,
    bake(g) { quad(g, DETAIL, { uLayer: { value: 0 } }, detail); quad(g, SPRITE, { uLayer: { value: 0 } }, sprites); for (let i = 0; i < 11; i++) { ground.texture.generateMipmaps = i === 10; quad(g, GROUND_GLSL, { uLayer: { value: i } }, ground, i); } },
    dispose() { detail.dispose(); ground.dispose(); sprites.dispose(); } };
  t.bake(gl); return t;
}
