// The places. Each one is a full-screen fragment shader with its own art style.
// Every shader gets the same inputs: the music (uBass, uMid, uHi, uBeat, uEn), four palette
// colours (uDeep, uMidC, uLight, uAcc), a per-song seed, the album cover, and the lyrics.
window.SW = window.SW || {};
{
const COMMON = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform vec2 uRes; uniform float uT,uDrift,uBass,uMid,uHi,uBeat,uEn,uSeed;
uniform vec3 uDeep,uMidC,uLight,uAcc;
uniform sampler2D uL0,uL1,uCover,uP0,uP1,uP2;
uniform vec4 uS0,uS1; // lyric slots: progress, opacity, width on screen, unused
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}
float fb3(vec2 p){float s=0.,a=.55;for(int i=0;i<3;i++){s+=a*vn(p);p=p*2.1+9.;a*=.5;}return s;}
vec3 slot(sampler2D t,vec4 s,vec2 p){vec2 q=p/vec2(s.z,s.z*.25)+.5;if(s.y<.004||q.x<0.||q.x>1.||q.y<0.||q.y>1.)return vec3(0);
  vec4 c=texture(t,q);return vec3(c.r,c.b,1.-smoothstep(s.x-.03,s.x+.03,c.g))*vec3(s.y,s.y,1.);}
// lyrics at p: x = letter shape, y = soft glow around it, z = how much this spot has been sung
vec3 lyr(vec2 p){vec3 a=slot(uL0,uS0,p),b=slot(uL1,uS1,p);float w=a.y+b.y+1e-4;return vec3(max(a.x,b.x),max(a.y,b.y),(a.z*a.y+b.z*b.y)/w);}
`;
const world = body => COMMON + body + `
void main(){vec2 p=(v-.5)*vec2(uRes.x/uRes.y,1.);o=vec4(max(scene(p),0.),1.);}`;

SW.SHADERS = {
/* A cold lake under the moon, filmed. Bass moves the water, voices lift the mist. */
lake: world(`
const float H=-.10;
float peaks(float x,float s){return fbm(vec2(x,s))*.72+abs(vn(vec2(x*2.3,s+4.))-.5)*.42;}
float pine(vec2 p,float n,float s){float m=0.;for(int k=0;k<2;k++){float x=p.x*n*(1.+float(k)*.63)+float(k)*7.3+s,i=floor(x),f=fract(x)-.5+(h1(i+s)-.5)*.35;
  float hh=(.32+.68*h1(i*1.7+s))*1.9/n,y=p.y/hh;if(y<0.){m=1.;}else if(y<1.){float w=(1.-y)*.44*(.62+.38*fract(-y*7.+h1(i)));m=max(m,1.-smoothstep(w-.03,w+.03,abs(f)));}}return m;}
