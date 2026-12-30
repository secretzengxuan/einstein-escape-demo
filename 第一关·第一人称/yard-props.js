// 广场近景。道具各有自己的活动组，取空后仍保留容器、固定件与破损处。
window.buildYardProps=function(kit,scene,s){
'use strict';
const {T,group,box,rod,oval,plane,mesh,mat,basic,canvas,rnd,batch}=kit;
const pi=Math.PI,hp=pi/2,both=[-1,1],up=new T.Vector3(0,1,0);
const removable=new Map(),rings=new Map();
function item(id,p){
 const o=group(0,0,0,p);o.name=id;removable.set(id,o);return o;
}
// 命中体跟着可取部件，不跟着整辆车或整堆杂物。角度也在零件自己的坐标系内判断。
const lootTargets=[],eye=new T.Vector3();
function pickup(node,x,y,z,w,h,d,exposed){
 lootTargets.push([node.name,'',x,y,z,w,h,d,node,()=>
   !s.taken.has(node.name)&&node.visible&&(!exposed||exposed(node.worldToLocal(eye.copy(kit.viewer.position))))]);
}
function line(p,m,r,start,end){
 const a=new T.Vector3(...start),b=new T.Vector3(...end),c=a.clone().lerp(b,.5);
 const stick=rod(c.x,c.y,c.z,r,a.distanceTo(b),m,'y',p);
 stick.quaternion.setFromUnitVectors(up,b.sub(a).normalize());
 return stick;
}
function bend(p,m,r,...points){
 const curve=new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...q)));
 return mesh(new T.TubeGeometry(curve,points.length*4,r,7,false),m,0,0,0,p);
}
function hoop(p,m,x,y,z,r,t,axis='z',arc=pi*2){
 const key=[r,t,arc].join('-');
 if(!rings.has(key))rings.set(key,new T.TorusGeometry(r,t,8,r>.15?44:24,arc));
 const q=mesh(rings.get(key),m,x,y,z,p);
 if(axis==='x')q.rotation.y=hp;
 if(axis==='y')q.rotation.x=hp;
 return q;
}
function turned(p,m,profile){
 return mesh(new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),32),m,0,0,0,p);
}
function grunge(c,w,h,lines){
 for(let i=0;i<2300;i++){
   c.fillStyle=i%3?'#241a133a':'#fff3d443';
   c.fillRect(w*rnd(),h*rnd(),rnd()**4*lines+.55,.5+rnd()*1.5);
 }
}
const grain=canvas(256,256,(c,w,h)=>{
 c.fillStyle='#e6ded0';c.fillRect(0,0,w,h);
 grunge(c,w,h,9);
 for(let i=0;i<90;i++){
   const x=rnd()*w,y=rnd()*h;
   c.fillStyle='#492c1542';c.fillRect(x,y,1.5+rnd()*3,rnd()*3);
 }
});
const timber=canvas(512,128,(c,w,h)=>{
 c.fillStyle='#d4b492';c.fillRect(0,0,w,h);
 for(let i=0;i<260;i++){
   const y=rnd()*h,x=rnd()*w*.62-110;
   c.strokeStyle=i%4?'#52352135':'#ffecd441';c.lineWidth=.34+rnd()*2.4;
   c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+184,y+7*rnd(),x+210,y-5*rnd(),x+327,y);c.stroke();
 }
 grunge(c,w,h,72);
});
const worn=(color,r=.55,m=.38)=>mat(color,r,m,{map:grain,bumpMap:grain,bumpScale:.0014});
const plank=(color)=>mat(color,.88,.012,{map:timber,bumpMap:timber,bumpScale:.005});
const steel=worn(0x9da3a6,.35,.61),oil=worn(0x3b3933,.51,.45),iron=worn(0x636469,.46,.48);
const alloy=worn(0xbfc0b7,.29,.49),dark=mat(0x151614,.83),rubber=worn(0x262627,.87,.02);
const enamel=worn(0x50574f,.32,.47),brass=worn(0xd4a358,.39,.54),oxide=worn(0x794f34,.72,.34);
const hide=worn(0x59392d,.53,.07),belt=worn(0x896146,.72,.04),paper=worn(0xe4ce9d,.95,.02);
const boards=[plank(0xb2865e),plank(0x98755a),plank(0x876043)],snow=mat(0xa4adbb,.96);
const blur=canvas(128,128,c=>{
 const fill=c.createRadialGradient(64,64,2,64,64,64);
 ['#fff','#ffffffc9','#ffffff42','#ffffff0e','#ffffff00'].forEach((v,i)=>fill.addColorStop(i/4,v));
 c.fillStyle=fill;c.fillRect(0,0,128,128);
});
const shadow=basic(0x040303,{map:blur,transparent:true,opacity:.87,depthWrite:false});
function shade(x,z,w,d){plane(x,.009,z,w,d,shadow,scene).rotation.x=-hp}
function plaque(p,x,y,z,w,h,word){
 const ink=canvas(384,104,(c,w,h)=>{
   c.fillStyle='#d7c69e';c.fillRect(0,0,w,h);
   c.fillStyle=c.strokeStyle='#382d21';c.lineWidth=4;c.strokeRect(8,7,w-16,h-14);
   c.textAlign='center';c.font='bold 51px Georgia';c.fillText(word,w*.5,70,w-30);
   grunge(c,w,h,21);
 });
 plane(x,y,z,w,h,mat(0xffffff,.84,.04,{map:ink}),p);
}

