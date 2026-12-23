// The long shot at the top. The picture is drawn with a little depth, the lamps flicker, the water moves,
// and while you scroll the power goes out. Then your pointer is the headlamp. Nothing is saved, nothing is sent.
const shot = document.querySelector(".shot"), stage = document.querySelector(".stage"), canvas = stage.querySelector("canvas"), img = stage.querySelector("img");
const shade = stage.querySelector(".shade"), acts = [...stage.querySelectorAll(".act")];
const calm = matchMedia("(prefers-reduced-motion: reduce)"), upright = matchMedia("(max-aspect-ratio: 4/5)");
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ramp = (v, a, b) => { const x = clamp((v - a) / (b - a)); return x * x * (3 - 2 * x); };

// ---- the words ----
let progress = 0;
const place = () => progress = clamp(-shot.getBoundingClientRect().top / (shot.offsetHeight - innerHeight));
function words() {
  const p = progress, see = [1 - ramp(p, .10, .2), ramp(p, .26, .36) * (1 - ramp(p, .5, .58)), ramp(p, .72, .82)];
  acts.forEach((a, i) => { a.style.opacity = see[i]; a.style.visibility = see[i] > .01 ? "visible" : "hidden"; a.style.transform = calm.matches ? "" : `translateY(${(1 - see[i]) * (i && p < .6 && i === 1 && p < .4 || i === 2 ? 34 : -34)}px)`; });
  shade.style.opacity = 1 - .35 * ramp(p, .58, .72);
}
// links into the shot land where their words are readable
document.querySelectorAll('a[href="#game"]').forEach(a => a.addEventListener("click", e => { e.preventDefault(); scrollTo({ top: shot.offsetTop + (shot.offsetHeight - innerHeight) * .43, behavior: calm.matches ? "auto" : "smooth" }); }));

