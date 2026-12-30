/* 探索模式 · 端详实物。单独的对话层不改变背包选择、场景拾取状态或时间。 */
(()=>{
'use strict';
const models=new Map(),titles={watch:'镀金怀表',key:'黄铜钥匙',memo:'德军中士备忘录',knife:'刺刀',
 pencil:'铅笔',reading_glasses:'老花镜',myopia_glasses:'近视眼镜',military_transfer_file:'押运文件',
 kerosene_lamp_low:'煤油灯（煤油不足）',discarded_kerosene_lamp:'少量煤油',headlamp_reflector:'车灯反光碗',
 motorcycle_uniform:'摩托服',brass_focus_rail:'黄铜调焦导轨',equipment_procurement_list:'实验器材清单',
 procurement_list:'材料采购清单',cleaning_uniform:'清洁工作服'};
let renderer,knife,active;
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
function register(id,source){
 if(!Object.hasOwn(titles,id)||models.has(id))return;
 if(id==='knife'){models.set(id,null);return}
 // 只留物件本身。整节车厢卸载后，仍可以翻看曾拾取的物件。
 // 工作服的袖口和扣子与帽子单独合批，整套衣服在同一外层节点。
 const jacket=id==='cleaning_uniform'&&source.parent?.parent;
 const item=(jacket||source).clone(true);
 item.visible=true;item.position.set(0,0,0);item.rotation.set(0,0,0);item.scale.setScalar(1);
 for(const part of item.children.slice()){
   if(part.geometry?.type==='PlaneGeometry'&&part.material.transparent)item.remove(part);
 }
 if(id.endsWith('_glasses')||id==='military_transfer_file')item.rotation.x=Math.PI/2;
 if(id==='equipment_procurement_list')item.rotation.x=Math.PI/2;
 if(id==='headlamp_reflector')item.rotation.x=1.17;
 if(id==='brass_focus_rail')item.rotation.set(.04,Math.PI/2,.35,'ZXY');
 if(id==='cleaning_uniform')item.rotation.y=Math.PI/2;
 if(id==='motorcycle_uniform')item.rotation.x=.32;
 if(id==='kerosene_lamp_low')item.traverse(o=>{if(o.isSprite)o.scale.set(.22,.22,1)});
 if(id==='pencil'||id==='key')item.rotation.z=-.35;
 if(id==='watch'){
   const chain=new THREE.Group();chain.name='表链';chain.position.set(0,.143,-.009);
   const link=new THREE.TorusGeometry(.005,.0014,7,18);
   const brass=new THREE.MeshStandardMaterial({color:0xf6bf71,metalness:.62,roughness:.34,emissive:0x39220d});
   for(let i=0;i<16;i++){
     const ring=new THREE.Mesh(link,brass);
     ring.scale.y=1.5;chain.add(ring);
   }
   item.add(chain);
 }
 models.set(id,item);
}
function inspectObject(id,{title,description='',onClose,stained}={}){
 if(active||!models.has(id))return false;
 const T=THREE,watch=id==='watch';
 const blood=stained??/沾血|带血/.test(title||'');
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,20);
 camera.position.z=5;
 scene.add(new T.HemisphereLight(0xfff4e4,0xbba18b,1.4));
 for(const [color,intensity,x,y,z] of [[0xffdda8,2.3,-2,3,3],[0xb5deff,2,3,0,2],[0xffffed,2.4,-1,-2,-3]]){
   const lamp=new T.DirectionalLight(color,intensity);lamp.position.set(x,y,z);scene.add(lamp);
 }
 if(id==='knife'){
   knife??=window.buildKnifeView(null);
   knife.setStained(blood);knife.knife.rotation.z=-.48;
 }
 const item=id==='knife'?knife.knife:models.get(id);
 if(id==='key')for(const child of item.children)if(child.isGroup)child.visible=blood;
 const body=new T.Group(),pivot=new T.Group();
 scene.add(pivot);pivot.add(body);body.add(item);
 const chain=watch&&item.getObjectByName('表链');
 if(watch)item.remove(chain);
 const box=new T.Box3().setFromObject(item);
 body.position.copy(box.getCenter(new T.Vector3())).negate();
 const span=box.getSize(new T.Vector3());
 const size=Math.max(span.x,span.y)*.61;
 if(watch)item.add(chain);
 const motion=watch&&window.watchMovement(item);
 const panel=document.createElement('dialog'),before=document.activeElement;
 panel.id='inspection';panel.setAttribute('aria-labelledby','inspection-title');
 panel.innerHTML='<button class="close" aria-label="收起实物">×</button><h2 id="inspection-title"></h2>'+
  '<div class="inspect-stage" tabindex="0" role="group" aria-label="拖动或用方向键转动，滚轮或双指缩放"></div>'+
  '<p></p><div class="inspect-tools">'+
  '<button data-act="minus" aria-label="缩小">−</button><button data-act="plus" aria-label="放大">＋</button>'+
  '<button data-act="flip">翻面</button>'+(watch?'<button data-act="listen" aria-pressed="false">听表</button><button data-act="chain">拨链</button>':'')+
  '<button data-act="reset">复位</button></div>';
 const $=s=>panel.querySelector(s),stage=$('.inspect-stage');
 $('h2').textContent=title||titles[id];$('p').textContent=description;$('p').hidden=!description;
 try{
   renderer??=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
 }catch{
   $('p').hidden=false;$('p').textContent='实物画面未能加载。';$('.inspect-tools').hidden=true;
 }
 active=panel;document.body.append(panel);panel.showModal();stage.focus({preventScroll:true});
 const controls=new AbortController(),options={signal:controls.signal};
 let frame=0,listening=false,lastTick=-1,plucked=-Infinity,zoom=1,yaw=.12,pitch=-.1,flip=0;
 const pointers=new Map();
 const reduced=()=>inspectObject.reduced?.()??matchMedia('(prefers-reduced-motion: reduce)').matches;
 function draw(){
   if(!renderer||!panel.open)return;
   const t=inspectObject.clock?.()??performance.now()/1000;
   if(watch){
     motion(t);
     if(listening&&lastTick!==Math.floor(t)&&!document.hidden){
       window.railSound.cue('watch');lastTick=Math.floor(t);
     }
     // 吊环为固定端，沿每节链环的方向逐段积分，拨动后逐渐静止。
     const dt=t-plucked;
     let x=0,y=0;
     for(const [i,ring] of chain.children.entries()){
       const swing=dt<3&&!reduced() ? .68*Math.exp(-1.75*dt)*Math.sin(12*dt-i*.13) : 0;
       const angle=1.57-i*.137+swing;
       x+=.011*Math.sin(angle);y-=.011*Math.cos(angle);
       ring.position.set(x,y,0);
       ring.rotation.set(0,i%2?1.22:.14,angle,'ZYX');
     }
   }
   if(flip){
     const step=reduced()||Math.abs(flip)<.008?flip:flip*.27;
     yaw+=step;flip-=step;
   }
   pivot.rotation.set(pitch,yaw,0,'YXZ');
   camera.zoom=zoom;camera.updateProjectionMatrix();renderer.render(scene,camera);
   if(watch||flip)requestDraw();
 }
 function requestDraw(){
   if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw()});
 }
 function resize(){
   if(!renderer)return;
   const w=stage.clientWidth,h=stage.clientHeight;
   if(!w||!h)return;
   const pixel=size/Math.min(w,h);
   Object.assign(camera,{left:-w*pixel,right:w*pixel,top:h*pixel,bottom:-h*pixel});
   renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
   renderer.setSize(w,h,false);requestDraw();
 }
 function magnify(factor){zoom=clamp(zoom*factor,.65,2.8);requestDraw()}
 function handle(action){
   switch(action){
   case 'flip':flip+=Math.PI;break;
   case 'minus':magnify(.82);break;
   case 'plus':magnify(1.22);break;
   case 'reset':zoom=1;flip=0;yaw=.12;pitch=-.1;break;
   case 'listen':
     listening=!listening;lastTick=-1;
     $('[data-act="listen"]').setAttribute('aria-pressed',String(listening));break;
   case 'chain':plucked=inspectObject.clock?.()??performance.now()/1000;window.railSound.cue('metal');break;
   }
   requestDraw();
 }
 function close(){
   if(active!==panel)return;
   cancelAnimationFrame(frame);observer.disconnect();controls.abort();
   body.remove(item);renderer?.renderLists.dispose();
   if(panel.open)panel.close();
   panel.remove();active=null;
   if(before?.isConnected)before.focus({preventScroll:true});
   onClose?.();
 }
 const observer=new ResizeObserver(resize);
 if(renderer){stage.append(renderer.domElement);observer.observe(stage);resize()}
 $('.close').onclick=close;
 panel.oncancel=e=>{e.preventDefault();close()};
 panel.onclose=close;
 panel.onpointerdown=e=>{
   const bounds=panel.getBoundingClientRect();
   if(e.target===panel&&(e.clientX<bounds.left||e.clientX>bounds.right||e.clientY<bounds.top||e.clientY>bounds.bottom)){
     e.preventDefault();close();
   }
 };
 $('.inspect-tools').onclick=e=>{if(e.target.dataset.act)handle(e.target.dataset.act)};
 panel.addEventListener('keydown',e=>{
   // 不让上层实物操作传到下面的背包、计时或场景。
   e.stopPropagation();
   if(e.metaKey||e.ctrlKey||e.altKey)return;
   switch(e.key){
   case 'Escape':if(!e.repeat)close();break;
   case 'ArrowLeft':yaw-=.17;break;
   case 'ArrowRight':yaw+=.17;break;
   case 'ArrowUp':pitch-=.17;break;
   case 'ArrowDown':pitch+=.17;break;
   case '+':case '=':magnify(1.12);break;
   case '-':magnify(.89);break;
   default:return;
   }
   e.preventDefault();if(panel.open)requestDraw();
 },options);
 const distance=()=>{
   const [a,b]=pointers.values();return b?Math.hypot(a.x-b.x,a.y-b.y):0;
 };
 stage.onpointerdown=e=>{
   if(e.button!==0||pointers.size>=2)return;
   stage.setPointerCapture(e.pointerId);
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 };
 stage.onpointermove=e=>{
   const p=pointers.get(e.pointerId);if(!p)return;
   const d=distance();
   if(pointers.size===1){
     yaw+=(e.clientX-p.x)*.012;pitch+=(e.clientY-p.y)*.012;flip=0;
   }
   p.x=e.clientX;p.y=e.clientY;
   if(d>2)magnify(distance()/d);
   requestDraw();
 };
 stage.onlostpointercapture=stage.onpointercancel=stage.onpointerup=e=>pointers.delete(e.pointerId);
 stage.addEventListener('wheel',e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.0015))},{passive:false,signal:controls.signal});
 return true;
}
window.inspectObject=Object.assign(inspectObject,{register,has:id=>models.has(id),isOpen:()=>!!active});
})();