// 从车厢伸出的锻铁托臂，煤油灯的提梁挂在末端的弯钩上。
const bracket=group(-7.1,1.42,-.88,scene);
bracket.rotation.y=hp;
box(0,.247,-.425,.148,.382,.045,oil,bracket);
for(const side of both)for(const y of [.11,.38])rod(.051*side,y,-.393,.012,.024,steel,'z',bracket);
rod(0,.337,-.223,.019,.445,oil,'z',bracket);
line(bracket,iron,.014,[0,.129,-.417],[0,.337,-.134]);
for(const z of [-.37,-.095,-.02])rod(0,.337,z,.027,.024,brass,'z',bracket);
bend(bracket,iron,.011,[0,.337,-.05],[0,.331,-.003],[0,.267,.012],[0,.249,0],[0,.255,-.028],[0,.284,-.035]);
batch(bracket);
const lamp=item('kerosene_lamp_low',bracket);
bend(lamp,steel,.0046,[-.109,.093,0],[-.134,.207,0],[-.065,.262,0],[0,.265,0],[.065,.262,0],[.134,.207,0],[.109,.093,0]);
turned(lamp,oil,[[.001,-.201],[.104,-.201],[.11,-.187],[.107,-.159],[.095,-.129],[.061,-.114],[.052,-.08],[.035,-.065],[0,-.065]]);
turned(lamp,iron,[[0,.103],[.094,.103],[.1,.114],[.066,.135],[.056,.177],[.06,.181],[.055,.19],[0,.19]]);
for(const [y,r] of [[-.19,.11],[-.118,.073],[-.085,.063],[.113,.098],[.163,.059],[.187,.056]])hoop(lamp,brass,0,y,0,r,.0048,'y');
for(const side of both){
 bend(lamp,iron,.014,[side*.077,-.139,0],[side*.11,-.081,0],[side*.112,.081,0],[side*.083,.142,0],[side*.054,.148,0]);
 rod(side*.11,.092,0,.018,.045,brass,'z',lamp);
 bend(lamp,steel,.0028,[-.103,.083,0],[-.041,.04,side*.077],[.055,-.021,side*.073],[.109,-.069,0]);
}
for(let i=0;i<10;i++)rod(.061*Math.sin(i*.628),.142,.061*Math.cos(i*.628),.007,.014,dark,'y',lamp);
rod(.063,-.112,.05,.021,.021,brass,'y',lamp).rotation.z=-.25;
rod(0,-.054,0,.023,.027,brass,'y',lamp);
rod(0,-.037,0,.006,.018,dark,'y',lamp);
const glass=mat(0xffbc69,.16,.09,{transparent:true,opacity:.27,depthWrite:false,side:T.DoubleSide});
turned(lamp,glass,[[.057,-.083],[.082,-.039],[.083,.003],[.067,.083],[.059,.103]]);
const wick=group(0,-.035,0,lamp);
const glow=basic(0xffa341,{transparent:true,opacity:.91,depthWrite:false,blending:T.AdditiveBlending});
oval(0,.032,0,.018,.041,.017,glow,wick);
oval(0,.021,0,.012,.026,.012,basic(0xfff4bd),wick);
const aura=new T.Sprite(new T.SpriteMaterial({map:blur,color:0xff9a36,opacity:.77,depthWrite:false,blending:T.AdditiveBlending}));
aura.scale.set(.8,.93,1);wick.add(aura);aura.position.y=.038;
pickup(lamp,0,.011,0,.266,.436,.22);

// 破灯的油壶、钝口空罐和散落木板。
const pile=group(-6.85,0,-2.55,scene);
pile.rotation.y=1.26;
shade(-6.85,-2.55,1.95,1.93);
const tin=worn(0x727770,.51,.53);
for(const [x,y,z,az] of [[-.34,.226,-.233,0],[.328,.129,-.05,-1.2],[-.283,.088,.285,1.61],[.043,.184,-.153,.23]]){
 const can=group(x,y,z,pile);can.rotation.z=az;can.rotation.y=x*1.7;
 can.scale.setScalar(az===0?1.52:1);
 rod(0,0,0,.088,.266,tin,'y',can);
 rod(0,.135,0,.081,.007,dark,'y',can);
 for(const off of [-.13,-.076,-.052,-.029,.026,.05,.074,.132])hoop(can,off>.1?steel:iron,0,off,0,.087,.004,'y');
}
for(let i=0;i<6;i++){
 const b=box(-.12+rnd()*.25,.088+i*.046,-.1+rnd()*.196,.777,.052,.138,boards[i%3],pile);
 b.rotation.set(-.07+i*.05,rnd()*1.23-.65,i%2?.41:-.29);
}
box(-.123,.393,-.11,.987,.053,.154,boards[1],pile).rotation.z=.715;
for(let i=0;i<15;i++){
 const q=oval(.314+.148*Math.cos(i*1.1),.054+i*.012,-.253,.173,.065,.17,i%3?belt:hide,pile);q.rotation.y=i;
}
const crock=group(.176,.195,.28,pile);crock.rotation.z=-.943;
turned(crock,iron,[[0,-.186],[.11,-.186],[.123,-.136],[.103,-.096],[.054,-.075],[0,-.074]]);
for(const side of both)bend(crock,oxide,.014,[side*.08,-.12,0],[side*.117,.005,.015],[side*.08,.147,0]);
rod(0,.128,0,.094,.039,iron,'y',crock);
rod(0,.165,0,.06,.05,oil,'y',crock);
for(let i=0;i<23;i++){
 const piece=box(rnd()-.5,.018,rnd()*.23+.31,.047,.009,.029,i%3?steel:oxide,pile);
 piece.rotation.set(rnd()*.52,rnd()*pi,rnd()*.39);
}
batch(pile);
const fuel=item('discarded_kerosene_lamp',pile);
const bottle=mat(0xb59a57,.18,.08,{transparent:true,opacity:.58,depthWrite:false});
turned(fuel,bottle,[[0,0],[.05,0],[.057,.018],[.057,.173],[.022,.205],[.022,.253],[0,.253]]);
hoop(fuel,brass,0,.011,0,.054,.004,'y');
rod(0,.263,0,.019,.032,belt,'y',fuel);
rod(0,.228,0,.025,.012,brass,'y',fuel);
const wrapper=canvas(512,96,(c,w,h)=>{
 c.fillStyle='#e1cb99';c.fillRect(0,0,w,h);
 c.fillStyle='#70412a';c.fillRect(0,6,w,4);c.fillRect(0,h-10,w,4);
 c.fillStyle='#422c19';c.textAlign='center';c.font='bold 23px Georgia';
 for(const x of [w/4,w*.75])c.fillText('PETROLEUM',x,56,148);
 grunge(c,w,h,9);
});
mesh(new T.CylinderGeometry(.058,.058,.068,28,1,true),mat(0xffffff,.85,0,{map:wrapper,emissiveMap:wrapper,emissive:0x493414}),0,.104,0,fuel).rotation.y=-hp;
fuel.position.set(-.03,.015,.449);
pickup(fuel,0,.135,0,.151,.282,.145);

