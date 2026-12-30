/* 第八节车厢。柜门、抽屉与警报灯均由关卡状态驱动，重试时不再创建材质。 */
window.buildLockerProps=function(kit,scene){
'use strict';
const {T,viewer,group,box,rod,oval,mesh,plane,canvas,mat,basic,shadow,bolt,iron,brass,gold,wood,trim,leather,black,rnd,batch}=kit;
const pi=Math.PI,half=pi/2,signs=[-1,1],v=(...a)=>new T.Vector3(...a);
const room=group(0,0,0,scene),cab=group(2.30,0,0,room),chest=group(3.84,0,0,room);
room.name='军衣柜、生活用品柜与警戒灯';
const dark=mat(0x39281d,.71,0,{map:wood.map}), face=mat(0x99643c,.52,.04,{map:wood.map,bumpMap:wood.map,bumpScale:.0014});
const paper=mat(0xc4ae87,.9),sepia=mat(0x8e6d4c,.8),slot=basic(0x100b07);
const hoops=new Map();
function hoop(p,m,x,y,z,r,b){
 const key=r+' '+b;
 if(!hoops.has(key))hoops.set(key,new T.TorusGeometry(r,b,7,32));
 return mesh(hoops.get(key),m,x,y,z,p);
}
function line(p,m,a,b,r){
 const A=v(...a),B=v(...b),C=A.clone().lerp(B,.5);
 const part=rod(C.x,C.y,C.z,r,A.distanceTo(B),m,'y',p);
 part.quaternion.setFromUnitVectors(v(0,1,0),B.sub(A).normalize());
 return part;
}
function molding(p,x,y,z,w,h,d,m){
 for(const s of signs){
   box(x+s*(w-d)*.5,y,z,d,h,d,m,p);
   box(x,y+s*(h-d)*.5,z,w-d*2,d,d,m,p);
 }
}
function casework(p,w,h,z,depth){
 const halfW=w*.5;
 shadow(0,.008,z+.052,w*1.52,depth*1.76,p,true);
 shadow(0,h*.47,.071,w*1.5,h*1.54,p);
 box(0,h*.5,z-depth*.5+.033,w-.08,h-.18,.053,dark,p);
 for(const s of signs){
   box((halfW-.049)*s,h*.5,z,.078,h-.11,depth-.018,trim,p);
   box((halfW-.05)*s,h*.5,z+depth*.5-.039,.086,h-.128,.078,wood,p);
   for(const y of [.155,h-.161]){
     box((halfW-.05)*s,y,z+depth*.5-.035,.101,.04,.09,trim,p);
     box((halfW-.05)*s,y+.018,z+depth*.5-.035,.099,.006,.091,brass,p);
   }
   for(const a of signs){
     const x=s*(halfW-.091),b=z+a*(depth*.5-.088);
     rod(x,.047,b,.054,.082,trim,'y',p);
     rod(x,.021,b,.059,.019,brass,'y',p);
     oval(x,.055,b,.068,.047,.068,wood,p);
   }
 }
 for(const [y,dw,dy,m] of [[.091,-.016,.058,trim],[.13,-.003,.019,wood],[.143,.0,.006,brass],
   [h-.083,-.019,.084,trim],[h-.041,.002,.017,wood],[h-.03,.006,.005,brass],[h-.015,.019,.024,trim]]){
   box(0,y,z,w+dw,dy,depth+dw,m,p);
 }
}
casework(cab,1.55,2.36,.56,.96);
box(0,2.202,.566,1.409,.113,.905,wood,cab);
box(0,2.146,.565,1.408,.014,.92,trim,cab);
shadow(-.125,1.122,.146,1.58,2.14,cab);
rod(0,2.055,.487,.017,1.415,brass,'x',cab);
for(const s of signs){
 rod(s*.687,2.055,.487,.046,.042,iron,'x',cab);
 rod(s*.658,2.055,.487,.027,.025,gold,'x',cab);
}
// 贴近门缝时不靠放大木柜外面的贴图。暗漆、木纤维、金属擦痕在内侧另做实物尺度。
const grain=canvas(768,768,(g,w,h)=>{
 const img=g.createImageData(w,h),a=img.data;
 const fibres=Float32Array.from({length:w+2},rnd);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const u=i+1.9*Math.sin(j*.006+i*.037)+1.6*Math.cos(j*.004+i*.015);
   const k=(i+j*w)*4,f=(Math.floor(u)+w)%w;
   const c=Math.max(0,1.03-i/w*1.5),rim=Math.exp(-i/20);
   const gain=(.57+fibres[f]*.42+.29*rnd()+.12*Math.sin(u*.173)+.12*Math.sin(u*.032))*(.33+c*.65);
   a[k]=(68+77*rim)*gain;a[k+1]=(40+49*rim)*gain;a[k+2]=(24+23*rim)*gain;a[k+3]=255;
 }
 g.putImageData(img,0,0);
 for(let i=0;i<2700;i++){
   const x=rnd()*w,y=rnd()*h;
   g.fillStyle=rnd()<.5?'#ecb67922':'#0d060559';g.fillRect(x,y,.4+rnd(),2+72*rnd()**4);
 }
 for(let i=0;i<92;i++){
   const x=rnd()*w,y=rnd()*h;
   g.lineWidth=.4+1.4*rnd();g.strokeStyle=i%2?'#d1955f50':'#10060196';
   g.beginPath();g.moveTo(x,y);g.lineTo(x+14+rnd()**3*140,y-22+rnd()*47);g.stroke();
 }
});
const inner=mat(0x764426,.97,0,{map:grain,emissive:0xffeede,emissiveMap:grain,emissiveIntensity:.47,bumpMap:grain,bumpScale:.002});
const bevel=mat(0x905932,.62,0,{map:wood.map,emissive:0xc58147,emissiveMap:wood.map,emissiveIntensity:.26});
const polished=mat(0xf2cb7e,.36,.51,{map:gold.map,emissive:0xffac4b,emissiveMap:gold.map,emissiveIntensity:.28});
const leaves=[];
let bruise;
for(const s of signs){
 const hinge=group(2.30+s*.688,0,1.014,scene);
 const leaf=group(-s*.342,0,0,hinge);
 hinge.name=s<0?'左扇':'右扇';
 box(0,1.142,-.007,.682,1.979,.035,wood,leaf);
 box(0,1.142,.01,.549,1.822,.009,face,leaf);
 molding(leaf,0,1.142,.014,.628,1.915,.047,trim);
 molding(leaf,0,1.142,.023,.555,1.842,.013,wood);
 molding(leaf,0,1.142,.019,.536,1.823,.005,brass);
 for(const y of [.417,1.898]){
   rod(.344*s,y,.019,.012,.141,brass,'y',leaf);
   for(const n of signs)rod(.344*s,y+n*.057,.019,.014,.018,gold,'y',leaf);
 }
 const handleX=-s*.213;
 shadow(handleX,1.218,.02,.128,.332,leaf);
 for(const y of [1.155,1.305]){
   box(handleX,y,.028,.061,.06,.017,brass,leaf);
   rod(handleX,y,.047,.019,.04,polished,'z',leaf);
   oval(handleX,y,.071,.018,.018,.019,polished,leaf);
   for(const a of signs)bolt(handleX+.021*a,y+.02,.036,leaf,iron,.004);
 }
 rod(handleX,1.23,.075,.012,.146,polished,'y',leaf);
 if(s>0){
   const x=-.277;
   box(x,1.035,.032,.114,.134,.035,brass,leaf);
   box(x,1.035,.05,.101,.122,.008,polished,leaf);
   rod(x,1.057,.056,.018,.006,slot,'z',leaf);
   box(x,1.028,.056,.014,.046,.006,slot,leaf);
   for(const a of signs)for(const b of signs)bolt(x+.04*a,1.035+b*.049,.055,leaf,brass,.005);
 }
 // 近景木纹朝向缝隙，局部压条保留门板厚度。
 for(const y of [.512,1.297,1.951]){
   const h=y===1.297?.78:y<1?.72:.51;
   const panel=plane(-s*.094,y,-.025,.494,h,inner,leaf);
   panel.rotation.set(0,pi,s===1?pi:0);
 }
 box(-s*.336,1.142,-.027,.009,1.978,.011,bevel,leaf);
 box(-s*.32,1.142,-.026,.007,1.978,.009,dark,leaf);
 box(-s*.252,1.142,-.028,.019,1.978,.013,trim,leaf);
 box(-s*.263,1.142,-.031,.004,1.978,.01,wood,leaf);
 const back=group(handleX,1.23,-.034,leaf);back.rotation.y=pi;
 box(0,0,0,.035,.195,.016,iron,back);
 for(const y of [-.075,.075]){
   rod(0,y,.009,.012,.004,brass,'z',back);bolt(0,y,.013,back,iron,.008);
 }
 batch(hinge);
 if(s===1){
   bruise=group(-.492,1.432,.026,hinge);
   oval(0,0,0,.051,.029,.004,slot,bruise);
   for(let j=0;j<9;j++){
     const y=(j-4)*.005;
     line(bruise,j%2?dark:bevel,[-.055,y,.002],[.042+.025*Math.cos(j*7),y+.014,.003],.002);
   }
   bruise.rotation.z=-.44;
 }
 leaves.push({hinge,s});
}
// 钥匙的位置取自右扇锁孔，退出锁芯后柜门才能转动。
const key=group(2.369,1.057,1.07,scene);
key.name='柜锁钥匙';
rod(0,0,.05,.008,.118,polished,'z',key);
rod(0,0,.087,.014,.012,brass,'z',key);
const bow=hoop(key,polished,0,0,.138,.031,.006);
bow.rotation.y=half;
const twine=mat(0xc3a276,.91);
for(let j=0;j<4;j++)hoop(key,twine,0,0,.094+j*.005,.011,.003);
batch(key);
// 悬挂状态下衣襟、落肩、腰身与下摆的截面不同，局部背光保留毛呢纤维。
const weave=canvas(256,256,(g,w,h)=>{
 const img=g.createImageData(w,h);
 for(let i=0;i<w*h;i++){
   const c=155+rnd()*80+((i+Math.floor(i/w))%4<2?16:0);
   img.data.set([c,c,c,255],i*4);
 }
 g.putImageData(img,0,0);
});
const wool=mat(0x627061,.95,0,{map:weave,bumpMap:weave,bumpScale:.0014,side:T.DoubleSide});
const collar=mat(0x364538,.96,0,{map:weave,bumpMap:weave,bumpScale:.002,side:T.DoubleSide});
function drape(p,m,rows,folds){
 const vertices=[],uv=[],indices=[],n=48;
 rows.forEach(([y,rx,rz],i)=>{
   for(let j=0;j<=n;j++){
     const a=pi*2*j/n,f=1+folds*(.55*Math.cos(8*a+y)+.61*Math.cos(5*a+2.1*y));
     vertices.push(Math.sin(a)*rx*f,y,Math.cos(a)*rz*f);
     uv.push(j/n,(y-rows[0][0])/(rows[rows.length-1][0]-rows[0][0]));
     const k=i*(n+1)+j;
     if(i&&j<n)indices.push(k-n-1,k-n,k,k,k-n,k+1);
   }
 });
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
 mesh(g,m,0,0,0,p);
}
const coat=group(2.182,2.055,.487,scene);
hoop(coat,brass,0,0,0,.038,.006);
rod(0,-.074,0,.006,.081,brass,'y',coat);
for(const s of signs)line(coat,wood,[0,-.103,0],[s*.256,-.195,0],.019);
drape(coat,wool,[[-1.646,.315,.141],[-1.616,.321,.153],[-1.36,.291,.139],[-1.079,.261,.128],
  [-.805,.197,.112],[-.667,.196,.112],[-.412,.237,.134],[-.267,.249,.126],
  [-.203,.226,.112],[-.179,.15,.087],[-.149,.084,.061],[-.142,.012,.016]],.084);
