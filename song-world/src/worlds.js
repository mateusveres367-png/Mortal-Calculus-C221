// Which place a song gets, and the look of each place. Add a favourite song to SPECIAL.
window.SW = window.SW || {};
{
const hex=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255);
// font: how lyrics are lettered; size: tallest letters allowed (px in a 2048x512 lyric sheet); w: sheet width in screen heights
SW.WORLDS={
  lake:{name:'Moonlit lake',font:'600 {}px Cormorant, Georgia, serif',size:205,w:1.12,y:.015,space:0,colors:['#0b1720','#3b5563','#dbe7ea','#8fb0bd']},
  city:{name:'Rainy window',font:'400 {}px Jost, "Segoe UI", sans-serif',size:132,w:1.18,y:.045,space:10,colors:['#0a0e18','#26344e','#ffe2b8','#e8994a']},
  green:{name:'Greenhouse',font:'600 {}px Caveat, "Segoe Print", cursive',size:212,w:1.12,y:.03,space:0,colors:['#12302c','#3f7263','#ffe6bd','#ef9a70']},
  hills:{name:'Paper hills',font:'600 {}px Barlow, "Segoe UI", sans-serif',size:140,w:1.12,y:-.085,space:3,colors:['#1f2a44','#5d6f8f','#f6e7cf','#e2815a']}
};
SW.SPECIAL=[
  {title:'nutshell',artist:'alice in chains',world:'lake',colors:['#0b1720','#3b5563','#dbe7ea','#8fb0bd'],seed:.13},
  {title:'passionfruit',artist:'drake',world:'green',colors:['#12302c','#3f7263','#ffe6bd','#ef9a70'],seed:.42},
  {title:'marvins room',artist:'drake',world:'city',colors:['#0a0e18','#26344e','#ffe2b8','#e8994a'],seed:.27}
];
const norm=s=>(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f']/g,'').replace(/\s*[([-].*$/,'').trim();
SW.songKey=s=>norm(s.artist).split(',')[0]+'|'+norm(s.title);
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return(h>>>0)/4294967296};
/* Album cover -> four gentle colours: dark, middle, light, accent. */
const hsl=(h,s,l)=>[0,8,4].map(n=>{const k=(n+h*12)%12;return l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1))});
SW.palette=c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,b=new Array(24).fill(0);let sat=0,n=0;
  for(let i=0;i<d.length;i+=16){const r=d[i]/255,g=d[i+1]/255,l=d[i+2]/255,M=Math.max(r,g,l),s=M-Math.min(r,g,l);n++;sat+=s;if(s<.1)continue;const h=(M===r?(g-l)/s:M===g?2+(l-r)/s:4+(r-g)/s);b[Math.floor(((h+6)%6)*4)%24]+=s*M}
  sat=Math.min(1,sat/n*2.4);const top=b.map((v,i)=>[v,i]).sort((p,q)=>q[0]-p[0]),h1=(top[0][1]+.5)/24,o=top.find(t=>t[0]>0&&Math.min(Math.abs(t[1]-top[0][1]),24-Math.abs(t[1]-top[0][1]))>3),h2=o?(o[1]+.5)/24:(h1+.08)%1;
  const cool=h=>Math.abs(((h-.58+1.5)%1)-.5),[lo,hi]=cool(h1)<cool(h2)?[h1,h2]:[h2,h1]; // cooler hue in the shadows, warmer in the light
  return[hsl(lo,.38*sat+.05,.10),hsl(lo,.30*sat+.03,.36),hsl(hi,.50*sat+.05,.87),hsl(hi,.58*sat+.05,.60)]};
SW.place=song=>{const key=SW.songKey(song),sp=SW.SPECIAL.find(x=>norm(song.title).startsWith(x.title)&&norm(song.artist).includes(x.artist)),h=hash(key),ids=Object.keys(SW.WORLDS);
  let world=sp?.world||song.world||ids[Math.floor(h*ids.length)];try{world=localStorage.getItem('scene:'+key)||world}catch{}
  if(!SW.WORLDS[world])world='hills';
  const own=sp&&sp.world===world;return{world,seed:own?sp.seed:hash(key+'s'),colors:own?sp.colors.map(hex):song.cover?SW.palette(song.cover):SW.WORLDS[world].colors.map(hex),special:!!own}};
