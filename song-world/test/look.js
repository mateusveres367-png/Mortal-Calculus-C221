// Screenshots of a scene at a moment of a demo tune: node test/look.js <tune 0-3> <0-1000> <out.png> [WxH]
const {chromium}=require('playwright'),path=require('path');const[,,n,t,out,size='960x540']=process.argv,[w,h]=size.split('x').map(Number);
(async()=>{const b=await chromium.launch({args:['--enable-webgl','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required','--allow-file-access-from-files']}),p=await b.newPage({viewport:{width:w,height:h}});
p.on('pageerror',e=>{console.log('ERR',e.message);process.exit(1)});p.on('console',m=>m.type()==='error'&&console.log(m.text().slice(0,500)));
await p.goto('file://'+path.join(__dirname,'..','index.html'));await p.waitForFunction(()=>SW.app?.cur,null,{timeout:15000,polling:200});
await p.evaluate(async([n])=>{for(let i=0;i<n;i++)document.getElementById('next').click()},[+n]);await p.waitForFunction(()=>SW.app.cur.buf,null,{timeout:45000,polling:200});
await p.evaluate(t=>{const P=document.getElementById('play');if(P.textContent==='Play')P.click();document.getElementById('seek').oninput({target:{value:t}})},+t);
await p.waitForTimeout(4500);await p.screenshot({path:out,timeout:40000});console.log(n,'ok',await p.textContent('#scene'),'quality',await p.evaluate(()=>SW.app.E.q.toFixed(2)));await b.close()})();
