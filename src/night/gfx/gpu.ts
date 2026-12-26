// Light on the graphics card (owner 22.12.: "Grafik so hoch es nur maximal geht"). The world stays hand-made pixels on a
// 2D canvas; this lights and finishes them with WebGL2:
//  - every light really shines: walls throw soft shadows (sphere-traced through a distance field of the map), and people,
//    crates and posts throw short ones across the ground;
//  - stone and tiles have relief, figures catch a rim of light on the side it comes from;
//  - light adds up beyond white and rolls off softly instead of clipping, and hangs a little in the air;
//  - at the end bright things bloom over the hard pixels and shockwaves bend the picture.
// No WebGL2, a software renderer or a lost context: the renderer falls back to its plain multiply light.
import { MAP_H, MAP_W, TILE, T, idx, type CityMap } from "../world/map";
import type { Grade } from "./tone";

export type GpuLight = { x: number; y: number; r: number; color: string; a?: number; own?: boolean };
export type Occluder = { x: number; y: number; r: number };
export type Shock = { x: number; y: number; r: number; k: number };

const GW = MAP_W * 2, GH = MAP_H * 2, MAX_L = 400, MAX_O = 600;
const HEAD = "#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n";
const FULL = `${HEAD}uniform float flip;out vec2 uv;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=p;vec2 c=p*2.-1.;gl_Position=vec4(c.x,flip>0.5?-c.y:c.y,0,1);}`;

// Which way every pixel faces and whether it belongs to something standing on the ground.
const PREP = `${HEAD}in vec2 uv;out vec4 o;uniform sampler2D F,G;uniform vec2 px;uniform float split;
float lum(vec3 c){return dot(c,vec3(.3,.55,.15));}
float top(vec3 d){d=abs(d);return max(d.r,max(d.g,d.b));}
// The shadow under somebody's feet is ground, not a body: it is the ground under a veil of one known colour.
float body(vec2 p){if(split<.5)return 0.;vec3 f=texture(F,p).rgb,g=texture(G,p).rgb;return step(.03,top(f-g))*step(.012,top(f-mix(g,vec3(.0431,.0471,.0863),.5333)));}
void main(){float b=body(uv);vec2 n=vec2(0);
 if(b>.5){for(int i=0;i<8;i++){float a=float(i)*.785398;vec2 d=vec2(cos(a),sin(a));n+=d*(1.-body(uv+d*px*1.6));n+=d*(1.-body(uv+d*px*3.2))*.4;}float l=length(n);n=l>.01?n/l*min(1.,l*.5):n;}
 else{float l=lum(texture(F,uv-vec2(px.x,0)).rgb),r=lum(texture(F,uv+vec2(px.x,0)).rgb),u=lum(texture(F,uv-vec2(0,px.y)).rgb),d=lum(texture(F,uv+vec2(0,px.y)).rgb);n=clamp(vec2(r-l,d-u)*3.2,-1.,1.);}
 o=vec4(n*.5+.5,b,1);}`;

