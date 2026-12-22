// Four short original demo tunes with word-timed lyrics, made in the browser. Only used outside the Windows app.
window.SW = window.SW || {};
{
// A line: [bar, "words", "beat of each word", "scale step of each word"]
const TUNES=[
 {title:'Late Call',artist:'Demo song one',world:'city',bpm:74,bars:18,root:55,scale:[0,2,3,5,7,8,10],groove:'slow',chords:[[0,3,7,10],[-4,0,3,7],[5,8,12,15],[3,7,10,14]],level:[.35,.6,.6,.9,.9,.4],
  lines:[[2,'Three in the morning again','0 1 1.5 2 4','4 3 2 4 2'],[4,'Rain keeps the city awake','0 1 2 2.5 4','4 5 4 3 2'],[6,'I wrote you a message','0 .5 1.5 2 2.5','2 3 4 3 4'],[8,'Then I let it fade','0 .5 1 1.5 2.5','5 4 3 2 0'],[10,'Three in the morning again','0 1 1.5 2 4','7 5 4 7 4'],[12,'Rain keeps the city awake','0 1 2 2.5 4','7 8 7 5 4'],[14,'Then I let it fade','0 .5 1 1.5 2.5','5 4 3 2 0']]},
 {title:'Glass Garden',artist:'Demo song two',world:'green',bpm:108,bars:24,root:58,scale:[0,2,4,5,7,9,11],groove:'soft',chords:[[0,4,7,11],[-3,0,4,7],[5,9,12,16],[-5,-1,2,5]],level:[.3,.6,.7,1,1,.4],
  lines:[[4,'Stay till the windows fog','0 1.5 2 2.5 4','4 5 4 2 4'],[6,'Green light on your skin','0 1.5 3 3.5 4','4 7 5 4 2'],[8,'Everything grows in the dark','0 2 3 3.5 4','4 5 4 2 4'],[10,'Let the evening in','0 1 1.5 4','2 2 4 2'],[12,'Stay till the windows fog','0 1.5 2 2.5 4','7 9 7 5 7'],[14,'Green light on your skin','0 1.5 3 3.5 4','7 9 8 7 5'],[16,'Everything grows in the dark','0 2 3 3.5 4','7 9 7 5 7'],[18,'Let the evening in','0 1 1.5 4','5 4 2 0']]},
 {title:'Still Water',artist:'Demo song three',world:'lake',bpm:80,bars:18,root:52,scale:[0,2,3,5,7,8,10],groove:'pluck',chords:[[0,7,12,15],[3,10,15,19],[-2,5,10,14],[-4,3,8,12]],level:[.3,.5,.6,.9,.8,.35],
  lines:[[2,'Low light on the water','0 1 2 2.5 3','7 7 5 4 4'],[4,'Nothing moves but me','0 1.5 2.5 3','4 5 4 2'],[6,'I left my name in the quiet','0 .5 1.5 2 3 3.5 4','2 4 5 4 3 2 4'],[8,'And the quiet let it be','0 .5 1 2.5 3 3.5','4 3 4 5 4 2'],[10,'Low light on the water','0 1 2 2.5 3','9 9 8 7 7'],[12,'Nothing moves but me','0 1.5 2.5 3','7 8 7 4'],[14,'And the quiet let it be','0 .5 1 2.5 3 3.5','4 3 4 2 1 0']]},
 {title:'Volta pro Mar',artist:'Demo song four',world:'hills',bpm:102,bars:22,root:62,scale:[0,2,3,5,7,9,10],groove:'samba',chords:[[0,3,7,10],[5,9,12,15],[-2,2,5,9],[-5,-1,2,5]],level:[.35,.6,.6,1,1,.4],
  lines:[[2,'O sol desceu no mar','0 .5 1.5 3 3.5','4 5 4 3 2'],[4,'E a lua vem dançar','0 .5 1 2.5 3.5','2 3 4 5 7'],[6,'Meu coração bateu','0 1 3.5','4 7 5'],[8,'No mesmo tom que o teu','0 .5 2 3 3.5 4','4 5 4 3 3 2'],[10,'Volta, volta pro mar','0 1.5 3 3.5','7 8 7 9'],[12,'Deixa a onda te levar','0 1 1.5 3 3.5','9 8 7 5 7'],[14,'Canta, canta comigo','0 1.5 3','7 8 9'],[16,'Que o céu é nosso abrigo','0 .5 1 2 2.5 4','7 7 9 8 7 7'],[18,'Volta, volta pro mar','0 1.5 3 3.5','7 8 7 4']]}
];
const lines=s=>{const b=60/s.bpm;return SW.finishLines(s.lines.map(([bar,txt,at,deg])=>{const a=at.split(' ').map(Number),d=deg.split(' ').map(Number);const words=txt.split(' ').map((x,i)=>({x,t:(bar*4+a[i])*b,deg:d[i]}));return{start:words[0].t,timed:true,words}}))};
// Two bars at a time, overlap-added: one long render keeps every note alive and takes ten times longer.
async function render(s){const R=44100,bar=240/s.bpm,buf=new AudioBuffer({numberOfChannels:2,length:Math.ceil((s.bars*bar+2.5)*R),sampleRate:R}),jobs=[],ls=lines(s);
  for(let k=0;k<s.bars;k+=2)jobs.push(part(s,ls,k,Math.min(k+2,s.bars)).then(p=>{const at=Math.round(k*bar*R);for(let c=0;c<2;c++){const o=buf.getChannelData(c),d=p.getChannelData(c),n=Math.min(d.length,o.length-at);for(let i=0;i<n;i++)o[at+i]+=d[i]}}));
  await Promise.all(jobs);for(let c=0;c<2;c++){const o=buf.getChannelData(c);for(let i=0;i<o.length;i++)o[i]=Math.tanh(o[i]*1.05)*.9}return buf}
async function part(s,ls,from,to){const R=44100,b=60/s.bpm,t0=from*4*b,ac=new OfflineAudioContext(2,Math.ceil(((to-from)*4*b+3.4)*R),R),hz=m=>440*2**((m-69)/12);
  const G=(v,to=ac.destination)=>{const g=ac.createGain();g.gain.value=v;g.connect(to);return g},e=s.level[Math.min(s.level.length-1,Math.floor(from/s.bars*s.level.length))];
  const nb=ac.createBuffer(1,R,R),nd=nb.getChannelData(0);for(let i=0;i<R;i++)nd[i]=Math.random()*2-1;
  const ib=ac.createBuffer(2,R*1.9,R);for(let c=0;c<2;c++){const d=ib.getChannelData(c);let lp=0;for(let i=0;i<d.length;i++){lp+=(Math.random()*2-1-lp)*.45;d[i]=lp*(1-i/d.length)**3.2}}
  const rev=ac.createConvolver();rev.buffer=ib;rev.connect(G(.75));const dr=G(.35+.6*e),mu=G(.45+.45*e),vo=G(.75);mu.connect(rev);vo.connect(rev);
  const env=(g,t,a,p,d)=>{g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(p,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)};
  const osc=(type,f,t,d,p,to,a=.005,det=0)=>{const o=ac.createOscillator(),g=G(0,to);o.type=type;o.frequency.value=f;o.detune.value=det;o.connect(g);env(g,t,a,p,d);o.start(t);o.stop(t+a+d+.05);return o};
  const nz=(t,d,p,f,type='highpass')=>{const n=ac.createBufferSource(),q=ac.createBiquadFilter(),g=G(0,dr);n.buffer=nb;n.loop=true;q.type=type;q.frequency.value=f;n.connect(q);q.connect(g);env(g,t,.002,p,d);n.start(t,Math.random()*.5);n.stop(t+d+.05)};
  const kick=(t,p,f0,f1,d)=>{const o=osc('sine',f0,t,d,p,dr);o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+.08)};
  const keys=(n,t,d,p)=>{osc('sine',hz(n),t,d,p,mu);osc('sine',hz(n)*2,t,d*.5,p*.28,mu);osc('triangle',hz(n)*4,t,d*.12,p*.1,mu)};
  const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=500+e*1300;lp.connect(mu);
  for(let bar=from;bar<to;bar++){const t=(bar-from)*4*b,ch=s.chords[bar%4],full=e>.45;
    ch.forEach((n,i)=>[-7,7].forEach(d=>osc('sawtooth',hz(s.root+n),t,4.2*b,.028,lp,.35,d+i)));
    if(s.groove==='slow'){[0,2.5].forEach((x,k)=>ch.forEach((n,i)=>keys(s.root+n,t+x*b+i*.018,b*2.4,k?.07:.11)));kick(t,.95,110,42,.75);if(full){kick(t+2.75*b,.8,100,42,.5);nz(t+2*b,.18,.30,1400,'bandpass');nz(t+2*b,.05,.16,3500);for(let i=0;i<8;i++)nz(t+i*b/2,.03,.05+.03*(i%2),9000);if(bar%2)for(let i=0;i<4;i++)nz(t+3.5*b+i*b/8,.025,.05,9000)}osc('sine',hz(s.root-24+ch[0]),t,b*2.6,.40,dr)}
    if(s.groove==='soft'){for(let i=0;i<4;i++){if(full)kick(t+i*b,.72,105,48,.26);nz(t+(i+.5)*b,.05,.06+.06*e,8000)}if(full){nz(t+b,.1,.17,1900,'bandpass');nz(t+3*b,.1,.17,1900,'bandpass')}[0,.75,1.5,2.5,3,3.5].forEach((x,k)=>keys(s.root+12+ch[[0,2,1,3,2,1][k]],t+x*b,b*.8,.12));[0,1.5,2.5,3.5].forEach((x,k)=>osc('triangle',hz(s.root-24+ch[k===2?2:0]),t+x*b,b*.8,.32,dr));}
    if(s.groove==='pluck'){[0,2,1,3,2,1,3,2].forEach((k,i)=>{const n=hz(s.root+ch[k]);osc('triangle',n,t+i*b/2,b*1.7,.17,mu,.003);osc('sawtooth',n,t+i*b/2,b*.22,.04,lp,.002)});osc('sine',hz(s.root-12+ch[0]),t,b*3.4,.36,dr);if(full){kick(t,.62,95,45,.4);kick(t+2.5*b,.42,95,45,.3);nz(t+2*b,.28,.10,2400,'bandpass');for(let i=0;i<4;i++)nz(t+i*b,.07,.035,7000)}}
    if(s.groove==='samba'){kick(t+b,.75,90,52,.42);kick(t+3*b,.9,90,48,.5);for(let i=0;i<16;i++)nz(t+i*b/4,.035,(i%4?.05:.11)*(e+.3),7000);if(full)[0,2,3,5,7,8,10,12,13,15].forEach(i=>nz(t+i*b/4,.04,.15,2600,'bandpass'));[0,.75,1.5,2.5,3.25].forEach(x=>ch.forEach((n,i)=>osc('triangle',hz(s.root+n),t+x*b+i*.008,b*.6,.11,mu)));[0,1.5,2,3.5].forEach((x,i)=>osc('triangle',hz(s.root-24+ch[i%2?2:0]),t+x*b,b*.8,.36,dr))}}
  // the "singer": soft vowel-shaped tones, one note per word
  ls.forEach(l=>l.words.forEach((o,i)=>{if(o.t<t0-1e-6||o.t>=to*4*b-1e-6)return;const t=o.t-t0,m=s.root+s.scale[o.deg%7]+12*Math.floor(o.deg/7),V=[[700,1150,2700],[480,1000,2500],[420,850,2500]][i%3];
    V.forEach((f,k)=>{const q=ac.createBiquadFilter();q.type='bandpass';q.frequency.value=f;q.Q.value=4;q.connect(G([1,.6,.22][k],vo));for(const d of[-6,6]){const x=osc('sawtooth',hz(m),t,Math.max(.35,o.d*1.2),.24,q,.06,d),v=ac.createOscillator(),g=ac.createGain();v.frequency.value=5.1;g.gain.value=13;v.connect(g);g.connect(x.detune);v.start(t+.18);v.stop(t+o.d+.8)}})}));
  return ac.startRendering()}
const art=k=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),bg=(a,b)=>{const g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,a);g.addColorStop(1,b);x.fillStyle=g;x.fillRect(0,0,256,256)};
  if(k===3){bg('#f3b56b','#d9643f');x.fillStyle='#fbe9c6';x.beginPath();x.arc(128,108,48,0,7);x.fill();['#2f7f86','#21606f','#163f55'].forEach((q,i)=>{x.fillStyle=q;x.beginPath();x.moveTo(0,256);for(let p=0;p<=256;p+=4)x.lineTo(p,142+i*32+Math.sin(p*.05+i*1.7)*10);x.lineTo(256,256);x.fill()})}
  else return null;return c};
SW.demoTracks=()=>TUNES.map((s,i)=>({title:s.title,artist:s.artist,world:s.world,lines:lines(s),wordTimed:true,cover:art(i),own:SW.WORLDS[s.world],get:()=>render(s)}));
SW._tunes=TUNES;SW._render=render;
}
