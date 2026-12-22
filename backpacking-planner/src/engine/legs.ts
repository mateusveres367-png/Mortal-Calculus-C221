import { CITY, CITIES } from '../data'; import { EDGES } from '../data/transport';
import type { Leg, Mode, Prefs } from '../types'; import { km, clamp } from './util';

export const legKey=(a:string,b:string)=>`${a}>${b}`;
/** Station buffers, transfers and check-in added on top of the timetable time. */
const BUFFER:Record<Mode,number>={ train:.7, bus:.75, ferry:1.6, flight:4 };
/** Typical extras per person: airport transfers both ends and a cabin bag that fits a backpack. */
export const EXTRA:Record<Mode,number>={ train:0, bus:0, ferry:4, flight:38 };
const SCENIC=/scen|coast|alpine|gotthard|brenner|semmering|tauern|valley|river|arlberg|mont blanc|plateau|bergen railway/i;
const direct:Record<string,Leg[]>={};
for(const [a,b,mode,h,lo,hi,ch,op,note] of EDGES) for(const [x,y] of [[a,b],[b,a]]) (direct[legKey(x,y)]??=[]).push({ from:x,to:y,mode,hours:h,door:h+BUFFER[mode],lo,hi,mid:lo+(hi-lo)*.35+EXTRA[mode],changes:ch,op,note,est:false,scenic:!!note&&SCENIC.test(note) });
const near:Record<string,Leg[]>={}; for(const k in direct) for(const l of direct[k]) if(l.mode!=='flight') (near[l.from]??=[]).push(l);

const cache:Record<string,Leg[]>={};
/** Cheapest-in-time surface route from one city to all others (Dijkstra), worked out once per starting city. */
const trees:Record<string,Record<string,Leg>>={};
function tree(a:string){ if(trees[a]) return trees[a]; const dist:Record<string,number>={[a]:0},prev:Record<string,Leg>={},open=new Set([a]);
  while(open.size){ let u='',m=1e9; for(const x of open) if(dist[x]<m){ m=dist[x]; u=x } open.delete(u); for(const l of near[u]||[]){ const v=dist[u]+l.hours+.75+l.mid*.02; if(v<(dist[l.to]??1e9)){ dist[l.to]=v; prev[l.to]=l; open.add(l.to) } } } return trees[a]=prev }