const LV = `${HEAD}layout(location=0) in vec4 a;layout(location=1) in vec4 c;layout(location=2) in vec2 e;uniform vec2 size;out vec2 p;flat out vec4 L;flat out vec4 C;flat out vec2 E;
void main(){vec2 q=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.;p=a.xy+q*a.z;L=a;C=c;E=e;gl_Position=vec4(p/size*2.-1.,0,1);}`;
const LF = `${HEAD}in vec2 p;flat in vec4 L;flat in vec4 C;flat in vec2 E;out vec4 o;uniform sampler2D N,S,M;uniform vec2 size,cam,grid;uniform float roof,steps;
float sd(vec2 w){return (texture(S,w/8./grid).r-.5)*128.;}
void main(){vec2 v=L.xy-p;float D=length(v),k=D/L.z;if(k>=1.)discard;
 float f=k<.35?1.-k*.9429:.67*(1.-(k-.35)/.65);
 vec4 n=texture(N,p/size);bool body=n.b>.5;vec2 dir=v/max(D,.001);
 vec2 w=floor(p)+.5+cam;ivec2 cell=ivec2(w/8.);vec4 s=texelFetch(S,clamp(cell,ivec2(0),ivec2(grid)-1),0);float drop=s.g*255.;
 float sh=1.;
 if(E.y>.5){
  if(drop>200.)sh=mix(roof,max(roof,.75),smoothstep(-13.,-1.,sd(w)));
  else{
   // A wall face is lit like the ground at its foot.
   vec2 a=w;if(drop>.5)a.y=(floor(w.y/8.)+drop)*8.+4.;
   if(body)a.y+=0.;
   vec2 b=vec2(L.x+cam.x,E.x+cam.y),q=b-a;float Q=length(q);vec2 qd=q/max(Q,.001);float t=2.;
   for(int i=0;i<26;i++){if(t>Q-5.)break;float d=sd(a+qd*t);sh=min(sh,d/(6.*t/Q+.6));if(sh<.02)break;t+=clamp(d,2.5,40.);}
   sh=smoothstep(0.,1.,clamp(sh,0.,1.));
  }}
 if(!body&&C.a>.5&&steps>.5&&drop<.5&&sh>.02){float occ=0.,j=fract(dot(floor(p),vec2(.5,.25)))*1.6;
  for(float i=0.;i<11.;i++){float t=1.5+i*3.3+j;if(t>D-7.)break;occ=max(occ,texture(M,(p+dir*t)/size).r*(1.-t*t/1600.));}
  sh*=1.-occ*.94;}
 float g=dot(n.rg*2.-1.,dir),z=min(1.,D/14.);
 float face=body?1.+z*(max(g,0.)*.5-max(-g,0.)*.35):1.+z*clamp(g,-.6,.9)*.75;
 o=vec4(C.rgb*f*sh*max(face,.15),1);}`;

const OF = `${HEAD}in vec2 p;flat in vec4 L;flat in vec4 C;flat in vec2 E;out vec4 o;void main(){vec2 d=(p-L.xy)/vec2(L.z,L.z*.62);o=vec4(smoothstep(1.,.6,length(d)));}`;

// The ground is one step quieter than whoever stands on it: grains of a pixel or two melt into the tone around them while
// every real edge stays, colours give a little, and right beside an ink outline it goes dark, so a figure has one closed
// edge on a pale wall as on black asphalt. The pictures of the ground themselves stay as they are.
const MIX = `${HEAD}in vec2 uv;out vec4 o;uniform sampler2D F,A,N,G;uniform vec3 amb;uniform vec2 px;uniform float air,true_,quiet;
float top(vec3 d){d=abs(d);return max(d.r,max(d.g,d.b));}
vec3 calm(vec3 c){vec3 g=texture(G,uv).rgb,s=g,all=vec3(0);float w=1.,like=0.;
 for(int i=0;i<12;i++){vec2 d=i<8?vec2(ivec2(i<3?i-1:i==3?-1:i==4?1:i-6,i<3?-1:i<5?0:1)):i<10?vec2(i==8?-2:2,0):vec2(0,i==10?-2:2);
  vec3 v=texture(G,uv+d*px).rgb;float k=1.-step(.085,top(v-g));s+=v*k;w+=k;if(i<8){all+=v;like+=k;}}
 vec3 m=like<1.5?all/8.:s/w;m=mix(vec3(dot(m,vec3(.3,.55,.15))),m,.9);
 float ink=0.;for(int i=0;i<4;i++){vec2 q=uv+vec2(i==0?-1:i==1?1:0,i==2?-1:i==3?1:0)*px;vec3 f=texture(F,q).rgb;ink=max(ink,step(.5,texture(N,q).b)*(1.-step(.17,max(f.r,max(f.g,f.b)))));}
 return (c+(m-g)*quiet)*(1.-.5*ink*quiet);}
void main(){float b=texture(N,uv).b;vec3 c=texture(F,uv).rgb;if(quiet>0.&&b<.5)c=max(calm(c),0.);vec3 l=texture(A,uv).rgb,t=mix(amb,vec3(dot(amb,vec3(.3,.55,.15))),b*true_)*(1.+b*.55)+l;
 vec3 over=max(t-1.,0.);t=min(t,1.)+over*mix(.5,.2,b)/(1.+over*mix(.8,1.2,b))*(1.-.85*smoothstep(.45,.9,dot(c,vec3(.3,.55,.15))));
 vec3 x=c*t;x+=l*air*(1.-dot(c,vec3(.33)));
 float m=max(x.r,max(x.g,x.b));if(m>.92)x=mix(x,vec3(m),clamp((m-.92)*.35,0.,.35));
 // Pale fur and cloth keep their folds in full light: above the knee a body is pressed together below white, hue kept.
 float k=.62,top=.93;m=max(x.r,max(x.g,x.b));if(b>.5&&m>k)x*=(k+(top-k)*(1.-exp(-(m-k)/(top-k))))/m;
 if(b<.5&&quiet>0.){float q=max(x.r,max(x.g,x.b)),y=.5;if(q>y)x*=mix(1.,(y+(.86-y)*(1.-exp(-(q-y)/(.86-y))))/q,quiet);}
 o=vec4(x,1);}`;

