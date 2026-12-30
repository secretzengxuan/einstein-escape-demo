/* 探索模式 · 第十至八节车厢、无灯广场与后勤通道。运行状态与主线隔离。 */
(()=>{
'use strict';
const $=s=>document.querySelector(s),view=$('#view'),modal=$('#modal'),content=$('#content');
const pi=Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const model=Object.freeze({length:24,width:3,windowWidth:6,treeDistance:30,period:6,
 get speed(){return this.windowWidth/this.width*this.treeDistance/this.period},
 get lock(){return String(Math.round(this.speed*3.6*100)).padStart(4,'0')}
});
let scene,renderer,camera,coach,winter,targets,ray,intersection,localRay,inverse,sleeper=null;
let eight=null,inEight=false,railTime=2,viewLost=false,away=false;
let field=null,zone='';
let knifeView=null,bagOpen=false,relockAfterPanel=false;
let x=-5.38,z=1.8,yaw=-1.12,pitch=-.132,height=1.58,eye=1.58;
let playTime=2,phase=0,prev,stepDist=0,keys=new Set(),stickX=0,stickY=0;
let watching=false,held=false,origin=null,fade=null,exiting=0,solved=false,muted=false;
let reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const state={inertia:false,ranging:false,tree:false,note:false,plate:false,spec:false,opened:false};
const sound=window.railSound;
const isTouch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>1;
const center={x:0,y:0},pointer=new Map(),weaponButton=$('#useWeapon');
let active=null,activeLabel='',activeLight='',focusBefore=null,pendingNotice="";
// 只保存关卡状态和物件名。重新走进车厢，不恢复动画、临时面板或追兵的倒计时。
const saveKey='einstein-escape.explore.1';
let restoring=false,choosingSave=false,lastSave='',saveDisabled=false;
function saveProgress(){
 if(choosingSave||restoring||saveDisabled||fade||exiting||solved||eight?.state.departing||
    (eight?.state.open&&!eight.state.safe)||eight?.state.caught||sleeper?.state.alarm)return;
 if(!sleeper&&!Object.values(state).some(Boolean))return;
 const current=zone||(inEight?'eight':sleeper?'nine':'ten');
 const snapshot={current,state,train:sleeper?.state,bag:sleeper&&[...sleeper.bag],fresh:sleeper&&[...sleeper.fresh],
   locker:eight&&{trait:eight.state.trait,safe:eight.state.safe},yard:field?.state};
 try{
   const raw=JSON.stringify(snapshot,(_,val)=>val instanceof Set?[...val]:val);
   if(raw!==lastSave){localStorage.setItem(saveKey,raw);lastSave=raw}
 }catch{saveDisabled=true}
}
function forgetProgress(){
 lastSave='';
 try{localStorage.removeItem(saveKey)}catch{saveDisabled=true}
}
function savedRun(){
 try{
   const data=JSON.parse(localStorage.getItem(saveKey));
   if(!data||!['ten','nine','eight','arrival','service'].includes(data.current)||!data.state)return;
   if(data.current!=='ten'){
     const valid=ids=>Array.isArray(ids)&&ids.every(k=>typeof k==='string'&&/^[a-z_]*$/.test(k));
     if(!data.train||![data.bag,data.fresh,data.train.slots,data.train.taken].every(valid)||
        data.train.slots.length!==4||!data.bag.includes('watch'))return;
     if(data.locker&&!data.train.departure||data.current==='eight'&&!data.locker)return;
     if(data.yard&&(!data.locker?.safe||!valid(data.yard.taken)||!valid(data.yard.read)))return;
     if((data.current==='arrival'||data.current==='service')&&!data.yard)return;
     if(data.current==='service'&&!data.yard.seen)return;
   }
   return data;
 }catch{return null}
}
function offerProgress(){
 const data=savedRun();if(!data)return;
 choosingSave=true;
 const name={ten:'第 10 节车厢',nine:'第 9 节车厢',eight:'第 8 节车厢',arrival:'无灯广场',service:'后勤通道'}[data.current];
 showPanel('end settings',head('探索模式 · 上次停留',name)+
   '<div class="actions"><button class="action primary" id="resumeSave">继续探索</button><button class="action" id="newRun">从头开始</button></div>'+
   '<p>从头开始会替换这次探索的进度。</p>');
 $('#newRun').onclick=()=>{forgetProgress();choosingSave=false;closePanel(true)};
 $('#resumeSave').onclick=()=>{
   restoring=true;choosingSave=false;closePanel(true);
   try{
     for(const [k,value] of Object.entries(data.state)){
       if(typeof value==='boolean'||k==='announcement'&&[1,2].includes(value))state[k]=value;
     }
     state.opened=false;
     if(data.train){
       hideTips();enterSleeper();
       const t=sleeper.state;
       for(const key of Object.keys(t))if(Object.hasOwn(data.train,key))t[key]=data.train[key];
       t.taken=new Set(t.taken);
       for(const [set,values] of [[sleeper.bag,data.bag],[sleeper.fresh,data.fresh]]){
         set.clear();values.forEach(id=>set.add(id));
       }
       sleeper.updateMarker();
       if(data.locker){
         const departure=t.departure;finishSleeper();t.departure=departure;
         eight.state.trait=data.locker.trait;
         if(data.locker.safe){
           Object.assign(eight.state,{safe:true,open:true,heard:true,phase:7,speed:0,unlockTime:2});
           sound.setSpeed(0);sound.setWindow(true);
         }
         if(data.yard){
           createOutdoorState();
           const y=field.state;
           for(const key of [...Object.keys(y),'lastLens','arrived','negotiated']){
             if(Object.hasOwn(data.yard,key))y[key]=data.yard[key];
           }
           y.taken=new Set(y.taken);y.read=new Set(y.read);y.debated=false;
           if(data.current==='arrival'||data.current==='service'){
             travel(data.current,'train');
           }
         }
         if(data.current==='nine')enterCar(false);
       }
     }
     speak('',0);toast('继续探索 · '+name);
   }finally{restoring=false}
 };
}
function backToMenu(){
 saveProgress();
 sound.stop();
 if(document.pointerLockElement===view)document.exitPointerLock();
 tellMenu('back');
}
function confirmMenu(){
 if(fade||solved||modal.open||inEight&&eight.state.departing)return;
 showPanel('settings menu-question',head('MENÜ','返回主菜单？')+
   '<div class="actions"><button class="action primary" id="stayHere">继续探索</button><button class="action" id="confirmMenu">返回主菜单</button></div>');
 $('#stayHere').onclick=()=>closePanel();
 $('#confirmMenu').onclick=backToMenu;
 $('#stayHere').focus({preventScroll:true});
}
function setCoach(next){
 coach=next;
 targets=coach.targets.map(([id,label,x,y,z,w,h,d,parent,enabled])=>{
   if(parent&&enabled)inspectObject.register(id,parent);
   const volume=new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(x,y,z),new THREE.Vector3(w,h,d));
   return {id,label,volume,parent,enabled};
 });
}
function init(){
 const T=THREE;
 renderer=new T.WebGLRenderer({canvas:view,antialias:true,powerPreference:'high-performance',alpha:false});
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFShadowMap;
 scene=new T.Scene();camera=new T.PerspectiveCamera(68,1,.018,1200);
 scene.add(camera);
 ray=new T.Raycaster();intersection=new T.Vector3();
 localRay=new T.Ray();inverse=new T.Matrix4();
 if(window.inspectObject){
   inspectObject.clock=()=>playTime;
   inspectObject.reduced=()=>reduce;
 }
 setCoach(buildCoach(scene,renderer,camera,model));
 winter=buildWinter(scene,renderer,model);
 resize();
 const g=document.createElement('canvas');g.width=g.height=176;
 const c=g.getContext('2d'),img=c.createImageData(176,176);
 for(let i=0;i<img.data.length;i+=4){const a=Math.random()*255;img.data.set([a,a,a,255],i)}
 c.putImageData(img,0,0);$('#grain').style.backgroundImage='url('+g.toDataURL()+')';
 $('#expand').hidden=!document.documentElement.requestFullscreen;
 if(isTouch){
   $('#bag kbd').hidden=true;
   $('#controls').innerHTML='<span>摇杆移动</span><span>滑动环顾</span><span>轻触观察</span>';
   $('#joy').hidden=false;
 }
 if(inTrial){
   muted=true;
   $('#backToMenu').hidden=false;
   $('#backToMenu').onclick=confirmMenu;
   window.addEventListener('message',e=>{
     if(e.source!==parent || (hostOrigin!=='*'&&e.origin!==hostOrigin) ||
        e.data?.game!=='einstein-trial' || e.data.action!=='activate')return;
     muted=!e.data.enabled;
     $('#music').setAttribute('aria-pressed',String(!muted));
     sound.setEnabled(!muted);
     if(!modal.open)view.focus({preventScroll:true});
   });
 }
 bind();
 speak('我醒了……头很痛。\n车厢门上了锁。我得离开这里。',6500);
 offerProgress();
 setInterval(saveProgress,3000);
 window.addEventListener('pagehide',saveProgress);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)saveProgress()});
 frame(performance.now());
 $('#loading').hidden=true;
 window.ready=true;
 tellMenu('ready');
}
function resize(){
 eight?.pause();
 const a=innerWidth/innerHeight;
 camera.aspect=a;
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,isTouch?1.6:1.8,Math.sqrt(2850000/(innerWidth*innerHeight))));
 renderer.setSize(innerWidth,innerHeight,false);
 fieldOfView();
}
function fieldOfView(){
 // 在车窗对面保持完整的六米净口，横竖屏只改变取景范围。
 const a=camera.aspect;
 const fov=watching?2*Math.atan(Math.max(.528,1.146/a))*180/pi:clamp(68+12*(1.6-a),64,83);
 if(camera.fov!==fov) camera.fov=fov;
 camera.clearViewOffset();
 if(held&&a>1.1)camera.setViewOffset(innerWidth,innerHeight,0,innerHeight*.054,innerWidth,innerHeight);
 camera.updateProjectionMatrix();
}
function hideTips(){$('#controls').style.opacity='0';$('#game').classList.add('playing')}
let speakTimer,toastTimer;
function speak(text,duration=6200){
 clearTimeout(speakTimer);
 const el=$('#hint');el.textContent=text;el.style.opacity=1;
 speakTimer=setTimeout(()=>el.style.opacity=0,duration)
}
function toast(text){
 clearTimeout(toastTimer);const el=$('#message');
 el.hidden=false;el.textContent=text;el.style.opacity=1;
 toastTimer=setTimeout(()=>el.style.opacity=0,3100);
}
function remember(text){
 $('#journal i').hidden=false;
 // 读纸条和铭牌不限时，把新知识提醒留到放下物件时。
 queueMicrotask(()=>{
   if(modal.open)pendingNotice=text;
   else toast(text);
 });
}
function stopMoving(){
 resetCursor();
 keys.clear();stickX=stickY=0;pointer.clear();$('#joy i').style.transform='';stepDist=0;
}
function discovery(key,title,notice){
 if(state[key])return false;
 state[key]=true;
 remember(notice||'获得了「'+title+'」知识');
 return true;
}
// 以射线实际落点计算水平距离，低处的怀表也能拿到，斜看长窗时无法隔空开窗。
const reach=1.5;
// 拉开抽屉或俯身检查后仍然能自由转头。迈步便起身，不另开拾取界面。
const closeViews={
 guard:[-2.31,1.07,1.26,-2.04,.96,.664],
 fallen:[-2.31,1.07,1.26,-2.04,.908,.726],
 coat:[2.03,.944,1.31,2.03,.883,.422],
 cabinet:[3.84,1.32,1.84,3.84,.578,.735],
 drawer0:[3.84,1.425,1.39,3.84,.727,.917],
 drawer1:[3.84,1.019,1.39,3.84,.321,.917],
 crate:[1.14,1.54,-2.72,1.24,.535,-3.54],
 hook:[-6.24,1.53,-.88,-7.1,1.42,-.88],
 debris:[-5.87,.86,-2.28,-6.43,.135,-2.38],
 bike:[-1.42,1.21,-2.28,-1.81,.815,-3.21],
 refuse:[-1.21,.95,1.34,-1.98,.12,1.22],
 workers:[1.19,1.04,-1.31,2.59,.45,-1.22]
};
let leaning=null;
function study(site){
 if($('#message').textContent==='按 B 键打开背包')$('#message').hidden=true;
 const [a,h,b,tx,ty,tz]=closeViews[site];
 // 从室外设施侧后方检查时留在原地，避免穿过车身、箱子或墙。
 const stay=zone&&(Math.hypot(a-x,b-z)>1.65||coach.solid((x+a)/2,(z+b)/2));
 const X=stay?x:a,Z=stay?z:b;
 const Yaw=Math.atan2(X-tx,Z-tz),Pitch=Math.atan2(ty-h,Math.hypot(tx-X,tz-Z));
 const startX=x,startZ=z,startY=height,startYaw=yaw,startPitch=pitch;
 let elapsed=0;
 leaning=dt=>{
   elapsed+=dt;
   const t=reduce?1:Math.min(1,elapsed/.36),u=t*t*(3-2*t);
   x=startX+(X-startX)*u;z=startZ+(Z-startZ)*u;
   height=eye=startY+(h-startY)*u;
   yaw=startYaw+angle(Yaw-startYaw)*u;pitch=startPitch+(Pitch-startPitch)*u;
   if(t===1)leaning=null;
 };
}
function stand(){leaning=null;eye=1.58}
const touchCenter=new THREE.Vector3();
const skyTarget={id:'snow',label:'伸手接雪'};
function aimAt(u,touch=false){
 ray.setFromCamera(u,camera);
 let hit=null,nearest=Infinity,prop=null,closest=Infinity,nearTap=null,offset=Infinity;
 for(const o of targets){
    if(watching&&o.id!=='window')continue;
    if(o.enabled&&(!o.enabled()||(zone&&!field.canSee(o.id))))continue;
    if(o.parent)o.parent.updateWorldMatrix(true,false);
    const sight=o.parent?localRay.copy(ray.ray).applyMatrix4(inverse.copy(o.parent.matrixWorld).invert()):ray.ray;
    const point=sight.intersectBox(o.volume,intersection);
    const limit=zone?1.9:reach;
    if(!point){
      // 小件在触屏上至少有 44 像素的点击范围。精确命中仍优先。
      if(touch&&o.enabled){
        o.volume.getCenter(touchCenter);
        if(o.parent)touchCenter.applyMatrix4(o.parent.matrixWorld);
        if(Math.hypot(touchCenter.x-x,touchCenter.z-z)>limit)continue;
        touchCenter.project(camera);
        if(Math.abs(touchCenter.z)>1)continue;
        const dx=(touchCenter.x-u.x)*innerWidth/2,dy=(touchCenter.y-u.y)*innerHeight/2;
        const delta=dx*dx+dy*dy;
        if(Math.max(Math.abs(dx),Math.abs(dy))<=22&&delta<offset){nearTap=o;offset=delta}
      }
      continue;
    }
    if(o.parent)point.applyMatrix4(o.parent.matrixWorld);
    const d=point.distanceToSquared(camera.position);
    const close=watching||Math.hypot(point.x-x,point.z-z)<=limit;
    if(o.enabled){
      if(close&&d<closest){prop=o;closest=d}
    }else if(d<nearest){nearest=d;hit=close?o:null}
 }
 // 大范围的容器只负责检查。命中可见实物时，只拾取这一件。
 return prop||nearTap||(hit?.id?hit:zone&&ray.ray.direction.y>.7?skyTarget:null);
}
const atScreen=(clientX,clientY)=>aimAt(tryOnGlasses.toScene(clientX,clientY),true);
let cursor=null,mousePaused=false;
const pauseHint='鼠标已释放 · 点击画面继续环顾';
const locked=()=>document.pointerLockElement===view;
function resetCursor(){
 cursor=null;view.classList.remove('hot');
}
function pauseMouse(){
 resetCursor();
 if(locked())document.exitPointerLock();
 if(!mousePaused)toast(pauseHint);
 mousePaused=true;
}
function resumeMouse(){
 if(mousePaused&&$('#message').textContent===pauseHint)$('#message').hidden=true;
 mousePaused=false;
 resetCursor();
 view.focus({preventScroll:true});
}
function lockMouse(){
 resumeMouse();
 if(!view.requestPointerLock||locked())return;
 // 浏览器拒绝锁定时仍能直接移动鼠标转向。
 try{view.requestPointerLock()?.catch(()=>{})}catch{}
}
// 只端详已经露出的实物。照常按 E 拾取，端详本身不改变容器和背包。
function examineNearby(){
 if(!free()||leaning||!sleeper)return;
 const hit=aimAt(center);
 if(!hit?.enabled)return;
 const info=sleeper.previewInfo(hit.id);
 if(!info)return;
 const relock=locked();
 stopMoving();eight?.pause();
 inspectObject(hit.id,{...info,onClose(){
   stopMoving();eight?.pause();view.focus({preventScroll:true});
   if(relock&&free())lockMouse();
 }});
 if(relock)document.exitPointerLock();
}
function syncFocus(){
 const o=free()&&!leaning?aimAt(center):null;
 if(cursor&&watching){
   view.classList.toggle('hot',!modal.open&&!fade&&!!atScreen(cursor.x,cursor.y));
 }
 const light=zone?field.state.lit:inEight?eight.focusState():'';
 // 持刀看向活着的看守时，保留准星和原有操作，不显示目标动作。
 const quiet=o?.id==='guard' && !sleeper.state.dead && sleeper.armed()==='knife';
 const next=quiet?'':o&&(zone?field.label(o):sleeper?.pickupLabel(o.id));
 if(active===o&&activeLight===light&&activeLabel===next)return;
 activeLabel=next;
 activeLight=light;
 active=o;
 const preview=!!(o?.enabled&&sleeper?.previewInfo(o.id));
 $('#inspectNearby').hidden=!preview;
 $('#aim').classList.toggle('can-inspect',preview);
 $('#look').hidden=!o;$('#aim').classList.toggle('active',!!o);
 $('#game').classList.toggle('reading-sign',o?.id==='windowPlate'||o?.id==='spec'||o?.id==='number'||o?.id==='circuit'||o?.id==='buzzer');
 let label=o?.id==='guard'&&sleeper?.state.dead?'已死的士兵':o?.label;
 if(quiet)label='';
 else if(next)label=next;
 if(eight&&o?.id==='door')label=inEight?(eight.state.safe?'车厢门（半开）':'车厢门'):'返回第八节';
 if(inEight&&o?.id==='rear'&&eight.state.searching&&!eight.state.safe)label='来时的门';
 if(inEight&&o?.id==='wardrobe'&&eight.state.open&&!eight.state.safe)label=light==='unlocking'?'':'躲进军衣柜';
 $('#aim').classList.toggle('key-turn',inEight&&light==='unlocking');
 const prompt=label?(isTouch?'':'<kbd>E</kbd>')+label:'';
 if(!prompt)$('#look').hidden=true;
 if($('#look').innerHTML!==prompt)$('#look').innerHTML=prompt;
}
const free=()=>!(inEight&&eight.state.departing)&&!modal.open&&!inspectObject.isOpen()&&!watching&&!fade&&!solved;
function turn(dx,dy){
 if(!free()||leaning)return;
 const scale=(isTouch?2.1:1.72)/Math.max(350,Math.min(900,innerHeight));
 yaw-=dx*scale;pitch=clamp(pitch-dy*scale,-1.41,1.33);
}
function walk(dt){
 if(!free())return 0;
 const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b));
 yaw+=axis('ArrowLeft','ArrowRight')*dt*1.52;
 pitch=clamp(pitch+axis('ArrowUp','ArrowDown')*dt*1.08,-1.41,1.33);
 const h=stickX+axis('KeyD','KeyA'),f=-stickY+axis('KeyW','KeyS');
 const amount=Math.hypot(h,f);if(!amount)return 0;
 stand();
 const speed=dt*(keys.has('ShiftLeft')?2.32:1.63)/Math.max(1,amount);
 const nx=clamp(x+(h*Math.cos(yaw)-f*Math.sin(yaw))*speed,zone?-8:sleeper?-4.14:-5.635,zone?8:5.006);
 const nz=clamp(z-(h*Math.sin(yaw)+f*Math.cos(yaw))*speed,zone?-6:.439,zone?6:2.82);
 // 在长凳边保留身体宽度，贴边时允许沿另一轴滑动。
 const solid=zone?(a,b)=>coach.solid(a,b)||field.blocked(x,a):inEight?(a,b)=>eight.solid(a,b)||coach.blocksExit(a,b,x,z):sleeper?(a,b)=>
   (a>-3.97&&a<-1.14&&b<1.25)||(a>1.33&&a<2.88&&b<.79)||
   (a>2.95&&b<.66)||(b>2.29&&(Math.abs(a-.55)<1.28||Math.abs(a-3.75)<.61||Math.abs(a+3.25)<.61)):
   (a,b)=>(a<-3.24&&b<.805)||(b>2.292&&(Math.abs(a-3.62)<1.264||Math.abs(a+3.23)<1.264));
 const oldX=x,oldZ=z;
 if(!solid(nx,z))x=nx;if(!solid(x,nz))z=nz;
 return Math.hypot(x-oldX,z-oldZ);
}
function step(d){
 if(!d)return;
 phase+=d*5.6;stepDist+=d;
 if(stepDist>.67){
   stepDist%=.67;
   if(zone&&coach.footstep)coach.footstep(x,z,yaw,sound);else sound.step();
 }
}
function angle(d){return Math.atan2(Math.sin(d),Math.cos(d))}
function choose(hit){
 if(!hit||!free()||leaning)return;
 hideTips();stopMoving();view.focus({preventScroll:true});inspect(hit.id);
}
function useWeapon(hit=aimAt(center)){
 if(!free()||leaning||!sleeper?.armed())return;
 const id=hit?.id;
 sleeper.useWeapon(id);
 // 观察依旧只翻内袋，只有明确的武器操作才挥刀。
 if(!modal.open){
   knifeView?.swing();
   if(!id)sound.cue('swing');
 }
}
function displayWeapon(dt,walking){
 const drawn=free()&&sleeper.armed()==='knife'&&!(inEight&&eight.state.open&&eight.state.unlockTime<.92);
 if(drawn&&!knifeView)knifeView=buildKnifeView(camera);
 knifeView?.update(dt,drawn,sleeper.state.dead,walking,reduce);
 if(isTouch&&weaponButton.hidden===drawn)weaponButton.hidden=!drawn;
}
function frame(now){
 let delta=prev==null?0:(now-prev)/1000,dt=Math.min(.072,delta);
 prev=now;
 if(!document.hidden&&!viewLost&&!(inEight&&away)){
   if(inEight&&!fade&&eight.tick(now,free()))delta=dt=0;
   playTime+=delta;
   railTime+=delta*(eight?.state.speed??1);
   if(leaning&&free())leaning(dt);
   const d=walk(dt);
   const walking=d>0;
   step(d);
   height+=((walking&&!reduce?eye+.021*Math.sin(phase*2)-.008:eye)-height)*(1-Math.exp(-dt*17));
   if(fade)fade(dt);
   if(exiting && !modal.open)escapeScene(dt);
   camera.position.set(x,watching?1.62:height,z);
   camera.rotation.set(pitch,yaw,walking&&!reduce?.006*Math.sin(phase):0,'YXZ');
   if(inEight)eight.cameraView(camera,reduce);
   camera.updateMatrixWorld(true);
   if(zone)coach.update(playTime,dt,reduce,walking,free());
   else{
     winter(railTime,dt,reduce,playTime);
     coach.update(playTime,dt,reduce,held,state.opened,eight&&!inEight?.36:Math.min(1,exiting/1.18));
   }
   syncFocus();
   if(sleeper)displayWeapon(dt,walking);
   renderer.render(scene,camera);
   if(tryOnGlasses.active()){
     if(inEight&&eight.state.hidden)tryOnGlasses.clear();
     else tryOnGlasses.draw(view);
   }
 }
 requestAnimationFrame(frame);
}



