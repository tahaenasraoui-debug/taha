/* Scroll into the polar bear's mouth. One camera path: snow, jaws, throat, belly.
   The same canvas stays behind the apps, so you read them from inside,
   then opens into daylight, which is the paper the next section is printed on. */
(async () => {
  const zone = document.getElementById("gulp"), canvas = document.getElementById("maw");
  const run = zone.querySelector(".run"), words = zone.querySelector(".words"), column = zone.querySelector(".wrap"), play = document.getElementById("play");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  zone.classList.toggle("still", calm.matches); zone.classList.toggle("flat", !window.WebGL2RenderingContext);
  // One animation gets ready at a time, the hands first: doing them all at once froze the page while it loaded.
  const queue = window.dotsReady; let done; window.dotsReady = new Promise(r => done = r);
  await queue;
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  if (!gl || gl.isContextLost()) { zone.classList.add("flat"); return done(); }

  const FRAG = `
precision highp float;
out vec4 ink;            // r is brightness
uniform float tall;uniform int Z;           // Z is always 0, stops the compiler unrolling the loops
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
  return length(p.xy-vec2(0.,y))-r;}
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
float hash(vec2 p){uvec2 q=uvec2(ivec2(p*8.))*uvec2(1597334673u,3812015801u);uint n=(q.x^q.y)*1597334673u;n^=n>>15;n*=2246822519u;n^=n>>13;return float(n>>8)/16777216.;}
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
  vec2 f=floor(gl_FragCoord.xy);float s=step(tall,f.y),k=.25+.5*s;vec2 c=vec2(f.x,f.y-tall*s);   // lower half: first sample of each dot, upper half: second
  ink=vec4(shade(vec2((c.x+k+.5*mod(c.y,2.))*grid.x,(c.y+k)*grid.y),c),0.,0.,1.);}`;
  // The den. Takes over inside the throat, where all you can see ahead is the tunnel.
  const DEN = `
precision highp float;
out vec4 ink;uniform int Z;
uniform vec2 view,grid;uniform float tall,walls,focal,time,clear,lit,away,wave;uniform vec3 cam;uniform vec4 who[5];uniform vec2 how[5];  // place+size, turn+head size
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float egg(vec3 p,vec3 r){return (length(p/r)-1.)*min(r.x,min(r.y,r.z));}
float bone(vec3 p,vec3 a,vec3 b,float r,float s){vec3 d=b-a,q=p-a;float t=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*t)-mix(r,s,t);}
vec3 local(vec3 p,int i){p=(p-who[i].xyz)/who[i].w;float c=cos(how[i].x),s=sin(how[i].x);return vec3(p.x*c-p.z*s,p.y,p.x*s+p.z*c);}
vec3 headOf(vec3 q,int i){q-=vec3(0.,1.20,.08);float a=.06*sin(time*1.1+float(i)*2.3),c=cos(a),s=sin(a);return vec3(q.x*c+q.y*s,q.y*c-q.x*s,q.z)/how[i].y;}
float sitter(vec3 q,int i){            // one bear, sitting down, facing us
  float far=length(q-vec3(0.,.8,.1))-1.25;if(far>.35)return far;
  vec3 s=vec3(abs(q.x),q.yz);
  float d=egg(q-vec3(0.,.55,0.),vec3(.52,.60+.012*sin(time*1.6+float(i)),.47));
  bool up=i==3&&q.x<0.;
  vec3 paw=up?vec3(.74+.09*sin(time*5.)*wave,1.30,.22):vec3(.36,.46,.46);
  d=smin(d,bone(s,vec3(.36,.76,.08),paw,.155,.125),.14);
  d=smin(d,bone(s,vec3(.28,.18,.16),vec3(.42,.16,.62),.20,.165),.12);
  vec3 h=headOf(q,i),e=vec3(abs(h.x),h.yz);
  float k=egg(h,vec3(.37,.325,.33));
  k=smin(k,egg(h-vec3(0.,-.085,.29),vec3(.175,.135,.20)),.10);
  k=smin(k,length((e-vec3(.265,.265,-.03))*vec3(1.,1.,1.5))-.095,.05);
  return smin(d,k*how[i].y,.12);}
const float FLOOR=-1.95;
vec2 map(vec3 p){                      // y: 0 wall, 1 floor, 2 bear, 3 log, 4 light
  float in1=smoothstep(-1.1,-3.2,p.z),y=mix(-.42-.24*max(p.z,0.),-.75,in1);
  float room=length(p.xy-vec2(0.,y))-mix(.27*smoothstep(1.05,.35,p.z),.9,in1);
  room=max(room,-p.z-5.);
  room=smin(room,egg(p-vec3(0.,-.45,-6.9),vec3(4.2,2.5,3.9)),.6);
  vec2 o=vec2(-room*.8,0.);
  float f=p.y-FLOOR-.05*sin(p.x*1.7+1.)*sin(p.z*1.3);if(f<o.x)o=vec2(f,1.);
  for(int i=Z;i<5;i++){float b=sitter(local(p,i),i)*who[i].w;if(b<o.x)o=vec2(b,2.);}
  vec3 c=(p-vec3(-.12,FLOOR,away))/.66;                                                // campfire, two thirds size
  if(length(c)<.9){
    vec3 s=vec3(abs(c.x),c.yz);
    float l=min(bone(c,vec3(-.30,.07,.10),vec3(.28,.10,-.10),.065,.065),bone(c,vec3(.28,.07,.14),vec3(-.24,.12,-.12),.065,.065));
    l*=.66;if(l<o.x)o=vec2(l,3.);
    float sway=c.y*c.y*.22*sin(time*5.-c.y*5.);vec3 w=c-vec3(sway,0.,0.);               // three tongues of flame
    float fl=smin(bone(w,vec3(0.,.17,0.),vec3(.02,.74,0.),.185,.010),bone(w,vec3(-.12,.13,.03),vec3(-.21,.50+.05*sin(time*8.),.03),.105,.008),.05);
    fl=smin(fl,bone(w,vec3(.12,.13,.03),vec3(.23,.42+.06*sin(time*9.+2.),.03),.10,.008),.05)*.46;
    if(fl<o.x)o=vec2(fl,4.);}
  else o.x=min(o.x,(length(c)-.8)*.66);
  float bx=clamp(floor(p.x/.42+.5),-7.,7.)*.42;                                       // fairy lights
  float by=.95-.30*abs(sin(bx*1.05+.5))-.0*bx;
  float bulb=length(p-vec3(bx,by,away-1.95))-.050;if(bulb<o.x)o=vec2(bulb,4.);
  return o;}
float shade(vec2 px){
  vec3 rd=normalize(vec3((px.x-view.x*.5)/focal,(view.y*.5-px.y)/focal,-1.));
  float t=.02;vec2 h=vec2(0.);bool hit=false;
  for(int i=Z;i<90;i++){h=map(cam+rd*t);if(h.x<.0025*(1.+t)){hit=true;break;}t+=h.x*.85;if(t>14.)break;}
  if(!hit)return 0.;
  vec3 p=cam+rd*t,n=vec3(0.);
  if(h.y>3.5)return lit*(p.y>0.?1.:mix(1.,.42,smoothstep(.12,.46,p.y-FLOOR+.5*abs(p.x+.12))));
  for(int i=Z;i<4;i++){vec3 e=2.*vec3(float(((i+3)>>1)&1),float((i>>1)&1),float(i&1))-1.;n+=e*map(p+e*.006).x;}
  n=normalize(n);
  vec3 fire=vec3(-.12,FLOOR+.45,away)-p;float fd=length(fire);
  float flick=1.+.06*sin(time*9.)+.04*sin(time*14.3),lamp=max(dot(n,-rd),0.);
  float glow=max(dot(n,fire/fd)*.7+.3,0.)*flick/(1.+.28*fd*fd);
  float v;
  if(h.y>2.5)v=.10+.35*glow;
  else if(h.y>1.5){
    float best=9.;vec3 q=p,hd=p;int who_=0;
    for(int i=Z;i<5;i++){vec3 l=local(p,i);float b=sitter(l,i)*who[i].w;if(b<best){best=b;q=l;hd=headOf(l,i);who_=i;}}
    vec3 e=vec3(abs(hd.x),hd.yz),s=vec3(abs(q.x),q.yz);
    if(length((hd-vec3(0.,-.035,.475))/vec3(.070,.052,.06))<1.)return .03;                  // nose
    if(hd.z>.1&&length(e.xy-vec2(.140,.055))<.043)return length(hd.xy-vec2(sign(hd.x)*.14-.013,.070))<.014?.9*lit:.02;  // eyes
    float ao=0.,w=1.;for(int i=Z+1;i<4;i++){float r=.07*float(i);ao+=(r-map(p+n*r).x)*w;w*=.6;}
    v=(.16+.62*max(dot(n,normalize(vec3(-.35,.6,.7))),0.)+.75*glow)*mix(.3,1.,clamp(1.-ao*2.4,0.,1.));
    if(who_==0&&q.y>.86&&q.y<1.02&&length(q.xz)<.50&&hd.y<-.12)v*=mod(atan(q.x,q.z)*6.,2.)<1.?.20:.42;      // dad's scarf
    if(length(s.xy-vec2(.42,.17))<.075&&q.z>.70)v*=.35;}                                      // soles
  else if(h.y>.5){
    float sh=1.;for(int i=Z;i<5;i++)sh*=mix(.35,1.,smoothstep(.35,.85,length((p.xz-who[i].xz)/who[i].w-vec2(0.,.15))));
    v=min(.08+.62*glow,.46)*sh*mix(.35,1.,smoothstep(.25,.75,length((p.xz-vec2(0.,away-.25))*vec2(1.,.6))));}
  else{v=mix((.03+.46*lamp)*exp(-t*.85),.04+.30*glow+.07*lamp,smoothstep(-1.2,-3.2,p.z));}
  float dim=smoothstep(-1.,-2.6,p.z);
  return clamp(v*mix(1.,lit,dim),0.,1.)*1.;}
void main(){
  vec2 f=floor(gl_FragCoord.xy);float s=step(tall,f.y),k=.25+.5*s;vec2 c=vec2(f.x,f.y-tall*s);   // lower half: first sample of each dot, upper half: second
  vec2 px=vec2((c.x+k+.5*mod(c.y,2.))*grid.x,(c.y+k)*grid.y);
  float quiet=mix(1.,walls*.38*smoothstep(clear+10.,clear+120.,abs(px.x-view.x*.5)),1.-wave);
  ink=vec4(shade(px)*quiet,0.,0.,1.);}`;
  const DOTS = `
precision highp float;
out vec4 paint;uniform sampler2D tex;uniform vec2 view,grid;uniform float dpr,enter,leave,even;uniform int tall;
float daylight(vec2 c){                // 1 is solid paper: along the top on the way in, from the middle on the way out
  float reach=length(view)*.5,soft=view.y*.34;
  float hole=clamp((leave*(reach+soft)-length(c-view*vec2(.5,.52)))/soft,0.,1.);
  return max(mix(hole,leave,even),enter>0.?1.-smoothstep(0.,enter,c.y-grid.y*.5):0.);}
void main(){
  vec2 p=vec2(gl_FragCoord.x,view.y*dpr-gl_FragCoord.y)/dpr;
  float row=floor(p.y/grid.y),off=.5*mod(row,2.),col=floor(p.x/grid.x-off);
  vec2 c=vec2((col+.5+off)*grid.x,(row+.5)*grid.y);
  ivec2 q=ivec2(max(int(col),0),int(row));
  float v=(texelFetch(tex,q,0).r+texelFetch(tex,q+ivec2(0,tall),0).r)*.5;
  float day=daylight(c),r=max(v>.02?grid.x*.55*sqrt(v):0.,grid.x*.78*sqrt(day)),a=r>0.?clamp((r-length(p-c))*dpr+.5,0.,1.):0.;
  if(day>.995)a=1.;
  paint=vec4(mix(vec3(.059,.071,.067),vec3(247.,247.,245.)/255.,a),1.);}`;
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
  let A, B, C;
  const tex = gl.createTexture(), fbo = gl.createFramebuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const mix = (a, b, t) => a + (b - a) * t, step = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  // Scroll progress, then where the camera is and how wide the jaws are.
  const PATH = [[0, -.42, 5.5], [.14, -.36, 5.2], [.40, -.04, 3.9], [.46, -.13, 3.3], [.54, -.64, 1.9], [.59, -.65, 1.15], [.64, -.53, .45], [.69, -.43, -.2], [.76, -.50, -1.3], [.90, -1.0, -2.75], [1, -1.0, -2.85]];
  function pose(p) {
    let i = 1; while (i < PATH.length - 1 && p > PATH[i][0]) i++;
    const a = PATH[i - 1], b = PATH[i], t = Math.max(0, Math.min(1, (p - a[0]) / (b[0] - a[0])));
    return [mix(a[1], b[1], t), mix(a[2], b[2], t), step(.16, .38, p)];
  }
  // Dad, mum, a cub on dad's head, one waving, one small one. x, height, z, size, turn, head size.
  const FAMILY = [[-1.15, 0, -.35, 1, .28, 1], [1.12, 0, -.45, .92, -.26, 1], [-1.19, 1.42, -.30, .36, .2, 1.3], [.42, 0, -.75, .52, -.1, 1.25], [-1.88, 0, .35, .46, .5, 1.3]];
  let W = 0, H, dpr, g, cols, rows, raf = 0, last = 0, visible = false, at = null, pace = 30, spot = 0, turn = 0, whole = true, still = 0, before = null, was = 0;
  function size() {
    W = canvas.clientWidth; H = canvas.clientHeight; if (!W) return;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    g = Math.max(dpr >= 2 ? 2.4 : 3, Math.min(7, Math.sqrt(W * H) / 300));
    cols = Math.ceil(W / g) + 1; rows = Math.ceil(H / g) + 1;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cols, rows * 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    last = 0; whole = true; still = 0; wake();
  }
  function frame(now) {
    raf = 0; if (!visible) return;
    if (!C || !ready(A) || !ready(B) || !ready(C)) return void setTimeout(wake, 60);
    if (now - last > pace) {
      const gap = last ? now - last : 16, dt = Math.min(60, gap); last = now;
      const top = -zone.getBoundingClientRect().top, len = run.offsetHeight - H;
      let goal = Math.max(0, top / Math.max(1, len));
      if (calm.matches) goal = top > H * .5 ? Math.max(1, top / len) : .42;
      // Struggling? Draw less often, never with bigger dots. It speeds up again by itself.
      pace = gap > pace + 34 && gap < 400 ? Math.min(90, pace * 1.15) : Math.max(Math.abs(top - spot) > 1 || at === null || Math.abs(at - goal) > .002 ? 30 : 46, pace * .97);
      spot = top;
      at = at === null || calm.matches || Math.abs(goal - at) > 1.5 ? goal : at + (goal - at) * Math.min(1, dt / 90);
      const p = Math.min(1, at);
      const [y, z, open] = pose(p), belly = step(.80, 1, p), t = calm.matches ? 0 : now / 1000, wide = open * .74, bow = mix(.36, 0, open);
      words.style.opacity = calm.matches ? 1 - belly : 1 - step(.16, .34, p);
      const toys = play.getBoundingClientRect(), walls = step(H * .35, H, toys.top);          // the walls go dark for the ragdolls
      const left = toys.bottom, out = Math.max(0, Math.min(1, -.25 - left / H)), leave = out ** 1.5;   // apps gone: the family, then daylight
      const inside = z < -.15, P = inside ? C : A, focal = Math.min(H * .82, W * 1.25), fade = Math.max(1 - step(1, 1 + H * .55 / len, at), step(H * .12, -H * .2, left));
      // Behind the app cards, and once it is all daylight, nothing you can see moves: keep the picture that is there.
      const rest = !calm.matches && top > 0 && (leave === 1 || (fade === 0 && leave === 0 && goal >= 1 && (walls === 0 || walls === 1)));
      const scene = rest ? 1 + leave + walls * 2 : 0;
      if (scene && scene === still) return;
      if (before !== P || Math.abs(goal - was) > .2) whole = true;
      before = P; was = goal;
      if (leave < 1) {                     // once it is all daylight there is no bear to draw
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.useProgram(P.p); gl.uniform1f(P.u.tall, rows);
        gl.uniform2f(P.u.view, W, H); gl.uniform2f(P.u.grid, g, g); gl.uniform1f(P.u.focal, focal); gl.uniform1f(P.u.time, t);
        gl.uniform1f(P.u.clear, column.clientWidth / 2);
        gl.uniform3f(P.u.cam, Math.sin(t * .5) * .05 * (1 - step(.3, .6, p)), y, z);
        if (inside) {
          const tight = Math.max(.66, Math.min(1, W / focal / 1.75)), back = -6.1 - (1 - tight) * 4.8;      // squeeze together on phones
          gl.uniform1f(C.u.lit, step(.15, 1.1, -z)); gl.uniform1f(C.u.away, back + .95); gl.uniform1f(C.u.wave, fade); gl.uniform1f(C.u.walls, walls);
          gl.uniform4fv(C.u["who[0]"], FAMILY.flatMap(([x, up, dz, size], i) => [x * tight - (i === 3 ? (1 - tight) * .55 : 0), -1.95 + up, back + dz + (i === 3 ? (1 - tight) * .9 : 0), size]));
          gl.uniform2fv(C.u["how[0]"], FAMILY.flatMap(b => [b[4], b[5]]));
        } else {
          gl.uniform1f(A.u.gape, open); gl.uniform1f(A.u.belly, belly);
          gl.uniform2f(A.u.jaw, Math.cos(wide), Math.sin(wide)); gl.uniform2f(A.u.nod, Math.cos(bow), Math.sin(bow));
        }
        // Two samples per dot. Each frame refreshes one and keeps the other from the frame before.
        turn ^= 1;
        for (const s of whole || rest || calm.matches ? [0, 1] : [turn]) { gl.viewport(0, s * rows, cols, rows); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      }
      whole = false; still = scene;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(B.p);
      gl.uniform2f(B.u.view, W, canvas.height / dpr); gl.uniform2f(B.u.grid, g, g); gl.uniform1f(B.u.dpr, dpr); gl.uniform1i(B.u.tall, rows);
      gl.uniform1f(B.u.enter, Math.max(0, Math.min(76, -top))); gl.uniform1f(B.u.leave, leave); gl.uniform1f(B.u.even, calm.matches ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (!calm.matches) wake();
  }
  function wake() { if (!raf && visible) raf = requestAnimationFrame(frame); }
  addEventListener("scroll", wake, { passive: true });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; last = 0; pace = 30; whole = true; still = 0; if (!visible) at = null; wake(); }).observe(canvas);
  size();
  A = program(FRAG); B = program(DOTS); C = program(DEN);
  (function look() { if (gl.isContextLost() || [A, B, C].every(ready)) { wake(); done(); } else setTimeout(look, 50); })();
  let seen = canvas.clientWidth + "x" + canvas.clientHeight;
  new ResizeObserver(() => { const now = canvas.clientWidth + "x" + canvas.clientHeight; if (now !== seen) { seen = now; size(); } }).observe(canvas);
})();
