/* 第十至八节共用车体。米制世界，车身沿 X 轴，Z=0 是车窗净口平面。 */
window.buildCoach=function(scene,renderer,camera,model,sleeper,eight){
'use strict';
const T=THREE,pi=Math.PI,half=pi/2, v=(x,y,z)=>new T.Vector3(x,y,z);
let seed=1940;
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function canvas(w,h,fn){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 fn(c.getContext('2d'),w,h);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
 tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return tex;
}
function dirt(g,w,h,power){
 const data=g.getImageData(0,0,w,h),p=data.data;
 for(let i=0;i<p.length;i+=4){
   let d=(rnd()+rnd()-1)*power;
   for(let j=0;j<3;j++) p[i+j]+=d;
 }
 g.putImageData(data,0,0);
}
// 木纹使用纵向纤维、宽度不同的年轮、断开的划痕和局部抛光。
const timber=canvas(512,1024,(g,w,h)=>{
 const data=g.createImageData(w,h),p=data.data;
 const bands=Float32Array.from({length:2048},()=>rnd()-.5);
 const noise=x=>{const i=Math.floor(x),t=x-i;return bands[i&2047]*(1-t)+bands[(i+1)&2047]*t};
 for(let y=0;y<h;y++){
   const drift=4*Math.sin(y*.007)+6*Math.sin(y*.003);
   for(let x=0;x<w;x++){
     let r=Math.hypot(x-211,(y-473)*.24);
     let u=x+drift+Math.sin(y*.009+x*.018)*5+14*Math.exp(-r*.022)*Math.sin((x-211)*.12);
     let grain=noise(u*.027)*.29+noise(u*.15)*.21+noise(u*1.2)*.12+noise(x*.43)*.11;
     const a=.89+grain+.049*Math.sin(u*.9+noise(u*.06)*2.2)+.085*(rnd()-.5);
     const i=(y*w+x)*4;
     p[i]=Math.min(255,218*a);p[i+1]=Math.min(255,202*a);p[i+2]=Math.min(255,182*a);p[i+3]=255;
   }
 }
 g.putImageData(data,0,0);
 for(let i=0;i<1900;i++){
   const x=rnd()*w,y=rnd()*h;
   g.fillStyle=rnd()<.5?'#1f0f0624':'#fff6d926';g.fillRect(x,y,.5+rnd(),2+rnd()**5*117);
 }
 for(let i=0;i<67;i++){
   g.strokeStyle=rnd()<.5?'#30120638':'#fff7dd48';g.beginPath();
   let x=rnd()*w,y=rnd()*h;g.moveTo(x,y);g.lineTo(x+rnd()*18-9,y+rnd()*16);g.stroke();
 }
});
const worn=canvas(384,384,(g,w,h)=>{
 g.fillStyle='#d2c5ac';g.fillRect(0,0,w,h);dirt(g,w,h,74);
 for(let i=0;i<580;i++){
  g.strokeStyle=i%3?'#36210d32':'#fffae583';const x=rnd()*w,y=rnd()*h;
  g.beginPath();g.moveTo(x,y);g.lineTo(x+rnd()**4*54,y+rnd()*6);g.stroke()
 }
});
const mat=(color,roughness=.65,metalness=0,opts={})=>new T.MeshStandardMaterial({color,roughness,metalness,...opts});
const woods=[0x74533d,0x835d46,0x936e50,0x604438,0x61493a,0x533b2c,0x997653,0x725541].map(c=>
 mat(c,.48,.065,{map:timber,bumpMap:timber,bumpScale:.0016}));
const wood=woods[0],trim=woods[5],edge=woods[2],face=woods[1],wall=woods[4];
const gold=mat(0xe0a453,.31,.72,{map:worn}), brass=mat(0xb58147,.43,.59,{map:worn}),
 iron=mat(0x463d32,.48,.69,{map:worn}),black=mat(0x211b18,.66,.37),
 pipe=mat(0x847567,.39,.73,{map:worn}),leather=mat(0x44261c,.72,.13,{map:worn}),
 felt=mat(0x493b29,.91,.02,{map:worn}),plaster=mat(0xab9d81,.88,.02,{map:worn});
const basic=(color,props)=>new T.MeshBasicMaterial({color,...props});
const bulb=basic(0xffe5a4),shine=basic(0xfff5d3),ink=basic(0x0f0a07);
const set=(m,x,y,z)=>{m.position.set(x,y,z);return m};
function group(x=0,y=0,z=0,p=scene){let q=new T.Group();p.add(q);return set(q,x,y,z)}
const shell=group();shell.name='车厢内饰';
function mesh(g,m,x,y,z,p=shell){const o=new T.Mesh(g,m);p.add(o);return set(o,x,y,z)}
const cube=new T.BoxGeometry(),flat=new T.PlaneGeometry(),tube=new T.CylinderGeometry(1,1,1,16),ball=new T.SphereGeometry(1,16,10);
function box(x,y,z,w,h,d,m,p=shell){
 const b=mesh(cube,m,x,y,z,p);
 if(woods.includes(m)&&w>h){b.scale.set(h,w,d);b.rotation.z=half}
 else b.scale.set(w,h,d);
 return b;
}
function plane(x,y,z,w,h,m,p=shell){const b=mesh(flat,m,x,y,z,p);b.scale.set(w,h,1);return b}
function rod(x,y,z,r,h,m,axis='y',p=shell){
 const b=mesh(tube,m,x,y,z,p);b.scale.set(r,h,r);if(axis==='x')b.rotation.z=half;if(axis==='z')b.rotation.x=half;return b;
}
function oval(x,y,z,a,b,c,m,p=shell){const o=mesh(ball,m,x,y,z,p);o.scale.set(a,b,c);return o}
function ring(x,y,z,r,wire,m,p=shell){return mesh(new T.TorusGeometry(r,wire,7,32),m,x,y,z,p)}
function bolt(x,y,z,p=shell,m=gold,r=.011){
 oval(x,y,z,r,r,r*.44,m,p);
 const b=box(x,y,z+r*.426,r*.94,r*.118,r*.06,black,p);b.rotation.z=rnd()*pi;
}
const fadeMap=canvas(128,128,(g,w,h)=>{
 let a=g.createRadialGradient(64,64,0,64,64,64);a.addColorStop(0,'#fff');a.addColorStop(.34,'#ffffff8c');a.addColorStop(.75,'#ffffff21');a.addColorStop(1,'#ffffff00');g.fillStyle=a;g.fillRect(0,0,w,h);
});
const haze=(color,opacity,light=false)=>basic(color,{map:fadeMap,transparent:true,opacity,depthWrite:false,blending:light?T.AdditiveBlending:T.NormalBlending});
const shade=haze(0x100805,.86),cold=haze(0x90cfff,.17,true),glow=haze(0xf0a356,.34,true);
function shadow(x,y,z,w,h,p=shell,floor=false){
 const b=plane(x,y,z,w,h,shade,p);if(floor)b.rotation.x=-half;return b
}
function textPlate(w,h,lines,dark=false){
 const tex=canvas(896,Math.round(896*h/w),(g,W,H)=>{
   const grd=g.createLinearGradient(0,0,W,H);
   (dark?['#513820','#221d15','#31251c','#130f0b']:['#9b6932','#f7d98f','#c69c57','#925a25']).forEach((c,i)=>grd.addColorStop(i/3,c));
   g.fillStyle=grd;g.fillRect(0,0,W,H);dirt(g,W,H,32);
   g.strokeStyle=dark?'#edc078':'#482606';g.lineWidth=4;g.strokeRect(16,16,W-32,H-32);g.lineWidth=1.5;g.strokeRect(24,24,W-48,H-48);
   g.textAlign='center';g.textBaseline='middle';g.fillStyle=dark?'#ffda93':'#24150b';
   for(const [text,y,h] of lines){g.font='bold '+H*h+'px Georgia,serif';g.fillText(text,W/2,H*y,W*.86)}
 });
 return mat(0xffefd9,.48,.24,{map:tex,emissive:0xeab565,emissiveMap:tex,emissiveIntensity:dark?.52:.35});
}
function plate(x,y,z,w,h,lines,dark=false,p=shell){
 shadow(x,y-.02,z-.003,w*1.55,h*1.9,p);
 box(x,y,z+.006,w+.018,h+.018,.021,brass,p);
 const face=plane(x,y,z+.017,w,h,textPlate(w,h,lines,dark),p);
 for(const a of [-1,1])for(const b of [-1,1])bolt(x+a*w*.45,y+b*h*.39,z+.02,p,dark?gold:iron,.009);
 return face;
}


// 踢脚线、压条和铆钉组成的车体。押运隔栅之后仍留足整节车厢的长度。
const back=group(0,0,3.09,shell);back.rotation.y=pi;
const end=group(5.4,0,1.53,shell);end.rotation.y=-half;
const rear=group(-18.6,0,1.53,shell);rear.rotation.y=half;
function wallSection(p,a,b,base=0,top=2.73,panels=1){
 const w=(b-a)/panels, h=top-base;
 box((b+a)/2,(base+top)/2,-.068,b-a,h,.117,black,p);
 for(let i=0;i<panels;i++){
   const x=a+(i+.5)*w, y=base+h/2;
   box(x,y,-.022,w-.008,h-.01,.043,woods[1+Math.floor(rnd()*4)],p);
   for(let side of [-1,1]){
     box(x+side*(w/2-.022),y,.018,.042,h,.047,trim,p);
     box(x+side*(w/2-.055),y,.008,.018,h-.11,.028,edge,p);
     box(x,y+side*(h/2-.052),.016,w-.082,.074,.041,trim,p);
     box(x,y+side*(h/2-.102),.008,w-.1,.016,.025,wood,p);
   }
   if(h>1.85 && w>.62){
     box(x,.812,.02,w,.075,.055,trim,p);
     box(x,.863,.032,w,.023,.06,brass,p);
     box(x,.45,.004,w-.15,.54,.015,wood,p);
     box(x,1.737,.003,w-.15,h-.99,.01,wall,p);
     for(let s of [-1,1]){
       box(x+.5*s*(w-.15),1.743,.011,.018,h-1.1,.019,edge,p);
       bolt(x+.5*s*(w-.04),2.213,.042,p,brass);
     }
   }
 }
}
const opening=sleeper?1.08:3;
wallSection(shell,-18.6,-opening,0,2.73,sleeper?15:13);
wallSection(shell,opening,5.4,0,2.73,sleeper?4:2);
wallSection(shell,-opening,opening,0,.88,sleeper?2:6);
wallSection(shell,-opening,opening,2.46,2.73,sleeper?2:6);
wallSection(back,-5.4,18.6,0,2.73,20);wallSection(rear,-1.54,1.54,0,2.73,3);
wallSection(end,-1.54,-.565);wallSection(end,.565,1.54);
wallSection(end,-.565,.565,2.27,2.73);
for(const p of [end,rear]){
 box(0,2.961,-.085,3.24,.514,.178,wall,p);
 box(0,2.765,.019,3.08,.028,.04,brass,p);
}
// 封住拱顶与车身侧板的搭接处。
for(const z of [-.048,3.135])box(-6.6,2.82,z,24.12,.43,.12,wood);
for(const [p,x,L] of [[shell,-6.6,24],[back,6.6,24],[end,0,3.05],[rear,0,3.05]]){
 for(const [y,h,d,m] of [[.054,.109,.083,trim],[.113,.021,.1,iron],[.14,.038,.073,edge],[2.62,.069,.062,edge],[2.69,.09,.102,trim],[2.738,.012,.115,brass]]){
   box(x,y,d/2,L,h,d,m,p);
 }
 for(const y of [2.64,2.72])rod(x,y,.145,.017,L,pipe,'x',p);
}
box(-6.6,-.075,1.55,24.25,.098,3.3,ink);
for(let j=0;j<19;j++){
 const z=.085+j*.1625;let x=-18.6;
 while(x<5.4){
   const w=Math.min(5.4-x,2.7+1.9*rnd());
   let b=box(x+w*.5,-.024,z,w-.009,.047,.158,woods[Math.floor(8*rnd())]);
   // 地板木纹沿着车身方向。
   b.rotation.set(-half,0,half);b.scale.set(.158,w-.006,.047);
   if(x>-7) for(const delta of [-.042,.042])rod(x+.051,.0002,z+delta,.008,.002,iron);
   x+=w;
 }
}
// 拱形顶棚和密肋。壁灯的光晕与窗下冷光都沿着木料展开。
function vault(x,width,radius,material){
 const arc=new T.CylinderGeometry(radius,radius,width,28,1,true,-.425,.85);
 arc.rotateZ(-half);arc.rotateX(-half); // 局部圆弧的中心朝上
 const m=material.clone();m.side=T.DoubleSide;
 const arch=mesh(arc,m,x,3.026-radius,1.545);
 return arch
}
vault(-6.6,24.2,3.78,plaster);
box(-6.6,3.06,1.55,24.2,.06,3.4,trim);
for(let i=-15;i<=4;i++){
 const x=i*1.2;
 vault(x,.068,3.75,iron);
 for(const z of [.155,2.935]){
   box(x,2.688,z,.107,.19,.047,iron);
   bolt(x,2.665,z+.025,shell,brass,.014);
 }
}
for(const z of [1.28,1.81])rod(-6.6,3.002,z,.017,24,brass,'x');
box(-6.6,2.999,1.545,24,.042,.465,trim);
// 窗口的内棱固定在 z=0。内侧压条按视线退让，保证眼到两侧净口的夹角为 90°。
for(const side of [-1,1]){
 for(const [d,w,h,m] of [[0,.061,.038,black],[.067,.017,.025,brass],[.1,.101,.073,wood],[.172,.023,.086,edge],[.20,.025,.044,trim]]){
  box(side*(opening+d+w/2),1.67,h*.5,w,1.58+d*2,h,m);
  box(0,1.67+side*(.79+d+w/2),h*.5,2*(opening+d+w),w,h,m);
 }
 for(let n=0;n<5;n++)bolt(side*(opening+.156),1.04+n*.31,.082,shell,brass,.013);
}
box(0,.783,.113,2*opening+.51,.078,.29,trim);box(0,.828,.128,2*opening+.44,.023,.257,edge);
rod(0,.773,.255,.014,2*opening+.47,brass,'x');
for(const x of [.51-opening,opening-.51]){
 box(x,.861,.10,.25,.049,.107,brass);
 for(let a of [-1,1])bolt(x+a*.094,.862,.154);
 rod(x,.89,.13,.028,.12,iron,'x');
 rod(x+.02,.942,.125,.015,.118,gold);
 rod(x+.075,.981,.126,.02,.161,gold,'x');
}
const mist=canvas(1536,400,(g,w,h)=>{
 for(let i=0;i<43000;i++){
   const x=rnd()*w,y=rnd()*h,d=Math.min(x,w-x,y,h-y);
   if(rnd()>.035+Math.exp(-d/20)*1.8)continue;
   g.fillStyle='rgba(224,243,255,'+(.12+rnd()*.45)+')';g.fillRect(x,y,1+rnd()**3*5,1+rnd()**3*4);
 }
 const f=g.createLinearGradient(0,0,0,h);
 ['#bfddff7a','#afd5eb06','#6c90b006','#e6f3ff72'].forEach((c,i)=>f.addColorStop([0,.11,.81,1][i],c));
 g.fillStyle=f;g.fillRect(0,0,w,h);
 if(!sleeper){
   const breath=g.createLinearGradient(0,0,0,h);
   for(const [y,a] of [[0,.28],[.32,.14],[.61,.19],[1,.31]])breath.addColorStop(y,'rgba(197,223,237,'+a+')');
   g.fillStyle=breath;g.fillRect(0,0,w,h);
 }
});
const glass=plane(0,1.67,.002,2*opening,1.58,basic(0xffffff,{map:mist,transparent:true,depthWrite:false}));
// 在玻璃的 UV 上留下指痕，擦到窗框外时断笔。雾层复原不影响窗外的运动时钟。
let frost,trace,thaw=0,lastOpacity=0;
function wipe(ray,previous,t){
 const hit=ray.intersectObject(glass,false)[0];
 if(!hit)return null;
 const {width:w,height:h}=mist.image;
 if(!frost){
   frost=document.createElement('canvas');frost.width=w;frost.height=h;
   frost.getContext('2d').drawImage(mist.image,0,0);
   trace=frost.cloneNode(false).getContext('2d');
   trace.lineCap='round';trace.lineWidth=37;trace.shadowBlur=9;trace.shadowColor='#000';
   mist.generateMipmaps=false;mist.minFilter=T.LinearFilter;
 }
 const point={x:w*hit.uv.x,y:h*(1-hit.uv.y)};
 previous??=point;
 trace.beginPath();trace.moveTo(previous.x,previous.y);trace.lineTo(point.x,point.y);trace.stroke();
 thaw=t+1.7;lastOpacity=-1;
 return point;
}
function condense(t){
 if(!trace||!lastOpacity)return;
 const opacity=T.MathUtils.clamp(1-(t-thaw)/4,0,1);
 if(opacity>0&&Math.abs(opacity-lastOpacity)<.03)return;
 const g=mist.image.getContext('2d');
 g.clearRect(0,0,frost.width,frost.height);g.drawImage(frost,0,0);
 g.save();g.globalCompositeOperation='destination-out';g.globalAlpha=opacity;
 g.drawImage(trace.canvas,0,0);g.restore();
 mist.needsUpdate=true;
 if(!opacity)trace.clearRect(0,0,frost.width,frost.height);
 lastOpacity=opacity;
}
function knock(ray,reach,opened){
 const hit=ray.intersectObjects([shell,helmet,watch],true).find(({object})=>
    object===glass?!opened:!object.material.transparent);
 if(!hit||hit.distance>reach)return '';
 const {object}=hit;
 if(object===glass||object.material===frosted)return 'knockGlass';
 if(object.material.metalness>.26||object.parent===watch)return 'knockMetal';
 return 'knockWood';
}
// 右窗柱与壁灯之间，窗宽刻在接近视线的黄铜牌上。测量时净口不被遮挡。
const winLabel=[3.559,1.467,.078];
const windowSign=!sleeper&&plate(...winLabel,.584,.302,[['D R    ·    FENSTER',.255,.142],['6,0 m',.63,.396]]);
if(windowSign)windowSign.name='window-sign';
const spec=[-3.49,1.38,.042];
if(!sleeper)plate(...spec,.425,.318,[['D  R    ·    1937',.208,.151],['WAGEN  —  III',.413,.111],['LÄNGE    24,0 m',.63,.14],['BREITE    3,0 m',.82,.123]]);
// 铸铁暖气及墙面接触阴影
for(const x of (sleeper?[0]:[-1.68,1.68])){
 shadow(x,.315,.067,3.17,.9);
 shadow(x,.004,.179,2.69,.658,shell,true);
 for(const y of [.154,.505])rod(x,y,.166,.051,2.34,pipe,'x');
 for(let i=-12;i<=12;i++){
   const xx=x+i*.083;
   rod(xx,.33,.17,.038,.409,iron);
   for(let sy of [-1,1])oval(xx,.33+sy*.203,.17,.038,.044,.038,pipe);
   box(xx,.33,.207,.024,.37,.008,pipe);
 }
 for(let s of [-1,1]){
   let xx=x+s*1.155;
   rod(xx,.28,.165,.027,.56,pipe);rod(xx,.049,.165,.055,.09,iron);
   for(let y of [.123,.49,.548])rod(xx,y,.165,.041,.042,brass);
 }
}


function bench(x,z,p=shell){
 const g=group(x,0,z,p);
 shadow(0,.003,.3,2.66,1.12,g,true);shadow(0,.608,.052,2.7,1.37,g);
 for(const s of [-1,1]){
   const x=s*.81;
   for(const z of [.126,.491]){
     rod(x,.234,z,.029,.443,iron,'y',g);
     for(const y of [.061,.373])rod(x,y,z,.039,.037,pipe,'y',g);
     rod(x,.02,z,.055,.033,black,'y',g);
   }
   box(x,.419,.313,.076,.081,.565,black,g);
   box(x,.743,.123,.051,.658,.044,iron,g);
 }
 for(let i=0;i<5;i++){
   box(0,.483,.149+i*.097,2.04,.054,.093,woods[[2,0,6,1,2][i]],g);
   for(let x of [-.82,.82])rod(x,.510,.149+i*.097,.011,.002,brass,'y',g);
   box(0,.589+i*.106,.164,2.04,.097,.043,woods[[5,0,1,2,0][i]],g);
   for(let x of [-.82,.82])bolt(x,.589+i*.106,.187,g,brass);
 }
 rod(0,1.073,.165,.021,2.081,brass,'x',g);
 box(0,.465,.581,2.065,.079,.035,trim,g);
 rod(0,.494,.594,.006,2.066,edge,'x',g);
}
if(eight){
 bench(-2.78,0);
 bench(2.64,0,back);
}else if(sleeper)bench(-.55,0,back);
else {bench(-4.495,0);bench(-3.62,0,back);bench(3.23,0,back)}
for(let x=-8;x>-18;x-=2.44){bench(x,0);bench(-x,0,back)}
const relics=sleeper?null:buildRelics(scene,renderer,camera);
const {watch,helmet,chain}=relics||{};
const resting=v(-4.31,.536,.393);
let watchShadow;
if(!sleeper){
window.inspectObject?.register('watch',watch);
helmet.position.set(-4.442,1.46,.237);
shadow(-4.43,1.54,.058,.775,.582);shadow(-4.43,1.9,.059,.128,.966);
watch.position.copy(resting);watch.rotation.x=-half;
chain.position.set(resting.x+.014,.511,resting.z-.137);
watchShadow=shadow(resting.x,.512,resting.z,.339,.29,scene,true);
}
// 行李架和行李。所有后景物件都没有新增线索。
function rack(p,x,len){
 for(let i=0;i<8;i++)rod(x,2.112,.093+i*.057,.012,len,i===7?brass:iron,'x',p);
 rod(x,2.187,.492,.017,len,brass,'x',p);
 for(let j=0;j<=Math.ceil(len/1.15);j++){
  const a=x-len/2+len*j/Math.ceil(len/1.15);
  box(a,2.275,.07,.053,.408,.042,brass,p);
  rod(a,2.092,.294,.021,.503,pipe,'z',p);
  rod(a,2.279,.296,.012,.553,brass,'y',p).rotation.x=-.85;
  for(let y of [2.445,2.121])bolt(a,y,.095,p);
 }
}
function luggage(p,x,y,z,w,h,d,m){
 box(x,y,z,w,h,d,m,p);box(x,y+h*.25,z,w+.01,.017,d+.012,iron,p);
 for(const k of [-1,1]){
   box(x+k*w*.31,y,z,.044,h+.012,d+.018,trim,p);
   box(x+k*w*.31,y+.027,z+d/2+.013,.065,.047,.009,brass,p);
   for(let a of [-1,1])box(x+k*(w/2-.025),y+a*(h/2-.024),z+d/2,.061,.057,.012,brass,p);
 }
 box(x,y,z+d/2+.052,.18,.033,.029,trim,p);
 for(let a of [-1,1])box(x+a*.08,y,z+d/2+.026,.019,.021,.051,gold,p);
}
rack(back,eight?1.97:-.12,eight?4.8:9.56);
for(const [x,w,h] of [[-3.72,.76,.309],[-2.75,.61,.26],[-.9,.82,.39],[2.36,.79,.367],[3.16,.68,.271],[4.28,.74,.32]]){
 if(eight&&x<0)continue;
 luggage(back,x,2.128+h*.5,.297,w,h,.365,x<0?felt:leather);
}
for(let x of (eight?[-3.75,.7]:sleeper?[-3.75,3.25]:[-4.5,3.9]))luggage(back,x,.207,.31,.654,.39,.46,felt);
if(!sleeper){
  // 押运隔栅。后方抽象的黑暗列车空间仍有纵深。
  for(const x of [-5.94,-12.18]){
   for(let z=.035;z<3.1;z+=.118)rod(x,1.394,z,.017,2.825,iron);
   for(const y of [.112,.83,1.92,2.689])box(x,y,1.545,.088,.057,3.09,black);
   for(const z of [.975,2.084])box(x,1.411,z,.083,2.813,.095,iron);
   box(x,.376,1.545,.045,.7,3.06,trim);
  }
}else{
  // 第九节有横闩。第八节的回程门只在搜查中锁死。
  const partition=group(-4.72,0,1.545,shell);partition.rotation.y=half;
  wallSection(partition,-1.55,1.55,0,2.73,3);
  box(0,2.825,0,3.12,.52,.1,trim,partition);
  box(0,1.15,.087,1.19,2.3,.096,wood,partition);
  for(const side of [-1,1]){
    box(side*.557,1.15,.161,.078,2.3,.065,trim,partition);
    box(0,1.15+side*1.097,.16,1.15,.102,.066,trim,partition);
  }
  box(0,1.64,.145,.79,.71,.03,mat(0x202833,.39,.3,{map:worn,emissive:0x111d30}),partition);
  for(const y of [.31,.92,1.24])box(0,y,.15,.937,.073,.043,trim,partition);
  if(eight){
    plate(0,1.74,.18,.54,.26,[['SONDERTRANSPORT',.265,.145],['№  9    –    10',.636,.336]],true,partition);
    box(.444,1.08,.19,.143,.262,.041,brass,partition);
    rod(.444,1.115,.244,.042,.099,gold,'z',partition);
    rod(.345,1.115,.286,.025,.233,gold,'x',partition);
    box(.477,1.35,.182,.208,.171,.107,iron,partition);
    for(let i=0;i<4;i++)rod(.42+.039*i,1.35,.242,.018,.066,brass,'y',partition);
  }else{
  box(0,1.08,.23,1.58,.086,.054,iron,partition);
  for(const x of [-.724,-.39,.39,.724]){
    box(x,1.08,.267,.062,.133,.036,brass,partition);
    bolt(x,1.08,.29,partition);
  }
  plate(0,1.66,.18,.44,.18,[['№  10',.53,.52]],true,partition);
  }
  // 深靛色的折帘、铜线管与接线盒。窗外沿用同一片运动的雪原。
  const cloth=mat(eight?0x434b37:0x293844,.95,0,{map:worn});
  rod(0,2.533,.171,.021,2.98,brass,'x');
  for(const side of [-1,1]){
    for(let i=0;i<7;i++){
      const x=side*(.958+i*.056);
      const fall=1.664+.036*Math.cos(i*2);
      ring(x,2.512,.171,.042,.007,gold).rotation.y=half;
      oval(x,1.66,.167,.061,fall*.56,.077,cloth);
      box(x,1.652,.162,.066,fall,.072,cloth);
    }
    box(side*1.129,1.427,.248,.431,.052,.024,brass);
  }
  if(!eight){
  for(const x of [3.52,4.58]){
    rod(x,2.107,.096,.018,.964,pipe);
    for(const y of [1.88,2.379,2.55])rod(x,y,.096,.034,.052,brass);
  }
  rod(4.428,2.57,.096,.021,1.837,pipe,'x');
  rod(4.047,1.51,.103,.019,.987,brass,'x');
  for(const x of [3.52,4.58])oval(x,2.57,.095,.041,.041,.041,brass);
  }
}
for(const x of [-5.24,-1.34,1.43,4.6]){
 for(const y of [.414,.586])box(x,y,3.02,.057,.199,.058,iron);
}
for(const y of [.307,.532,.58])rod(-.28,y,2.973,.022,10.84,pipe,'x');
// 车门与铜锁。整扇门绕真实铰链转动，门外只露出过道。
for(const s of [-1,1]){
 box(s*.6,1.146,.038,.097,2.292,.16,trim,end);
 box(s*.648,1.146,.095,.042,2.292,.082,edge,end);
 box(s*.578,1.143,.134,.011,2.286,.015,brass,end);
 box(0,s<0?.022:2.289,.062,1.261,s<0?.044:.112,.153,s<0?iron:trim,end);
}
const pivot=group(.545,0,.036,end),door=group(-.545,0,0,pivot);
box(0,1.14,0,1.105,2.24,.067,wall,door);
for(const x of [-.466,.466])box(x,1.141,.035,.156,2.239,.062,trim,door);
for(const [y,h] of [[.132,.184],[.824,.144],[1.381,.133],[2.156,.201]])box(0,y,.035,.79,h,.065,trim,door);
const frosted=mat(0x506775,.45,.2,{map:worn,emissive:0x192935});
for(const [y,h] of [[.489,.472],[1.104,.352],[1.752,.57]]){
 box(0,y,.032,.7,h-.058,.019,y>1.4?frosted:face,door);
 for(const side of [-1,1]){
   box(0,y+side*h*.5,.052,.796,.036,.031,edge,door);
   box(side*.375,y,.05,.042,h,.035,edge,door);
   box(0,y+side*(h*.5-.026),.049,.743,.009,.017,brass,door);
   box(side*.35,y,.049,.009,h-.036,.017,brass,door);
 }
}
for(const y of [.35,1.16,1.962]){
 rod(.553,y,.101,.022,.211,brass,'y',door);
 box(.5,y,.076,.086,.102,.018,brass,door);
 bolt(.483,y,.09,door);
}
box(-.463,1.06,.076,.124,.329,.028,brass,door);
rod(-.463,1.132,.116,.055,.089,gold,'z',door);
rod(-.362,1.132,.176,.021,.232,gold,'x',door);
oval(-.251,1.132,.176,.041,.027,.027,brass,door);
if(eight){
 plate(0,1.75,.064,.53,.165,[['AUSSTIEG',.53,.4]],true,door);
}else{
box(-.448,1.37,.112,.249,.204,.103,iron,door);
box(-.448,1.37,.166,.221,.159,.018,brass,door);
box(-.448,1.39,.181,.198,.068,.016,black,door);
for(let i=0;i<4;i++)rod(-.522+i*.049,1.39,.19,.021,.062,pipe,'y',door);
for(let i=0;i<4;i++)for(let j=0;j<2;j++)rod(-.514+i*.044,1.347-.03*j,.184,.01,.017,gold,'z',door);
box(0,1.198,-1.425,1.44,2.445,.09,black,end);
for(let x of [-.635,.635])box(x,1.15,-.75,.082,2.34,1.5,iron,end);
box(0,.012,-.75,1.225,.04,1.54,iron,end);
// 折棚的内衬封住顶口。开锁时可以看到连接两车的金属踏板、密封圈与对面的磨砂玻璃。
box(0,2.298,-.74,1.39,.09,1.58,black,end);
box(0,1.123,-1.364,1.25,2.252,.085,iron,end);
const rim=mat(0x302e2a,.77,.32,{map:worn});
for(let i=0;i<9;i++){
 const z=-.062-.133*i;
 for(const side of [-1,1]){
   box(side*.578,1.138,z,.114,2.226,.054,rim,end);
   rod(side*.525,1.138,z,.024,2.23,black,'y',end);
 }
 box(0,2.219,z,1.186,.094,.063,rim,end);
 rod(0,2.171,z,.019,1.061,black,'x',end);
 box(0,.044,z,1.115,.013,.092,pipe,end);
}
for(let side of [-1,1]){
 box(side*.45,1.109,-1.26,.097,2.213,.114,trim,end);
 for(let x of [.275,.445])box(x*side,1.605,-1.197,.04,.607,.056,brass,end);
 rod(side*.487,.975,-.598,.022,1.187,brass,'z',end);
}
for(const y of [.125,.848,1.308,1.912])box(0,y,-1.261,.876,.102,.108,trim,end);
box(0,.46,-1.26,.768,.533,.073,wall,end);
box(0,1.082,-1.26,.768,.23,.073,wall,end);
const passageLight=canvas(250,260,(g,w,h)=>{
 const a=g.createLinearGradient(0,0,w,h);
 a.addColorStop(0,'#9aa499');a.addColorStop(.36,'#52626b');a.addColorStop(1,'#202831');
 g.fillStyle=a;g.fillRect(0,0,w,h);dirt(g,w,h,63);
 for(let i=0;i<130;i++){
   g.fillStyle='rgba(192,215,233,.16)';g.fillRect(rnd()*w,h*rnd(),1.7,h*rnd()*.7);
 }
});
plane(0,1.608,-1.222,.541,.536,basic(0xffffff,{map:passageLight}),end);
plate(0,2.045,-1.201,.38,.131,[[sleeper?'№  8':'№  9',.54,.53]],true,end);
plane(0,1.602,-1.176,1.079,1.164,haze(0xb9e0f0,.28,true),end);
rod(-.349,1.082,-1.151,.036,.192,gold,'x',end);
plane(0,.059,-.73,1.15,1.29,haze(0x9eafbf,.29,true),end).rotation.x=-half;
}
plate(0,2.396,.117,.62,.224,[['DR    ·    D-ZUG WAGEN',.236,.17],[eight?'№  8':sleeper?'№  9':'№  10',.625,.398]],true,end);
let note;
if(!sleeper){
note=group(-.986,1.352,.072,end);note.rotation.z=.102;
note.name='duty-note';
const paper=canvas(384,512,(g,w,h)=>{
 g.fillStyle='#d5b781';g.fillRect(0,0,w,h);dirt(g,w,h,40);
 g.fillStyle='#60452e';g.font='italic bold 28px Georgia';g.fillText('Dienstvermerk',39,73);
 for(let i=0;i<9;i++){
  let y=133+i*36;
  g.strokeStyle='#917854';g.beginPath();g.moveTo(26,y);g.lineTo(w-26,y);g.stroke();
  g.strokeStyle='#372411';g.lineWidth=2;g.beginPath();g.moveTo(42,y-10);
  let end=120+190*rnd();for(let x=45;x<end;x+=3)g.lineTo(x,y-5-5*rnd()-16*rnd()**5);g.stroke();
 }
 g.fillStyle='#ae8859';g.beginPath();g.moveTo(0,h-65);g.lineTo(78,h);g.lineTo(0,h);g.fill();
});
shadow(.013,-.025,-.011,.5,.625,note);
plane(0,0,0,.248,.333,mat(0xfff0da,.86,0,{map:paper,emissiveMap:paper,emissive:0x907953}),note);
rod(0,.139,.008,.013,.022,gold,'z',note);
}


// 铆合笼灯。只在探索区用局部光，其余亮度烘进小型反光贴片。
const sprites=[];
function lightFixture(p,x,y,power){
 const lamp=group(x,y,0,p);
 box(0,.143,.058,.146,.218,.07,iron,lamp);
 for(let sy of [-1,1])bolt(0,.145+.075*sy,.1,lamp);
 rod(0,.22,.188,.022,.255,brass,'z',lamp);
 rod(0,.17,.283,.034,.121,iron,'y',lamp);
 oval(0,.018,.283,.093,.149,.093,bulb,lamp);
 rod(0,.15,.283,.116,.026,brass,'y',lamp);
 mesh(new T.CylinderGeometry(.064,.118,.056,24),iron,0,.186,.283,lamp);
 rod(0,-.118,.283,.066,.041,brass,'y',lamp);
 oval(0,-.151,.283,.03,.026,.03,iron,lamp);
 for(let j=0;j<6;j++){
   const a=(j+.5)*pi/3;
   rod(.094*Math.sin(a),.01,.283+.094*Math.cos(a),.004,.259,iron,'y',lamp)
 }
 for(const dy of [-.062,.065])ring(0,dy,.283,.103,.005,brass,lamp).rotation.x=half;
 plane(0,.033,.082,1.13,1.46,glow,lamp);
 const s=new T.Sprite(new T.SpriteMaterial({map:fadeMap,color:0xffb457,blending:T.AdditiveBlending,opacity:.5,depthWrite:false}));
 s.scale.set(.86,.96,1);lamp.add(set(s,0,.02,.325));sprites.push(s);
 if(power){
   const a=new T.PointLight(0xffc481,power*.87,3.2,1.81);
   lamp.add(set(a,0,.024,.52));
 }
}
if(!sleeper){
  lightFixture(shell,-5.248,2.087,2.86);lightFixture(end,-.967,1.962,2.55);
  lightFixture(shell,3.752,2.069,1.52);
  lightFixture(back,1.57,1.725,2.26);lightFixture(back,-4.02,1.728,0);
  for(let k of [-7,-10.5,-14,-17])lightFixture(shell,k,1.973,0);
}else{
  lightFixture(shell,-2.23,2.05,2.56);
  lightFixture(end,.994,2.016,2.25);
  lightFixture(shell,eight?3.86:2.903,2.115,eight?2.65:1.87);
  lightFixture(back,2.37,1.733,1.16);
  if(eight)lightFixture(back,-1.01,1.72,2.16);
}
for(let side of [-1,1]){
 const x=side*5;
 const beam=plane(x,.004,.59,2.18,1.4,haze(0xffbc61,.18,true));beam.rotation.x=-half;
}
const env=canvas(1024,512,(g,w,h)=>{
 const grad=g.createLinearGradient(0,0,0,h);
 ['#1b1613','#3d332b','#1d1b19','#131313','#342a23'].forEach((c,i)=>grad.addColorStop(i/4,c));
 g.fillStyle=grad;g.fillRect(0,0,w,h);g.fillStyle='#dbeaff';g.fillRect(172,182,215,128);
 g.fillStyle='#ede7bb';for(let x of [0,121,461,564,713,889])g.fillRect(x,183,21,53);
 g.fillStyle='#956746';for(let y of [88,124,182,294,381,417])g.fillRect(0,y,w,4);
});
env.mapping=T.EquirectangularReflectionMapping;
scene.environment=env;
const hemi=new T.HemisphereLight(0xc0cde0,0x796e67,sleeper?.255:.404);
scene.add(hemi);
scene.add(set(new T.DirectionalLight(0xb4c4d9,sleeper?.39:.82),-2.7,5,-3.3));
scene.add(set(new T.DirectionalLight(0xb6bdd1,.204),1.4,2.8,3));
const daylight=new T.PointLight(0xabc6dd,sleeper?2.28:4.35,5.35,1.32);
scene.add(set(daylight,0,1.85,.45));
plane(0,1.44,.058,6.8,2.76,cold,back);
plane(.5,.002,1.22,7.91,3.56,cold).rotation.x=-half;
const lightMask=canvas(1024,256,(g,w,h)=>{
 g.filter='blur(10px)';g.fillStyle='#d1eaff';
 g.beginPath();g.moveTo(55,30);g.lineTo(873,30);g.lineTo(950,196);g.lineTo(145,204);g.closePath();g.fill();
 g.globalCompositeOperation='destination-out';let a=g.createLinearGradient(0,0,0,h);
 a.addColorStop(0,'#fff');a.addColorStop(.27,'#0002');a.addColorStop(1,'#000');
 g.fillStyle=a;g.fillRect(0,0,w,h);
});
plane(.36,.005,1.485,sleeper?3.12:7.176,3.06,basic(0xbce1ff,{map:lightMask,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.178})).rotation.x=-half;
// 接缝、阴影、接触磨损。透明平面单独排序。
for(const [p,x,w] of [[shell,-.18,11.08],[back,.18,11.08],[end,0,3.07]]){
 for(let y of [.091,2.59])shadow(x,y,.085,w*1.29,.67,p);
}
const scuff=canvas(1024,512,(g,w,h)=>{
 for(let i=0;i<5500;i++){
   const x=w*rnd(),y=h*rnd();
   g.fillStyle=i%4?'#c1956866':'#201000b0';
   g.fillRect(x,y,1+rnd()**5*39,.3+rnd()*1.4);
 }
});
plane(-.32,.006,1.541,11.174,3.076,basic(0xbca995,{map:scuff,transparent:true,opacity:.53,depthWrite:false})).rotation.x=-half;
// 固定小零件批量绘制，活动门仍绕铰链独立运动。
function batch(root,exclude){
 const groups=new Map();
 root.updateWorldMatrix(true,true);
 const inv=root.matrixWorld.clone().invert();
 root.traverse(o=>{
   if(!o.isMesh||o.material.transparent||o===glass)return;
   for(let q=o;q;q=q.parent)if(q===exclude)return;
   const key=o.geometry.uuid+o.material.uuid;
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(o);
 });
 for(const group of groups.values()){
   if(group.length<2)continue;
   const head=group[0];
   const inst=new T.InstancedMesh(head.geometry,head.material,group.length);
   group.forEach((o,i)=>{inst.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));o.removeFromParent()});
   root.add(inst);
 }
}
batch(shell,pivot);batch(pivot);
const dustGeo=new T.BufferGeometry(),dustArray=[];
for(let i=0;i<550;i++)dustArray.push((rnd()-.5)*11.4,.13+rnd()*2.54,.2+rnd()*2.46);
dustGeo.setAttribute('position',new T.Float32BufferAttribute(dustArray,3));
const dust=new T.Points(dustGeo,new T.PointsMaterial({map:fadeMap,color:0xffdfad,size:.008,transparent:true,opacity:.43,depthWrite:false}));
scene.add(dust);
function held(on){
 if(on){camera.add(watch);watch.rotation.set(-.13,-.09,-.073,'YXZ')}
 else {scene.add(watch);watch.position.copy(resting);watch.rotation.set(-half,0,0)}
 chain.visible=watchShadow.visible=!on;
}
// 可动道具独立于静态实例批次，重试时复用同一个车厢。
let guard,board,lockers,patrol,siding;
if(sleeper){
 const kit={T,group,box,rod,oval,mesh,plane,canvas,mat,basic,shadow,ring,bolt,plate,iron,gold,brass,wood,trim,leather,black,cloth:felt,rnd,batch,viewer:camera};
 if(eight){
  lockers=buildLockerProps(kit,scene);
  patrol=buildSearchPatrol(kit,scene);
  siding=buildSiding(kit,scene);
 }else{
 guard=buildGuardProps(kit);
 board=buildSwitchboard(kit);
 for(const [part,x,y,z] of [[guard.guard,-2.56,0,.073],[guard.coat,2.09,0,.073],
   [board.circuit,3.52,1.51,.079],[board.buzzer,4.58,1.51,.079]]){
   scene.add(set(part,x,y,z));
 }
 }
}
function update(t,dt,reduced,watching,opened,doorT){
 if(eight){
   lockers.update(t,dt,reduced,eight);
   patrol.update(t,dt,reduced,eight);
   siding.update(t,reduced,eight);
 }else if(sleeper){
   guard.update(t,reduced,sleeper);
   board.update(t,reduced,sleeper);
 }else{
   relics.updateWatch(t);relics.updateSwing(t,reduced);condense(t);
 }
 if(watching){
   const h=Math.tan(camera.fov*pi/360)*.54,w=h*camera.aspect;
   const wide=camera.aspect>1.1;
   const r=Math.min(h*(wide?.279:.32),w*.32);
   watch.scale.setScalar(r/.092);
   watch.position.set((wide?.932:.86)*w-r,(wide?-1.018:-.772)*h+r,-.54);
 }else if(watch)watch.scale.setScalar(1);
 glass.material.opacity+=(Number(!opened)-glass.material.opacity)*(1-Math.exp(-dt*9));
 dust.visible=!reduced;dust.position.set(Math.sin(t*.44)*.12,Math.sin(t*.55)*.067,0);
 if(eight){
   const target=eight.doorOpen||eight.departing?1.51:eight.safe?1.21:0;
   pivot.rotation.y+=(target-pivot.rotation.y)*(reduced?1:1-Math.exp(-dt*5));
 }else pivot.rotation.y=doorT*1.44;
 for(const s of sprites)s.material.opacity=reduced?.46:.46+.025*Math.sin(t*3);
}
// 车门端墙旋转了 90°。纸条的交互中心跟随实物，不能把墙面局部坐标当成世界坐标。
if(eight){
 // 门框保留出口交互，门扇、柜门和抽屉的命中区域则跟随实物的局部坐标。
 const leafPoint=v();
 function doorDistance(x,z){
   pivot.worldToLocal(leafPoint.set(x,1.1,z));
   return Math.hypot(leafPoint.x-T.MathUtils.clamp(leafPoint.x,-1.1,0),leafPoint.z);
 }
 function blocksExit(x,z,oldX,oldZ){
   if(!eight.safe&&!eight.doorOpen)return false;
   // 搜查队推门时，已经被门扇扫到的人仍然能朝远离它的方向退开。
   const next=doorDistance(x,z);
   return next<.226&&next<=doorDistance(oldX,oldZ);
 }
 return {update,door:pivot,blocksExit,targets:[
 ['wardrobe','军衣柜',2.30,1.19,.60,1.57,2.37,1.04],
 ['cabinet','生活用品柜',3.84,.552,.356,1.14,1.11,.65],
 ['speaker','广播喇叭',2.83,1.94,2.92,.48,.46,.27],
 ['beacon','警报灯',2.30,2.025,2.81,.37,.5,.32],
 ['nightWindow','车窗',0,1.67,.014,2*opening,1.58,.042],
 ['rear','返回第九节',-4.493,1.15,1.545,.103,2.3,1.213],
 ['door','车厢门',5.238,1.137,1.53,.262,2.258,1.18],
 ['number','车厢序号',5.247,2.396,1.53,.116,.26,.73],
 ['door','车厢门',-.545,1.14,.06,1.12,2.25,.25,pivot],
 ...lockers.leaves.map(({hinge,s})=>['wardrobe','军衣柜',-s*.342,1.142,.025,.69,2,.13,hinge]),
 ...lockers.drawers.map((drawer,i)=>['drawer'+i,'',0,0,.735,.956,.368,.124,drawer]),
 // 内衬挡住看向下一层的射线，不能隔着打开的抽屉操作下面的把手。
 ...lockers.drawers.map(drawer=>['','',0,-.063,.411,.88,.063,.46,drawer]),
 ...lockers.lootTargets
 ]};
}
if(sleeper)return {update,door:pivot,targets:[
 ...guard.lootTargets,
 ['radiator','暖气片',0,.338,.17,2.28,.47,.136],
 ['boots','军靴',2.09,.224,.458,.49,.414,.451],
 ['guard','看守的士兵',-1.91,1.013,.527,1.043,1.492,.951],
 ['bed','床铺',-3.106,.46,.52,1.36,.81,.942],
 ['coat','脱下的物品',2.09,1.102,.258,1.084,2.204,.477],
 ['buzzer','蜂鸣器',4.58,1.51,.215,.578,.582,.323],
 ['circuit','电路箱',3.52,1.51,.215,.718,.815,.323],
 ['nightWindow','车窗',0,1.67,.014,2*opening,1.58,.042],
 ['rear','来时的门',-4.493,1.15,1.545,.103,2.3,1.213],
 ['door','车门密码锁',5.238,1.137,1.53,.262,2.258,1.18],
 ['number','车厢序号',5.247,2.396,1.53,.116,.26,.73]
]};
const noteAt=note.getWorldPosition(v());
return {held,update,door:pivot,push:relics.push,wipe,knock,
 targets:[
 ['window','车窗',0,1.67,.014,6,1.58,.042],
 ['windowPlate','窗框铭牌',...windowSign.getWorldPosition(v()).toArray(),.674,.41,.09],
 ['helmet','悬挂的钢盔',-4.442,1.79,.237,.565,1.05,.431],
 ['watch','镀金怀表',resting.x,.568,resting.z,.493,.174,.346],
 ['spec','车厢铭牌',spec[0],spec[1],.089,.534,.392,.112],
 ['note','纸条',...noteAt.toArray(),.102,.461,.409],
 ['door','车门密码锁',5.238,1.137,1.53,.262,2.258,1.18],
 ['number','车厢序号',5.247,2.396,1.53,.116,.26,.73]
 ]};
};

