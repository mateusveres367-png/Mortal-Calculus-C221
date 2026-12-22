import {north} from '../src/data/cities/north'; import {west} from '../src/data/cities/west'; import {south} from '../src/data/cities/south'; import {moreNorth} from '../src/data/cities/more-north'; import {moreSouth} from '../src/data/cities/more-south'; import fs from 'fs';
const all=[...north,...west,...south,...moreNorth,...moreSouth]; const o:any={}; for(const c of all){o[c.id]=c; if(c.r.length!==9||c.cost.length!==11||c.nights.length!==3) console.log('BAD',c.id,c.r.length,c.cost.length)
 for(const h of c.hikes) if(typeof h[12]!=='number'||typeof h[13]!=='number'||typeof h[7]!=='number') console.log('HIKE',c.id,h[0]);
 for(const t of c.todo) if(typeof t[5]!=='number') console.log('TODO',c.id,t[0]) }
console.log(all.length); fs.writeFileSync(process.argv[2],JSON.stringify(o));