// ---- the picture ----
const VERTEX = "attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;v.y=1.-v.y;gl_Position=vec4(a,0.,1.);}";
const FRAGMENT = `precision highp float;varying vec2 v;
uniform sampler2D pic,map;uniform vec4 crop,part;uniform vec2 eye,lamp;uniform float time,power,zoom,ratio,torch;
float rnd(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rnd(i),rnd(i+vec2(1.,0.)),f.x),mix(rnd(i+vec2(0.,1.)),rnd(i+1.),f.x),f.y);}
void main(){
  vec2 s=(v-vec2(.5,.56))/zoom+vec2(.5,.56);                       // slow push towards the fountain
  vec2 q=crop.xy+s*crop.zw;                                         // cover the screen
  vec2 g=part.xy+q*part.zw;                                         // the same place in the depth map
  float d=texture2D(map,g).r;
  for(int i=0;i<2;i++){d=texture2D(map,g+eye*(d-.42)*part.zw).r;}
  vec2 o=eye*(d-.42);vec3 m=texture2D(map,g+o*part.zw).rgb;
  float w=m.b*smoothstep(.15,.6,m.b);
  o+=w*vec2(sin(g.y*190.-time*5.)*.0011,sin(g.x*160.+time*3.2)*.0014-.0006);
  vec3 c=texture2D(pic,q+o).rgb;
  c+=w*.09*vec3(.5,.85,1.)*(.5+.5*sin(g.y*260.-time*6.+g.x*90.));
  float h=soft(g*vec2(9.,5.)+3.);                                 // every lamp breathes on its own, without hard edges
  float live=1.+.05*sin(time*(2.+h*2.)+h*40.)-.2*smoothstep(.9,1.,soft(g*vec2(9.,5.)+floor(time*6.)*7.3));
  float k=soft(g*vec2(9.,5.));float on=smoothstep(k*.6-.03,k*.6+.05,power-.34);             // every lamp has its own moment to go out
  float warm=m.g;
  vec3 lit=c*mix(1.,live,warm);
  vec3 cold=c*vec3(.30,.34,.52)*(1.-warm*.86);
  c=mix(mix(lit,cold,1.-smoothstep(.2,1.,power)),mix(cold,lit,on),warm);
  float grey=dot(c,vec3(.3,.59,.11));
  vec3 dark=mix(vec3(grey),c,.55)*vec3(.075,.10,.19);
  c=mix(dark,c,smoothstep(0.,.75,power));
  if(torch>0.){
    vec2 r=(v-lamp)*vec2(ratio,1.);float l=length(r);
    float ring=smoothstep(.40,.10,l)*1.05+smoothstep(.22,.0,l)*.65;
    vec3 base=texture2D(pic,q+o).rgb;base=mix(base,vec3(dot(base,vec3(.3,.59,.11))),.12)*(1.-warm*.55);
    c+=base*vec3(1.12,.98,.72)*ring*torch*mix(.7,1.15,d);
    c+=vec3(1.,.80,.46)*.05*smoothstep(.46,.0,l)*torch;
  }
  gl_FragColor=vec4(c,1.);
}`;
function start() {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" }); if (!gl) return;
  const program = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return; } gl.attachShader(program, s); }
  gl.linkProgram(program); gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(program, 0, "a"); gl.vertexAttribPointer(gl.getAttribLocation(program, "a"), 2, gl.FLOAT, false, 0, 0);
  const at = n => gl.getUniformLocation(program, n), u = Object.fromEntries(["pic", "map", "crop", "part", "eye", "lamp", "time", "power", "zoom", "ratio", "torch"].map(n => [n, at(n)]));
  const texture = (unit, source) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); const big = gl.getParameter(gl.MAX_TEXTURE_SIZE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source.naturalWidth <= big ? source : map); };
  const map = new Image(); map.src = "img/square-map.webp";
  const eye = { x: 0, y: 0 }, goal = { x: 0, y: 0 }, lamp = { x: .62, y: .5 }, aim = { x: .62, y: .5 }; let touched = 0, running = false, loaded = "", seen = true;
  const point = e => { goal.x = e.clientX / innerWidth - .5; goal.y = e.clientY / innerHeight - .5; aim.x = e.clientX / innerWidth; aim.y = e.clientY / innerHeight; touched = performance.now(); };
  addEventListener("pointermove", point, { passive: true }); addEventListener("pointerdown", point, { passive: true });
  addEventListener("touchmove", e => point(e.touches[0]), { passive: true });       // while a finger scrolls, the pointer events stop
  function frame(now) {
    running = seen && !document.hidden; if (!running) return;
    if (loaded !== img.currentSrc && img.complete && img.naturalWidth) { loaded = img.currentSrc; texture(0, img); }
    const w = stage.clientWidth, h = stage.clientHeight, scale = Math.min(devicePixelRatio || 1, 2, 2560 / w);
    if (canvas.width !== Math.round(w * scale) || canvas.height !== Math.round(h * scale)) { canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale); gl.viewport(0, 0, canvas.width, canvas.height); }
    const t = now / 1000, p = progress, still = calm.matches;
    if (now - touched > 2600) { aim.x = (upright.matches ? .5 : .6) + Math.sin(t * .45) * (upright.matches ? .3 : .24); aim.y = .42 + Math.sin(t * .77) * .16; if (still) { aim.x = .62; aim.y = .5; } }
    for (const [a, b, k] of [[eye, goal, .05], [lamp, aim, .09]]) { a.x += (b.x - a.x) * k; a.y += (b.y - a.y) * k; }
    const view = w / h, pic = img.naturalWidth / img.naturalHeight, cw = view > pic ? 1 : view / pic, ch = view > pic ? pic / view : 1;
    gl.uniform4f(u.crop, (1 - cw) / 2, (1 - ch) * .6, cw, ch);
    pic < 1 ? gl.uniform4f(u.part, 1150 / 3840, 0, 1296 / 3840, 1) : gl.uniform4f(u.part, 0, 0, 1, 1);
    const reach = pic < 1 ? 2.2 : 1;
    gl.uniform2f(u.eye, still ? 0 : (-eye.x * .022 + Math.sin(t * .22) * .004) * reach, still ? 0 : -eye.y * .014 - p * .03);
    gl.uniform2f(u.lamp, lamp.x, lamp.y); gl.uniform1i(u.pic, 0); gl.uniform1i(u.map, 1);
    gl.uniform1f(u.time, still ? 0 : t); gl.uniform1f(u.power, 1 - ramp(p, .58, .74)); gl.uniform1f(u.torch, ramp(p, .7, .8)); gl.uniform1f(u.zoom, still ? 1.02 : 1.03 + .2 * ramp(p, 0, .9)); gl.uniform1f(u.ratio, view);
    gl.drawArrays(gl.TRIANGLES, 0, 3); canvas.classList.add("on");
    requestAnimationFrame(frame);
  }
  const go = () => { if (!running && map.complete && img.complete) { running = true; requestAnimationFrame(frame); } };
  map.onload = () => { texture(1, map); img.complete ? go() : img.addEventListener("load", go); };
  new IntersectionObserver(e => { seen = e[0].isIntersecting; go(); }).observe(stage); document.addEventListener("visibilitychange", go);
}
addEventListener("scroll", () => { place(); words(); }, { passive: true }); addEventListener("resize", () => { place(); words(); }); place(); words(); start();