// 手持怀表与开窗都回到同一视线。移动中的自由视角不能当作测量基准。
function transition(next,covered=false){
 stand();stopMoving();
 const veil=$('#veil');
 let t=covered ? .5 : 0,done=false;
 fade=dt=>{
   t=Math.min(1,t+dt/(reduce?.08:.51));
   if(t>=.5&&!done){next();done=true}
   veil.style.opacity=Math.sin(t*pi);
   if(t>=1){fade=null;view.focus({preventScroll:true});saveProgress()}
 };
}
function observe(useWatch){
 if(watching||fade)return;
 if(document.pointerLockElement===view)document.exitPointerLock();
 origin={x,z,yaw,pitch};
 transition(()=>{
   watching=true;held=useWatch;
   x=0;z=model.width;pitch=yaw=0;
   coach.held(held);fieldOfView();
   $('#inspectWatch').hidden=!held||!window.inspectObject?.has('watch');
   $('#leave').hidden=false;$('#aim').hidden=true;$('#joy').hidden=true;
   $('#controls').style.opacity=0;
   if(held){sound.cue('watch');speak('秒针在走。',2200)}
   else lookOutside();
   $('#game').classList.add('observing');
 });
}
function leaveWindow(){
 if(!watching||fade||modal.open)return;
 transition(()=>{
   watching=held=false;coach.held(false);
   ({x,z,yaw,pitch}=origin);origin=null;fieldOfView();
   $('#inspectWatch').hidden=true;
   $('#leave').hidden=true;$('#aim').hidden=false;$('#joy').hidden=!isTouch;
   $('#game').classList.remove('observing');
   speak('',0);
 });
}
function lookOutside(){
 if(!state.inertia){
   speak('雪花斜掠过玻璃。我伸出手比了一下，又停住了。\n我还不知道这列车开得稳不稳。');return;
 }
 state.opened=!state.opened;
 sound.setWindow(state.opened);sound.cue('glass');
 if(!state.opened){speak('我关上了窗户。',2000);return}
 if(!state.tree){
   state.tree=true;
   remember('物理经验　·　约 30 米');
   speak('我眯起眼，伸出手臂比了一下。\n树高和视角在记忆里对上了。差不多 30 米。',6000);
 }else speak('风灌了进来。那排树离我约 30 米。',3200);
}
function knock(where){
 if(sleeper||modal.open||fade||solved||leaning)return;
 ray.setFromCamera(where,camera);
 const cue=coach.knock(ray,watching?Infinity:reach,state.opened);
 if(cue)sound.cue(cue);
}
function inspect(id){
 if(zone){
   field.inspect(id);return;
 }
 if(inEight){eight.inspect(id);return}
 if(eight&&id==='door'){
   sound.cue('open');moveCar(true);return;
 }
 if(sleeper){sleeper.inspect(id);return}
 // 看过窗宽信息、观察车窗或举表计时，就可以回想测距原理。树距仍须靠物理经验判断。
 if(id==='window'||id==='spec'||id==='windowPlate'||(id==='watch'&&state.inertia)){
   discovery('ranging','视觉测距');
 }
 switch(id){
 case 'window':
   if(!state.inertia)lookOutside();else observe(false);
   break;
 case 'helmet':
   sound.cue('metal');coach.push(playTime);
   if(state.inertia){speak('我拨了拨钢盔。它绕着原来的位置来回摆动。');break}
   discovery('inertia','参考系');
   speak('我拨动钢盔前，皮带一直垂直向下。列车似乎在匀速直行。\n我可以把车厢近似看作惯性系。',7800);
   break;
 case 'spec':
   state.spec=true;
   showPanel('plaque',plateHTML('车厢铭牌','DEUTSCHE REICHSBAHN',[
      ['DR  ·  三等车厢','1937'],
      ['LÄNGE　全长','24.0 米'],
      ['INNENBREITE　内宽','3.0 米'],
      ['FENSTER　车窗','全长的 1/4']
   ]));break;
 case 'windowPlate':
   state.plate=true;
   showPanel('plaque',plateHTML('窗框铭牌','D R   ·   F E N S T E R',[
     ['标准豪华客窗','1937'],
     ['BREITE　窗宽','6.0 米'],
     ['制造','慕尼黑皇家玻璃厂']
   ])+'<p class="thought">我背靠对面的车壁时，离窗正好 3 米。</p>');break;
 case 'watch':
   if(!state.inertia){sound.cue('watch');speak('一块镀金怀表。还在走。');break}
   observe(true);break;
 case 'number':
   speak('黄铜牌上刻着「№ 10」。\n德国铁路，三等车厢。1937 年制造。');break;
 case 'note':
   discovery('note','速度与位移');
   sound.cue('paper');showPanel('paper',
    '<div class="stationery"><small>DIENSTVERMERK　 /　 1940</small><h2>门锁密码备忘</h2>'+
    '<p>Scheiße！列车那帮蠢货总忘密码，老子干脆设成列车速度。反正这破车每天跑一样快。</p>'+
    '<div class="signature">—— 值班中士，1940</div></div>');break;
 case 'door':
   sound.cue('lock');
   openLock();
   break;
 }
}
function plateHTML(title,kind,lines){
 sound.cue('metal');
 return '<div class="engraving"><small>'+kind+'</small><h2>'+title+'</h2><dl>'+
   lines.map(([a,b])=>'<div><dt>'+a+'</dt><dd>'+b+'</dd></div>').join('')+'</dl></div>';
}
const diagram='<svg class="diagram" role="img" aria-label="眼睛、窗框两端和同一树干的两个位置构成相似三角形" viewBox="0 0 380 186">'+
 '<path d="M48 28H332L190 164Z" fill="#c3985212" stroke="#c59854"/>'+
 '<path d="M190 28V164" stroke="#866942" stroke-dasharray="4 4"/>'+
 '<path d="M149 125H231L190 164Z" stroke="#eac482" fill="#bd935b44"/>'+
 '<path d="M149 120v10m82-10v10" stroke="#f8eddb" stroke-width="2"/>'+
 '<g fill="currentColor"><circle cx="190" cy="164" r="3"/><circle cx="48" cy="28" r="3"/><circle cx="332" cy="28" r="3"/></g>'+
 '<path d="M132 17H70l6 -4m-6 4l6 4M309 17H245" stroke="#dec28f" fill="none"/>'+
 '<g text-anchor="middle" fill="#edd1a1" font-size="16"><text x="190" y="18">Δx</text><text x="41" y="18">终点</text><text x="338" y="18">起点</text>'+
 '<text x="190" y="116">窗框</text><text x="190" y="183">眼</text><text x="107" y="142">眼到窗</text><text x="300" y="103">眼到树</text></g></svg>';