vec3 above(vec2 p){float y=p.y-H;vec2 M=vec2(mix(-.42,.42,step(.5,fract(uSeed*3.7))),.25);
  vec3 fog=mix(uMidC,uLight,.22);vec3 c=mix(fog*.62,uDeep*.55,smoothstep(0.,.52,y));
  float md=length(p-M),cl=fbm(p*vec2(1.7,4.2)+vec2(uDrift*.05,uSeed*9.));
  float stars=step(.9965,h2(floor(p*330.)))*smoothstep(.18,.45,y)*(.35+.65*sin(uT*1.3+h2(floor(p*330.))*4000.)*.5+uHi*.5);c+=uLight*stars*.5*(1.-cl);
  float moon=smoothstep(.0515,.0495,md);float mar=.80+.24*fbm((p-M)*26.+3.);
  c+=uLight*(.42*exp(-md*7.)+.16*exp(-md*2.4))*(.75+.35*uEn+.18*uBeat);
  c=mix(c,uLight*1.12*mar,moon);
  float cm=smoothstep(.42,.85,cl)*smoothstep(-.02,.22,y);c=mix(c,mix(uDeep*.8,uLight,.12+.5*exp(-md*4.)),cm*.62);
  for(int i=0;i<4;i++){float f=float(i),k=(f+1.)/4.;float hgt=(.235-.042*f)*peaks(p.x*(1.1+f*.75)+uDrift*(.006+.012*f)+f*13.+uSeed*20.,f*3.1+uSeed)+.018;
    if(i==3)hgt*=.35+.9*smoothstep(.15,.95,abs(p.x));
    float e=smoothstep(.0022,-.0022,y-hgt);vec3 rock=mix(fog*.55,uDeep*.38,k*.88);rock*=.86+.28*fb3(vec2(p.x*24.,y*44.+f*5.));
    float mist=exp(-max(y,0.)*(17.-f*2.))*(.45+.9*fbm(vec2(p.x*2.1+uDrift*.055*(1.+f*.4),y*7.-uT*.012+f*4.)));
    c=mix(c,rock,e);c=mix(c,fog*(.92+.45*uMid),clamp(mist*(.72+.35*uMid),0.,.92)*step(y,hgt+.1)*(.95-k*.32));
    if(i==2){vec3 L=lyr(p-vec2(0.,H+.115));vec3 ink=mix(fog*1.2,mix(uLight,vec3(1.),.5)*1.12,L.z);float veil=1.-.34*smoothstep(.09,.0,y)*(.5+fbm(vec2(p.x*4.+uDrift*.12,y*9.)));
      c+=uLight*L.y*(.05+.30*L.z);c=mix(c,ink,L.x*(.47+.51*L.z)*veil);}}
  float side=smoothstep(.42,.8,abs(p.x));float tr=pine(vec2(p.x+uDrift*.002,y-.012*side-.004+.05*(1.-side)),17.,uSeed*30.);c=mix(c,uDeep*.16,tr*side);return c;}
vec3 scene(vec2 p){if(p.y>H)return above(p);
  float d=H-p.y,z=1./(d+.035);vec2 w=vec2(p.x*z*.55,z*1.5);
  float n=fbm(vec2(w.x*1.3,w.y*3.2+uT*.16))-.5,n2=fb3(vec2(w.x*5.,w.y*9.-uT*.38))-.5;
  float r=length(vec2(p.x*1.0,(d-.10)*3.4));float ring=sin(r*52.-uT*4.2)*exp(-r*3.1)*uBass;
  vec2 q=vec2(p.x+(n*.075+n2*.028)*smoothstep(0.,.28,d)+ring*.007,H+d*.86+(n*.06+n2*.03+ring*.022)*smoothstep(0.,.2,d)+.0005);
  vec3 c=above(q)*mix(.86,.44,smoothstep(0.,.42,d));c=mix(c,uDeep*.42,smoothstep(.08,.5,d)*.5);
  float mx=mix(-.42,.42,step(.5,fract(uSeed*3.7)));float g=pow(clamp(n2*1.7+n*.8+.32,0.,1.),5.);
  c+=uLight*g*exp(-pow((p.x-mx)/(.045+d*.42),2.))*(.8+1.6*uHi+.5*uBeat)*smoothstep(0.,.05,d);
  float mist=exp(-d*15.)*(.35+fbm(vec2(p.x*2.4+uDrift*.09,d*8.+uT*.02)));c=mix(c,mix(uMidC,uLight,.22)*(.95+.4*uMid),clamp(mist*.85,0.,.9));return c;}`),

/* A rainy window high over a city, very late. Only a few colours; the beat breathes in the lights. */
city: world(`
vec3 lights(vec2 p,float b){vec3 c=mix(uMidC*.34,uDeep*.55,smoothstep(-.35,.42,p.y+.06*fb3(p*2.+uSeed)));
  c+=uAcc*.075*exp(-pow((p.y+.17)*4.2,2.))*(1.+.7*uBass);
  for(int l=0;l<4;l++){float f=float(l),s=4.2+f*2.7;vec2 q=p*s+vec2(f*3.7+uSeed*30.+uDrift*.010*(f+1.),f*1.9);vec2 i=floor(q),g=fract(q)-.5;
    float r=h2(i+f*11.),r2=h2(i+37.+f);vec2 jit=(vec2(h2(i+5.),h2(i+9.))-.5)*.30;
    float sky=-.02+.27*h1(floor((i.x+.5-f*3.7-uSeed*30.-uDrift*.010*(f+1.))/s*3.2+uSeed*8.)+f)*(1.-f*.10);float on=step(.57,r)*smoothstep(sky+.05,sky-.10,(i.y+.5-f*1.9)/s);
    float rad=mix(.05,.345,b)*(.75+.5*r2)*(1.+.10*uBeat*step(.6,r2));float d=length(g-jit);float disc=smoothstep(rad,rad*mix(.35,.62,b),d)*(.78+.30*smoothstep(rad*.5,rad*.92,d));
    vec3 k=r2<.56?mix(uAcc,uLight,.25):r2<.80?uLight:r2<.95?mix(uMidC*2.1,uLight,.35):vec3(.70,.20,.13);
    float tw=.62+.38*sin(uT*(.25+r2*.5)+r*60.);c+=k*disc*on*tw*mix(1.25,.27,b)*(.62+.42*uEn+.55*uBass*step(.55,r));}
  float car=fract(uT*.045+uSeed);c+=mix(uLight,uAcc,.3)*exp(-pow((p.x-mix(-1.4,1.4,car))*7.,2.)-pow((p.y+.33)*13.,2.))*.42;return c;}
