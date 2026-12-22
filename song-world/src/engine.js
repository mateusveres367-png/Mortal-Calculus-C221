// Draws the current place, listens to the sound, and puts the lyrics into the scene.
window.SW = window.SW || {};
SW.Engine=class{
  constructor(canvas){const g=this.g=canvas.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});if(!g)throw Error('no webgl2');
    this.c=canvas;this.t=0;this.drift=0;this.lyrics=true;this.vis=1;this.q=1;this.mix=1;this.calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
    this.prog={};this.b=0;this.m=0;this.h=0;this.beat=0;this.en=.3;this.mx={b:60,m:45,h:25};this.avg=0;this.since=1;this.slots=[{},{}];
    const blank=()=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array(4));this.par();return t};
    this.tex={};for(const k of['uL0','uL1','uCover','uP0','uP1','uP2'])this.tex[k]=blank();
    const buf=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,buf);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
    this.fb=['a','b','prev'].map(()=>({t:blank(),f:g.createFramebuffer()}));this.resize()}
  par(){const g=this.g;for(const[k,v]of[[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,k,v)}
  load(k,src,pre=false){const g=this.g;g.bindTexture(g.TEXTURE_2D,this.tex[k]);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,true);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,pre);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,src);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);this.par()}
  program(id){if(this.prog[id])return this.prog[id];const g=this.g,p=g.createProgram(),fs=id==='final'?SW.FINAL:id==='paint'?SW.PAINT:SW.SHADERS[id];
    for(const[t,s]of[[g.VERTEX_SHADER,`#version 300 es\nlayout(location=0) in vec2 p;out vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`],[g.FRAGMENT_SHADER,fs]]){const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS))throw Error(id+': '+g.getShaderInfoLog(h));g.attachShader(p,h)}
    g.linkProgram(p);const u={};for(let i=0,n=g.getProgramParameter(p,g.ACTIVE_UNIFORMS);i<n;i++){const a=g.getActiveUniform(p,i).name;u[a]=g.getUniformLocation(p,a)}return this.prog[id]={p,u}}
  resize(){const d=Math.min(devicePixelRatio||1,2),h=Math.min(innerHeight*d,1080)*this.q,w=h*innerWidth/innerHeight;this.w=Math.max(2,Math.round(w));this.hh=Math.max(2,Math.round(h));this.c.width=this.w;this.c.height=this.hh;const g=this.g;
    for(const o of this.fb){g.bindTexture(g.TEXTURE_2D,o.t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,this.w,this.hh,0,g.RGBA,g.UNSIGNED_BYTE,null);this.par();g.bindFramebuffer(g.FRAMEBUFFER,o.f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,o.t,0)}
    this.mix=1;this.asp=innerWidth/innerHeight;this.slots=[{},{}];if(this.place?.world==='green')this.leaves()}
  leaves(){SW.paintLeaves(this.asp,this.place.colors,this.place.seed).forEach((c,i)=>this.load('uP'+i,c,true))}
  setSong(song){const had=!!this.place;if(had&&this.mix>=1){const g=this.g;g.bindFramebuffer(g.READ_FRAMEBUFFER,this.fb[this.lastFb||0].f);g.bindFramebuffer(g.DRAW_FRAMEBUFFER,this.fb[2].f);g.blitFramebuffer(0,0,this.w,this.hh,0,0,this.w,this.hh,g.COLOR_BUFFER_BIT,g.NEAREST)}
    this.song=song;this.place=SW.place(song);this.program(this.place.world);this.load('uCover',song.cover||SW.fallbackCover(song));if(this.place.world==='green')this.leaves();this.slots=[{},{}];if(had)this.mix=0;this.plan()}
  // When each line appears and leaves. The title comes first if there is room for it.
  plan(){const s=this.song,ls=s.lines||[],special=this.place.special||s.wordTimed;this.lines=(special?SW.guessWords(ls):ls).map(l=>({...l,byWord:l.timed||l.guessed}));
    const first=this.lines[0]?.start??99,title=s.title.split(/\s+/).filter(Boolean),card={title:true,rowsAt:title.length,start:.9,end:Math.min(6,first-1.2),words:[...title,...s.artist.split(/\s+/).filter(Boolean)].map(x=>({x,t:0,d:1}))};
    if(card.end>2.2&&title.length)this.lines=[card,...this.lines];
    this.lines.forEach((l,i)=>{const n=this.lines[i+1];l.out=Math.min(l.end+.6,n?n.start-.42:1e9);if(l.out<l.start+.3)l.out=l.start+.3;l.in=Math.max(l.start-.85,i?this.lines[i-1].out-.05:-9)})}
  hear(dt,fd){const cl=v=>Math.min(1,Math.max(0,v)),ez=(a,b,r)=>a+(b-a)*(1-Math.exp(-r*dt));let b=0,m=0,h=0;if(fd){const av=(i,j)=>{let s=0;for(let k=i;k<j;k++)s+=fd[k];return s/(j-i)},g=(k,v)=>{this.mx[k]=Math.max(this.mx[k]*Math.exp(-dt*.03),v,18);return cl(v/this.mx[k])};b=g('b',av(2,7));m=g('m',av(12,90));h=g('h',av(260,620))}
    this.since+=dt;if(b>.55&&b>this.avg*1.15&&this.since>.27){this.beat=1;this.since=0}this.avg=ez(this.avg,b,7);this.beat*=Math.exp(-dt*3.6);const k=this.calm?.35:1;
    this.b=ez(this.b,b**1.5*k,8);this.m=ez(this.m,m*k,4);this.h=ez(this.h,h*h*k,9);this.en=ez(this.en,fd?cl((b*.5+m*.35+h*.15)*1.15):.2,.7)}
  progress(l,t){if(l.title)return 1.1;const w=l.words,n=w.length;if(!l.byWord)return t<l.start-.1?-.1:Math.min(1.1,(t-l.start+.1)/.45*1.1);let i=-1;for(let k=0;k<n;k++)if(t>=w[k].t)i=k;if(i<0)return-.1;const f=(i+Math.min(1,(t-w[i].t)/Math.max(.08,w[i].d*.8)))/n;return i===n-1&&t>w[i].t+w[i].d*.8?1.1:f*.94+.03}
  words(t,dt){const S=SW.WORLDS[this.place.world];this.vis+=((this.lyrics?1:0)-this.vis)*(1-Math.exp(-dt*6));const on=this.lines.filter(l=>t>l.in&&t<l.out+.35);
    for(const s of this.slots)if(s.l&&!on.includes(s.l))s.l=null;
    for(const l of on)if(!this.slots.some(s=>s.l===l)){const s=this.slots.find(s=>!s.l);if(!s)continue;s.l=l;this.load('uL'+this.slots.indexOf(s),SW.letterLine(l.words,S,Math.min(SW.LYRIC_W,this.asp*.92/S.w*SW.LYRIC_W),l.rowsAt))}
    return this.slots.map(s=>{const l=s.l;if(!l)return[0,0,S.w,0];const a=Math.min(1,Math.max(0,(t-l.in)/.5)),z=Math.min(1,Math.max(0,(l.out+.3-t)/.35)),k=a*a*(3-2*a)*z*z*(3-2*z);return[this.progress(l,t),k*(l.title?1:this.vis),S.w,0]})}
  draw(id,to,set){const g=this.g,{p,u}=this.program(id);g.useProgram(p);g.bindFramebuffer(g.FRAMEBUFFER,to?to.f:null);g.viewport(0,0,this.w,this.hh);let n=0;const tex=(k,t)=>{if(!u[k])return;g.activeTexture(g.TEXTURE0+n);g.bindTexture(g.TEXTURE_2D,t);g.uniform1i(u[k],n++)};
    const f=(k,...v)=>u[k]&&g['uniform'+v.length+'f'](u[k],...v);f('uRes',this.w,this.hh);f('uT',this.t);f('uDrift',this.drift);f('uBass',this.b);f('uMid',this.m);f('uHi',this.h);f('uBeat',this.beat);f('uEn',this.en);f('uSeed',this.place.seed);
    ['uDeep','uMidC','uLight','uAcc'].forEach((k,i)=>f(k,...this.place.colors[i]));this.S.forEach((s,i)=>f('uS'+i,...s));for(const k in this.tex)tex(k,this.tex[k]);set?.(f,tex);g.drawArrays(g.TRIANGLES,0,3)}
  frame(dt,time,fd,dim=1){if(!this.place)return;this.t+=dt;this.hear(dt,fd);this.drift+=dt*(this.calm?.3:.55+1.5*this.en);this.mix=Math.min(1,this.mix+dt/2.2);this.S=this.words(time,dt);
    const paint=this.place.world==='green',[a,b,prev]=this.fb;this.draw(this.place.world,a);let src=a;if(paint){this.draw('paint',b,(f,t)=>{t('uTex',a.t);const k=this.hh/620;f('uPx',k/this.w,k/this.hh)});src=b}this.lastFb=paint?1:0;
    this.draw('final',null,(f,t)=>{t('uTex',src.t);t('uPrev',prev.t);f('uMix',this.mix);f('uPaint',paint?1:0);f('uGrain',this.place.world==='lake'?.035:this.place.world==='hills'?.028:.02);f('uDim',dim)});this.g.activeTexture(this.g.TEXTURE0)}
};
