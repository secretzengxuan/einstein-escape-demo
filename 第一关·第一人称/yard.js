// 两处室外空间共享以米为单位的镜头、材质和光源。只在跨过车门后构建。
window.buildYard=function(scene,camera,s,zone){
'use strict';
const T=THREE,pi=Math.PI,hp=pi/2,service=zone==='service';
let seed=194012;
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function canvas(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
}
const mat=(color,roughness=.65,metalness=0,opts={})=>new T.MeshStandardMaterial({color,roughness,metalness,...opts});
const basic=(color,props)=>new T.MeshBasicMaterial({color,...props});
function place(o,x,y,z,p=scene){p.add(o);o.position.set(x,y,z);return o}
const group=(x=0,y=0,z=0,p)=>place(new T.Group(),x,y,z,p);
const mesh=(g,m,x,y,z,p)=>place(new T.Mesh(g,m),x,y,z,p);
const cube=new T.BoxGeometry(),flat=new T.PlaneGeometry(),tube=new T.CylinderGeometry(1,1,1,16),ball=new T.SphereGeometry(1,16,10);
function scaled(g,x,y,z,w,h,d,m,p){const o=mesh(g,m,x,y,z,p);o.scale.set(w,h,d);return o}
const box=(x,y,z,w,h,d,m,p)=>scaled(cube,x,y,z,w,h,d,m,p);
const plane=(x,y,z,w,h,m,p)=>scaled(flat,x,y,z,w,h,1,m,p);
const oval=(x,y,z,a,b,c,m,p)=>scaled(ball,x,y,z,a,b,c,m,p);
function rod(x,y,z,r,h,m,axis='y',p){
 const o=scaled(tube,x,y,z,r,h,r,m,p);
 if(axis==='x')o.rotation.z=hp;if(axis==='z')o.rotation.x=hp;
 return o;
}
// 每个固定物件独立合批，取空后只隐藏对应部件。
function batch(root){
 const buckets=new Map();
 root.updateWorldMatrix(true,true);
 const inverse=root.matrixWorld.clone().invert();
 root.traverse(o=>{
   if(!o.isMesh||o.isInstancedMesh||o.material.transparent)return;
   const key=o.geometry.uuid+o.material.uuid;
   if(!buckets.has(key))buckets.set(key,[]);
   buckets.get(key).push(o);
 });
 for(const a of buckets.values()){
   if(a.length<2)continue;
   const inst=new T.InstancedMesh(a[0].geometry,a[0].material,a.length);
   a.forEach((o,i)=>{inst.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld));o.removeFromParent()});
   root.add(inst);
 }
}
const kit={T,group,box,plane,rod,oval,mesh,mat,basic,canvas,rnd,batch,viewer:camera};
const targets=service?[
 ['return','返回广场',0,1.36,6.03,2.47,2.8,.22],
 ['refuse','清洁垃圾堆',-2.32,.52,1.15,1.48,1.07,1.81],
 ['workers','倒下的清洁工',2.36,.43,-1.7,1.64,.96,2.47],
 ['serviceDoor','后勤小门',0,1.17,-4.8,1.43,2.36,.28]
]:[
 ['train','火车门 · 返回火车',-6.92,1.83,1.55,1.02,2.95,1.48],
 ['train','火车门 · 返回火车',-6.86,.54,1.55,1.23,1.06,1.42],
 ['hook','列车旁的挂钩',-7.21,1.759,-.88,.62,.245,.38],
 ['debris','废弃物品堆',-6.85,.372,-2.55,1.28,.77,1.3],
 ['bike','损坏的军用摩托车',-1.94,.582,-3.45,2.22,1.19,1.04],
 ['crate','器材箱',1.24,.32,-3.54,1.22,.638,.834],
 ['passage','前进',5.76,1.37,-3.10,2.43,2.78,.26]
];
function solid(x,z){
 if(service)return Math.abs(x)>2.816||z< -4.4||z>5.64||
  (x< -1.34&&Math.abs(z-1.15)<1.19)||(x>1.23&&Math.abs(z+1.7)<1.54);
 return x< -7.06||x>7.44||z>5.41||z< -4.66||
  (x< -6.03&&Math.abs(z-1.55)<1.07)||(x< -6.68&&Math.abs(z+.88)<.46)||
  (x< -5.98&&Math.abs(z+2.55)<.92)||(Math.abs(x+1.94)<1.34&&Math.abs(z+3.45)<.75)||
  (Math.abs(x-1.24)<.93&&Math.abs(z+3.54)<.76)||(x>3.57&&z< -2.74);
}
function spawn(from){
 // 角度朝向明确的近景参照，绝不自动拾取或点灯。
 if(service)return [0,4.15,0,-.175];
 if(from==='service')return [5.73,-1.55,1.4,-.14];
 return [-4.94,2.08,.552,-.136];
}
function grain(g,w,h,power){
 const pixels=g.getImageData(0,0,w,h),a=pixels.data;
 for(let i=0;i<a.length;i+=4){
   const v=(rnd()+rnd()-1)*power;
   for(let j=0;j<3;j++)a[i+j]+=v;
 }
 g.putImageData(pixels,0,0);
}
const ground=canvas(1024,1024,(g,w,h)=>{
 g.fillStyle='#4a5057';g.fillRect(0,0,w,h);
 for(let i=0;i<32;i++)for(let j=-1;j<16;j++){
   const x=j*64+(i%2)*32,y=i*32;
   g.fillStyle='hsl(214,7%,'+(39+16*rnd())+'%)';
   g.beginPath();g.roundRect(x+1,y+1,62,30,3+rnd()*4);g.fill();
   g.fillStyle='#ced1cc66';g.fillRect(x+6,y+1,52,1.6);
   g.fillStyle='#26242855';g.fillRect(x+6,y+29,52,2);
 }
 // 积雪在铺石上形成不规则的薄层，贴图边缘首尾相接。
 for(let i=0;i<390;i++){
   const x=rnd()*w,y=rnd()*h,r=4+120*rnd()**3;
   for(const u of [x,x<w/2?x+w:x-w])for(const v of [y,y<h/2?y+h:y-h]){
     if(u+r<0||u-r>w||v+r<0||v-r>h)continue;
     const a=g.createRadialGradient(u,v,r*.12,u,v,r);
     a.addColorStop(0,'#eff3fa99');a.addColorStop(1,'#e1e8fc00');
     g.fillStyle=a;g.fillRect(u-r,v-r,r*2,r*2);
   }
 }
 grain(g,w,h,63);
});
ground.wrapS=ground.wrapT=T.RepeatWrapping;ground.repeat.set(11,11);ground.anisotropy=4;
const pavement=mat(0x9fabb9,.86,.02,{map:ground,bumpMap:ground,bumpScale:.007});
const floor=plane(0,0,0,54,54,pavement);
floor.rotation.x=-hp;floor.receiveShadow=true;

