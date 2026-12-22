
module.exports=async({run,snap,page,sleep,assert,mobile,has})=>{
const l=s=>page.locator(s);
const press=async s=>mobile?l(s).tap():l(s).click();
const tap=async(x,y)=>mobile?page.touchscreen.tap(x,y):page.mouse.click(x,y);
const read=()=>run(()=>window.inspectView());
const key=k=>page.keyboard.press(k);
const close=()=>press('.close');
const aim=async id=>{
 const {items}=await read(),[x,y,z]=items[id];
 const {width:w,height:h}=page.viewportSize();
 assert(x>0&&y>0&&x<w&&y<h&&z<1,id+' 不在视野内 '+[x,y,z]);
 console.log('点按',id,Math.round(x),Math.round(y),await page.evaluate(([x,y])=>document.elementFromPoint(x,y).id,[x,y]));
 await tap(x,y);
};
const {width:w,height:h}=page.viewportSize();
const touch=mobile?await page.context().newCDPSession(page):null;
const send=(type,x,y)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
async function face(yaw,pitch){
 const scale=(mobile?2.1:1.72)/Math.max(350,Math.min(900,h));
 for(let n=0;n<12;n++){
   const pos=await read(),delta=pos.yaw-yaw;
   let u=Math.atan2(Math.sin(delta),Math.cos(delta))/scale,v=(pos.pitch-pitch)/scale;
   if(Math.hypot(u,v)<(mobile?10:4.5))return;
   const size=Math.max(1,Math.abs(u)/(.47*w),Math.abs(v)/(.47*h));
   u/=size;v/=size;
   let x=u<0?w*.72:w*.28,y=v<0?h*.70:h*.30;
   if(mobile){
     if(y>h*.5)x=u<0?w*.79:w*.29;
     await send('touchStart',x,y);
     await send('touchMove',x+u,y+v);
     await send('touchEnd');
   }else{
     // 从工具栏返回场景，第一次移动只定位，再不按键地转向。
     await l('#help').hover();
     await page.mouse.move(x,y);
     await page.mouse.move(x+u,y+v,{steps:3});
   }
   await sleep(110);
 }
 throw Error('转向失败 '+JSON.stringify(await read()));
}
async function focus(id){
 const {eye,anchors}=await read();
 const [x,y,z]=anchors[id].map((a,i)=>a-eye[i]);
 await face(Math.atan2(-x,-z),Math.atan2(y,Math.hypot(x,z)));
}
async function forwardTo(limit){
 if(mobile){
  const {x,y,width,height}=await l('#joy').boundingBox();
  await send('touchStart',x+width/2,y+height*.16);
 }else await page.keyboard.down('w');
 try{
   await page.waitForFunction(limit=>window.inspectView().eye[0]>=limit,limit,{timeout:18000});
 }finally{
   if(mobile)await send('touchEnd');
   else await page.keyboard.up('w');
 }
 await sleep(180);
 console.log('抵达', (await read()).eye.map(x=>x.toFixed(2)));
}
async function interact(id,label){
 await focus(id);
 assert.equal(await l('#look').isVisible(),true,id+' 应可互动');
 assert((await l('#look').textContent()).includes(label), '准星所指应为 '+label);
 if(mobile)await aim(id);
 else{await page.mouse.down();await page.mouse.up()}
}
await snap('start');
if(has('quick'))return;
await press('#journal');assert(!(await l('details').count()));await snap('journal');await close();
await press('#help');await snap('help');await close();
await press('#music');assert.equal(await l('#music').getAttribute('aria-pressed'),'false');
await press('#music');
await page.waitForFunction(()=>window.musicForTest&&!musicForTest.paused&&musicForTest.currentTime>0);
console.log('已播放背景音乐');
if(has('ui'))return;
const spawn=await read();
assert(!await l('#look').isVisible());
await focus('door');
if(mobile)await aim('door');
await key('e');await sleep(240);
assert(!await l('#look').isVisible()&&!await l('dialog').isVisible());
assert.deepEqual((await read()).eye,spawn.eye,'远处不能走近或互动');
if(!mobile){
 const before=await read();
 await page.mouse.down();await page.mouse.up();
 await page.waitForFunction(()=>document.pointerLockElement===document.getElementById('view'));
 await page.mouse.move(w*.45,h*.55);await sleep(120);
 assert(Math.abs((await read()).yaw-before.yaw)>.01,'锁定后应能连续环顾');
 await key('k');await l('dialog.notebook').waitFor();
 await page.waitForFunction(()=>!document.pointerLockElement);
 const reading=await read();
 await page.mouse.move(w*.57,h*.56);await sleep(120);
 assert.equal((await read()).yaw,reading.yaw,'查看手记时视点固定');
 await close();
 await key('Escape');
 await page.mouse.move(w*.35,h*.51);await page.mouse.move(w*.6,h*.35);await sleep(130);
 assert.equal((await read()).yaw,reading.yaw,'释放鼠标后视点固定');
 await page.mouse.down();await page.mouse.up();
 await page.waitForFunction(()=>document.pointerLockElement===document.getElementById('view'));
 await key('h');await l('dialog.settings').waitFor();
 await page.waitForFunction(()=>!document.pointerLockElement);
 await close();
 console.log('无按键环顾、连续转向、弹窗与鼠标释放通过');
}
if(!has('direct')){
 await face(-1.12,-.132);await forwardTo(-4.12);
 await interact('watch','镀金怀表');assert.match(await l('#hint').textContent(),/镀金怀表/);assert(!await l('#leave').isVisible());
 await interact('helmet','钢盔');assert.match(await l('#hint').textContent(),/惯性系/);
 await snap('helmet');await interact('spec','车厢铭牌');await l('dialog.plaque').waitFor();await snap('spec');await close();
 await press('#journal');
 assert.equal(await l('details').count(),2);
 assert(!/30 米/.test(await l('#content').textContent()));
 await press('summary:has-text("视觉测距")');await l('.diagram').waitFor();await snap('ranging');await close();
 await interact('watch','镀金怀表');
await l('#leave').waitFor();await sleep(400);
if(has('shots')&&!mobile){
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('#hint')).opacity==='0'&&getComputedStyle(document.querySelector('#message')).opacity==='0');
  await page.waitForFunction(()=>Math.abs(window.inspectView().tree%60)<14);
}
await snap('glass');
const {eye}=await read();assert.deepEqual(eye,[0,1.62,3]);
await aim('window');assert.match(await l('#message').textContent(),/30 米/);
await sleep(350);
await press('#leave');await sleep(710);
await face(-Math.PI/2,-.055);
await forwardTo(2.64);
await focus('windowPlate');await snap('right');
await interact('windowPlate','窗框铭牌');await l('dialog.plaque').waitFor();
assert.match(await l('#content').textContent(),/6.0 米/);
await snap('windowPlate');await close();
await press('#journal');assert.equal(await l('details').count(),2);
assert.match(await l('#content').textContent(),/30 米/);
assert.match(await l('#content').textContent(),/6.0 米/);await close();
}else{
 await face(-Math.PI/2,-.1);
}
await face(-Math.PI/2,-.091);
await forwardTo(4.03);
await focus('door');await snap('door');
assert.match(await l('#look').textContent(),/密码锁/);
if(mobile)await press('#look');else await key('e');
await l('#wheels').waitFor();await snap('lock');
console.log('首次摸门即显示密码锁');
if(!has('direct')){
 await close();await focus('note');await snap('wall');
 await interact('note','纸条');await l('dialog.paper').waitFor();await snap('paper');await close();
 if(!mobile){await face(-Math.PI/2,-.13);await forwardTo(4.87)}
 await interact('door','密码锁');await l('#wheels').waitFor();
}
for(const n of '2201✓')await press('[data-key="'+n+'"]');
assert.match(await l('#reply').textContent(),/没有动/);
if(mobile)for(const n of '3600✓')await press('[data-key="'+n+'"]');
else{for(const n of '3600')await key(n);await key('Enter')}
if(has('shots')){
 await page.locator('main.solved').waitFor();
 await sleep(1060);
 await snap('passage');
 const swing=await run(()=>window.swing);
 assert(swing.length>0&&Math.max(...swing)<4.1,'门扇打开前应一步后退');
}
await l('#again').waitFor();await snap('end');
await press('#again');
await page.waitForFunction(()=>window.ready&&!document.querySelector('#modal').open);
console.log('通过第一关及重玩',page.viewportSize());
if(mobile)await touch.detach();
assert(!await l('#look').isVisible());
};
