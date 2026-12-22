// Ties it together. In a browser it plays the demo tunes or your own files.
// In the Windows app (window.songWorld exists) it follows Spotify instead.
{
const $=i=>document.getElementById(i),live=window.songWorld,store={get:(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
let E;try{E=new SW.Engine($('c'))}catch(e){$('err').hidden=false;$('bar').hidden=true;throw e}
E.lyrics=store.get('lyrics',true);let eco=store.get('eco',false),note='',cur=null,fd=null,an=null;
const say=(t,ms=2600)=>{const s=$('say');s.textContent=t;s.classList.add('on');clearTimeout(say.t);say.t=setTimeout(()=>s.classList.remove('on'),ms)};
const listen=(ac)=>{an=ac.createAnalyser();an.fftSize=2048;an.smoothingTimeConstant=.6;fd=new Uint8Array(an.frequencyBinCount);return an};
/* tapped word timing, saved per song */
const applyTaps=s=>{const t=store.get('taps:'+SW.songKey(s),null);if(!t)return;s.lines=s.lines.map((l,i)=>t[i]?.length===l.words.length?{...l,timed:true,words:l.words.map((w,k)=>({...w,t:t[i][k]}))}:l);s.lines=SW.finishLines(s.lines)};
const show=s=>{cur=s;applyTaps(s);E.setSong(s);ui()};
/* ---------- browser demo player ---------- */
let ac,src=null,at=0,pos=0,playing=false,idx=0,tok=0,tracks=[];
const demoTime=()=>playing?Math.max(0,Math.min(cur.buf.duration,ac.currentTime-at-(ac.outputLatency||0))):pos;
const stop=()=>{if(src){src.onended=null;try{src.stop()}catch{}src=null}};
function start(){if(!cur?.buf)return;if(!ac){ac=new(window.AudioContext||webkitAudioContext)();listen(ac).connect(ac.destination)}ac.resume();stop();if(pos>cur.buf.duration-.1)pos=0;src=ac.createBufferSource();src.buffer=cur.buf;src.connect(an);src.onended=()=>{playing=false;pos=0;pick(idx+1,true)};src.start(0,pos);at=ac.currentTime-pos;playing=true;ui()}
function pause(){pos=demoTime();stop();playing=false;ui()}
async function pick(i,go){const my=++tok;if(playing)pause();pos=0;idx=(i+tracks.length)%tracks.length;const s=tracks[idx];show(s);if(!s.buf){note='Getting this song ready…';ui();try{s.buf=await s.get()}catch{if(my===tok){note='That file could not be played. Try an MP3 or WAV.';ui()}return}}if(my!==tok)return;note='';ui();if(go)start()}
async function files(fs){fs=[...fs];const a=fs.find(f=>/^(audio|video)/.test(f.type)||/\.(mp3|wav|ogg|flac|m4a|aac)$/i.test(f.name)),l=fs.find(f=>/\.(lrc|txt)$/i.test(f.name)),im=fs.find(f=>/^image/.test(f.type));let cover=null;
  if(im)try{cover=await square(im)}catch{}const lines=l?SW.parseLRC(await l.text()):null;if(!a){if(cur){if(lines)cur.lines=lines;if(cover)cur.cover=cover;show(cur)}return}
  const p=a.name.replace(/\.[^.]+$/,'').replace(/^\d+[\s.-]+/,'').split(' - '),s={title:p[1]||p[0],artist:p[1]?p[0]:'Your song',lines:lines||[],get:async()=>new OfflineAudioContext(2,1,44100).decodeAudioData(await a.arrayBuffer())};s.cover=cover||SW.fallbackCover(s);tracks.push(s);pick(tracks.length-1,true)}
async function square(blob){const b=await createImageBitmap(blob),c=document.createElement('canvas'),s=Math.min(b.width,b.height);c.width=c.height=256;c.getContext('2d').drawImage(b,(b.width-s)/2,(b.height-s)/2,s,s,0,0,256,256);return c}
/* ---------- Spotify, through the Windows app ---------- */
let L={position:0,at:0,playing:false,duration:0},shown=0,offset=0,key='';
const liveTime=()=>L.playing?Math.min(L.duration||1e9,L.position+(Date.now()-L.at)/1000):L.position;
async function onState(s){if(!s||!s.title){L.playing=false;note='Waiting for Spotify. Play a song to begin.';ui();return}
  L={position:s.position,at:s.at,playing:s.playing,duration:s.duration};const k=SW.songKey(s)+'|'+Math.round(s.duration);if(k===key){ui();return}
  key=k;const my=++tok;shown=liveTime();offset=store.get('offset:'+SW.songKey(s),0);const song={title:s.title,artist:s.artist,album:s.album,duration:s.duration,lines:[]};
  const[art,ly]=[live.art(s.id).then(async u=>u?square(await(await fetch(u)).blob()):null).catch(()=>null),live.lyrics({title:s.title,artist:s.artist,album:s.album,duration:s.duration}).catch(()=>null)];
  note='Finding the lyrics…';song.cover=await Promise.race([art,new Promise(r=>setTimeout(r,1500))])||SW.fallbackCover(song);if(my!==tok)return;show(song);
  const r=await ly;if(my!==tok)return;note=r?.synced?'':r?.offline?'Could not reach the lyrics site':'No timed lyrics found for this song';if(r?.synced){song.lines=SW.parseLRC(r.synced);applyTaps(song);E.song=song;E.slots=[{},{}];E.plan()}ui()}
window.startListening=async()=>{try{const st=await navigator.mediaDevices.getDisplayMedia({video:true,audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});st.getVideoTracks().forEach(t=>t.stop());if(!st.getAudioTracks().length)throw 0;const x=new AudioContext();x.createMediaStreamSource(new MediaStream(st.getAudioTracks())).connect(listen(x));await x.resume();return true}catch(e){say('Could not listen to your PC sound, so the scene will only drift gently.',7000);return false}};
/* ---------- controls ---------- */
const time=()=>live?shown+offset:cur?demoTime():0;
function ui(){$('name').textContent=cur?.title||'Song world';$('by').textContent=[cur?.artist,note].filter(Boolean).join('. ');$('play').textContent=playing?'Pause':'Play';$('play').disabled=!cur?.buf;$('lyr').textContent=E.lyrics?'Lyrics on':'Lyrics off';$('lyr').setAttribute('aria-pressed',E.lyrics);$('scene').textContent='Scene: '+(E.place?SW.WORLDS[E.place.world].name:'');$('eco').textContent=eco?'Light mode on':'Light mode off';$('eco').setAttribute('aria-pressed',eco)}
const lyr=()=>{E.lyrics=!E.lyrics;store.set('lyrics',E.lyrics);say(E.lyrics?'Lyrics on':'Lyrics off');ui()},full=()=>live?live.fullscreen():(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())?.catch?.(()=>say('Full screen is not allowed here. Open the page in its own tab.')),
 scene=()=>{if(!cur)return;const ids=Object.keys(SW.WORLDS),n=ids[(ids.indexOf(E.place.world)+1)%ids.length];try{localStorage.setItem('scene:'+SW.songKey(cur),n)}catch{}E.setSong(cur);ui()},
 light=()=>{eco=!eco;store.set('eco',eco);say(eco?'Light mode on: 30 frames a second, softer picture':'Light mode off');E.q=eco?.6:1;E.resize();ui()},
 nudge=d=>{offset=+(offset+d).toFixed(2);if(cur)store.set('offset:'+SW.songKey(cur),offset);say('Lyrics '+(offset===0?'on time':Math.abs(offset).toFixed(1)+' s '+(offset>0?'earlier':'later')))};
/* tapping: press T, then Space on every word as it is sung, T again to save */
let tap=null;function tapMode(){if(!cur?.lines.length){say('This song has no timed lyrics to tap along to.');return}if(tap){const n=Object.keys(tap.done).length;if(n)store.set('taps:'+SW.songKey(cur),{...store.get('taps:'+SW.songKey(cur),{}),...tap.done});tap=null;if(n){applyTaps(cur);E.slots=[{},{}];E.plan()}say(n?`Saved your timing for ${n} lines`:'Nothing saved')}else{tap={done:{},li:-1,ts:[]};say('Tap Space on every word as it is sung. Press T when done.',6000)}}
function tapNow(){const t=time();if(tap.li<0||tap.ts.length>=cur.lines[tap.li].words.length){const i=cur.lines.findIndex((l,k)=>k>tap.li&&t<l.end+.4&&t>l.start-1.2);if(i<0)return;tap.li=i;tap.ts=[]}tap.ts.push(+(t-.06).toFixed(2));const w=cur.lines[tap.li].words;say(w.map((o,i)=>i===tap.ts.length-1?o.x.toUpperCase():o.x).join(' '),3000);if(tap.ts.length===w.length)tap.done[tap.li]=tap.ts}
$('play').onclick=()=>playing?pause():start();$('next').onclick=()=>pick(idx+1,true);$('lyr').onclick=lyr;$('full').onclick=full;$('scene').onclick=scene;$('eco').onclick=light;$('seek').oninput=e=>{if(!cur?.buf)return;const p=playing;if(p)pause();pos=e.target.value/1000*(cur.buf.duration-.1);E.slots=[{},{}];if(p)start()};
$('file').onchange=e=>{files(e.target.files);e.target.value=''};addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>{e.preventDefault();if(!live)files(e.dataTransfer.files)});
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key.toLowerCase();if(k===' '){if(tap){e.preventDefault();if(!e.repeat)tapNow();return}if(e.target.closest?.('button')||live)return;e.preventDefault();playing?pause():start()}else if(e.repeat)return;else if(k==='l')lyr();else if(k==='f')full();else if(k==='s')scene();else if(k==='e')light();else if(k==='t')tapMode();else if(k==='n'&&!live)pick(idx+1,true);else if(k==='[')nudge(-.1);else if(k===']')nudge(.1);else if(k==='escape'&&live)live.windowed();if(k!=='l'&&k!=='['&&k!==']'&&!tap)wake()});
let moved=performance.now();const wake=()=>{moved=performance.now();document.body.classList.remove('idle')};for(const x of['pointermove','pointerdown','focusin'])addEventListener(x,wake);
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>E.resize(),120)});
/* ---------- frames, with the picture softening itself on slow machines ---------- */
let last=performance.now(),avg=14,tick=0,sk=0,dim=1;if(eco){E.q=.6;E.resize()}
function frame(n){requestAnimationFrame(frame);if(eco&&n-last<31)return;const raw=(n-last)/1000,dt=Math.min(raw,.1);last=n;
  if(live){const t=liveTime(),d=t-shown;shown=Math.abs(d)>.6||!L.playing?t:shown+dt+(d-dt)*Math.min(1,dt*3)}
  const on=live?L.playing:playing;if(an&&on)an.getByteFrequencyData(fd);dim+=((on||!live?1:.55)-dim)*(1-Math.exp(-dt*1.2));if(cur)E.frame(dt,time(),on&&an?fd:null,dim);
  if(!live&&cur?.buf&&n-sk>250){sk=n;$('seek').value=demoTime()/cur.buf.duration*1000}if(on&&n-moved>3200&&!document.querySelector('#bar :focus-visible'))document.body.classList.add('idle');else if(!on&&!live)document.body.classList.remove('idle');
  avg+=(raw*1000-avg)*.04;tick+=raw;if(!eco&&tick>4){tick=0;if(avg>23&&E.q>.45){E.q=Math.max(.45,E.q*.8);E.resize()}}}
/* ---------- begin ---------- */
const fonts=Object.values(SW.WORLDS).map(w=>document.fonts.load(w.font.replace('{}',60),'Aáçã'));
Promise.race([Promise.allSettled(fonts),new Promise(r=>setTimeout(r,3000))]).then(()=>{document.body.classList.toggle('live',!!live);
  if(live){show({title:'Song world',artist:'Waiting for Spotify',lines:[],cover:null,world:'lake'});note='Play a song in Spotify to begin.';ui();live.onState(onState);live.ready()}
  else{tracks=SW.demoTracks();pick(0,false)}requestAnimationFrame(frame)});
SW.app={E,get cur(){return cur}};
}