SW.fallbackCover=song=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),h=hash(SW.songKey(song))*360,k=(a,s,l)=>`hsl(${(h+a)%360} ${s}% ${l}%)`,g=x.createLinearGradient(0,0,90,256);
  g.addColorStop(0,k(0,45,68));g.addColorStop(1,k(150,40,34));x.fillStyle=g;x.fillRect(0,0,256,256);for(let i=0;i<5;i++){x.fillStyle=k(i*22,48,60-i*9);x.beginPath();x.arc(60+i*38,250-i*18,120-i*17,0,7);x.fill()}return c};
/* The greenhouse plants, painted leaf by leaf into three layers. */
SW.paintLeaves=(asp,cols,seed)=>{let r=Math.floor(seed*1e6)+7;const R=(a=1,b)=>{r=(r*16807)%2147483647;const t=r/2147483647;return b===undefined?t*a:a+t*(b-a)};
  const css=(c,a=1)=>`rgb(${c.map(v=>Math.round(Math.max(0,Math.min(1,v))*255)).join(' ')} / ${a})`,mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),[deep,mid,light,acc]=cols,H=900,W=Math.round(Math.min(2200,Math.max(520,H*asp)));
  const layer=draw=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.lineCap='round';draw(x);return c};
  const strokes=(x,len,w,col,hi)=>{for(let i=0;i<26;i++){const t=R(.06,.94),s=R()<.5?-1:1,wd=w*Math.sin(Math.PI*Math.pow(t,.8));x.strokeStyle=css(mix(col,hi,R(.6)),R(.25,.6));x.lineWidth=R(1.5,len*.016+2);x.beginPath();x.moveTo(len*t*.94,s*2);x.quadraticCurveTo(len*(t+.05),s*wd*.4,len*(t+.13),s*wd*R(.6,.9));x.stroke()}
    x.strokeStyle=css(mix(col,hi,.62),.8);x.lineWidth=Math.max(1.5,len*.011);x.beginPath();x.moveTo(0,0);x.lineTo(len*.96,0);x.stroke()};
  const at=(x,px,py,a,f)=>{x.save();x.translate(px,py);x.rotate(a);f();x.restore()};
  const blade=(x,px,py,a,len,w,col,hi)=>at(x,px,py,a,()=>{x.beginPath();x.moveTo(0,0);x.bezierCurveTo(len*.2,-w*1.15,len*.72,-w*.95,len,0);x.bezierCurveTo(len*.72,w*.95,len*.2,w*1.15,0,0);const g=x.createLinearGradient(0,-w,0,w);g.addColorStop(0,css(mix(col,hi,.5)));g.addColorStop(.5,css(col));g.addColorStop(1,css(mix(col,deep,.45)));x.fillStyle=g;x.fill();x.clip();strokes(x,len,w,col,hi)});
  const split=(x,px,py,a,len,col,hi)=>at(x,px,py,a,()=>{const w=len*.52;x.beginPath();x.moveTo(0,0);for(const s of[-1,1]){const n=6;for(let i=0;i<n;i++){const t=(i+.2)/n,u=(i+.95)/n,wd=w*Math.pow(Math.sin(Math.PI*(t*.86+.1)),.7);x.quadraticCurveTo(len*(t-.05),s*wd*1.05,len*(t+.11),s*wd);x.quadraticCurveTo(len*(u+.03),s*wd*.8,len*u*.95,s*w*.17)}x.lineTo(len,0);if(s<0){x.lineTo(0,0)}}
    x.closePath();const g=x.createLinearGradient(0,-w,len*.4,w);g.addColorStop(0,css(mix(col,hi,.55)));g.addColorStop(.55,css(col));g.addColorStop(1,css(mix(col,deep,.5)));x.fillStyle=g;x.fill();x.clip();strokes(x,len,w,col,hi)});
  const frond=(x,px,py,a,len,col,hi)=>at(x,px,py,a,()=>{const n=24;for(let i=n;i>0;i--){const t=i/n,cx=len*t,cy=len*.17*t*t,l=len*.36*Math.sin(Math.PI*(t*.8+.14));for(const s of[-1,1]){x.fillStyle=css(mix(col,s<0?hi:deep,R(.45)));x.save();x.translate(cx,cy);x.rotate(.35*t+s*(1.18-t*.62));x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(l*.45,-len*.021,l,0);x.quadraticCurveTo(l*.45,len*.021,0,0);x.fill();x.restore()}}x.strokeStyle=css(mix(col,hi,.4));x.lineWidth=len*.012;x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(len*.5,0,len,len*.17);x.stroke()});
  const m=Math.min(W,H*1.25),warm=mix(light,acc,.45);
  const back=layer(x=>{const c=mix(mid,acc,.30);for(let i=0;i<30;i++){const e=R(),px=W*e,edge=Math.abs(e-.5)*2,py=H*(1.03-.02*R()),a=-Math.PI/2+(.5-e)*-.7+R(-.35,.35),len=H*(.13+.36*edge*edge+R(.08));const col=mix(c,mid,R(.6));R()<.45?frond(x,px,py,a,len,col,warm):blade(x,px,py,a,len,len*.17,col,warm)}});
  const midl=layer(x=>{for(const side of[0,1]){for(let i=0;i<11;i++){const px=side?W+8:-8,py=H*R(-.02,1.05),up=py<H*.35?1:-1,a=(side?Math.PI:0)+(side?-1:1)*up*R(.15,.75),len=m*R(.17,.31),col=mix(mid,deep,R(.1,.6)),k=R();k<.42?split(x,px,py,a,len,col,warm):k<.72?blade(x,px,py,a,len*1.15,len*.19,col,warm):frond(x,px,py,a,len*1.25,col,warm)}}
    for(let i=0;i<9;i++){const e=R(),px=W*e,edge=Math.abs(e-.5)*2,len=H*(.09+.20*edge);split(x,px,H*1.02,-Math.PI/2+R(-.5,.5),len,mix(mid,deep,R(.2,.6)),warm)}
    for(let i=0;i<6;i++){const s=i%2,px=W*(s?R(.78,.94):R(.06,.22)),l=H*R(.10,.30);x.strokeStyle=css(mix(mid,deep,.6));x.lineWidth=3;x.beginPath();x.moveTo(px-8,-4);x.quadraticCurveTo(px+14,l*.5,px,l);x.stroke();const q=H*.030,f=[.36,.16,.30],g=x.createRadialGradient(px-q*.35,l+q*.5,2,px,l+q,q*1.3);g.addColorStop(0,css(mix(f,light,.6)));g.addColorStop(.5,css(mix(f,acc,.22)));g.addColorStop(1,css(mix(f,deep,.6)));x.fillStyle=g;x.beginPath();x.ellipse(px,l+q,q*.92,q*1.05,0,0,7);x.fill()}});
  const front=layer(x=>{const c=mix(deep,mid,.12);for(const[ex,ey,a]of[[-.02,1.04,-.75],[-.03,.86,-.35],[.10,1.05,-1.25],[1.02,1.04,-2.4],[1.03,.80,-2.85],[.88,1.06,-1.95],[1.02,-.04,2.45],[-.02,-.05,.75]]){const len=m*R(.24,.35),z=a+R(-.12,.12);R()<.55?split(x,W*ex,H*ey,z,len,mix(c,deep,R(.5)),mid):blade(x,W*ex,H*ey,z,len*1.2,len*.2,mix(c,deep,R(.5)),mid)}});
  return[back,midl,front]};
}
