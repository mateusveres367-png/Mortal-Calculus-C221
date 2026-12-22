export interface RawCity { id:string; name:string; cc:string; air:string|null; pop:number; crowd:number; nights:[number,number,number]; r:number[]; cost:number[]; over:string; mood:string; hoods:string[][]; safe:string; todo:any[][]; hikes:any[][]; food:any[][]; trips:any[][] }

export type Interest='nature'|'hiking'|'museums'|'history'|'architecture'|'nightlife'|'food'|'photography'|'beaches'|'markets';
export type Pace='relaxed'|'balanced'|'fast';
export type RouteStyle='balanced'|'cheapest'|'fastest'|'scenic'|'countries';
export type Tier='budget'|'average'|'comfort';
export type Mode='train'|'bus'|'flight'|'ferry';
export type Slot='morning'|'afternoon'|'evening';
export type Cost='stay'|'breakfast'|'lunch'|'dinner'|'snacks'|'transit'|'activities'|'nightlife'|'misc';

export interface Sight { ref:string; city:string; name:string; cat:string; eur:number; hours:number; lat:number; lng:number; note:string; indoor:boolean; gem:boolean; photo:boolean; social:boolean; site?:string }
export interface Hike { ref:string; city:string; name:string; km:number; hours:number; gain:number; level:'E'|'M'|'H'; cats:string[]; head:string; lat:number; lng:number; transit:number; fare:number; access:string; from:number; to:number; note:string; site?:string }
export interface DayTrip { ref:string; city:string; name:string; minutes:number; eur:number; why:string }
export interface Hostel { id:string; city:string; name:string; youth:boolean; url:string|null; address:string; lat:number; lng:number; km:number; net?:string }
export interface Place { n:string; t:string; u:string|null; a:string; lat:number; lng:number }
export interface City extends Omit<RawCity,'todo'|'hikes'|'trips'|'food'> { lat:number; lng:number; country:string; sights:Sight[]; hikes:Hike[]; trips:DayTrip[]; food:{name:string;eur:number;note:string}[]; hostels:Hostel[]; places:{bakery:Place[];market:Place[];super:Place[];local:Place[]}; more:Place[] }

export interface Prefs {
  days:number; startDate:string; travelers:number; budget:number; daily:number; startCity:string; endCity:string|null;
  countries:string[]; avoidCountries:string[]; must:string[]; avoid:string[];
  interests:Interest[]; fewer:Interest[]; pace:Pace; stay:'dorm'|'private'; tier:Tier|'auto';
  modes:Record<Mode,boolean>; food:'cook'|'mixed'|'eatout'; diet:'none'|'vegetarian'|'vegan';
  style:RouteStyle; minors:boolean; reserve:number; flights:boolean; maxLeg:number; currency:'USD'|'EUR';
}
export interface Stop { id:string; city:string; nights:number; lock?:boolean; fixNights?:boolean; fixArrive?:string; hostel?:string; over?:Partial<Record<Cost,number>>; /** Costs nothing here. Unset means the city default: Hamburg is free. */ free?:boolean; notes?:string }
export interface Item { id:string; stop:string; day:number; slot:Slot; span?:1|2; kind:'sight'|'hike'|'trip'|'rest'|'custom'; ref?:string; title:string; eur:number; hours:number; pinned?:boolean }
export interface Trip { v:1; prefs:Prefs; stops:Stop[]; items:Item[]; legModes:Record<string,Mode>; status:Record<string,boolean>; removed:string[] }
export interface Leg { from:string; to:string; mode:Mode; hours:number; door:number; lo:number; hi:number; mid:number; changes:number; op:string; note?:string; via?:string[]; est:boolean; scenic:boolean }
export const okTrip=(t:any):t is Trip=>!!t&&t.v===1&&Array.isArray(t.stops)&&t.stops.length>0&&Array.isArray(t.items)&&!!t.prefs;
