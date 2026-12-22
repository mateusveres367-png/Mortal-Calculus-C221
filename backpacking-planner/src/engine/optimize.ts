import { CITY, CITIES, CLIMATE, R } from '../data'; import type { City, Interest, Leg, Prefs, Stop, Trip } from '../types';
import { pick, longhaul } from './legs'; import { isFree, stopDaily, tierFor, budgetOf } from './budget'; import { nightsTotal } from './trip'; import { addDays, clamp, diffDays, km, month } from './util'; import { schedule } from './schedule';

/** How much a city suits these preferences, roughly 0–10. */
export function fit(c:City,p:Prefs,m?:number){ const r=c.r; const f:Record<Interest,number>={ nature:r[R.nature], hiking:Math.min(10,r[R.nature]*.55+Math.min(5,c.hikes.filter(h=>h.transit<=75).length*1.25)), museums:Math.min(10,3+c.sights.filter(s=>s.cat==='museum').length*2.4), history:Math.min(10,4+c.sights.filter(s=>s.cat==='history'||s.cat==='sight').length*1.8), architecture:r[R.architecture], nightlife:r[R.social], food:Math.min(10,r[R.food]*.5+c.food.length), photography:Math.min(10,3.5+c.sights.filter(s=>s.photo).length*1.1), beaches:c.hikes.some(h=>h.cats.includes('coast'))||c.sights.some(s=>/beach|swim|bath/i.test(s.name+s.note))?8:2, markets:Math.min(10,4+c.sights.filter(s=>s.cat==='market').length*2.5) };
  let w=0,s=0; for(const i of p.interests){ s+=f[i]*1; w+=1 } for(const i of p.fewer){ s+=(10-f[i])*.7; w+=.7 } const pref=w?s/w:6; let v=pref*.52+r[R.overall]*.28+r[R.affordability]*(p.style==='cheapest'?.4:.2);
  if(p.countries.includes(c.cc)) v+=2.6; if(m){ const t=CLIMATE[c.id].tmax[m-1]; const out=p.interests.some(i=>i==='nature'||i==='hiking'||i==='beaches'); if(t>31) v-=(t-31)*.35; if(t<8) v-=(8-t)*(out?.16:.07); if(out&&c.hikes.length&&!c.hikes.some(h=>h.from<=h.to?m>=h.from&&m<=h.to:m>=h.from||m<=h.to)) v-=1.2 }
  if(p.style==='scenic') v+=(r[R.nature]-6)*.25; return v }
const PACE={ relaxed:{avg:4.1,leg:1.5}, balanced:{avg:3.1,leg:1}, fast:{avg:2.15,leg:.6} };
interface Node { city:string; fixed?:number; arrive?:number; keep:boolean; end?:boolean }
export interface OptOpts { keep?:boolean; target?:number; bonus?:number; order?:Stop[] }
const minN=(c:City,p:Prefs)=>p.pace==='fast'?Math.max(1,c.nights[0]-1):p.pace==='relaxed'?Math.max(2,c.nights[0]):c.nights[0];
const idealN=(c:City,p:Prefs)=>c.nights[1]*(p.pace==='relaxed'?1.35:p.pace==='fast'?.75:1);
/** Give each stop its nights by repeatedly handing the next night to whoever gains most, inside any locked-date windows. */
type Gain=(city:string,x:number)=>number;
const gains=(p:Prefs,val:Record<string,number>):Gain=>{ const tab:Record<string,number[]>={}; return (city,x)=>(tab[city]??=[])[x]??=(()=>{ const c=CITY[city],id=idealN(c,p); return val[city]*(x<=id?1.2-x/id*.5:.55*Math.exp(-(x-id)*.75))-(x>c.nights[2]*(p.pace==='relaxed'?1.35:1)?6:0) })() };
function allot(seq:Node[],N:number,p:Prefs,gain:Gain){ const n=seq.map(x=>x.fixed??(x.end&&seq[0].city===x.city&&seq.length>1?1:minN(CITY[x.city],p))); let bad=0;
  const marks:[number,number][]=[[0,0]]; seq.forEach((x,i)=>{ if(x.arrive!=null&&i) marks.push([i,x.arrive]) }); marks.push([seq.length,N]);
  for(let q=0;q<marks.length-1;q++){ const [i0,d0]=marks[q],[i1,d1]=marks[q+1]; let left=d1-d0; for(let i=i0;i<i1;i++) left-=n[i]; if(left<0){ for(let i=i1-1;i>=i0&&left<0;i--) while(n[i]>1&&seq[i].fixed==null&&left<0){ n[i]--; left++; bad+=.6 } } if(left<0){ bad+=-left*50; continue }
    while(left>0){ let b=-1,bv=-1e9; for(let i=i0;i<i1;i++){ if(seq[i].fixed!=null) continue; const g=gain(seq[i].city,n[i]+1); if(g>bv){ bv=g; b=i } } if(b<0){ bad+=left*30; break } if(bv<-3) bad+=1.2; n[b]++; left-- } }
  return { n,bad } }