// 老式轴传动摩托。转向总成在撞击后偏离车架，轮毂、前叉、头灯绕同一轴转动。
const bike=group(-1.9,0,-3.45,scene);
bike.rotation.y=-.132;
const chassis=group(0,.357,0,bike);
chassis.rotation.x=.129;
chassis.position.z=-.042;
shade(-1.9,-3.45,3.14,1.28);
const fork=group(.45,0,0,chassis);
fork.rotation.y=-.411;
const rear=group(-.716,0,0,chassis),front=group(.268,0,0,fork);
const paint=worn(0x424c49,.38,.45);
paint.side=T.DoubleSide;
const tread=mat(0x202121,.91,.01);
const sheet=(profile,from,arc)=>new T.LatheGeometry(profile.map(q=>new T.Vector2(...q)),32,from,arc);
const mud=sheet([[.391,-.092],[.398,-.088],[.401,-.068],[.412,0],[.401,.068],[.398,.088],[.391,.092]],-1.39,2.45);
const frost=sheet([[.405,-.065],[.417,0],[.409,.042],[.402,.066]],-.84,1.435);
for(const [w,back] of [[rear,true],[front,false]]){
 hoop(w,rubber,0,0,0,.301,.054);
 hoop(w,steel,0,0,0,.248,.0125);
 for(let i=0;i<46;i++){
   const angle=i*pi/23,sn=Math.sin(angle),cs=Math.cos(angle);
   for(const side of both){
     const tooth=box(.349*sn,.349*cs,side*.021,.028,.014,.043,tread,w);
     tooth.rotation.set(side*.38,side*.29,-angle,'ZXY');
   }
 }
 for(const side of both){
   hoop(w,iron,0,0,.019*side,.249,.0055);
   hoop(w,oil,0,0,.047*side,.284,.0025);
   hoop(w,iron,0,0,.067*side,.085,.0055);
   rod(0,0,side*.06,.092,.029,iron,'z',w);
   rod(0,0,side*.077,.073,.012,oil,'z',w);
   rod(0,0,side*.121,.023,.082,alloy,'z',w);
   for(let i=0;i<18;i++){
     const a=i*pi/9+side*.093,b=a+(i%2?1:-1)*.597;
     line(w,steel,.0028,[.084*Math.sin(a),.084*Math.cos(a),side*.048],[.244*Math.sin(b),.244*Math.cos(b),side*.015]);
   }
   // 挡泥板支撑，轮轴螺帽。
   line(w,iron,.007,[0,0,side*.095],[(back?-.35:.33),.212,side*.079]);
   line(w,iron,.008,[0,0,side*.095],[back?.271:-.36,back?.296:.167,side*.079]);
   rod(0,0,.157*side,.018,.011,brass,'z',w);
 }
 rod(0,0,0,.089,.111,oil,'z',w);
 const wing=mesh(mud,paint,0,0,0,w);
 wing.rotation.x=-hp;wing.rotation.z=back?.16:0;
 const crust=mesh(frost,snow,0,0,0,w);
 crust.rotation.x=-hp;
 for(let i=0;i<9;i++){
   const a=rnd()*1.2-.67;
   oval(Math.sin(a)*.41,Math.cos(a)*.412,.031+rnd()*.034,.023+rnd()*.026,.005,.021,snow,w).rotation.z=-a;
 }
}
for(const side of both){
 const z=side*.111;
 const frame=[[-.724,0,z],[-.47,.064,z],[-.273,.412,z],[.45,.544,z*.42],[.136,-.114,z],[-.237,-.105,z],[-.478,.067,z],[-.718,0,z]];
 for(let k=1;k<frame.length-1;k++)line(chassis,paint,k===1?.031:.022,frame[k-1],frame[k]);
 line(chassis,oil,.026,[-.718,0,z],[-.233,.395,z]);
 line(chassis,paint,.021,[-.245,.4,z],[.02,-.08,z]);
 // 前悬挂与橡胶伸缩套。
 line(fork,iron,.024,[.263,.007,z],[.011,.626,z]);
 line(fork,paint,.041,[.14,.306,z],[-.022,.661,z]);
 line(fork,oil,.032,[.269,-.01,z],[.174,.224,z]);
 for(let i=0;i<9;i++)line(fork,oil,.038,[.176-.008*i,.212+i*.019,z],[.172-.008*i,.224+i*.019,z]);
 rod(0,.631,z,.034,.048,alloy,'y',fork);
 rod(.028,.595,z,.029,.065,iron,'y',fork).rotation.z=.395;
 // 车把与拉线。
 bend(fork,steel,.016,[-.018,.679,0],[-.029,.716,z],[.014,.786,side*.223],[-.092,.771,side*.329]);
 if(side<0){
  line(fork,rubber,.023,[-.052,.778,side*.3],[-.162,.759,side*.386]);
  line(fork,steel,.006,[-.041,.78,side*.269],[-.06,.748,side*.399]);
  oval(-.06,.748,side*.399,.01,.01,.01,alloy,fork);
 }
 bend(fork,oil,.005,[-.048,.761,side*.277],[.133,.7,z],[.172,.598,z],[.072,.413,z],[.201,.102,z]);
 // 后货架、车座双弹簧。
 line(chassis,iron,.012,[-.947,.483,z],[-.571,.483,z]);
 line(chassis,iron,.013,[-.865,.479,z],[-.701,.023,z]);
 for(let j=0;j<6;j++)hoop(chassis,steel,-.393,.398+j*.016,z,.034,.005,'y');
 rod(-.393,.44,z,.016,.116,iron,'y',chassis);
 rod(-.268,-.061,side*.207,.022,.202,oil,'z',chassis);
 rod(-.268,-.061,side*.29,.029,.115,rubber,'z',chassis);
}
for(let i=0;i<5;i++)rod(-.946+i*.093,.483,0,.01,.24,iron,'z',chassis);
rod(.03,.603,0,.029,.31,paint,'z',fork);
rod(-.017,.677,0,.022,.22,iron,'z',fork);
box(-.018,.647,0,.087,.058,.151,paint,fork);
// 仪表向骑手微倾，擦开积雪后能看见刻度和静止的指针。
const meter=group(.013,.742,.024,fork);
meter.rotation.set(.402,0,.176);
rod(0,-.027,0,.076,.081,iron,'y',meter);
hoop(meter,alloy,0,.014,0,.069,.006,'y');
const dial=canvas(256,256,g=>{
 g.translate(128,128);g.fillStyle='#282925';g.beginPath();g.arc(0,0,128,0,pi*2);g.fill();
 g.fillStyle='#cfc8ab';g.font='bold 20px Georgia';g.textAlign='center';
 for(let i=0;i<=30;i++){
   const a=(i-15)*.15;
   g.save();g.rotate(a);g.fillRect(-1.6,-120,3,i%5?8:17);g.restore();
   if(i%5===0)g.fillText(i*4,83*Math.sin(a),-83*Math.cos(a)+6);
 }
 g.font='16px Georgia';g.fillText('km/h',0,58);
 g.rotate(-2.25);g.fillStyle='#da8753';g.fillRect(-3,-97,6,117);
 g.fillStyle='#baac84';g.beginPath();g.arc(0,0,11,0,pi*2);g.fill();
});
plane(0,.016,0,.133,.133,mat(0xffffff,.59,.04,{map:dial,alphaTest:.5}),meter).rotation.x=-hp;
oval(-.33,.493,0,.206,.048,.151,hide,chassis).rotation.z=-.083;
oval(-.453,.508,0,.097,.046,.155,hide,chassis);
oval(-.908,.281,0,.091,.058,.075,iron,chassis);
oval(-.975,.28,0,.041,.041,.06,worn(0x812a19),chassis);
line(chassis,steel,.017,[-.18,-.078,.096],[-.303,-.371,.387]);
box(-.303,-.372,.39,.122,.012,.064,oil,chassis);