vec4 rain(vec2 p,float n,float sp){vec2 q=p*vec2(n,n*.34);float col=floor(q.x);q.y+=uT*sp*(.6+.7*h1(col+n))+h1(col*3.1+n)*9.;vec2 i=floor(q),f=fract(q)-vec2(.5,0.);
  float r=h2(i+n);float x=(r-.5)*.56+sin(f.y*9.+r*30.)*.05,y=.16+.66*fract(r*7.3);y+=.10*sin(uT*.6+r*40.);
  vec2 d=(f-vec2(x,y))*vec2(1.,3.)/1.;float on=step(.42,r);float drop=smoothstep(.115,.06,length(d))*on;
  float tr=smoothstep(.062,.02,abs(f.x-x))*smoothstep(y,y+.05,f.y)*smoothstep(1.,y,f.y)*on;return vec4(d*drop,drop,tr);}
vec2 beads(vec2 p){vec2 q=p*46.;vec2 i=floor(q),f=fract(q)-.5;float r=h2(i+3.);vec2 d=f-(vec2(h2(i),h2(i+1.))-.5)*.6;float a=fract(uT*.06+r);float s=smoothstep(.20*r+.03,.0,length(d))*step(.62,r)*smoothstep(1.,.75,a)*smoothstep(0.,.06,a);return d*s;}
vec3 scene(vec2 p){vec4 a=rain(p,9.,.20+.10*uEn),b=rain(p+3.3,15.,.30+.12*uEn);vec2 bd=beads(p);
  float wet=clamp(a.z+b.z+length(bd)*9.,0.,1.),trail=max(a.w,b.w*.8);vec3 L=lyr(p-vec2(0.,.045));
  float misty=.86-.16*uMid+.10*fbm(p*3.+uSeed);float blur=clamp(misty*(1.-trail*.65)*(1.-wet*.85),.0,1.);
  blur=mix(blur,blur*.35,L.x*(.35+.5*L.z)); // words are wiped into the mist on the glass
  vec2 off=vec2(-1.5,-1.15)*(a.xy+b.xy)-vec2(0.,.20)*(a.z+b.z)*smoothstep(-.35,.3,p.y)+bd*vec2(-1.6,-1.6)-vec2(0.,.14*length(bd)*4.);vec3 c=lights(p+off,blur);c=mix(c,c+uMidC*.11,misty*(1.-wet)*(1.-trail)*(1.-L.x));
  c+=(uLight*.05+uMidC*.10)*wet+uLight*smoothstep(.015,.07,a.y+b.y)*.30;c*=1.-.35*smoothstep(.015,.08,-(a.y+b.y));c+=uMidC*trail*.05;
  vec3 warm=mix(uAcc,vec3(1.,.95,.88),.62);c+=warm*L.y*(.018+.15*L.z);c=mix(c,mix(uMidC*1.4+.17,warm*.97,L.z),L.x*(.40+.54*L.z)*(1.-wet*.45));
  float asp=uRes.x/uRes.y;float fr=0.;fr=max(fr,smoothstep(.0135,.0115,abs(abs(p.x)-asp*.355)));fr=max(fr,smoothstep(-.425,-.43,p.y));
  float lamp=exp(-length((p-vec2(-asp*.5,-.5))*vec2(.8,1.1))*2.1);vec3 room=uDeep*.17+uAcc*lamp*.12;room+=uAcc*.10*smoothstep(-.436,-.429,p.y)*smoothstep(-.425,-.429,p.y)*(1.+uBass);
  c+=uAcc*lamp*.055*(1.+.4*uBass);return mix(c,room,fr);}`),

/* A greenhouse at dusk, painted. The leaves are painted once at start; here they sway and catch light. */
green: world(`
vec4 leafs(sampler2D t,vec2 p,float par,float sw,float sc){float a=uRes.x/uRes.y;vec2 q=p/sc;q.x+=sin(uDrift*.05)*par;float e=length(p*vec2(1./a,1.));
  q+=vec2(sin(uT*.55+p.y*4.+par*40.),cos(uT*.43+p.x*3.+par*20.)*.6)*sw*(.6+1.5*uMid)*e;q.y+=uBeat*.004*e;
  vec2 u=vec2(q.x/a,q.y)+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)u=clamp(u,.001,.999);return texture(t,u);}