export function optimize(prev:Trip|null,p:Prefs,opts:OptOpts={}):{stops:Stop[];score:number}{
  const N=opts.target??nightsTotal(p), old=prev?.stops||[], oldSet=new Set(opts.keep===false?[]:old.map(s=>s.city)); const m0=month(p.startDate), mEnd=month(addDays(p.startDate,p.days));
  const val:Record<string,number>={}; for(const c of CITIES){ const mm=m0===mEnd?m0:0; let v=mm?fit(c,p,mm):(fit(c,p,m0)+fit(c,p,mEnd))/2; if(oldSet.has(c.id)) v+=opts.bonus??1.1; if(p.must.includes(c.id)) v+=3; val[c.id]=Math.max(.3,v) }
  const base=p.avoid.concat(CITIES.filter(c=>p.avoidCountries.includes(c.cc)).map(c=>c.id)); const banned=new Set(base);
  const locked=old.filter(s=>s.lock||s.fixArrive||s.fixNights); const landing=addDays(p.startDate,1);
  const node=(id:string):Node=>{ const s=old.find(x=>x.city===id); const arr=s?.fixArrive?diffDays(landing,s.fixArrive):undefined; return { city:id, fixed:s?.fixNights||s?.fixArrive?s.nights:undefined, arrive:arr!=null&&arr>=0&&arr<N?arr:undefined, keep:!!(s&&(s.lock||s.fixArrive||s.fixNights))||p.must.includes(id) } };
  const start=node(p.startCity); start.keep=true; start.arrive=undefined; const endId=p.endCity; const endN:Node|null=endId?{...node(endId),keep:true,end:true,...(endId===p.startCity?{fixed:undefined,arrive:undefined}:{})}:null;
  const gain=gains(p,val); const legC:Record<string,Leg|null>={}; const L=(a:string,b:string)=>legC[a+b]??=pick(a,b,p,prev?.legModes[`${a}>${b}`]);
  const W=PACE[p.pace], tw=(p.style==='fastest'?2.6:p.style==='scenic'?.8:1)*W.leg, cw=(p.style==='cheapest'?.1:.05), avg=W.avg*(p.style==='countries'?.82:p.style==='fastest'?1.25:1); const target=clamp(N/avg,1,CITIES.length-banned.size); const cost:Record<string,number>={}; for(const c of CITIES) cost[c.id]=stopDaily({city:c.id,free:old.find(s=>s.city===c.id)?.free},p);
  const FX=1.07, budgetGround=(p.budget/FX-(p.flights?p.travelers*(longhaul(p.startCity,m0).mid+longhaul(p.endCity||'amsterdam',mEnd).mid):0))/p.travelers/(1+p.reserve/100);
  const score=(s:Node[])=>{ const {n,bad}=allot(s,N,p,gain); let v=0,money=0,prevKm=0; const cc=new Set<string>();
    s.forEach((x,i)=>{ const c=CITY[x.city], id=idealN(c,p), dup=x.end&&i&&x.city===s[0].city; const q=n[i]; if(!dup) v+=val[x.city]*(1-Math.exp(-1.7*q/id))*1.55; money+=q*cost[x.city]; cc.add(c.cc);
      if(i){ const l=L(s[i-1].city,x.city); if(!l){ v-=60; return } money+=l.mid; v-=tw*(.62*l.door+(l.door>8?(l.door-8)*.9:0)+l.changes*.2)+cw*l.mid; if(p.maxLeg&&l.hours>p.maxLeg) v-=(l.hours-p.maxLeg)*1.6; if(p.style==='scenic'&&l.scenic) v+=3; if(l.mode==='flight') v-=2.5; /* rail and bus first */ prevKm+=km(CITY[s[i-1].city],c) } });
    // wandering: total distance against how far the route really reaches
    let turn=0; for(let i=2;i<s.length;i++){ const a=CITY[s[i-2].city],b=CITY[s[i-1].city],c=CITY[s[i].city]; const d=km(a,b)+km(b,c)-km(a,c); turn+=d/(300) } v-=turn*1.1; v-=Math.abs(s.length-target)**1.35*(s.length>target?2.1:1.4); v+=cc.size*(p.style==='countries'?2.6:.35);
    const over=money-budgetGround; if(over>0) v-=over*.035+(over/Math.max(300,budgetGround))*8; if(p.style==='cheapest') v-=money/N*.35;
    const last=CITY[s[s.length-1].city]; const lh=longhaul(last.id,mEnd); if(!endN){ v-=lh.transfer/45; if(p.flights) v-=(lh.mid-300)*.012 } return v-bad*6 };
  let seq:Node[]=[start]; const inS=(id:string)=>seq.some(x=>x.city===id);
  const lockedSorted=locked.filter(s=>s.city!==p.startCity&&!banned.has(s.city)&&s.city!==endId); const must=[...new Set([...lockedSorted.map(s=>s.city),...p.must.filter(c=>!banned.has(c)&&c!==p.startCity&&c!==endId)])];
  // begin from the surviving old order, so an edited trip evolves instead of being thrown away
  for(const s of opts.order||old) if(!inS(s.city)&&!banned.has(s.city)&&s.city!==endId&&(opts.order||oldSet.has(s.city))) seq.push(node(s.city)); if(endN) seq.push(endN);
  const ins=(id:string)=>{ let b=-1e9,bi=1; const e=endN?seq.length-1:seq.length; for(let i=1;i<=e;i++){ const t=seq.slice(); t.splice(i,0,node(id)); const v=score(t); if(v>b){ b=v; bi=i } } return [b,bi] as const };
  for(const id of must) if(!inS(id)){ const [,i]=ins(id); seq.splice(i,0,node(id)) }
  let cur=score(seq); const pool=CITIES.filter(c=>!banned.has(c.id)&&c.id!==endId).map(c=>c.id);
  // Scoring a whole route is slow, so every city and position gets a quick estimate first and only the promising ones are scored in full.
  const hop=(a?:string,b?:string)=>{ if(!a||!b) return 0; const l=L(a,b); return l?tw*(.62*l.door+(l.door>8?(l.door-8)*.9:0))+cw*l.mid+(l.mode==='flight'?2.5:0)+km(CITY[a],CITY[b])/270:60 }; const TRY=36; const top=(c:{t:()=>Node[];q:number}[],f:(t:Node[])=>void)=>c.sort((a,b)=>b.q-a.q).slice(0,TRY).forEach(x=>f(x.t()));
  const climb=()=>{ for(let round=0;round<40;round++){ let bestV=cur+1e-6,best:Node[]|null=null; const e=endN?seq.length-1:seq.length; const tryS=(t:Node[])=>{ const v=score(t); if(v>bestV){ bestV=v; best=t } };
    const add:{t:()=>Node[];q:number}[]=[],swap:typeof add=[]; for(const id of pool){ if(inS(id)) continue; const v=val[id]*1.2-cost[id]*.03; for(let i=1;i<=e;i++){ const a=seq[i-1].city,b=seq[i]?.city; add.push({q:v-hop(a,id)-hop(id,b)+hop(a,b),t:()=>{ const t=seq.slice(); t.splice(i,0,node(id)); return t }}) } if(seq.length<=target+1) for(let i=1;i<e;i++) if(!seq[i].keep){ const o=seq[i].city,a=seq[i-1].city,b=seq[i+1]?.city; swap.push({q:v-val[o]*1.2+cost[o]*.03-hop(a,id)-hop(id,b)+hop(a,o)+hop(o,b),t:()=>{ const t=seq.slice(); t[i]=node(id); return t }}) } } top(add,tryS); top(swap,tryS);
    for(let i=1;i<e;i++){ if(!seq[i].keep) tryS(seq.filter((_,k)=>k!==i)); for(let j=i+1;j<e;j++) tryS([...seq.slice(0,i),...seq.slice(i,j+1).reverse(),...seq.slice(j+1)]); for(let j=1;j<e;j++) if(j!==i){ const t=seq.slice(); const [x]=t.splice(i,1); t.splice(j,0,x); tryS(t) } }
    if(!best) break; seq=best; cur=bestV } };
  climb();
  // a favoured country gets at least one stop, as far as the length allows, even when it is out of the way
  const fav=p.countries.filter(cc=>!p.avoidCountries.includes(cc)).slice(0,Math.max(1,Math.floor(target/2))); let grew=false;
  for(const cc of fav) if(!seq.some(x=>CITY[x.city].cc===cc)){ let b=-1e9,to:Node[]|null=null; for(const id of pool) if(CITY[id].cc===cc){ const [v,i]=ins(id); if(v>b){ b=v; to=seq.slice(); to.splice(i,0,{...node(id),keep:true}) } } if(to){ seq=to; grew=true } }
  if(grew){ cur=score(seq); climb() }
  const {n}=allot(seq,N,p,gain);
  return { score:cur, stops:seq.map((x,i)=>{ const o=old.find(s=>s.city===x.city&&!(x.end&&x.city===seq[0].city)); const id=x.end&&i&&x.city===seq[0].city?x.city+'-end':x.city; return { ...(o||{}), id, city:x.city, nights:n[i] } as Stop }) } }

