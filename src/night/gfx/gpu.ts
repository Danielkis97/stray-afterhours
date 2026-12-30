// Light on the graphics card (owner 22.12.: "Grafik so hoch es nur maximal geht"). The world stays hand-made pixels on a
// 2D canvas; this lights and finishes them with WebGL2:
//  - every light really shines: walls throw soft shadows (sphere-traced through a distance field of the map), and people,
//    crates and posts throw short ones across the ground;
//  - a lamp hangs over its foot: its pool lies on the ground there, a wall is lit by how far it stands off, a body by
//    where its feet are, so whoever steps past a lamp goes from lit in front to a dark shape with a bright edge;
//  - the moon (or a lightning) shines from one side over the whole picture: houses, people and things throw one shadow
//    each, as long as they are tall (gfx/moonlight);
//  - stone and tiles have relief, bodies the form that lies in the low bits of their colours (gfx/form), metal glints;
//  - wet ground holds the picture of what stands behind it, puddles more of it than the film of the rain;
//  - light adds up beyond white and rolls off softly instead of clipping, and hangs a little in the air;
//  - at the end bright things bloom over the hard pixels and shockwaves bend the picture.
// No WebGL2, a software renderer or a lost context: the renderer falls back to its plain multiply light.
import { MAP_H, MAP_W, TILE, T, idx, type CityMap } from "../world/map";
import { BAKED_FIG, BAKED_PROP, DIRS } from "./form";
import { LAT } from "./noise";
import type { Grade } from "./tone";

/** h: how high it hangs over the ground (0: it lies where it is drawn). */
export type GpuLight = { x: number; y: number; r: number; color: string; a?: number; own?: boolean; h?: number };
/** Whoever stands: x, y the feet, r how thick; h and w how tall and half as wide the picture is. */
export type Occluder = { x: number; y: number; r: number; h?: number; w?: number };
/** One light for all, from far away. x, y: the way to it over the ground; len: length of a shadow for each pixel of height; low: what is left of the light from everywhere. */
export type Moon = { x: number; y: number; len: number; color: [number, number, number]; low: number };
/** What lies on the ground tonight. film, puddle: how much wet stone and standing water give back; edge: how much of the ground is a puddle (0.72 as painted);
 *  fog 0 to 1 with its colour; toll: a stroke of the bell going over the land (place, reach, strength). */
export type Air = { t: number; /** drops fall (over 0.5); a street can be wet without them */ rain: number; film: number; puddle: number; edge: number; fog: number; mist: [number, number, number]; toll: { x: number; y: number; r: number; k: number } | null;
  /** Columns of steam (x, y, strength) with their number, and rings under feet (x, y, age, size): gfx/steam. */ vents?: Float32Array; count?: number; paces?: Float32Array };
export const DRY: Air = { t: 0, rain: 0, film: 0, puddle: 0, edge: 1, fog: 0, mist: [0, 0, 0], toll: null };
export type Shock = { x: number; y: number; r: number; k: number };

/** Ten numbers for each blow in this picture and for each wind-up, and whoever they light, as he was drawn (gfx/hits). */
export type Blows = { list: Float32Array<ArrayBuffer>; n: number; winds: Float32Array<ArrayBuffer>; wn: number; sheet: HTMLCanvasElement | null };
const NOBLOW = new Float32Array(10);
const GW = MAP_W * 2, GH = MAP_H * 2, MAX_L = 400, MAX_O = 600;
/** Kinds of ground for the light: 1 asphalt, which has puddles painted into it, 2 stone, 5 water, 6 ice: a mirror that stands still. The rest drinks the rain. */
const KIND: Partial<Record<number, number>> = { [T.Road]: 1, [T.Parking]: 1, [T.Sidewalk]: 2, [T.Plaza]: 2, [T.Alley]: 2, [T.Yard]: 2, [T.Quay]: 2, [T.Bridge]: 2, [T.Tunnel]: 2, [T.Chamber]: 2, [T.Water]: 5, [T.Sewage]: 5, [T.Ice]: 6 };
/** The 32 directions of gfx/form for the shader, and how much light is already painted into a picture on each side. */
const DIRV = new Float32Array(DIRS.flat()), BAKED = new Float32Array(BAKED_FIG.map((v, i) => (v * 2 + BAKED_PROP[i]) / 3));
const HEAD = "#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n";
const FULL = `${HEAD}uniform float flip;out vec2 uv;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=p;vec2 c=p*2.-1.;gl_Position=vec4(c.x,flip>0.5?-c.y:c.y,0,1);}`;

// Which way every pixel faces and whether it belongs to something standing on the ground.
// A body of which every pixel says which way it faces (the contract is in gfx/form: six bits of direction and gloss, and a mark that counts the columns, which also
// tells a mirrored picture) keeps that; the others get it from their outline. a: 0 nothing known, from 0.1 on dull, from 0.6 on shiny, and in it the light painted into the picture.
// On the ground a is 0.04 where the game has laid something on it that shines out (a pool of acid, the line a ring will stop at): water, steam and mist stay off that.
const PREP = `${HEAD}in vec2 uv;out vec4 o;uniform sampler2D F,G,P;uniform vec2 px;uniform float split,baked[32];uniform vec3 dirs[32];
float lum(vec3 c){return dot(c,vec3(.3,.55,.15));}
float top(vec3 d){d=abs(d);return max(d.r,max(d.g,d.b));}
ivec3 bits(ivec2 q){return ivec3(texelFetch(F,q,0).rgb*255.+.5);}
// The shadow under somebody's feet is ground, not a body: it is the ground under a veil of one known colour.
float body(vec2 p){if(split<.5)return 0.;vec3 f=texture(F,p).rgb,g=texture(G,p).rgb;return step(.03,top(f-g))*step(.012,top(f-mix(g,vec3(.0431,.0471,.0863),.5333)));}
void main(){float b=body(uv),a=0.;vec2 n=vec2(0);
 if(b>.5){
  ivec2 q=ivec2(gl_FragCoord.xy);ivec3 c=bits(q);int m=c.b&3;
  if(m<3){int up=0,dn=0;for(int i=-2;i<=2;i++){if(i==0)continue;int v=bits(q+ivec2(i,0)).b&3;if(v==(m+i+6)%3)up++;else if(v==(m-i+6)%3)dn++;}
   int s=int((bits(q+ivec2(0,1)).b&3)==m)+int((bits(q-ivec2(0,1)).b&3)==m);
   if(max(up,dn)+s>=4&&min(up,dn)<2&&up!=dn){int v=(c.r&3)|((c.g&3)<<2)|(((c.b>>2)&3)<<4);n=dirs[v&31].xy;if(dn>up)n.x=-n.x;a=(v>31?.6:.1)+.35*clamp((baked[v&31]-.6)/.8,0.,1.);}}
  if(a<.05){for(int i=0;i<8;i++){float a=float(i)*.785398;vec2 d=vec2(cos(a),sin(a));n+=d*(1.-body(uv+d*px*1.6));n+=d*(1.-body(uv+d*px*3.2))*.4;}float l=length(n);n=l>.01?n/l*min(1.,l*.5):n;}}
 // The ground: a joint, a kerb, a crack runs on for some pixels and has a side towards the lamp, a lone grain has none.
 else{{vec3 d=texture(G,uv).rgb-texture(P,uv).rgb;a=.04*step(.045,max(d.r,max(d.g,d.b)));}vec3 h,v;for(int i=0;i<3;i++){float k=float(i-1);h[i]=lum(texture(F,uv+vec2(1,k)*px).rgb)-lum(texture(F,uv+vec2(-1,k)*px).rgb);v[i]=lum(texture(F,uv+vec2(k,1)*px).rgb)-lum(texture(F,uv+vec2(k,-1)*px).rgb);}
  vec2 m=vec2(max(min(h.x,h.y),min(max(h.x,h.y),h.z)),max(min(v.x,v.y),min(max(v.x,v.y),v.z)));n=clamp(sign(m)*max(abs(m)-.035,0.)*4.2,-1.,1.);}
 o=vec4(n*.5+.5,b,a);}`;

