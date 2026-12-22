import { CITY } from '../data'; import type { City, Cost, Prefs, Stop, Tier, Trip, Leg } from '../types';
import { dates, legsOf } from './trip'; import { longhaul } from './legs'; import { month, sum } from './util';

export const COSTS:{id:Cost;label:string}[]=[{id:'stay',label:'Accommodation'},{id:'breakfast',label:'Breakfast'},{id:'lunch',label:'Lunch'},{id:'dinner',label:'Dinner'},{id:'snacks',label:'Snacks and coffee'},{id:'transit',label:'Public transport'},{id:'activities',label:'Activities and attractions'},{id:'nightlife',label:'Evenings out'},{id:'misc',label:'Miscellaneous'}];
export const TIERS:{id:Tier;label:string;hint:string}[]=[{id:'budget',label:'Budget backpacker',hint:'Cheapest dorm beds, self-cooked breakfasts and dinners, mostly free sights'},{id:'average',label:'Average backpacker',hint:'Mid-range dorms, one cheap meal out a day, a paid sight most days'},{id:'comfort',label:'Comfortable traveler',hint:'Private rooms, meals out and paid sights without much counting'}];
/** Per-person, per-day planning costs in EUR for one city. */
export function daily(c:City,t:Tier,p?:Pick<Prefs,'food'|'travelers'|'stay'>):Record<Cost,number>{
  const [dl,dh,pr,b,l,d,cf,g,st,tr,ev]=c.cost, share=p&&p.travelers>1?.5:1, dorm=(x:number)=>dl+(dh-dl)*x; const priv=p?.stay==='private';
  const cook=p?.food==='cook', out=p?.food==='eatout';
  const m:Record<Tier,Record<Cost,number>>={
    budget:{ stay:priv?pr*.85*share:dorm(.2), breakfast:g*.2, lunch:cook?g*.3:Math.min(st,l), dinner:out?l:cook?g*.38:(g*.38+l*.75)/2, snacks:cf*.6, transit:tr*.55, activities:5, nightlife:ev*.2, misc:2.5 },
    average:{ stay:priv?pr*share:dorm(.6), breakfast:cook?g*.2:b*.8, lunch:cook?g*.32:(st+l)/2, dinner:out?d:cook?g*.42:(d+g*.42)/2, snacks:cf, transit:tr*.8, activities:14, nightlife:ev*.5, misc:4.5 },
    comfort:{ stay:pr*1.1*share, breakfast:b, lunch:l, dinner:d*1.15, snacks:cf*1.6, transit:tr, activities:26, nightlife:ev*.9, misc:8 } };
  return m[t] }
/** Cities where the travelers pay nothing unless they switch it off for that stop. */
export const FREE_CITIES=new Set(['hamburg']);
export const isFree=(s:Pick<Stop,'city'|'free'>)=>s.free??FREE_CITIES.has(s.city);
/** Estimated daily cost in one stop, counting free stops as zero. */
export const stopDaily=(s:Pick<Stop,'city'|'free'>,p:Prefs)=>isFree(s)?0:dailyTotal(CITY[s.city],tierFor(CITY[s.city],p),p);
export const dailyTotal=(c:City,t:Tier,p?:Prefs)=>sum(Object.values(daily(c,t,p)));
export const eur2=(eur:number,p:Pick<Prefs,'currency'>,fx:number)=>p.currency==='USD'?eur*fx:eur;
/** Comfort level that the daily target buys in this city. */
/** Spending level for a city. Uses a fixed planning rate, so daily exchange-rate moves never flip a city to another level. */
const PLAN_FX=1.07;
export function tierFor(c:City,p:Prefs,_fx?:number):Tier{ if(p.tier!=='auto') return p.tier; const d=p.daily/PLAN_FX, b=dailyTotal(c,'budget',p), a=dailyTotal(c,'average',p), k=dailyTotal(c,'comfort',p); return d<(b+a)/2?'budget':d<(a+k)/2?'average':'comfort' }
/** Rough price band for one hostel, from the city range: central houses sit higher, far ones lower. */
export function hostelPrice(h:{km:number;youth:boolean},c:City,p:Prefs){ const [lo,hi,pr]=c.cost; const pos=Math.max(0,Math.min(1,.75-h.km*.11+(h.youth?.05:0))); const mid=p.stay==='private'?pr*(p.travelers>1?.5:1)*(.85+pos*.25):lo+(hi-lo)*pos; return { lo:Math.round(mid*.85), hi:Math.round(mid*1.25), mid } }
export interface StopBudget { stop:Stop; tier:Tier; day:Record<Cost,number>; total:Record<Cost,number>; sum:number; perDay:number }
export interface Budget { stops:StopBudget[]; stay:number; food:number; transit:number; activities:number; evenings:number; misc:number; between:number; flights:number; reserve:number; total:number; budget:number; left:number; perDay:number; ground:number; legs:(Leg|null)[] }
/** Whole-party totals in EUR. */
export function budgetOf(t:Trip,fx=1.07):Budget{ const p=t.prefs,n=p.travelers; const legs=legsOf(t); const acts:Record<string,number>={}; for(const i of t.items) acts[i.stop]=(acts[i.stop]||0)+i.eur;
  const stops=t.stops.map(s=>{ const c=CITY[s.city],tier=tierFor(c,p,fx),day={...daily(c,tier,p)}; const h=s.hostel&&c.hostels.find(x=>x.id===s.hostel); if(h&&tier!=='comfort') day.stay=(day.stay+hostelPrice(h,c,p).mid)/2; day.activities=(acts[s.id]||0)/Math.max(1,s.nights); if(isFree(s)) for(const k in day) day[k as Cost]=0; Object.assign(day,s.over||{});
    const total=Object.fromEntries(Object.entries(day).map(([k,v])=>[k,v*s.nights*n])) as Record<Cost,number>; const sm=sum(Object.values(total)); return { stop:s,tier,day,total,sum:sm,perDay:sum(Object.values(day)) } });
  const S=(k:Cost)=>sum(stops.map(s=>s.total[k])); const between=sum(legs.map(l=>l?l.mid:0))*n; const d=dates(t); const last=t.stops[t.stops.length-1];
  const flights=p.flights&&last?(longhaul(t.stops[0].city,month(p.startDate)).mid+longhaul(last.city,month(d.home)).mid)*n:0;
  const stay=S('stay'),food=S('breakfast')+S('lunch')+S('dinner')+S('snacks'),transit=S('transit'),activities=S('activities'),evenings=S('nightlife'),misc=S('misc'); const ground=stay+food+transit+activities+evenings+misc+between; const reserve=ground*p.reserve/100; const total=ground+flights+reserve; const budget=p.budget/fx;
  return { stops,stay,food,transit,activities,evenings,misc,between,flights,reserve,total,budget,left:budget-total,perDay:ground/Math.max(1,p.days-1)/n,ground,legs } }