/** All sensible ways between two cities: known direct services, a surface route stitched from known services, and an estimated flight. */
export function options(a:string,b:string):Leg[] {
  const k=legKey(a,b); if(cache[k]) return cache[k];
  const out=[...(direct[k]||[])]; const A=CITY[a],B=CITY[b],d=km(A,B);
  if(!out.some(l=>l.mode==='train'||l.mode==='bus')){ const prev=tree(a);
    if(prev[b]){ const path:Leg[]=[]; for(let c=b;c!==a;c=prev[c].from) path.unshift(prev[c]); const h=path.reduce((s,l)=>s+l.hours,0)+(path.length-1)*.6;
      const main=path.slice().sort((x,y)=>y.hours-x.hours)[0].mode, lo=path.reduce((s,l)=>s+l.lo,0), hi=path.reduce((s,l)=>s+l.hi,0);
      out.push({ from:a,to:b,mode:main,hours:h,door:h+.7,lo,hi,mid:path.reduce((s,l)=>s+l.mid,0),changes:path.reduce((s,l)=>s+l.changes,0)+path.length-1,op:[...new Set(path.map(l=>l.op.split(' / ')[0]))].join(', '),via:path.slice(1).map(l=>l.from),est:true,scenic:path.some(l=>l.scenic),note:'Stitched from separate services; check connections' }) } }
  if(!out.some(l=>l.mode==='flight')&&d>420){ const hub=(c:typeof A)=>c.air?{c,x:0}:CITIES.filter(q=>q.air).map(q=>({c:q,x:km(c,q)})).sort((p,q)=>p.x-q.x)[0]; const ha=hub(A),hb=hub(B), h=d/720+.65+(d>1500?.2:0), t=(ha.x+hb.x)/65;
    const lo=Math.round(28+d*.018), hi=Math.round(95+d*.05); if(ha.c!==hb.c) out.push({ from:a,to:b,mode:'flight',hours:h,door:h+4+t,lo,hi,mid:lo+(hi-lo)*.35+EXTRA.flight+t*8,changes:d>1100&&(A.pop<1||B.pop<1)?1:0,op:'Compare airlines',est:true,scenic:false,note:ha.x||hb.x?`Via ${ha.c.name} and ${hb.c.name} airports`:undefined }) }
  return cache[k]=out;
}
export function pick(a:string,b:string,p:Prefs,forced?:Mode):Leg|null {
  let o=options(a,b); if(!o.length) return null;
  if(forced){ const f=o.filter(l=>l.mode===forced); if(f.length) return f.sort((x,y)=>x.door-y.door)[0] }
  const allowed=o.filter(l=>p.modes[l.mode]); if(allowed.length) o=allowed;
  const time=p.style==='fastest'?16:p.style==='cheapest'?4:8;
  const g=(l:Leg)=>l.mid+l.door*time+l.changes*4+(l.mode==='flight'?18:0)+(p.style==='scenic'&&l.scenic?-35:0)+(p.maxLeg&&l.hours>p.maxLeg?(l.hours-p.maxLeg)*25:0);
  return o.slice().sort((x,y)=>g(x)-g(y))[0];
}
/** One-way transatlantic economy fare range in EUR (planning estimate), by month and airport size. */
const HUB=new Set(['LHR','CDG','AMS','MUC','BCN','FCO','MAD','LIS','CPH','BER','ARN','OSL','VIE','PRG','HAM','EDI','BUD','VCE','HEL','DUB','BRU','MXP','ATH','WAW','ZRH','KEF','NAP','LYS']);
const BIG=new Set(['LHR','CDG','AMS','BCN','FCO','MAD','LIS','CPH','DUB','ZRH','KEF']);
export function longhaul(city:string,m:number){ const c=CITY[city]; const alt=c.air&&HUB.has(c.air)?c:CITIES.filter(q=>q.air&&HUB.has(q.air)).sort((x,y)=>km(c,x)-km(c,y))[0]; const s=[.85,.85,.95,1,1.05,1.3,1.35,1.25,1.05,.95,.85,1.15][m-1]; const base=BIG.has(alt.air!)?260:320; const x=alt===c?0:clamp(km(c,alt)*.12,10,60); return { air:alt.air!, city:alt.id, lo:Math.round(base*s+x), hi:Math.round(base*2.1*s+x), mid:Math.round(base*1.4*s+x), hours:BIG.has(alt.air!)?11.5:15, transfer:alt===c?0:km(c,alt) } }
export const HOP={ HUB };
export const links=(l:{from:string;to:string},date?:string)=>{ const a=CITY[l.from].name,b=CITY[l.to].name,e=encodeURIComponent; return { rome2rio:`https://www.rome2rio.com/map/${e(a)}/${e(b)}`, gflights:`https://www.google.com/travel/flights?q=${e(`Flights from ${a} to ${b}${date?` on ${date}`:''} one way`)}`, gmaps:`https://www.google.com/maps/dir/?api=1&origin=${e(a+', '+CITY[l.from].country)}&destination=${e(b+', '+CITY[l.to].country)}&travelmode=transit` } };
const OPS:[RegExp,string,string][]=[[/^FlixBus|FlixBus/,'FlixBus','https://global.flixbus.com/'],[/RegioJet/,'RegioJet','https://regiojet.com/'],[/DB|Deutsche Bahn/,'Deutsche Bahn','https://int.bahn.de/en'],[/ÖBB/,'ÖBB','https://www.oebb.at/en/'],[/Eurostar/,'Eurostar','https://www.eurostar.com/'],[/SNCF|TGV|Ouigo/,'SNCF Connect','https://www.sncf-connect.com/en-en/'],[/SBB|Zentralbahn/,'SBB','https://www.sbb.ch/en'],[/Trenitalia/,'Trenitalia','https://www.trenitalia.com/en.html'],[/Italo/,'Italo','https://www.italotreno.com/en'],[/Renfe/,'Renfe','https://www.renfe.com/es/en'],[/^SJ|SJ \//,'SJ','https://www.sj.se/en'],[/Vy/,'Vy','https://www.vy.no/en'],[/PKP/,'PKP Intercity','https://www.intercity.pl/en/'],[/ČD|České/,'České dráhy','https://www.cd.cz/en/'],[/MÁV/,'MÁV','https://www.mavcsoport.hu/en'],[/SŽ|Slovenske/,'Slovenske železnice','https://potniski.sz.si/en/'],[/^CP|CP /,'CP','https://www.cp.pt/passageiros/en'],[/NS/,'NS International','https://www.nsinternational.com/en'],[/SNCB/,'SNCB','https://www.belgiantrain.be/en'],[/Lux Express/,'Lux Express','https://luxexpress.eu/en/'],[/Tallink/,'Tallink Silja','https://www.tallink.com/'],[/Viking/,'Viking Line','https://www.vikingline.com/'],[/Jadrolinija/,'Jadrolinija','https://www.jadrolinija.hr/en'],[/ALSA/,'ALSA','https://www.alsa.com/en/'],[/LNER/,'LNER','https://www.lner.co.uk/'],[/Arriva/,'Arriva Slovenia','https://arriva.si/en/'],[/DFDS/,'DFDS','https://www.dfds.com/en'],[/Polferries/,'Polferries','https://polferries.com/'],[/LTG/,'LTG Link','https://ltglink.lt/en'],[/Grimaldi/,'Grimaldi Lines','https://www.grimaldi-lines.com/en/']];
export const operators=(op:string)=>OPS.filter(o=>o[0].test(op)).map(o=>({name:o[1],url:o[2]})).slice(0,3);
