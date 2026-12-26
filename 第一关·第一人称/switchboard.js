/* 第九节车厢。各机壳的背面中心是安装点，+Z 指向过道。 */
window.buildSwitchboard=function(kit){
'use strict';
const {T,group,box,rod,oval,plane,canvas,mat,basic,shadow,ring,bolt,plate,iron,gold,brass,black,rnd,batch}=kit;
const buzzer=new T.Group(),circuit=new T.Group();
buzzer.name='蜂鸣器'; circuit.name='电路箱';
const sides=[-1,1],pi=Math.PI;
const patina=canvas(256,256,(g,w,h)=>{
 g.fillStyle='#dbd5bf';g.fillRect(0,0,w,h);
 for(let i=0;i<7600;i++){
   g.fillStyle=i%3?'#12100e31':'#fffbdb59';
   g.fillRect(rnd()*w,rnd()*h,rnd()**6*16+1,rnd()+.4);
 }
});
const enamel=(c,r=.48,m=.38)=>mat(c,r,m,{map:patina});
const green=enamel(0x617161),red=enamel(0xab412b),copper=enamel(0xe98953,.38,.53),
 ivory=enamel(0xf4e2bc,.39,.12),steel=enamel(0x998f7e),ruby=mat(0x800d06,.27,.19,{emissive:0xff2807,emissiveIntensity:.18});
function housing(parent,w,h,finish){
 shadow(0,-.055,.003,w*1.84,h*1.65,parent);
 box(0,0,.019,w,h,.037,iron,parent);
 box(0,0,.044,w-.026,h-.026,.026,black,parent);
 for(const s of sides){
   box(s*(w/2-.025),0,.103,.025,h-.026,.139,finish,parent);
   box(0,s*(h/2-.025),.103,w-.024,.025,.139,finish,parent);
   box(s*(w/2-.025),0,.17,.022,h-.032,.012,brass,parent);
   box(0,s*(h/2-.025),.17,w-.032,.022,.012,brass,parent);
   rod(s*w*.25,-h*.5-.017,.09,.028,.052,brass,'y',parent);
   rod(s*w*.25,-h*.5-.075,.09,.014,.113,black,'y',parent);
 }
}
function corners(p,w,h,z){
 for(const i of sides)for(const j of sides)bolt(i*(w/2-.031),j*(h/2-.031),z,p,gold,.014);
}
function winding(parent,x,y,z,length,r){
 rod(x,y,z,r,length,black,'x',parent);
 for(const s of sides)rod(x+s*length*.46,y,z,r*1.32,.013,ivory,'x',parent);
 for(let j=-7;j<=7;j++)rod(x+j*length*.052,y,z,r*1.09,length*.043,copper,'x',parent);
}
// 警铃的冲孔防护网留在上部。只有下方四颗螺钉固定的检查盖可以拆开。
const bell=group(0,0,0,buzzer);
housing(bell,.48,.50,red);
box(0,.086,.117,.411,.252,.116,red,bell);
rod(0,.088,.181,.129,.026,iron,'z',bell);
rod(0,.088,.202,.116,.024,black,'z',bell);
ring(0,.088,.22,.119,.008,brass,bell);
for(let i=-4;i<=4;i++){
 const y=i*.022;
 box(0,.088+y,.222,2*Math.sqrt(.112**2-y*y),.011,.015,steel,bell);
}
rod(0,.088,.235,.036,.025,brass,'z',bell);
oval(0,.088,.249,.025,.025,.012,ruby,bell);
for(const s of sides){
 rod(.16*s,.091,.183,.021,.013,iron,'z',bell);
 bolt(.16*s,.091,.192,bell,brass,.015);
}
plate(0,-.13,.092,.358,.14,[['DEUTSCHE REICHSBAHN',.23,.16],['SPERR   ·   SUMMER',.52,.21],['WERK   1940    /    DR   09',.79,.106]],false,bell);
const hatch=group(0,-.212,.182,buzzer);
const cover=group(0,.081,0,hatch);
box(0,0,0,.409,.161,.019,red,cover);
plate(0,0,.01,.279,.082,[['S U M M E R',.39,.35],['DR   ·   Nr.  4719',.716,.18]],true,cover);
corners(cover,.409,.161,.012);
batch(bell);batch(hatch);
// 继电器和相互绝缘的两组端子。接点顺序与手记电路图一致。
const cabinet=group(0,0,0,circuit);
housing(cabinet,.62,.72,green);
box(0,0,.067,.533,.633,.018,iron,cabinet);
box(0,0,.079,.512,.606,.011,black,cabinet);
for(const s of sides){
 rod(s*.235,0,.101,.006,.566,copper,'y',cabinet);
 for(const y of [-.26,.096,.262])rod(s*.235,y,.105,.014,.032,ivory,'z',cabinet);
}
winding(cabinet,-.12,.215,.115,.173,.032);
winding(cabinet,.12,.215,.115,.173,.032);
for(const s of sides){
 box(s*.12,.154,.109,.155,.014,.028,steel,cabinet);
 for(const x of [-.06,.06])bolt(s*.12+x,.154,.125,cabinet,brass,.009);
}
const contacts={C:[-.116,.047],B:[-.116,-.087],A:[-.116,-.221],D:[.116,-.221]};
const labels=canvas(512,606,g=>{
 g.fillStyle='#342820';g.fillRect(0,0,512,606);
 g.strokeStyle='#b98946';g.lineWidth=3;
 g.strokeRect(6,6,500,594);
 g.beginPath();g.moveTo(256,15);g.lineTo(256,590);g.stroke();
 g.fillStyle='#f6dda2';g.textAlign='center';g.font='bold 45px Georgia';
 for(const [letter,[x,y]] of Object.entries(contacts))g.fillText(letter,256+1000*x,269-1000*y);
});
plane(0,0,.086,.512,.606,mat(0xffefce,.74,.1,{map:labels,emissiveMap:labels,emissive:0xffda9b,emissiveIntensity:.47}),cabinet);
const links={};
for(const [letter,[x,y]] of Object.entries(contacts)){
 for(const s of sides){
   const u=x+s*.064;
   rod(u,y,.099,.029,.023,ivory,'z',cabinet);
   rod(u,y,.127,.02,.037,brass,'z',cabinet);
   bolt(u,y,.147,cabinet,gold,.015);
   rod(x+s*.091,y,.1,.004,.054,copper,'x',cabinet);
 }
 links[letter]=box(x,y,.126,.124,.014,.009,brass,circuit);
}
for(const x of [.078,.157]){
 rod(x,-.025,.118,.024,.19,ivory,'y',cabinet);
 for(const y of [-.12,.072])rod(x,y,.118,.027,.036,brass,'y',cabinet);
 rod(x,-.024,.118,.025,.048,red,'y',cabinet);
}
const graphite=rod(0,0,.136,.007,.121,mat(0x66626a,.54,.33),'x',circuit);
const pivot=group(-.29,0,.184,circuit),lid=group(.29,0,0,pivot);
box(0,0,0,.578,.683,.023,green,lid);
box(0,0,.013,.508,.619,.012,iron,lid);
box(0,0,.019,.49,.601,.01,green,lid);
corners(lid,.578,.683,.016);
for(const s of sides){
 rod(-.29,s*.223,0,.016,.125,brass,'y',lid);
 box(-.26,s*.223,.021,.061,.051,.01,brass,lid);
 box(.194,s*.064,.047,.026,.019,.054,brass,lid);
}
rod(.194,0,.075,.013,.156,gold,'y',lid);
plate(0,.226,.026,.36,.079,[['S C H A L T K A S T E N',.5,.36]],false,lid);
// 瓷质三角警示牌与盖板内侧的加强筋。
const sign=canvas(256,224,(g,w,h)=>{
 g.beginPath();g.moveTo(128,4);g.lineTo(252,219);g.lineTo(4,219);g.closePath();
 g.fillStyle='#deb450';g.fill();g.lineJoin='round';g.lineWidth=9;g.strokeStyle='#251c10';g.stroke();
 g.fillStyle='#201a11';g.beginPath();g.moveTo(137,56);g.lineTo(91,137);g.lineTo(126,127);
 g.lineTo(104,194);g.lineTo(168,101);g.lineTo(131,111);g.lineTo(157,56);g.fill();
});
plane(0,.027,.026,.196,.171,mat(0xfff2dc,.56,.08,{map:sign,alphaTest:.5,emissiveMap:sign,emissive:0xffc879,emissiveIntensity:.39}),lid);
for(let j=0;j<5;j++){
 const y=-.134-j*.027;
 box(0,y,.026,.324,.013,.004,black,lid);
 box(0,y+.006,.031,.328,.009,.013,steel,lid);
}
for(const s of sides)box(s*.214,0,-.019,.021,.578,.018,iron,lid);
batch(cabinet);batch(pivot);
let previous=0;
function update(t,reduced,state){
 const dt=Math.max(0,t-previous);previous=t;
 const amount=reduced?1:1-Math.exp(-dt*9);
 pivot.rotation.y+=((state.circuitOpen?-2.83:0)-pivot.rotation.y)*amount;
 hatch.rotation.x+=((state.buzzerOpen?2.79:0)-hatch.rotation.x)*amount;
 const pos=state.position;
 graphite.visible=!!contacts[pos];
 if(graphite.visible)graphite.position.set(...contacts[pos],.136);
 for(const name in links)links[name].visible=name!==pos;
 ruby.emissiveIntensity=state.alarm?(reduced?3:3+1.8*Math.sin(t*12)):.18;
}
return {buzzer,circuit,update};
};