// 只在建场时对地砖贴图取样。鞋跟下的明暗同时决定足音和雪印深浅。
const sample=document.createElement('canvas');sample.width=sample.height=96;
const sampler=sample.getContext('2d');
sampler.drawImage(ground.image,0,0,96,96);
const surface=sampler.getImageData(0,0,96,96).data;
const tread=canvas(96,192,g=>{
 g.fillStyle='#121721';
 g.beginPath();g.roundRect(13,7,70,111,[35,35,17,17]);g.fill();
 g.beginPath();g.roundRect(18,126,60,58,[9,9,25,25]);g.fill();
 g.globalCompositeOperation='destination-out';g.strokeStyle='#000b';g.lineWidth=5;
 for(let y=29;y<174;y+=17){
   g.beginPath();g.moveTo(18,y-8);g.lineTo(48,y+5);g.lineTo(78,y-8);g.stroke();
 }
});
// 两只鞋交替落地。固定数量的四边形共用一次绘制，雪印逐渐被新雪盖住。
const capacity=24,printGeo=new T.BufferGeometry(),ages=new Float32Array(capacity);
const xyz=new T.BufferAttribute(new Float32Array(capacity*12),3),rgba=new T.BufferAttribute(new Float32Array(capacity*16).fill(1),4);
const uv=[],indices=[];
for(let i=0;i<capacity*4;i+=4){
 uv.push(0,1,1,1,1,0,0,0);indices.push(i,i+2,i+1,i,i+3,i+2);
}
printGeo.setIndex(indices);printGeo.setAttribute('position',xyz);printGeo.setAttribute('color',rgba);
printGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
const prints=mesh(printGeo,basic(0xffffff,{map:tread,vertexColors:true,transparent:true,depthWrite:false}),0,.005,0);
prints.name='足迹';prints.frustumCulled=false;prints.visible=false;
let shoe=-1,nextPrint=0;
function footstep(x,z,yaw,sound){
 shoe*=-1;
 const cos=Math.cos(yaw),sin=Math.sin(yaw);
 x+=shoe*.097*cos;z-=shoe*.097*sin;
 const index=v=>Math.floor(((v/54+.5)*11%1)*96);
 const depth=surface[(index(z)*96+index(x))*4+1];
 if(depth<151){sound.step('stone');return}
 sound.step('snow');
 const slot=nextPrint++%capacity;
 ages[slot]=Math.min(1,.52+(depth-151)/97);
 for(let i=0;i<4;i++){
   const a=(i===0||i===3?-.078:.078),b=i<2?-.156:.156;
   xyz.setXYZ(slot*4+i,x+a*cos+b*sin,0,z-a*sin+b*cos);
 }
 xyz.needsUpdate=true;
}
function snowCover(dt){
 let any=false;
 for(let i=0;i<capacity;i++){
   if(!ages[i])continue;
   ages[i]=Math.max(0,ages[i]-dt/19);
   for(let j=0;j<4;j++)rgba.setW(i*4+j,.81*ages[i]);
   any=true;
 }
 prints.visible=any;
 if(any)rgba.needsUpdate=true;
}
const glow=canvas(128,128,g=>{
 const p=g.createRadialGradient(64,64,0,64,64,64);
 ['#fff','#ffffff5c','#ffffff17','#ffffff05','#ffffff00'].forEach((c,i)=>p.addColorStop(i/4,c));
 g.fillStyle=p;g.fillRect(0,0,128,128);
});
function halo(x,y,z,color,size,opacity,p){
 const sprite=place(new T.Sprite(new T.SpriteMaterial({map:glow,color,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity})),x,y,z,p);
 sprite.scale.setScalar(size);
}
const sky=canvas(1024,512,(g,w,h)=>{
 const gradient=g.createLinearGradient(0,0,0,h);
 ['#050c1a','#0f1a2f','#536575','#182637','#121923'].forEach((c,i)=>gradient.addColorStop(i/4,c));
 g.fillStyle=gradient;g.fillRect(0,0,w,h);
 for(let i=0;i<340;i++){
   g.fillStyle='rgba(38,52,69,'+rnd()*.22+')';g.beginPath();g.ellipse(rnd()*w,150+rnd()*106,100*rnd(),3+11*rnd(),-.1,0,pi*2);g.fill();
 }
 grain(g,w,h,8);
});
mesh(new T.SphereGeometry(80,48,32),basic(0xffffff,{map:sky,side:T.BackSide,fog:false}),0,0,0);
scene.fog=new T.FogExp2(0x172331,service?.04:.028);
const snow=mat(0xb5bfcc,.87),steel=mat(0x494d51,.6,.38);
function arrival(){
 const yard=group();
 const deep=basic(0x0b1019),stone=basic(0x121b25),cold=basic(0x27323d),chalk=basic(0x536273);
 const lit=basic(0xf3c487),dim=basic(0x866346),dark=basic(0x080c12);
 // 高墙外的建筑、岗楼和线缆。楼窗只提供方位参照。
 function factory(x,z,height,width,turn=0){
   const block=group(x,0,z,yard);block.rotation.y=turn;
   box(0,height/2,0,width,height,4,stone,block);
   for(const h of [height,height-.22,3.3])box(0,h,0,width+.33,.16,4.24,h===height?chalk:cold,block);
   for(let i=-width/2+.48;i<width/2;i+=2.49){
     box(i,height/2,2.06,.28,height,.29,deep,block);
     if(i>width/2-2)continue;
     for(let j=1.8;j<height-1;j+=2.7){
       const on=rnd()<.19;
       box(i+1.18,j,2.04,1.25,1.7,.12,on?(rnd()<.7?dim:lit):dark,block);
       for(const u of [-.21,.21])box(i+1.18+u,j,2.12,.04,1.74,.05,deep,block);
       for(const v of [-.33,.33])box(i+1.18,j+v,2.12,1.27,.045,.05,deep,block);
       box(i+1.18,j-.87,2.1,1.54,.085,.32,cold,block);
     }
   }
 }
 for(const [x,z,h,w,r] of [[-15,-23,11,19],[3,-19,9.9,17],[18,-25,14,18],[21,2,10,24,-hp],[-3,19,9,32,pi]])factory(x,z,h,w,r);
 for(const x of [-9,-8,11]){
   const h=16+rnd()*5;
   rod(x,h*.5,-24,.73,h,deep,'y',yard);
   for(let i=0;i<5;i++)rod(x,h-i*.5,-24,.78,.12,cold,'y',yard);
 }
 function tower(x,z,turn){
   const a=group(x,0,z,yard);a.rotation.y=turn;
   for(const l of [-1,1])for(const b of [-1,1]){
     box(l*.89,3.1,b*.89,.16,6.2,.16,deep,a);
     box(l*.89,3.05,0,.075,6.02,.092,deep,a).rotation.x=b*.293;
     box(0,3.05,b*.89,.092,6.02,.075,deep,a).rotation.z=l*.293;
     box(l*.89,6.77,b*.89,.132,1.78,.132,deep,a);
   }
   for(const h of [5.1,5.81,6.21,7.37,7.63]){
     const w=h===7.63||h===5.81?2.68:2.05;
     box(0,h,0,w,.115,w,deep,a);
   }
   box(0,6.42,0,1.95,1.17,1.94,stone,a);
   box(0,6.98,0,1.81,.79,1.81,lit,a);
   for(const l of [-1,1]){
     for(const u of [-.32,.32]){
       box(u,6.97,l*.91,.057,.96,.07,dark,a);
       box(l*.91,6.97,u,.07,.96,.057,dark,a);
     }
     for(let i=0;i<3;i++)box(0,6.14+i*.17,l*.98,1.99,.032,.036,deep,a);
   }
   box(0,7.71,0,2.74,.095,2.74,chalk,a);
   halo(0,6.97,1.01,0xffcc88,4,.43,a);
 }
 tower(-3.72,-10.54,.27);tower(13.2,6.6,-2.18);
 // 砖墙、带倒刺的铁丝与地上被踩开的积雪。
 const masonry=canvas(768,512,(g,w,h)=>{
   g.fillStyle='#6c6a66';g.fillRect(0,0,w,h);
   for(let j=0;j<16;j++)for(let k=-1;k<12;k++){
     g.fillStyle='hsl('+(12+rnd()*14)+',16%,'+(28+rnd()*14)+'%)';
     g.fillRect(k*64+32*(j%2)+1,32*j+1,62,30);
   }
   for(let i=0;i<450;i++){
     g.fillStyle='#1614191c';g.fillRect(w*rnd(),-5,1+rnd()*8,h*rnd()**2);
   }
   grain(g,w,h,51);
 });
 masonry.wrapS=masonry.wrapT=T.RepeatWrapping;
 const brick=mat(0xa3a2a1,.87,0,{map:masonry,bumpMap:masonry,bumpScale:.006}),band=mat(0x625c54,.9);
 function wall(x,z,len,h,turn=0){
   const w=group(x,0,z,yard);w.rotation.y=turn;
   const face=new T.PlaneGeometry(len,h),uv=face.attributes.uv;
   for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*len/3.6,uv.getY(i)*h/2.4);
   mesh(face,brick,0,h/2,0,w);
   for(const y of [.35,h-.16])box(0,y,.038,len,.22,.17,band,w);
   box(0,h,0,len+.03,.095,.37,snow,w);
   for(let i=-len/2+.08;i<len/2;i+=2.14){
     box(i,h/2,.027,.173,h,.251,band,w);
     box(i,h+.035,0,.21,.085,.39,snow,w);
     rod(i,h+.43,0,.03,.88,steel,'y',w).rotation.x=-.27;
   }
   for(let j=0;j<3;j++){
     rod(0,h+.24+j*.26,-.047-j*.066,.012,len,steel,'x',w);
     for(let i=-len/2+.11;i<len/2;i+=.33)box(i,h+.24+j*.26,-.047-j*.066,.014,.104,.013,steel,w).rotation.z=rnd()-.5;
   }
   for(let i=0;i<len*2;i++)oval(rnd()*len-len*.5,.007,.16,.43,.058+rnd()*.06,.18+rnd()*.19,snow,w);
 }
 wall(-1.74,-5.21,11.7,3.28);
 wall(7.95,1.4,9.93,3.88,-hp);
 wall(.1,5.98,15.7,3.32,pi);
 wall(5.77,-9.68,4.46,4.9);
 wall(4.005,-6.3,6.34,3.73,hp);
 wall(7.46,-6.3,6.7,3.87,-hp);
 // 拱口的漆线和结霜边沿使通路在暗处可辨。背后那截路只有用灯照才看得清楚。
 const arch=group(5.76,0,-3.26,yard);
 for(let side of [-1,1]){
   box(side*1.61,1.88,0,.77,3.77,.56,band,arch);
   box(side*1.61,3.8,0,.87,.136,.66,snow,arch);
   box(side*1.27,1.44,.32,.082,2.89,.09,steel,arch);
   for(let j=0;j<11;j++){
     box(side*1.61,j*.342,.292,.77,.322,.062,brick,arch);
     if(j<4)box(side*1.324,.42+j*.24,.337,.129,.108,.027,j%2?band:snow,arch).rotation.z=side*.31;
   }
 }
 box(0,3.31,0,2.5,.84,.56,brick,arch);
 box(0,3.79,0,2.52,.119,.67,snow,arch);
 box(0,2.91,.216,2.75,.149,.25,steel,arch);
 const plaque=canvas(512,96,(g,w,h)=>{
   g.fillStyle='#292b2a';g.fillRect(0,0,w,h);
   g.strokeStyle='#beafa0';g.lineWidth=3;g.strokeRect(6,6,w-12,h-12);
   g.fillStyle='#dbd4b1';g.textAlign='center';g.font='bold 49px Georgia';g.fillText('DIENSTGANG',w/2,65);
 });
 plane(0,3.28,.303,1.67,.315,mat(0xe8e4ce,.8,0,{map:plaque,emissiveMap:plaque,emissive:0x585f6b}),arch);
 for(let side of [-1,1])rod(side*1.16,.032,-2.64,.035,7.7,steel,'z',arch);
 // 远处的绿门与后勤入口相接。
 const door=group(5.76,0,-9.57,yard),enamel=mat(0x45504a,.51,.16);
 box(0,1.19,0,1.37,2.38,.095,enamel,door);
 for(const x of [-.69,.69])box(x,1.21,.07,.076,2.41,.144,steel,door);
 for(const y of [.155,1.13,2.32])box(0,y,.061,1.38,.091,.075,steel,door);
 box(.46,1.05,.14,.19,.053,.116,steel,door);
 box(0,1.69,.076,.35,.18,.042,band,door);
 // 铁丝网离墙一小段距离，镂空的网眼与轮辐由同一束灯光投影。
 const wire=canvas(128,128,g=>{
   g.strokeStyle='#635744';g.lineWidth=7;g.beginPath();
   g.moveTo(0,0);g.lineTo(128,128);g.moveTo(128,0);g.lineTo(0,128);g.stroke();
 });
 wire.wrapS=wire.wrapT=T.RepeatWrapping;wire.repeat.set(17,11);
 const net=plane(-1.91,.94,-4.916,2.875,1.82,mat(0xcac1ad,.55,.3,{map:wire,side:T.DoubleSide,alphaTest:.3}),yard);
 net.rotation.x=-.087;net.castShadow=true;
 for(const x of [-3.35,-.47])rod(x,.94,-4.916,.026,1.88,steel,'y',yard).rotation.x=-.087;
 for(const y of [.055,1.849])rod(-1.91,y,-4.916-(y-.94)*.087,.023,2.91,steel,'x',yard);
 batch(yard);
 yard.traverse(o=>{
   if(!o.isMesh)return;
   if(o.material===steel)o.castShadow=true;
   if(o.material===brick||o.material===band||o.material===snow)o.receiveShadow=true;
 });
 buildTrainSide(kit,scene,s);
}