// The map under the picture: how far to the next wall, how far down its foot is, how tall it is, what kind of ground lies there. And what is wet: the
// puddles are the painted ones (gfx/city, the same noise from the same table), after rain they reach a little further.
const LAND = `uniform sampler2D S,Q;uniform vec2 cam,grid;uniform int seed;uniform vec4 wet;uniform float tim,wild,pour;
float sd(vec2 w){return (texture(S,w/8./grid).r-.5)*128.;}
vec4 land(vec2 w){return texelFetch(S,clamp(ivec2(w/8.),ivec2(0),ivec2(grid)-1),0)*255.;}
float lat(ivec2 g){return texelFetch(Q,g&255,0).r;}
float vn(vec2 w,float s,int z){vec2 f=w/s;ivec2 g=ivec2(floor(f))+ivec2(z*37,z*59);f=fract(f);f=f*f*(3.-2.*f);return mix(mix(lat(g),lat(g+ivec2(1,0)),f.x),mix(lat(g+ivec2(0,1)),lat(g+ivec2(1,1)),f.x),f.y);}
// Out in the open no shore ends along a tile.
vec2 stray(vec2 w){w=floor(w);return w+(vec2(vn(w,13.,41),vn(w,13.,43))-.5)*22.+(vec2(vn(w,4.,47),vn(w,4.,49))-.5)*7.;}
float damp(vec2 w,float kind){if(wild>.5)kind=land(stray(w)).a;if(kind<.5||wet.x+wet.y<=0.)return 0.;if(kind>4.5)return kind<6.5?wet.w:0.;w=floor(w);float p=vn(w,27.,seed+17)*.7+vn(w,8.,seed+19)*.3;
 return p>wet.z+(kind>1.5?.04:0.)?wet.y:kind<2.5?wet.x*(.55+.45*step(.42,p)):0.;}
`;

const LV = `${HEAD}layout(location=0) in vec4 a;layout(location=1) in vec4 c;layout(location=2) in vec2 e;uniform vec2 size;out vec2 p;flat out vec4 L;flat out vec4 C;flat out vec2 E;
void main(){vec2 q=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.;p=a.xy+vec2(0,a.w*.5)+q*(a.z+a.w*.5);L=a;C=c;E=e;gl_Position=vec4(p/size*2.-1.,0,1);}`;
// L: where it is, reach, how high over its foot. E.x: where its foot is, E.y: it throws shadows.
const LF = `${HEAD}in vec2 p;flat in vec4 L;flat in vec4 C;flat in vec2 E;out vec4 o;uniform sampler2D N,M;uniform vec2 size;uniform float roof,steps;uniform vec3 dirs[32];
${LAND}
// Is somebody between a place on the ground (or on a wall, z above its foot) and the lamp? His feet darken what is close, his picture throws its own outline.
float stand(vec2 g,vec2 d,float D,float z){float occ=0.,j=fract(floor(p.x)*.5+floor(p.y)*.25)*1.4,H=max(L.w,0.);
 for(float i=0.;i<16.;i++){float t=1.5+i*3.1+j;if(t>D-5.)break;vec2 q=g+d*t;float h=z+(H-z)*t/max(D,1.);
  if(h<9.)occ=max(occ,texture(M,q/size).r*(1.-t*t/1600.));
  if(H>4.){ivec2 s=ivec2(q-vec2(0,h));vec4 m=texelFetch(M,s,0);if(texelFetch(N,s,0).b>.5&&abs(float(s.y)+m.b*255.-q.y)<2.4)occ=max(occ,1.-t/90.);}}
 return occ;}
void main(){ivec2 pi=ivec2(p);vec4 n=texelFetch(N,pi,0);bool body=n.b>.5;vec2 P=floor(p)+.5,w=P+cam;
 float up=body?texelFetch(M,pi,0).b*255.:0.,H=max(L.w,0.);vec2 gw=vec2(w.x,w.y+up),F=vec2(L.x,E.x);
 vec4 s=land(gw);float drop=body&&up>0.?0.:s.g,z=0.;vec2 v;float k;
 if(!body&&drop>.5&&drop<200.){float fy=(floor(w.y/8.)+drop)*8.;z=fy-w.y;gw.y=fy+4.;v=vec2(F.x-P.x,F.y+cam.y-gw.y);if(v.y<-7.)discard;k=length(vec3(v.x,max(v.y,0.)*.8,H-z))/L.z;}
 else if(H>0.&&drop<.5){v=F-P-vec2(0,up);k=length(vec2(length(v),H*.3))/L.z;}
 else{v=L.xy-P;k=length(v)/L.z;}
 if(k>=1.)discard;float D=length(v);vec2 dir=v/max(D,.001);
 // The street is painted dark: what hangs over it has to shine on it harder than on a face.
 float f=k<.35?1.-k*.9429:.67*(1.-(k-.35)/.65),sh=1.;if(H>12.&&!body)f*=drop>.5?1.25:1.+.95*smoothstep(1.,.25,k);
 if(E.y>.5){
  if(drop>200.)sh=mix(roof,max(roof,.75),smoothstep(-13.,-1.,sd(w)));
  else{ // a wall face is lit like the ground at its foot
   vec2 a=gw,q=F+cam-a;float Q=length(q);vec2 qd=q/max(Q,.001);float t=2.;
   for(int i=0;i<26;i++){if(t>Q-5.)break;float d=sd(a+qd*t);sh=min(sh,d/(6.*t/Q+.6));if(sh<.02)break;t+=clamp(d,2.5,40.);}
   sh=smoothstep(0.,1.,clamp(sh,0.,1.));
  }}
 if(!body&&C.a>.5&&steps>.5&&sh>.02&&drop<200.){vec2 g=drop>.5?vec2(P.x,gw.y-cam.y):P,q=F-g;float Q=length(q);sh*=1.-stand(g,q/max(Q,.001),Q,z)*.92;}
 float near=min(1.,D/14.),face,shine=0.;
 if(body&&n.a>.05){vec2 xy=n.rg*2.-1.;vec3 nn=vec3(xy,sqrt(max(0.,1.-dot(xy,xy)))),lv=H>0.?vec3(v.x,v.y*.62-(H+8.-up)*.72,v.y*.72+(H+8.-up)*.5+9.):vec3(v,20.);lv/=length(lv);
  float g=dot(nn,lv)*.6+.4;face=.42+1.02*floor(clamp(g,0.,.999)*6.)/5.;
  if(n.a>.55){float q=dot(nn,normalize(lv+vec3(0,0,1)));shine=step(.95,q)*.8+step(.85,q)*.3;}}
 else{float g=dot(n.rg*2.-1.,dir);face=body?1.+near*(max(g,0.)*.5-max(-g,0.)*.35):1.+near*clamp(g,-.6,.9)*.75;}
 // The lamp itself in the wet ground: as far below its foot as it hangs above, broken into rows that never stand still.
 if(!body&&n.a<.02&&drop<.5&&H>4.&&C.a>.5){float m=damp(w,s.a);if(m>0.){float row=P.y-F.y,a=row/H,q=abs(P.x-F.x+floor((vn(vec2(floor(tim*7.)*3.,w.y*2.),3.,5)-.5)*(3.+a*5.)));
   if(row>2.&&a<1.75)shine+=m*step(q,1.+2.6*sin(min(a*1.7,3.14)*.92))*(a<1.25?1.:.45)*(.55+.45*step(.35,vn(vec2(w.x*.2+tim*5.,w.y*3.),3.,9)))*.9;}}
 o=vec4(C.rgb*f*sh*max(face,.15),max(C.r,max(C.g,C.b))*(body||drop>.5?f*sh:sqrt(sh))*shine);}`;

