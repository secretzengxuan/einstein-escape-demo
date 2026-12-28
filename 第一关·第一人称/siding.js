// 下车前从半掩的出口看到的专用线。远处有岗楼和围墙，始终从车内取景。
window.buildSiding=function(kit,scene){
'use strict';
const {T,group,box,plane,rod,basic,iron,brass,black,batch,rnd,canvas}=kit;
const yard=group(5.4,0,1.53,scene);
yard.name='夜间专用线';
yard.rotation.y=-Math.PI/2;
const frost=basic(0x75879a),dark=basic(0x0c1522),wall=basic(0x1a2838),concrete=basic(0x323e4a);
const warm=basic(0xf7c680),dim=basic(0x9a7250);
const mist=canvas(384,256,(g,w,h)=>{
 const grad=g.createLinearGradient(0,0,0,h);
 ['#0a1321','#182e4b','#4b6074','#2d4455'].forEach((c,i)=>grad.addColorStop(i/3,c));
 g.fillStyle=grad;g.fillRect(0,0,w,h);
 for(let i=0;i<3400;i++){
   g.fillStyle='rgba(192,201,232,'+(.09*rnd())+')';g.fillRect(rnd()*w,rnd()*h,1,1);
 }
});
plane(0,11,-49,164,81,basic(0xffffff,{map:mist}),yard);
box(0,-1.34,-24,144,.15,49,basic(0x41556c),yard);
for(let i=0;i<4;i++){
 box(0,-.18-i*.29,-.18-i*.29,1.12,.097,.31,iron,yard);
 box(0,-.124-i*.29,-.16-i*.29,1.115,.019,.123,frost,yard);
}
for(let side of [-1,1]){
 rod(.575*side,.265,-.85,.036,1.77,brass,'z',yard).rotation.x=-.66;
 rod(.575*side,-.43,-1.54,.035,.66,black,'y',yard);
}
for(let i=-15;i<=15;i++){
 box(i*1.69,.69,-13,1.7,4,.18,wall,yard);
 box(i*1.69+.83,.74,-12.87,.139,4.1,.26,concrete,yard);
 rod(i*1.69+.83,3,-12.84,.024,.69,black,'y',yard);
 box(i*1.69,2.71,-13,1.705,.065,.35,frost,yard);
}
for(let y of [2.89,3.13,3.31])rod(0,y,-12.84,.018,52,black,'x',yard);
for(let x of [-22,-8,9,19]){
 const h=8+rnd()*6;
 box(x,h*.5-2,-29,14,h,5,dark,yard);
 for(let i=-3;i<=3;i++)for(let j=1;j<h-2;j+=2){
   box(x+i*1.61,j,-26.48,.85,1.27,.04,rnd()<.12?dim:wall,yard);
   box(x+i*1.61,j,-26.43,.05,1.27,.05,dark,yard);
 }
}
for(let x of [-7.6,-1.93,8.6]){
 const post=group(x,0,-10.5,yard);
 for(let i of [-1,1]){
   box(i*.84,2.15,0,.163,7.2,.16,dark,post);
   box(0,2.32,0,.12,4.8,.16,dark,post).rotation.z=i*.367;
 }
 box(0,5,0,2.09,1.45,1.7,wall,post);
 box(0,5.28,.86,1.98,.703,.04,warm,post);
 for(let i of [-1,0,1])box(.93*i,5.218,.91,.097,.803,.11,dark,post);
 box(0,5.811,0,2.59,.185,2.06,dark,post);
 box(0,5.911,0,2.64,.04,2.12,frost,post);
 box(0,4.22,0,2.46,.22,2,dark,post);
}
batch(yard);
const pos=new Float32Array(750*3),speed=[];
for(let i=0;i<pos.length;i+=3){
 pos[i]=rnd()*12-6;pos[i+1]=rnd()*7-1.5;pos[i+2]=-.16-rnd()*9;speed.push(.52+rnd());
}
const geo=new T.BufferGeometry();
geo.setAttribute('position',new T.BufferAttribute(pos,3));
const flakes=new T.Points(geo,new T.PointsMaterial({color:0xd3edff,size:.025,opacity:.7,transparent:true,depthWrite:false}));
flakes.frustumCulled=false;yard.add(flakes);
const spill=new T.PointLight(0x97c6ff,0,3.4,1.85);
spill.position.set(4.93,1.72,1.38);scene.add(spill);
return {update(t,reduced,s){
 yard.visible=s.safe||s.doorOpen;
 spill.intensity=yard.visible?(s.hidden?1.05:2.53):0;
 flakes.visible=!reduced;
 if(!reduced&&yard.visible){
   for(let i=0;i<speed.length;i++){
     pos[3*i+1]=5.5-((i*1.348+t*speed[i])%7);
     pos[3*i]=(i*1.759%12)-6+Math.sin(i+t*.78)*.53;
   }
   geo.attributes.position.needsUpdate=true;
 }
}};
};
