import type { City, Hostel, RawCity } from '../types';
import { north } from './cities/north'; import { west } from './cities/west'; import { south } from './cities/south'; import { moreNorth } from './cities/more-north'; import { moreSouth } from './cities/more-south';
import { COUNTRIES } from './countries';
import coords from '../../scripts/cities.json'; import places from './generated/places.json'; import climate from './generated/climate.json';

const NETS:[RegExp,string][]=[[/jugendherberge\.(de|kehl)|jugendherberge-kehl/,'DJH'],[/stayokay/,'Stayokay'],[/jeugdherberg|hiflanders/,'HI Flanders'],[/lesaubergesdejeunesse/,'Les Auberges de Jeunesse'],[/youthhostels\.lu/,'Luxembourg Youth Hostels'],[/hostel\.is/,'HI Iceland'],[/inturjoven/,'Inturjoven'],[/hfhs/,'HI Croatia'],[/aighostels/,'AIG Italy'],[/hifrance|fuaj|auberge/,'HI France'],[/yha\.org/,'YHA'],[/hostellingscotland/,'Hostelling Scotland'],[/danhostel|cphhostel|copenhagenhostel/,'Danhostel'],[/svenskaturist|stfturist/,'STF'],[/hihostels\.no|montana/,'HI Norway'],[/oejhv|jungehotels|jugendherberge|jugendgaestehaus/,'Austrian youth hostels'],[/youthhostel\.ch/,'Swiss Youth Hostels'],[/pousadasjuv/,'Pousadas de Juventude'],[/ssm|ptsm|szkolne schronisko/,'PTSM'],[/jufa/,'JUFA']];
const net=(u:string|null,n:string,cc:string)=>{ const s=((u||'')+' '+n).toLowerCase(); for(const [r,v] of NETS) if(r.test(s)){ if(v==='Austrian youth hostels'&&cc==='DE') return 'DJH'; if(v==='DJH'&&cc==='AT') return 'Austrian youth hostels'; if(v==='DJH'&&cc==='IT') return 'South Tyrol youth hostels'; return v } return undefined };
const P=places as any, G=coords as unknown as Record<string,[number,number]>;
const build=(c:RawCity):City=>{ const p=P[c.id]; const [lat,lng]=G[c.id];
  return { ...c, lat, lng, country:COUNTRIES[c.cc].name,
    sights:c.todo.map((t,i)=>{ const f=p.fix[i]; return { ref:`s:${c.id}:${i}`, city:c.id, name:t[0], cat:t[1], eur:t[2], hours:t[3], lat:f?f[0]:t[4], lng:f?f[1]:t[5], note:t[6], indoor:t[7].includes('i'), gem:t[7].includes('g')||t[1]==='gem', photo:t[7].includes('p')||t[1]==='photo', social:t[7].includes('s'), site:t[8] } }),
    hikes:c.hikes.map((h,i)=>({ ref:`h:${c.id}:${i}`, city:c.id, name:h[0], km:h[1], hours:h[2], gain:h[3], level:h[4], cats:h[5], head:h[6], lat:h[7], lng:h[8], transit:h[9], fare:h[10], access:h[11], from:h[12], to:h[13], note:h[14], site:h[15] })),
    trips:c.trips.map((t,i)=>({ ref:`t:${c.id}:${i}`, city:c.id, name:t[0], minutes:t[1], eur:t[2], why:t[3] })),
    food:c.food.map(f=>({name:f[0],eur:f[1],note:f[2]})),
    hostels:p.hostels.map((h:any,i:number):Hostel=>({ id:`${c.id}#${i}`, city:c.id, name:h.n.replace(/ jugend/g,' Jugend'), youth:!!h.y, url:h.u, address:tidy(h.a||''), lat:h.lat, lng:h.lng, km:h.km, net:h.y?net(h.u,h.n,c.cc):undefined })),
    places:p.food, more:p.more } };