const OF = `${HEAD}in vec2 p;flat in vec4 L;flat in vec4 C;flat in vec2 E;out vec4 o;void main(){vec2 d=(p-L.xy)/vec2(L.z,L.z*.62);o=vec4(smoothstep(1.,.6,length(d)),0,0,0);}`;
// A blow, seen from the body, mixed in after the light (in full light more light would change nothing): the whole of him goes a part of the way to pale,
// what faces the side it came from goes further, in two hard steps, and two pixels along that side are nearly white (gfx/hits). The dark edge and the
// darkest folds stay. L: his feet, half his width, his height. C: the colour, how far all of him goes. E: the side, as long as it is strong.
// C.a below zero: a wind-up; then C is colour times strength, E the place of the light, before his feet and above them. H holds whoever is lit, as he was
// drawn: only where the finished picture still shows that very pixel is it he, and not a neighbour, a crate or the player before him.
const BV = `${HEAD}layout(location=0) in vec4 a;layout(location=1) in vec4 c;layout(location=2) in vec2 e;uniform vec2 size;out vec2 p;flat out vec4 L;flat out vec4 C;flat out vec2 E;
void main(){vec2 q=vec2(float(gl_VertexID&1),float(gl_VertexID>>1));p=vec2(a.x+(q.x*2.-1.)*(a.z*1.5+4.),mix(a.y-a.w,a.y+6.,q.y));L=a;C=c;E=e;gl_Position=vec4(p/size*2.-1.,0,1);}`;
const BF = `${HEAD}in vec2 p;flat in vec4 L;flat in vec4 C;flat in vec2 E;out vec4 o;uniform sampler2D N,F,H;float rim=0.;
// Who can be seen through in places (mist, a flame) is he where some ground behind him could give that colour, and is lit the less the thinner he is. A keeper (so tall is nobody else) may wear a faint glow.
int his(ivec2 q){vec4 h=texelFetch(H,q,0);if(h.a<.3)rim=1.;vec3 f=texelFetch(F,q,0).rgb-h.rgb*h.a,d=max(-f,f-1.+h.a);return int(h.a>.3&&max(d.r,max(d.g,d.b))<(L.w>100.?.03:h.a>.99?.002:.012));}
float most(ivec2 q){vec3 c=texelFetch(F,q,0).rgb;return max(c.r,max(c.g,c.b));}
void main(){ivec2 pi=ivec2(p),X=ivec2(1,0),Y=ivec2(0,1);vec4 n=texelFetch(N,pi,0);if(n.b<.5||his(pi)==0||his(pi+X)+his(pi-X)+his(pi+Y)+his(pi-Y)<2)discard;
 float m=most(pi),a,line=0.,sum=m;bool big=L.w>100.;if(m<.2&&rim>.5)discard; // the one dark edge stays dark
 // No single dots: the way he faces here is that of the five pixels round it, and a dark one is a fold only if it runs on (on a keeper, with his stripes and rivets: the darker it is round here, the less).
 vec2 xy=n.rg*2.-1.;float w=1.;for(int i=0;i<4;i++){ivec2 q=pi+(i==0?X:i==1?-X:i==2?Y:-Y);vec4 v=texelFetch(N,q,0);if(v.b>.5){xy+=v.rg*2.-1.;w+=1.;}float b=most(q);sum+=b;line+=step(b,.2);}
 xy/=w;vec3 nn=vec3(xy,sqrt(max(0.,1.-dot(xy,xy)))),T=C.rgb;
 if(C.a<0.){vec2 v=vec2(L.x+E.x,L.y-E.y)-floor(p)-.5;float r=mix(20.,74.,-C.a),d=length(v);if(d>r)discard;
  float s=max(T.r,max(T.g,T.b));T/=s;a=s*floor((1.-d/r)*4.+.6)/4.*(1.-.72*smoothstep(.42,.86,dot(texelFetch(F,pi,0).rgb,vec3(.3,.5,.2))));} // a white shirt, a pale face: hardly more
 else{float s=length(E);vec2 e=E/max(s,.01);float g=dot(nn,normalize(vec3(e.x,e.y*.55-.18,.22+.5*max(e.y,0.)))),far=clamp((p.x-L.x)/L.z,-1.,1.)*e.x;
  if(big)s*=.8+.2*far;else g+=.62*far; // on the wide flat parts of a keeper (a shell, a wing) a step across his width would be a straight line
  a=C.a+s*(step(.25,g)*.17+step(.62+.26*max(e.y,0.),g)*.23);if(texelFetch(H,pi+ivec2(round(e*3.)),0).a<.3){a=max(a,s*.95);T=mix(T,vec3(1),.5);}}
 a*=(big?mix(.3,1.,smoothstep(.06,.3,sum*.2)):m<.16&&line>1.5?.35:1.)*clamp((texelFetch(H,pi,0).a-.3)/.6,0.,1.);if(a<=0.)discard;o=vec4(T*a,a);}`;
// How far above its feet a pixel of a body stands: a box for each, the larger number is whoever stands in front.
const UV = `${HEAD}layout(location=0) in vec4 a;uniform vec2 size;out vec2 p;flat out vec4 L;void main(){vec2 q=vec2(float(gl_VertexID&1),float(gl_VertexID>>1));p=vec2(a.x+(q.x*2.-1.)*a.z,mix(a.y-a.w,a.y+3.,q.y));L=a;gl_Position=vec4(p/size*2.-1.,0,1);}`;
const UF = `${HEAD}in vec2 p;flat in vec4 L;out vec4 o;void main(){o=vec4(0,0,clamp((L.y-floor(p.y))/255.,0.,1.),0);}`;
// The shadow the moon throws of whoever stands there: his own picture, laid over the ground.
const CV = `${HEAD}layout(location=0) in vec4 a;uniform vec2 size;uniform vec3 md;out vec2 p;flat out vec4 L;
void main(){vec2 q=vec2(float(gl_VertexID&1),float(gl_VertexID>>1)),t=-md.xy*md.z*a.w;p=vec2(q.x<.5?a.x-a.z+min(t.x,0.):a.x+a.z+max(t.x,0.),q.y<.5?a.y+min(t.y,0.)-1.:a.y+max(t.y,0.)+1.);L=a;gl_Position=vec4(p/size*2.-1.,0,1);}`;
const CF = `${HEAD}in vec2 p;flat in vec4 L;out vec4 o;uniform sampler2D N,M;uniform vec3 md;
void main(){float k=-md.y*md.z,h=(floor(p.y)+.5-L.y)/k;if(h<0.||h>L.w)discard;ivec2 q=ivec2(floor(p.x)+.5+md.x*md.z*h,L.y-h);
 // Where trees stand close the box of one is full of others: round it off, a little frayed, or a square would lie on the ground.
 vec2 e=abs(vec2((float(q.x)-L.x)/L.z,(h/L.w-.48)/.54));if(pow(e.x,2.6)+pow(e.y,2.6)>1.+.16*sin(h*.9+p.x*.35)*sin(p.x*.8-h*.3))discard;
 if(abs(float(q.x)-L.x)>L.z||texelFetch(N,q,0).b<.5||abs(float(q.y)+texelFetch(M,q,0).b*255.-L.y)>2.5)discard;o=vec4(1);}`;

