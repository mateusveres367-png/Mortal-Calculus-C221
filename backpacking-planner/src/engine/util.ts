export const DAY=86400000;
export const iso=(d:Date)=>d.toISOString().slice(0,10);
export const addDays=(s:string,n:number)=>iso(new Date(Date.parse(s+'T00:00:00Z')+n*DAY));
export const diffDays=(a:string,b:string)=>Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/DAY);
export const month=(s:string)=>+s.slice(5,7);
export const fmt=(s:string,o:Intl.DateTimeFormatOptions={month:'short',day:'numeric'})=>new Date(s+'T00:00:00Z').toLocaleDateString('en-US',{...o,timeZone:'UTC'});
export const km=(a:{lat:number;lng:number},b:{lat:number;lng:number})=>{ const r=Math.PI/180,x=Math.sin((b.lat-a.lat)*r/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin((b.lng-a.lng)*r/2)**2; return 12742*Math.asin(Math.sqrt(x)) };
export const hm=(h:number)=>{ const m=Math.round(h*60/5)*5; return m<60?`${m} min`:`${Math.floor(m/60)} h${m%60?` ${m%60} min`:''}` };
export const inSeason=(m:number,a:number,b:number)=>a<=b?m>=a&&m<=b:m>=a||m<=b;
export const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x));
export const sum=(a:number[])=>a.reduce((x,y)=>x+y,0);
let n=0; export const uid=()=>`${Date.now().toString(36)}${(n++).toString(36)}${Math.random().toString(36).slice(2,5)}`;
export const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
/** Hours of daylight at a latitude on a date (standard sunrise equation). */
export const daylight=(lat:number,date:string)=>{ const d=diffDays(date.slice(0,4)+'-01-01',date)+1, dec=-23.44*Math.cos(2*Math.PI*(d+10)/365)*Math.PI/180, l=lat*Math.PI/180; const c=(Math.sin(-.0145)-Math.sin(l)*Math.sin(dec))/(Math.cos(l)*Math.cos(dec)); return c<=-1?24:c>=1?0:Math.acos(c)*24/Math.PI };
