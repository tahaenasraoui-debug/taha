/* Ragdoll polar bears. Eleven soft balls each, held together by sticks: grab one, throw it, or poke it. */
(async () => {
  const box = document.getElementById("play"), canvas = document.getElementById("cubs");
  if (!window.WebGL2RenderingContext) { box.hidden = true; return; }
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  // Waits its turn, like the other animations.
  const queue = window.dotsReady; let done; window.dotsReady = new Promise(r => done = r);
  await queue;
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true });
  if (!gl || gl.isContextLost()) { box.hidden = true; return done(); }
  const MAX = 10, PARTS = 11;

  const BEARS = `
precision highp float;
out vec4 ink;uniform vec2 grid,view;uniform float tall,ground;uniform int count;
uniform vec4 P[110];uniform vec4 around[10];uniform vec4 face[10];uniform vec4 mood[10];   // face: up direction, gaze. mood: blink, scarf
vec4 sum;vec2 px;float k;
void limb(vec2 a,vec2 b,float ra,float rb,float lift){
  vec2 d=b-a;float t=clamp(dot(px-a,d)/max(dot(d,d),.001),0.,1.),r=mix(ra,rb,t);vec2 q=(px-a-d*t)/r;float l=dot(q,q);
  if(l<1.){float z=sqrt(1.-l),w=exp((z*r+lift)*k);sum+=vec4(q,z,1.)*w;}}
float bear(int i){                     // brightness, or -1 where this bear is not
  int j=i*11;vec4 belly=P[j],chest=P[j+1],head=P[j+2];float s=head.z/.42;k=11./s;sum=vec4(0.);
  vec2 up=face[i].xy,side=vec2(-up.y,up.x);
  limb(belly.xy,chest.xy,belly.z,chest.z,0.);
  for(int a=0;a<2;a++){
    vec4 e=P[j+3+a*2],w=P[j+4+a*2],n=P[j+7+a*2],f=P[j+8+a*2];
    limb(chest.xy,e.xy,e.z*1.15,e.z,.10*s);limb(e.xy,w.xy,e.z,w.z,.14*s);
    limb(belly.xy,n.xy,n.z*1.2,n.z,.06*s);limb(n.xy,f.xy,n.z,f.z,.12*s);}
  float body=sum.w;
  limb(head.xy,head.xy,head.z,head.z,.34*s);
  vec2 h=px-head.xy;h=vec2(dot(h,side),dot(h,up))/head.z;vec2 m=vec2(abs(h.x),h.y);
  vec2 ear=head.xy+side*sign(h.x)*head.z*.70+up*head.z*.72;
  limb(ear,ear,head.z*.31,head.z*.31,.16*s);
  if(sum.w<=0.)return -1.;
  vec3 n=normalize(sum.xyz);
  float v=(.20+1.02*max(dot(n,normalize(vec3(-.38,-.66,.68))),0.))*mix(.34,1.,smoothstep(.05,.62,n.z));
  if(dot(h,h)<1.){
    v=mix(v,min(1.,v*1.18+.06),smoothstep(1.,.6,length((h-vec2(0.,-.26))/vec2(.46,.36))));             // muzzle
    v*=1.-.35*smoothstep(.10,.0,abs(length((h-vec2(0.,-.26))/vec2(.46,.36))-1.))*step(h.y,-.2);
    vec2 g=face[i].zw;float shut=mood[i].x;
    if(length((h-vec2(0.,-.10)-g*.09)/vec2(.19,.135))<1.)return .03;
    vec2 e=vec2(abs(h.x-g.x*.07)-.40,h.y-.17-g.y*.07);
    if(length(e/vec2(.125,mix(.145,.045,shut)))<1.)return shut<.5&&length(e-vec2(-.03,.05))<.045?.95:.02;}
  else{
    if(length(m-vec2(.70,.72))<.16&&dot(h,h)>1.05)v*=.45;
    float neck=dot(px-chest.xy,up)/s;                                                        // one of them has a scarf
    if(mood[i].y>.5&&neck>.10&&neck<.34&&abs(dot(px-chest.xy,side))/s<.40)v=mod(dot(px-chest.xy,side)/s*9.,2.)<1.?.16:.55;
    for(int a=0;a<2;a++){vec4 f=P[j+8+a*2];if(length(px-f.xy)<f.z*.50)v*=.42;}}
  return clamp(v,.03,1.);}
void main(){
  vec2 f=floor(gl_FragCoord.xy);float half_=step(tall,f.y),o=.25+.5*half_;vec2 c=vec2(f.x,f.y-tall*half_);
  px=vec2((c.x+o+.5*mod(c.y,2.))*grid.x,(c.y+o)*grid.y);
  float v=-1.;
  for(int i=count-1;i>=0;i--){if(length(px-around[i].xy)<around[i].z){v=bear(i);if(v>=0.)break;}}
  if(v<0.){
    v=0.;float y=px.y-ground-6.*sin(px.x*.006+1.)-3.*sin(px.x*.017);
    if(y>-14.){
      float deep=(view.y-ground);
      v=(.20+.07*sin(px.x*.011+y*.05))*smoothstep(-14.,10.,y)*smoothstep(deep,deep*.35,y);
      for(int i=0;i<count;i++){float s=P[i*11+2].z/.42,high=max(0.,ground-around[i].y)/s;
        v*=1.-.8*smoothstep(1.,.2,length(vec2((px.x-around[i].x)/(s*1.1),(y-8.)/(s*.26))))/(1.+high*high*.5);}}}
  ink=vec4(v,0.,0.,1.);}`;
  const DOTS = `
precision highp float;
out vec4 paint;uniform sampler2D tex;uniform vec2 view,grid;uniform float dpr;uniform int tall;
void main(){
  vec2 p=vec2(gl_FragCoord.x,view.y*dpr-gl_FragCoord.y)/dpr;
  float row=floor(p.y/grid.y),off=.5*mod(row,2.),col=floor(p.x/grid.x-off);
  vec2 c=vec2((col+.5+off)*grid.x,(row+.5)*grid.y);
  ivec2 q=ivec2(max(int(col),0),int(row));
  float v=(texelFetch(tex,q,0).r+texelFetch(tex,q+ivec2(0,tall),0).r)*.5;
  float r=grid.x*.55*sqrt(v),a=v>.02?clamp((r-length(p-c))*dpr+.5,0.,1.):0.;
  paint=vec4(vec3(247.,247.,245.)/255.*a,a);}`;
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
  let A, B;
  const tex = gl.createTexture(), fbo = gl.createFramebuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  // One bear, standing, in units of its own size: x, y (down), radius.
  const REST = [[0, 0, .50], [0, -.40, .41], [0, -1.00, .42], [-.44, -.42, .19], [-.72, -.22, .20], [.44, -.42, .19], [.72, -.22, .20], [-.29, .40, .25], [-.36, .74, .235], [.29, .40, .25], [.36, .74, .235]];
  const far = (a, b) => Math.hypot(REST[a][0] - REST[b][0], REST[a][1] - REST[b][1]);
  // Sticks keep their length; the others only stop two parts from getting closer than that.
  const STICKS = [[0, 1], [1, 2], [1, 3], [3, 4], [1, 5], [5, 6], [0, 7], [7, 8], [0, 9], [9, 10]].map(([a, b]) => [a, b, far(a, b), 0])
    .concat([[0, 2, .84], [3, 5, .62], [7, 9, .40], [8, 10, .40], [0, 8, .62], [0, 10, .62], [1, 4, .44], [1, 6, .44], [1, 7, .62], [1, 9, .62], [2, 4, .50], [2, 6, .50]].map(s => [...s, 1]));
  const SIZES = [1, .72, .86, .62, .94, .68, .8, .74, .9, .64];
  let W = 0, H = 0, dpr, g, cols, rows, unit, floor, raf = 0, last = 0, owed = 0, quiet = 0, still = 0, idle = 0, visible = false, started = false;
  let bears = [], held = null, pointer = { x: 0, y: 0, on: false };

  function add(x, y, tilt = Math.random() * 2 - 1) {
    const n = bears.length ? Math.max(...bears.map(b => b.n)) + 1 : 0, s = unit * SIZES[n % SIZES.length], c = Math.cos(tilt), d = Math.sin(tilt);
    const p = REST.map(([a, b, r]) => ({ x: x + (a * c - b * d) * s, y: y + (a * d + b * c) * s, r: r * s, px: 0, py: 0 }));
    p.forEach(q => { q.px = q.x - (Math.random() - .5); q.py = q.y; });
    if (bears.length >= MAX) bears.splice(bears.findIndex(b => b !== held?.bear), 1);
    bears.push({ n, s, p, inside: false, shut: 0, blink: 1 + Math.random() * 4, gx: 0, gy: 0 });
  }
  function step() {
    const G = unit * .00115;                                                            // 120 of these a second
    for (const b of bears) {
      let hit = 0;
      for (const q of b.p) {
        let vx = (q.x - q.px) * .9985, vy = (q.y - q.py) * .9985; const v = Math.hypot(vx, vy), top = unit * .2;
        if (v > top) { vx *= top / v; vy *= top / v; }
        else if (v < unit * .004) { vx *= .9; vy *= .9; }                              // nearly still: let it settle
        q.px = q.x; q.py = q.y; q.x += vx; q.y += vy + G;
      }
      // A little stuffing: every part leans back toward where it belongs, without pushing the bear anywhere.
      const p = b.p, a = Math.atan2(p[1].y - p[0].y, p[1].x - p[0].x) + Math.PI / 2, c = Math.cos(a), d = Math.sin(a);
      const off = REST.map(([x, y], i) => [p[0].x + (x * c - y * d) * b.s - p[i].x, p[0].y + (x * d + y * c) * b.s - p[i].y]);
      const mx = off.reduce((t, o) => t + o[0], 0) / PARTS, my = off.reduce((t, o) => t + o[1], 0) / PARTS;
      p.forEach((q, i) => { q.x += (off[i][0] - mx) * .006; q.y += (off[i][1] - my) * .006; });
      if (!b.inside && p[0].y > b.s * 1.5) b.inside = true;
    }
    if (held) { const q = held.part; q.x += (pointer.x - q.x) * .22; q.y += (pointer.y - q.y) * .22; }
    for (let turn = 0; turn < 5; turn++) {
      for (const b of bears) for (const [i, j, len, least] of STICKS) {
        const p = b.p[i], q = b.p[j], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || .01, want = len * b.s;
        if (least && d >= want) continue;
        const m = p.r * p.r, n = q.r * q.r, k = (d - want) / d * (least ? .5 : 1), a = n / (m + n) * k, c = m / (m + n) * k;
        p.x += dx * a; p.y += dy * a; q.x -= dx * c; q.y -= dy * c;
      }
      for (let i = 0; i < bears.length; i++) for (let j = i + 1; j < bears.length; j++) {
        const a = bears[i], b = bears[j];
        if (Math.hypot(a.p[1].x - b.p[1].x, a.p[1].y - b.p[1].y) > (a.s + b.s) * 1.6) continue;
        for (const p of a.p) for (const q of b.p) {
          const dx = q.x - p.x, dy = q.y - p.y, min = (p.r + q.r) * .92, dd = dx * dx + dy * dy;
          if (dd >= min * min || !dd) continue;
          const d = Math.sqrt(dd), m = p.r * p.r, n = q.r * q.r, k = (d - min) / d * .6;
          p.x += dx * k * n / (m + n); p.y += dy * k * n / (m + n); q.x -= dx * k * m / (m + n); q.y -= dy * k * m / (m + n);
        }
      }
      for (const b of bears) for (const q of b.p) {
        if (q.y > floor - q.r) {
          const hard = q.y - q.py; if (hard > unit * .075 && q === b.p[2]) b.shut = 1.1;     // landed on his head
          q.y = floor - q.r; if (!turn) { q.px += (q.x - q.px) * .16; q.py = q.y + Math.max(0, hard) * .32; }
        }
        if (q.x < q.r) { const v = q.x - q.px; q.x = q.r; if (!turn) q.px = q.x + v * .5; }
        if (q.x > W - q.r) { const v = q.x - q.px; q.x = W - q.r; if (!turn) q.px = q.x + v * .5; }
        if (b.inside && q.y < q.r) { const v = q.y - q.py; q.y = q.r; if (!turn && v < 0) q.py = q.y + v * .4; }
      }
    }
  }
  function start() {
    if (started || !W) return; started = true;
    const n = W < 600 ? 5 : 7;
    for (let i = 0; i < n; i++) add(W * (.14 + .72 * ((i * 3) % n + .5) / n), calm.matches ? floor - unit * (1.2 + (i % 3) * 1.9) : -unit * (1.4 + i * 1.5));
    if (calm.matches) for (let i = 0; i < 700; i++) step();                              // already lying there
    wake();
  }
  function size() {
    const w = W, h = floor; W = canvas.clientWidth; H = canvas.clientHeight; if (!W) return;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    g = Math.max(dpr >= 2 ? 2.4 : 3, Math.min(7, Math.sqrt(W * H) / 300));
    cols = Math.ceil(W / g) + 1; rows = Math.ceil(H / g) + 1;
    floor = H - Math.max(92, H * .13); unit ||= Math.max(62, Math.min(128, W / 6, H / 6));
    if (w) for (const b of bears) for (const q of b.p) { const dx = q.x * (W / w - 1), dy = floor - h; q.x += dx; q.px += dx; q.y += dy; q.py += dy; }
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cols, rows * 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    wake();
  }
  function draw() {
    const P = new Float32Array(MAX * PARTS * 4), around = new Float32Array(MAX * 4), face = new Float32Array(MAX * 4), mood = new Float32Array(MAX * 4);
    bears.forEach((b, i) => {
      b.p.forEach((q, j) => P.set([q.x, q.y, q.r], (i * PARTS + j) * 4));
      const ux = b.p[2].x - b.p[1].x, uy = b.p[2].y - b.p[1].y, d = Math.hypot(ux, uy) || 1;
      around.set([b.p[0].x, b.p[0].y, b.s * 1.95], i * 4);
      face.set([ux / d, uy / d, b.gx, b.gy], i * 4); mood.set([b.shut > 0 ? 1 : 0, b.n === 0 ? 1 : 0], i * 4);
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, cols, rows * 2); gl.useProgram(A.p);
    gl.uniform2f(A.u.grid, g, g); gl.uniform2f(A.u.view, W, H); gl.uniform1f(A.u.tall, rows); gl.uniform1f(A.u.ground, floor); gl.uniform1i(A.u.count, bears.length);
    gl.uniform4fv(A.u["P[0]"], P); gl.uniform4fv(A.u["around[0]"], around); gl.uniform4fv(A.u["face[0]"], face); gl.uniform4fv(A.u["mood[0]"], mood);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(B.p);
    gl.uniform2f(B.u.view, W, canvas.height / dpr); gl.uniform2f(B.u.grid, g, g); gl.uniform1f(B.u.dpr, dpr); gl.uniform1i(B.u.tall, rows);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function frame(now) {
    raf = 0; if (!visible) return;
    if (!B || !ready(A) || !ready(B)) return void setTimeout(wake, 60);
    const dt = Math.min(.07, last ? (now - last) / 1000 : .016); last = now;
    for (owed += dt; owed >= 1 / 120; owed -= 1 / 120) step();
    for (const b of bears) {
      const h = b.p[2], c = b.p[1], ux = h.x - c.x, uy = h.y - c.y, d = Math.hypot(ux, uy) || 1, lx = pointer.x - h.x, ly = pointer.y - h.y, l = pointer.on ? Math.hypot(lx, ly) + b.s : 1e9;
      const ease = Math.min(1, dt * 9);                                                 // they watch the pointer
      b.gx += ((lx * -uy + ly * ux) / d / l - b.gx) * ease; b.gy += ((lx * ux + ly * uy) / d / l - b.gy) * ease;
      b.shut -= dt; b.blink -= dt; if (b.blink < 0) { b.shut = Math.max(b.shut, .12); b.blink = 2 + Math.random() * 4; }
    }
    draw();
    // Once the pile lies still, stop until somebody touches it.
    quiet += dt;
    if (quiet > .6) {
      let moved = !!held;
      for (const b of bears) for (const q of b.p) { if (Math.hypot(q.x - q.sx, q.y - q.sy) > 2 || q.sx === undefined) moved = true; q.sx = q.x; q.sy = q.y; }
      quiet = 0; idle++; still = moved && (held || idle < 16) ? 0 : still + 1;           // ten seconds untouched is enough
    }
    if (still < 2 || bears.some(b => b.shut > 0)) wake(); else last = 0;
  }
  function wake() { if (!raf && visible) raf = requestAnimationFrame(frame); }
  function stir() { still = idle = 0; wake(); }

  const place = e => { const b = canvas.getBoundingClientRect(); pointer.x = e.clientX - b.left; pointer.y = e.clientY - b.top; pointer.on = true; };
  function under() {
    let best = null, near = 1;
    for (const b of bears) for (const q of b.p) { const d = Math.hypot(q.x - pointer.x, q.y - pointer.y) / (q.r + 12); if (d < near) { near = d; best = { bear: b, part: q }; } }
    return best;
  }
  box.addEventListener("pointerdown", e => {
    if (e.button || e.target.closest("button")) return;
    place(e); held = under(); if (!held) return;
    held.x = pointer.x; held.y = pointer.y; held.at = e.timeStamp;
    bears.splice(bears.indexOf(held.bear), 1); bears.push(held.bear);                   // in front of the others
    box.setPointerCapture(e.pointerId); box.classList.add("holding"); stir();
  });
  // Only a finger on a bear stops the page from scrolling.
  box.addEventListener("touchstart", e => { if (held && e.cancelable) e.preventDefault(); }, { passive: false });
  box.addEventListener("mousedown", e => { if (held) e.preventDefault(); });
  box.addEventListener("pointermove", e => { place(e); if (!held) box.classList.toggle("near", e.pointerType === "mouse" && !e.target.closest("button") && !!under()); stir(); });
  box.addEventListener("pointerleave", () => { pointer.on = false; stir(); });
  const jump = (b, up, side) => { for (const q of b.p) { q.px = q.x - side; q.py = q.y + up; } };
  function drop(e) {
    if (!held) return;
    if (e.type === "pointerup" && e.timeStamp - held.at < 220 && Math.hypot(pointer.x - held.x, pointer.y - held.y) < 8) jump(held.bear, unit * .075, (held.bear.p[0].x - pointer.x) * .03);   // a poke
    if (e.pointerType !== "mouse") pointer.on = false;
    held = null; box.classList.remove("holding"); stir();
  }
  box.addEventListener("pointerup", drop); box.addEventListener("pointercancel", drop);
  document.getElementById("toss").addEventListener("click", () => {
    const up = Math.sqrt(2 * unit * .00115 * H * .5);
    for (const b of bears) jump(b, up * (.75 + Math.random() * .4), (Math.random() - .5) * up * .9), b.p[2].px -= (Math.random() - .5) * up;
    stir();
  });
  document.getElementById("more").addEventListener("click", () => { add(W * (.2 + Math.random() * .6), calm.matches ? unit * 2 : -unit * 1.4); stir(); });

  size();
  A = program(BEARS); B = program(DOTS);
  (function look() { if (gl.isContextLost() || [A, B].every(ready)) { wake(); done(); } else setTimeout(look, 50); })();
  let seen = canvas.clientWidth + "x" + canvas.clientHeight;
  new ResizeObserver(() => { const now = canvas.clientWidth + "x" + canvas.clientHeight; if (now !== seen) { seen = now; size(); stir(); } }).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; last = 0; if (e.isIntersecting && e.boundingClientRect.top < innerHeight * .12) start(); if (visible) stir(); }, { threshold: [0, .3, .4, .5, .6, .7, .8, .85, .9, .95, 1] }).observe(canvas);
})();