// The ground is one step quieter than whoever stands on it: grains of a pixel or two melt into the tone around them while
// every real edge stays, colours give a little, and right beside an ink outline it goes dark, so a figure has one closed
// edge on a pale wall as on black asphalt. The pictures of the ground themselves stay as they are.
// The light from everywhere is colder and weaker where the moon does not reach; a body gets it from above. The air near the ground holds mist in four flat steps,
// thicker the lower one looks, and a stroke of the bell goes over all of it as a front of warm light.
const MIX = `${HEAD}in vec2 uv;out vec4 o;uniform sampler2D F,A,N,G,M,K,J;uniform float blow;uniform vec3 amb,moon,mist;uniform vec2 px,size;uniform float air,true_,quiet,low,fog,roof;uniform vec3 md;uniform vec4 toll;uniform vec3 vent[10];uniform int vents;
${LAND}
float lit(vec2 a){float t=3.;for(int i=0;i<18;i++){vec2 q=a+md.xy*t;float d=sd(q);if(d<0.){if(land(q).b*2.*md.z>t)return 0.;t+=5.;}else t+=max(d,1.5);if(t>140.*md.z)break;}return 1.;}
float top(vec3 d){d=abs(d);return max(d.r,max(d.g,d.b));}
vec3 calm(vec3 c,float grit){vec3 g=texture(G,uv).rgb,s=g,all=vec3(0);float w=1.,like=0.;
 for(int i=0;i<12;i++){vec2 d=i<8?vec2(ivec2(i<3?i-1:i==3?-1:i==4?1:i-6,i<3?-1:i<5?0:1)):i<10?vec2(i==8?-2:2,0):vec2(0,i==10?-2:2);
  vec3 v=texture(G,uv+d*px).rgb;float k=1.-step(grit,top(v-g));s+=v*k;w+=k;if(i<8){all+=v;like+=k;}}
 vec3 m=like<1.5?all/8.:s/w;m=mix(vec3(dot(m,vec3(.3,.55,.15))),m,.9);
 if(grit>.2)m=mix(m,g,smoothstep(.07,.14,dot(m-g,vec3(.333)))); // grains and gaps meet in the middle, so the street stays as bright as it was; a crack is darker than that and stays
 float ink=0.;for(int i=0;i<4;i++){vec2 q=uv+vec2(i==0?-1:i==1?1:0,i==2?-1:i==3?1:0)*px;vec3 f=texture(F,q).rgb;ink=max(ink,step(.5,texture(N,q).b)*(1.-step(.17,max(f.r,max(f.g,f.b)))));}
 return (c+(m-g)*quiet)*(1.-.5*ink*quiet);}
void main(){vec4 n=texture(N,uv);float b=n.b;vec3 c=texture(F,uv).rgb;vec4 L=texture(A,uv);bool mark=b<.5&&n.a>.02;
 vec2 W=floor(uv*size)+.5+cam;float up=b>.5?texture(M,uv).b*255.:0.;vec2 g=W+vec2(0,up);vec4 s=land(g);if(quiet>0.&&b<.5)c=max(calm(c,!mark&&s.a>.5&&s.a<1.5?.34:.085),0.); // asphalt is painted with much coarser grain than stone
 float drop=b>.5&&up>0.?0.:s.g,z=up;vec3 base=amb,l=L.rgb,add=vec3(0);float wave=0.;
 bool form=b>.5&&n.a>.05;vec2 xy=n.rg*2.-1.;vec3 nn=vec3(xy,sqrt(max(0.,1.-dot(xy,xy))));
 if(form)c/=mix(1.,.6+.8*(n.a>.55?n.a-.6:n.a-.1)/.35,.75); // the light painted in goes out, the one of this place comes in
 if(drop>.5&&drop<200.){float fy=(floor(W.y/8.)+drop)*8.;z=fy-W.y;g.y=fy+4.;}
 if(moon.r+moon.g+moon.b>0.){
  float face=1.,on=1.;
  if(drop>200.)on=.62;else if(drop>.5){on=md.y>.05?lit(g)*min(1.,md.y*1.6):0.;}else{on=lit(g);if(b<.5)on*=1.-texture(K,uv).r;}
  if(form){float q=dot(nn,normalize(vec3(md.x*.72,md.y*.5-.62,.42)))*.62+.38;face=.12+1.75*floor(clamp(q,0.,.999)*6.)/5.;if(n.a>.55)L.a+=max(moon.r,max(moon.g,moon.b))*on*step(.8,q);}
  else if(b>.5)face=clamp(.75+1.05*dot(xy,md.xy),.15,1.7);else if(drop<200.)face=1.+.55*dot(xy,md.xy);
  add=moon*on*max(face,0.);base*=low*mix(vec3(.86,.91,1.08),vec3(1),on); // a shadow is not brown but colder
 }
 if(form)base*=.74+.5*floor(clamp(.55-nn.y*.45,0.,.999)*4.)/3.;
 if(toll.w>0.){float d=length((g-cam-toll.xy)*vec2(1,1.25))-toll.z,r=max(0.,1.-abs(d)/(d>0.?26.:84.)),a=smoothstep(0.,110.,d),w=d<0.?exp(d/260.):0.;r=floor(r*5.+.3)/5.;w=floor(w*5.+.5)/5.;
  // Ahead of the front it is darker, the front itself is the edge of a wave, behind it the street stays warm for a moment.
  add+=vec3(1.,.72,.34)*toll.w*((r*2.3+w*.75)*(b>.5?.34:1.+.6*max(0.,dot(xy,normalize(toll.xy-g+cam+.01))))*(drop>200.?.8:1.));base*=1.-.5*a*toll.w;wave=r*toll.w*(b>.5?.3:1.);}
 l+=add;vec3 t=mix(base,vec3(dot(base,vec3(.3,.55,.15))),b*true_)*(1.+b*.55)+l;
 vec3 over=max(t-1.,0.);t=min(t,1.)+over*mix(.5,.2,b)/(1.+over*mix(.8,1.2,b))*(1.-.85*smoothstep(.45,.9,dot(c,vec3(.3,.55,.15))));
 vec3 x=c*t;x+=l*air*(1.-dot(c,vec3(.33)));x+=vec3(.3,.19,.075)*wave;if(L.a>0.)x+=normalize(l+.12)*1.25*min(L.a,1.1)*(b>.5?.6:.62);
 float m=max(x.r,max(x.g,x.b));if(m>.92)x=mix(x,vec3(m),clamp((m-.92)*.35,0.,.35));
 // Pale fur and cloth keep their folds in full light: above the knee a body is pressed together below white, hue kept.
 float k=.62,top=.93;m=max(x.r,max(x.g,x.b));if(b>.5&&m>k)x*=(k+(top-k)*(1.-exp(-(m-k)/(top-k))))/m;
 if(blow>.5&&b>.5){vec4 q=texture(J,uv);x=max(x,x*(1.-q.a)+q.rgb*(.34+.63*min(1.,max(t.r,max(t.g,t.b)))));} // struck, or winding up (BF)
 if(b<.5&&quiet>0.){float q=max(x.r,max(x.g,x.b)),y=.5;if(q>y)x*=mix(1.,(y+(.86-y)*(1.-exp(-(q-y)/(.86-y))))/q,quiet);}
 if(fog>0.&&drop<200.){vec2 q=floor(g);float d=vn(q+vec2(tim*5.,0),61.,31)*.6+vn(vec2(q.x-tim*3.,q.y*1.7),23.,33)*.4;
  if(toll.w>0.)d-=.5*toll.w*max(0.,1.-abs(length((g-cam-toll.xy)*vec2(1,1.25))-toll.z+30.)/90.);
  float k=floor(clamp((d-.6+fog*.3)*3.-z/26.,0.,.999)*4.)/3.;x=mix(x,mist*(base*1.25+.04)+min(l,1.)*.4*mix(vec3(1),mist,.5),min(k,1.)*(.2+.26*fog)*min(1.,fog*9.)*(mark?.2:1.));}
 // Steam out of the lids: it rises, leans with the wind, tears, and has no colour but that of the light in it. Whoever stands before the lid stands before the steam.
 for(int i=0;i<vents;i++){vec2 v=floor(W-cam-vent[i].xy);float u=-v.y;if(u<-3.||u>88.||abs(v.x)>46.||(g.y-cam.y>vent[i].y+3.&&(b>.5||z>0.)))continue;
  float h=u/88.,mid=-h*h*20.+(vn(vec2(tim*9.+vent[i].x,u-tim*22.),19.,57)-.5)*(3.+u*.16),e=1.-abs(v.x-mid)/(7.+u*.27);if(e<=0.)continue;
  float d=vn(vec2(v.x,u-tim*24.)+vent[i].x,11.,51)*.55+vn(vec2(v.x*1.2,u-tim*38.),4.5,53)*.45,k=floor(clamp((d-.52+e*.62-h*h*.72)*2.4*vent[i].z,0.,.999)*4.)/3.;
  x=mix(x,base*1.45+.05+min(l,1.1)*.72,k*(b>.5?.2:mark?.1:.5)*smoothstep(-3.,5.,u));}
 // Rain is only to be seen where light falls through it: the drops that pass in front of a lamp or a lightning catch it.
 if(pour>.5){float a=floor(W.x+W.y*.22),h=fract(sin(a*91.7)*437.5);if(h<.24){float p=80.+h*420.,y=fract((W.y-tim*(300.+h*500.))/p+h*31.)*p;if(y<5.+h*14.)x+=max(min(l,vec3(1.3))-.1,vec3(0))*(y<2.?.26:.4)*(b>.5?.6:1.);}}
 o=vec4(x,1);}`;