// 圆角油箱、皮质护膝、发动机散热片与排气歧管。
oval(.127,.446,0,.298,.152,.188,paint,chassis).rotation.z=.143;
oval(.199,.489,0,.205,.134,.169,paint,chassis);
rod(.164,.619,0,.047,.027,alloy,'y',chassis);
hoop(chassis,oil,.164,.636,0,.034,.005,'y');
for(let i=0;i<9;i++)oval(.05+rnd()*.105,.589+rnd()*.02,rnd()*.098-.05,.059,.008,.033,snow,chassis);
for(const side of both){
 const z=side*.181;
 oval(.031,.422,z*.94,.134,.077,.023,rubber,chassis).rotation.z=.194;
 for(let i=0;i<4;i++)box(.036,.39+i*.018,z*1.023,.179,.006,.01,oil,chassis).rotation.z=.194;
 oval(.26,.471,z*.958,.062,.036,.009,brass,chassis);
 oval(.26,.471,z*1.006,.051,.029,.006,oil,chassis);
 oval(.26,.471,z*1.035,.043,.02,.004,steel,chassis);
}
rod(-.028,.048,0,.142,.326,iron,'z',chassis);
rod(.094,.027,0,.118,.344,steel,'z',chassis);
rod(-.179,.032,0,.085,.266,iron,'z',chassis);
const barrel=group(.056,.126,0,chassis);
barrel.rotation.z=-.196;
rod(0,.085,0,.091,.221,oil,'y',barrel);
for(let j=0;j<11;j++)rod(0,.025+j*.016,0,.105+(j>7?.011:0),.0074,j%3?iron:steel,'y',barrel);
oval(0,.192,0,.103,.028,.094,steel,barrel);
for(const side of both){
 rod(-.05,.056,side*.168,.116,.042,steel,'z',chassis);
 rod(-.05,.056,side*.192,.09,.016,iron,'z',chassis);
 hoop(chassis,alloy,-.05,.056,side*.2,.085,.007);
 for(let j=0;j<8;j++){
   const a=j*.25*pi;
   rod(-.05+.098*Math.cos(a),.056+.098*Math.sin(a),.196*side,.008,.011,alloy,'z',chassis);
 }
 for(let j=0;j<4;j++)box(-.05,.02+j*.024,side*.203,.113,.009,.008,steel,chassis);
 rod(.094,.027,side*.181,.074,.028,alloy,'z',chassis);
 line(barrel,alloy,.009,[-.069,.032,.111*side],[-.068,.186,.111*side]);
 bend(chassis,steel,.028,[.172,.269,.057*side],[.27,.207,.126*side],[.304,.035,.174*side],[.202,-.111,.186*side],[-.429,-.134,.191*side]);
 rod(-.637,-.133,side*.192,.053,.517,iron,'x',chassis);
 rod(-.92,-.132,side*.192,.031,.081,steel,'x',chassis);
 rod(-.964,-.132,side*.192,.024,.008,dark,'x',chassis);
 for(const x of [-.841,-.432])rod(x,-.133,side*.192,.055,.016,steel,'x',chassis);
}
oval(-.129,.247,.011,.087,.079,.082,iron,chassis);
bend(chassis,oxide,.015,[-.17,.251,.06],[-.229,.195,.14],[-.168,.125,.151],[-.133,.089,.14]);

// 侧挎包固定在后轮上，双皮带与扣环保留。
const bag=group(-.72,.207,.216,chassis);bag.rotation.z=-.104;
box(0,0,0,.346,.315,.133,hide,bag);
box(0,.12,.061,.358,.134,.048,belt,bag);
for(const side of both){
 box(.093*side,.025,.094,.037,.245,.014,hide,bag);
 for(const t of both){
   box(.093*side,.018+t*.024,.108,.062,.006,.008,brass,bag);
   box(.093*side+t*.027,.018,.108,.006,.052,.008,brass,bag);
 }
 rod(.093*side,-.062,.104,.007,.007,brass,'z',bag);
}
for(let i=0;i<6;i++)oval(-.943+rnd()*.31,.497,.142*rnd()-.06,.047,.01,.051,snow,chassis);
// 灯壳背面与三枚空螺孔始终在车上。凹面只有拾取之前才会显示。
const lampCase=group(.161,.517,.012,fork);lampCase.rotation.y=-.615;lampCase.rotation.z=.195;
const shell=group(0,0,0,lampCase);shell.rotation.z=-hp;
turned(shell,paint,[[0,-.163],[.078,-.128],[.121,-.066],[.124,.032],[.11,.044],[.103,.017],[.084,-.039],[.033,-.071],[0,-.077]]);
hoop(shell,steel,0,.04,0,.119,.007,'y');
rod(0,-.022,0,.072,.044,oil,'y',shell);
rod(0,.012,0,.027,.03,dark,'y',shell);
for(let j=0;j<3;j++){
 const angle=j*2*pi/3;
 rod(.107*Math.sin(angle),.047,.107*Math.cos(angle),.006,.006,dark,'y',shell);
}
batch(bike);
const bowl=item('headlamp_reflector',shell);
const silver=mat(0xe8e2d4,.208,.34,{side:T.DoubleSide});
turned(bowl,silver,[[.021,.011],[.049,.017],[.079,.029],[.104,.045],[.11,.049]]);
hoop(bowl,alloy,0,.047,0,.108,.0035,'y');
hoop(bowl,brass,0,.016,0,.025,.006,'y');
for(let j=0;j<3;j++){
 const a=j*2*pi/3;
 rod(.1*Math.sin(a),.046,.1*Math.cos(a),.006,.006,oil,'y',bowl);
}
pickup(bowl,0,.039,0,.236,.065,.236,e=>e.y>.049);
const jacket=item('motorcycle_uniform',chassis);
jacket.position.set(-.319,.52,.052);jacket.rotation.z=-.147;
oval(0,.061,0,.208,.086,.168,hide,jacket);
oval(-.013,.052,.119,.19,.065,.115,hide,jacket).rotation.x=.225;
oval(0,-.04,.198,.142,.153,.058,hide,jacket);
oval(0,.12,.117,.072,.014,.059,dark,jacket);
hoop(jacket,belt,0,.117,.117,.076,.012,'y');
for(const side of both){
 const sleeve=group(.115*side,0,.195,jacket);
 sleeve.rotation.z=-side*.189;
 bend(sleeve,hide,.058,[0,.082,-.17],[.017*side,.035,-.056],[.02*side,-.036,.048],[0,-.184,.071],[.014*side,-.289,.081]);
 for(const y of [-.033,-.083,-.22,-.247])hoop(sleeve,y<-.21?belt:hide,.012*side,y,y<-.21?.079:.059,.055,.007,'y');
 rod(.013*side,-.265,.081,.061,.054,belt,'y',sleeve);
 rod(.013*side,-.261,.14,.011,.008,brass,'z',sleeve);
 box(side*.047,.065,.216,.054,.128,.018,belt,jacket).rotation.set(-.47,0,-side*.461);
}
for(let i=0;i<4;i++)rod(.001,.026-i*.035,.253,.008,.012,brass,'z',jacket);
batch(jacket);
pickup(jacket,0,-.066,.159,.421,.451,.358,e=>e.z>-.044);

