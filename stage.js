/* 首頁的液態玻璃螢幕。一片厚玻璃浮在深色水面上：邊緣折射、色散、高光，水面倒影，以及底部的玻璃切換器。
   螢幕與切換器的位置都讀自網頁排版（#slab、#reel），這裡只負責畫。 */
const FRAG = `#version 300 es
precision highp float;
uniform vec2 R; uniform float T,M,O,D,rad,bev; uniform sampler2D A,B; uniform vec4 fa,fb,S,G,H; uniform vec2 tilt,light;
out vec4 o;
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
vec2 nor(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;vec2 s=vec2(p.x<0.?-1.:1.,p.y<0.?-1.:1.);if(q.x>0.&&q.y>0.)return normalize(q+1e-4)*s;return q.x>q.y?vec2(s.x,0.):vec2(0.,s.y);}
vec3 film(vec2 q,float l){vec2 u=clamp(q*.5+.5,.002,.998);return mix(textureLod(A,fa.xy*u+fa.zw,l).rgb,textureLod(B,fb.xy*u+fb.zw,l).rgb,M);}
/* 傾斜的玻璃板：從鏡頭射線求板面座標 */
vec2 local(vec2 p){float P=S.z*3.2;vec2 s=sin(tilt),c=cos(tilt);vec3 u=vec3(c.x,0.,-s.x),v=vec3(s.x*s.y,c.y,c.x*s.y),n=cross(u,v);vec3 ro=vec3(0.,0.,P),rd=vec3(p,-P);float t=-dot(ro,n)/dot(rd,n);vec3 h=ro+rd*t;return vec2(dot(h,u),dot(h,v));}
vec4 slab(vec2 p,float lod){
  vec2 l=local(p),h=S.zw;float d=box(l,h,rad);if(d>2.*D)return vec4(0.);
  vec2 n=nor(l,h,rad);float e=clamp(1.+d/bev,0.,1.),k=(1.-sqrt(1.-e*e*.985))*bev*2.1;
  vec3 c=vec3(film((l-n*k*.86)/h,lod).r,film((l-n*k)/h,lod).g,film((l-n*k*1.14)/h,lod).b);
  c*=1.-.10*smoothstep(.2,.8,e)*(1.-smoothstep(.8,1.,e));
  float f=dot(n,light);
  c+=(vec3(.85,.93,1.)*.4+film(l/h*.9,5.)*.8)*pow(abs(f),3.)*smoothstep(.5,1.,e)*(f>0.?.6:.42);
  c+=vec3(1.)*exp(-abs(d+1.3*D)/(.9*D))*(.10+.72*pow(max(f,0.),3.)+.42*pow(max(-f,0.),4.));
  float g=(l.x*light.x+l.y*light.y)/S.z;c+=.055*smoothstep(.12,.7,g)*(1.-e);
  return vec4(c,smoothstep(.8*D,-.8*D,d));}
vec3 scene(vec2 p,float lod){
  vec2 q=p-S.xy;float fl=S.w+min(S.w*.36,74.*D),d=box(q,S.zw,rad);
  vec3 c=vec3(.043,.039,.047);
  vec3 near=mix(film(clamp(q/S.zw,-1.,1.),7.),film(vec2(0.),9.),.45);
  c+=near*exp(-max(d,0.)/(S.w*.7))*.52*O;
  if(q.y>fl){float y=q.y-fl,w=y/S.w;
    vec2 r=vec2(q.x+(sin(y*.11/D+T*1.1)+sin(y*.043/D-T*.7+q.x*.004/D))*w*7.*D,fl-y*1.25+sin(q.x*.012/D+T*.9+y*.05/D)*w*9.*D);
    c*=mix(1.,.6,smoothstep(0.,.35,w));vec4 m=slab(r,2.+w*3.);c=mix(c,m.rgb*.8+c*.3,m.a*.7*exp(-w*1.9)*O);
    float rp=sin(y*.16/D+T*1.3+sin(q.x*.006/D+T*.5)*2.)*.5+.5;c+=near*.12*rp*rp*exp(-w*2.4)*exp(-abs(q.x)/(S.z*.9));}
  vec4 s=slab(q,lod);return mix(c,s.rgb*O,s.a*smoothstep(0.,.15,O));}
vec3 glass(vec2 p,vec4 g,float lod,float mag){vec2 l=p-g.xy;float r=g.w,d=box(l,g.zw,r);vec2 n=nor(l,g.zw,r);float e=clamp(1.+d/(r*.85),0.,1.),k=(1.-sqrt(1.-e*e*.98))*r*mag;
  return vec3(scene(p-n*k*.85,lod).r,scene(p-n*k,lod).g,scene(p-n*k*1.15,lod).b);}
/* 亮部壓暗，讓上面的白字在任何畫面都看得清楚 */
vec3 calm(vec3 c,float m){return c*min(1.,m/max(dot(c,vec3(.3,.59,.11)),.001));}
float rim(vec2 p,vec4 g){vec2 l=p-g.xy;float d=box(l,g.zw,g.w),f=dot(nor(l,g.zw,g.w),light);return exp(-abs(d+D)/(.8*D))*(.22+.75*pow(max(f,0.),1.5)+.45*pow(max(-f,0.),2.));}
void main(){
  vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);vec3 c;
  float dg=box(p-G.xy,G.zw,G.w),dh=box(p-H.xy,H.zw,H.w);
  if(dg<D){
    vec3 b=calm(glass(p,G,2.6,1.7)*.52+.045,.27);
    if(dh<D){vec3 t=calm(glass(p,H,1.2,1.5)*.6+.17,.36);b=mix(b,t,smoothstep(D,-D,dh));}
    b+=rim(p,H)*.55*step(dh,D)+rim(p,G)*.8;
    c=mix(scene(p,0.),b,smoothstep(.7*D,-.7*D,dg));
  }else{c=scene(p,0.);c*=1.-.42*exp(-max(dg-2.*D,0.)/(16.*D)); }
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;
  float a=smoothstep(R.y,R.y-140.*D,p.y);o=vec4(max(c,0.)*a,a);}`;