// Lit windows and neon of the ground on top of the night, but only where nobody stands in front of them.
// And the wet ground gives all of it back: the house front whose foot is above this place in the picture, or whoever stands there, upside down, in rows that shiver.
const EMIT = `${HEAD}in vec2 uv;out vec4 o;uniform sampler2D F,E,N,M,R;uniform vec4 ring;uniform float k,glint;uniform vec2 size;uniform vec4 toll,paces[12];
${LAND}
vec3 seen(ivec2 q){vec3 c=texelFetch(F,q,0).rgb;vec4 e=texelFetch(E,q,0);float b=step(.5,texelFetch(N,q,0).b);c=mix(c,max(c,e.rgb),e.a*k*(1.-b));
 // The far half of a ring of fire: over everything, but behind a body whose feet are inside the ring.
 if(ring.w>.5){vec4 w=texelFetch(R,q,0);if(w.a>.5&&(b<.5||length(vec2(q)+vec2(0,texelFetch(M,q,0).b*255.)-ring.xy)>ring.z))c=w.rgb;}return c;}
void main(){ivec2 q=ivec2(uv*size);vec3 c=seen(q);
 vec4 o_=texelFetch(N,q,0);if(wet.x+wet.y>0.&&o_.b<.5&&o_.a<.02){vec2 W=vec2(q)+.5+cam;vec4 s=land(W);float m=s.g>.5?0.:damp(W,s.a),bell=0.;bool ice=s.a>5.5;
  // A stroke of the bell runs through standing water: rings, and every mirrored thing in it swings.
  if(toll.w>0.&&!ice){float d=length((vec2(q)+.5-toll.xy)*vec2(1,1.25))-toll.z;bell=toll.w*max(0.,1.-abs(d+30.)/110.);if(m>.3){float w=sin(d*.42);c+=vec3(.42,.3,.13)*bell*step(.72,w)*m;bell*=sin(d*.21);}else bell=0.;}
  if(s.a>4.5&&s.a<5.5&&glint>0.){float q=vn(vec2(W.x*.3+tim*2.2,W.y*2.4-tim*3.),3.,11)*.6+vn(vec2(W.x*.11-tim,W.y*.8),5.,13)*.4;c+=vec3(.2,.26,.34)*glint*(step(.74,q)+step(.82,q)*1.4);} // the moon breaks up on open water
  if(m>0.){int y=-1;float far=0.;ivec2 r=q;r.x+=int(floor((vn(vec2(floor(tim*6.)*5.,W.y*2.),3.,3)-.5)*(ice?0.:m>.6?3.:6.)+bell*9.+.5));r.x=clamp(r.x,0,int(size.x)-1);
   for(int i=1;i<20;i++){int u=q.y-i*2;if(u<0)break;ivec2 a=ivec2(r.x,u);float f=texelFetch(M,a,0).b*255.;if(texelFetch(N,a,0).b>.5&&f>0.&&f<float(i)*2.+1.){int g=u+int(f);y=2*g-q.y;far=float(q.y-g);if(y<0||texelFetch(N,ivec2(r.x,y),0).b<.5)y=-1;else break;}}
   if(y<0)for(int i=1;i<9;i++){vec4 a=land(W-vec2(0,float(i)*8.));if(a.g>.5){if(a.g>200.)break;int g=int((floor(W.y/8.)-float(i)+a.g)*8.-cam.y);far=float(q.y-g);y=2*g-q.y;if(y<0||land(vec2(W.x,float(y)+cam.y)).g>200.||land(vec2(W.x,float(y)+cam.y)).g<.5)y=-1;break;}}
   if(y>=0){vec3 g=seen(ivec2(r.x,y));float l=max(g.r,max(g.g,g.b));float a=m*(m>.6?1.:smoothstep(.22,.75,l))*clamp(1.15-far/52.,0.,1.);a=floor(a*6.+.5)/6.;c=mix(c,g*.9,a*.62);c+=g*a*smoothstep(.4,.9,l)*.22;}
   if(m>.3&&!ice)for(int i=0;i<12;i++){vec4 f=paces[i];if(f.w<=0.)continue;float d=length((W-f.xy)*vec2(1,1.8)),r=2.+f.z*26.*sqrt(f.w);if(abs(d-r)<.75||(f.z>.18&&abs(d-r*.55)<.6))c+=(vec3(.1,.13,.19)+c*.6)*(1.-f.z/.8)*(m>.6?1.:.5);}
   // Rain: rings on everything that is wet, wide ones where the water stands.
   if(pour>.5&&!ice){vec2 k=floor(W/10.);float s0=lat(ivec2(k)),q0=tim*1.7+s0*7.,ph=fract(q0),h=lat(ivec2(k)+ivec2(int(q0)*31,int(q0)*17));if(h<(m>.6?.4:.16)){vec2 v=(W-(k+.25+.5*vec2(fract(h*37.),fract(h*91.)))*10.)*vec2(1,1.7);if(abs(length(v)-.6-ph*(m>.6?5.:3.))<.62)c+=(vec3(.09,.11,.16)+c*.35)*(1.-ph)*(m>.6?1.2:.7);}}
  }}
 o=vec4(c,1);}`;

const BRIGHT = `${HEAD}in vec2 uv;out vec4 o;uniform sampler2D F;uniform vec2 px;void main(){vec3 c=vec3(0);for(int j=0;j<2;j++)for(int i=0;i<2;i++){vec3 s=texture(F,uv+(vec2(i,j)*2.-1.)*px).rgb;float m=max(s.r,max(s.g,s.b)),mn=min(s.r,min(s.g,s.b));c+=s*smoothstep(.62,1.,m*(.82+.3*(m-mn)));}o=vec4(c*.25,1);}`;
const BLUR = `${HEAD}in vec2 uv;out vec4 o;uniform sampler2D F;uniform vec2 d;void main(){vec3 c=texture(F,uv).rgb*.227;c+=(texture(F,uv+d*1.385).rgb+texture(F,uv-d*1.385).rgb)*.316;c+=(texture(F,uv+d*3.231).rgb+texture(F,uv-d*3.231).rgb)*.0703;o=vec4(c,1);}`;
const GLOW = `${HEAD}in vec2 uv;out vec4 o;uniform sampler2D A,B,C;uniform float k;void main(){vec3 g=(texture(A,uv).rgb*.45+texture(B,uv).rgb*.5+texture(C,uv).rgb*.6)*k;o=vec4(g/(1.+1.8*max(g.r,max(g.g,g.b))),1);}`;
const END = `${HEAD}in vec2 uv;out vec4 o;uniform sampler2D F;uniform vec2 size;uniform vec4 W[8];uniform int n;uniform vec3 dark,bright;uniform float rich;
void main(){vec2 p=uv*size,m=vec2(0);float s=0.;for(int i=0;i<n;i++){vec2 v=(p-W[i].xy)*vec2(1,1.25);float d=length(v),w=9.+W[i].z*.08,q=(d-W[i].z)/w;float b=exp(-q*q)*W[i].w;m-=v/max(d,1.)*b*9.;s+=b;}
 vec2 q=(floor(p+m)+.5)/size;vec3 c=texture(F,q).rgb;if(s>.02){vec2 e=vec2(floor(s*2.5+.4),0)/size;c.r=texture(F,q+e).r;c.b=texture(F,q-e).b;}
 float l=dot(c,vec3(.3,.58,.12));c=mix(vec3(l),c,rich);c+=dark*(1.-l);c+=bright*l;c=mix(c,c*c*(3.-2.*c),.22);o=vec4(c,1);}`;

const NONE = [0, 0, 0], VENT = new Float32Array(30), NOPACE = new Float32Array(48);
type Target = { tex: WebGLTexture; fb: WebGLFramebuffer; w: number; h: number };
const rgb = new Map<string, [number, number, number]>();
function parse(c: string): [number, number, number] {
  let v = rgb.get(c);
  if (!v) {
    let s = c.replace("#", ""); if (s.length < 6) s = s.split("").map((q) => q + q).join("");
    const n = (i: number) => (parseInt(s.slice(i, i + 2), 16) || 0) / 255, a = s.length >= 8 ? n(6) : 1;
    rgb.set(c, (v = [n(0) * a, n(2) * a, n(4) * a]));
  }
  return v;
}