// 活动部件独立于车架。命中区随部件转动，车灯和皮衣保留自己的拾取范围。
const grip=group(-.052,.778,.30,fork);
grip.quaternion.setFromUnitVectors(up,new T.Vector3(-.11,-.019,.086).normalize());
const twist=group(0,0,0,grip);
rod(0,.07,0,.024,.14,rubber,'y',twist);
for(let i=0;i<8;i++)rod(0,.011+i*.016,0,.026,.005,oil,'y',twist);
box(0,.07,.025,.009,.13,.004,brass,twist);
rod(0,.142,0,.025,.008,alloy,'y',twist);
batch(twist);
line(fork,steel,.012,[-.05,.776,.296],[.009,.777,.278]);
const lever=group(.009,.777,.278,fork);
line(lever,alloy,.009,[0,0,0],[.015,-.017,.058]);
line(lever,alloy,.008,[.015,-.017,.058],[.01,-.028,.162]);
oval(.01,-.028,.162,.014,.014,.014,alloy,lever);
const pedal=group(.102,.082,.202,chassis);
line(pedal,steel,.021,[0,0,0],[-.067,.161,.096]);
rod(-.067,.161,.149,.025,.129,rubber,'z',pedal);
for(let i=0;i<5;i++)rod(-.067,.161,.114+i*.019,.027,.006,steel,'z',pedal);
batch(pedal);
const powder=group(0,.019,0,meter);
oval(0,0,0,.067,.011,.067,snow,powder);
for(let i=0;i<15;i++){
 const angle=2*pi*i/15;
 oval(.042*Math.sin(angle),.003+.002*Math.sin(i),.044*Math.cos(angle),.019+.005*Math.cos(i),.006,.022,snow,powder);
}
batch(powder);
const nearSide=()=>fork.worldToLocal(eye.copy(kit.viewer.position)).z>.23;
lootTargets.push(
 ['throttle','拧动油门',0,.076,0,.077,.164,.077,grip,nearSide],
 ['lever','捏下刹车',.018,-.018,.105,.066,.078,.15,lever,nearSide],
 ['starter','踩下启动杆',-.067,.161,.148,.109,.095,.161,pedal,nearSide],
 ['wipe','拂去表盘上的雪',0,.025,0,.157,.061,.151,meter,()=>!s.dialClean&&meter.worldToLocal(eye.copy(kit.viewer.position)).y>.025]
);
bike.traverse(o=>{if(o.isMesh)o.castShadow=true});
function moveBike(reduced){
 const action=s.gesture;
 const t=action&&!reduced?Math.min(1,action.elapsed/action.duration):1;
 const pull=Math.sin(pi*Math.pow(t,.78))**2;
 twist.rotation.y=action?.id==='throttle'?1.29*pull:0;
 lever.rotation.y=action?.id==='lever'?-.47*pull:0;
 pedal.rotation.z=action?.id==='starter'?1.47*pull:0;
 powder.visible=!s.dialClean||(action?.id==='wipe'&&t<1);
 if(powder.visible){
   const wipe=s.dialClean?t:0;
   powder.scale.x=1-wipe;
   powder.position.x=.07*wipe;powder.position.y=.019-.057*wipe**6;
 }
}

