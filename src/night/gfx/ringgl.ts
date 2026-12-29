// The borders that fill the whole picture - high water, fog off the harbour, the wall of fire - painted by the graphics
// card. In JavaScript each of them cost up to one and a half milliseconds a frame and one more picture sent up. Everything
// is worked out in whole numbers from the same noise and the same steps of colour, so it is the same picture; where one is
// left to a root (inside a bank of fog, round a keeper) a lone pixel may take the next tone. The painters in gfx/airart and
// gfx/firering stay as they are for a browser without WebGL2. The result goes back with one drawImage, at the place in the
// order of the picture where they always painted.
type C = CanvasRenderingContext2D;
/** Somebody who lights the fog up from inside: middle, reach, how much, and his five steps of colour. */
export type Glow = { x: number; y: number; R: number; k: number; tone: Uint32Array };

const HEAD = "#version 300 es\nprecision highp float;precision highp int;precision highp usampler2D;precision highp isampler2D;";
const FULL = `${HEAD}void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;
// N: the noise. L: for every shade of it (across) how far out, squared, each step begins. P: the colours. at: noise under the middle, drift.
const PIC = `${HEAD}uniform usampler2D N;uniform isampler2D L;uniform vec4 P[21];uniform ivec2 mid,wrap,drift;uniform int high;out vec4 o;
int n(int x,int y){return int(texelFetch(N,ivec2(x&127,y&127),0).r);}int L_(int m,int k){return texelFetch(L,ivec2(m,k),0).r;}ivec2 here(){return ivec2(int(gl_FragCoord.x),high-1-int(gl_FragCoord.y));}`;
const WATER = `${PIC}void main(){ivec2 p=here(),d=p-mid;int dd=d.x*d.x+d.y*d.y,m=n(p.x+wrap.x+drift.x,p.y+wrap.y+drift.y);
if(dd<L_(m,0)){o=vec4(0.);return;}if(dd<L_(m,1)){o=P[0];return;}if(dd<L_(m,2)){o=P[1];return;}
int q=n(p.x+wrap.x-drift.y,p.y*2+wrap.y-drift.x);o=abs(m+q-256)<9?P[2]:dd<L_(m,3)?P[3]:dd<L_(m,4)?P[4]:P[5];}`;
const FOG = `${PIC}uniform ivec2 me;uniform vec4 W[2];uniform float R0,rr;void main(){ivec2 p=here(),d=p-mid,e=p-me,w=p+wrap;int dd=d.x*d.x+d.y*d.y,dq=25*e.x*e.x+36*e.y*e.y,m=(n(w.x+drift.x,w.y+drift.y)+n(w.x-drift.x*2,w.y-drift.y*2))>>1;
if(dd>=L_(m,4)){int v=n(w.x+57-drift.x,w.y+41+drift.y*2);float f=sqrt(float(dd))-rr+float(m-118)/7.;int q=1+int(min(f,90.)/34.+float(290-m-v)/(52.+min(f,120.)*.6));o=P[dd<L_(m,5)?0:clamp(q,1,5)];return;}
int t=6;float s=0.;bool lit=false;for(int i=0;i<2;i++){vec2 b=vec2(p)-W[i].xy;float q=dot(b,b),R=W[i].z;if(q<R*R){float u=1.-sqrt(q)/R;s+=u*(2.2+W[i].w*2.4);lit=true;if(W[i].w>0.&&u+float(m-128)/500.>.1)t=11+5*i;}}
int k;if(lit)k=clamp(int(ceil((sqrt(float(dq)/25.)-R0)/27.+float(m-128)/46.-s)),0,4);else k=dq<=L_(m,0)?0:dq<=L_(m,1)?1:dq<=L_(m,2)?2:dq<=L_(m,3)?3:4;o=k==0?vec4(0.):P[t+k];}`;
// The fire stands on the rim in columns, two pixels wide; the hottest pixel wins, and here the depth buffer sees to that.
const FIRE_V = `${HEAD}layout(location=0) in ivec2 foot;uniform ivec2 size;flat out int low;flat out int slot;
void main(){low=foot.y;slot=gl_InstanceID;vec2 p=vec2(foot.x+(gl_VertexID&1)*2,foot.y+1-(gl_VertexID>>1)*54)/vec2(size);gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);}`;
const FIRE = `${HEAD}uniform usampler2D N;uniform vec4 P[37];uniform int high;flat in int low;flat in int slot;out vec4 o;
void main(){int v=int(texelFetch(N,ivec2(low-(high-1-int(gl_FragCoord.y)),slot),0).r);if(v==0)discard;gl_FragDepth=1.-float(v)/64.;o=P[v];}`;

type Prog = { p: WebGLProgram; u: Map<string, WebGLUniformLocation | null> };
export class RingGl {
  readonly canvas = document.createElement("canvas"); ok = false;
  private gl!: WebGL2RenderingContext; private progs = new Map<string, Prog>(); private now!: Prog;
  private noise: WebGLTexture | null = null; private limits: WebGLTexture | null = null; private heat: WebGLTexture | null = null; private feet: WebGLBuffer | null = null; private none: WebGLVertexArrayObject | null = null; private vao: WebGLVertexArrayObject | null = null;
  private lims = new Int32Array(256 * 6); private limKey = "-"; private hot = -1; private colors = new Float32Array(37 * 4); private who = new Float32Array(8);
  constructor() {
    const gl = this.canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: true, stencil: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true }); if (!gl) return;
    this.gl = gl; const info = gl.getExtension("WEBGL_debug_renderer_info"); if (/swiftshader|llvmpipe|software|basic render/i.test(String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : ""))) return;
    this.canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.ok = false; });
    this.canvas.addEventListener("webglcontextrestored", () => { this.progs.clear(); this.noise = this.limits = this.heat = this.feet = this.none = this.vao = null; this.limKey = "-"; this.hot = -1; this.ok = true; });
    this.ok = true;
  }
  /** Programs are made when first asked for; gfx/warm asks for all of them while the first town is loading. */
  private use(key: "water" | "fog" | "fire") {
    const gl = this.gl; let q = this.progs.get(key);
    if (!q) {
      const p = gl.createProgram()!; for (const [type, src] of [[gl.VERTEX_SHADER, key === "fire" ? FIRE_V : FULL], [gl.FRAGMENT_SHADER, key === "fire" ? FIRE : key === "fog" ? FOG : WATER]] as const) { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { if (!gl.isContextLost()) console.warn("ring painter off:", key, gl.getProgramInfoLog(p)); this.ok = false; return false; }
      this.progs.set(key, (q = { p, u: new Map() }));
    }
    gl.useProgram(q.p); this.now = q; return true;
  }
  /** Draws one empty picture with it, tables and all, so that the card has everything it needs before the first fight. */
  ready(key: "water" | "fog", noise: Uint8Array) { if (!this.ok || !this.use(key)) return; const gl = this.gl; this.begin(this.canvas.width, this.canvas.height); this.common(noise, "", (l) => l.fill(0), 0, 0, 0, 0, 1); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  private u(name: string) { let l = this.now.u.get(name); if (l === undefined) this.now.u.set(name, (l = this.gl.getUniformLocation(this.now.p, name))); return l; }
  private bind(unit: number, tex: WebGLTexture, name: string) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(this.u(name), unit); }
  private grid(unit: number, format: number, w: number, h: number) { // a table of numbers, read pixel by pixel
    const gl = this.gl, t = gl.createTexture()!; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); gl.texStorage2D(gl.TEXTURE_2D, 1, format, w, h); return t;
  }
  /** Colours as the canvas keeps them: multiplied by their alpha, whole steps of 255. */
  private paint(lists: Uint32Array[], n: number) { const f = this.colors; let o = 0; for (const l of lists) for (const v of l) { const a = v >>> 24; for (const s of [0, 8, 16]) f[o++] = Math.round((((v >>> s) & 255) * a) / 255) / 255; f[o++] = a / 255; } this.gl.uniform4fv(this.u("P[0]"), f, 0, n * 4); }
  /** Another size is a new canvas: several milliseconds, better spent before the fight (ui/rehearse). */
  size(w: number, h: number) { const cv = this.canvas; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
  private begin(w: number, h: number) { const gl = this.gl; this.size(w, h); gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); }
  /** The noise, the table of steps, where the middle is. `fill` writes the table when `key` says that it is another one. */
  private common(noise: Uint8Array, key: string, fill: (l: Int32Array) => void, cx: number, cy: number, ax: number, ay: number, h: number) {
    const gl = this.gl; if (!this.noise) { this.noise = this.grid(0, gl.R8UI, 128, 128); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 128, 128, gl.RED_INTEGER, gl.UNSIGNED_BYTE, noise); }
    this.limits ??= this.grid(1, gl.R32I, 256, 6); this.bind(0, this.noise, "N"); this.bind(1, this.limits, "L");
    if (this.limKey !== key) { this.limKey = key; fill(this.lims); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, 6, gl.RED_INTEGER, gl.INT, this.lims); }
    gl.uniform2i(this.u("mid"), cx, cy); gl.uniform2i(this.u("wrap"), -cx & 127, -cy & 127); gl.uniform2i(this.u("drift"), ax, ay); gl.uniform1i(this.u("high"), h); gl.bindVertexArray((this.none ??= gl.createVertexArray()));
  }
  water(c: C, noise: Uint8Array, colors: Uint32Array, cx: number, cy: number, rr: number, w: number, h: number, ax: number, ay: number) {
    if (!this.ok || !this.use("water")) return false; const gl = this.gl; this.begin(w, h);
    this.common(noise, `water${rr}`, (l) => waterSteps(l, rr), cx, cy, ax, ay, h); this.paint([colors], 6); gl.drawArrays(gl.TRIANGLES, 0, 3); c.drawImage(this.canvas, 0, 0); return true;
  }
  fog(c: C, noise: Uint8Array, wall: Uint32Array, tone: Uint32Array, who: Glow[], cx: number, cy: number, rr: number, x0: number, y0: number, R0: number, w: number, h: number, ax: number, ay: number) {
    if (!this.ok || who.length > 2 || !this.use("fog")) return false; const gl = this.gl; this.begin(w, h);
    this.common(noise, `fog${rr}:${R0}`, (l) => fogSteps(l, rr, R0), cx, cy, ax, ay, h); this.paint([wall, tone, ...who.map((q) => q.tone)], 21);
    this.who.fill(0); who.forEach((q, i) => this.who.set([q.x, q.y, q.R, q.k], i * 4)); gl.uniform4fv(this.u("W[0]"), this.who); gl.uniform2i(this.u("me"), x0, y0); gl.uniform1f(this.u("R0"), R0); gl.uniform1f(this.u("rr"), rr);
    gl.drawArrays(gl.TRIANGLES, 0, 3); c.drawImage(this.canvas, 0, 0); return true;
  }
  /** `feet`: x and y of every column (far off the picture for one that is left out). `tick` names the state of `heat`, so that it is only sent up when it has moved on. */
  fire(c: C, heat: Uint8Array, slots: number, high: number, tick: number, feet: Int16Array, ramp: Uint32Array, w: number, h: number) {
    if (!this.ok || !this.use("fire")) return false; const gl = this.gl; this.begin(w, h);
    if (!this.heat) { this.heat = this.grid(0, gl.R8UI, high, slots); this.hot = -1; } this.bind(0, this.heat, "N");
    if (this.hot !== tick) { this.hot = tick; gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, high, slots, gl.RED_INTEGER, gl.UNSIGNED_BYTE, heat); }
    if (!this.vao) { this.vao = gl.createVertexArray()!; this.feet = gl.createBuffer()!; gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.feet); gl.bufferData(gl.ARRAY_BUFFER, feet.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribIPointer(0, 2, gl.SHORT, 0, 0); gl.vertexAttribDivisor(0, 1); }
    gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.feet); gl.bufferSubData(gl.ARRAY_BUFFER, 0, feet);
    this.paint([ramp], ramp.length); gl.uniform2i(this.u("size"), w, h); gl.uniform1i(this.u("high"), h);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, slots); c.drawImage(this.canvas, 0, 0); return true;
  }
}
let one: RingGl | null = null;
/** The one painter for all of them, or null where it cannot be had. `?noring` in the address paints in JavaScript, to compare. */
export const ringGl = () => { if (!one) { one = new RingGl(); if (new URLSearchParams(location.search).has("noring")) one.ok = false; } return one.ok ? one : null; };

/** The smallest whole number of squared pixels that is as far out as `at` asks for: exactly where the sum in `f` turns. */
function turn(f: (dd: number) => boolean, near: number) { let v = near <= 0 ? 0 : Math.ceil(near * near); while (v > 0 && f(v - 1)) v--; while (!f(v)) v++; return v; }
/** Where the water begins for each of the 256 shades of the noise, then the foam's end, the lip's, the shoal's and the middle's. */
export function waterSteps(l: Int32Array, rr: number) { [0, 2, 5, 16, 44].forEach((T, k) => { for (let m = 0; m < 256; m++) l[k * 256 + m] = turn((dd) => Math.sqrt(dd) - rr + (m - 128) / 24 >= T, T + rr - (m - 128) / 24); }); }
/** The four steps of the fog round the player (in 25ths, there a circle is a little flat), then where the bank begins and its white rim ends. */
export function fogSteps(l: Int32Array, rr: number, R0: number) {
  for (let m = 0; m < 256; m++) {
    for (let k = 0; k < 4; k++) { const T = R0 + 27 * (k - (m - 128) / 46); l[k * 256 + m] = T < 0 ? -1 : Math.floor(T * T * 25 + 1e-6); }
    const g = (dd: number) => Math.sqrt(dd) - rr + (m - 118) / 7; l[1024 + m] = turn((dd) => g(dd) > 0, rr - (m - 118) / 7); l[1280 + m] = turn((dd) => g(dd) >= 3, rr + 3 - (m - 118) / 7);
  }
}