// Lit windows and neon of the ground on top of the night, but only where nobody stands in front of them.
const EMIT = `${HEAD}in vec2 uv;out vec4 o;uniform sampler2D F,E,N;uniform float k;
void main(){vec3 c=texture(F,uv).rgb;vec4 e=texture(E,uv);o=vec4(mix(c,max(c,e.rgb),e.a*k*(1.-step(.5,texture(N,uv).b))),1);}`;

const BRIGHT = `${HEAD}in vec2 uv;out vec4 o;uniform sampler2D F;uniform vec2 px;void main(){vec3 c=vec3(0);for(int j=0;j<2;j++)for(int i=0;i<2;i++){vec3 s=texture(F,uv+(vec2(i,j)*2.-1.)*px).rgb;float m=max(s.r,max(s.g,s.b)),mn=min(s.r,min(s.g,s.b));c+=s*smoothstep(.62,1.,m*(.82+.3*(m-mn)));}o=vec4(c*.25,1);}`;
const BLUR = `${HEAD}in vec2 uv;out vec4 o;uniform sampler2D F;uniform vec2 d;void main(){vec3 c=texture(F,uv).rgb*.227;c+=(texture(F,uv+d*1.385).rgb+texture(F,uv-d*1.385).rgb)*.316;c+=(texture(F,uv+d*3.231).rgb+texture(F,uv-d*3.231).rgb)*.0703;o=vec4(c,1);}`;
const GLOW = `${HEAD}in vec2 uv;out vec4 o;uniform sampler2D A,B,C;uniform float k;void main(){vec3 g=(texture(A,uv).rgb*.45+texture(B,uv).rgb*.5+texture(C,uv).rgb*.6)*k;o=vec4(g/(1.+1.8*max(g.r,max(g.g,g.b))),1);}`;
const END = `${HEAD}in vec2 uv;out vec4 o;uniform sampler2D F;uniform vec2 size;uniform vec4 W[8];uniform int n;uniform vec3 dark,bright;uniform float rich;
void main(){vec2 p=uv*size,m=vec2(0);float s=0.;for(int i=0;i<n;i++){vec2 v=(p-W[i].xy)*vec2(1,1.25);float d=length(v),w=9.+W[i].z*.08,q=(d-W[i].z)/w;float b=exp(-q*q)*W[i].w;m-=v/max(d,1.)*b*9.;s+=b;}
 vec2 q=(floor(p+m)+.5)/size;vec3 c=texture(F,q).rgb;if(s>.02){vec2 e=vec2(floor(s*2.5+.4),0)/size;c.r=texture(F,q+e).r;c.b=texture(F,q-e).b;}
 float l=dot(c,vec3(.3,.58,.12));c=mix(vec3(l),c,rich);c+=dark*(1.-l);c+=bright*l;c=mix(c,c*c*(3.-2.*c),.22);o=vec4(c,1);}`;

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
  private frame!: WebGLTexture; private ground!: WebGLTexture; private field!: WebGLTexture; private neon!: WebGLTexture;
  private norm!: Target; private accum!: Target; private mask!: Target; private lit!: Target; private mips: Target[] = [];
  private buf!: WebGLBuffer; private vao!: WebGLVertexArrayObject; private none!: WebGLVertexArrayObject;
  private data = new Float32Array(Math.max(MAX_L, MAX_O) * 10);
  private drop = new Uint8Array(GW * GH);
  private map: CityMap | null = null; private uploaded: CityMap | null = null; private bytes = new Uint8Array(GW * GH * 2);
  private w = 0; private h = 0; private split = false;

  constructor(force = false) {
    const gl = this.canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: !force });
    if (!gl) return;
    this.gl = gl;
    const info = gl.getExtension("WEBGL_debug_renderer_info"), name = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "");
    if (!force && /swiftshader|llvmpipe|software|basic render/i.test(name)) return;
    this.canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.ok = false; });
    this.canvas.addEventListener("webglcontextrestored", () => { this.prog.clear(); this.w = this.h = 0; this.uploaded = null; this.split = false; this.norm = this.accum = this.mask = this.lit = undefined!; this.mips = []; this.ok = this.init(); }); // nothing of the old context is left to delete
    this.ok = this.init();
  }
  private init() {
    const gl = this.gl;
    if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) return false;
    try {
      for (const [k, v, f] of [["prep", FULL, PREP], ["light", LV, LF], ["occ", LV, OF], ["mix", FULL, MIX], ["emit", FULL, EMIT], ["bright", FULL, BRIGHT], ["blur", FULL, BLUR], ["glow", FULL, GLOW], ["end", FULL, END]] as const) this.compile(k, v, f);
    } catch (e) { console.warn("GPU light off:", e); return false; }
    this.none = gl.createVertexArray()!; this.vao = gl.createVertexArray()!; this.buf = gl.createBuffer()!;
    gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    for (const [i, n, at] of [[0, 4, 0], [1, 4, 16], [2, 2, 32]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, at); gl.vertexAttribDivisor(i, 1); }
    this.field = this.texture(gl.LINEAR);
    this.frame = this.texture(gl.NEAREST); this.ground = this.texture(gl.NEAREST); this.neon = this.texture(gl.NEAREST);
    return true;
  }
  private compile(key: string, v: string, f: string) {
    const gl = this.gl, p = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(`${key}: ${gl.getShaderInfoLog(s)}`); gl.attachShader(p, s); }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`${key}: ${gl.getProgramInfoLog(p)}`);
    this.prog.set(key, { p, u: new Map() });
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
    for (const t of [this.norm, this.accum, this.mask, this.lit, ...this.mips]) if (t) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); }
    this.w = this.canvas.width = w; this.h = this.canvas.height = h;
    this.norm = this.target(w, h, false, gl.NEAREST); this.accum = this.target(w, h, true, gl.NEAREST); this.mask = this.target(w, h, false, gl.LINEAR); this.lit = this.target(w, h, false, gl.NEAREST);
    this.mips = [2, 4, 8].flatMap((k) => [0, 1].map(() => this.target(Math.max(1, Math.ceil(w / k)), Math.max(1, Math.ceil(h / k)), true, gl.LINEAR)));
  }
  private upload(tex: WebGLTexture, src: HTMLCanvasElement) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src); }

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
      this.bytes[i * 2] = Math.max(0, Math.min(255, Math.round((0.5 + d / 128) * 255)));
      // More than five tiles of wall below it: a roof, not a face.
      this.bytes[i * 2 + 1] = this.drop[i] > 10 ? 255 : this.drop[i];
    }
    this.uploaded = null;
  }
  private fieldReady() {
    if (this.redo) for (const t0 = performance.now(); performance.now() - t0 < 1.5;) if (this.redo.next().done) { this.redo = null; break; }
    if (this.uploaded === this.map) return;
    const gl = this.gl; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.field); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, GW, GH, 0, gl.RG, gl.UNSIGNED_BYTE, this.bytes); this.uploaded = this.map;
  }
  /** The picture before anything stands on it: what differs later is a body. */
  under(buf: HTMLCanvasElement) { if (!this.ok) return; this.size(buf.width, buf.height); this.upload(this.ground, buf); this.split = true; }

  /** Lights the frame in place. */
  light(ctx: CanvasRenderingContext2D, buf: HTMLCanvasElement, ambient: string, lights: GpuLight[], occ: Occluder[], ox: number, oy: number, opt: { roof: number; air: number; shadows: boolean; lift?: number; figures?: number; quiet?: number }) {
    const gl = this.gl, w = buf.width, h = buf.height, d = this.data;
    this.size(w, h); this.fieldReady(); this.upload(this.frame, buf);
    gl.disable(gl.BLEND);
    this.use("prep"); this.bind(0, this.frame, "F"); this.bind(1, this.split ? this.ground : this.frame, "G"); gl.uniform2f(this.u("px"), 1 / w, 1 / h); gl.uniform1f(this.u("split"), this.split ? 1 : 0); this.pass(this.norm, w, h);
    const under = this.split ? this.ground : this.frame; this.split = false;
    gl.enable(gl.BLEND);
    // Feet of everything that stands.
    let n = 0;
    if (opt.shadows) for (const o of occ) { const x = o.x - ox, y = o.y - oy; if (n >= MAX_O || x < -50 || y < -50 || x > w + 50 || y > h + 50) continue; d.set([x, y, o.r, 0, 0, 0, 0, 0, 0, 0], n++ * 10); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.mask.fb); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    if (n) { gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE); this.use("occ"); this.instances(n, w, h); gl.blendEquation(gl.FUNC_ADD); }
    // The lights.
    n = 0;
    for (const s of lights) {
      const x = s.x - ox, y = s.y - oy, a = s.a ?? 1;
      if (n >= MAX_L || a <= 0.01 || x + s.r < 0 || y + s.r < 0 || x - s.r > w || y - s.r > h) continue;
      const c = parse(s.color), gx = Math.floor(s.x / 8), gy = Math.floor(s.y / 8);
      // A light on a wall shines from the wall's foot.
      let sy = y, cast = 1;
      if (gx >= 0 && gy >= 0 && gx < GW && gy < GH) { const q = this.drop[gy * GW + gx]; if (q > 12) cast = 0; else if (q) sy = (gy + q) * 8 + 9 - oy; } else cast = 0;
      d.set([x, y, Math.max(4, s.r), 0, c[0] * a, c[1] * a, c[2] * a, s.own ? 0 : 1, sy, cast], n++ * 10);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.accum.fb); gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT);
    if (n) {
      gl.blendFunc(gl.ONE, gl.ONE); this.use("light"); this.bind(0, this.norm.tex, "N"); this.bind(1, this.field, "S"); this.bind(2, this.mask.tex, "M");
      gl.uniform2f(this.u("cam"), ox, oy); gl.uniform2f(this.u("grid"), GW, GH); gl.uniform1f(this.u("roof"), opt.roof); gl.uniform1f(this.u("steps"), opt.shadows ? 1 : 0); this.instances(n, w, h);
    }
    gl.disable(gl.BLEND);
    const m = parse(ambient).map((v) => v * (opt.lift ?? 1));
    this.use("mix"); this.bind(0, this.frame, "F"); this.bind(1, this.accum.tex, "A"); this.bind(2, this.norm.tex, "N"); this.bind(3, under, "G"); gl.uniform2f(this.u("px"), 1 / w, 1 / h); gl.uniform1f(this.u("quiet"), opt.quiet ?? 1); gl.uniform3f(this.u("amb"), m[0], m[1], m[2]); gl.uniform1f(this.u("air"), opt.air); gl.uniform1f(this.u("true_"), opt.figures ?? 0); this.pass(this.lit, w, h);
    this.emit(ctx, null, 0);
  }
  /** Call right after `light`: adds what shines by itself in the ground picture, behind whoever stands before it. */
  emit(ctx: CanvasRenderingContext2D, neon: HTMLCanvasElement | null, k: number) {
    const gl = this.gl; if (neon) this.upload(this.neon, neon);
    this.use("emit"); this.bind(0, this.lit.tex, "F"); this.bind(1, this.neon, "E"); this.bind(2, this.norm.tex, "N"); gl.uniform1f(this.u("k"), k); this.pass(null, this.w, this.h);
    ctx.globalCompositeOperation = "copy"; ctx.globalAlpha = 1; ctx.drawImage(this.canvas, 0, 0); ctx.globalCompositeOperation = "source-over";
  }
  private instances(n: number, w: number, h: number) {
    const gl = this.gl; gl.uniform2f(this.u("size"), w, h); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, n * 10);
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
