const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
(async()=>{const out=process.argv[2];const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage();p.on('console',m=>console.log(m.text()));
const srv=require('http').createServer((q,s)=>{const f=path.join(__dirname,'www',q.url.split('?')[0]==='/'?'index.html':q.url);s.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':'text/html');s.end(fs.readFileSync(f))}).listen(8765);
await p.goto('http://localhost:8765/');await p.waitForFunction('window.ready');
for(const n of await p.evaluate('names')){const u=await p.evaluate(`render('${n}')`);fs.writeFileSync(path.join(out,`icono_${n}.png`),Buffer.from(u.split(',')[1],'base64'));console.log(n)}
await b.close();srv.close()})();
