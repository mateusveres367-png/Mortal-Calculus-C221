import type { Trip } from '../types'; import { schedule } from './schedule';
/** Trips saved by an earlier version can hold plans for a feature that is gone. Takes them out, unlocks their stop and refills the time. */
const OLD='ricardo:';
export function dropRetired(t:Trip):Trip{ const at=new Set(t.items.filter(i=>i.ref?.startsWith(OLD)).map(i=>i.stop)); if(!at.size) return t;
  const n:Trip={...t,items:t.items.filter(i=>!at.has(i.stop)||(i.pinned&&!i.ref?.startsWith(OLD))),removed:t.removed.filter(r=>!r.startsWith(OLD)),stops:t.stops.map(s=>at.has(s.id)?{...s,lock:undefined,fixNights:undefined}:s)}; return schedule(n,'changed',t) }