// 木箱里有分格衬垫。侧放的折叠相机露出上方的导轨，右侧浅格压着清单。
const crate=group(1.24,0,-3.54,scene);
crate.rotation.y=-.112;
shade(1.24,-3.54,1.99,1.48);
box(0,.079,0,1.114,.074,.779,boards[2],crate);
for(const side of both){
 box(.372*side,.036,0,.094,.072,.747,boards[2],crate);
 for(let i=0;i<4;i++){
   box(0,.169+i*.124,.359*side,1.104,.121,.049,boards[(i+1)%3],crate);
   box(.534*side,.169+i*.124,0,.672,.12,.042,boards[i%3],crate).rotation.y=hp;
 }
 for(const y of [.126,.576]){
   box(0,y,.394*side,1.168,.091,.047,boards[0],crate);
   box(.563*side,y,0,.793,.09,.037,boards[1],crate).rotation.y=hp;
 }
 box(.578*side,.353,0,.014,.22,.37,oil,crate);
 for(const k of both){
   box(.588*side,.351,.117*k,.022,.089,.065,iron,crate);
   rod(.621*side,.342,.117*k,.013,.085,steel,'x',crate);
 }
 rod(.655*side,.342,0,.017,.253,iron,'z',crate);
 for(const corner of both){
   box(.539*side,.344,.397*corner,.079,.523,.044,boards[1],crate);
   for(const y of [.132,.579]){
     box(.523*side,y,.422*corner,.126,.101,.014,brass,crate);
     box(.582*side,y,.363*corner,.012,.101,.132,brass,crate);
     for(const k of both){
       rod((.52+k*.036)*side,y+.021*k,.431*corner,.01,.011,oil,'z',crate);
       rod(.595*side,y+.02*k,(.35+k*.038)*corner,.01,.012,oil,'x',crate);
     }
   }
 }
 box(0,.347,.397*side,1.074,.092,.039,boards[0],crate).rotation.z=.394;
 box(.431*side,.545,.435,.064,.134,.019,iron,crate);
 rod(.431*side,.522,.459,.016,.026,steel,'z',crate);
}
plaque(crate,-.242,.456,.391,.308,.084,'GERÄT  04');
box(0,.134,0,1.016,.036,.667,hide,crate);
box(-.26,.159,0,.478,.022,.588,belt,crate);
box(.012,.345,0,.028,.456,.665,boards[2],crate);
box(.263,.323,0,.469,.34,.652,boards[2],crate);
box(.263,.51,0,.461,.034,.644,hide,crate);
for(const side of both){
 box(-.249,.252,side*.302,.484,.188,.051,belt,crate);
 box(.263,.543,side*.268,.435,.03,.036,belt,crate);
}
batch(crate);
const list=item('equipment_procurement_list',crate);
list.position.set(.258,.53,.025);list.rotation.y=.138;
for(let i=0;i<3;i++)box(0,i*.005,0,.292,.004,.344,paper,list).rotation.y=i*.036;
const seal=canvas(256,320,(c,w,h)=>{
 c.fillStyle='#dbcca8';c.fillRect(0,0,w,h);
 c.fillStyle='#3d3126';c.font='bold 22px Georgia';c.fillText('GERÄTELISTE',17,46);
 for(let i=0;i<13;i++){
   c.fillRect(18,68+i*16,65+rnd()*70,3);
   c.fillRect(173,68+i*16,57,3);
 }
 c.strokeStyle='#8c2d1e';c.lineWidth=5;c.beginPath();c.arc(175,246,37,0,2*pi);c.stroke();
 c.font='bold 18px Georgia';c.fillStyle=c.strokeStyle;c.fillText('GEHEIM',135,252);
 grunge(c,w,h,12);
});
plane(0,.013,0,.281,.331,mat(0xffffff,.95,0,{map:seal}),list).rotation.x=-hp;
const lid=group(0,.642,-.385,crate);
for(let i=0;i<6;i++)box(0,.023,.066+i*.129,1.15,.055,.126,boards[i%3],lid);
for(const side of both){
 box(.522*side,.024,.389,.778,.067,.108,boards[2],lid).rotation.y=hp;
 box(.437*side,.047,.386,.061,.029,.774,iron,lid);
 box(.437*side,.019,.786,.071,.069,.024,brass,lid);
 for(let j=0;j<4;j++)rod(.437*side,.065,.054+j*.219,.011,.006,steel,'y',lid);
 rod(.312*side,0,-.013,.023,.193,iron,'x',lid);
}
for(let i=0;i<13;i++)oval(.467-.948*rnd(),.064,.015+rnd()*.119,.057,.008,.049,snow,lid);
batch(lid);
const camera=group(-.477,.389,-.008,crate);camera.rotation.z=-hp;
box(0,.034,.038,.435,.064,.445,oil,camera);
box(0,.202,-.153,.428,.405,.096,rubber,camera);
box(0,.204,-.204,.363,.351,.02,iron,camera);
box(0,.207,-.217,.33,.3,.015,hide,camera);
for(const side of both){
 box(.194*side,.217,-.153,.042,.395,.109,hide,camera);
 rod(.191*side,.29,-.09,.019,.032,brass,'z',camera);
 rod(.198*side,.071,-.075,.014,.07,steel,'x',camera);
 box(.168*side,.062,.026,.052,.036,.406,iron,camera);
 for(const y of [.063,.364])rod(.19*side,y,-.222,.009,.012,steel,'z',camera);
}
bend(camera,hide,.016,[-.109,.409,-.152],[-.077,.433,-.15],[.074,.433,-.15],[.11,.408,-.15]);
for(let i=0;i<10;i++){
 const size=.329-i*.009;
 box(0,.221,-.084+i*.026,size,size*.88,.019,i%2?oil:rubber,camera);
 box(0,.221,-.072+i*.026,size-.018,size*.88-.018,.014,dark,camera);
}
box(0,.22,.176,.261,.255,.027,hide,camera);
box(0,.22,.193,.233,.219,.014,rubber,camera);
for(const side of both)for(const sign of both)rod(.105*side,.22+.098*sign,.203,.007,.008,brass,'z',camera);
for(const [z,r,m] of [[.202,.083,iron],[.219,.069,brass],[.237,.063,oil],[.252,.067,brass],[.265,.058,dark]])rod(0,.218,z,r,.019,m,'z',camera);
hoop(camera,alloy,0,.218,.273,.059,.004);
for(let j=0;j<6;j++)line(camera,steel,.0016,[-.019,.217,.276],[.056*Math.cos(j),.218+.056*Math.sin(j),.277]);
line(camera,steel,.009,[.171,.088,.169],[.181,.308,-.075]);
box(.167,.087,.026,.021,.014,.394,brass,camera);
batch(camera);
const rail=item('brass_focus_rail',camera);
box(-.17,.086,.028,.036,.024,.397,brass,rail);
const brightBrass=mat(0xeac16c,.37,.29);
box(-.191,.088,.028,.008,.035,.398,brightBrass,rail);
for(let i=0;i<32;i++)box(-.196,.094,-.131+i*.01,.002,i%5?.012:.023,.002,oil,rail);
box(-.168,.106,.158,.057,.036,.079,brass,rail);
rod(-.209,.129,.161,.024,.035,steel,'x',rail);
line(rail,brass,.012,[-.17,.131,.159],[-.19,.299,-.079]);
batch(rail);
// 瞄准线必须穿过箱口，不能从箱盖背后或隔着箱壁拿取。
const localEye=new T.Vector3();
function inside(x,y,z){
 return ()=>{
   if(!s.crateOpen||lid.rotation.x>-.99)return false;
   const e=crate.worldToLocal(localEye.copy(kit.viewer.position));
   if(e.y<=.64||e.z<-.385)return false;
   const f=(.64-y)/(e.y-y);
   return Math.abs(x+(e.x-x)*f)<.51&&Math.abs(z+(e.z-z)*f)<.336;
 };
}
pickup(rail,-.183,.104,.03,.089,.121,.416,inside(-.373,.572,.022));
pickup(list,0,.009,0,.305,.034,.357,inside(.258,.539,.025));
function update(t,dt,reduced){
 moveBike(reduced);
 for(const [id,node] of removable)node.visible=!s.taken.has(id);
 const wind=reduced?0:Math.sin(15*t)*.076+Math.sin(24.3*t)*.08+Math.sin(6.6*t)*.115;
 wick.scale.y=1+wind;wick.rotation.z=wind*.25;
 aura.material.opacity=.68+wind*.68;
 const target=s.crateOpen?-1.824:0;
 lid.rotation.x+=(target-lid.rotation.x)*(reduced?1:1-Math.exp(-dt*7));
 if(Math.abs(lid.rotation.x-target)<.001)lid.rotation.x=target;
 if(!lid.rotation.x)rail.visible=list.visible=false;
}
update(0,0,true);
return {update,lid,lootTargets};
};

