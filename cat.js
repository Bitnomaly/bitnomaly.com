// The studio's cat in 3D, built from the pixels of the logo. It turns to your pointer, looks at it and blinks.
// Plain WebGL 2, no library. Without WebGL, or if you prefer less motion, the picture of it stays.
const room = 1.6;   // the canvas is this much bigger than the cat's place (see .cat canvas in site.css), so a jump never leaves it
export async function cat(canvas, { still = false } = {}) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true }); if (!gl) return false;
  const pic = new Image(); pic.src = new URL("img/cat-logo.png", import.meta.url); await pic.decode();
  const W = pic.width, H = pic.height, c2 = Object.assign(document.createElement("canvas"), { width: W, height: H }).getContext("2d", { willReadFrequently: true }); c2.drawImage(pic, 0, 0);
  const px = c2.getImageData(0, 0, W, H).data, on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && px[(y * W + x) * 4 + 3] > 128, at = (x, y) => px.subarray((y * W + x) * 4, (y * W + x) * 4 + 3);
  const green = (x, y) => { if (!on(x, y)) return false; const [r, g, b] = at(x, y); return g > 80 && g > r * 1.15 && g > b * 1.08; };

  // how far every block stands out: round like a head, thin at the ears, a snout in the middle
  const cells = [], high = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (on(x, y)) {
    let d = 99; for (let j = -17; j <= 17; j++) for (let i = -17; i <= 17; i++) if (!on(x + i, y + j)) d = Math.min(d, Math.hypot(i, j));
    const whisker = d <= 1 && y > 42 && (x < 12 || x > 43) && !on(x, y - 1) && !on(x, y + 1), t = 1 - Math.min(d / 17, 1);
    const bump = (cx, cy, sx, sy, k) => k * Math.exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);
    high[y * W + x] = whisker ? 1.2 : 1.6 + 11.5 * Math.sqrt(Math.max(0, 1 - t * t)) + bump(27.5, 44, 8, 6.5, 5.2) + bump(27.5, 41, 2.6, 2, 1.6) - bump(16, 32.5, 5, 4, 1.3) - bump(39, 32.5, 5, 4, 1.3);
    cells.push({ x, y, whisker });
  }
  const eyes = []; for (const c of cells) { const { x, y } = c; let left = false, right = false; for (let i = 1; i < 4; i++) { left ||= green(x - i, y); right ||= green(x + i, y); } if (y > 27 && y < 38 && (green(x, y) || (left && right))) { c.eye = x < W / 2 ? 0 : 1; eyes.push(c); } }
  const span = [0, 1].map(e => { const s = eyes.filter(c => c.eye === e); return { x0: Math.min(...s.map(c => c.x)), x1: Math.max(...s.map(c => c.x)), y0: Math.min(...s.map(c => c.y)), y1: Math.max(...s.map(c => c.y)) }; });

  const n = cells.length, where = new Float32Array(n * 4), paint = new Float32Array(n * 4), near = new Float32Array(n * 4), lin = v => (v / 255) ** 2.2;
  cells.forEach((c, i) => {
    const h = high[c.y * W + c.x], g = (x, y) => on(x, y) ? high[y * W + x] : -99; let [r, gg, b] = at(c.x, c.y);
    if (r + gg + b < 14) [r, gg, b] = [15, 13, 22]; else if (b > r * 1.35 && b > gg * 1.6) [r, gg, b] = [104, 58, 208]; else [r, gg, b] = [r * 1.02, gg * 1.0, b * 1.16];
    where.set([c.x - W / 2 + .5, H / 2 - c.y - .5, h, c.whisker ? .6 : Math.min(h * .75, 7)], i * 4); paint.set([lin(r), lin(gg), lin(b), 0], i * 4); near.set([g(c.x + 1, c.y), g(c.x - 1, c.y), g(c.x, c.y - 1), g(c.x, c.y + 1)], i * 4); c.i = i;
  });

  const VS = `#version 300 es
  layout(location=0) in vec3 p;layout(location=1) in vec3 nn;layout(location=2) in vec4 a;layout(location=3) in vec4 c;layout(location=4) in vec4 e;
  uniform mat4 view;uniform mat3 turn;uniform float squash;out vec3 N,L,P;out vec4 C,E;out vec3 Z;
  void main(){float front=a.z,back=-a.w,mid=(front+back)*.5,len=(front-back)*.5;vec3 q=vec3(a.xy+p.xy*.985,mid+p.z*2.*len);
    L=vec3(p.xy,p.z);Z=vec3(front,back,q.z);N=nn;C=c;E=e;q.y*=squash;q.xz*=2.-squash;P=turn*q;gl_Position=view*vec4(P,1.);}`;
  const FS = `#version 300 es
  precision highp float;in vec3 N,L,P;in vec4 C,E;in vec3 Z;uniform mat3 turn;uniform vec3 eyeAt;out vec4 o;
  vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  void main(){
    vec3 n=N;float b=.17;                                                     // soft edges on every block
    if(N.z>.5){vec2 d=clamp((abs(L.xy)-(.5-b))/b,0.,1.);n=normalize(vec3(sign(L.xy)*d*d*1.1,1.));}
    else if(N.z>-.5){float d=clamp((b-(Z.x-Z.z))/b,0.,1.);n=normalize(N+vec3(0.,0.,d*1.1));vec2 s=abs(N.x)>.5?vec2(0.,L.y):vec2(L.x,0.);vec2 k=clamp((abs(s)-(.5-b))/b,0.,1.)*sign(s);n=normalize(n+vec3(k*.7,0.));}
    float ao=1.;                                                              // darker next to higher blocks
    if(N.z>.5){vec4 up=clamp((E-Z.x)*.5,0.,1.);vec4 w=vec4(.5+L.x,.5-L.x,.5+L.y,.5-L.y);ao*=1.-dot(up*w*w,vec4(.42));}
    else if(N.z>-.5){float m=N.x>.5?E.x:N.x<-.5?E.y:N.y>.5?E.z:E.w;ao*=mix(.32,1.,smoothstep(0.,2.6,Z.z-max(m,Z.y)));}
    vec3 w=normalize(turn*n),v=normalize(eyeAt-P);
    vec3 k=normalize(vec3(-.45,.75,.62)),f=normalize(vec3(.85,.1,.45)),r=normalize(vec3(.35,.45,-.85)),r2=normalize(vec3(-.8,.1,-.5));
    float kd=max(dot(w,k),0.),fd=max(dot(w,f),0.),rd=max(dot(w,r),0.),r2d=max(dot(w,r2),0.);
    vec3 h=normalize(k+v),h2=normalize(f+v);float sp=pow(max(dot(w,h),0.),46.)*.55+pow(max(dot(w,h),0.),9.)*.13,sp2=pow(max(dot(w,h2),0.),22.)*.16;
    float fr=pow(1.-max(dot(w,v),0.),3.);
    vec3 c=C.rgb*(vec3(1.,.93,.82)*kd*3.3+vec3(.44,.36,1.)*fd*.5+vec3(.27,.24,.46)*(.5+.5*w.y))*ao;
    c+=ao*(vec3(1.,.94,.86)*sp+vec3(.55,.45,1.)*sp2);
    c+=vec3(.50,.28,1.)*(rd*.9+r2d*.7)*(.25+fr)*ao+vec3(.45,.3,1.)*fr*.22*ao;
    c=mix(c,C.rgb*(1.15+.55*kd)+vec3(1.,1.,.9)*sp*.8,min(C.a*1.6,1.));
    o=vec4(pow(aces(c),vec3(1./2.2)),1.);}`;
  const program = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(o)); return false; } gl.attachShader(program, o); }
  gl.linkProgram(program); gl.useProgram(program); const u = Object.fromEntries(["view", "turn", "eyeAt", "squash"].map(k => [k, gl.getUniformLocation(program, k)]));
  const cube = []; for (const [nx, ny, nz] of [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]]) { const a = nx ? [0, 1, 0] : [1, 0, 0], b = nx ? [0, 0, 1] : ny ? [0, 0, 1] : [0, 1, 0]; for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) cube.push(nx / 2 + a[0] * s / 2 + b[0] * t / 2, ny / 2 + a[1] * s / 2 + b[1] * t / 2, nz / 2 + a[2] * s / 2 + b[2] * t / 2, nx, ny, nz); }
  const buffer = (data, use) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, use); return b; };
  buffer(new Float32Array(cube), gl.STATIC_DRAW); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); }
  const each = (i, data, use) => { const b = buffer(data, use); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(i, 1); return b; };
  each(2, where, gl.STATIC_DRAW); each(4, near, gl.STATIC_DRAW); const colours = each(3, paint, gl.DYNAMIC_DRAW); gl.enable(gl.DEPTH_TEST);

  // ---- the eyes: green light, a slit that follows, lids ----
  const top = [.02, .30, .13], low = [.22, .86, .06], lid = [.022, .024, .034]; let last = "";
  function look(dx, dy, open) {
    const key = [dx, dy, open].join(); if (key === last) return; last = key;
    for (const c of eyes) {
      const s = span[c.eye], v = (c.y - s.y0) / (s.y1 - s.y0), mid = (s.x0 + s.x1) / 2 + (c.eye ? -.3 : .3) + dx, shut = c.y < s.y0 + (1 - open) * 4.6 || c.y > s.y1 - (1 - open) * 3.4;
      const slit = Math.abs(c.x - mid) < 1.05 && v > .04 && v < .80, shine = !slit && c.y === s.y0 + 1 && Math.abs(c.x - (mid - 1.7)) < .9;
      const g = shut ? [...lid, 0] : slit ? [.002, .002, .004, 0] : shine ? [.82, 1, .80, .55] : [...top.map((t, i) => t + (low[i] - t) * v ** 1.1), .62];
      paint.set(g, c.i * 4);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, colours); gl.bufferSubData(gl.ARRAY_BUFFER, 0, paint);
  }

  const goal = { x: 0, y: 0 }, now = { x: 0, y: 0 }; let blinkAt = 1800, hop = -9999, visible = true, running = false, moved = -9999;
  const point = e => { const b = canvas.getBoundingClientRect(); goal.x = Math.max(-1, Math.min(1, (e.clientX - b.left - b.width / 2) / (innerWidth * .5))); goal.y = Math.max(-1, Math.min(1, (e.clientY - b.top - b.height * .55) / (innerHeight * .5))); moved = performance.now(); };
  if (!still) { addEventListener("pointermove", point, { passive: true }); addEventListener("pointerdown", point, { passive: true }); canvas.parentElement.addEventListener("click", () => { hop = performance.now(); blinkAt = hop + 40; }); }
  function frame(t) {
    running = !still && visible && !document.hidden;
    const k = Math.min(devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * k), h = Math.round(canvas.clientHeight * k); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    if (t - moved > 4000 && !still) { goal.x = Math.sin(t / 2300) * .55; goal.y = Math.sin(t / 3100) * .25; }
    now.x += (goal.x - now.x) * .07; now.y += (goal.y - now.y) * .07;
    const b = t - blinkAt, open = still ? 1 : b < 0 ? 1 : b < 90 ? 1 - b / 90 : b < 150 ? 0 : b < 270 ? (b - 150) / 120 : 1; if (b > 270) blinkAt = t + 1600 + Math.random() * 3600;
    look(Math.round(goal.x * 2.4), 0, Math.round(open * 5) / 5);
    const j = (t - hop) / 520, up = j > 0 && j < 1 ? Math.sin(j * Math.PI) * 5 : 0, sq = j > 0 && j < 1.35 ? 1 - Math.cos(j * Math.PI * 2) * .05 * (1.35 - j) : 1;
    const ry = still ? -.38 : now.x * .62 + Math.sin(t / 1900) * .05, rx = still ? .10 : now.y * .34 + Math.sin(t / 1500) * .03, cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);
    const turn = [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy], far = 150, f = 1 / Math.tan(.225) / room, a = w / h;
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix3fv(u.turn, false, turn); gl.uniform1f(u.squash, sq); gl.uniform3f(u.eyeAt, 0, 0, far);
    const N = 40, F = 300, y = up + (still ? 0 : Math.sin(t / 1500) * .6); gl.uniformMatrix4fv(u.view, false, [f / a, 0, 0, 0, 0, f, 0, 0, 0, 0, -(F + N) / (F - N), -1, 0, f * y, (far * (F + N) - 2 * F * N) / (F - N), far]);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, n); if (running) requestAnimationFrame(frame);
  }
  const go = () => { if (!running) { running = true; requestAnimationFrame(frame); } };
  new IntersectionObserver(e => { visible = e[0].isIntersecting; go(); }).observe(canvas); document.addEventListener("visibilitychange", go); new ResizeObserver(go).observe(canvas); go();
  return true;
}