function Stage(cv, slabEl, barEl, calm) {
  const gl = cv.getContext('webgl2', { alpha: true, antialias: false });
  if (!gl) return null;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram();
  try { gl.attachShader(pr, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(p,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); } catch (e) { console.warn(e); return null; }
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr); gl.bindVertexArray(gl.createVertexArray());
  const U = {}; 'R T M O D rad bev A B fa fb S G H tilt light'.split(' ').forEach(k => U[k] = gl.getUniformLocation(pr, k));
  const tex = {}, blank = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, blank); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([11, 10, 12, 255]));
  const load = (f, cb) => { if (tex[f.id]) return cb(tex[f.id]); const im = new Image(); im.onload = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      cb(tex[f.id] = { t, a: im.naturalWidth / im.naturalHeight, pos: f.pos.split(' ').map(x => parseFloat(x) / 100) }); }; im.src = STILL[f.still]; };
  let a = null, b = null, mix = 1, D = 1, S = [0, 0, 1, 1], G = [0, 0, 1, 1], goal = null, th = null, vel = 0, visible = true, raf = 0, last = 0, clock = 0, want = '';
  let open = 1, delay = 0; const aim = [0, 0], cur = [0, 0];
  const rect = el => { const r = el.getBoundingClientRect(), c = cv.getBoundingClientRect(); return [(r.left - c.left + r.width / 2) * D, (r.top - c.top + r.height / 2) * D, r.width / 2 * D, r.height / 2 * D]; };
  const measure = () => { D = Math.min(devicePixelRatio || 1, 1.75); const w = Math.round(cv.clientWidth * D), h = Math.round(cv.clientHeight * D); if (!w) return; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } S = rect(slabEl); G = rect(barEl); const on = barEl.querySelector('[aria-pressed=true]'); if (on) { goal = rect(on); if (!th) th = [...goal]; } kick(); };
  const cover = x => { const sa = S[2] / S[3]; return x.a > sa ? [sa / x.a, 1, (1 - sa / x.a) * x.pos[0], 0] : [1, x.a / sa, 0, (1 - x.a / sa) * x.pos[1]]; };
  const bind = (unit, x, u, f) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, x ? x.t : blank); gl.uniform1i(u, unit); gl.uniform4fv(f, x ? cover(x) : [1, 1, 0, 0]); };
  const frame = now => {
    raf = 0; const real = (now - (last || now)) / 1000, dt = Math.min(real, .05); last = now; if (!calm) clock += dt;
    if (b) { if (delay > 0) delay -= real; else open = Math.min(1, open + Math.max(dt, real - .1) / 1.5); }
    mix = calm ? 1 : Math.min(1, mix + dt / .9);
    for (const i of [0, 1]) cur[i] += (aim[i] - cur[i]) * Math.min(1, dt * 4);
    if (th && goal) { if (calm) th = [...goal]; else { vel += ((goal[0] - th[0]) * 210 - vel * 23) * dt; th[0] += vel * dt; for (const i of [1, 2, 3]) th[i] += (goal[i] - th[i]) * Math.min(1, dt * 12); } }
    const k = open >= 1 ? 1 : 1 - Math.pow(1 - open, 4), bob = calm ? 0 : Math.sin(clock * .8) * 8 * D, st = th ? Math.min(Math.abs(vel) * .035, th[2] * .4) : 0;
    const min = Math.min(S[3] * .16, 26 * D), hw = min + (S[2] - min) * k, hh = min + (S[3] - min) * Math.pow(k, 1.6);
    const tx = -.07 + cur[0] * .15 + (calm ? 0 : Math.sin(clock * .5) * .03), ty = .035 - cur[1] * .09 + (calm ? 0 : Math.cos(clock * .62) * .02);
    const lx = -.55 + cur[0] * .9, ly = -.85 + cur[1] * .5, ln = Math.hypot(lx, ly);
    gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U.R, cv.width, cv.height); gl.uniform1f(U.T, clock); gl.uniform1f(U.M, mix * mix * (3 - 2 * mix)); gl.uniform1f(U.O, Math.min(1, open * 3)); gl.uniform1f(U.D, D);
    const r = Math.min(hh, Math.min(52 * D, S[3] * .26)); gl.uniform1f(U.rad, r); gl.uniform1f(U.bev, r * .62);
    gl.uniform4f(U.S, S[0], S[1] + bob, hw, hh); gl.uniform4fv(U.G, G); gl.uniform4f(U.H, th ? th[0] : 0, th ? th[1] : 0, th ? th[2] + st : 1, th ? th[3] - st * .12 : 1);
    gl.uniform2f(U.tilt, tx, ty); gl.uniform2f(U.light, lx / ln, ly / ln); bind(0, a || b, U.A, U.fa); bind(1, b, U.B, U.fb);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!calm) kick();
  };
  const kick = () => { if (!raf && visible) raf = requestAnimationFrame(frame); };
  /* 背景分頁不跑動畫時也要畫出完整畫面 */
  const draw = () => { cancelAnimationFrame(raf); raf = 0; frame(performance.now()); };
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { aim[0] = e.clientX / innerWidth * 2 - 1; aim[1] = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
  const io = new IntersectionObserver(x => { visible = x[0].isIntersecting; last = 0; if (visible) measure(); }); io.observe(cv);
  const ro = new ResizeObserver(measure); [cv, slabEl, barEl].forEach(x => ro.observe(x)); document.fonts?.ready.then(measure);
  return {
    show(f) { want = f.id; load(f, x => { if (want !== f.id) return; if (x !== b) { a = b || x; b = x; mix = a === b ? 1 : 0; } measure(); if (open >= 1) draw(); }); measure(); },
    preload(f) { load(f, () => {}); },
    intro(s) { delay = s; open = 0; setTimeout(() => { if (open < 1) { open = 1; mix = 1; draw(); } }, (s + 2) * 1000); }, skip() { delay = 0; open = 1; draw(); }
  };
}