// 手提灯以镜头为坐标系。灯焰、镜片与滑座独立于静止灯身，摆动时也保持同一光轴。
window.buildLampView=function(kit,camera,s){
'use strict';
const {T,group,box,rod,oval,mesh,mat,basic,canvas,batch}=kit;
const pi=Math.PI,hp=pi/2,signs=[-1,1],root=group(0,0,0,camera);
root.name='手持煤油灯';root.visible=false;
const body=group(0,0,0,root);
const metal=(color,hot,level=.19)=>mat(color,.39,.51,{emissive:hot,emissiveIntensity:level});
const iron=metal(0x513b2e,0x915833),gold=metal(0xc99c55,0xe7a251,.27),char=metal(0x211917,0x743818,.12);
const rim=metal(0x956942,0xd98b3b,.24),silver=metal(0x9e8c74,0xffaf49,.28);
function shape(p,m,profile){
 return mesh(new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),32),m,0,0,0,p);
}
function curve(p,m,r,...v){
 const path=new T.CatmullRomCurve3(v.map(a=>new T.Vector3(...a)));
 return mesh(new T.TubeGeometry(path,v.length*4,r,6,false),m,0,0,0,p);
}
function ring(p,x,y,z,r,w,m,axis='y'){
 const q=mesh(new T.TorusGeometry(r,w,6,28),m,x,y,z,p);
 if(axis==='x')q.rotation.y=hp;
 if(axis==='y')q.rotation.x=hp;
 return q;
}
// 油壶旋压边、加油口和排烟罩。
shape(body,iron,[[.001,-.189],[.093,-.189],[.102,-.174],[.102,-.146],[.094,-.12],[.069,-.105],[.056,-.075],[.041,-.064],[0,-.064]]);
shape(body,iron,[[0,.089],[.09,.089],[.096,.098],[.063,.112],[.051,.151],[.057,.159],[.05,.165],[0,.165]]);
for(const [y,r] of [[-.176,.102],[-.119,.094],[-.081,.064],[.097,.094],[.141,.057],[.157,.055]])ring(body,0,y,0,r,.0043,y<0?rim:gold);
for(let i=0;i<14;i++)rod(.059*Math.sin(i*pi/7),.119,.059*Math.cos(i*pi/7),.006,.012,char,'y',body);
rod(.044,-.102,.063,.022,.022,gold,'y',body).rotation.x=.614;
rod(0,-.048,0,.026,.03,gold,'y',body);
rod(0,-.032,0,.006,.019,char,'y',body);
for(const side of signs){
 curve(body,iron,.013,[side*.083,-.123,0],[side*.108,-.063,0],[side*.108,.068,0],[side*.09,.116,0],[side*.051,.127,0]);
 rod(side*.107,.077,.003,.019,.037,iron,'z',body);
 rod(side*.107,.077,.025,.009,.012,gold,'z',body);
 curve(body,rim,.0023,[-.103,side*.067,.011],[-.067,side*.05,.048],[.062,-side*.035,.062],[.105,-side*.05,.019]);
}
curve(body,rim,.005,[-.109,.077,.017],[-.127,.19,.01],[-.072,.242,0],[.074,.242,0],[.131,.181,.012],[.109,.077,.017]);
rod(.002,.249,0,.012,.124,char,'x',body);
for(const side of signs)rod(side*.061,.249,0,.013,.008,gold,'x',body);
shape(body,mat(0xf4c083,.18,.18,{transparent:true,opacity:.17,depthWrite:false,side:T.DoubleSide,emissive:0xd37930,emissiveIntensity:.42}),[[.047,-.071],[.078,-.026],[.076,.014],[.058,.094]]);
curve(body,basic(0xbda16f,{transparent:true,opacity:.48,depthWrite:false}),.0017,[.045,.063,.041],[.056,.012,.052],[.059,-.012,.051]);
batch(body);

// 手指环住提梁上方的木柄。手腕和袖口都以握点为基准，随灯一起起伏。
const grip=group(.001,.249,0,root);
const skin=mat(0x704736,.86,0,{emissive:0xc0784b,emissiveIntensity:.24});
const knuckle=mat(0x573022,.83,0,{emissive:0xb96741,emissiveIntensity:.23});
const nail=mat(0x875944,.71,0,{emissive:0xd79060,emissiveIntensity:.21});
function join(a,b,r,m){
 const start=new T.Vector3(...a),delta=new T.Vector3(...b).sub(start);
 const c=start.addScaledVector(delta,.5);
 const o=rod(c.x,c.y,c.z,r,delta.length(),m,'y',grip);
 o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
 return o;
}
oval(.011,.032,.001,.055,.026,.036,skin,grip).rotation.z=.17;
oval(.046,.033,.023,.046,.034,.033,skin,grip).rotation.y=-.46;
for(let i=0;i<4;i++){
 const x=-.029+i*.021,r=.0107-i*.00042;
 const nodes=[[x+.006,.034,.013],[x,.023,-.014],[x-.002,-.002,-.025],[x,-.018,-.01],[x+.003,-.016,.008]];
 for(let j=1;j<nodes.length;j++){
   const m=j===2?knuckle:skin;
   join(nodes[j-1],nodes[j],r,m);
   oval(...nodes[j],r,r,r,m,grip);
 }
}
oval(.019,.019,.035,.033,.017,.019,skin,grip).rotation.z=.52;
oval(-.009,.004,.031,.024,.013,.015,skin,grip).rotation.z=.36;
oval(-.021,.002,.043,.009,.006,.002,nail,grip).rotation.z=.35;
const wool=mat(0x493f34,.94,0,{emissive:0x423320,emissiveIntensity:.31});
const seam=metal(0x564135,0x735138,.14);
join([.042,.039,.022],[.101,.053,.071],.032,skin);
join([.073,.046,.05],[.103,.048,.067],.045,seam);
join([.085,.047,.057],[.166,.042,.104],.05,wool);
join([.097,.047,.064],[.104,.047,.068],.051,seam);
const sleeve=mesh(new T.CylinderGeometry(.083,.051,.473,22),wool,.36,.008,.195,grip);
sleeve.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(.42,-.071,.20).normalize());
batch(grip);
const sleeves={escort_uniform:0x493f34,motorcycle_uniform:0x532b1a,cleaning_uniform:0x485865};

