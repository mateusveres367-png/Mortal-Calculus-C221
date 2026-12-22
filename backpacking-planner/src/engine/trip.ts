import { CITY, CLIMATE, COUNTRIES } from '../data'; import type { Item, Leg, Prefs, Stop, Trip } from '../types';
import { addDays, diffDays, hm, inSeason, month, fmt } from './util'; import { legKey, longhaul, pick } from './legs';

export const DEFAULTS:Prefs={ days:30, startDate:'2027-05-20', travelers:1, budget:3800, daily:75, startCity:'hamburg', endCity:null, countries:[], avoidCountries:[], must:[], avoid:[], interests:['nature','hiking','architecture','food'], fewer:[], pace:'balanced', stay:'dorm', tier:'auto', modes:{train:true,bus:true,flight:true,ferry:true}, food:'mixed', diet:'none', style:'balanced', minors:false, reserve:10, flights:true, maxLeg:8, currency:'USD' };
/** Day 1 is the overnight flight from LAX; the last day is the flight home. */
export const nightsTotal=(p:Prefs)=>Math.max(1,p.days-2);
export function dates(t:Trip){ let d=addDays(t.prefs.startDate,1); const at:Record<string,{arrive:string;leave:string}>={}; for(const s of t.stops){ const l=addDays(d,s.nights); at[s.id]={arrive:d,leave:l}; d=l } return { at, land:addDays(t.prefs.startDate,1), home:d } }
export const legsOf=(t:Trip):(Leg|null)[]=>t.stops.slice(1).map((s,i)=>pick(t.stops[i].city,s.city,t.prefs,t.legModes[legKey(t.stops[i].city,s.city)]));
export const stopOn=(t:Trip,date:string)=>{ const d=dates(t); return t.stops.find(s=>date>=d.at[s.id].arrive&&date<d.at[s.id].leave) };
/** What is free on each day of a stop: arrival days depend on how long the journey takes. */
export function arrivalSlots(leg:Leg|null|undefined,first:boolean):Item['slot'][]{ if(first) return ['evening']; if(!leg) return ['afternoon','evening']; if(leg.mode==='ferry'&&leg.hours>12) return ['afternoon','evening']; return leg.door<=1.8?['morning','afternoon','evening']:leg.door<=5?['afternoon','evening']:leg.door<=9.5?['evening']:[] }
export interface Conflict { level:'warn'|'bad'; text:string; stop?:string; item?:string }
export function conflicts(t:Trip):Conflict[]{ const out:Conflict[]=[],d=dates(t),legs=legsOf(t);
  const gap=diffDays(d.home,addDays(t.prefs.startDate,t.prefs.days-1)); if(gap>0) out.push({level:'warn',text:`${gap} night${gap>1?'s':''} not planned yet: the trip is set to ${t.prefs.days} days.`}); if(gap<0) out.push({level:'bad',text:`The stops run ${-gap} night${gap<-1?'s':''} past your ${t.prefs.days}-day trip.`});
  t.stops.forEach((s,i)=>{ const a=d.at[s.id],name=CITY[s.city].name; if(s.fixArrive&&s.fixArrive!==a.arrive) out.push({level:'bad',stop:s.id,text:`${name} is locked to arrive ${fmt(s.fixArrive)}, but the plan arrives ${fmt(a.arrive)}.`});
    const leg=i?legs[i-1]:null; if(leg&&leg.door>11&&!(leg.mode==='ferry')) out.push({level:'warn',stop:s.id,text:`Getting to ${name} takes about ${hm(leg.door)} door to door. Consider a stop on the way.`});
    const free=arrivalSlots(leg,i===0); const used:Record<string,Item>={};
    for(const it of t.items.filter(x=>x.stop===s.id)){ if(it.day>=s.nights) out.push({level:'bad',stop:s.id,item:it.id,text:`“${it.title}” falls after you leave ${name}.`});
      const slots=it.span===2?['morning','afternoon']:[it.slot]; for(const sl of slots){ const k=it.day+sl; if(used[k]&&it.kind!=='rest') out.push({level:'warn',stop:s.id,item:it.id,text:`“${it.title}” overlaps “${used[k].title}” in ${name}.`}); used[k]=it; if(it.day===0&&!free.includes(sl as any)) out.push({level:'warn',stop:s.id,item:it.id,text:`“${it.title}” is planned for the ${sl} you are still travelling to ${name}.`}) }
      if(it.kind==='hike'&&it.ref){ const h=CITY[s.city].hikes.find(x=>x.ref===it.ref); const m=month(addDays(a.arrive,it.day)); if(h&&!inSeason(m,h.from,h.to)) out.push({level:'bad',stop:s.id,item:it.id,text:`${h.name} is usually out of season in ${fmt(addDays(a.arrive,it.day),{month:'long'})}.`}) } } });
  return out }
export interface Stats { days:number; cities:number; countries:number; hours:number; acts:number; booked:number; nights:number; hikes:number }
export const stats=(t:Trip):Stats=>{ const l=legsOf(t); return { days:t.prefs.days, cities:new Set(t.stops.map(s=>s.city)).size, countries:new Set(t.stops.map(s=>CITY[s.city].cc)).size, hours:l.reduce((s,x)=>s+(x?.hours||0),0), acts:t.items.filter(i=>i.kind!=='rest').length, hikes:t.items.filter(i=>i.kind==='hike').length, booked:t.stops.filter(s=>t.status['stay:'+s.id]).reduce((s,x)=>s+x.nights,0), nights:t.stops.reduce((s,x)=>s+x.nights,0) } };
export function schengen(t:Trip){ const d=dates(t); let n=0; const seen=new Set<string>(); t.stops.forEach((s,i)=>{ if(!CITY[s.city]||!COUNTRIES[CITY[s.city].cc].schengen) return; for(let x=0;x<=s.nights;x++) seen.add(addDays(d.at[s.id].arrive,x)) }); n=seen.size; return n }
export const homeAir=(t:Trip)=>longhaul(t.stops[t.stops.length-1].city,month(dates(t).home));
export const normals=(city:string,m:number)=>{ const c=CLIMATE[city]; return { hi:c.tmax[m-1], lo:c.tmin[m-1], rain:c.rain?.[m-1], wet:c.wet?.[m-1], st:c.stT, stP:c.stP } };