const head=(a,b)=>'<small class="eyebrow">'+a+'</small><h2>'+b+'</h2>';
function journal(){
 if(fade||solved||inEight&&eight.state.departing)return;
 $('#journal i').hidden=true;sound.cue('paper');
 const entries=[],extra=(eight?.notes()||'')+(sleeper?.notes()||'')+(field?.notes()||'');
 if(state.inertia)entries.push(['参考系','<p>车窗相对我静止，树却在向后退。判断运动，总要先选定一个参照物。</p><p>列车匀速直行时，我可以把车厢看作惯性系。以车厢为参考系，树后退的速度大小等于列车的地面速度。</p>']);
 if(state.note)entries.push(['速度与位移','<p>匀速直线运动中，物体在相等的时间内通过相等的距离。</p><p class="formula">v = Δx / Δt</p><p>位移用米，时间用秒，得到的速度单位是米每秒。</p><p class="formula">1 m/s = 3.6 km/h</p>']);
 if(state.ranging)entries.push(['视觉测距','<p>我站定不动，看同一棵树从右窗框移到左窗框。两条视线与窗宽、树的位移构成两个相似三角形。</p>'+diagram+
   '<div class="formula proportion" role="math" aria-label="窗宽除以 Δx 等于眼到窗的距离除以眼到树的距离">'+
   '<span><span>窗宽</span><span>Δx</span></span> = <span><span>眼到窗的距离</span><span>眼到树的距离</span></span></div>'+
   '<p>Δx 是这段时间里，树相对车厢移动的距离。</p>']);
 let marks=[];
 if(state.spec)marks.push('全长 24.0 米，车窗占全长的四分之一。');
 if(state.plate)marks.push('窗宽 6.0 米，我退到对面时距窗 3 米。');
 if(state.tree)marks.push('那排树离我约 30 米。');
 const list=entries.map(([title,body])=>'<details><summary>'+title+'</summary>'+body+'</details>').join('');
 showPanel('notebook',head('PHYSIK　 /　 1940','知识手记')+(eight?.memory()||'')+
   '<div class="experience"><b>物理经验</b><p>我量过的长度、见过的角度，都还记在这里。</p></div>'+
   extra+
   (list?'<div class="smalltitle">力　学</div>'+list:extra?'':'<p class="empty">这一页还是空的。</p>')+
   (marks.length?'<div class="observations"><b>观察记录</b>'+marks.map(line=>'<p>'+line+'</p>').join('')+'</div>':''));
 eight?.bindMemory();
 for(const d of content.querySelectorAll('details'))d.ontoggle=()=>{
   if(!d.open)return;
   for(const o of content.querySelectorAll('details'))if(o!==d)o.open=false;
   // 整条知识在可见范围内时保持原来的阅读位置。
   const box=d.getBoundingClientRect(),panel=content.getBoundingClientRect();
   if(box.bottom>panel.bottom-8||box.top<panel.top+8)d.scrollIntoView({block:'start'});
 };
}
function showPanel(kind,html){
 if(fade||solved&&!kind.startsWith('end'))return;
 eight?.pause();
 sleeper?.onPanelChange();
 if(!modal.open){
   focusBefore=document.activeElement;
   relockAfterPanel=!!sleeper&&locked();
 }
 stopMoving();if(document.pointerLockElement===view)document.exitPointerLock();
 modal.className=kind;content.innerHTML=html;
 const required=modal.classList.contains('end');
 $('.close').hidden=required;
 modal.setAttribute('aria-label',content.querySelector('h2')?.textContent||'查看');
 if(!modal.open)modal.showModal();
 content.scrollTop=modal.scrollTop=0;
 if(kind!=='lock'){
   const target=required?(content.querySelector('[data-default]')||content.querySelector('button:not(:disabled)')):$('.close');
   target?.focus({preventScroll:true});
 }
 if(kind==='lock')$('#wheels').focus({preventScroll:true});
}
function closePanel(confirmed=false){
 if(!modal.open||solved||(modal.classList.contains('end')&&confirmed!==true))return;
 sleeper?.onPanelChange();modal.close();
 resetCursor();
 if(pendingNotice){toast(pendingNotice);pendingNotice=''}
 const target=focusBefore?.offsetParent?focusBefore:view;
 target.focus({preventScroll:true});focusBefore=null;
 bagOpen=false;
 if(relockAfterPanel&&free())lockMouse();
 relockAfterPanel=false;
}
function settings(){
 if(fade||solved||inEight&&eight.state.departing)return;
 const controls=isTouch?'左下摇杆移动，滑动环顾。靠近后轻触物件，或对准后轻触名称。':'用 W、A、S、D 走动，移动鼠标或按方向键环顾。对准后按 E，空手时也可单击左键观察。';
 const pickupHelp=isTouch?'打开容器后，轻触想拿的物件。对准后可端详实物。':'打开容器后，对准物件按 E 拾取，按 R 端详。';
 showPanel('settings',head(zone?'NACHT    /    IV':inEight?'WAGEN    /    08':sleeper?'WAGEN    /    09':'WAGEN    /    10','操作与设置')+
   '<p>'+controls+(sleeper?pickupHelp:'')+'</p>'+
   (zone?'<p>手里的灯跟随视线。'+(isTouch?'轻触空白处收灯。':'按 L 切换手里的灯，或点空白处收灯。')+'</p>':'')+
   (inEight&&eight.state.open?'<p>'+(isTouch?'柜内可左右滑动探看，点右上角暂停。':'柜内可用鼠标或方向键探看，按 F 贴门听，空格压低呼吸，P 暂停。')+'</p>':'')+
   (sleeper?'<p>'+(isTouch?'在背包的武器栏里装备或收起武器。对准后轻触右下角的用刀按钮。':'按 <kbd>B</kbd> 开关背包。<kbd>1</kbd> 至 <kbd>4</kbd> 切换武器，再按当前编号收起。持刀时用左键出刀。')+'在武器详情中选择编号可调换快捷格。</p>':'<p>观察车窗时，轻点开关窗，划过玻璃可以擦开水雾。'+(isTouch?'长按敲击近处的物件。':'按 <kbd>F</kbd> 或右键敲击近处的物件。')+'</p>')+
   (isTouch?'':'<p>点击空白处可连续转向。按 <kbd>Esc</kbd> 释放鼠标，点击画面继续环顾。</p><p><kbd>K</kbd> 知识手记　<kbd>M</kbd> 声音　<kbd>H</kbd> 设置</p>')+
   '<div class="opts"><label><input id="reduced" type="checkbox" '+(reduce?'checked':'')+'> 减少动态效果</label></div>'+
   '<small class="credit">爱因斯坦逃脱　 ·　 探索模式　 /　 secret</small>');
 $('#reduced').onchange=e=>{reduce=e.target.checked};
}