/** Some map records are written in capitals; leave normal ones alone. */
const tidy=(a:string)=>/\p{Ll}/u.test(a)?a:a.toLowerCase().replace(/(^|[\s\-/.'’])\p{L}/gu,x=>x.toUpperCase());
export const CITIES:City[]=[...north,...west,...south,...moreNorth,...moreSouth].map(build);
export const CITY:Record<string,City>=Object.fromEntries(CITIES.map(c=>[c.id,c]));
export const CLIMATE=climate as unknown as Record<string,{tmax:number[];tmin:number[];rain?:number[];wet?:number[];stT:[string,number,number];stP?:[string,number,number]}>;
export { COUNTRIES };
export const R={ affordability:0, social:1, architecture:2, nature:3, transit:4, walkability:5, calm:6, food:7, overall:8 } as const;
export const RATING_LABELS=['Affordability','Nightlife and social scene','Architecture','Access to nature','Public transport','Walkability','Calm (low = crowded)','Food prices','Overall for backpackers'];
/** Planning exchange rates per EUR; the live version refreshes USD. */
export const FX={ usd:1.07 };

/** What each youth hostel network normally offers. Individual houses differ, so the UI labels these "typical". */
export const NETWORKS:Record<string,{age:string;typical:string[];kitchen:boolean|null;src?:string}>={
  DJH:{age:'14–17s can stay alone with the signed parental consent form; under 14s need an adult. DJH or HI membership is required.',typical:['Breakfast included','Bed linen included','Wi-Fi','Common rooms'],kitchen:false,src:'https://www.jugendherberge.de/en/you-have-got-questions-on-youth-hostels-we-give-you-the-answers/'},
  YHA:{age:'Under 16s need an adult aged 18+. For 16–17s, recent guides report private rooms only at selected hostels, with consent: check with YHA.',typical:['Self-catering kitchen','Lounge','Wi-Fi','Drying room'],kitchen:true,src:'https://www.yha.org.uk/faqs'},
  'Hostelling Scotland':{age:'Check the under-18 rules with the hostel.',typical:['Self-catering kitchen','Lounge','Wi-Fi','Laundry'],kitchen:true},
  Stayokay:{age:'Check the under-18 rules with the hostel.',typical:['Breakfast included','Bed linen included','Wi-Fi','Bar or lounge'],kitchen:null},
  'HI Flanders':{age:'Check the under-18 rules with the hostel.',typical:['Breakfast included','Bed linen included','Wi-Fi'],kitchen:null},
  'HI France':{age:'Check the under-18 rules with the hostel.',typical:['Breakfast available','Wi-Fi','Common rooms'],kitchen:null},
  Danhostel:{age:'Check the under-18 rules with the hostel.',typical:['Guest kitchen','Wi-Fi','Breakfast for sale'],kitchen:true},
  STF:{age:'Check the under-18 rules with the hostel.',typical:['Guest kitchen','Wi-Fi','Breakfast for sale'],kitchen:true},
  'HI Norway':{age:'Check the under-18 rules with the hostel.',typical:['Guest kitchen','Breakfast often included','Wi-Fi'],kitchen:true},
  'Austrian youth hostels':{age:'Check the under-18 rules with the hostel.',typical:['Breakfast included','Bed linen included','Wi-Fi'],kitchen:null},
  'Swiss Youth Hostels':{age:'Check the under-18 rules with the hostel.',typical:['Breakfast included','Bed linen included','Wi-Fi'],kitchen:null},
  'South Tyrol youth hostels':{age:'Check the under-18 rules with the hostel.',typical:['Breakfast included','Kitchen','Wi-Fi'],kitchen:null},
  'Pousadas de Juventude':{age:'Check the under-18 rules with the hostel.',typical:['Breakfast included','Guest kitchen','Wi-Fi'],kitchen:null},
  PTSM:{age:'Built for school groups; check the under-18 rules with the hostel.',typical:['Guest kitchen','Simple rooms','Early curfew possible'],kitchen:true},
  'Les Auberges de Jeunesse':{age:'Check the under-18 rules with the hostel.',typical:['Breakfast included','Bed linen included','Wi-Fi'],kitchen:null},
  'Luxembourg Youth Hostels':{age:'Check the under-18 rules with the hostel.',typical:['Breakfast included','Bed linen included','Wi-Fi'],kitchen:null},
  'HI Iceland':{age:'Check the under-18 rules with the hostel.',typical:['Guest kitchen','Wi-Fi','Common rooms'],kitchen:null},
  Inturjoven:{age:'Check the under-18 rules with the hostel.',typical:['Breakfast available','Wi-Fi','Common rooms'],kitchen:null},
  'HI Croatia':{age:'Check the under-18 rules with the hostel.',typical:['Breakfast available','Wi-Fi'],kitchen:null},
  'AIG Italy':{age:'Check the under-18 rules with the hostel.',typical:['Breakfast available','Wi-Fi','Common rooms'],kitchen:null},
  JUFA:{age:'Family and youth hotel; check the under-18 rules.',typical:['Breakfast included','Private rooms','Wi-Fi'],kitchen:null},
};
