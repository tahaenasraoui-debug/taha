/* A 3D polar bear drawn as white halftone dots. It walks in through the snow, then watches the pointer. */
(async () => {
  const canvas = document.getElementById("bear");
  // One animation gets ready at a time, the hands first: doing them all at once froze the page while it loaded.
  const queue = window.dotsReady; let done; window.dotsReady = new Promise(r => done = r);
  await queue;
  const gl = canvas?.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true });
  if (!gl || gl.isContextLost()) return;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const FRAG = `
precision highp float;
out vec4 ink;uniform int Z;   // Z is always 0, stops the compiler unrolling the loops
uniform vec2 view,grid;uniform float tall,scale,time,roam;uniform vec2 foot;
uniform mat3 look;uniform vec3 head;uniform vec4 L[16];
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float bone(vec3 p,vec4 a,vec4 b){vec3 d=b.xyz-a.xyz,q=p-a.xyz;float t=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*t)-mix(a.w,b.w,t);}
float egg(vec3 p,vec3 r){float k=length(p/r);return (k-1.)*min(r.x,min(r.y,r.z));}
vec3 toHead(vec3 p){return (p-head)*look;}
float skull(vec3 h){
  float d=egg(h-vec3(-.03,.025,0.),vec3(.25,.180,.170));
  d=smin(d,bone(h,vec4(.10,.005,0.,.125),vec4(.475,-.060,0.,.070)),.13);        // long snout
  d=smin(d,bone(h,vec4(.06,-.085,0.,.105),vec4(.40,-.118,0.,.050)),.05);        // lower jaw
  vec3 e=vec3(h.x,h.y,abs(h.z));
  d=smin(d,length((e-vec3(-.150,.165,.125))*vec3(1.25,1.,1.))-.052,.04);
  d=smin(d,length(e-vec3(.150,.085,.075))-.05,.06);                             // brow
  return d;}
float map(vec3 p){
  vec3 s=vec3(p.x,p.y,abs(p.z));
  float d=egg(p-vec3(-.62,1.02,0.),vec3(.62,.53,.44));             // rump
  d=smin(d,egg(p-vec3(.0,.95,0.),vec3(.85,.44,.42)),.3);           // belly
  d=smin(d,egg(p-vec3(.52,1.03,0.),vec3(.50,.46,.37)),.3);         // shoulders
  d=smin(d,bone(p,vec4(.62,1.10,0.,.37),vec4(head-look*vec3(.14,.02,0.),.185)),.22);
  d=smin(d,length(p-vec3(-1.22,1.02,0.))-.085,.1);
  for(int i=Z;i<4;i++){
    float l=smin(bone(p,L[i*4],L[i*4+1]),bone(p,L[i*4+1],L[i*4+2]),.1);
    l=smin(l,bone(p,L[i*4+2],L[i*4+3]),.07);
    d=smin(d,l,.16);}
  return smin(d,skull(toHead(p)),.15);}
float hash(vec2 p){uvec2 q=uvec2(ivec2(p*8.))*uvec2(1597334673u,3812015801u);uint n=(q.x^q.y)*1597334673u;n^=n>>15;n*=2246822519u;n^=n>>13;return float(n>>8)/16777216.;}
float tone(vec2 px,vec2 cell){
  vec2 q=(px-foot)/scale;q.y=-q.y;
  float cy=cos(.62),sy=sin(.62),cp=cos(.16),sp=sin(.16);           // turned toward us, seen from slightly above
  vec3 right=vec3(cy,0.,-sy),fw=normalize(vec3(-sy*cp,-sp,-cy*cp)),up=cross(right,fw);
  vec3 o=right*q.x+up*q.y-fw*6.;
  float t=0.,d;bool hit=false;
  if(abs(q.x)<1.9&&q.y<2.1&&q.y>-.6)for(int i=Z;i<60;i++){d=map(o+fw*t);if(d<.004){hit=true;break;}t+=d*.92;if(t>9.)break;}
  if(hit){
    vec3 p=o+fw*t;vec3 n=vec3(0.);for(int i=Z;i<4;i++){vec3 e=2.*vec3(float(((i+3)>>1)&1),float((i>>1)&1),float(i&1))-1.;n+=e*map(p+e*.008);}n=normalize(n);
    vec3 h=toHead(p);vec3 a=vec3(h.x,h.y,abs(h.z));
    if(a.z<.2&&skull(h)<.03){                                       // the face is only ever drawn on the head
      if(length((h-vec3(.545,-.045,0.))/vec3(.040,.042,.055))<1.)return 0.;             // nose
      if(length(a.xy-vec2(.168,.078))<.026&&a.z>.04)return 0.;                          // eyes
      if(h.x>.17&&h.x<.50&&abs(h.y+.098+.05*(h.x-.2))<.0085)return .04;}                // mouth line
    float ao=0.,s=1.;for(int i=Z+1;i<5;i++){float r=.07*float(i);ao+=(r-map(p+n*r))*s;s*=.65;}
    ao=clamp(1.-ao*2.2,0.,1.);
    float key=max(dot(n,normalize(vec3(.35,.75,.55))),0.),rim=pow(1.-max(dot(n,-fw),0.),2.5);
    return clamp((.10+key*.92+rim*.25)*mix(.35,1.,ao),.05,1.);}
  float gt=-o.y/fw.y;vec3 gp=o+fw*gt;float g=0.;
  if(gp.y<.01&&q.y<.55){
    float far=length(gp.xz*vec2(.42,.55));
    float drift=.5+.5*sin(gp.x*2.1+roam*2.1+sin(gp.z*1.7)*1.3);
    g=(.16+.13*drift)*smoothstep(2.3,.3,far)*smoothstep(.5,.1,q.y);
    g*=1.-.85*smoothstep(1.25,.35,length((gp.xz-vec2(-.15,-.12))*vec2(.72,1.7)));}
  float fall=floor(time*7.+hash(vec2(cell.x,3.))*90.),f=hash(vec2(cell.x,cell.y-fall));
  if(f>.9935)g=max(g,.10+.32*hash(cell.xx+1.7));
  return g;}
void main(){                // two samples per dot: the first in the lower half of the texture, the second in the upper
  vec2 f=floor(gl_FragCoord.xy);float s=step(tall,f.y),k=.25+.5*s;vec2 c=vec2(f.x,f.y-tall*s);
  ink=vec4(vec3(tone(vec2((c.x+k+.5*mod(c.y,2.))*grid.x,(c.y+k)*grid.y),c)),1.);}`;
  const DOTS = `
precision highp float;
out vec4 paint;uniform sampler2D tex;uniform vec2 view,grid;uniform float dpr;uniform int tall;
void main(){
  vec2 p=vec2(gl_FragCoord.x,view.y*dpr-gl_FragCoord.y)/dpr;
  float row=floor(p.y/grid.y),off=.5*mod(row,2.),col=floor(p.x/grid.x-off);
  vec2 c=vec2((col+.5+off)*grid.x,(row+.5)*grid.y);
  ivec2 q=ivec2(int(col),int(row));
  float v=(texelFetch(tex,q,0).r+texelFetch(tex,q+ivec2(0,tall),0).r)*.5;
  if(col<0.)v=0.;
  float r=grid.x*.55*sqrt(v),a=v>.02?clamp((r-length(p-c))*dpr+.5,0.,1.):0.;
  paint=vec4(vec3(.97,.975,.96)*a,a);}`;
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
  let A, B;
  const tex = gl.createTexture(), fbo = gl.createFramebuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  let W, H, dpr, g, cols, rows, scale, foot, raf = 0, last = 0, t0 = 0, visible = false, half = 0, whole = true, pace = 30;
  let yaw = -.3, pitch = 0, aim = [-.3, 0], roam = 0;
  function size() {
    W = canvas.clientWidth; H = canvas.clientHeight; if (!W) return;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    scale = Math.min(W / 3.2, H / 2.15, 330); g = Math.max(3.4, Math.min(6.2, scale / 50));
    cols = Math.ceil(W / g) + 1; rows = Math.ceil(H / g) + 1; foot = [W / 2 - scale * .15, H - scale * .32];
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cols, rows * 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    last = 0; whole = true; wake();
  }
  function legs(walk) {
    const out = [];
    [[1, 1, 0], [1, -1, .5], [-1, 1, .75], [-1, -1, .25]].forEach(([front, side, ph]) => {
      const c = (roam * .85 + ph) * Math.PI * 2, swing = Math.sin(c) * .26 * walk, lift = Math.max(0, Math.cos(c)) * .13 * walk, z = side * (front > 0 ? .21 : .23);
      if (front > 0) {
        const fx = .60 + swing, fy = .115 + lift;
        out.push([.52, .92, z, .235], [.55 + swing * .45, .5 + lift * .5, z * 1.05, .175], [fx, fy + .02, z * 1.08, .135], [fx + .14, fy - .01, z * 1.1, .118]);
      } else {
        const fx = -.80 + swing, fy = .115 + lift;
        out.push([-.72, .86, z, .30], [-.60 + swing * .55, .5 + lift * .6, z * 1.08, .2], [fx, fy + .03, z * 1.08, .135], [fx + .17, fy - .01, z * 1.1, .118]);
      }
    });
    return out;
  }
  function frame(now) {
    raf = 0; if (!visible) return;
    if (!B || !ready(A) || !ready(B)) return void setTimeout(wake, 60);
    if (now - last > pace) {
      const dt = Math.min(60, last ? now - last : 16) / 1000; last = now; t0 ||= now;
      const k = calm.matches ? 1 : Math.min(1, (now - t0) / 4200), walk = calm.matches ? 0 : Math.min(1, (1 - k) * 4);
      roam += dt * .95 * walk;
      const ease = Math.min(1, dt * 4), side = (1 - k) ** 1.6;
      yaw += ((walk > .1 ? 0 : aim[0]) - yaw) * ease; pitch += ((walk > .1 ? 0 : aim[1]) - pitch) * ease;
      // Looking down, the neck drops and the face stays turned aside: straight down at us, a long snout looks wrong.
      const down = Math.max(0, -pitch), Y = yaw < 0 ? yaw * (1 - down * 1.15) : yaw, X = pitch + down * .5;
      const cy = Math.cos(Y), sy = Math.sin(Y), cp = Math.cos(X), sp = Math.sin(X);
      const M = [[cy * cp, -cy * sp, sy], [sp, cp, 0], [-sy * cp, sy * sp, cy]];
      // The neck does part of the work: it swings and lowers the head, the head only turns the rest of the way.
      const lean = .27 + pitch * 1.15, turn = Y * .38, reach = .74 * Math.cos(lean);
      const t = calm.matches ? 0 : now / 1000, bob = Math.sin(roam * 10.7) * .02 * walk + Math.sin(t * 1.5) * .008;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.useProgram(A.p); gl.uniform1f(A.u.tall, rows);
      gl.uniform2f(A.u.view, W, H); gl.uniform2f(A.u.grid, g, g); gl.uniform1f(A.u.scale, scale);
      gl.uniform1f(A.u.time, t); gl.uniform1f(A.u.roam, roam); gl.uniform2f(A.u.foot, foot[0] - side * (W / 2 + scale * 1.6), foot[1]);
      gl.uniformMatrix3fv(A.u.look, false, [0, 1, 2].flatMap(c => [M[0][c], M[1][c], M[2][c]]));
      gl.uniform3f(A.u.head, .62 + reach * Math.cos(turn), 1.10 + .74 * Math.sin(lean) + bob, -reach * Math.sin(turn)); gl.uniform4fv(A.u["L[0]"], legs(walk).flat());
      // Each frame refreshes one sample per dot and keeps the other from the frame before. Slower once he stands still.
      half ^= 1; pace = walk || Math.abs(aim[0] - yaw) + Math.abs(aim[1] - pitch) > .02 ? 30 : 46;
      for (const s of whole || calm.matches ? [0, 1] : [half]) { gl.viewport(0, s * rows, cols, rows); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      whole = false;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(B.p);
      gl.uniform2f(B.u.view, W, canvas.height / dpr); gl.uniform2f(B.u.grid, g, g); gl.uniform1f(B.u.dpr, dpr); gl.uniform1i(B.u.tall, rows);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (!calm.matches) wake();
  }
  function wake() { if (!raf && visible) raf = requestAnimationFrame(frame); }
  addEventListener("pointermove", e => {
    if (!visible) return;
    const b = canvas.getBoundingClientRect(), hx = b.left + foot[0] + scale * 1.05, hy = b.top + foot[1] - scale * 1.2;
    aim = [Math.max(-.85, Math.min(.45, -.6 + (e.clientX - hx) / W * 1.8)), Math.max(-.42, Math.min(.32, (hy - e.clientY) / H * .7))];
  }, { passive: true });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; last = 0; whole = true; wake(); }, { threshold: .15 }).observe(canvas);
  size();
  A = program(FRAG); B = program(DOTS);
  (function look() { if (gl.isContextLost() || [A, B].every(ready)) { wake(); done(); } else setTimeout(look, 50); })();
  let seen = canvas.clientWidth + "x" + canvas.clientHeight;
  new ResizeObserver(() => { const now = canvas.clientWidth + "x" + canvas.clientHeight; if (now !== seen) { seen = now; size(); } }).observe(canvas);
})();
