/* 第九节卧铺和衣钩。局部 +Z 指向过道，坐标单位为米。 */
window.buildGuardProps=function(kit){
'use strict';
const {T,group,box,rod,oval,mesh,canvas,mat,shadow,ring,bolt,iron,gold,brass,wood,trim,leather,black,rnd,batch}=kit;
const guard=new T.Group(),coat=new T.Group(),pi=Math.PI;
guard.name='床铺与看守';coat.name='大衣和军靴';
const weave=canvas(256,256,(g,w,h)=>{
  const img=g.createImageData(w,h);
  for(let i=0;i<w*h;i++){
    const v=181+63*rnd()+((i+Math.floor(i/w))%4<2?9:-9);
    img.data.set([v,v,v,255],4*i);
  }
  g.putImageData(img,0,0);
});
const fabric=c=>mat(c,.94,0,{map:weave,bumpMap:weave,bumpScale:.001});
const wool=fabric(0x566052),edge=fabric(0x77806a),pine=fabric(0x28362e),
      greatcoat=fabric(0x454e46),hem=fabric(0x737666),linen=fabric(0xccba95),
      sheet=fabric(0xb6aa90),blanket=fabric(0x635c4d),sock=fabric(0x383530),
      skin=mat(0xc39472,.79),lip=mat(0x824f3c,.82),hair=mat(0x382618,.88),
      stain=mat(0x64150f,.66),blood=mat(0x3a0706,.45),hide=mat(0x332922,.58);
const v=(...a)=>new T.Vector3(...a);
// 沿高度放样椭圆截面，可分别偏移截面中心及添加织物褶皱。
function loft(p,m,x,y,z,rows,fold=0){
 const pos=[],uv=[],tri=[],cols=24;
 rows.forEach(([h,w,d,cx=0,cz=0],j)=>{
   for(let i=0;i<=cols;i++){
     const a=2*pi*i/cols,dr=1+fold*(.7*Math.sin(8*a+h*4)+.3*Math.cos(5*a-h*7));
     pos.push(cx+w*Math.sin(a)*dr,h,cz+d*Math.cos(a)*dr);
     uv.push(i/cols,j/(rows.length-1));
     const k=j*(cols+1)+i;
     if(i<cols&&j)tri.push(k-cols-1,k-cols,k,k,k-cols,k+1);
   }
 });
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(tri);g.computeVertexNormals();
 return mesh(g,m,x,y,z,p);
}
function span(p,m,a,b,w,d=w){
 const A=v(...a),B=v(...b),C=A.clone().lerp(B,.5);
 const o=oval(C.x,C.y,C.z,w,A.distanceTo(B)*.5+w*.46,d,m,p);
 o.quaternion.setFromUnitVectors(v(0,1,0),B.sub(A).normalize());return o;
}
function pad(p,m,x,y,z,w,h,d,fold=.045){
 const r=[];
 for(let i=0;i<=12;i++){
   const a=i*pi/12,s=Math.sin(a)**.47;
   r.push([-.5*h*Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.58,w*s*.5,d*s*.5]);
 }
 return loft(p,m,x,y,z,r,fold);
}
// 固定床架、卷边床垫及枕头。
const bed=group(0,0,0,guard);
shadow(0,.008,.46,3.3,1.4,bed,true);
shadow(.49,.8,.009,1.83,1.95,bed);
for(const s of [-1,1]){
 const x=s*1.115,h=s===1?1.29:.756;
 for(const z of [.064,.842]){
   box(x,h/2,z,.059,h,.058,trim,bed);
   rod(x,h,z,.038,.035,brass,'y',bed);oval(x,h+.025,z,.038,.034,.038,gold,bed);
   for(const y of [.21,.405])bolt(x,y,z+.03,bed);
 }
 box(x,h*.5+.102,.45,.047,h-.259,.765,wood,bed);
 box(x,h-.053,.45,.075,.074,.82,trim,bed);
 rod(x,h-.093,.45,.012,.77,brass,'z',bed);
}
box(0,.339,.452,2.204,.142,.789,trim,bed);
box(0,.385,.452,2.2,.042,.833,wood,bed);
rod(0,.29,.85,.009,2.18,brass,'x',bed);
box(0,.452,.45,2.142,.114,.774,sheet,bed);
for(const y of [.424,.492])rod(0,y,.839,.007,2.14,linen,'x',bed);
for(let i=-5;i<=5;i++)bolt(i*.186,.334,.849,bed,brass,.01);
pad(bed,linen,.91,.821,.422,.291,.784,.67,.09).rotation.z=-.217;
shadow(.64,.511,.433,.937,.864,bed,true);
// 毯子沿屈起的膝盖拱起，在床沿自然下垂。
const foldGeo=new T.PlaneGeometry(1,1,52,32),fp=foldGeo.attributes.position;
for(let i=0;i<fp.count;i++){
 const a=fp.getX(i)+.5,b=fp.getY(i)+.5,
       x=-1.056+a*1.432+.028*Math.sin(12*b),
       z=.064+.821*Math.min(b/.91,1),
       r=Math.sin(b*pi)**.52,
       h=.533+r*(.143+.126*Math.exp(-((x-.09)**2)/.108))+.024*Math.sin(27*x+6*b)+
         .016*Math.cos(23*b-14*x)+.011*Math.sin(48*x+4*b)-Math.max(0,b-.9)*(1.34+.24*Math.cos(11*x));
 fp.setXYZ(i,x,h,z);
}
foldGeo.computeVertexNormals();
blanket.side=T.DoubleSide;
const cover=group(0,0,0,guard);
mesh(foldGeo,blanket,0,0,0,cover);
for(const j of [46,48,52]){
 const pts=[];
 for(let k=0;k<=32;k++)pts.push(new T.Vector3().fromBufferAttribute(fp,k*53+j));
 mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),46,j===52?.009:.005,6,false),j===52?pine:hem,0,.005,0,cover);
}
batch(bed);
// 下身朝向床尾，肩膀稍朝过道。
const seated=group(.62,.582,.367,guard);seated.rotation.y=-1.33;
pad(seated,pine,0,.03,0,.386,.193,.325);
for(const s of [-1,1]){
 span(seated,wool,[s*.093,.019,.007],[s*.105,.073,.421],.106,.101);
}
batch(seated);
const chest=group(.62,.619,.377,guard);chest.rotation.y=-.976;
const uniform=group(0,0,0,chest);
loft(uniform,wool,0,0,0,[[-.053,.02,.02],[-.035,.18,.128],[.071,.195,.14],[.13,.166,.133],[.185,.168,.124],[.24,.191,.14],[.341,.213,.142],[.442,.207,.127],[.481,.171,.105],[.508,.09,.077],[.512,0,0]],.04);
loft(uniform,leather,0,0,0,[[.085,.196,.153],[.149,.183,.148]]);
box(0,.118,.157,.078,.059,.014,brass,uniform);
rod(0,.118,.169,.024,.008,iron,'z',uniform);
for(let i=0;i<5;i++)rod(0,.188+.065*i,.143,.011,.013,brass,'z',uniform);
const pocket=group(0,0,0,chest);
for(const s of [-1,1]){
 const flap=group(.1*s,.318,.126,uniform);flap.rotation.y=.36*s;
 box(0,0,0,.115,.112,.015,greatcoat,flap);
 box(0,0,.009,.025,.105,.007,wool,flap);
 box(0,.045,.014,.122,.036,.009,edge,flap);
 rod(0,.039,.023,.008,.006,brass,'z',flap);
 const lapel=box(s*.06,.457,.103,.068,.13,.036,pine,uniform);lapel.rotation.z=-s*.61;
 box(s*.164,.478,0,.115,.018,.056,pine,uniform).rotation.z=-s*.21;
 box(s*.165,.486,0,.094,.006,.036,edge,uniform).rotation.z=-s*.21;
 rod(s*.122,.502,0,.01,.01,gold,'y',uniform);
 // 肘部屈曲，双手落在膝上。
 const elbow=[s*.224,.195,.048],wrist=[s*.128,.181-s*.023,.256];
 span(uniform,wool,[s*.191,.424,-.004],elbow,.087,.091);
 oval(...elbow,.079,.078,.077,greatcoat,uniform);
 span(uniform,wool,elbow,wrist,.073,.079);
 span(uniform,pine,[s*.157,.183-s*.023,.207],wrist,.06,.062);
 const hand=group(...wrist,uniform);hand.rotation.y=-s*.58;
 oval(0,-.021,.039,.044,.031,.063,skin,hand);
 for(let j=0;j<4;j++){
   const a=.019*j-.029;
   span(hand,skin,[a,-.026,.079],[a,-.052,.141-.008*Math.abs(j-1)],.011);
 }
 span(hand,skin,[-s*.032,-.009,.01],[-s*.051,-.021,.071],.015);
}
pad(pocket,linen,.104,.319,.157,.132,.126,.039,.17).rotation.z=.12;
box(.102,.378,.17,.121,.016,.028,hem,pocket).rotation.z=.13;
rod(0,.512,0,.068,.12,skin,'y',uniform);
rod(0,.49,0,.086,.063,pine,'y',uniform);
batch(uniform);
// 头与躯干分开转动，睡着时带有很小的低头动作。
const neck=group(0,.519,0,chest),head=group(0,.12,.006,neck);
loft(head,skin,0,0,0,[[-.128,.014,.014,0,.066],[-.118,.044,.045,0,.049],[-.091,.063,.081,0,.018],[-.066,.071,.098,0,.002],[-.044,.08,.103],[-.021,.084,.105],[.001,.083,.1],[.049,.083,.102],[.085,.073,.089],[.112,.052,.063],[.131,.004,.002]]);
loft(head,hair,0,0,-.01,[[.043,.085,.105],[.078,.089,.116],[.102,.078,.103,-.007],[.126,.054,.071,-.011],[.137,0,0]]);
oval(0,.019,-.061,.083,.096,.055,hair,head);
for(const s of [-1,1]){
 oval(s*.083,-.023,.001,.018,.031,.019,skin,head);
 oval(s*.095,-.02,.004,.006,.023,.012,lip,head);
 span(head,hair,[s*.081,.066,.025],[s*.081,-.007,.023],.012,.022);
 span(head,hair,[s*.013,.015,.101],[s*.056,.02,.078],.0055);
 span(head,lip,[s*.014,-.01,.101],[s*.055,-.008,.078],.0035);
 span(head,hair,[s*.014,-.012,.101],[s*.055,-.009,.078],.002);
 oval(.009*s,-.048,.109,.009,.007,.007,skin,head);
}
span(head,skin,[0,.013,.094],[0,-.041,.119],.012,.013);
oval(0,-.046,.117,.013,.011,.011,skin,head);
oval(0,-.076,.099,.024,.003,.002,lip,head);
// 偏分的发梢与眼睑让低头的轮廓保持可读。
for(let i=0;i<8;i++){
  const u=(i-3)*.012;
  span(head,hair,[u-.02,.041,.083-Math.abs(u)*.3],[u+.014,.088,.084-Math.abs(u)*.18],.011,.014);
}
for(const s of [-1,1]){
  span(head,skin,[s*.015,-.007,.103],[s*.052,-.005,.081],.006);
  span(head,hair,[s*.018,-.014,.103],[s*.051,-.011,.081],.0016);
}
batch(head);
const wound=group(0,0,0,chest),pool=group(.406,.543,.708,guard);
for(let i=0;i<16;i++){
 const y=.485-i*.017;
 oval(.052+.022*Math.sin(i*.32),y,.126+.019*Math.sin(i*.166),.037+rnd()*.046,.042,.017,i%3?stain:blood,wound);
}
for(let i=0;i<38;i++){
 const a=rnd()*pi*2,r=rnd()*.155;
 oval(.039+Math.sin(a)*r,.334+Math.cos(a)*r,.155,.002+rnd()*.009,.004+rnd()*.017,.006,stain,wound);
}
for(let i=0;i<18;i++){
 oval(rnd()*.27-.09,-.022,rnd()*.136-.042,.094,.014,.072,i%2?blood:stain,pool);
}
for(let i=0;i<9;i++){
 const h=.03+rnd()*.24;
 oval(rnd()*.36-.26,-h*.5-.071,.177,.005+rnd()*.017,h*.5,.006,blood,pool);
}
batch(pool);batch(wound);
// 另一侧独立的挂钩、翻领军大衣、腰带和空靴。
const rack=group(0,0,0,coat),clothes=group(-.075,0,.177,rack);
const boots=[];
box(0,1.972,.029,1.053,.134,.053,trim,rack);
for(let x of [-.425,-.07,.354]){
 bolt(x,1.994,.061,rack);
 rod(x,1.95,.117,.014,.149,brass,'z',rack);
 rod(x,1.981,.188,.014,.089,brass,'y',rack);
 oval(x,2.029,.188,.024,.024,.024,gold,rack);
}
shadow(-.05,1.15,.009,1.26,2.41,rack);
loft(clothes,greatcoat,0,0,0,[[.449,.292,.123],[.469,.301,.134],[.67,.281,.14],[.965,.243,.129],[1.205,.192,.116],[1.471,.222,.12],[1.705,.256,.121],[1.786,.241,.116],[1.86,.118,.093],[1.951,.062,.048],[1.962,0,0]],.095);
box(.033,1.042,.136,.019,1.155,.014,pine,clothes);
const flaps=group(-.075,0,.177,coat),turned=group(-.075,0,.177,coat);
for(const s of [-1,1]){
 const arm=group(.274*s,1.753,0,clothes);arm.rotation.z=s*.101;
 loft(arm,greatcoat,0,0,0,[[-.733,.065,.084],[-.625,.068,.088],[-.389,.077,.098],[-.079,.098,.122],[.031,.076,.085],[.062,0,0]],.1);
 loft(arm,pine,0,0,0,[[-.727,.07,.094],[-.644,.074,.095]]);
 box(.093*s,1.72,.106,.113,.326,.044,pine,clothes).rotation.z=-s*.491;
 box(.126*s,1.795,.133,.146,.08,.026,wool,clothes).rotation.z=-s*.4;
 const flap=group(.151*s,1.062,.102,flaps);flap.rotation.y=s*.296;
 box(0,0,.014,.149,.047,.023,wool,flap).rotation.z=s*.155;
 const lining=group(.153*s,1.025,.135,turned);lining.rotation.z=s*.126;
 pad(lining,hem,0,-.032,0,.164,.132,.054,.12);
 oval(0,.031,.019,.086,.022,.043,black,lining);
 pad(lining,linen,0,.012,.049,.168,.031,.033,.1);
 box(0,.105,-.002,.155,.051,.018,wool,lining).rotation.x=.34;
 rod(0,.11,.011,.009,.008,brass,'z',lining);
 for(let i=0;i<5;i++)rod(.068*s,1.518-.119*i,.142,.014,.012,brass,'z',clothes);
 const boot=group(.103*s,.008,s===1?.305:.211,coat);boot.rotation.y=s*.19-.063;
 boots.push({boot,s});
 shadow(0,.003,.088,.43,.684,boot,true);
 oval(0,.024,.096,.082,.022,.191,black,boot);
 oval(0,.074,.115,.076,.062,.168,hide,boot);
 loft(boot,hide,0,0,0,[[.03,.076,.086],[.113,.071,.09],[.144,.077,.081],[.174,.065,.068],[.235,.074,.074],[.403,.086,.089],[.447,.084,.088]],.052);
 loft(boot,leather,0,0,0,[[.418,.087,.092],[.446,.088,.093],[.45,.074,.078]]);
 oval(0,.431,0,.078,.007,.081,black,boot);
 box(.077*s,.406,0,.016,.085,.046,leather,boot);
}
for(const x of [.318,.389])box(x,1.454,.137,.054,1.112,.016,leather,rack).rotation.z=(x-.353)*.79;
box(.334,.951,.157,.078,.093,.024,brass,rack);
box(.334,.951,.173,.056,.072,.013,leather,rack);
rod(.334,.955,.185,.005,.07,gold,'y',rack);
batch(rack);batch(flaps);batch(turned);
// 物品与容器分批绘制，准星与实物共用局部坐标，钥匙也跟随士兵呼吸。
const lootTargets=[];
function loot(id,parent,x,y,z,w,h,d){
 batch(parent);
 const eye=new T.Vector3();
 lootTargets.push([id,'',x,y,z,w,h,d,parent,()=>parent.visible&&
   (id!=='key'||parent.worldToLocal(eye.copy(kit.viewer.position)).z>0)]);
}
const glint=(color,metalness=.3)=>mat(color,.41,metalness,{emissive:color,emissiveIntensity:.14});
const gilt=glint(0xfabd5e,.64),ivory=glint(0xe1cf98,0),walnut=glint(0x93512b,.05);
// 左袋露出旧笔记本，干花夹在纸页间。
const memo=group(-.227,1.107,.342,coat);memo.rotation.set(-.18,-.1,-.088);
box(0,0,0,.116,.151,.018,ivory,memo);
box(-.056,0,.002,.015,.158,.026,leather,memo);
const bookletCover=canvas(288,384,(g,w,h)=>{
 g.fillStyle='#743728';g.fillRect(0,0,w,h);
 for(let i=0;i<5200;i++){
   g.fillStyle=i%2?'#29181643':'#ffbd7142';g.fillRect(rnd()*w,rnd()*h,1+rnd()*3,2);
 }
 g.strokeStyle='#e4b268';g.lineWidth=3;g.strokeRect(22,15,w-36,h-30);
 g.lineWidth=1;g.strokeRect(28,21,w-48,h-42);
 g.fillStyle='#f2d398';g.textAlign='center';g.font='bold 39px Georgia,serif';g.fillText('NOTIZEN',147,114);
 g.fillRect(101,133,92,3);g.font='22px Georgia,serif';g.fillText('F.  KLATT',147,175);
});
box(0,0,.012,.121,.158,.006,mat(0xffffff,.86,0,{map:bookletCover}),memo);
for(const y of [-.059,.058])box(-.055,y,.002,.015,.005,.029,brass,memo);
span(memo,pine,[.012,.073,0],[.028,.101,0],.002);
for(let i=0;i<6;i++){
 const a=i*pi/3;
 oval(.028+.008*Math.sin(a),.101+.008*Math.cos(a),0,.004,.009,.003,ivory,memo).rotation.z=-a;
}
oval(.028,.101,.004,.005,.005,.004,walnut,memo);
loot('memo',memo,0,.018,0,.147,.165,.055);
// 右袋的铅笔有削面、露出的黑芯与磨损的漆。
const pencil=group(.078,1.099,.344,coat);pencil.rotation.set(-.22,.12,-.38);
mesh(new T.CylinderGeometry(.0105,.0105,.107,6),glint(0xf2b53d,.03),0,0,0,pencil);
mesh(new T.CylinderGeometry(.003,.0105,.022,6),ivory,0,.064,0,pencil);
mesh(new T.ConeGeometry(.003,.01,9),black,0,.08,0,pencil);
for(const y of [-.036,-.029])rod(0,y,0,.0109,.004,leather,'y',pencil);
for(let i=0;i<3;i++)oval(-.003+i*.003,-.017+i*.002,.009,.001,.002,.001,walnut,pencil);
loot('pencil',pencil,0,.015,0,.078,.15,.06);
// 旧布翻到右靴外沿。刀尖仍在靴筒里，露出双铆钉木柄、护手和刀槽。
pad(turned,hem,.203,.419,.219,.123,.126,.065,.14).rotation.z=-.19;
const knife=group(.132,.572,.371,coat);knife.rotation.set(.17,.06,-.23);
const steel=glint(0xe1e4df,.55);
box(0,.063,0,.04,.13,.026,black,knife);
box(0,.064,.013,.035,.121,.01,walnut,knife);
for(const y of [.019,.106])bolt(0,y,.019,knife,gilt,.005);
box(0,.13,0,.046,.014,.032,brass,knife);
box(0,.12,0,.044,.005,.033,gilt,knife);
box(0,0,0,.108,.016,.03,gilt,knife);
for(const s of [-1,1])bolt(s*.04,0,.016,knife,iron,.004);
box(0,-.106,0,.048,.211,.008,steel,knife);
box(-.006,-.106,.004,.008,.17,.002,iron,knife);
box(.021,-.106,.004,.006,.21,.003,ivory,knife);
loot('knife',knife,0,.011,0,.112,.265,.066);
// 贴身内袋。细麻绳系在黄铜钥匙的圆柄上，沾血时保留可辨认的齿形。
oval(.1,.376,.184,.058,.008,.011,black,pocket).rotation.z=.13;
const key=group(.105,.329,.199,chest);key.rotation.set(-.07,.366,-.33);
ring(0,.038,0,.022,.005,gilt,key);
rod(0,-.016,0,.005,.074,gilt,'y',key);
for(const y of [.01,.004,-.029])rod(0,y,0,.008,.004,gilt,'y',key);
for(const [y,w] of [[-.039,.013],[-.051,.019]])box(w/2,y,0,w,.008,.009,gilt,key);
for(let i=-2;i<=2;i++)rod(i*.003,.059,0,.002,.014,ivory,'z',key);
shadow(.008,0,-.011,.092,.145,key);
loot('key',key,0,.003,0,.105,.147,.057);
const stained=group(0,0,0,key);
span(stained,stain,[-.007,.057,.006],[.003,.061,.006],.0035);
for(const y of [-.018,-.011,-.007])oval(0,y,.003,.005,.006,.004,stain,stained);
let tucked=0,tidy=0,lastTime,stirAt=-10;
function update(t,reduced,state){
 const blend=reduced||lastTime==null?1:1-Math.exp(-Math.max(0,t-lastTime)*5.5);
 if(state.covered&&!tucked&&lastTime!=null)stirAt=t;
 lastTime=t;
 tucked+=(Number(!!state.covered)-tucked)*blend;
 tidy+=(Number(!!state.bootsStraight)-tidy)*blend;
 const lift=Math.sin(tucked*pi),shift=!state.dead&&!reduced?Math.sin((t-stirAt)*5)*Math.exp(-Math.max(0,t-stirAt)*2):0;
 cover.scale.x=1+.12*tucked;
 cover.position.set(.128*tucked,.082*lift+.027*tucked-.04*(1-tucked),-.057*tucked);
 cover.rotation.x=-.042*tucked;
 for(const {boot,s} of boots){
   boot.rotation.y=(s*.19-.063)*(1-tidy);
   boot.position.z=.305-(s<0?.094*(1-tidy):0);
 }
 const cycle=reduced||state.dead?0:Math.sin(t*1.56);
 chest.scale.y=1+.009*cycle;
 chest.rotation.x=state.dead?.211:-.057+.007*cycle+.13*shift;
 neck.rotation.set(state.dead?.753:.404+.027*cycle,.24,state.dead?-.51:-.139,'YXZ');
 wound.visible=pool.visible=!!state.dead;
 pocket.visible=!!(state.pocketOpen||state.keyTaken);
 key.visible=!!state.pocketOpen&&!state.keyTaken&&!state.taken?.has('key');
 stained.visible=!!state.dead;
 turned.visible=!!(state.coatOpen||state.coatEmpty);
 flaps.visible=!turned.visible;
 const searched=!!state.coatOpen&&!state.coatEmpty;
 memo.visible=searched&&!state.taken?.has('memo');
 pencil.visible=searched&&!state.taken?.has('pencil');
 knife.visible=searched&&!state.taken?.has('knife');
}
update(0,true,{});
return {guard,coat,lootTargets,update};
};
