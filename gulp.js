/* Scroll into the polar bear's mouth. One camera path: snow, jaws, throat, belly.
   The same canvas stays behind the apps, so you read them from inside. */
(() => {
  const zone = document.getElementById("gulp"), canvas = document.getElementById("maw");
  const run = zone.querySelector(".run"), words = zone.querySelector(".words"), column = zone.querySelector(".wrap");
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  if (!gl) { zone.classList.add("flat"); return; }
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  zone.classList.toggle("still", calm.matches);

  const FRAG = `
precision highp float;
out vec4 ink;            // r is brightness
uniform int Z;           // always 0, stops the compiler unrolling the loops
uniform vec2 view,grid;uniform float focal,time,gape,clear,belly;uniform vec3 cam;uniform vec2 jaw,nod;
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float egg(vec3 p,vec3 r){return (length(p/r)-1.)*min(r.x,min(r.y,r.z));}
float bone(vec3 p,vec3 a,vec3 b,float r,float s){vec3 d=b-a,q=p-a;float t=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*t)-mix(r,s,t);}
const vec3 NECK=vec3(0.,0.,-.9),HINGE=vec3(0.,-.30,0.);
vec3 toHead(vec3 p){p-=NECK;return vec3(p.x,p.y*nod.x+p.z*nod.y,p.z*nod.x-p.y*nod.y)+NECK;}
vec3 toJaw(vec3 h){h-=HINGE;return vec3(h.x,h.y*jaw.x+h.z*jaw.y,h.z*jaw.x-h.y*jaw.y)+HINGE;}
float tube(vec3 p){      // distance to the wall of the throat and belly, from inside
  float in1=smoothstep(-1.1,-3.2,p.z),y=mix(-.42-.24*max(p.z,0.),-1.15,in1);
  float r=mix(.27*smoothstep(1.05,.35,p.z),1.28,in1)*gape;
  float throat=.022*sin(p.z*19.)*smoothstep(.45,-.1,p.z)*(1.-in1);
  float rib=.27*pow(.5+.5*cos(p.z*4.6),4.)*in1;
  return length(p.xy-vec2(0.,y))-r+throat+rib+.03*in1*sin(time*1.3);}
float teeth(vec3 h,vec3 j){
  vec3 s=vec3(abs(h.x),h.yz),k=vec3(abs(j.x),j.yz);
  float d=smin(bone(s,vec3(.180,-.24,1.18),vec3(.190,-.36,1.225),.055,.038),bone(s,vec3(.190,-.36,1.225),vec3(.176,-.49,1.20),.038,.004),.02);
  d=min(d,smin(bone(k,vec3(.165,-.28,1.05),vec3(.180,-.17,1.095),.048,.033),bone(k,vec3(.180,-.17,1.095),vec3(.172,-.06,1.075),.033,.004),.02));
  float f=clamp(floor(s.x/.042),0.,2.);d=min(d,egg(s-vec3(.021+.042*f,-.298,1.335-.012*f*f),vec3(.019,.030,.020)));
  float g=clamp(floor(k.x/.036),0.,2.);d=min(d,egg(k-vec3(.018+.036*g,-.245,1.175-.010*g*g),vec3(.016,.034,.018)));
  float m=clamp(floor((s.z-.50)/.15),0.,2.);d=min(d,egg(s-vec3(.235,-.31,.575+.15*m),vec3(.036,.055,.066)));
  return d;}
// y: 0 fur, 1 throat, 2 tongue, 3 tooth, 4 lower jaw
vec2 map(vec3 p){
  vec3 h=toHead(p),s=vec3(abs(h.x),h.yz);
  float d=egg(h-vec3(0.,.12,-.38),vec3(.76,.62,.92));                              // skull
  d=smin(d,egg(s-vec3(.34,-.20,-.28),vec3(.46,.50,.62)),.28);                      // cheeks
  d=smin(d,bone(h*vec3(1.,1.06,1.),vec3(0.,.10,.22),vec3(0.,-.055,1.28),.45,.262),.30);   // snout
  d=smin(d,egg(s-vec3(.105,-.17,1.24),vec3(.175,.15,.27)),.10);                    // lip pads
  d=smin(d,egg(s-vec3(.25,.36,.30),vec3(.17,.12,.22)),.16);                        // brow
  d=smin(d,egg(h-vec3(0.,.055,1.525),vec3(.165,.110,.095)),.05);                   // nose
  float w=max(0.,.52-h.z);d=max(d,-(h.y+.29+2.2*w*w));                             // roof of the mouth
  vec3 e=s-vec3(.60,.64,-.58);float ear=egg(e,vec3(.180,.185,.12));ear=max(ear,-egg(e-vec3(.01,.0,.125),vec3(.115,.12,.085)));
  d=smin(d,ear,.10);
  vec3 j=toJaw(h);float jw=bone(j*vec3(1.,1.12,1.),vec3(0.,-.47,.02),vec3(0.,-.415,1.06),.36,.205);
  jw=max(jw,j.y+.265);jw=max(jw,-egg(j-vec3(0.,-.24,.62),vec3(.165,.075,.50)));
  float k=mix(.24,.012,smoothstep(.12,.55,j.z)),m=jw<d?4.:0.;
  d=smin(d,jw,k);
  // neck, shoulders, legs
  vec3 q=vec3(abs(p.x),p.yz);
  float b=bone(p,vec3(0.,-.16,-.85),vec3(0.,-.85,-2.2),.72,1.34);
  b=smin(b,egg(p-vec3(0.,-1.25,-2.5),vec3(1.62,1.45,1.25)),.4);
  b=smin(b,max(length(p.xy-vec2(0.,-1.15))-1.62,p.z+2.6),.3);
  b=smin(b,bone(q,vec3(.88,-1.7,-2.15),vec3(.80,-3.45,-1.95),.60,.44),.35);
  b=smin(b,egg(q-vec3(.80,-3.66,-1.62),vec3(.50,.27,.62)),.18);
  if(b<d)m=0.;
  d=smin(d,b,.32);
  float t=tube(p);if(-t>d){d=-t;m=1.;}
  if(gape>.02){
    vec3 g=j-vec3(0.,-.225+.05*smoothstep(.70,1.05,j.z),.58);
    float to=max(bone(g*vec3(1.,1.9,1.),vec3(0.,0.,-.4),vec3(0.,0.,.27),.13,.125)*.6+.007*smoothstep(.05,0.,abs(j.x)),-(t+.07));
    if(to<d){d=to;m=2.;}
    float th=teeth(h,j);if(th<d){d=th;m=3.;}}
  return vec2(d,m);}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);
  float a=mix(mix(hash(i.xy+i.z*17.),hash(i.xy+vec2(1.,0.)+i.z*17.),f.x),mix(hash(i.xy+vec2(0.,1.)+i.z*17.),hash(i.xy+1.+i.z*17.),f.x),f.y);i.z+=1.;
  return mix(a,mix(mix(hash(i.xy+i.z*17.),hash(i.xy+vec2(1.,0.)+i.z*17.),f.x),mix(hash(i.xy+vec2(0.,1.)+i.z*17.),hash(i.xy+1.+i.z*17.),f.x),f.y),f.z);}
float shade(vec2 px,vec2 cell){
  vec2 q=vec2(px.x-view.x*.5,view.y*.5-px.y)/focal;
  vec3 rd=normalize(vec3(q,-1.));
  float t=.02;vec2 h=vec2(0.);bool hit=false;
  for(int i=Z;i<84;i++){h=map(cam+rd*t);if(h.x<.0025*(1.+t)){hit=true;break;}t+=h.x*.8;if(t>14.)break;}
  if(hit){
    if(cam.z<1.3)h.y=max(h.y,1.);                                                          // inside, there is no fur
    vec3 p=cam+rd*t,n=vec3(0.);
    for(int i=Z;i<4;i++){vec3 e=2.*vec3(float(((i+3)>>1)&1),float((i>>1)&1),float(i&1))-1.;n+=e*map(p+e*.012).x;}
    n=normalize(n);
    float lamp=max(dot(n,-rd),0.);
    if(h.y<.5||h.y>3.5){
      vec3 c=toHead(p),s=vec3(abs(c.x),c.yz),j=toJaw(c);
      if(length((c-vec3(0.,.055,1.56))/vec3(.170,.112,.13))<1.)                                // nose, wet on top
        return .035+.30*pow(max(dot(n,normalize(vec3(-.25,.85,.45))),0.),10.);
      float eye=length((s.xy-vec2(.268,.345))/vec2(.074,.060));
      if(c.z>.2&&eye<1.)return length(c.xy-vec2(sign(c.x)*.268-.020,.366))<.017?.9:.02;
      float thick=mix(.022,.034,gape);
      bool front=c.z>.40&&p.z>-.2;
      if(h.y<.5&&front&&c.y<-.29+thick)return .035;                       // black lips
      if(gape>.3&&p.z>-.1&&tube(p)<.085)return .05;
      if(h.y>3.5&&front&&j.y>-.265-thick)return .03;
      float ao=0.,w=1.;for(int i=Z+1;i<5;i++){float r=.10*float(i);ao+=(r-map(p+n*r).x)*w;w*=.62;}
      float key=max(dot(n,normalize(vec3(-.42,.70,.58))),0.);
      float v=(.07+key*.74+lamp*.12+.26*max(dot(n,normalize(vec3(.65,.25,.6))),0.))*mix(.22,1.,clamp(1.-ao*1.5,0.,1.));
      v*=.80+.40*noise(p*vec3(13.,5.,9.));                                                     // fur
      v*=mix(.55,1.,smoothstep(1.,1.6,eye+step(c.z,.2)*9.));                                   // dark around the eyes
      v*=mix(.5,1.,smoothstep(.06,.12,length((s-vec3(.61,.64,-.50))*vec3(1.,1.,.4))));        // inside of the ears
      if(p.z<-.3)v*=mix(1.-.62*gape,1.,smoothstep(.25,1.05,length(p.xy-vec2(0.,-.95))));       // jaw shadow on the chest
      return clamp(v,.04,1.);}
    float dim=exp(-t*mix(.85,.30,belly));
    if(h.y>2.5)return clamp(.45+.6*max(dot(n,normalize(vec3(-.3,.5,.8))),0.),0.,1.)*(p.z<.55&&cam.z>1.3?.4:1.)*mix(.55,1.,dim);
    if(h.y>1.5)return (.10+.34*max(dot(n,normalize(vec3(-.2,.7,.7))),0.))*(cam.z>1.3?1.:mix(.4,.9,dim));                               // tongue
    float wall=(.03+.46*lamp+.22*max(n.z,0.))*dim*mix(1.,.45,smoothstep(1.2,2.2,cam.z));
    float side=smoothstep(clear-40.,clear+110.,abs(px.x-view.x*.5));                        // keep the reading column calm
    return min(wall*mix(1.,mix(.14,1.35,side),belly),.75);}
  if(cam.z<1.3)return 0.;                                                                  // no snow in here
  float g=0.,ty=(-3.92-cam.y)/rd.y;
  if(rd.y<0.&&ty>0.&&ty<16.){vec3 gp=cam+rd*ty;
    g=(.20+.10*sin(gp.x*1.6+sin(gp.z*1.3)))*smoothstep(15.,5.,ty);
    g*=1.-.8*smoothstep(2.4,.6,length((gp.xz-vec2(0.,-1.9))*vec2(.8,.9)));}
  float fall=floor(time*7.+hash(vec2(cell.x,3.))*90.),f=hash(vec2(cell.x,cell.y-fall));
  if(f>.9935)g=max(g,.10+.32*hash(cell.xx+1.7));
  return g;}
void main(){             // two samples per dot, on two texture rows
  vec2 f=floor(gl_FragCoord.xy),c=vec2(f.x,floor(f.y*.5));float k=.25+.5*(f.y-c.y*2.);
  ink=vec4(shade(vec2((c.x+k+.5*mod(c.y,2.))*grid.x,(c.y+k)*grid.y),c),0.,0.,1.);}`;
  const DOTS = `
precision highp float;
out vec4 paint;uniform sampler2D tex;uniform vec2 view,grid;uniform float dpr;
void main(){
  vec2 p=vec2(gl_FragCoord.x,view.y*dpr-gl_FragCoord.y)/dpr;
  float row=floor(p.y/grid.y),off=.5*mod(row,2.),col=floor(p.x/grid.x-off);
  vec2 c=vec2((col+.5+off)*grid.x,(row+.5)*grid.y);
  ivec2 q=ivec2(max(int(col),0),int(row)*2);
  float v=(texelFetch(tex,q,0).r+texelFetch(tex,q+ivec2(0,1),0).r)*.5;
  float r=grid.x*.55*sqrt(v),a=v>.02?clamp((r-length(p-c))*dpr+.5,0.,1.):0.;
  paint=vec4(mix(vec3(.059,.071,.067),vec3(.97,.975,.96),a),1.);}`;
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
  const A = program(FRAG), B = program(DOTS), tex = gl.createTexture(), fbo = gl.createFramebuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const mix = (a, b, t) => a + (b - a) * t, step = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  // Scroll progress, then where the camera is and how wide the jaws are.
  const PATH = [[0, -.42, 5.5], [.14, -.36, 5.2], [.40, -.04, 3.9], [.46, -.13, 3.3], [.55, -.64, 1.9], [.62, -.65, 1.15], [.68, -.53, .45], [.76, -.43, -.2], [1, -1.15, -3.8]];
  function pose(p) {
    let i = 1; while (i < PATH.length - 1 && p > PATH[i][0]) i++;
    const a = PATH[i - 1], b = PATH[i], t = Math.max(0, Math.min(1, (p - a[0]) / (b[0] - a[0])));
    return [mix(a[1], b[1], t), mix(a[2], b[2], t), step(.16, .38, p)];
  }
  let W = 0, H, dpr, g, cols, rows, raf = 0, last = 0, visible = false, at = null, coarse = 1, slow = 0;
  function size() {
    W = canvas.clientWidth; H = canvas.clientHeight; if (!W) return;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    g = Math.max(3.4, Math.min(5.6, Math.sqrt(W * H) / 245)) * coarse;
    cols = Math.ceil(W / g) + 1; rows = Math.ceil(H / g) + 1;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cols, rows * 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    last = 0; wake();
  }
  function frame(now) {
    raf = 0; if (!visible) return;
    if (!ready(A) || !ready(B)) return void setTimeout(wake, 60);
    if (now - last > 30) {
      const gap = last ? now - last : 16, dt = Math.min(60, gap); last = now;
      slow = gap > 58 && gap < 400 ? slow + 1 : Math.max(0, slow - .5);               // too slow here: use bigger dots
      if (slow > 10 && coarse < 2) { coarse *= 1.3; slow = 0; return void size(); }
      const top = -zone.getBoundingClientRect().top, len = run.offsetHeight - H;
      let goal = Math.max(0, top / Math.max(1, len));
      if (calm.matches) goal = top > H * .5 ? 1 : .42;
      at = at === null || calm.matches || Math.abs(goal - at) > 1.5 ? goal : at + (goal - at) * Math.min(1, dt / 90);
      const p = Math.min(1, at), deep = calm.matches ? 0 : Math.max(0, at - 1) * len / H;
      const [y, z, open] = pose(p), belly = step(.80, 1, p), t = calm.matches ? 0 : now / 1000, wide = open * .74, bow = mix(.36, 0, open);
      words.style.opacity = calm.matches ? 1 - belly : 1 - step(.16, .34, p);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, cols, rows * 2); gl.useProgram(A.p);
      gl.uniform2f(A.u.view, W, H); gl.uniform2f(A.u.grid, g, g);
      gl.uniform1f(A.u.focal, Math.min(H * .82, W * 1.25)); gl.uniform1f(A.u.time, t); gl.uniform1f(A.u.gape, open);
      gl.uniform1f(A.u.belly, belly); gl.uniform1f(A.u.clear, column.clientWidth / 2);
      gl.uniform3f(A.u.cam, Math.sin(t * .5) * .05 * (1 - step(.3, .6, p)), y, z - deep * .22); gl.uniform2f(A.u.jaw, Math.cos(wide), Math.sin(wide)); gl.uniform2f(A.u.nod, Math.cos(bow), Math.sin(bow));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(B.p);
      gl.uniform2f(B.u.view, W, canvas.height / dpr); gl.uniform2f(B.u.grid, g, g); gl.uniform1f(B.u.dpr, dpr);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (!calm.matches) wake();
  }
  function wake() { if (!raf && visible) raf = requestAnimationFrame(frame); }
  if (calm.matches) addEventListener("scroll", wake, { passive: true });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; last = 0; slow = 0; if (!visible) at = null; wake(); }).observe(canvas);
  new ResizeObserver(size).observe(canvas);
})();