const fire=group(0,-.027,0,root);
const fringe=basic(0xff8c1d,{transparent:true,opacity:.93,depthWrite:false,blending:T.AdditiveBlending});
shape(fire,fringe,[[.001,0],[.018,.011],[.019,.029],[.009,.056],[.007,.069],[0,.095]]);
oval(0,.023,0,.012,.028,.012,basic(0xffedaf),fire);
const map=canvas(96,96,c=>{
 const g=c.createRadialGradient(48,48,0,48,48,48);
 ['#fff','#ffffff77','#ffffff22','#ffffff00'].forEach((stop,i)=>g.addColorStop(i/3,stop));
 c.fillStyle=g;c.fillRect(0,0,96,96);
});
const glow=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,color:0xff9628,blending:T.AdditiveBlending,transparent:true}));
fire.add(glow);glow.position.set(0,.034,.057);
// 反光碗开口朝前，随灯身倾斜。黄铜导轨上保留刻线与锁紧螺母。
const reflector=group(.118,0,-.023,root);
reflector.scale.setScalar(.86);
reflector.rotation.z=hp;
const mirror=shape(reflector,silver,[[.003,-.067],[.04,-.059],[.073,-.036],[.102,.002],[.119,.043]]);
mirror.material.side=T.DoubleSide;
ring(reflector,0,.043,0,.119,.006,rim);
rod(0,-.07,0,.027,.02,iron,'y',reflector);
for(let i=0;i<3;i++)rod(.113*Math.sin(i*2*pi/3),.036,.113*Math.cos(i*2*pi/3),.007,.015,char,'y',reflector);
batch(reflector);
const rail=group(0,0,0,root);
for(const side of signs)box(-.158,-.088,side*.019,.369,.019,.013,gold,rail);
box(-.17,-.092,0,.342,.008,.041,iron,rail);
for(let i=0;i<21;i++)box(-.134-.01*i,-.086,.026,.002,i%5?.006:.013,.002,char,rail);
for(const x of [-.338,-.093]){
 box(x,-.086,0,.013,.029,.065,rim,rail);
 rod(x,-.085,.037,.006,.012,gold,'z',rail);
}
batch(rail);
const slider=group(-.205,0,0,root);
box(0,-.081,0,.043,.032,.067,iron,slider);
rod(0,-.08,.039,.013,.023,gold,'z',slider);
rod(0,-.08,.051,.006,.004,char,'z',slider);
ring(slider,0,0,0,.071,.0054,gold,'x');
ring(slider,.006,0,0,.069,.0037,iron,'x');
batch(slider);
const pane=(color,profile)=>{
 const surface=mat(color,.12,.12,{emissive:color,emissiveIntensity:.45,transparent:true,opacity:.49,depthWrite:false,side:T.DoubleSide});
 const q=shape(slider,surface,profile);
 q.rotation.z=hp;return q;
};
const convex=pane(0x96bcd8,[[0,-.019],[.04,-.014],[.067,-.003],[.068,.003],[.04,.014],[0,.019]]);
const concave=pane(0x88acac,[[0,-.003],[.047,-.008],[.068,-.015],[.068,.015],[.047,.008],[0,.003]]);
let stride=0,bob=0;
const toward=new T.Vector3(),front=new T.Vector3(0,0,1),tilt=new T.Quaternion(),swing=new T.Euler();
function update(t,dt,reduced,walking,free){
 root.visible=!!(free&&s.lit);
 if(!root.visible){bob=0;return}
 wool.emissive.setHex(sleeves[s.outfit]);wool.color.copy(wool.emissive).multiplyScalar(.45);
 wool.roughness=s.outfit==='motorcycle_uniform'?.56:.94;
 const low=s.lit==='kerosene_lamp_low',fullRig=s.lit==='adjustable_kerosene_lamp'||s.lit==='optical_kerosene_lamp';
 rail.visible=fullRig||s.lit==='rail_kerosene_lamp';
 reflector.visible=fullRig||s.lit==='reflector_kerosene_lamp';
 slider.visible=rail.visible;
 slider.position.x=-.164-.037*(s.step||0);
 convex.visible=s.lens==='convex';concave.visible=s.lens==='concave';
 bob+=((walking&&!reduced?1:0)-bob)*(1-Math.exp(-dt*10));
 if(walking)stride+=dt*8.85;
 const sway=reduced?0:Math.sin(t*1.76)*.005+Math.sin(stride*.5)*.024*bob;
 const lift=reduced?0:Math.sin(t*2.17)*.006+Math.sin(stride)*.024*bob;
 const wind=reduced?0:(Math.sin(t*11.5)*.11+Math.sin(t*19.21)*.063+Math.cos(t*7.7)*.085)*(low?1.5:.49);
 fire.scale.set(low?.78:1,(low?.56:.91)+wind,1);fire.rotation.z=wind*.38;
 glow.material.opacity=(low?.52:.82)+wind*.48;
 glow.scale.set(low?.39:.45,low?.55:.41,1);
 // 相机透视下让灯的正面仍朝向视线，宽屏和竖屏都给准星与独白留出空间。
 const a=camera.aspect,z=.096,h=Math.tan(camera.fov*pi/360)*z;
 const width=rail.visible?Math.min(.945,a*(a<1?.817:.588)):
   reflector.visible?Math.min(1.235,a*(a<1?1.12:.816)):Math.min(1.47,a*(a<1?1.41:1.004));
 const scale=h*width,x=rail.visible?.788:reflector.visible?.732:.761;
 root.position.set(h*a*(x+sway),h*(-.907+.14*scale/h+lift),-z);
 root.scale.setScalar(scale);
 toward.copy(root.position).normalize().negate();
 root.quaternion.setFromUnitVectors(front,toward);
 swing.set(.197+lift,(reflector.visible?-.39:-.52)+sway,-.085+2*sway,'YXZ');
 root.quaternion.multiply(tilt.setFromEuler(swing));
}
return {root,update};
};
