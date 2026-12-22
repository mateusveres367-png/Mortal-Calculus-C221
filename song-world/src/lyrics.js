// Timed lyrics: reading .lrc files, guessing word timing, and lettering a line onto a texture.
window.SW = window.SW || {};
{
const sec=(m,s)=>+m*60+ +s.replace(':','.');
SW.parseLRC=text=>{const out=[];let shift=0;for(const raw of text.split(/\r?\n/)){
    const of=raw.match(/^\[offset:\s*([+-]?\d+)\]/i);if(of){shift=-of[1]/1000;continue}
    const tags=[...raw.matchAll(/\[(\d+):(\d+(?:[.:]\d+)?)\]/g)];if(!tags.length)continue;const body=raw.replace(/\[[^\]]*\]/g,'').trim();
    for(const g of tags){const t=sec(g[1],g[2])+shift,tw=[...body.matchAll(/<(\d+):(\d+(?:\.\d+)?)>\s*([^<]*)/g)].filter(m=>m[3].trim());
      out.push({start:t,timed:!!tw.length,words:tw.length?tw.flatMap(m=>m[3].trim().split(/\s+/).map(x=>({x,t:sec(m[1],m[2])+shift}))):body.split(/\s+/).filter(Boolean).map(x=>({x,t}))})}}
  return SW.finishLines(out.sort((a,b)=>a.start-b.start))};
// Fill in ends and durations. Empty lines only mark where the line before them stops.
SW.finishLines=ls=>{ls.forEach((l,i)=>{const nx=ls[i+1]?.start??l.start+6,w=l.words,last=w[w.length-1];l.next=nx;
    l.end=Math.min(nx,l.timed&&last?Math.max(last.t+1,l.start+1):l.start+Math.max(3,w.length*.75));
    w.forEach((o,k)=>o.d=Math.max(.1,Math.min((w[k+1]?.t??l.end)-o.t,1.4)))});return ls.filter(l=>l.words.length)};
// Word timing for lines that only have a start time: longer words take longer. A close guess, not the singer's exact timing.
SW.guessWords=lines=>lines.map(l=>{if(l.timed)return l;const wt=l.words.map(w=>1.4+(w.x.match(/[aeiouyáéíóúâêôãõà]+/gi)||['']).length+w.x.length*.12),sum=wt.reduce((a,b)=>a+b,0),span=Math.min((l.next-l.start)*.86,sum*.155);let t=l.start;
  return{...l,guessed:true,words:l.words.map((w,i)=>{const d=span*wt[i]/sum,o={...w,t,d};t+=d;return o})}});
const LW=2048,LH=512;
SW.letterLine=(words,style,maxW,rowsAt)=>{const c=document.createElement('canvas');c.width=LW;c.height=LH;const x=c.getContext('2d'),n=words.length;x.textBaseline='alphabetic';
  const set=px=>{x.font=style.font.replace('{}',px);if('letterSpacing'in x)x.letterSpacing=style.space*px/132+'px'};
  const split=k=>{if(rowsAt)return[words.slice(0,rowsAt),words.slice(rowsAt)];set(100);const wd=words.map(w=>x.measureText(w.x+' ').width),tot=wd.reduce((a,b)=>a+b,0);const rows=[[]];let acc=0;words.forEach((w,i)=>{if(rows.length<k&&acc+wd[i]/2>tot*rows.length/k&&rows[rows.length-1].length)rows.push([]);rows[rows.length-1].push(w);acc+=wd[i]});return rows};
  let best=null;for(let k=1;k<=(rowsAt?1:3);k++){const rows=split(k);set(100);const w=Math.max(...rows.map(r=>x.measureText(r.map(o=>o.x).join(' ')).width)),px=Math.min(style.size*(k>1?.86:1),(maxW-60)/w*100,(LH-50)/(rows.length*1.06));if(!best||px>best.px*1.12)best={rows,px}}
  const{rows}=best,px=Math.floor(best.px);set(px);const lh=px*1.04,y0=LH/2+px*.32-(rows.length-1)*lh/2;let i=0;
  x.fillStyle='#000';x.fillRect(0,0,LW,LH);x.globalCompositeOperation='lighter';const spots=[];
  rows.forEach((r,ri)=>{const full=x.measureText(r.map(o=>o.x).join(' ')).width,sp=x.measureText(' ').width;let X=(LW-full)/2;const Y=y0+ri*lh;
    r.forEach((o,k)=>{const w=x.measureText(o.x).width,g=x.createLinearGradient(X,0,X+w,0),a=(i/n)*.94+.03,b=((i+1)/n)*.94+.03;g.addColorStop(0,`rgb(0 ${a*255} 0)`);g.addColorStop(1,`rgb(0 ${b*255} 0)`);x.fillStyle=g;
      const L=k?X-sp/2:0,R=k<r.length-1?X+w+sp/2:LW,top=ri?Y-px*.80:0,bot=ri<rows.length-1?Y+lh-px*.80:LH;x.fillRect(L,top,R-L,bot-top);spots.push([o.x,X,Y]);X+=w+sp;i++})});
  x.fillStyle='#f00';for(const s of spots)x.fillText(...s);x.filter=`blur(${Math.round(px*.13)}px)`;x.fillStyle='#00f';for(const s of spots)x.fillText(...s);x.filter='none';return c};
SW.LYRIC_W=LW;
}
