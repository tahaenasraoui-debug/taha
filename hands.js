/* Two 3D hands drawn as halftone dots. Each has the 21 points KineticType tracks.
   Pass 1 ray-marches them at one sample per dot, pass 2 turns the shading into dots. */
(() => {
  const canvas = document.getElementById("hands");
  if (!canvas) return;
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true });
  if (!gl || gl.isContextLost()) return;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  const HAND = `
precision highp float;
out vec4 ink;
uniform int Z;          // always 0, stops the compiler unrolling the loops
uniform vec2 grid;      // px between dots
uniform vec2 view;      // canvas px
uniform vec4 place;     // wrist x,y in px, px per cm, mirror
uniform mat3 turn;      // hand to world
uniform vec4 J[21];     // joints in cm, w = radius
uniform vec2 split;     // which side of the canvas this hand owns

float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float bone(vec3 p,vec4 a,vec4 b){vec3 d=b.xyz-a.xyz,q=p-a.xyz;float t=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*t)-mix(a.w,b.w,t);}
// Bones that pinch in the middle, so joints read as joints.
float phal(vec3 p,vec4 a,vec4 b){vec3 d=b.xyz-a.xyz,q=p-a.xyz;float t=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*t)-mix(a.w,b.w,t)+.09*sin(t*3.1416);}
float oval(vec3 p,vec3 a,vec3 b,vec2 ra,vec2 rb){
  float t=clamp((p.x-a.x)/(b.x-a.x),0.,1.);vec3 c=mix(a,b,t);vec2 r=mix(ra,rb,t);
  vec3 q=p-c;vec3 s=vec3(q.x/r.y,q.y/r.x,q.z/r.y);return (length(s)-1.)*r.y*.92;}
float palm(vec3 p){
  float d=oval(p,vec3(-30.,.2,-.9),vec3(-4.5,0.,-.1),vec2(4.4,4.3),vec2(2.75,1.95));
  d=smin(d,oval(p,vec3(-4.5,0.,-.1),vec3(.8,0.,0.),vec2(2.75,1.95),vec2(2.75,1.6)),1.);
  float m=bone(p,vec4(.6,1.2,-.1,1.38),J[5]);
  m=smin(m,bone(p,vec4(.6,.4,.05,1.42),J[9]),.9);
  m=smin(m,bone(p,vec4(.6,-.5,0.,1.4),J[13]),.9);
  m=smin(m,bone(p,vec4(.6,-1.3,-.15,1.34),J[17]),.9);
  d=smin(d,m,1.2);
  d=smin(d,bone(p,vec4(1.6,1.4,-.9,1.4),J[2]),1.1);                                   // base of the thumb
  d=smin(d,bone(p,vec4(3.4,2.5,-.8,1.15),vec4(6.7,2.5,-.5,.75)),1.7);                 // web of skin
  d=smin(d,bone(p,vec4(1.6,-2.2,-.9,1.45),vec4(5.6,-2.6,-.7,1.05)),1.2);              // heel of the hand
  return d;}
float finger(vec3 p,vec4 a,vec4 b,vec4 c,vec4 e){return smin(smin(phal(p,a,b),phal(p,b,c),.28),bone(p,c,e),.28);}
float map(vec3 p){
  float d=palm(p);
  float f=finger(p,J[5],J[6],J[7],J[8]);
  f=min(f,finger(p,J[9],J[10],J[11],J[12]));
  f=min(f,finger(p,J[13],J[14],J[15],J[16]));
  f=min(f,finger(p,J[17],J[18],J[19],J[20]));
  d=smin(d,f,.75);
  return smin(d,smin(phal(p,J[2],J[3]),bone(p,J[3],J[4]),.35),.8);}
vec2 ray(vec2 px){
  if(px.x<split.x||px.x>split.y)return vec2(0.);
  vec2 q=(px-place.xy)/place.z;q.x*=place.w;
  vec3 o=vec3(q.x,-q.y,16.)*turn,dir=vec3(0.,0.,-1.)*turn;   // v*M applies the inverse rotation
  float t=0.,d=0.;bool hit=false;
  for(int i=Z;i<56;i++){d=map(o+dir*t);if(d<.02){hit=true;break;}t+=d;if(t>34.)break;}
  if(!hit)return vec2(0.);
  vec3 p=o+dir*t;vec3 n=vec3(0.);for(int i=Z;i<4;i++){vec3 e=2.*vec3(float(((i+3)>>1)&1),float((i>>1)&1),float(i&1))-1.;n+=e*map(p+e*.04);}n=normalize(n);
  float ao=0.,s=1.;
  for(int i=Z+1;i<5;i++){float h=.42*float(i);ao+=(h-map(p+n*h))*s;s*=.62;}
  ao=clamp(1.-ao*.62,0.,1.);
  vec3 w=turn*n;                                             // light in world space
  float key=max(dot(w,normalize(vec3(-.34,.80,.50))),0.);
  float fill=.5+.5*dot(w,normalize(vec3(.6,-.15,.6)));
  float lum=(key*.86+fill*.20)*mix(.32,1.,ao);
  float edge=pow(1.-max(w.z,0.),3.);
  return vec2(clamp(1.05-lum*1.04+edge*.22,.12,1.),1.);}
void main(){                // four samples per dot, averaged in the next pass
  vec2 f=floor(gl_FragCoord.xy),c=floor(f*.5),k=f-c*2.;
  vec2 px=vec2((c.x+.25+.5*k.x+.5*mod(c.y,2.))*grid.x,(c.y+.25+.5*k.y)*grid.y);
  ink=vec4(ray(px),0.,1.);}`;
  const DOTS = `
precision highp float;
out vec4 paint;
uniform sampler2D tone;uniform vec2 grid,view;uniform float dpr;uniform vec4 rip[8];
void main(){
  vec2 p=vec2(gl_FragCoord.x,view.y*dpr-gl_FragCoord.y)/dpr;
  float row=floor(p.y/grid.y),off=.5*mod(row,2.),col=floor(p.x/grid.x-off);
  vec2 c=vec2((col+.5+off)*grid.x,(row+.5)*grid.y);
  ivec2 q=ivec2(int(col),int(row))*2;
  float ink=(texelFetch(tone,q,0).r+texelFetch(tone,q+ivec2(1,0),0).r+texelFetch(tone,q+ivec2(0,1),0).r+texelFetch(tone,q+ivec2(1),0).r)*.25;
  if(col<0.)ink=0.;
  float ring=0.;
  for(int i=0;i<8;i++){if(rip[i].z<=0.)continue;
    vec2 v=c-rip[i].xy;float a=rip[i].z,b=max(0.,1.-abs(length(v)-rip[i].w)/(grid.x*2.6))*a;
    ring=max(ring,b);}
  ink=ink>.45?ink*(1.-ring*.8):max(ink,ring*.7);      // black on paper, a pale gap across the hand
  float r=grid.x*.56*sqrt(ink)*step(.035,ink);
  float a=r>0.?clamp((r-length(p-c))*dpr+.5,0.,1.):0.;
  paint=vec4(vec3(.066)*a,a);}`;

  // Nothing here waits for the compiler: ready() says when it has finished in the background.
  const par = gl.getExtension("KHR_parallel_shader_compile");
  function program(fs) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, "in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, "#version 300 es\n" + src.trim()); gl.compileShader(s); gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, "a"); gl.linkProgram(p);
    return { p, u: new Proxy({}, { get: (c, k) => (c[k] ??= gl.getUniformLocation(p, k)) }) };
  }
  const ready = o => o.ok ||= (!par || gl.getProgramParameter(o.p, par.COMPLETION_STATUS_KHR)) && gl.getProgramParameter(o.p, gl.LINK_STATUS);
  let march, dots;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = gl.createTexture(), fbo = gl.createFramebuffer();

  // Hand frame: x along the forearm, y toward the thumb, z out of the back of the hand. Centimetres.
  const KNUCKLE = [[9.1, 2.75, .25, 1.12], [9.45, .75, .5, 1.16], [8.95, -1.2, .3, 1.08], [8.0, -2.95, -.15, .96]];
  const LENGTH = [[4.5, 2.7, 1.95], [5.0, 3.05, 2.05], [4.6, 2.85, 2.05], [3.6, 2.05, 1.8]];
  const RADIUS = [[.95, .82, .62], [.98, .84, .64], [.92, .79, .6], [.8, .69, .53]];
  const D = Math.PI / 180;
  // Bend of each joint in degrees, plus sideways spread. Left hand relaxed, right hand reaching.
  const POSE = [
    { bend: [[-4, 16, 9], [10, 26, 14], [20, 32, 16], [24, 30, 14]], spread: [4, 0, -4, -11], thumb: [[1.9, 2.3, -1.3], [5.3, 4.0, -2.6], [8.2, 4.6, -3.5], [10.6, 4.5, -4.1]], roll: 30, yaw: 8, pitch: -9 },
    { bend: [[-5, 7, 4], [24, 40, 20], [36, 48, 24], [40, 46, 22]], spread: [3, 0, -3, -8], thumb: [[1.9, 2.3, -1.3], [5.5, 3.9, -2.8], [8.4, 4.1, -4.0], [10.6, 3.6, -4.7]], roll: 27, yaw: 5, pitch: 3 }
  ];
  const mul = (a, b) => a.map(r => [0, 1, 2].map(c => r[0] * b[0][c] + r[1] * b[1][c] + r[2] * b[2][c]));
  function rotation(pose, sway) {
    // Hand axes to screen axes: x right, thumb toward the viewer and down, back of the hand up.
    const r = pose.roll * D, y = pose.yaw * D, p = (pose.pitch + sway) * D;
    const base = [[1, 0, 0], [0, -Math.sin(r), Math.cos(r)], [0, Math.cos(r), Math.sin(r)]];
    const yaw = [[Math.cos(y), 0, Math.sin(y)], [0, 1, 0], [-Math.sin(y), 0, Math.cos(y)]];
    const pit = [[Math.cos(p), -Math.sin(p), 0], [Math.sin(p), Math.cos(p), 0], [0, 0, 1]];
    return mul(pit, mul(yaw, base));
  }
  function joints(side, time) {
    const pose = POSE[side], out = [[0, 0, 0, 1.6]];
    const life = calm.matches ? 0 : Math.sin(time * .0011 + side * 2) * 1.6;
    const tp = press[side][0], th = pose.thumb.map((v, i) => [v[0], v[1] - tp * i * .35, v[2] - tp * i * .5]);
    [1.6, 1.22, 1.0, .74].forEach((r, i) => out.push([...th[i], r]));
    for (let f = 0; f < 4; f++) {
      const k = KNUCKLE[f], push = press[side][f + 1], s = pose.spread[f] * D;
      let a = 0, x = k[0], y = k[1], z = k[2];
      out.push([...k]);
      for (let b = 0; b < 3; b++) {
        a += (pose.bend[f][b] + life * (f + 1) * .35 + push * [30, 20, 10][b]) * D;
        const l = LENGTH[f][b];
        x += Math.cos(a) * Math.cos(s) * l; y += Math.cos(a) * Math.sin(s) * l; z -= Math.sin(a) * l;
        out.push([x, y, z, RADIUS[f][b]]);
      }
    }
    return out;
  }

  const press = [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]], held = [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]], tips = [[], []];
  let W = 0, H = 0, dpr = 1, g = 6, cols = 1, rows = 1, cm = 20, cy = 0, t0 = 0, last = 0, raf = 0, visible = true, ripples = [];
  const space = document.getElementById("space"), hero = canvas.parentElement;

  function size() {
    const b = hero.getBoundingClientRect(), s = space.getBoundingClientRect();
    if (!b.width) return;
    dpr = Math.min(devicePixelRatio || 1, 2); W = b.width; H = b.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    cm = Math.min(W / 50, s.height / 13.4, 30);
    cy = s.top - b.top + s.height * .45;
    g = Math.max(3.6, Math.min(6.6, cm * .29));
    cols = Math.ceil(W / g) + 1; rows = Math.ceil(H / g) + 1;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cols * 2, rows * 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    last = 0; wake();
  }

  function draw(now, enter) {
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, cols * 2, rows * 2);
    gl.clearColor(0, 0, 0, 1); gl.disable(gl.SCISSOR_TEST); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.SCISSOR_TEST);
    gl.useProgram(march.p);
    const time = calm.matches ? 0 : now;
    for (let side = 0; side < 2; side++) {
      const m = side ? -1 : 1, J = joints(side, time), R = rotation(POSE[side], Math.sin(time * .0006 + side * 2.4) * .9);
      const on = v => [R[0][0] * v[0] + R[0][1] * v[1] + R[0][2] * v[2], R[1][0] * v[0] + R[1][1] * v[1] + R[1][2] * v[2]];
      const rest = on(REACH[side]), gap = 1.15 + (1 - enter) * 16;
      const ox = W / 2 - m * (rest[0] + gap) * cm, oy = cy + (rest[1] + (side ? .55 : -.35)) * cm;
      tips[side] = [4, 8, 12, 16, 20].map(i => { const q = on(J[i]); return [ox + m * q[0] * cm, oy - q[1] * cm]; });
      const mid = Math.round(cols / 2);
      gl.scissor(side ? mid * 2 : 0, 0, (side ? cols - mid : mid) * 2, rows * 2);
      gl.uniform2f(march.u.grid, g, g); gl.uniform2f(march.u.view, W, H);
      gl.uniform4f(march.u.place, ox, oy, cm, m);
      gl.uniform2f(march.u.split, side ? W / 2 : -1e4, side ? 1e4 : W / 2);
      gl.uniformMatrix3fv(march.u.turn, false, [0, 1, 2].flatMap(c => [R[0][c], R[1][c], R[2][c]]));
      gl.uniform4fv(march.u["J[0]"], J.flat());
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.SCISSOR_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(dots.p);
    gl.uniform2f(dots.u.grid, g, g); gl.uniform2f(dots.u.view, W, canvas.height / dpr); gl.uniform1f(dots.u.dpr, dpr);
    const R8 = new Float32Array(32);
    ripples.forEach((r, i) => { const k = (now - r.t) / 800; R8.set([r.x, r.y, Math.max(0, 1 - k) ** 1.4, cm * (.6 + 4.6 * (1 - (1 - k) ** 2))], i * 4); });
    gl.uniform4fv(dots.u["rip[0]"], R8);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  // Where each index fingertip rests, so the two almost touch whatever the other fingers do.
  const REACH = [0, 1].map(s => joints(s, 0)[8]);

  function frame(now) {
    raf = 0;
    if (!visible) return;
    if (!dots || !ready(march) || !ready(dots)) return void setTimeout(wake, 60);
    t0 ||= now;
    const enter = calm.matches ? 1 : 1 - (1 - Math.min(1, (now - t0) / 1200)) ** 4;
    ripples = ripples.filter(r => now - r.t < 800);
    const busy = enter < 1 || ripples.length || press.flat().some(p => p > .01) || held.flat().some(h => h > 0);
    if (busy || now - last > 46) {
      const dt = Math.min(50, last ? now - last : 16); last = now;
      for (const s of [0, 1]) for (let f = 0; f < 5; f++) {
        const goal = held[s][f] > 0 ? 1 : 0; held[s][f] -= dt;
        press[s][f] += (goal - press[s][f]) * Math.min(1, dt / (goal ? 30 : 90));
      }
      draw(now, enter);
    }
    if (busy || !calm.matches) wake();
  }
  function wake() { if (!raf && visible) raf = requestAnimationFrame(frame); }

  function tap(side, finger, ripple = true) {
    held[side][finger] = 100;
    const p = tips[side][finger];
    if (ripple && p && !calm.matches) { ripples.push({ x: p[0], y: p[1], t: performance.now() }); ripples = ripples.slice(-8); }
    wake();
  }
  // Physical key positions, so the right finger moves on AZERTY and QWERTY alike.
  const KEY = {};
  [["Backquote Digit1 KeyQ KeyA KeyZ IntlBackslash ShiftLeft CapsLock", 0, 4], ["Digit2 KeyW KeyS KeyX", 0, 3], ["Digit3 KeyE KeyD KeyC", 0, 2], ["Digit4 Digit5 KeyR KeyT KeyF KeyG KeyV KeyB", 0, 1],
   ["Digit6 Digit7 KeyY KeyU KeyH KeyJ KeyN KeyM", 1, 1], ["Digit8 KeyI KeyK Comma", 1, 2], ["Digit9 KeyO KeyL Period", 1, 3], ["Digit0 Minus Equal KeyP BracketLeft BracketRight Semicolon Quote Slash Backslash Backspace Enter ShiftRight", 1, 4], ["Space", 1, 0]]
    .forEach(([codes, s, f]) => codes.split(" ").forEach(c => KEY[c] = [s, f]));
  addEventListener("keydown", e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.("input")) return;
    const k = KEY[e.code]; if (k && visible) tap(...k);
  });
  canvas.addEventListener("pointerdown", e => {
    const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    let best = cm * 5, hit;
    tips.forEach((h, s) => h.forEach((p, f) => { const d = Math.hypot(p[0] - x, p[1] - y); if (d < best) { best = d; hit = [s, f]; } }));
    if (hit) tap(...hit);
  });
  window.typeWithHands = ch => { const k = KEY[ch === " " ? "Space" : ch === "." ? "Period" : "Key" + ch.toUpperCase()]; if (k) tap(...k, false); };

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) { last = 0; wake(); } }).observe(hero);
  size();
  // Let the words appear first, then get the shaders ready, then let the bears do theirs.
  window.dotsReady = new Promise(done => requestAnimationFrame(() => setTimeout(() => {
    march = program(HAND); dots = program(DOTS);
    (function look() { gl.isContextLost() || ready(march) && ready(dots) ? (wake(), done()) : setTimeout(look, 50); })();
  })));
  let seen = hero.clientWidth + "x" + hero.clientHeight;
  new ResizeObserver(() => { const now = hero.clientWidth + "x" + hero.clientHeight; if (now !== seen) { seen = now; size(); } }).observe(hero);
})();
