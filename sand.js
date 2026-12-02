"use strict";
// The desert floor, worked out per pixel once (not every frame): small dunes, wind
// ripples, pebbles, the footprints of people who came to draw, and a tyre track.
// Seen from a person's height, so it lines up with the wall standing on it.
const SAND = (() => {
  const gc = document.createElement("canvas"), gl = gc.getContext("webgl", { preserveDrawingBuffer: true, antialias: false });
  if (!gl) return null;
  const FS = `
precision highp float;
uniform vec2 size; uniform float lens, perM, night; uniform vec3 lamp;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 hash2(vec2 p){float n=hash(p);return vec2(n,hash(p+n*7.3+1.7));}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float near(float px,float m){return smoothstep(.35,1.6,m*px);}           // fine detail fades before it shimmers
float shoe(vec2 q,float r){                                              // sole and heel pressed in, a rim pushed up
  float sole=length((q-vec2(0.,.045))/vec2(.047,.085)),heel=length((q+vec2(0.,.085))/vec2(.036,.042)),d=min(sole,heel);
  return -.022*(1.-smoothstep(.72,1.,d))+.009*exp(-pow((d-1.15)*5.,2.))+.0035*sin(q.y*190.)*(1.-smoothstep(.6,.85,d))*r;}
float ground(vec2 p,float px,out float stone){
  stone=0.;
  float h=.11*fbm(p*.55)+.05*fbm(p*1.9+7.)+.018*near(px,.12)*fbm(p*7.);
  float calm=smoothstep(.42,.62,fbm(p*.4+20.));                          // wind ripples, where nobody walked
  h+=.0075*calm*near(px,.16)*sin(p.y*44.+6.*noise(p*1.3)+2.5*p.x);
  h+=.004*near(px,.02)*(noise(p*46.)-.5);
  for(int i=0;i<2;i++){                                                  // two steps per cell, going every way
    float s=i==0?.62:.83;vec2 c=floor(p/s+float(i)*.37);vec2 r=hash2(c+float(i)*31.);
    if(r.x>.36*calm){vec2 q=p-(c-float(i)*.37+.3+.4*r.yx)*s;float a=6.283*hash(c+9.1);q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;h+=shoe(q,near(px,.03))*near(px,.08);}}
  float tx=p.x-1.15-.5*sin(p.y*.28)-.13*p.y,w=abs(tx);                    // a bike went past
  h+=near(px,.07)*(-.017*(1.-smoothstep(.022,.034,w))+.006*exp(-pow((w-.044)*90.,2.))+.006*(1.-smoothstep(.018,.03,w))*sin((p.y+w*1.6)*118.)*near(px,.05));
  for(int i=0;i<3;i++){                                                  // pebbles, and a few real stones
    float s=i==0?.19:i==1?.47:1.5,big=i==0?.012:i==1?.03:.085;vec2 c=floor(p/s);vec2 r=hash2(c+float(i)*57.);
    if(r.x>(i==2?.72:.6)){float R=big*(.5+r.y);vec2 q=p-(c+.25+.5*hash2(c+3.3))*s;q*=1.+.35*vec2(noise(q*60.+c),noise(q*55.-c));float d=length(q)/R;
      if(d<1.){float k=near(px,R);stone=max(stone,k);h+=k*R*.75*sqrt(1.-d*d);}}}
  return h;}
void main(){
  float y=size.y-gl_FragCoord.y,x=gl_FragCoord.x-size.x*.5;
  float row=max(y,2.),m=1.6/row;                                          // metres per pixel on this row
  vec2 p=vec2(x*m,lens*m);float px=1./m,e=max(.004,m*.8),st,s2;
  float h=ground(p,px,st),hx=ground(p+vec2(e,0.),px,s2),hz=ground(p+vec2(0.,e),px,s2);
  vec3 n=normalize(vec3((h-hx)/e,1.,(h-hz)/e));
  float tone=fbm(p*.8+3.),grit=mix(.5,noise(p*130.),near(px,.008));
  vec3 base=mix(vec3(.79,.66,.53),vec3(.9,.79,.66),tone)*(.9+.2*grit);
  base=mix(base,mix(vec3(.6,.5,.42),vec3(.74,.66,.58),hash(floor(p*9.))),st*.8);
  float lit;
  if(night>.5){                                                           // the wall is a lamp standing on the ground
    vec3 l=lamp-vec3(p.x,h,p.y);lit=.1+1.5*max(0.,dot(n,normalize(vec3(l.x,max(l.y,.12),l.z))));
    lit*=.75+.4*smoothstep(-.02,.03,h-.09*fbm(p*.55)-.03);
  }else lit=.4+.82*max(0.,dot(n,normalize(vec3(-.62,.5,.35))));
  base*=lit;
  float haze=smoothstep(60.,5.,y*900./lens);
  if(night<.5)base=mix(base,vec3(.8,.7,.6),haze*.6);
  gl_FragColor=vec4(base,1.);}`;
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"], [gl.FRAGMENT_SHADER, FS]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error("sand:", gl.getShaderInfoLog(s)); return null; }
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = k => gl.getUniformLocation(prog, k);

  // W x H pixels of ground, the top row being the horizon; `foot` = how far below
  // the horizon the wall stands. lit: by the wall at night, or else by the sun.
  return function draw(W, H, foot, lit) {
    if (gl.isContextLost()) return null;
    const lens = W < H ? H * 1.3 : H * 1.8;
    gc.width = W; gc.height = H; gl.viewport(0, 0, W, H);
    gl.uniform2f(U("size"), W, H); gl.uniform1f(U("lens"), lens); gl.uniform1f(U("night"), lit ? 1 : 0);
    gl.uniform3f(U("lamp"), 0, .75, lens * 1.6 / Math.max(8, foot));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return gc;
  };
})();
