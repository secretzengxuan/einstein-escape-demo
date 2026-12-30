/* 第四关 · 后勤通道。墙面和人物保持在现场，只有清单与一层工作衣可取。 */
window.buildServicePassage=function(kit,scene,s){
'use strict';
const {T,group,box,rod,oval,plane,mesh,mat,basic,canvas,rnd,batch}=kit;
const pi=Math.PI,half=pi/2,up=new T.Vector3(0,1,0);
const yard=group(),paper=group(),jacket=group();
yard.name='后勤通道';paper.name='材料采购清单';jacket.name='清洁工作服';
function bar(p,m,a,b,r){
 const v=new T.Vector3(...a),d=new T.Vector3(...b).sub(v),mid=v.addScaledVector(d,.5);
 const o=rod(mid.x,mid.y,mid.z,r,d.length(),m,'y',p);
 o.quaternion.setFromUnitVectors(up,d.normalize());
}
function noise(g,w,h,amount){
 const data=g.getImageData(0,0,w,h),c=data.data;
 for(let i=0;i<c.length;i+=4){
   const v=(rnd()+rnd()-1)*amount;
   c[i]+=v;c[i+1]+=v;c[i+2]+=v;
 }
 g.putImageData(data,0,0);
}
const plaster=canvas(256,256,(g,w,h)=>{
 g.fillStyle='#dedbd2';g.fillRect(0,0,w,h);
 for(let i=0;i<750;i++){g.fillStyle=i%3?'#231e1a12':'#ffffff26';g.fillRect(rnd()*w,rnd()*h,rnd()*8,rnd()**4*75)}
 noise(g,w,h,43);
});
const worn=(color,rough=.8,metal=0)=>mat(color,rough,metal,{map:plaster,bumpMap:plaster,bumpScale:.0014});
const black=worn(0x272727),lead=worn(0x53565b,.57,.48),tin=worn(0x848984,.49,.42),brass=worn(0xbc9154,.48,.49),
 rust=worn(0x895337),snow=worn(0xdbe4eb),slate=worn(0x68635c),chalk=worn(0xb1a087),paperMat=worn(0xe5d5ad);
const amber=basic(0xf6cb86),bulb=basic(0xffefd2),dim=basic(0x846244),cold=mat(0x24303a,.32,.1,{map:plaster,emissive:0x101a24});
const fade=canvas(128,128,g=>{
 const r=g.createRadialGradient(64,64,0,64,64,64);
 r.addColorStop(0,'#fff');r.addColorStop(.42,'#ffffff98');r.addColorStop(1,'#ffffff00');
 g.fillStyle=r;g.fillRect(0,0,128,128);
});
const shade=basic(0x090706,{map:fade,transparent:true,opacity:.86,depthWrite:false});
function shadow(x,z,w,d){plane(x,.012,z,w,d,shade,yard).rotation.x=-half}
const brick=canvas(1024,1024,(g,w,h)=>{
 g.fillStyle='#685950';g.fillRect(0,0,w,h);
 for(let j=0;j<32;j++)for(let i=-1;i<12;i++){
   const x=(i+j%2*.5)*w/12+1,y=j*32+1;
   const value=24+rnd()*15;
   g.fillStyle='#3c3631';g.fillRect(x,y,83,30);
   g.fillStyle='hsl('+(6+14*rnd())+','+(13+rnd()*24)+'%,'+value+'%)';
   g.fillRect(x+1,y,81,28);g.fillStyle='#ffe6c436';g.fillRect(x+2,y,79,1.6);
   for(let k=0;k<17;k++){
     g.fillStyle=k%2?'#28181524':'#a986671a';g.fillRect(x+rnd()*67,y+rnd()*26,1+rnd()*18,1+rnd()*5);
   }
 }
 for(let i=0;i<3500;i++){g.fillStyle='#100e0e0b';g.fillRect(rnd()*w,rnd()*h,1+rnd()*22,1+rnd()**4*156)}
 noise(g,w,h,52);
});
brick.wrapS=brick.wrapT=T.RepeatWrapping;
const masonry=mat(0xffffff,.94,0,{map:brick,bumpMap:brick,bumpScale:.009});
function wall(p,x,y,w,h){
 box(x,y,-.13,w,h,.25,black,p);
 const geo=new T.PlaneGeometry(w,h),uv=geo.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setXY(i,(uv.getX(i)*w+x-w/2)/3.24,(uv.getY(i)*h+y-h/2)/3.24);
 mesh(geo,masonry,x,y,0,p);
}
function coping(p,x,y,w){
 box(x,y,.04,w,.19,.26,slate,p);box(x,y+.104,.042,w,.047,.259,snow,p);
}
function base(p,x,w){
 const n=Math.ceil(w/.71);
 for(let i=0;i<n;i++)for(let j=0;j<2;j++)box(x-w/2+(i+.5)*w/n,.142+j*.281,.033,w/n-.009,.272,.104,slate,p);
 box(x,.575,.048,w,.058,.135,lead,p);
 box(x,.605,.084,w,.021,.068,snow,p);
}
function downpipe(p,x,h){
 rod(x,h/2,.115,.074,h,lead,'y',p);
 for(let y=.36;y<h;y+=1.59){
   rod(x,y,.115,.091,.077,black,'y',p);
   rod(x,y+.047,.115,.09,.023,tin,'y',p);
   box(x,y,.054,.227,.057,.1,lead,p);
   for(const sign of [-1,1])rod(x+sign*.098,y,.11,.013,.035,rust,'z',p);
 }
}
function windowBay(p,x,y,w,lamp){
 const h=1.76;
 box(x,y,.02,w+.145,h+.12,.088,black,p);
 box(x,y,.067,w,h,.013,cold,p);
 if(lamp)box(x+w/8,y,.076,w/4-.015,h/3-.012,.012,dim,p);
 for(let i=-2;i<=2;i++)box(x+i*w/4,y,.091,.035,h+.04,.056,lead,p);
 for(let i=0;i<=3;i++)box(x,y-h/2+i*h/3,.09,w+.07,.038,.057,lead,p);
 if(lamp)plane(x+w/8,y,.085,w/4,.57,basic(0xffb659,{map:fade,transparent:true,opacity:.78,depthWrite:false,blending:T.AdditiveBlending}),p);
 coping(p,x,y-h/2-.092,w+.23);
}
const facade=group(0,0,-4.95,yard);
wall(facade,0,4.9,12,9.8);coping(facade,0,9.76,12);
for(const side of [-1,1]){
 base(facade,side*2.03,2.48);
 downpipe(facade,side*2.854,9.65);
 for(let j=0;j<2;j++)windowBay(facade,side*1.63,4.33+3.29*j,1.748,side===(j?-1:1));
 const p=group(3.25*side,0,.575,yard);p.rotation.y=-side*half;
 const h=side<0?5.21:7.89;
 wall(p,0,h/2,11.05,h);base(p,0,11.05);coping(p,0,h,11.06);
 for(const x of [-4.37,-1.46,1.46,4.37]){
   windowBay(p,x,3.58,1.74,side>0&&x<0&&x>-3);
   if(side>0)windowBay(p,x,6.34,1.74,x>4);
 }
 for(const x of [-2.93,0,2.93]){
   box(x,h/2,.052,.295,h,.118,slate,p);
   coping(p,x,2.286,.36);
 }
 for(const y of [2.316,2.505]){
   rod(0,y,.178,.059,11,lead,'x',p);
   for(let i=-4;i<=4;i++)rod(i*1.22,y,.178,.071,.075,rust,'x',p);
 }
 downpipe(p,4.935,h);
 for(let j=0;j<22;j++)oval(side*3.18,.02,-4.71+j*.5,.09+rnd()*.12,.061+rnd()*.055,.31,snow,yard);
}
// 旧铁门、编号牌、门框里透出的细线。
const enamel=canvas(384,640,(g,w,h)=>{
 g.fillStyle='#495949';g.fillRect(0,0,w,h);
 for(let i=0;i<440;i++){
   const x=i%3?rnd()*w:rnd()**3*24+(i%2?w-24:0),y=rnd()*h;
   g.fillStyle='#22160926';g.fillRect(x,y,1+6*rnd(),rnd()**5*136);
   g.fillStyle=i%2?'#997054':'#443124';
   for(let j=0;j<6;j++)g.fillRect(x+rnd()*6,y+rnd()*9,rnd()*3,rnd()*4);
 }
 noise(g,w,h,32);
});
const sign=canvas(512,164,(g,w,h)=>{
 g.fillStyle='#d2c7ad';g.fillRect(0,0,w,h);g.strokeStyle=g.fillStyle='#241c18';g.lineWidth=6;g.strokeRect(9,9,w-18,h-18);
 g.textAlign='center';g.font='bold 52px Georgia';g.fillText('REINIGUNG',256,76);g.font='31px Georgia';g.fillText('PERSONALEINGANG',256,128);noise(g,w,h,26);
});
box(0,1.16,.036,1.51,2.34,.11,black,facade);
box(0,1.165,.091,1.332,2.27,.065,mat(0xffffff,.56,.19,{map:enamel,bumpMap:enamel,bumpScale:.003}),facade);
box(0,2.363,.063,1.67,.15,.216,slate,facade);
box(0,.015,.126,1.615,.041,.379,slate,facade);
box(0,.043,.108,1.306,.014,.012,amber,facade);
box(-.669,1.159,.103,.006,2.23,.016,dim,facade);
for(const side of [-1,1])box(side*.728,1.153,.084,.104,2.292,.128,lead,facade);
for(const y of [.351,1.905]){box(.617,y,.141,.123,.086,.048,lead,facade);rod(.677,y,.18,.018,.158,tin,'y',facade)}
plane(0,1.68,.128,.547,.176,mat(0xffffff,.65,.1,{map:sign}),facade);
for(const a of [-1,1])for(const b of [-1,1])rod(a*.247,1.68+b*.063,.132,.007,.012,brass,'z',facade);
box(-.543,1.02,.14,.083,.295,.027,brass,facade);
rod(-.543,1.074,.2,.031,.133,brass,'z',facade);
rod(-.462,1.074,.252,.021,.194,brass,'x',facade);rod(-.543,.957,.154,.014,.006,black,'z',facade);
rod(0,2.84,.2,.026,.42,black,'z',facade);rod(0,2.77,.387,.049,.179,lead,'y',facade);
mesh(new T.CylinderGeometry(.057,.245,.099,24),lead,0,2.748,.387,facade);
oval(0,2.697,.387,.11,.083,.11,bulb,facade);
for(let i=-1;i<=1;i++)rod(i*.067,2.656,.476,.004,.085,black,'y',facade);
plane(0,2.659,.561,1.06,1.04,basic(0xf5ae55,{map:fade,transparent:true,opacity:.54,blending:T.AdditiveBlending,depthWrite:false}),facade);
// 广场方向。回头能从拱洞里看见围墙边岗楼的灯。
const arch=group(0,0,6.1,yard);arch.rotation.y=pi;
for(const side of [-1,1]){
 wall(arch,side*2.275,2.256,2.05,4.512);base(arch,side*2.29,1.961);coping(arch,side*2.28,2.31,2.048);
 box(side*1.35,1.1,-.24,.2,2.2,.8,slate,arch);
}
const archTop=new T.Shape();
archTop.moveTo(-1.25,4.516);archTop.lineTo(1.25,4.516);
for(let i=0;i<=32;i++){
 const a=pi*i/32;
 archTop.lineTo(1.25*Math.cos(a),2.214+1.25*Math.sin(a));
}
archTop.closePath();
const archGeo=new T.ShapeGeometry(archTop),archUV=archGeo.attributes.uv;
for(let i=0;i<archUV.count;i++)archUV.setXY(i,archUV.getX(i)/3.24,archUV.getY(i)/3.24);
mesh(archGeo,masonry,0,0,0,arch);
coping(arch,0,4.51,6.58);
for(let i=0;i<25;i++){
 const a=pi*(i+.5)/25;
 box(1.389*Math.cos(a),2.214+1.389*Math.sin(a),-.215,.283,.172,.75,slate,arch).rotation.z=a;
}
const distant=basic(0x14202e),mist=basic(0x293a4d);
box(0,1.31,-18,45,2.9,.42,mist,arch);
for(let i=-7;i<=7;i++)box(i*2.57,1.42,-17.74,.156,3,.28,distant,arch);
for(const side of [-1,1]){
 const x=side>0?3.9:-1.76;
 for(const sign of [-1,1])box(x+sign*.77,2.65,-13,.162,5.3,.186,distant,arch);
 box(x,4.98,-13,2.2,1.59,1.81,distant,arch);
 box(x,5.13,-12.07,1.936,.716,.081,dim,arch);
 for(let i=-1;i<=1;i++)box(x+i*.742,5.13,-11.99,.08,.746,.09,distant,arch);
 box(x,5.817,-13,2.83,.164,2.354,mist,arch);
}

// 沿布料截面放样。袖口、领口、绷紧的膝盖各有各的粗细与褶皱。
function cloth(p,m,rows,axis=[1,0,0],fold=.038){
 const n=18,verts=[],uv=[],indices=[],set=new T.Vector3(...axis);
 const centers=rows.map(([x,y,z])=>new T.Vector3(x,y,z));
 rows.forEach(([x,y,z,a,b],i)=>{
   const tangent=centers[Math.min(i+1,rows.length-1)].clone().sub(centers[Math.max(0,i-1)]).normalize();
   const normal=set.clone().cross(tangent).normalize(),across=tangent.clone().cross(normal);
   for(let j=0;j<n;j++){
     const t=j*2*pi/n,r=1+fold*(Math.sin(t*6+i*.78)+.55*Math.sin(t*4-i*1.09));
     const v=centers[i].clone().addScaledVector(across,a*Math.cos(t)*r).addScaledVector(normal,b*Math.sin(t)*r);
     verts.push(v.x,v.y,v.z);uv.push(j/n,i/(rows.length-1));
     const k=i*n+j,l=i*n+(j+1)%n;
     if(i)indices.push(k-n,k,l-n,k,l,l-n);
   }
 });
 for(let j=1;j<n-1;j++){
   const k=(rows.length-1)*n;
   indices.push(0,j,j+1,k,k+j+1,k+j);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(indices);g.computeVertexNormals();mesh(g,m,0,0,0,p);
}
const clothGray=worn(0x827c70),hemp=worn(0xab8964),charcoal=worn(0x3f4446);
const rubbish=group(-2.32,0,1.15,yard);
shadow(-2.35,1.1,2.12,2.43);
function bin(x,y,z,scale,angle){
 const p=group(x,y,z,rubbish);
 p.scale.setScalar(scale);p.rotation.order='YXZ';p.rotation.x=angle;
 if(angle)p.rotation.y=.42;
 rod(0,.35,0,.31,.68,lead,'y',p);rod(0,.693,0,.308,.014,black,'y',p);
 for(let j=0;j<18;j++){
   const a=pi*j/9;
   box(.31*Math.sin(a),.353,.31*Math.cos(a),.027,.575,.029,tin,p).rotation.y=a;
 }
 for(const h of [.04,.084,.636,.69])rod(0,h,0,.328,.027,tin,'y',p);
 rod(0,.707,0,.303,.009,black,'y',p);
 const handle=mesh(new T.TorusGeometry(.331,.012,6,22,pi),tin,0,.561,0,p);handle.rotation.x=pi-.49;
 for(const d of [-1,1])rod(d*.329,.557,0,.033,.037,rust,'x',p);
}
bin(-.4,0,-.31,1.19,0);bin(.052,.249,-.39,.749,half);
cloth(rubbish,hemp,[[-.35,.015,.48,.211,.178],[-.35,.085,.45,.246,.254],[-.36,.169,.42,.24,.275],
 [-.34,.346,.41,.192,.182],[-.31,.438,.407,.146,.141],[-.3,.497,.44,.067,.062],[-.284,.542,.418,.067,.065],[-.26,.633,.48,.127,.103]],undefined,.1);
rod(-.293,.53,.429,.074,.027,charcoal,'y',rubbish);
for(let i=0;i<4;i++){
 const x=.115+.17*rnd(),z=.24+.152*i;
 cloth(rubbish,i%2?clothGray:charcoal,[[x,.013,z,.157,.117],[x-.05,.069,z,.231,.125],[x+.035,.12,z,.138,.092],[x-.034,.138,z,.087,.054]],undefined,.19);
}
// 扫帚和破抹布
bar(rubbish,hemp,[-.054,.163,-.615],[-.637,1.605,-.808],.02);
cloth(rubbish,hemp,[[.048,.008,-.59,.173,.075],[-.032,.15,-.59,.113,.06],[-.084,.243,-.616,.07,.057],[-.087,.293,-.624,.037,.044]],undefined,.105);
bar(rubbish,lead,[-.068,.211,-.611],[-.084,.243,-.616],.082);
cloth(rubbish,clothGray,[[.01,.395,-.193,.107,.02],[-.017,.571,-.151,.11,.025],[-.058,.776,-.117,.082,.025],
 [-.124,.848,-.101,.101,.038],[-.169,.82,-.164,.091,.035]], [0,0,1],.104);
for(let i=0;i<17;i++){
 const x=.4+rnd()*.29,z=rnd()*1.54-.8;
 box(x,.018,z,.026+rnd()*.098,.018,.024+rnd()*.052,i%3?black:tin,rubbish).rotation.y=rnd()*pi;
}
const manifest=canvas(288,408,(g,w,h)=>{
 g.fillStyle='#e4d2ae';g.fillRect(0,0,w,h);g.fillStyle='#3d3327';
 g.font='bold 19px Georgia';g.fillText('LIEFERLISTE',28,53);
 for(let j=0;j<16;j++){
   g.fillRect(23,81+j*17,228,1);
   for(let k=0;k<3;k++)g.fillRect(25+k*76,85+j*17,22+rnd()*43,4);
 }
 g.translate(193,316);g.rotate(-.3);g.font='bold 17px Georgia';g.strokeStyle=g.fillStyle='#9e291a';g.lineWidth=3;
 g.strokeRect(-53,-18,106,33);g.fillText('GEHEIM',-35,6);noise(g,w,h,35);
});
const slip=group(-1.802,.041,1.159,paper);slip.rotation.set(-half+.096,0,.63);
box(0,0,0,.198,.287,.009,paperMat,slip);
plane(0,0,.006,.198,.286,mat(0xffffff,.93,0,{map:manifest}),slip);

// 两位在夜班中遇难的劳工。一位背靠墙根，另一位侧卧，制服下还有衬衣。
const wool=worn(0x596167),hem=worn(0x454b51),linen=worn(0xb1a79a),leather=worn(0x45342d),
 skin=worn(0xba9280),cheek=worn(0x946854),hair=worn(0x362922),blood=worn(0x541e18,.63);
const patchMap=canvas(256,104,(g,w,h)=>{
 g.fillStyle='#c3b69b';g.fillRect(0,0,w,h);g.fillStyle='#201c19';g.font='bold 60px monospace';g.fillText('07426',35,71);
 g.strokeStyle='#5c3024';g.lineWidth=4;g.strokeRect(8,8,w-16,h-16);noise(g,w,h,32);
});
const patch=mat(0xffffff,.97,0,{map:patchMap});
function face(p,hat){
 cloth(p,skin,[[0,-.124,.068,.027,.018],[0,-.117,.055,.045,.042],[0,-.095,.034,.069,.064],
 [0,-.063,.018,.075,.089],[0,-.021,0,.082,.097],[0,.017,0,.085,.105],[0,.076,0,.081,.088],[0,.108,0,.051,.056],[0,.118,0,.011,.008]],undefined,0);
 oval(0,.021,-.047,.093,.097,.079,hair,p);
 oval(0,.075,-.004,.095,.064,.104,hair,p);
 for(const side of [-1,1]){
   const a=side;
   oval(.082*a,-.01,-.008,.015,.029,.019,cheek,p);
   oval(.031*a,-.007,.091,.023,.008,.006,cheek,p).rotation.y=.325*a;
   bar(p,hair,[a*.011,.011,.105],[a*.056,.015,.081],.004);
   bar(p,hair,[a*.016,-.01,.099],[a*.051,-.007,.087],.0016);
   bar(p,cheek,[a*.013,-.061,.107],[a*.021,-.064,.103],.0028);
   oval(.009*a,-.041,.113,.009,.007,.01,cheek,p);
 }
 bar(p,skin,[0,.012,.096],[0,-.035,.119],.011);
 oval(0,-.038,.118,.012,.01,.011,skin,p);
 oval(0,-.063,.106,.019,.003,.004,cheek,p);
 if(hat){
   cloth(hat,wool,[[0,.019,0,.1,.127],[0,.037,.005,.115,.135],[-.007,.07,.004,.119,.146],
    [-.009,.099,.006,.116,.14],[-.005,.136,.005,.102,.12],[0,.152,.003,.028,.026]],undefined,.023);
   oval(0,.024,.08,.097,.012,.093,hem,hat).rotation.x=.118;
   oval(0,.152,0,.01,.005,.01,hem,hat);
   for(const a of [-1,1])bar(hat,hem,[a*.011,.143,.032],[a*.085,.084,.099],.0026);
 }
}
function torso(p,m,outer,turned=false){
 const extra=outer?.021:0;
 cloth(p,m,[[0,-.02,0,.165+extra,.111+extra],[0,.057,0,.17+extra,.124+extra],
   [0,.114,0,.154+extra,.114+extra],[0,.23,.01,.153+extra,.114+extra],
   [0,.362,.009,.179+extra,.122+extra],[0,.47,.006,.192+extra,.11+extra],[0,.492,0,.176+extra,.093+extra],
   [0,.548,.008,.073+extra,.067+extra]],undefined,.032);
 const z=.12+extra;
 for(let i=0;i<5;i++)rod(0,.107+i*.084,z+.01,.008,.016,outer?tin:slate,'z',p);
 box(0,.274,z,.03,.405,.009,outer?hem:linen,p);
 for(const a of [-1,1]){
   if(turned&&a>0)continue;
   box(a*.062,.496,.115,.052,.118,.024,outer?hem:linen,p).rotation.z=-a*.76;
 }
 if(outer){
   for(const a of [-1,1]){
     box(a*.099,.329,.132,.107,.109,.022,wool,p).rotation.y=.34*a;
     box(a*.099,.371,.145,.111,.036,.016,hem,p).rotation.y=.34*a;
   }
   plane(.092,.416,.15,.103,.042,patch,p).rotation.y=.34;
   oval(-.052,.181,.15,.072,.068,.006,blood,p);
   oval(-.013,.221,.155,.034,.036,.005,blood,p);
   for(let i=0;i<9;i++)oval(-.036+rnd()*.069,.071+rnd()*.125,.146,.012,.013,.007,blood,p);
 }
}
function palm(p){
 oval(0,-.048,0,.043,.058,.026,skin,p);
 for(let j=0;j<4;j++){
   const x=(j-1.5)*.019,h=.147-.022*Math.abs(j-1.4);
   bar(p,j===3?cheek:skin,[x,-.071,0],[x,-h,.015],.009);
   oval(x,-h,.015,.009,.01,.009,skin,p);
 }
 bar(p,skin,[-.035,-.026,0],[-.054,-.082,.019],.012);
 oval(-.054,-.082,.019,.013,.012,.013,cheek,p);
}
function boot(p){
 oval(0,.009,.017,.064,.081,.103,leather,p);
 oval(0,-.055,.05,.067,.057,.133,leather,p);
 oval(0,-.097,.043,.07,.02,.145,black,p);
 for(let j=0;j<5;j++)box(0,-.115,-.026+j*.034,.111,.013,.012,black,p);
 for(let j=0;j<3;j++)box(0,-.005+j*.012,.122-j*.014,.083,.007,.009,black,p);
}
function arm(p,m,a,b,c,r){
 const start=new T.Vector3(...a),elbow=new T.Vector3(...b),end=new T.Vector3(...c);
 const row=(l,t,w)=>[...l.clone().lerp(t,w[0]).toArray(),r*w[1],r*w[1]];
 cloth(p,m,[[...a,r*.92,r*.94],row(start,elbow,[.13,1.1]),row(start,elbow,[.64,.98]),row(start,elbow,[.85,1.03]),
  [...b,r*.99,r*.99],row(elbow,end,[.14,1.04]),row(elbow,end,[.5,.92]),row(elbow,end,[.82,.81]),
  row(elbow,end,[.885,.87]),[...c,r*.68,r*.68]],[1,.15,.24],.044);
}
const seated=group(2.917,.177,-.996,yard),outer=group(2.917,.177,-.996,jacket);
for(const p of [seated,outer])p.rotation.y=-1.63;
shadow(2.657,-1.035,1.914,1.303);
const chest=group(0,0,0,seated),coat=group(0,0,0,outer);
for(const p of [chest,coat])p.rotation.set(.075,.12,-.186);
torso(chest,linen,false);torso(coat,wool,true);
rod(0,.567,.023,.061,.115,skin,'y',chest);
const head=group(0,.648,.071,chest),cap=group(0,.648,.071,coat);
for(const p of [head,cap])p.rotation.set(.785,-.382,.189);
face(head,cap);
cloth(coat,hem,[[0,.483,.019,.113,.119],[0,.51,.025,.118,.126],[0,.534,.027,.115,.107],
 [0,.549,.032,.087,.094]],undefined,.036);
box(.095,.441,.127,.05,.21,.027,hem,coat).rotation.z=.286;
oval(0,0,.031,.191,.134,.201,hem,seated);
for(const a of [-1,1]){
 const z=a>0?.797:.902;
 cloth(seated,wool,[[a*.112,.001,.018,.104,.117],[a*.109,.019,.176,.112,.106],
   [a*.177,.079,.379,.089,.101],[a*.179,.083,.459,.094,.096],[a*.187,.074,.508,.089,.083],
   [a*.208,.045,.582,.086,.084],[a*.231,-.025,z-.114,.069,.078],[a*.255,-.033,z-.059,.079,.081],
   [a*.26,-.046,z,.062,.072]]);
 const shoe=group(a*.256,-.074,z+.022,seated);shoe.rotation.set(-1.17,.235*a,.244*a);boot(shoe);
 const start=[a*.177+.068,.468,.046],elbow=[a*.239+.053,.21,.125],wrist=[a*.12+.024,.224,.364];
 arm(seated,linen,start,elbow,wrist,.061);arm(outer,wool,start,elbow,wrist,.079);
 const hand=group(...wrist,seated);hand.rotation.set(-1.03,.187*a,-a*.412);palm(hand);
}
const fallen=group(2.267,.228,-2.067,yard);
fallen.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(
 new T.Vector3(0,1,0),new T.Vector3(0,0,-1),new T.Vector3(-1,0,0)));
shadow(2.124,-2.103,1.729,2.012);
torso(fallen,wool,true,true);
oval(0,.004,0,.183,.159,.143,hem,fallen);
rod(0,.576,.006,.063,.18,skin,'y',fallen);
const bowed=group(-.053,.645,.041,fallen);
bowed.rotation.set(.456,-.611,.383);
face(bowed,bowed);
for(const a of [-1,1]){
 const lift=a>0?.052:0;
 arm(fallen,wool,[a*.174,.462,.025],[a*.137,.35+lift,.299],[a*.11,.594+lift,.238],.074);
 const hand=group(a*.11,.594+lift,.238,fallen);hand.rotation.set(pi,.5,-a*.332);palm(hand);
 cloth(fallen,wool,[[a*.106,0,.043,.114,.121],[a*.103,-.097,.139,.113,.128],
 [a*.104,-.2,.281,.098,.119],[a*.123,-.299,.403,.093,.087],[a*.122,-.35,.42,.09,.101],
 [a*.12,-.412,.382,.09,.096],[a*.121,-.503,.218,.082,.089],[a*.102,-.589,.124,.068,.064],
 [a*.099,-.611,.101,.076,.081],[a*.102,-.644,.076,.069,.07]]);
 const foot=group(a*.112,-.665,.065,fallen);foot.rotation.set(.445,-.039,a*.129);boot(foot);
}
// 沿墙脚留下几道在积雪里拖过的暗色痕迹。
const stains=canvas(512,768,(g,w,h)=>{
 g.lineCap='round';
 for(let k=0;k<86;k++){
   const a=rnd();
   g.strokeStyle=k%3?'#44161040':'#41120c57';
   g.lineWidth=1+rnd()**4*8;g.beginPath();
   g.moveTo(60+a*108,19+rnd()*211);g.quadraticCurveTo(142+a*189,257,314+a*91,446+rnd()*189);g.stroke();
 }
 for(let i=0;i<412;i++){
   const x=354+(rnd()-rnd())*156,y=573+(rnd()-rnd())*154;
   g.beginPath();g.ellipse(x,y,1+9*rnd()**4,1+7*rnd()**3,rnd()*pi,0,2*pi);
   g.fillStyle=i%3?'#55130fbb':'#330703a7';g.fill();
 }
});
const trail=mat(0x93584c,.69,0,{map:stains,transparent:true,depthWrite:false});
plane(1.573,.016,-2.453,3.16,4.474,trail,yard).rotation.x=-half;
for(let i=0;i<8;i++){
 const r=.027+rnd()*.051;
 oval(3.122,.372+rnd()*.305,-1.059+rnd()*.18,.016,r,r*.61,blood,yard);
}
batch(yard);batch(jacket);batch(paper);
// 靠外侧那人的衣领有自己的折痕，动作与靠墙者身上的工作服彼此独立。
const flap=group(.182,.491,.053,fallen);
box(0,.061,0,.047,.137,.119,hem,flap);
box(.024,.121,0,.006,.009,.117,slate,flap);
const flakes=group(.222,.484,.045,fallen);
for(let i=0;i<13;i++){
 const x=rnd()*.039;
 oval(.018-x*.36,-x-.016,rnd()*.082-.04,.017,.018,.021,snow,flakes);
}
batch(flakes);
// 纸随折角旋转；衣服跟随靠墙那一人的胸肩，另一人和留下的衬衣都不参与拾取。
const lootTargets=[
 ['collar','整理衣领',.208,.53,.07,.174,.208,.195,fallen,()=>!s.collarTended],
 ['procurement_list','',0,0,.003,.218,.303,.032,slip,
   ()=>paper.visible&&!s.taken.has('procurement_list')&&kit.viewer.position.x>-2.32],
 ['cleaning_uniform','',0,.282,.095,.478,.568,.204,coat,
   ()=>jacket.visible&&!s.taken.has('cleaning_uniform')&&kit.viewer.position.x<2.78]
];
function update(t,dt,reduced){
 const action=s.gesture;
 const fold=action?.id==='collar'&&!reduced?Math.min(1,action.elapsed/action.duration):s.collarTended?1:0;
 flap.rotation.set(-.36+.36*fold,.12,-.82+1.74*fold);
 flakes.visible=fold<1;
 if(flakes.visible)flakes.scale.setScalar(1-fold**3);
 paper.visible=!s.taken.has('procurement_list');
 jacket.visible=!s.taken.has('cleaning_uniform');
}
update();
return {update,lootTargets};
};