/* 導覽列等浮動玻璃：Chromium 用位移濾鏡做出邊緣折射，其他瀏覽器保留 CSS 毛玻璃 */
let lensN = 0;
function lens(el) {
  if (!window.chrome || !CSS.supports('backdrop-filter', 'url(#x)')) return;
  const id = 'lens' + ++lensN, svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.style.position = 'absolute'; svg.setAttribute('aria-hidden', 'true'); document.body.append(svg);
  const draw = () => {
    const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight); if (!w || !h) return; const r = Math.min(h / 2, parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0), b = Math.min(r, 26), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), I = x.createImageData(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const px = i + .5 - w / 2, py = j + .5 - h / 2, qx = Math.abs(px) - w / 2 + r, qy = Math.abs(py) - h / 2 + r, d = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r; let nx = 0, ny = 0; if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy); nx = qx / l; ny = qy / l; } else if (qx > qy) nx = 1; else ny = 1; const e = Math.max(0, Math.min(1, 1 + d / b)), k = 1 - Math.sqrt(1 - e * e * .99), o = (j * w + i) * 4; I.data[o] = 128 - Math.sign(px) * nx * k * 127; I.data[o + 1] = 128 - Math.sign(py) * ny * k * 127; I.data[o + 2] = 128; I.data[o + 3] = 255; }
    x.putImageData(I, 0, 0);
    svg.innerHTML = `<filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${c.toDataURL()}" x="0" y="0" width="${w}" height="${h}" result="m"/><feGaussianBlur in="SourceGraphic" stdDeviation="5" result="s"/><feDisplacementMap in="s" in2="m" scale="${b * 2.4}" xChannelSelector="R" yChannelSelector="G"/></filter>`;
    el.style.backdropFilter = `url(#${id}) saturate(1.6)`;
  };
  const ro = new ResizeObserver(draw); ro.observe(el);
}
