// 站台侧车身。局部 X 轴沿列车，Z 轴向外，门槛下为坐标原点。
window.buildTrainSide=function(kit,scene,s){
'use strict';
const {T,group,box,rod,plane,mesh,mat,basic,canvas,rnd,batch}=kit;
const pi=Math.PI,hp=pi/2,up=new T.Vector3(0,1,0);
const car=group(-7.55,0,1.55,scene);car.rotation.y=hp;car.name='雪夜 · 押运列车';
function bar(p,a,b,r,m){
 const v=new T.Vector3(...a),d=new T.Vector3(...b).sub(v),mid=v.addScaledVector(d,.5);
 const o=rod(mid.x,mid.y,mid.z,r,d.length(),m,'y',p);o.quaternion.setFromUnitVectors(up,d.normalize());
}
function grain(c,w,h,amount){
 const data=c.getImageData(0,0,w,h),a=data.data;
 for(let i=0;i<a.length;i+=4){
   const v=(rnd()+rnd()-1)*amount;
   a[i]+=v;a[i+1]+=v;a[i+2]+=v;
 }
 c.putImageData(data,0,0);
}
const patina=canvas(384,384,(c,w,h)=>{
 c.fillStyle='#e6e4d7';c.fillRect(0,0,w,h);
 for(let i=0;i<1800;i++){
   c.fillStyle=i%4?'#47311b19':'#fffbed38';
   c.fillRect(rnd()*w,rnd()*h,.5+rnd()*2,.5+rnd()**4*63);
 }
 for(let i=0;i<180;i++){
   const x=rnd()*w,y=rnd()*h;
   c.fillStyle=i%2?'#70644c63':'#37302475';
   for(let j=0;j<5;j++)c.fillRect(x+rnd()*4,y+rnd()*4,.8+rnd()*2,.5+rnd()*2);
 }
 grain(c,w,h,33);
});
const painted=(color,rough=.61,metal=.2)=>mat(color,rough,metal,{map:patina,bumpMap:patina,bumpScale:.0014});
const black=painted(0x202728,.73,.33),iron=painted(0x5a5c5b,.52,.49),steel=painted(0xb4aea1,.4,.57),
 green=painted(0x28433d,.54,.25),trim=painted(0x395449),brass=painted(0xce9f54,.4,.48),frost=painted(0xdfebfa,.96,0);
const stain=basic(0x121713),dark=basic(0x090d0e);
const snowEdge=canvas(512,64,(g,w,h)=>{
 for(let i=0;i<w;i++){
  const top=17+Math.sin(i*.036)*3+Math.sin(i*.126)*2+rnd()*3,bottom=36+rnd()*5;
  g.fillStyle='#b1bdcb';g.fillRect(i,top,1,bottom-top);
  g.fillStyle='#d5e5ec';g.fillRect(i,top,1,5+rnd()*11);
 }
});
const snow=mat(0xffffff,.9,0,{map:snowEdge,alphaTest:.51});
const fade=canvas(128,128,g=>{
 const grad=g.createRadialGradient(64,64,0,64,64,64);
 grad.addColorStop(0,'#fff');grad.addColorStop(.48,'#ffffff70');grad.addColorStop(1,'#ffffff00');
 g.fillStyle=grad;g.fillRect(0,0,128,128);
});
const halo=basic(0xffbc67,{map:fade,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.18});
function panes(lit,offset){
 const texture=canvas(320,320,(g,w,h)=>{
   const grad=g.createRadialGradient(offset,91,7,offset,87,268);
   grad.addColorStop(0,lit?'#fff5c5':'#2d3a43');grad.addColorStop(.32,lit?'#f5c384':'#26313b');
   grad.addColorStop(.75,lit?'#995328':'#17202a');grad.addColorStop(1,lit?'#532815':'#12191c');
   g.fillStyle=grad;g.fillRect(0,0,w,h);
   g.fillStyle='#22190eba';
   for(const y of [43,76])g.fillRect(0,y,w,6);
   for(const x of [13,240,294])g.fillRect(x,40,5,39);
   for(let side=0;side<=1;side++){
     g.save();if(side){g.translate(w,0);g.scale(-1,1)}
     const drape=20+rnd()*71;
     for(let i=0;i<drape;i++){
       g.strokeStyle='hsla(22,47%,'+(13+Math.sin(i*.277)*4)+'%,.88)';
       g.beginPath();g.moveTo(i,0);g.quadraticCurveTo(i*.3,125,i*.52,207);g.lineTo(i*.75,320);g.stroke();
     }
     g.restore();
   }
   const border=g.createLinearGradient(0,0,0,h);border.addColorStop(0,'#160d0675');
   border.addColorStop(.3,'#41220d00');border.addColorStop(.82,'#5c4c3933');border.addColorStop(1,'#dce3e588');
   g.fillStyle=border;g.fillRect(0,0,w,h);
   for(let i=0;i<1537;i++){
     const x=rnd()*w,y=i%2?rnd()*h:h-rnd()**3*66;
     g.fillStyle=i%3?'#fffde52d':'#423c3915';g.fillRect(x,y,rnd()*2.2,1+rnd()**6*48);
   }
   grain(g,w,h,18);
 });
 return basic(0xffffff,{map:texture});
}
const glass=[panes(true,86),panes(true,192),panes(false,136)];
function lightWindow(p,x,style){
 const w=1.117,h=1.088,y=2.542;
 box(x,y,.022,w+.18,h+.136,.044,black,p);
 plane(x,y,.052,w,h,glass[style],p);
 for(let a of [-1,1]){
   box(x+a*(w+.05)/2,y,.06,.061,h+.081,.055,trim,p);
   box(x+a*(w-.016)/2,y,.086,.019,h,.02,brass,p);
   box(x,y+a*(h+.033)/2,.073,w+.099,.057,.055,trim,p);
   box(x,y+a*h/2,.095,w+.046,.014,.018,brass,p);
 }
 box(x,y+.253,.079,w,.031,.034,black,p);
 box(x,y-.59,.083,w+.231,.061,.157,trim,p);
 plane(x,y-.55,.165,w+.225,.123,snow,p);
 if(style!==2)plane(x,y+.16,.14,2.26,1.71,halo,p);
}
function rivets(p,x){
 for(let j=0;j<=13;j++)rod(x,1.171+j*.168,.045,.0125,.019,j%5?iron:brass,'z',p);
}
for(const side of [-1,1]){
 const count=12,w=1.79;
 for(let i=0;i<count;i++){
   const x=side*(.7+(i+.5)*w);
   box(x,2.297,-.11,w+.002,2.449,.225,green,car);
   box(x-side*w*.5,2.295,.016,.048,2.432,.037,trim,car);
   if(i<5)rivets(car,x-side*w*.5);
   if(i>0||side<0)lightWindow(car,x,((i===2&&side<0)||i%4===3)?2:i%2);
   else{
     box(x,2.815,.016,.658,.302,.047,black,car);
     for(let j=0;j<6;j++)box(x,2.701+j*.043,.053,.619,.023,.049,trim,car).rotation.x=.326;
   }
 }
 const middle=side*(.7+count*w/2);
 for(const y of [1.151,1.815,1.864,3.328])box(middle,y,.034,count*w,.015,.023,brass,car);
 box(middle,1.091,-.014,count*w,.129,.165,black,car);
 box(middle,3.448,.027,count*w,.126,.152,trim,car);
 box(middle,3.516,.063,count*w,.036,.127,frost,car);
}
const length=44.4;
box(0,.896,-1.481,length,.337,2.89,black,car);
box(0,1.036,-1.509,length,.08,3.033,iron,car);
box(0,2.284,-3,length,2.582,.18,green,car);
box(0,3.46,-1.489,length,.28,3.023,green,car);
// 弧顶积雪，弧线在两侧雨槽处折落。
for(let i=0;i<22;i++){
 const a=(i+.5)*pi/22,dy=.566*Math.cos(a),dz=-1.63*Math.sin(a);
 const y=3.467+.566*Math.sin(a),z=-1.494+1.63*Math.cos(a),angle=Math.atan2(dy,-dz);
 box(0,y,z,length,.109,.147*Math.hypot(dy,dz),i<2||i>19?iron:frost,car).rotation.x=angle;
}
for(let x=-18;x<=18;x+=4.02){
 rod(x,4.04,-1.536,.174,.323,black,'y',car);rod(x,4.218,-1.536,.279,.086,iron,'y',car);
 rod(x,4.289,-1.536,.301,.058,frost,'y',car);
}
for(let z of [-.53,-2.48]){
 box(0,.075,z,length,.119,.095,iron,car);
 box(0,.018,z,length,.03,.196,black,car);
}
for(let x=-18;x<=17;x+=7.15){
 const truck=group(x,0,0,car);
 box(0,.682,-.491,3.949,.226,.411,iron,truck);
 for(const side of [-1,1]){
   const u=1.074*side;
   rod(u,.549,-.558,.469,.136,black,'z',truck);
   rod(u,.549,-.473,.383,.045,iron,'z',truck);
   rod(u,.549,-.444,.351,.032,black,'z',truck);
   rod(u,.549,-.339,.12,.238,steel,'z',truck);
   box(u,.539,-.248,.32,.274,.263,iron,truck);
   box(u,.53,-.104,.282,.203,.036,black,truck);
   for(const sign of [-1,1])rod(u+sign*.087,.53,-.072,.044,.046,steel,'z',truck);
 }
 for(let i=0;i<5;i++)box(0,.437+i*.044,-.263,1.22-i*.104,.031,.253,i%2?iron:black,truck);
 box(0,.524,-.132,.173,.227,.054,iron,truck);
}
// 门洞内部有实深，隔板、行李架和顶灯都从门外可见。
const pine=mat(0x603d24,.6,.1,{map:patina,emissive:0x381f0f});
const pineEdge=mat(0x986437,.51,.1,{map:patina,emissive:0x76421f});
const lamp=basic(0xffdfa1),warm=basic(0x97592d),inside=basic(0x573521);
box(0,2.248,-2.223,1.954,2.541,.19,pine,car);
for(let i=-5;i<=5;i++){
 box(i*.177,2.185,-2.088,.164,2.292,.089,i%2?pine:inside,car);
}
for(let j=0;j<9;j++)box(0,1.084,-.132-.24*j,1.704,.061,.234,j%2?pineEdge:warm,car);
for(let y of [1.189,1.962,2.04,3.039])box(0,y,-2.034,1.728,.064,.073,pineEdge,car);
box(0,1.418,-1.764,1.554,.142,.445,pine,car);
box(0,1.49,-1.764,1.597,.102,.462,pineEdge,car);
box(0,1.746,-1.977,1.579,.37,.108,pine,car);
rod(0,2.956,-1.657,.019,1.747,brass,'x',car);
for(let side of [-1,1]){
 box(side*.893,2.225,-1.07,.092,2.308,2.182,pine,car);
 rod(side*.669,2.952,-1.833,.019,.447,brass,'z',car);
 box(side*.662,2.24,-.11,.103,2.508,.372,trim,car);
 box(side*.624,2.16,.084,.029,2.21,.026,brass,car);
 for(let j=0;j<12;j++)rod(side*.677,1.187+j*.181,.082,.015,.024,steel,'z',car);
}
rod(0,2.614,-1.984,.177,.145,brass,'y',car);
rod(0,2.464,-1.946,.137,.272,lamp,'y',car);
rod(0,2.32,-1.946,.156,.034,brass,'y',car);
for(let side of [-1,1])rod(side*.087,2.478,-1.831,.011,.314,black,'y',car);
const haze=basic(0xffb761,{map:fade,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.61});
plane(0,2.475,-1.75,2.125,1.873,haze,car);
box(0,3.349,-.049,1.49,.239,.241,trim,car);
box(0,3.254,.074,1.49,.033,.067,brass,car);
box(0,3.505,.009,1.457,.103,.24,iron,car);
box(0,3.562,.022,1.453,.036,.249,frost,car);
// 门板向内推开，金属把手留在门框边。
const hinge=group(.602,1.116,-.069,car);
hinge.rotation.y=-1.254;
box(-.591,1.052,0,1.178,2.096,.085,green,hinge);
box(-.591,1.49,.066,.87,.788,.05,black,hinge);
plane(-.591,1.49,.095,.779,.7,glass[1],hinge);
box(-.591,.5,.04,.924,.702,.035,trim,hinge);
for(let side of [-1,1]){
 box(-.591+side*.489,.52,.069,.032,.793,.027,brass,hinge);
 box(-.591,.52+side*.391,.069,1.008,.027,.027,brass,hinge);
}
box(-1.064,1.033,.071,.091,.232,.05,brass,hinge);
rod(-1.064,1.09,.13,.026,.116,brass,'z',hinge);
rod(-.989,1.09,.186,.023,.186,brass,'x',hinge);
box(0,1.107,.056,1.371,.055,.277,brass,car);
const tread=canvas(512,128,(g,w,h)=>{
 g.fillStyle='#9c9585';g.fillRect(0,0,w,h);
 for(let i=0;i<35;i++)for(let j=0;j<10;j++){
   g.fillStyle='#443e33';g.save();g.translate(i*16,j*16);g.rotate((j+i)%2?.79:-.79);
   g.fillRect(-5,-2,10,4);g.fillStyle='#d2d6d4';g.fillRect(-5,-2,10,1);g.restore();
 }
 grain(g,w,h,48);
});
const grip=mat(0xaaa399,.7,.31,{map:tread,bumpMap:tread,bumpScale:.01});
for(let i=0;i<4;i++){
 const y=.873-.231*i,z=.263+i*.287;
 box(0,y,z,1.143,.073,.292,iron,car);
 plane(0,y+.038,z,1.118,.284,grip,car).rotation.x=-hp;
 box(0,y+.02,z+.144,1.128,.023,.03,steel,car);
 for(let a of [-1,1]){
   box(a*.536,y+.047,z,.1,.021,.271,frost,car);
   rod(a*.452,y,z+.147,.013,.013,black,'z',car);
 }
}
for(const side of [-1,1]){
 const x=.596*side;
 box(x,.5,.687,.072,.144,1.578,black,car).rotation.x=.673;
 rod(x,1.909,.196,.027,.286,brass,'y',car);
 bar(car,[x,2.05,.195],[side*.675,2.114,.074],.026,brass);
 bar(car,[x,1.772,.195],[x,1.772,.086],.023,brass);
 bar(car,[x,1.779,.197],[x,.976,1.172],.028,brass);
 rod(x,.552,1.172,.027,.842,iron,'y',car);
 for(let y of [.227,.894,.971])rod(x,y,1.172,.043,.051,brass,'y',car);
 for(let j=0;j<3;j++)rod(x,1.255-j*.231,.244+j*.284,.017,.975,iron,'y',car);
 box(side*.669,1.956,.081,.076,.389,.036,iron,car);
}
const shadow=basic(0x0b0605,{map:fade,transparent:true,opacity:.84,depthWrite:false});
plane(0,.013,.51,2.668,2.693,shadow,car).rotation.x=-hp;
plane(0,2.23,.102,1.932,2.649,halo,car);
batch(car);
return car;
};