if(!service)arrival();
const props=service?buildServicePassage(kit,scene,s):buildYardProps(kit,scene,s);
targets.push(...props.lootTargets);
if(props.lid)targets.push(['crateLid','合上 · 器材箱',0,.029,.389,1.15,.074,.778,props.lid]);
const held=buildLampView(kit,camera,s);
// 与右手的灯分开。伸出左手时，雪粒先落进掌心，停留片刻再融化。
function catchSnow(){
 const wrist=group(0,0,0,camera),palm=group(0,0,0,wrist);
 wrist.name='接雪的手';wrist.visible=false;
 const skin=mat(0x794733,.86,0,{emissive:0xad6646,emissiveIntensity:.25});
 const seam=mat(0x392b25,.92,0,{emissive:0x312825});
 const wool=mat(0x493f34,.91,0,{emissiveIntensity:.38});
 const fabrics={escort_uniform:0x493f34,motorcycle_uniform:0x532b1a,cleaning_uniform:0x485865};
 function joint(a,b,r,m){
   const v=new T.Vector3(...a),d=new T.Vector3(...b).sub(v),p=v.addScaledVector(d,.5);
   rod(p.x,p.y,p.z,r,d.length(),m,'y',palm).quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
   oval(...b,r,r,r,m,palm);
 }
 joint([-.024,-.209,-.032],[-.006,-.082,-.011],.048,wool);
 joint([-.007,-.089,-.014],[-.005,-.075,-.011],.049,seam);
 joint([-.005,-.075,-.011],[0,-.032,0],.032,skin);
 oval(0,0,0,.045,.059,.019,skin,palm);
 oval(.023,-.008,.01,.021,.036,.013,skin,palm).rotation.z=-.38;
 for(let i=0;i<4;i++){
   const x=(i-1.5)*.021,r=.009+.001*(i>0),len=[.064,.081,.088,.079][i];
   const f=(i-1.5)*.01;
   const a=[x,.034,.002],b=[x+f*.47,.034+len*.54,-.002],c=[x+f*.83,.034+len*.82,.005];
   joint(a,b,r,skin);joint(b,c,r*.955,skin);joint(c,[x+f,.034+len,.014],r*.893,skin);
 }
 joint([.029,.006,.014],[.055,.021,.025],.014,skin);
 joint([.055,.021,.025],[.067,.044,.037],.0125,skin);
 batch(palm);
 const ice=basic(0xd5e3f6);
 const landings=[[-.021,.017],[.007,-.016],[.017,.02],[-.01,.005]];
 const grains=landings.map(([x,y])=>oval(x,y,.021,.003,.003,.003,ice,wrist));
 function show(action,reduced,free){
   wrist.visible=!!(free&&action?.id==='snow');
   if(!wrist.visible)return;
   const u=action.elapsed/action.duration;
   wool.emissive.setHex(fabrics[s.outfit]);wool.color.copy(wool.emissive).multiplyScalar(.48);
   const lift=reduced?1:Math.min(1,u*4,(1-u)*4);
   const h=Math.tan(camera.fov*pi/360)*.15;
   wrist.position.set(-.22*h*camera.aspect,h*(-1.76+1.45*Math.sin(lift*hp)),-.15);
   wrist.scale.setScalar(Math.min(3.43,4.15*camera.aspect)*h);
   wrist.rotation.set(-.32+.38*(1-lift),-.26,-.34);
   for(let i=0;i<grains.length;i++){
     const t=reduced?.03:u-.325-i*.093;
     grains[i].visible=t>-.19&&t<.202;
     grains[i].position.y=landings[i][1]+Math.max(0,-t)*1.28;
     grains[i].position.z=.021+Math.max(0,-t)*.5;
     grains[i].scale.setScalar(.0032*Math.min(1,Math.max(0,1-t*4.96)));
   }
 }
 return {wrist,show};
}
const hand=catchSnow();
const skyLight=new T.HemisphereLight(0xb6d4ff,0x9faac3,service?.125:.012);scene.add(skyLight);
place(new T.DirectionalLight(0x95bfff,service?.18:.026),-4,9,-9);
const hook=place(new T.PointLight(0xffae52,0,4.8,1.56),-6.86,1.43,-.87);
if(service)place(new T.PointLight(0xffc382,2.28,3.34,1.42),0,2.58,-4.5);
else{
 place(new T.PointLight(0xffcd89,3.15,5.76,1.55),-6.91,1.91,1.56);
 place(new T.PointLight(0x7396bc,.38,4.98,1.32),5.63,3.82,-2.39);
}
// 光强随距离衰减。透镜改变照亮范围、边缘清晰度和有效射程，保留灯体周围一圈散光。
const beam=new T.SpotLight(0xffdb94,0,10,.42,.5,1.14);
const bounce=new T.PointLight(0xffb960,0,3.95,1.45);
scene.add(beam,beam.target,bounce);
// 只让广场上手里的探灯投影。静止时复用同一张深度图，收灯后停止更新。
const shadow=beam.shadow,shadowSize=matchMedia('(pointer:coarse)').matches?512:1024;
shadow.mapSize.set(shadowSize,shadowSize);shadow.autoUpdate=false;
shadow.camera.near=.07;shadow.bias=-.00008;shadow.normalBias=.007;
const oldSource=new T.Vector3(),oldTarget=new T.Vector3();
let oldAngle=-1,oldCount=-1,wasMoving=false;
const tuning={
 none:[1.11,3.6,5.8,.88],
 low:[1.24,.49,3.1,.97],
 mirror:[.85,4.35,7.24,.79],
 convex:[[.73,4.9,7.5,.96],[.59,6.12,8.6,.87],[.415,8.6,10.2,.68],[.239,16.6,14.3,.33],[.37,10.2,10.6,.72]],
 concave:[[1.03,3.44,5.74,.73],[1.13,3.17,5.53,.74],[1.24,2.94,5.44,.75],[1.35,2.63,5.27,.77],[1.46,2.38,4.99,.8]]
};
function illuminate(t,reduced){
 const lamp=s.lit,low=lamp==='kerosene_lamp_low';
 const flicker=reduced?1:1+.075*Math.sin(t*18)+.11*Math.sin(t*7.54);
 hook.intensity=!service&&!s.taken.has('kerosene_lamp_low')?1.96*flicker:0;
 if(!lamp){beam.intensity=bounce.intensity=0;return}
 const [angle,power,range,edge]=s.lens?tuning[s.lens][s.step]:
  low?tuning.low:['reflector_kerosene_lamp','optical_kerosene_lamp'].includes(lamp)?tuning.mirror:tuning.none;
 // 光源从右手出发，落点仍在准星前。侧移时影子相对车轮和墙面产生视差。
 beam.position.set(.208,-.164,-.063).applyQuaternion(camera.quaternion).add(camera.position);
 beam.target.position.set(0,0,-3.25).applyQuaternion(camera.quaternion).add(camera.position);
 if(!service){
   const moving=!!s.gesture;
   if(moving||wasMoving||oldAngle!==angle||oldCount!==s.taken.size||
     oldSource.distanceToSquared(beam.position)>.00001||oldTarget.distanceToSquared(beam.target.position)>.00001){
     oldSource.copy(beam.position);oldTarget.copy(beam.target.position);
     oldAngle=angle;oldCount=s.taken.size;wasMoving=moving;
     beam.castShadow=shadow.needsUpdate=true;
   }
 }
 beam.angle=angle;beam.penumbra=edge;beam.distance=range;
 beam.intensity=power*(low?flicker:1);
 bounce.position.set(.135,-.16,-.32).applyQuaternion(camera.quaternion).add(camera.position);
 bounce.intensity=low?.268*flicker:s.lens==='convex'?.17:.74;
}
// 雪花只在小范围内更新，飘雪不跟随视角平移。
const count=service?475:1440,flakes=new Float32Array(count*3),winds=[];
for(let i=0;i<count;i++)winds.push([(rnd()-.5)*(service?6.4:18),rnd()*10,(rnd()-.5)*(service?12:16),.49+rnd()*.89]);
const geo=new T.BufferGeometry();
geo.setAttribute('position',new T.BufferAttribute(flakes,3));
const snowfield=new T.Points(geo,new T.PointsMaterial({color:0xc9e0f8,map:glow,size:.046,transparent:true,opacity:.88,depthWrite:false}));
snowfield.frustumCulled=false;scene.add(snowfield);
function update(t,dt,reduced,walking,free){
 if(free){
   snowCover(dt);
   if(s.gesture&&(s.gesture.elapsed+=dt)>=s.gesture.duration)s.gesture=null;
 }
 props.update(t,dt,reduced);
 held.update(t,dt,reduced,walking,free);
 hand.show(s.gesture,reduced,free);
 illuminate(t,reduced);
 snowfield.visible=!reduced;
 if(!reduced){
   for(let i=0;i<count;i++){
     const [a,b,c,d]=winds[i],y=10-(b+t*d)%10;
     flakes[i*3]=a+.23*Math.sin(c+t*.88)+.13*y;flakes[i*3+1]=y;flakes[i*3+2]=c+.15*Math.cos(t*d+a);
   }
   geo.attributes.position.needsUpdate=true;
 }
}
// 交还场景的统一释放流程，不让模型跟着相机回到车内。
function dispose(){shadow.dispose();scene.add(held.root,hand.wrist)}
return {update,dispose,solid,targets,spawn,footstep};
};