export const pickHostel=(c:City,p:Prefs)=>{ const o=c.hostels.slice().sort((a,b)=>(+b.youth-+a.youth)||(a.km-b.km)); return (p.minors?o.find(h=>h.youth):o[0])?.id };
/** Rebuild everything that depends on the stop list: hostels, days, activities. Pinned items survive. */
export function finish(t:Trip,refill:'all'|'changed'='changed',prev?:Trip):Trip{ const stops=t.stops.map(s=>({ ...s, hostel:s.hostel&&CITY[s.city].hostels.some(h=>h.id===s.hostel)?s.hostel:pickHostel(CITY[s.city],t.prefs) })); return schedule({ ...t, stops },refill,prev) }
/** A route from nothing, grown through shorter trips so each step stays compact. */
function grow(p:Prefs):Trip|null{ let seed:Trip|null=null; for(const d of [14,21,32,45,62]) if(d<p.days-3){ const q={...p,days:d,budget:p.budget*(d+14)/(p.days+14)}; seed={ v:1, prefs:q, stops:optimize(seed,q,{bonus:0}).stops, items:[], legModes:{}, status:{}, removed:[] } } return seed }
export function regenerate(prev:Trip|null,p:Prefs,opts:OptOpts={}):Trip{ let stops:Stop[]; if(!prev) stops=optimize(grow(p),p,{bonus:0}).stops;
  else { // A shorter trip clings less to the old one. When the length changes, a freshly built order competes with adapting the old one.
    const o:OptOpts={bonus:p.days<prev.prefs.days?.3:1.1,...opts}; const all=[optimize(prev,p,o)]; if(p.days!==prev.prefs.days) all.push(optimize(prev,p,{...o,order:optimize(grow(p),p,{bonus:0}).stops})); stops=all.sort((a,b)=>b.score-a.score)[0].stops }
  const t:Trip={ v:1, prefs:p, stops, items:prev?.items||[], legModes:prev?.legModes||{}, status:prev?.status||{}, removed:prev?.removed||[] }; return finish(t,prev?'changed':'all',prev||undefined) }