vec3 scene(vec2 p){float a=uRes.x/uRes.y;vec2 S=vec2(.16*(fract(uSeed*5.)-.5)+.12,-.12);
  float y=p.y+.05*(fbm(p*2.+uSeed)-.5);vec3 c=mix(mix(uAcc,uLight,.55),mix(uAcc,uMidC,.55),smoothstep(-.22,.16,y));c=mix(c,mix(uMidC,uDeep,.42),smoothstep(.10,.52,y));
  float ds=length(p-S);c+=uLight*(.48*exp(-ds*4.6)+.4*smoothstep(.066,.056,ds))*(.85+.3*uEn+.16*uBeat);
  float cl=fbm(p*vec2(2.2,8.)+vec2(uDrift*.03,3.));c=mix(c,mix(uAcc,uLight,.35)*.95,smoothstep(.5,.78,cl)*.42);
  // glasshouse frame: arched ribs meeting at the ridge
  float rib=1.;for(int i=0;i<7;i++){float x=(float(i)-3.)*.30;float cx=x*(1.-smoothstep(.12,.62,p.y)*.75);rib=min(rib,abs(p.x-cx)-.0035-.0015*step(.5,mod(float(i),2.)));}
  float bar=min(abs(p.y-.17+.10*p.x*p.x),abs(p.y+.14+.02*p.x*p.x))-.0028;rib=min(rib,bar);vec3 iron=mix(uDeep,uMidC,.32);
  float haze=.30+.20*fbm(p*vec2(3.,2.)+vec2(uSeed,uDrift*.03));c=mix(c,mix(uLight,uAcc,.45),haze*.34);
  c=mix(c,iron,smoothstep(.0025,-.0015,rib)*.8);
  vec4 l=leafs(uP0,p,.012,.006,1.12);c=mix(c,mix(l.rgb/max(l.a,.01),mix(uAcc,uMidC,.5),.34),l.a*.9);
  float an=atan(p.y-.34,p.x-.62);float ray=smoothstep(.42,.9,fbm(vec2(an*7.,uDrift*.04+2.)))*exp(-length(p-vec2(.62,.34))*.95);c+=mix(uLight,uAcc,.4)*ray*(.16+.30*uMid);
  l=leafs(uP1,p,.03,.010,1.10);c=mix(c,l.rgb/max(l.a,.01)*(.92+.2*uEn),l.a);
  for(int i=0;i<18;i++){float f=float(i);vec2 m=vec2((h1(f+1.)-.5)*a+sin(uT*.17+f*2.)*.07,mod(h1(f+40.)+uT*.010*(1.+h1(f)),1.)-.5);float dd=length(p-m);c+=uLight*smoothstep(.0055,.0,dd)*(.25+.9*uHi)+uLight*exp(-dd*95.)*.10;}
  l=leafs(uP2,p,.07,.016,1.16);c=mix(c,l.rgb/max(l.a,.01),l.a);return c;}`),

/* Paper-cut hills with the album cover as the sun. Flat, quiet, two or three inks. */
hills: world(`
vec3 scene(vec2 p){float a=uRes.x/uRes.y;float sx=(fract(uSeed*7.)-.5)*.5;vec2 S=vec2(sx,.17);
  vec3 sky=mix(uLight,mix(uLight,uAcc,.5),smoothstep(.45,-.2,p.y));vec3 c=sky;
  float R=.165*(1.+.035*uBeat+.05*uBass);float d=length(p-S);c=mix(c,mix(uLight,uAcc,.32),smoothstep(.30+.03*uEn,.29+.03*uEn,d)*.42);
  c=mix(c,mix(uAcc,texture(uCover,(p-S)/R*.5+.5).rgb,.78),smoothstep(R+.0015,R-.0015,d));
  for(int i=0;i<6;i++){float f=float(i),k=f/5.;float x=p.x*(.75+f*.42)+uDrift*(.012+.03*f)+uSeed*40.+f*5.;
    float hy=.02-.098*f+(.125-.008*f)*(vn(vec2(x*1.5,f))*1.+.38*vn(vec2(x*3.7,f+3.))-.6)+.016*uBass*sin(x*2.2+uT*.7+f);
    if(i==3){vec3 L=lyr(p-vec2(0.,-.085));vec3 ink=mix(mix(uMidC,uLight,.68),mix(uLight,vec3(1.),.75),L.z);c=mix(c,ink,L.x*(.60+.4*L.z));}
    vec3 col=mix(mix(uAcc,uMidC,smoothstep(0.,.32,k)),uDeep,smoothstep(.22,1.,k));col=mix(col,uLight,(1.-k)*.22);
    float sh=smoothstep(.0,-.10,p.y-hy);col*=.93+.09*sh;col*=.965+.07*vn(vec2(x*60.,p.y*160.));
    c=mix(c,c*.86,smoothstep(.016,.0,p.y-hy)*.45);c=mix(c,col,smoothstep(.0012,-.0012,p.y-hy));}
  return c;}`)
};
// Turns the greenhouse into brush strokes: each pixel takes the calmest of four neighbouring patches.
SW.PAINT = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D uTex;uniform vec2 uPx;
void main(){vec3 best=vec3(0);float low=1e9;for(int k=0;k<4;k++){vec2 s=vec2(k%2==0?-1.:1.,k<2?-1.:1.);vec3 m=vec3(0),q=vec3(0);
  for(int i=0;i<=4;i++)for(int j=0;j<=4;j++){vec3 c=texture(uTex,v+vec2(i,j)*s*uPx).rgb;m+=c;q+=c*c;}
  m/=25.;q=abs(q/25.-m*m);float e=q.r+q.g+q.b;if(e<low){low=e;best=m;}}o=vec4(best,1.);}`;
