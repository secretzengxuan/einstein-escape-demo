const { chromium } = require(require.resolve("playwright",{paths:[__dirname, require('os').homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node']}));
const {pathToFileURL}=require('url'), path=require('path'),assert=require('assert').strict;
const options=process.argv.slice(2);
const has=x=>options.includes(x);
(async()=>{
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
try{
const mobile=has('touch');
const [width,height]=options.find(x=>x.includes('x')&&/^\d/.test(x))?.split('x').map(Number) || (mobile?[844,390]:[1360,768]);
const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile});
const errors=[];
if(has('single')){
  await page.context().setOffline(true);
  page.on('request',req=>{
    if(!req.url().startsWith('data:')&&req.resourceType()!=='document')errors.push('离线文件有外部请求 '+req.url().slice(0,100));
  });
}
page.on('console',ms=>{if(ms.type()!=='warning'||ms.text().includes('WebGL:'))console.log(ms.type(),ms.text().slice(-850))});
page.on('pageerror',err=>{console.log(err.stack);errors.push(err.message)});
page.setDefaultTimeout(12000);
if(has('gpu')){console.log(await page.evaluate(()=>{let gl=document.createElement('canvas').getContext('webgl2');return gl&&gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}));return}
await page.addInitScript(()=>{
 // 只在本地测试环境读取视点，按投影位置实施真实点按。
 const Audio=window.Audio;
 window.Audio=class extends Audio{constructor(...args){super(...args);window.musicForTest=this}};
 Object.defineProperty(window,'buildWinter',{configurable:true,set(fn){
    this.createOutside=(scene,renderer,model)=>{
      const tick=fn(scene,renderer,model), tree=scene.getObjectByName('timing-pine-0');
      window.testCrossing=()=>[false,true].map(reduced=>[0,1.5,3,4.5,6].map(time=>{
        tick(time,0,reduced);
        return tree.position.x*model.width/(model.width-tree.position.z);
      }));
      return tick;
    };
 },get(){return this.createOutside}});
 Object.defineProperty(window,'buildCoach',{configurable:true,set(fn){
   this.makeCoach=(scene,renderer,camera,model)=>{
     const coach=fn(scene,renderer,camera,model);
     const show=coach.update;
     window.swing=[];
     coach.update=(...args)=>{
       const fraction=args[5];
       if(fraction>0&&fraction<1)window.swing.push(camera.position.x);
       show(...args);
     };
     const anchors=Object.fromEntries(coach.targets.map(([id,_,x,y,z])=>[id,[x,y,z]]));
     window.inspectView=()=>{
       const items=Object.fromEntries(coach.targets.map(([id,_,x,y,z])=>{
         const position=new THREE.Vector3(x,y,z);
         if(id==='note'||id==='windowPlate'){
           const anchor=scene.getObjectByName(id==='note'?'duty-note':'window-sign').getWorldPosition(new THREE.Vector3());
           if(position.distanceTo(anchor)>.025)throw Error(id+'位置不符');
           position.copy(anchor);
         }
         const p=position.project(camera);
         return [id,[(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2,p.z]];
       }));
       return {items,anchors,eye:camera.position.toArray(),pitch:camera.rotation.x,yaw:camera.rotation.y,tree:scene.getObjectByName('timing-pine-0')?.position.x};
     };
     return coach;
   };
 },get(){return this.makeCoach}});
});
await page.goto(pathToFileURL(path.resolve(has('single')?'第十节车厢·第一人称.html':'index.html')).href,{waitUntil:'load'});
const run=fn=>page.evaluate(fn),sleep=t=>page.waitForTimeout(t);
const snap=async id=>{if(!has('shots'))return;await sleep(200);await page.screenshot({path:'test/'+(mobile?width+'-':'')+id+'.jpg',quality:90})};
await page.waitForFunction(()=>window.ready||document.querySelector('#error')?.textContent);
console.log(await run(()=>document.querySelector('#error')?.textContent||window.ready));
assert.deepEqual(await run(()=>window.testCrossing()),Array(2).fill([3,1.5,0,-1.5,-3]));
console.log('树干与窗框交点核对通过');
if(!has('auto'))await snap('start');
if(!errors.length && has('auto'))await require('./verify.cjs')({run,snap,page,sleep,assert,mobile,has});
assert.deepEqual(errors,[]);
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