/** Make the plan cost no more than `target` EUR, touching unlocked things only. Returns what it did. */
export function fitCost(t:Trip,target:number,protect:string[]=[]):{trip:Trip;did:string[];ok:boolean}{ const did:string[]=[]; let cur=t; const cost=(x:Trip)=>budgetOf(x).total;
  for(let k=0;k<14&&cost(cur)>target+1;k++){ const c0=cost(cur); let best:{t:Trip;msg:string;s:number}|null=null; const consider=(x:Trip,msg:string,pain:number)=>{ const g=c0-cost(x); if(g>4){ const s=Math.min(g,c0-target+15)/pain; if(!best||s>best.s) best={t:x,msg,s} } };
    const day=(id:string)=>stopDaily(cur.stops.find(s=>s.city===id)!,cur.prefs); const open=cur.stops.filter(s=>!s.lock&&!s.fixNights&&!s.fixArrive);
    const cheap=open.slice().sort((a,b)=>day(a.city)-day(b.city)); for(const a of open.slice().sort((x,y)=>day(y.city)-day(x.city)).slice(0,5)) for(const b of cheap.slice(0,4)) if(a!==b&&a.nights>(protect.includes(a.city)?2:1)&&b.nights<CITY[b.city].nights[2]) consider(finish({...cur,stops:cur.stops.map(s=>s===a?{...s,nights:s.nights-1}:s===b?{...s,nights:s.nights+1}:s)},'changed',cur),`Move a night from ${CITY[a.city].name} to ${CITY[b.city].name}`,1);
    cur.stops.slice(1).forEach((s,i)=>{ const a=cur.stops[i].city; for(const md of ['bus','train'] as const) { const l=pick(a,s.city,cur.prefs,md); if(l&&l.mode===md&&l.door<12&&cur.prefs.modes[md]) consider({...cur,legModes:{...cur.legModes,[`${a}>${s.city}`]:md}},`Take the ${md} from ${CITY[a].name} to ${CITY[s.city].name}`,.8) } });
    const paid=cur.items.filter(i=>i.eur>=12&&!i.pinned&&!isFree(cur.stops.find(s=>s.id===i.stop)!)).sort((a,b)=>b.eur-a.eur)[0]; if(paid) consider({...cur,items:cur.items.filter(i=>i!==paid),removed:paid.ref?[...cur.removed,paid.ref]:cur.removed},`Skip ${paid.title}`,.9);
    if(!best){ if(cur.prefs.tier==='auto'&&k<13){ const x=finish({...cur,prefs:{...cur.prefs,tier:'budget'}},'changed',cur); if(cost(x)<c0-4){ cur=x; did.push('Switch to the budget backpacker spending level'); continue } } break } cur=(best as any).t; did.push((best as any).msg) }
  return { trip:cur, did, ok:cost(cur)<=target+1 } }
export const ROUTES:{id:Prefs['style'];label:string;hint:string}[]=[{id:'balanced',label:'Best balance',hint:'Good cities, sane travel days'},{id:'cheapest',label:'Cheapest',hint:'Lower-cost countries and buses'},{id:'fastest',label:'Least travel',hint:'Short hops, fewer hours in transit'},{id:'scenic',label:'Most scenic',hint:'Mountains, coasts and scenic trains'},{id:'countries',label:'Most countries',hint:'More borders, shorter stays'}];