export class Gpu {
  readonly canvas = document.createElement("canvas");
  ok = false;
  private gl!: WebGL2RenderingContext;
  private prog = new Map<string, { p: WebGLProgram; u: Map<string, WebGLUniformLocation | null> }>();
  private frame!: WebGLTexture; private ground!: WebGLTexture; private field!: WebGLTexture; private neon!: WebGLTexture; private far!: WebGLTexture; private empty!: WebGLTexture;
  private norm!: Target; private accum!: Target; private mask!: Target; private cast!: Target; private noise!: WebGLTexture; private lit!: Target; private hurt!: Target; private mips: Target[] = [];
  private buf!: WebGLBuffer; private vao!: WebGLVertexArrayObject; private none!: WebGLVertexArrayObject;
  private data = new Float32Array(Math.max(MAX_L, MAX_O) * 10);
  private drop = new Uint8Array(GW * GH);
  private map: CityMap | null = null; private uploaded: CityMap | null = null; private bytes = new Uint8Array(GW * GH * 4);
  private w = 0; private h = 0; private split = false; private laid = false;

  constructor(force = false) {
    const gl = this.canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: !force });
    if (!gl) return;
    this.gl = gl;
    const info = gl.getExtension("WEBGL_debug_renderer_info"), name = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "");
    if (!force && /swiftshader|llvmpipe|software|basic render/i.test(name)) return;
    this.canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.ok = false; });
    this.canvas.addEventListener("webglcontextrestored", () => { this.prog.clear(); this.struck = false; this.w = this.h = 0; this.uploaded = null; this.split = this.laid = false; this.norm = this.accum = this.mask = this.cast = this.lit = this.hurt = undefined!; this.mips = []; this.ok = this.init(); }); // nothing of the old context is left to delete
    this.ok = this.init();
  }
  /** Milliseconds the programs took at the start. */
  built = 0;
  private init() {
    const gl = this.gl;
    if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) return false;
    const t0 = performance.now();
    try { // all of them are handed over first and asked for afterwards: so the driver can translate them side by side
      const under = ([["prep", FULL, PREP], ["light", LV, LF], ["blow", BV, BF], ["occ", LV, OF], ["feet", UV, UF], ["cast", CV, CF], ["mix", FULL, MIX], ["emit", FULL, EMIT], ["bright", FULL, BRIGHT], ["blur", FULL, BLUR], ["glow", FULL, GLOW], ["end", FULL, END]] as const).map(([k, v, f]) => this.compile(k, v, f)); for (const done of under) done();
    } catch (e) { console.warn("GPU light off:", e); return false; }
    this.built = performance.now() - t0; this.none = gl.createVertexArray()!; this.vao = gl.createVertexArray()!; this.buf = gl.createBuffer()!;
    gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    for (const [i, n, at] of [[0, 4, 0], [1, 4, 16], [2, 2, 32]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, at); gl.vertexAttribDivisor(i, 1); }
    this.field = this.texture(gl.LINEAR);
    this.noise = this.texture(gl.NEAREST); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, 256, 256, 0, gl.RED, gl.FLOAT, LAT);
    this.frame = this.texture(gl.NEAREST); this.ground = this.texture(gl.NEAREST); this.neon = this.texture(gl.NEAREST); this.far = this.texture(gl.NEAREST); this.empty = this.texture(gl.NEAREST); this.struckTex = this.texture(gl.NEAREST);
    return true;
  }
  private compile(key: string, v: string, f: string) {
    const gl = this.gl, p = gl.createProgram()!, parts = ([[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const).map(([type, src]) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); return s; });
    gl.linkProgram(p); this.prog.set(key, { p, u: new Map() });
    return () => {
      if (gl.getProgramParameter(p, gl.LINK_STATUS)) return; for (const s of parts) if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(`${key}: ${gl.getShaderInfoLog(s)}`);
      throw new Error(`${key}: ${gl.getProgramInfoLog(p)}`);
    };
  }
  private at = ""; 
  private use(key: string) { this.at = key; this.gl.useProgram(this.prog.get(key)!.p); }
  private u(name: string) { const q = this.prog.get(this.at)!; let l = q.u.get(name); if (l === undefined) q.u.set(name, (l = this.gl.getUniformLocation(q.p, name))); return l; }
  private texture(filter: number) {
    const gl = this.gl, t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  private target(w: number, h: number, hdr: boolean, filter: number): Target {
    const gl = this.gl, tex = this.texture(filter), fb = gl.createFramebuffer()!;
    gl.texImage2D(gl.TEXTURE_2D, 0, hdr ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fb, w, h };
  }
  private bind(unit: number, tex: WebGLTexture, name: string) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(this.u(name), unit); }
  private pass(t: Target | null, w: number, h: number) {
    const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null); gl.viewport(0, t ? 0 : this.h - h, w, h);
    gl.uniform1f(this.u("flip"), t ? 0 : 1); gl.bindVertexArray(this.none); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  private size(w: number, h: number) {
    if (w === this.w && h === this.h) return;
    const gl = this.gl;
    for (const t of [this.norm, this.accum, this.mask, this.cast, this.lit, this.hurt, ...this.mips]) if (t) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); }
    this.w = this.canvas.width = w; this.h = this.canvas.height = h;
    this.norm = this.target(w, h, false, gl.NEAREST); this.accum = this.target(w, h, true, gl.NEAREST); this.mask = this.target(w, h, false, gl.LINEAR); this.cast = this.target(w, h, false, gl.NEAREST); this.lit = this.target(w, h, false, gl.NEAREST); this.hurt = this.target(w, h, false, gl.NEAREST);
    this.mips = [2, 4, 8].flatMap((k) => [0, 1].map(() => this.target(Math.max(1, Math.ceil(w / k)), Math.max(1, Math.ceil(h / k)), true, gl.LINEAR)));
  }
  private upload(tex: WebGLTexture, src: HTMLCanvasElement, same = false) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); if (same) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src); }

  // ---- the map as a distance field: how far to the next wall, and for wall pixels how far down its foot is
  setMap(map: CityMap) { this.redo = null; const it = this.measure(map); while (!it.next().done); }
  /** Some tiles of the same map changed: measured anew over the next frames, the old shadows stand until then. */
  change(map: CityMap) { this.redo = this.measure(map); }
  private redo: Generator<void, void, void> | null = null;
  private *measure(map: CityMap): Generator<void, void, void> {
    this.map = map;
    const INF = 1e9, wall = (tx: number, ty: number) => { const t = map.tiles[idx(tx, ty)]; return t === T.Building || t === T.Rock; };
    const solid = new Uint8Array(GW * GH);
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) solid[y * GW + x] = wall(x >> 1, y >> 1) ? 1 : 0;
    const drop = new Uint8Array(GW * GH), field = function* (on: number): Generator<void, Float32Array, void> {
      const f = new Float32Array(GW * GH); for (let i = 0; i < f.length; i++) f[i] = solid[i] === on ? 0 : INF;
      const n = Math.max(GW, GH), v = new Int32Array(n), z = new Float32Array(n + 1), g = new Float32Array(n);
      const line = (at: (i: number) => number, len: number) => {
        for (let q = 0; q < len; q++) g[q] = f[at(q)];
        let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
        for (let q = 1; q < len; q++) { let s = (g[q] + q * q - g[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]); while (s <= z[k]) { k--; s = (g[q] + q * q - g[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]); } k++; v[k] = q; z[k] = s; z[k + 1] = INF; }
        k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; f[at(q)] = (q - v[k]) ** 2 + g[v[k]]; }
      };
      for (let x = 0; x < GW; x++) { line((i) => i * GW + x, GH); if ((x & 15) === 15) yield; }
      for (let y = 0; y < GH; y++) { line((i) => y * GW + i, GW); if ((y & 15) === 15) yield; }
      return f;
    };
    yield; const out = yield* field(1), inn = yield* field(0);
    for (let y = GH - 1; y >= 0; y--) for (let x = 0; x < GW; x++) { const i = y * GW + x; drop[i] = !solid[i] ? 0 : y === GH - 1 ? 255 : Math.min(255, drop[i + GW] + 1); }
    yield; this.drop.set(drop);
    for (let i = 0; i < out.length; i++) {
      const d = solid[i] ? -(Math.sqrt(inn[i]) * 8 - 4) : Math.sqrt(out[i]) * 8 - 4;
      this.bytes[i * 4] = Math.max(0, Math.min(255, Math.round((0.5 + d / 128) * 255)));
      // More than five tiles of wall below it: a roof, not a face.
      this.bytes[i * 4 + 1] = this.drop[i] > 10 ? 255 : this.drop[i];
      const tile = map.tiles[idx((i % GW) >> 1, Math.floor(i / GW) >> 1)]; this.bytes[i * 4 + 2] = solid[i] ? 24 : 0; this.bytes[i * 4 + 3] = KIND[tile] ?? 0;
    }
    // A house knows how tall its front is: above that lies its roof, and its shadow is as long as it is tall.
    for (const b of map.buildings) for (let y = b.y * 2; y < (b.y + b.h) * 2; y++) for (let x = b.x * 2; x < (b.x + b.w) * 2; x++) {
      const i = y * GW + x; if (!solid[i]) continue; this.bytes[i * 4 + 2] = b.wall * 8; if (y < (b.y + b.h - b.wall) * 2) this.bytes[i * 4 + 1] = 255;
    }
    this.uploaded = null;
  }
  private fieldReady() {
    if (this.redo) for (const t0 = performance.now(); performance.now() - t0 < 1.5;) if (this.redo.next().done) { this.redo = null; break; }
    if (this.uploaded === this.map) return;
    const gl = this.gl; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.field); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, GW, GH, 0, gl.RGBA, gl.UNSIGNED_BYTE, this.bytes); this.uploaded = this.map;
  }
  /** The picture before the game lays its marks on the ground (pools, rings, rooms): whatever is brighter in `under` is one of them, and no water, steam or mist lies over it. */
  plain(buf: HTMLCanvasElement) { const a = this.sky; if (!this.ok || !(a.film + a.puddle + a.fog + (a.count ?? 0) > 0)) return; this.size(buf.width, buf.height); this.upload(this.empty, buf); this.laid = true; }
  /** The picture before anything stands on it: what differs later is a body. */
  under(buf: HTMLCanvasElement) { if (!this.ok) return; this.size(buf.width, buf.height); this.upload(this.ground, buf); this.split = true; }

  /** Lights the frame in place. */
  light(ctx: CanvasRenderingContext2D, buf: HTMLCanvasElement, ambient: string, lights: GpuLight[], occ: Occluder[], ox: number, oy: number, opt: { more?: boolean; roof: number; air: number; shadows: boolean; lift?: number; figures?: number; quiet?: number; moon?: Moon | null; air2?: Air; blows?: Blows | null }) {
    const gl = this.gl, w = buf.width, h = buf.height, d = this.data;
    this.size(w, h); this.fieldReady(); this.upload(this.frame, buf);
    gl.disable(gl.BLEND);
    this.use("prep"); this.bind(0, this.frame, "F"); this.bind(1, this.split ? this.ground : this.frame, "G"); this.bind(2, this.split && this.laid ? this.empty : this.split ? this.ground : this.frame, "P"); gl.uniform2f(this.u("px"), 1 / w, 1 / h); gl.uniform1f(this.u("split"), this.split ? 1 : 0); gl.uniform1fv(this.u("baked[0]"), BAKED); gl.uniform3fv(this.u("dirs[0]"), DIRV); this.pass(this.norm, w, h);
    const under = this.split ? this.ground : this.frame; this.split = this.laid = false;
    gl.enable(gl.BLEND);
    // Feet of everything that stands, how far above them each of its pixels is, and its shadow under the moon.
    let n = 0, m = 0; const E = this.tall, moon = this.shone_(opt.moon), sky = this.sky = opt.air2 ?? DRY;
    for (const o of occ) {
      const x = o.x - ox, y = o.y - oy, tall = o.h ?? 0, wide = o.w ?? o.r * 1.4; if (n >= MAX_O || m >= MAX_O || x < -90 || y < -50 || x > w + 90 || y > h + 50 + tall) continue;
      if (opt.shadows) d.set([x, y, o.r, 0, 0, 0, 0, 0, 0, 0], n++ * 10); if (tall) E.set([Math.round(x), Math.round(y) + 1, wide, tall, 0, 0, 0, 0, 0, 0], m++ * 10);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.mask.fb); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE);
    if (n) { this.use("occ"); this.instances(n, w, h); }
    if (m) { this.use("feet"); this.instances(m, w, h, E); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.cast.fb); gl.clear(gl.COLOR_BUFFER_BIT);
    if (m && moon && Math.abs(moon.y) > 0.12) { this.use("cast"); this.bind(0, this.norm.tex, "N"); this.bind(1, this.mask.tex, "M"); gl.uniform3f(this.u("md"), moon.x, moon.y, moon.len); this.instances(m, w, h, E); }
    gl.blendEquation(gl.FUNC_ADD);
    // The lights.
    n = 0;
    for (const s of lights) {
      const x = s.x - ox, y = s.y - oy, a = s.a ?? 1;
      const far = s.r * 1.25; if (n >= MAX_L || a <= 0.01 || x + far < 0 || y + far + (s.h ?? 0) < 0 || x - far > w || y - far > h) continue;
      const c = parse(s.color), gx = Math.floor(s.x / 8), gy = Math.floor(s.y / 8); let H = s.h ?? 0;
      // A light on a wall shines from the wall's foot.
      let sy = y + H, cast = 1, wall = false;
      if (gx >= 0 && gy >= 0 && gx < GW && gy < GH) {
        // A street lamp may hang in front of a house in the picture: what counts is that its foot stands on the ground.
        const q = this.drop[gy * GW + gx], free = H > 0 && !this.drop[Math.min(GH - 1, Math.floor((s.y + H) / 8)) * GW + gx];
        if (!free) { wall = q > 0; if (q > 12) cast = 0; else if (q) { sy = (gy + q) * 8 + 9 - oy; H = Math.max(0, sy - 5 - y); } }
      } else cast = 0;
      d.set([x, y, Math.max(4, s.r) * (H > 12 && !wall ? 1.22 : 1), H, c[0] * a, c[1] * a, c[2] * a, s.own ? 0 : 1, sy, cast], n++ * 10);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.accum.fb); gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT);
    if (n) {
      gl.blendFunc(gl.ONE, gl.ONE); this.use("light"); this.bind(0, this.norm.tex, "N"); this.bind(2, this.mask.tex, "M"); this.land(ox, oy); gl.uniform3fv(this.u("dirs[0]"), DIRV);
      gl.uniform1f(this.u("roof"), opt.roof); gl.uniform1f(this.u("steps"), opt.shadows ? 1 : 0); this.instances(n, w, h);
    }
    const hit = opt.blows, blown = hit?.sheet && (hit.n || hit.wn) ? 1 : 0; // the first picture draws one nobody sees, so that the first blow of the night waits for nothing
    if (hit?.sheet && (blown || !this.struck)) {
      this.upload(this.struckTex, hit.sheet, this.struck && this.struckBy === hit.sheet); this.struckBy = hit.sheet; gl.bindFramebuffer(gl.FRAMEBUFFER, this.hurt.fb); gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.blendFunc(gl.ONE, gl.ONE); gl.blendEquation(gl.MAX); this.use("blow"); this.bind(0, this.norm.tex, "N"); this.bind(1, this.frame, "F"); this.bind(2, this.struckTex, "H"); // the stronger one counts, two never add up to white
      if (hit.wn || !this.struck) this.instances(hit.wn || 1, w, h, hit.wn ? hit.winds : NOBLOW);
      if (hit.n || !this.struck) this.instances(hit.n || 1, w, h, hit.n ? hit.list : NOBLOW);
      gl.blendEquation(gl.FUNC_ADD); this.struck = true;
    }
    gl.disable(gl.BLEND);
    const B = parse(ambient).map((v) => v * (opt.lift ?? 1));
    this.use("mix"); this.bind(0, this.frame, "F"); this.bind(1, this.accum.tex, "A"); this.bind(2, this.norm.tex, "N"); this.bind(3, under, "G"); gl.uniform2f(this.u("px"), 1 / w, 1 / h); gl.uniform1f(this.u("quiet"), opt.quiet ?? 1); gl.uniform3f(this.u("amb"), B[0], B[1], B[2]); this.bind(4, this.mask.tex, "M"); this.bind(7, this.cast.tex, "K"); this.bind(8, this.hurt.tex, "J"); gl.uniform1f(this.u("blow"), blown); this.land(ox, oy); gl.uniform2f(this.u("size"), w, h); gl.uniform1f(this.u("low"), moon?.low ?? 1); gl.uniform3f(this.u("md"), moon?.x ?? 0, moon?.y ?? -1, moon?.len ?? 0); gl.uniform3fv(this.u("moon"), moon?.color ?? NONE);
    gl.uniform1i(this.u("vents"), sky.count ?? 0); if (sky.vents && sky.count) { const v = VENT; for (let i = 0; i < 30; i += 3) { v[i] = sky.vents[i] - ox; v[i + 1] = sky.vents[i + 1] - oy; v[i + 2] = sky.vents[i + 2]; } gl.uniform3fv(this.u("vent[0]"), v); }
    gl.uniform1f(this.u("fog"), sky.fog); gl.uniform3fv(this.u("mist"), sky.mist); { const q = sky.toll; gl.uniform4f(this.u("toll"), q ? q.x - ox : 0, q ? q.y - oy : 0, q?.r ?? 0, q?.k ?? 0); }
    gl.uniform1f(this.u("air"), opt.air); gl.uniform1f(this.u("true_"), opt.figures ?? 0); this.pass(this.lit, w, h);
    if (!opt.more) this.emit(ctx, null, 0); // more: the lit windows follow at once, one copy of the picture is enough
  }
  private struck = false; private struckBy: HTMLCanvasElement | null = null; private struckTex!: WebGLTexture; private tall = new Float32Array(MAX_O * 10); private sky: Air = DRY; private shone = 0;
  private shone_(m?: Moon | null) { this.shone = m ? Math.min(1.6, (m.color[0] + m.color[1] + m.color[2]) * 0.7) : 0; return m ?? null; } private at_ = [0, 0];
  private land(ox: number, oy: number) {
    const gl = this.gl, a = this.sky; this.at_[0] = ox; this.at_[1] = oy; this.bind(5, this.field, "S"); this.bind(6, this.noise, "Q"); gl.uniform2f(this.u("cam"), ox, oy); gl.uniform2f(this.u("grid"), GW, GH);
    gl.uniform1i(this.u("seed"), (this.map?.seed ?? 0) & 0xffffff); gl.uniform4f(this.u("wet"), a.film, a.puddle, a.edge, a.puddle > 0 ? 0.75 : 0); gl.uniform1f(this.u("tim"), a.t % 4096); gl.uniform1f(this.u("pour"), a.rain); gl.uniform1f(this.u("wild"), this.map?.baked ? 1 : 0);
  }
  /** Call right after `light`: adds what shines by itself in the ground picture, behind whoever stands before it. */
  emit(ctx: CanvasRenderingContext2D, neon: HTMLCanvasElement | null, k: number, far: HTMLCanvasElement | null = null, ring: [number, number, number] | null = null) {
    const gl = this.gl; if (neon) this.upload(this.neon, neon); if (far) this.upload(this.far, far);
    this.use("emit"); this.bind(4, this.far, "R"); gl.uniform4f(this.u("ring"), ring?.[0] ?? 0, ring?.[1] ?? 0, ring?.[2] ?? 0, far && ring ? 1 : 0); gl.uniform4fv(this.u("paces[0]"), this.sky.paces ?? NOPACE); { const t = this.sky.toll; gl.uniform4f(this.u("toll"), t ? t.x - this.at_[0] : 0, t ? t.y - this.at_[1] : 0, t?.r ?? 0, t?.k ?? 0); } this.bind(0, this.lit.tex, "F"); this.bind(1, this.neon, "E"); this.bind(2, this.norm.tex, "N"); gl.uniform1f(this.u("k"), k); this.bind(3, this.mask.tex, "M"); gl.uniform2f(this.u("size"), this.w, this.h); this.land(this.at_[0], this.at_[1]); gl.uniform1f(this.u("glint"), neon ? this.shone : 0); if (!neon) gl.uniform4f(this.u("wet"), 0, 0, 1, 0); this.pass(null, this.w, this.h);
    ctx.globalCompositeOperation = "copy"; ctx.globalAlpha = 1; ctx.drawImage(this.canvas, 0, 0); ctx.globalCompositeOperation = "source-over";
  }
  private instances(n: number, w: number, h: number, from = this.data) {
    const gl = this.gl; gl.uniform2f(this.u("size"), w, h); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, from, 0, n * 10);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
  }
  private sync: WebGLSync | null = null;
  /** Ask once before every picture: is the card still busy with the one before? */
  late() { const f = this.sync, gl = this.gl; if (!f) return false; this.sync = null; if (!this.ok) return false; const done = gl.getSyncParameter(f, gl.SYNC_STATUS) === gl.SIGNALED; gl.deleteSync(f); return !done; }
  /** The finished frame onto the screen: graded and bent pixels hard, bloom soft on top. */
  present(out: CanvasRenderingContext2D, buf: HTMLCanvasElement, scale: number, shocks: Shock[], glow: number, grade: Grade) { this.finish(out, buf, scale, shocks, glow, grade); const gl = this.gl; if (!this.sync) { this.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); } }
  private finish(out: CanvasRenderingContext2D, buf: HTMLCanvasElement, scale: number, shocks: Shock[], glow: number, grade: Grade) {
    const gl = this.gl, w = buf.width, h = buf.height;
    this.size(w, h); this.upload(this.frame, buf); gl.disable(gl.BLEND);
    const list = shocks.slice(0, 8), W = new Float32Array(32); list.forEach((s, i) => W.set([s.x, s.y, s.r, s.k], i * 4));
    this.use("end"); this.bind(0, this.frame, "F"); gl.uniform2f(this.u("size"), w, h); gl.uniform4fv(this.u("W[0]"), W); gl.uniform1i(this.u("n"), list.length); gl.uniform3fv(this.u("dark"), grade.dark); gl.uniform3fv(this.u("bright"), grade.bright); gl.uniform1f(this.u("rich"), grade.rich); this.pass(null, w, h);
    out.globalCompositeOperation = "source-over"; out.globalAlpha = 1; out.imageSmoothingEnabled = false; out.drawImage(this.canvas, 0, 0, w * scale, h * scale);
    if (glow <= 0) return;
    let src = this.frame, sw = w, sh = h;
    gl.activeTexture(gl.TEXTURE0);
    for (let i = 0; i < 3; i++) {
      const a = this.mips[i * 2], b = this.mips[i * 2 + 1];
      if (i === 0) { this.use("bright"); this.bind(0, src, "F"); gl.uniform2f(this.u("px"), 0.5 / sw, 0.5 / sh); this.pass(b, b.w, b.h); this.use("blur"); this.bind(0, b.tex, "F"); gl.uniform2f(this.u("d"), 1 / b.w, 0); this.pass(a, a.w, a.h); }
      else { this.use("blur"); this.bind(0, src, "F"); gl.uniform2f(this.u("d"), 1 / a.w, 0); this.pass(a, a.w, a.h); }
      this.use("blur"); this.bind(0, a.tex, "F"); gl.uniform2f(this.u("d"), 0, 1 / a.h); this.pass(b, b.w, b.h);
      src = b.tex; sw = b.w; sh = b.h;
    }
    const gw = this.mips[0].w, gh = this.mips[0].h;
    this.use("glow"); this.bind(0, this.mips[1].tex, "A"); this.bind(1, this.mips[3].tex, "B"); this.bind(2, this.mips[5].tex, "C"); gl.uniform1f(this.u("k"), glow); this.pass(null, gw, gh);
    out.globalCompositeOperation = "lighter"; out.imageSmoothingEnabled = true; out.drawImage(this.canvas, 0, 0, gw, gh, 0, 0, gw * 2 * scale, gh * 2 * scale); out.imageSmoothingEnabled = false; out.globalCompositeOperation = "source-over";
  }
}
