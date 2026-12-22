// 在本机检查总菜单按需载入、重试、关闭和音乐。模拟网页放在任意子目录下。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {execFileSync}=require('node:child_process');
const {chromium}=require(require.resolve("playwright",{paths:[__dirname,require('os').homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node']}));
const root=path.resolve(__dirname,'..'), folder=path.basename(__dirname);
const flags=process.argv.slice(2), has=f=>flags.includes(f);
const mode=has('file')?'file':has('offline')?'offline':'web';
const [width,height]=(flags.find(f=>/^\d+x\d+$/.test(f))||'1280x768').split('x').map(Number);
const mobile=width<900;
const url=mode==='file'?pathToFileURL(path.join(root,'index.html')).href:'https://demo.invalid/escape/';
const trialFile=name=>name.startsWith(folder+'/');
const assetTypes={'.mp3':'audio/mpeg','.webp':'image/webp','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
const dist=mode==='web'?JSON.parse(execFileSync('python3',['-B','-c','from 生成发布版 import trial_assets; import json; print(json.dumps(list(trial_assets())))'],{cwd:root})):null;
const embedded=mode==='offline'?execFileSync('python3',['-B','-c',
 'from 打包成单文件 import embed_trial; from 生成发布版 import ROOT; print(embed_trial((ROOT/"index.html").read_text()))'],{cwd:root,maxBuffer:8*1024*1024}):null;
(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
 const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile});
 page.setDefaultTimeout(13500);
 const requests=[],errors=[];
 if(has('trace'))await page.addInitScript(()=>{
   window.addEventListener('message',e=>console.log('消息 '+e.origin+' '+JSON.stringify(e.data)));
   window.addEventListener('load',()=>console.log('状态 '+[location.href,window.name,document.styleSheets.length,!!window.ready,typeof window.buildCoach]));
 });
 let fail=false,delay=false;
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});
 page.on('console',m=>{if(has('trace')||m.type()==='error')console.log(m.text().slice(0,160))});
 function localName(address){
   return decodeURIComponent(new URL(address).pathname).split(mode==='file'?'/einstein-escape/':'/escape/').pop()||'index.html';
 }
 page.on('request',r=>{if(!r.url().startsWith('data:'))requests.push(localName(r.url()))});
 if(mode!=='file')await page.route('**/*',async r=>{
   const address=r.request().url(), name=localName(address);
   if(!address.startsWith(url)||name.includes('..')||name.startsWith('/')||(trialFile(name)&&!dist?.includes(name)))return r.abort();
   if(fail&&name===folder+'/coach.js')return r.fulfill({status:404,body:'missing'});
   if(delay&&name===folder+'/index.html')await new Promise(done=>setTimeout(done,1400));
   const file=path.join(root,name);
   if(!fs.existsSync(file))return r.fulfill({status:404,body:'missing'});
   await r.fulfill({body:name==='index.html'&&embedded?embedded:fs.readFileSync(file),contentType:assetTypes[path.extname(name)]});
 });
 const l=sel=>page.locator(sel),sleep=t=>page.waitForTimeout(t);
 const press=async sel=>mobile?l(sel).tap():l(sel).click();
 const frame=()=>page.frames().find(f=>f.name()==='einstein-trial');
 const scene=async()=>{
   await l('#trialFrame:not([inert])').waitFor();
   await frame().waitForFunction(()=>window.ready);
   assert(await l('#mainMenu').isHidden());
   assert(await l('#assetGate').isHidden());
   assert.equal(await page.evaluate(()=>document.querySelectorAll('iframe').length),1);
 };
 const shot=async name=>{if(has('shots'))await page.screenshot({path:path.join(__dirname,'test','menu-'+width+'-'+name+'.jpg'),quality:91})};
 const music=async (track,on)=>{
   await page.waitForFunction(({track,on})=>{
     const a=document.querySelector('#bgmAudio');
     return a.src.endsWith(track+'.mp3')&&a.paused===!on&&Array.from(document.querySelectorAll('audio')).filter(p=>!p.paused).length===Number(on);
   },{track,on});
 };
 try{
 await page.goto(url);
 await l('#menuTrial').waitFor();
 assert.equal(await l('#menuTrial').innerText(),'探索模式');
 await page.waitForFunction(()=>document.documentElement.classList.contains('cover-ready')&&Object.keys(preparedTracks).length===2);
 await shot('home');
 const layout=await l('#menuModes button').evaluateAll(bs=>bs.map(b=>{
   const {left,right,top,bottom,width,height}=b.getBoundingClientRect();
   return [b.textContent,Math.round(top),Math.round(bottom),left>=0&&right<=innerWidth+.5&&top>=0&&bottom<=innerHeight+1&&height>=44&&b===document.elementFromPoint(left+width/2,top+height/2)];
 }));
 console.log(mode,width,layout);assert(layout.every(row=>row[3]));
 await press('#menuLevels');await press('#menuBack');await press('#menuAuthor');await page.keyboard.press('Escape');
 assert(!requests.some(trialFile));assert.equal(await l('iframe').count(),0);
 await music('aimili',true);
 if(has('fail')){
   delay=true;await press('#menuTrial');await l('#assetCancel').waitFor();await press('#assetCancel');
   assert.equal(await l('iframe').count(),0);
   await music('aimili',true);
   delay=false;fail=true;await press('#menuTrial');await l('#assetRetry').waitFor();await shot('error');
   assert.equal(await l('iframe').count(),0);
   assert.match(await l('#assetStatus').textContent(),/未能载入/);
   fail=false;errors.length=0;
   await press('#assetRetry');
 }else{
   await press('#menuTrial');
 }
 await scene();await music('twin',true);
 console.log('首次进入探索模式，请求了专用资源',new Set(requests.filter(trialFile)).size);
 assert(!requests.some(n=>n.endsWith('/twin.mp3')||n.includes('chai1.mp3')||n.includes('carriage10')));
 assert.equal(requests.some(trialFile),mode!=='offline');
 await shot('room');
 const fp=async s=>mobile?frame().locator(s).tap():frame().locator(s).click();
 async function finish(){
   const move=(Math.PI/2-1.12)*Math.max(350,Math.min(900,height))/(mobile?2.1:1.72);
   const x=width*.29,y=height*.43;
   if(mobile){
     const cdp=await page.context().newCDPSession(page);
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
     await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+move,y}]});
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     await cdp.detach();
   }else{
     await page.mouse.move(x,y);
     await page.mouse.move(x+move,y,{steps:6});
     if(has('lock')){
       await page.mouse.down();await page.mouse.up();
       await frame().waitForFunction(()=>document.pointerLockElement===document.getElementById('view'));
     }
   }
   await page.keyboard.down('w');
   try{await frame().locator('#look').filter({hasText:'密码锁'}).waitFor({timeout:23000})}
   finally{await page.keyboard.up('w')}
   if(!mobile&&has('lock')){await page.mouse.down();await page.mouse.up()}
   else await page.keyboard.press('e');
   await frame().locator('#wheels').waitFor();
   await frame().waitForFunction(()=>!document.pointerLockElement);
   for(const key of '3600')await page.keyboard.press(key);
   await page.keyboard.press('Enter');
   await frame().locator('#finishTrial').waitFor();
   await shot('end');
 }
 if(has('pass')){
   await finish();
   const old=frame();
   await fp('#again');
   if(!old.isDetached())await page.waitForEvent('framedetached',{predicate:f=>f===old,timeout:3000});
   await scene();
   await finish();
   await fp('#finishTrial');await l('#mainMenu').waitFor();
   await music('aimili',true);
   await press('#menuTrial');await scene();
 }
 await fp('#music');await music('twin',false);
 await fp('#backToMenu');
 await l('#mainMenu').waitFor();
 assert.equal(await l('iframe').count(),0);
 assert.equal(await page.evaluate(()=>document.activeElement.id),'menuTrial');
 await music('aimili',false);
 await press('#menuTrial');await scene();await music('twin',false);
 assert.equal(await frame().locator('#music').getAttribute('aria-pressed'),'false');
 await fp('#music');await music('twin',true);
 await fp('#backToMenu');await l('#mainMenu').waitFor();await music('aimili',true);
 const count=requests.filter(trialFile).length;
 if(has('story')){await press('#menuStory');await l('#introOverlay').waitFor()}
 else{await press('#menuLevels');await press('[data-level="1"].menu-choice');await page.waitForFunction(()=>gameState.level===1);}
 await sleep(260);assert.equal(requests.filter(trialFile).length,count);
 assert.deepEqual(errors,[]);
 console.log('菜单、按需进入、返回、声音和原游戏正常');
 }catch(e){
   console.log('失败时状态',requests,await page.evaluate(()=>[document.querySelector('#assetStatus').textContent,document.querySelector('#assetMessage').textContent,document.querySelector('#bgmAudio').src,document.querySelector('#bgmAudio').paused]));
   await shot('debug');throw e;
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