box(.018,-1.069,.133,.021,1.102,.013,collar,coat);
for(const s of signs){
 const arm=group(s*.259,-.239,-.003,coat);arm.rotation.z=s*.104;
 drape(arm,wool,[[-.749,.062,.095],[-.619,.069,.094],[-.317,.082,.104],[-.096,.088,.107],[-.022,.079,.103],[.018,.063,.085],[.051,.025,.037],[.053,0,0]],.084);
 drape(arm,collar,[[-.75,.069,.102],[-.663,.073,.105]],.036);
 rod(0,-.714,.098,.012,.01,brass,'z',arm);
 box(s*.081,-.332,.129,.085,.344,.031,collar,coat).rotation.z=-s*.407;
 box(s*.123,-.247,.14,.109,.097,.038,collar,coat).rotation.z=-s*.5;
 box(s*.186,-.192,.007,.133,.026,.079,collar,coat).rotation.z=-s*.207;
 box(s*.132,-.972,.132,.162,.059,.023,wool,coat).rotation.z=s*.165;
 for(let j=0;j<5;j++)rod(s*.064,-.518-j*.117,.14,.014,.018,brass,'z',coat);
}
batch(coat);
const hook=group(2.475,2.055,.64,scene);
hoop(hook,brass,0,0,0,.038,.006);
line(hook,brass,[0,-.036,0],[0,-.101,0],.006);
for(const sign of signs)line(hook,wood,[0,-.101,0],[sign*.241,-.19,0],.014);
line(hook,wood,[-.24,-.19,0],[.24,-.19,0],.009);
// 贴近衣摆后才需显示的袖口和皮带，均在视点与柜门之间。
const folds=group(2.3,1.32,.76,scene);
const cuffMat=wool.clone(),lining=collar.clone();
const thread=weave.clone();
thread.wrapT=thread.wrapS=T.RepeatWrapping;
thread.repeat.set(2.75,2.3);
cuffMat.map=cuffMat.bumpMap=lining.map=lining.bumpMap=thread;
cuffMat.color.set(0x484a3f);lining.color.set(0x272d25);
for(const s of signs){
 const sleeve=group(s*.245,s>0?-.008:.023,.166,folds);sleeve.rotation.z=s*(s===1?.094:.147);
 drape(sleeve,lining,[[-.32,.087,.054],[-.147,.084,.068],[.071,.094,.069],[.255,.089,.067],[.4,.078,.064]],.087);
 drape(sleeve,cuffMat,[[.017,.095,.071],[.022,.099,.074],[.029,.098,.073],[.041,.099,.073],[.108,.096,.073],[.114,.092,.069]],.045);
 const band=group(-s*.092,.048,-.019,sleeve);band.rotation.y=-s*(half+.45);
 rod(0,0,.001,.011,.006,brass,'z',band);
 oval(0,0,.004,.01,.01,.004,brass,band);
 hoop(band,iron,0,0,.006,.008,.0007);
 if(s===1){
   box(.018,-.063,.006,.023,.424,.008,leather,band);
   for(const a of signs)box(.018+a*.009,-.063,.01,.0007,.423,.0008,trim,band);
   molding(band,.018,-.092,.012,.034,.036,.003,brass);
   for(let i=0;i<4;i++)rod(.018,-.133-i*.017,.011,.0018,.003,slot,'z',band);
 }
}
batch(folds);
// 抽屉与内衬始终保留。每件实物独立成组，命中框随实物一起滑动、转动和撤下。
casework(chest,1.14,1.10,.39,.62);
for(const y of [.155,.563,.973])box(0,y,.378,.967,.027,.581,trim,chest);
const drawers=[],lootTargets=[],contentsByDrawer=[[],[]],travel=.47;
const felt=mat(0x45534a,.96,0,{map:weave,bumpMap:weave,bumpScale:.001});
for(let i=0;i<2;i++){
 const y=.767-i*.406;
 const drawer=group(3.84,y,0,scene);
 box(0,0,.671,.956,.368,.054,wood,drawer);
 box(0,0,.696,.856,.28,.014,face,drawer);
 molding(drawer,0,0,.702,.891,.302,.018,trim);
 molding(drawer,0,0,.709,.851,.258,.006,wood);
 box(0,-.086,.398,.918,.105,.504,dark,drawer);
 box(0,-.031,.411,.865,.009,.46,felt,drawer);
 box(0,-.006,.161,.909,.281,.024,wood,drawer);
 for(const s of signs){
   box(s*.446,-.006,.405,.023,.29,.48,wood,drawer);
   rod(.109*s,.037,.717,.034,.024,brass,'z',drawer);
   rod(.109*s,.037,.74,.013,.049,iron,'z',drawer);
   oval(.109*s,.037,.763,.019,.019,.018,gold,drawer);
   line(drawer,gold,[.109*s,.037,.763],[.092*s,-.024,.779],.009);
   line(drawer,gold,[.092*s,-.024,.779],[.064*s,-.043,.78],.009);
 }
 rod(0,-.043,.78,.01,.132,gold,'x',drawer);
 shadow(0,-.046,.707,.43,.18,drawer);
 batch(drawer);drawers.push(drawer);
}
// 从侧面或远处回头看时，视线须越过木板上沿才算能看见内容。
const drawerEye=v();
function contents(i,id,x,z,turn,w,d){
 const item=group(x,-.026,z,drawers[i]);
 item.name=id;item.rotation.y=turn;
 contentsByDrawer[i].push(item);
 const visible=()=>{
   if(!item.visible||!item.userData.exposed)return false;
   const e=drawers[i].worldToLocal(drawerEye.copy(viewer.position));
   if(e.y<=.184||e.z<.15)return false;
   return z+(e.z-z)*.193/(e.y+.009)<.644&&Math.abs(x+(e.x-x)*.148/(e.y+.009))<.438;
 };
 lootTargets.push([id,'',0,.017,0,w,.051,d,item,visible]);
 return item;
}
// 两副镜架一圆一扁，镜腿收在镜片下。镜片沿半径分别做出凸、凹曲面。
const nickel=mat(0xd4e6e9,.26,.68,{emissive:0x869fac,emissiveIntensity:.32});
function spectacles(reading){
 const p=reading?contents(0,'reading_glasses',-.147,.424,.145,.223,.136)
                :contents(0,'myopia_glasses',.147,.433,-.2,.223,.131);
 const metal=reading?polished:nickel,ry=reading?.035:.027;
 const surface=new T.LatheGeometry(Array.from({length:8},(_,i)=>{
   const u=i/7;
   return new T.Vector2(.036*u,.001+.006*(reading?1-u*u:u*u));
 }),32);
 const lens=mat(reading?0xffdb96:0x96d8ff,.12,.23,{
   side:T.DoubleSide,transparent:true,opacity:.59,depthWrite:false,
   emissive:reading?0xc69457:0x6b9fcd,emissiveIntensity:.44});
 shadow(0,.001,.005,.31,.147,p,true);
 for(const s of signs){
   const x=.044*s;
   const rim=hoop(p,metal,x,.023,0,.036,reading?.0036:.0025);
   rim.rotation.x=-half;rim.scale.y=ry/.036;
   mesh(surface,lens,x,.022,0,p).scale.z=ry/.036;
   line(p,metal,[s*.008,.023,-.004],[0,.026,-.012],.0025);
   oval(s*.011,.019,.013,.004,.005,.009,sepia,p);
   // 折起的镜腿、铰链与回弯的耳钩。
   const h=s>0?.007:.012;
   rod(s*.081,.017,0,.004,.02,metal,'y',p);
   line(p,metal,[s*.081,h,0],[-s*.049,h,s*.017],.0025);
   line(p,leather,[-s*.049,h,s*.017],[-s*.073,h,-s*.007],.004);
   const shine=oval(x-.013,.031,-ry*.51,.012,.0007,.0024,basic(0xffefcf),p);
   shine.rotation.y=.55;
 }
 batch(p);
}
spectacles(true);spectacles(false);
const packet=contents(1,'military_transfer_file',0,.405,-.089,.357,.245);
shadow(.011,.001,.012,.517,.335,packet,true);
box(0,.009,0,.346,.015,.219,sepia,packet);
box(-.003,.018,-.019,.328,.007,.228,paper,packet).rotation.y=.035;
const stamp=canvas(640,400,(g,w,h)=>{
 g.fillStyle='#cfaa73';g.fillRect(0,0,w,h);
 for(let i=0;i<7200;i++){
   g.fillStyle=i%2?'#6f482c2b':'#fff6cc49';g.fillRect(w*rnd(),h*rnd(),1+rnd()*4,1);
 }
 g.fillStyle='#f3dfb2';g.fillRect(76,59,488,258);
 g.strokeStyle=g.fillStyle='#452a1e';g.lineWidth=3;g.strokeRect(85,68,470,240);
 g.font='bold 36px Georgia,serif';g.fillText('Übergabeprotokoll',116,131);
 g.font='23px monospace';g.fillText('Sonderzug   /   9 – 10',117,176);
 g.fillText('Zielort',117,248);
 g.fillStyle='#231b13';
 for(let i=0;i<16;i++)g.fillRect(225+rnd()*23,220+rnd()*28,212+rnd()*28,7);
 g.translate(484,307);g.rotate(-.18);
 g.strokeStyle=g.fillStyle='#9d251f';g.lineWidth=6;g.strokeRect(-115,-39,230,78);
 g.lineWidth=2;g.strokeRect(-106,-30,212,60);
 g.font='bold 41px Georgia,serif';g.fillText('GEHEIM',-89,15);
});
plane(0,.022,0,.345,.218,mat(0xfff6e3,.84,0,{map:stamp,emissiveMap:stamp,emissive:0x957658}),packet).rotation.x=-half;
batch(packet);
// 墙上挂一盏有护笼的信号灯，旁边为穿孔铜面扬声器。
const wall=group(2.30,2.03,3.018,room);wall.rotation.y=pi;
const grill=canvas(256,256,(g,w,h)=>{
 g.fillStyle='#a47b43';g.fillRect(0,0,w,h);
 for(let j=0;j<25;j++)for(let i=0;i<25;i++){
   g.beginPath();g.arc(i*11+5*(j%2),j*11,4.5,0,2*pi);g.fillStyle='#27180e';g.fill();
 }
});
const pa=group(-.541,-.097,0,wall);
shadow(0,0,.003,.79,.8,pa);
rod(0,0,.038,.216,.067,trim,'z',pa);
rod(0,0,.082,.196,.04,brass,'z',pa);
rod(0,0,.105,.148,.014,mat(0xffe3b4,.53,.28,{map:grill}),'z',pa);
hoop(pa,gold,0,0,.116,.149,.008);hoop(pa,brass,0,0,.098,.188,.009);
for(let i=0;i<8;i++)bolt(.17*Math.cos(i*pi/4),.17*Math.sin(i*pi/4),.102,pa,iron,.008);
rod(-.541,.254,.038,.013,.344,brass,'y',wall);rod(-.271,.422,.038,.013,.547,brass,'x',wall);
rod(0,.318,.038,.013,.332,brass,'y',wall);
box(0,.096,.034,.185,.257,.071,iron,wall);
rod(0,.169,.132,.02,.193,brass,'z',wall);
rod(0,.136,.211,.036,.102,iron,'y',wall);
const glass=mat(0x8f190f,.28,.16,{emissive:0xff1804,emissiveIntensity:.027});
oval(0,-.019,.211,.092,.153,.092,glass,wall);
rod(0,0,.211,.091,.139,glass,'y',wall);
for(const s of signs){
 rod(0,s*.113,.211,s>0?.114:.092,.039,iron,'y',wall);
 rod(0,s*.095,.211,.106,.011,brass,'y',wall);
 hoop(wall,brass,0,s*.045,.211,.101,.005).rotation.x=half;
}
for(let j=0;j<8;j++){
 const a=pi*(j+.5)/4;
 rod(.099*Math.cos(a),0,.211+.099*Math.sin(a),.005,.19,iron,'y',wall);
}
const flare=canvas(128,128,g=>{
 const fade=g.createRadialGradient(64,64,0,64,64,64);
 fade.addColorStop(0,'#fff');fade.addColorStop(.24,'#ffffff71');fade.addColorStop(.69,'#ffffff16');fade.addColorStop(1,'#ffffff00');
 g.fillStyle=fade;g.fillRect(0,0,128,128);
});
const halo=new T.Sprite(new T.SpriteMaterial({color:0xff3a13,map:flare,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
wall.add(halo);halo.position.set(0,-.012,.328);halo.scale.set(1.26,1.17,1);
const beacon=new T.PointLight(0xff240f,0,4.3,1.5);
wall.add(beacon);beacon.position.set(0,-.085,.553);
batch(room);
// 各个状态变化只更新变换和光照，静态木工与五金共用同一批次。
let opening=0,gap=0;
function update(t,dt,reduced,s){
 const hidden=!!s.hidden&&(reduced||s.insideTime>=.31);
 const u=s.unlockTime||0;
 key.visible=!!s.open&&!reduced&&u<.58;
 if(key.visible){
   const turn=T.MathUtils.smoothstep(u,.12,.46);
   key.position.z=1.07+.14*(1-T.MathUtils.smoothstep(u,0,.14))+.15*T.MathUtils.smoothstep(u,.46,.58);
   key.rotation.z=-2.86*turn;
 }
 const blend=reduced?1:1-Math.exp(-dt*8);
 const knock=hidden&&s.phase===5&&s.phaseTime>=.246?Math.max(0,.596-s.phaseTime):0;
 const rattle=(!reduced&&hidden&&knock>0)?Math.sin(knock*103)*knock*.016:0;
 opening+=((s.open&&u>=.57&&!hidden?1:0)-opening)*blend;
 gap+=(Number(hidden)-gap)*blend;
 const tug=hidden&&s.phase===4&&!reduced?.031*(T.MathUtils.smoothstep(s.phaseTime,.94,1.06)-T.MathUtils.smoothstep(s.phaseTime,1.06,1.25)):0;
 for(const {hinge,s:side} of leaves){
   hinge.rotation.y=side*(1.163*opening+rattle+(side===1?tug:0));
   hinge.position.x=2.30+side*(.688+.083*gap);
 }
 folds.visible=hidden;
 if(hidden)folds.rotation.z=reduced?0:.009*Math.sin(t*1.77)+rattle+.14*Math.exp(-s.insideTime*2.6)*Math.sin(s.insideTime*7);
 bruise.visible=!!s.safe||s.phase>=5;
 coat.rotation.z=reduced||s.heldHanger?0:.014*Math.sin(2.47*t);
 hook.rotation.z=reduced||s.heldHanger?0:.062*Math.sin(2.47*t+.6);
 for(let i=0;i<2;i++){
   const pos=drawers[i].position;
   const slide=s.drawerOpen===i?travel:0;
   pos.z+=(slide-pos.z)*blend;
   for(const item of contentsByDrawer[i]){
     item.visible=pos.z>.001&&!s.drawerTaken?.has(item.name);
     item.userData.exposed=s.drawerOpen===i&&pos.z>.4;
   }
 }
 const active=s.searching&&!s.safe&&!s.caught;
 const pulse=active?(reduced?.61:.09+.91*(.5+.5*Math.cos(t*5.12))**1.4):0;
 glass.emissiveIntensity=.027+2.1*pulse;
 halo.visible=!!active;halo.material.opacity=.68*pulse;
 beacon.intensity=2.96*pulse;
}
update(0,0,true,{});
return {update,leaves,drawers,lootTargets};
};