// 试戴时，准星在镜片光心。画面与触控坐标用互逆变换，HUD 和背包不经过镜片。
(()=>{
'use strict';
let frame,button,ctx,lens;
function clear(){
 if(!lens)return;
 delete document.documentElement.dataset.spectacles;
 frame.remove();button.remove();
 frame=button=ctx=lens=null;
}
function fit(view){
 const {reading}=lens;
 const w=Math.round(Math.min(innerWidth*.68,innerHeight*(reading ? .65 : .78)));
 const h=Math.round(w*(reading ? .97 : .75));
 Object.assign(lens,{w,h,width:innerWidth,height:innerHeight});
 frame.style.width=w+'px';frame.style.height=h+'px';
 ctx.canvas.width=Math.round(w*Math.min(1.65,view.width/innerWidth));
 ctx.canvas.height=Math.round(h*Math.min(1.65,view.height/innerHeight));
}
function draw(view){
 if(!lens)return;
 if(innerWidth!==lens.width||innerHeight!==lens.height)fit(view);
 const sw=lens.w*view.width/innerWidth/lens.zoom,sh=lens.h*view.height/innerHeight/lens.zoom;
 // WebGL 默认不保留上一帧，须紧接本帧 render 取样，无需第二次渲染整个车厢。
 ctx.drawImage(view,(view.width-sw)/2,(view.height-sh)/2,sw,sh,0,0,ctx.canvas.width,ctx.canvas.height);
}
function toScene(x,y){
 if(lens){
   const u=x-innerWidth/2,v=y-innerHeight/2;
   if((u/lens.w)**2+(v/lens.h)**2<=.25){
     x=innerWidth/2+u/lens.zoom;y=innerHeight/2+v/lens.zoom;
   }
 }
 return {x:x/innerWidth*2-1,y:1-y/innerHeight*2};
}
function wear(id){
 if(id!=='reading_glasses'&&id!=='myopia_glasses')return;
 clear();
 const reading=id==='reading_glasses';
 lens={reading,zoom:reading?1.47:.76};
 document.documentElement.dataset.spectacles=reading?'reading':'myopia';
 const view=document.getElementById('view');
 frame=document.createElement('div');frame.id='spectacle';
 frame.setAttribute('aria-hidden','true');
 frame.innerHTML='<canvas></canvas><i></i>';
 view.after(frame);
 ctx=frame.firstChild.getContext('2d',{alpha:false});
 fit(view);
 button=document.createElement('button');button.id='removeSpecs';button.className='return';
 button.innerHTML=((matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>1)?'':'<kbd>F</kbd>')+'摘下'+(reading?'老花镜':'近视眼镜');
 button.onclick=()=>{clear();view.focus({preventScroll:true})};
 document.getElementById('game').append(button);
}
window.tryOnGlasses=Object.assign(wear,{draw,clear,toScene,active:()=>!!lens});
})();
