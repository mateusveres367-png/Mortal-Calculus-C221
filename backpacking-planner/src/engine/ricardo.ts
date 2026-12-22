/** Ricardo is a friend the travelers visit while they are in Italy. A visit is a real change to the trip: an Italian stop, locked, with both of his places on one day. */
import { CITY } from '../data'; import type { Item, Stop, Trip } from '../types';
import { changeStops, findCity, type Draft } from './tools'; import { finish } from './optimize'; import { schedule } from './schedule'; import { dates } from './trip'; import { addDays, uid } from './util';

export const DUNGEON='RICARDO’S PARTY DUNGEON', STRIP='RICARDO’S PRIVATE AIR STRIP';
export const REFS={ strip:'ricardo:strip', dungeon:'ricardo:dungeon' } as const;
export const isRicardo=(i:Pick<Item,'ref'>)=>!!i.ref?.startsWith('ricardo:');
/** Where and when the visit is planned, if it is. */
export function ricardoVisit(t:Trip):{stop:Stop;day:number;date:string}|null{ const it=t.items.find(i=>i.ref===REFS.dungeon)||t.items.find(isRicardo); const stop=it&&t.stops.find(s=>s.id===it.stop); return stop?{ stop, day:it!.day, date:addDays(dates(t).at[stop.id].arrive,it!.day) }:null }
const without=(t:Trip):Trip=>({...t,items:t.items.filter(i=>!isRicardo(i)),removed:t.removed.filter(r=>!r.startsWith('ricardo:'))});
/** The latest day after arrival whose afternoon and evening hold nothing the traveler placed by hand. */
const freeDay=(t:Trip,s:Stop)=>[...Array(s.nights).keys()].filter(d=>d>0&&!t.items.some(i=>i.stop===s.id&&i.day===d&&i.pinned&&(i.span===2||i.slot!=='morning')))[0];

export function visitRicardo(d:Draft,where?:string):string{ const id=where?findCity(where):undefined; const say:string[]=[];
  if(where&&(!id||CITY[id].cc!=='IT')) return `Ricardo lives in Italy, and ${where} is not an Italian stop in the planner. Pick one of the Italian cities.`;
  const had=ricardoVisit(d.trip); d.trip=without(d.trip);
  if(had&&(!id||had.stop.city!==id)&&id) d.trip=release(d.trip,had.stop.id);
  let s=d.trip.stops.find(x=>id?x.city===id:CITY[x.city].cc==='IT');
  if(!s){ say.push(changeStops(d,{ops:[id?{op:'add',city:id,nights:Math.max(2,CITY[id].nights[0])}:{op:'add',country:'Italy',nights:3}]})); s=d.trip.stops.find(x=>id?x.city===id:CITY[x.city].cc==='IT'); if(!s) return say.join(' ') }
  const city=s.city, sid=s.id; const cur=()=>d.trip.stops.find(x=>x.id===sid)!;
  let day=cur().nights>1?freeDay(d.trip,cur()):undefined;
  if(day==null){ say.push(changeStops(d,{ops:[{op:'nights',city,nights:Math.max(2,cur().nights+1)}]})); day=freeDay(d.trip,cur())??cur().nights-1 }
  const prev=d.trip; d.trip=finish({...prev,stops:prev.stops.map(x=>x.id===sid?{...x,lock:true,fixNights:true}:x)},'changed',prev);
  const items=d.trip.items.filter(i=>!(i.stop===sid&&i.day===day&&!i.pinned&&(i.span===2||i.slot!=='morning')));
  const add=(ref:string,title:string,slot:Item['slot']):Item=>({ id:uid(),stop:sid,day:day!,slot,kind:'custom',ref,title,eur:0,hours:3,pinned:true });
  d.trip={...d.trip,items:[...items,add(REFS.strip,STRIP,'afternoon'),add(REFS.dungeon,DUNGEON,'evening')]}; d.log.push('ricardo');
  return [...say,`Ricardo is expecting you on day ${day+1} in ${CITY[city].name}: ${STRIP} in the afternoon, ${DUNGEON} in the evening. The stop is locked and costs nothing extra; Ricardo insists.`].join(' ') }
const release=(t:Trip,sid:string):Trip=>({...t,stops:t.stops.map(x=>x.id===sid?{...x,lock:undefined,fixNights:undefined}:x)});
export function leaveRicardo(d:Draft):string{ const v=ricardoVisit(d.trip); if(!v) return 'Ricardo was not on the plan.'; const prev=d.trip, t=release(without(prev),v.stop.id);
  d.trip=schedule({...t,items:t.items.filter(i=>i.stop!==v.stop.id||i.pinned)},'changed',prev); d.log.push('ricardo'); return `Took Ricardo off the plan and unlocked ${CITY[v.stop.city].name}. He says the goats will miss you.` }