let digits='';
function openLock(){
 digits='';
 const buttons='123456789←0✓'.split('').map(c=>'<button data-key="'+c+'" aria-label="'+(c==='←'?'退格':c==='✓'?'开锁':c)+'">'+c+'</button>').join('');
 showPanel('lock','<div class="lockhead">'+head(sleeper?'DR　 ·　 WAGEN   09':'DR　 ·　 WAGEN   10','车厢密码锁')+
   '<div id="wheels" aria-label="四位密码" aria-live="polite" tabindex="-1"></div>'+
   '<p id="reply" role="status"></p></div><div id="pad">'+buttons+'</div>');
 for(const b of content.querySelectorAll('#pad button'))b.onclick=()=>keypad(b.dataset.key);
 updateDigits();
}
function updateDigits(msg=''){
 $('#wheels').innerHTML=Array.from({length:4},(_,i)=>
   '<span class="'+(i===digits.length?'current':'')+'">'+(digits[i]??'–')+'</span>').join('');
 $('#reply').textContent=msg;
}
function keypad(key){
 if(solved)return;
 if(key==='✓'){
   if(digits.length!==4){updateDigits('还差 '+(4-digits.length)+' 位');return}
   if(digits!==(sleeper?sleeper.code:model.lock)){
     sound.cue('error');digits='';updateDigits('锁舌没有动。');return;
   }
   sound.cue('open');solved=true;stand();stopMoving();$('.close').hidden=true;
   updateDigits('锁舌弹开了。');modal.classList.add('unlocked');
   setTimeout(()=>{
     modal.close();$('#game').classList.add('solved');$('#aim').hidden=true;
     $('#look').hidden=$('#joy').hidden=true;hideTips();speak('',0);
     // 拉门前稍向后让出门扇的回转空间，贴门开锁也不会穿过门板。
     x=4.02;z=1.53;yaw=-pi/2;pitch=-.109;
     if(sleeper&&!sleeper.state.position){
       sleeper.state.alarm=true;sound.cue('buzzer');
       if(!sleeper.state.dead){
         $('#game').classList.add('alarm');
         setTimeout(captured,1190);
         return;
       }
     }
     exiting=.001;
   },790);
   return;
 }
 sound.cue('click');
 if(key==='←')digits=digits.slice(0,-1);
 else if(key==='clear')digits='';
 else if(digits.length<4)digits+=key;
 updateDigits();
}
function escapeScene(dt){
 exiting+=dt;
 if(exiting>1.18 && !reduce){
   const k=clamp((exiting-1.18)/1.63,0,1);
   yaw+=angle(-pi/2-yaw)*(1-Math.exp(-dt*4));
   pitch+=(-.06-pitch)*(1-Math.exp(-dt*4));
   z+=(1.55-z)*(1-Math.exp(-dt*4.36));
   x+=(5.86-x)*(1-Math.exp(-dt*k*3.4));
 }
 $('#veil').style.opacity=clamp((exiting-1.72)/.84,0,1);
 if(exiting>2.7){
   exiting=0;sound.cue('lock');
   if(!sleeper)enterSleeper();
   else finishSleeper();
 }
}
// 换车保留摄像机、手持武器和雪景。第九、八节只保留状态，离开的车体释放显存。
function unloadCoach(){
 tryOnGlasses.clear();
 coach.dispose?.();
 const outside=scene.getObjectByName('winter');
 scene.remove(outside,camera);
 const resources=new Set([scene.environment]);
 scene.traverse(node=>{
   if(node.geometry)resources.add(node.geometry);
   if(node.isInstancedMesh)resources.add(node);
   const materials=Array.isArray(node.material)?node.material:[node.material];
   for(const material of materials)if(material){
     resources.add(material);
     for(const value of Object.values(material))if(value?.isTexture)resources.add(value);
   }
 });
 for(const resource of resources)resource?.dispose();
 scene.clear();scene.environment=null;scene.fog=null;scene.background=null;
 outside.visible=true;
 scene.add(camera,outside);
 winter.night();
}
function enterSleeper(){
 sleeper=createSleeper({$,sound,head,showPanel,closePanel,speak,toast,plateHTML,openLock,discovery,study,knowledge:state,seconds:()=>playTime,isTouch,resumeMouse,tryGlasses:window.tryOnGlasses});
 sleeper.preload();
 state.opened=false;sound.setWindow(false);
 unloadCoach();
 setCoach(buildCoach(scene,renderer,camera,model,sleeper.state));
 $('#game').classList.add('sleeper');
 $('h1').textContent='第 9 节车厢';
 view.setAttribute('aria-label',view.getAttribute('aria-label').replace('第十节车厢','第九节车厢')+'，B 背包，数字 1 至 4 切换武器，左键使用');
 $('#bag').hidden=false;
 resetSleeper(true);
 saveProgress();
}
function resetSleeper(intro=false){
 bagOpen=relockAfterPanel=false;
 modal.close();stand();stopMoving();sleeper.reset();
 speak('',0);$('#message').hidden=true;pendingNotice='';focusBefore=null;
 $('#game').classList.remove('alarm');
 x=-3.95;z=2.13;yaw=-1.085;pitch=-.167;eye=height=1.58;
 exiting=0;mousePaused=false;active=null;
 $('#veil').style.opacity=0;
 resumeSleeper();
 if(intro&&!isTouch)toast('按 B 键打开背包');
}
function resumeSleeper(){
 modal.close();solved=false;stopMoving();
 $('#game').classList.remove('solved');
 $('#aim').hidden=false;$('#joy').hidden=!isTouch;
 active=null;view.focus({preventScroll:true});
 speak('他睡着了。我得轻一点。',4400);
}
function captured(){
 const first=!state.lightcone;state.lightcone=true;
 showPanel('end',head('WAGEN　 09　 /　 1940','历史已被锁定')+
   '<img id="arrest" alt="蜂鸣器惊醒了看守">'+
   '<p>锁舌弹开了。蜂鸣器还在响，床上的看守已经用枪指着我。</p>'+
   (first?'<small>获得了「光锥与重始」</small>':'')+
   '<div class="end-actions"><button id="retryNine">重回第九节</button>'+
   (inTrial?'<button id="finishTrial">返回主菜单</button>':'')+'</div>');
 const still=$('#arrest');still.onerror=()=>still.hidden=true;still.src=sleeper.capture;
 $('#retryNine').onclick=()=>resetSleeper();
 if(inTrial)$('#finishTrial').onclick=backToMenu;
}
function finishSleeper(){
 const {dead,position}=sleeper.state;
 const words=!position?'蜂鸣器响了。再不会有人被吵醒了。':
   dead?'门开了，蜂鸣器没响。原来，我本可以不杀他。':'门开了，身后的人还在睡。';
 // 返程仍能接线或对看守出刀，结算要保留第一次开门时实际发生的事。
 sleeper.state.departure={dead,position};
 sleeper.state.alarm=false;
 eight=createEighth({$,sound,head,showPanel,closePanel,speak,toast,sleeper,knowledge:state,fieldOfView,isTouch,
   inTrial,backToMenu,active:()=>inEight,moveCar,enter:()=>enterCar(true),retry:retryEight,visitedYard:()=>!!field,toYard,
   faceLocker:()=>{
     // 第一次转向柜门发生在开锁之前，此时钥匙、回忆和已拿到的物品都已确定。
     // 从开锁到搜查结束，saveProgress 会拒绝途中的临时状态。
     if(!eight.state.open)saveProgress();
     stand();x=2.3;z=2.21;yaw=0;pitch=-.167;stopMoving();
   },
   depart:()=>{stand();x=4.08;z=1.53;yaw=-pi/2;pitch=-.114;stopMoving()}
 });
 eight.intro();
 saveProgress();
 speak(words+'\n我想起了课堂上那个问题。'+(isTouch?'〔知识手记〕':'〔K · 知识手记〕'),7000);
}
function restart(){
 saveDisabled=true;forgetProgress();
 sound.stop();if(inTrial)tellMenu('restart');else location.reload();
}
function placeInCar(toEight){
 stand();zone='';$('#game').classList.remove('outdoors');$('.mark small').textContent='DEUTSCHE REICHSBAHN';
 stopMoving();mousePaused=false;
 speak('',0);$('#message').hidden=true;pendingNotice='';focusBefore=null;
 bagOpen=relockAfterPanel=false;
 $('h1').textContent=toEight?'第 8 节车厢':'第 9 节车厢';
 view.setAttribute('aria-label',view.getAttribute('aria-label').replace(/^[^，]+/,toEight?'第八节车厢':'第九节车厢'));
 $('#game').classList.toggle('eighth',toEight);
 $('#game').classList.remove('solved','alarm','raid');
 $('#look').hidden=true;$('#aim').hidden=false;$('#joy').hidden=!isTouch;
 active=null;solved=false;eye=height=1.58;
 x=toEight?-3.89:3.96;z=toEight?2.18:1.48;yaw=toEight?-1.282:1.36;pitch=-.127;
 fieldOfView();eight.pause();
 sound.setWindow(toEight&&eight.state.safe);
}
function enterCar(toEight){
 modal.close();
 unloadCoach();
 inEight=toEight;
 setCoach(buildCoach(scene,renderer,camera,model,sleeper.state,toEight?eight.state:null));
 placeInCar(toEight);
 $('#veil').style.opacity=0;
 view.focus({preventScroll:true});
}
function createOutdoorState(){
   field=sleeper.bindField(pack=>createField({...pack,inTrial,backToMenu,restart,isTouch,resumeMouse,
     train:sleeper.state,trait:eight.state.trait,outside:()=>!!zone,travel}));
}
function toYard(){
 if(!field){
   createOutdoorState();
   closePanel(true);
 }
 travel('arrival','train');
}
function travel(next,from=zone){
 const covered=inEight&&eight.state.departing;
 if(fade)return;
 if(modal.open)closePanel(true);
 if(next==='train'||from==='train'){
   const outside=next!=='train';
   sound.outdoors(outside);
   tellMenu('location',{outside});
 }
 transition(()=>{
   if(next==='train'){
     eight.state.departing=false;
     enterCar(true);
     x=3.99;z=1.96;yaw=1.43;pitch=-.16;
     speak('我扶着栏杆爬回第八节。车里静悄悄的。');
     return;
   }
   unloadCoach();
   zone=next;inEight=false;active=null;bagOpen=false;
   eight.state.departing=false;
   stopMoving();mousePaused=false;
   $('#message').hidden=true;$('#look').hidden=true;
   $('#game').classList.remove('eighth','reading-sign');
   $('#game').classList.add('outdoors');
   const title=zone==='arrival'?'无灯广场':'后勤通道';
   $('h1').textContent=title;$('.mark small').textContent='DEEP WINTER　 /　 1940';
   view.setAttribute('aria-label',view.getAttribute('aria-label').replace(/^[^，]+/,title));
   scene.getObjectByName('winter').visible=false;
   setCoach(buildYard(scene,camera,field.state,zone));
   const spawn=coach.spawn(from);
   [x,z,yaw,pitch]=spawn;eye=height=1.58;fieldOfView();
   sound.setWindow(true);
   if(from==='train'&&next==='service'){field.state.area=zone;speak('我又站在后勤小门外。')}
   else field.arrived(zone,from);
 },covered);
}
function moveCar(toEight){
 eight.pause();
 if(!toEight)sound.clearSearch();
 transition(()=>{
   enterCar(toEight);
   speak(toEight?'我回到了第八节。':'我压下把手，轻轻退回了第九节。');
 });
}
function retryEight(){
 modal.close();eight.reset();placeInCar(true);
 $('#veil').style.opacity=0;
 view.focus({preventScroll:true});toast('光锥与重始 · 第八节车厢');
}
function backpack(){
 if(sleeper&&free()){hideTips();bagOpen=true;sleeper.inventory()}
}
function toggleMusic(){
 muted=!muted;$('#music').setAttribute('aria-pressed',String(!muted));sound.setEnabled(!muted);
 if(!muted)sound.start();
 tellMenu('sound',{enabled:!muted});
}
function keyboard(e){
 if(e.altKey||e.metaKey||e.ctrlKey||inspectObject.isOpen())return;
 if(!muted&&!e.repeat)sound.start();
 if(modal.open){
   if(inEight&&eight.handleKey(e))return;
   if(/^(Digit|Numpad)[1-4]$/.test(e.code)&&$('.binding')){
     e.preventDefault();if(!e.repeat)$('.binding [data-number="'+e.code.slice(-1)+'"]').click();
     return;
   }
   if(e.repeat&&modal.classList.contains('end')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();return}
   if(e.key==='Escape'){e.preventDefault();closePanel();return}
   if(e.code==='KeyB'&&(bagOpen||modal.classList.contains('pack'))){if(!e.repeat)closePanel();return}
   if(e.code==='KeyK'&&modal.classList.contains('notebook')){closePanel();return}
   if(modal.classList.contains('lock')){
     const k=e.key;
     if(k==='Enter'&&e.target.tagName==='BUTTON')return;
     if(/^\d$/.test(k)||['Delete','Backspace','Enter'].includes(k)){
       e.preventDefault();
       if(!e.repeat)keypad(k==='Backspace'?'←':k==='Enter'?'✓':k==='Delete'?'clear':k);
       $('#wheels').focus({preventScroll:true});
     }
   }
   return;
 }
 if(solved||fade||inEight&&eight.state.departing)return;
 if(e.key==='Tab'){
   if(locked())pauseMouse();
   return;
 }
 if(['Enter',' '].includes(e.key)&&e.target.tagName==='BUTTON')return;
 if(e.code==='KeyM'&&!e.repeat){toggleMusic();return}
 if(e.code==='KeyB'&&!e.repeat){backpack();return}
 if(e.code==='KeyR'&&!e.repeat){examineNearby();return}
 if(zone&&e.code==='KeyL'&&!e.repeat){field.toggle();return}
 if(sleeper&&free()&&/^(Digit|Numpad)[1-4]$/.test(e.code)){
   e.preventDefault();
   if(!e.repeat)sleeper.selectWeapon(Number(e.code.slice(-1))-1);
   return;
 }
 if(e.code==='KeyF'&&!e.repeat){
   if(tryOnGlasses.active())tryOnGlasses.clear();
   else if(!sleeper)knock(center);
   return;
 }
 if(e.code==='KeyK'&&!e.repeat){journal();return}
 if(e.code==='KeyH'&&!e.repeat){settings();return}
 if(e.key==='Escape'){
   if(watching)leaveWindow();
   else if(!e.repeat&&(!isTouch||cursor||locked()))pauseMouse();
   return;
 }
 if(['KeyE','Space','Enter'].includes(e.code)){
   e.preventDefault();
   if(!e.repeat){
     if(watching)lookOutside();
     else choose(aimAt(center));
   }
   return;
 }
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD','ShiftLeft'].includes(e.code)&&!watching){
   hideTips();e.preventDefault();keys.add(e.code);
   view.focus({preventScroll:true});
 }
}
function bind(){
 let joyId,tap=null;
 window.addEventListener('resize',resize);
 function interrupted(){
   prev=null;stopMoving();
   if(inEight)eight.interrupt();
 }
 function restored(){
   prev=null;eight?.pause();
   if(inEight&&!away&&!viewLost&&!document.hidden)sound.pauseSearch(eight.state.paused);
 }
 document.addEventListener('visibilitychange',()=>document.hidden?interrupted():restored());
 window.addEventListener('blur',()=>{away=true;interrupted()});
 window.addEventListener('focus',()=>{away=false;restored()});
 document.addEventListener('keydown',keyboard);
 document.addEventListener('keyup',e=>keys.delete(e.code));
 document.addEventListener('pointerdown',()=>{if(!muted)sound.start()},{capture:true});
 const preview=document.createElement('button');
 preview.id='inspectNearby';preview.type='button';preview.hidden=true;
 preview.innerHTML=(isTouch?'':'<kbd>R</kbd>')+'端详';
 preview.onclick=examineNearby;$('#look').after(preview);
 $('#look').onclick=()=>choose(aimAt(center));
 weaponButton.onclick=()=>useWeapon();
 $('#bag').onclick=backpack;
 $('#journal').onclick=journal;$('#music').onclick=toggleMusic;
 $('#help').onclick=settings;
 $('#expand').onclick=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
    catch{toast('当前浏览器无法进入全屏')}
 };
 $('.close').onclick=closePanel;
 modal.oncancel=e=>{e.preventDefault();closePanel()};
 // 点到弹窗边框以外时收起物件。
 modal.onpointerdown=e=>{
    const r=modal.getBoundingClientRect();
    if(e.target===modal&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)){
      e.preventDefault();closePanel();
    }
 };
 const inspectWatch=document.createElement('button');
 inspectWatch.id='inspectWatch';inspectWatch.type='button';inspectWatch.hidden=true;
 inspectWatch.className='return';inspectWatch.textContent='端详怀表';
 inspectWatch.onclick=()=>{if(held&&!fade)window.inspectObject?.('watch')};
 $('#leave').before(inspectWatch);
 $('#leave').onclick=leaveWindow;
 // 锁定后浏览器提供不受屏幕边缘限制的相对位移。普通移动和相对位移只取其一。
 document.addEventListener('pointerlockchange',()=>{
   resetCursor();
   if(locked()){
     if(!free()||mousePaused)document.exitPointerLock();
   }else if(free())pauseMouse();
 });
 document.addEventListener('mousemove',e=>{
   if(locked()&&!mousePaused)turn(e.movementX,e.movementY);
 });
 view.oncontextmenu=e=>e.preventDefault();
 view.onpointerdown=e=>{
   tap=null;
   if(e.button===2&&!sleeper){
     knock(watching?{x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2}:center);return;
   }
   if(e.button!==0||modal.open||solved||fade)return;
   hideTips();
   if(e.pointerType==='mouse'&&!watching){
     tap='mouse';return;
   }
   const {clientX:a,clientY:b}=e;
   pointer.set(e.pointerId,{a,b,lastX:a,lastY:b,drag:false,downAt:e.timeStamp});
   view.setPointerCapture(e.pointerId);
 };
 view.onpointerleave=resetCursor;
 view.onpointermove=e=>{
   const a=e.clientX,b=e.clientY;
   const p=pointer.get(e.pointerId);
   if(watching&&p){
     if(!p.drag&&Math.hypot(a-p.a,b-p.b)>9)p.drag=true;
     if(p.drag&&!state.opened&&!modal.open&&!fade){
       const wipeAt=(x,y,prev)=>{
         ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},camera);
         return coach.wipe(ray,prev,playTime);
       };
       if(p.trace===undefined)p.trace=wipeAt(p.a,p.b);
       p.trace=wipeAt(a,b,p.trace);
     }
     return;
   }
   if(e.pointerType==='mouse'){
     if(locked()||modal.open||fade||solved)return;
     if(cursor&&!mousePaused)turn(a-cursor.x,b-cursor.y);
     cursor={x:a,y:b};
     return;
   }
   if(!p)return;
   if(Math.hypot(a-p.a,b-p.b)>9)p.drag=true;
   if(p.drag)turn(a-p.lastX,b-p.lastY);
   p.lastX=a;p.lastY=b;
 };
 view.onpointercancel=e=>{tap=null;pointer.delete(e.pointerId);resetCursor()};
 view.onpointerup=e=>{
   if(tap==='mouse')return;
   const p=pointer.get(e.pointerId);pointer.delete(e.pointerId);
   if(e.pointerType!=='mouse'&&!sleeper&&p&&!p.drag&&e.timeStamp-p.downAt>=530){
     knock({x:p.a/innerWidth*2-1,y:1-p.b/innerHeight*2});tap=null;return;
   }
   tap=p&&!p.drag?{x:e.clientX,y:e.clientY}:null;
 };
 // 等此次轻触的 click 落定再打开面板，避免同一次触碰点中新的关闭键。
 view.onclick=()=>{
   const point=tap;tap=null;
   if(!point||modal.open||solved||fade)return;
   if(point==='mouse'){
     if(mousePaused){lockMouse();return}
     const hit=aimAt(center);
     if(hit?.enabled||hit?.id==='wardrobe'&&inEight&&!eight.state.open){choose(hit);return}
     if(sleeper?.armed()){
       if(!locked()&&!hit)lockMouse();
       useWeapon(hit);return;
     }
     if(hit)choose(hit);
     else if(!(zone&&field.stow()))lockMouse();
     return;
   }
   const at=atScreen(point.x,point.y);
   if(watching){
     if(at?.id==='window')lookOutside();
     return;
   }
   if(at)choose(at);else if(zone)field.stow();
 };
 function stick(e){
   if(e.pointerId!==joyId||!free())return;
   const r=$('#joy').getBoundingClientRect(),u=e.clientX-r.left-r.width/2,v=e.clientY-r.top-r.height/2;
   const limit=r.width*.32,ratio=Math.max(Math.hypot(u,v),limit);
   stickX=u/ratio;stickY=v/ratio;
   $('#joy i').style.transform='translate('+stickX*limit+'px,'+stickY*limit+'px)';
 }
 const joy=$('#joy');
 joy.onpointerdown=e=>{
   if(joyId!=null||!free())return;
   hideTips();joyId=e.pointerId;joy.setPointerCapture(joyId);stick(e);
 };
 joy.onpointermove=stick;
 joy.onpointerup=joy.onpointercancel=joy.onlostpointercapture=e=>{
    if(e.pointerId===joyId){joyId=null;stickX=stickY=0;$('#joy i').style.transform=''}
 };
 view.addEventListener('webglcontextlost',e=>{
  e.preventDefault();viewLost=true;interrupted();$('#error').textContent='画面暂时中断，正在恢复…'
 });
 view.addEventListener('webglcontextrestored',()=>{$('#error').textContent='';viewLost=false;restored()});
}
try{
  if(!sound||!window.inspectObject||!window.tryOnGlasses||!document.styleSheets.length||!window.THREE||!window.buildCoach||!window.buildWinter||!window.buildRelics||!window.buildKnifeView||!window.buildGuardProps||!window.buildSwitchboard||!window.createSleeper||!window.createEighth||!window.buildLockerProps||!window.buildSearchPatrol||!window.buildSiding||
    !window.createField||!window.buildYard||!window.buildTrainSide||!window.buildYardProps||!window.buildLampView||!window.buildServicePassage||!window.createOptics){
    $('#error').textContent='车厢文件没有载入完整，请重新打开。';
    tellMenu('error');
  }else init();
}catch(e){
  $('#error').textContent='车厢没能载入。请在支持 WebGL 的浏览器里打开试玩文件。';
  tellMenu('error',{webgl:/webgl/i.test(e.message)});
  if(!inTrial)throw e;
}
})();