// Last step: painted lyrics where needed, the dissolve between songs, film grain and grading.
SW.FINAL = COMMON.replace('out vec4 o;','out vec4 o;uniform sampler2D uTex,uPrev;uniform float uMix,uPaint,uGrain,uDim;') + `
void main(){float a=uRes.x/uRes.y;vec2 p=(v-.5)*vec2(a,1.);vec3 c=texture(uTex,v).rgb;
  if(uPaint>.5){float br=vn(p*vec2(70.,210.))*.6+vn(p*vec2(210.,60.)+4.)*.4;c*=.955+.09*br;
    vec3 L=lyr(p-vec2(0.,.03)+(vec2(vn(p*38.),vn(p*38.+9.))-.5)*.0035);float body=L.x*(.80+.28*br);
    c=mix(c,mix(c,uLight,.55),L.y*(.20+.25*L.z));c=mix(c,mix(mix(c,uMidC,.55),uDeep*.9,L.z),clamp(body*(.62+.36*L.z),0.,1.));}
  if(uMix<1.){float n=fbm(p*3.2)*.75+vn(p*26.)*.25;float k=smoothstep(uMix*1.5-.5,uMix*1.5-.12,n);c=mix(c,texture(uPrev,v).rgb,k);}
  c*=1.-dot(v-.5,v-.5)*.62;c=c*(1.+.12*c)/(1.+.17*c*c);c+=(h2(v*uRes+fract(uT)*91.)-.5)*uGrain;o=vec4(c*uDim,1.);}`;
}
