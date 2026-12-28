/* 第八节 · 柜门外。人物在车厢里以米为单位运动，缝边、门把手和衣柜本身遮挡视线。 */
window.buildSearchPatrol=function(kit,scene){
'use strict';
const {T,group,mat,shadow,canvas,rnd}=kit,pi=Math.PI;
const root=group(0,0,0,scene);
root.name='第八节 · 搜查队';root.visible=false;
const wool=0x50594c,hem=0x747965,green=0x26342e,coal=0x141718,hide=0x30231c,
      steel=0x455050,rim=0xa6a18a,skin=0xbb896c,cheek=0x98674e,umber=0x603c2c;
const grain=canvas(128,128,(c,w,h)=>{
 const data=c.createImageData(w,h);
 for(let j=0;j<w*h;j++){
   const v=205+48*rnd();
   data.data.set([v,v,v,255],4*j);
 }
 c.putImageData(data,0,0);
});
const fabric=mat(0xffffff,.78,.08,{map:grain,vertexColors:true});
const metal=mat(0xffffff,.4,.59,{map:grain,vertexColors:true});
const xyz=(...p)=>new T.Vector3(...p);
const up=xyz(0,1,0),cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,12,8),tube=new T.CylinderGeometry(1,1,1,12);

// 每个可动部位只提交一幅网格。将扣子、折线、布片和面部细节烘进顶点色，三人共用几何体。
function part(draw){
 const pos=[],nor=[],colors=[],uv=[],ix=[];
 const a=xyz(),b=xyz(),size=xyz(),q=new T.Quaternion(),matrix=new T.Matrix4(),normal=new T.Matrix3(),tint=new T.Color();
 function add(geo,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
   if(rx instanceof T.Quaternion)q.copy(rx);else q.setFromEuler(new T.Euler(rx,ry,rz,'YXZ'));
   matrix.compose(a.set(x,y,z),q,size.set(w,h,d));normal.getNormalMatrix(matrix);
   const offset=pos.length/3,attrs=geo.attributes;
   tint.setHex(color);
   for(let i=0;i<attrs.position.count;i++){
     a.fromBufferAttribute(attrs.position,i).applyMatrix4(matrix);
     b.fromBufferAttribute(attrs.normal,i).applyNormalMatrix(normal);
     pos.push(a.x,a.y,a.z);nor.push(b.x,b.y,b.z);
     colors.push(tint.r,tint.g,tint.b);
     uv.push(attrs.uv.getX(i),attrs.uv.getY(i));
   }
   for(const n of geo.index.array)ix.push(n+offset);
 }
 const box=(...p)=>add(cube,...p),oval=(...p)=>add(ball,...p);
 function link(color,p1,p2,r,depth=r){
   const first=xyz(...p1),last=xyz(...p2),mid=first.clone().lerp(last,.5);
   const length=last.distanceTo(first);
   add(tube,color,mid.x,mid.y,mid.z,r,length,depth,new T.Quaternion().setFromUnitVectors(up,last.sub(first).normalize()));
 }
 // 截面可前后偏心，帽檐前缘上挑，后缘向下包住后颈。
 function loft(color,rows,fold=0){
   const cols=24,base=pos.length/3;
   tint.setHex(color);
   rows.forEach(([y,rx,rz,z=0,slope=0,light=1],j)=>{
     for(let i=0;i<=cols;i++){
       const ang=i*2*pi/cols,c=Math.cos(ang),s=Math.sin(ang);
       const dr=1+fold*(Math.sin(ang*7-y*12)+.3*Math.cos(ang*4+y*25));
       pos.push(rx*s*dr,y+c*slope,z+rz*c*dr);
       colors.push(tint.r*light,tint.g*light,tint.b*light);
       uv.push(i/cols,j/(rows.length-1));
       const k=base+j*(cols+1)+i;
       if(j&&i<cols)ix.push(k-cols-1,k-cols,k,k,k-cols,k+1);
     }
   });
   // 每圈首末点法线相同，正面没有接缝。
   const l=new T.BufferGeometry();
   l.setAttribute('position',new T.Float32BufferAttribute(pos.slice(base*3),3));
   const tris=[];
   for(let j=1;j<rows.length;j++)for(let i=0;i<cols;i++){
     const k=j*(cols+1)+i,h=j*(cols+1)+(i+1)%cols;
     tris.push(k-cols-1,h-cols-1,k,k,h-cols-1,h);
   }
   l.setIndex(tris);l.computeVertexNormals();
   for(let i=0;i<l.attributes.normal.count;i++){
     b.fromBufferAttribute(l.attributes.normal,i%(cols+1)===cols?i-cols:i);
     nor.push(b.x,b.y,b.z);
   }
 }
 draw({box,oval,link,loft});
 const g=new T.BufferGeometry();
 for(const [name,data,n] of [['position',pos,3],['normal',nor,3],['uv',uv,2],['color',colors,3]]){
   g.setAttribute(name,new T.Float32BufferAttribute(data,n));
 }
 g.setIndex(ix);
 return g;
}

const body=part(({box,link,loft})=>{
 loft(wool,[[-.113,.03,.03],[-.104,.217,.156],[-.038,.211,.153],[.081,.179,.126],
   [.151,.181,.139],[.215,.19,.142],[.344,.214,.149],[.489,.219,.142],[.544,.223,.109],[.593,.105,.089],[.601,.005,.005]],.032);
 loft(hide,[[.082,.207,.164],[.156,.194,.151]]);
 box(rim,0,.118,.164,.086,.064,.015);
 box(steel,0,.118,.173,.07,.049,.007);
 link(rim,[0,.118,.176],[0,.118,.184],.02);
 box(green,0,.318,.15,.027,.311,.011);
 for(let i=0;i<5;i++)link(rim,[0,.205+i*.067,.152],[0,.205+i*.067,.162],.009);
 for(const s of [-1,1]){
   const x=s*.113;
   box(wool,x,.352,.126,.112,.135,.039,0,s*.43);
   box(hem,x,.403,.144,.12,.044,.027,0,s*.43);
   box(hem,x,.335,.149,.021,.091,.009,0,s*.43);
   link(rim,[x,.394,.154],[x,.394,.168],.008);
   box(green,s*.067,.537,.117,.072,.141,.033,0,s*.27,-s*.6);
   for(const dx of [-1,1])box(hem,s*.077+dx*.007,.522+s*dx*.005,.137,.005,.058,.004,0,s*.27,-s*.6);
   box(green,s*.164,.571,0,.124,.018,.055,0,0,-s*.31);
   box(hem,s*.167,.577,0,.094,.009,.04,0,0,-s*.31);
   link(rim,[s*.13,.583,0],[s*.13,.601,0],.01);
   box(hide,s*.139,.114,.135,.128,.117,.061,0,s*.52);
   for(let j=-1;j<=1;j++){
     const dx=s*(.139+j*.039),dz=.173-j*.022;
     box(0x46332a,dx,.135,dz,.037,.064,.023,0,s*.52);
     link(steel,[dx,.114,dz],[dx,.114,dz+.02],.005);
   }
 }
 box(hide,.018,.352,.177,.048,.494,.013,0,0,-.648);
 box(rim,.06,.407,.185,.061,.058,.009,0,0,-.648);
 box(0x503a2c,.06,.407,.191,.044,.04,.007,0,0,-.648);
 link(cheek,[0,.56,0],[0,.74,.012],.066);
 link(green,[0,.563,0],[0,.644,0],.089);
});
const head=part(({loft,oval,link})=>{
 loft(skin,[[-.126,.012,.01,.074],[-.118,.042,.039,.058],[-.097,.066,.069,.032],[-.074,.074,.086,.015],
   [-.049,.076,.093,.01],[-.032,.085,.099,.006],[-.012,.084,.096,.007,0,.72],[.004,.084,.095,.004,0,.41],
   [.017,.086,.104,0,0,.5],[.063,.084,.107,0,0,.28],[.115,.023,.024]]);
 oval(0x39271d,0,.025,-.054,.091,.1,.064);
 for(const s of [-1,1]){
   oval(cheek,.085*s,-.016,.001,.018,.034,.019);
   // 眼窝落在头盔阴影下，留一点环境光在眼白上。
   oval(0x412d26,s*.034,.002,.091,.025,.009,.005,0,s*.356);
   oval(0x998577,s*.033,.001,.094,.017,.004,.003,0,s*.356);
   oval(0x241e19,s*.032,.002,.097,.005,.005,.003);
   link(0x34261c,[.011*s,.01,.104],[.057*s,.02,.083],.006);
   link(cheek,[.016*s,-.017,.104],[.058*s,-.019,.081],.002);
   oval(cheek,s*.009,-.041,.111,.01,.007,.011);
   link(0x563933,[s*.015,-.068,.101],[s*.027,-.071,.098],.002);
   link(hide,[s*.099,.015,.043],[s*.055,-.102,.063],.009,.011);
   link(hide,[s*.055,-.102,.063],[0,-.128,.072],.009,.012);
 }
 link(skin,[0,.003,.095],[0,-.036,.119],.011);
 oval(skin,0,-.039,.118,.012,.011,.012);
 oval(0x734739,0,-.067,.102,.02,.003,.004);
 oval(0xab7259,0,-.073,.102,.017,.004,.004);
});
const helmet=part(({loft,oval,link})=>{
 loft(0x404b42,[[-.023,.085,.106,.007,.05],[-.022,.136,.162,.011,.056],
  [-.012,.134,.16,.012,.055],[.027,.119,.137,.002,.032],[.063,.115,.134],
  [.108,.11,.121],[.138,.089,.099],[.158,.053,.066],[.167,.009,.015],[.168,0,0]]);
 loft(0x636b62,[[-.023,.135,.161,.011,.056],[-.02,.138,.164,.011,.056],[-.015,.137,.163,.011,.055],[-.012,.134,.16,.012,.055]]);
 for(const s of [-1,1]){
   oval(0x8a9083,s*.115,.063,.017,.005,.007,.007);
   link(coal,[s*.104,.091,-.02],[s*.114,.091,-.02],.005);
 }
});
// 胳膊和腿沿局部 +Y 轴，肘膝由肩腕或髋踝的实际间距确定。
const sleeve=part(({loft})=>loft(wool,[[ -.065,.018,.02],[-.029,.074,.083],[.031,.09,.102],[.182,.077,.081],[.26,.082,.084],[.29,.078,.071],[.34,.071,.072],[.362,.03,.03]],.044));
const forearm=part(({loft})=>{
 loft(wool,[[-.038,.023,.023],[.013,.073,.074],[.065,.08,.078],[.12,.075,.074],[.19,.064,.065],[.216,.071,.072],[.28,.053,.061]],.052);
 loft(green,[[.209,.071,.073],[.215,.073,.073],[.285,.061,.065],[.294,.038,.039]]);
 loft(hem,[[.212,.075,.075],[.217,.074,.075]]);
});
function glove(grip){
 return part(({link,oval})=>{
   oval(0x221f1b,0,0,.036,.049,.028,.069);
   for(let j=0;j<4;j++){
     const x=.022*j-.032,y=.007-.002*j,z=.105-.008*Math.abs(j-1);
     const m=grip?.055:.027;
     link(0x231f1d,[x,y,.051],[x,y,z],.012);
     oval(0x37302a,x,y,.079,.012,.016,.023);
     link(0x1f1e1b,[x,y,z],[x,y-m,z+.009],.012);
     oval(0x1f1e1b,x,y-m,z+.009,.012,.012,.012);
     link(0x453932,[x,y+.025,.015],[x,y+.019,.071],.0018);
     if(grip)link(0x171613,[x,y-m,z+.009],[x,y-m-.009,z-.025],.012);
   }
   link(0x211e1b,[.032,0,.013],[.058,-.033,.058],.017);
   link(0x292522,[.058,-.033,.058],[.049,-.043,.091],.014);
 });
}
const fingers=glove(false),grasp=glove(true);
const thigh=part(({loft})=>loft(wool,[[-.05,.049,.038],[.011,.11,.137],[.128,.115,.116],[.265,.089,.103],[.333,.096,.111],[.382,.086,.089],[.436,.081,.078],[.48,.038,.037]],.057));
const shin=part(({loft})=>{
 loft(wool,[[-.041,.044,.04],[.015,.087,.086],[.048,.091,.083],[.088,.076,.075]],.064);
 loft(hide,[[.061,.094,.094],[.091,.088,.089],[.16,.088,.079],[.281,.067,.069],[.319,.071,.074],[.352,.068,.069],[.379,.074,.079],[.438,.064,.063]],.03);
 loft(coal,[[.062,.096,.096],[.084,.095,.095]]);
});
const boot=part(({oval,box})=>{
 oval(coal,0,-.057,.079,.08,.025,.17);
 box(coal,0,-.066,-.025,.131,.049,.104);
 oval(hide,0,-.005,.05,.076,.083,.123);
 oval(0x2c211a,0,-.022,.126,.078,.053,.115);
});
const rifle=part(({box,link,oval})=>{
 box(0x553023,0,-.282,.016,.049,.254,.105);
 box(steel,0,-.418,.016,.052,.022,.112);
 box(0x69452e,0,-.146,.008,.044,.167,.06,-.15);
 box(0x593524,0,.184,.016,.049,.548,.056);
 link(steel,[0,-.081,-.009],[0,.643,-.009],.016);
 link(coal,[0,.631,-.009],[0,.649,-.009],.009);
 for(const y of [-.076,.128,.303,.438])box(steel,0,y,.009,.054,.03,.078);
 box(steel,0,.029,.039,.047,.087,.048);
 box(coal,0,.61,.012,.017,.029,.024);
 link(rim,[0,.097,0],[.044,.067,.041],.006);
 oval(steel,.044,.067,.041,.014,.014,.014);
 link(hide,[0,-.28,.068],[0,.08,.14],.007,.013);
 link(hide,[0,.08,.14],[0,.305,.048],.007,.013);
});
const put=(p,g,m=fabric)=>{const o=new T.Mesh(g,m);p.add(o);return o};
function soldier(i){
 const node=group(0,0,0,root),chest=put(node,body),face=put(chest,head);
 node.name='搜查士兵 '+(i+1);
 put(face,helmet,metal);
 face.position.set(0,.755,.019);
 const gun=put(chest,rifle,metal);
 shadow(0,.011,0,.798,1.02,node,true);
 const limbs=[-1,1].map(side=>({side,arm:put(chest,sleeve),lower:put(chest,forearm),
    hand:put(chest,side===1?grasp:fingers),thigh:put(node,thigh),shin:put(node,shin),boot:put(node,boot)}));
 if(i<2)node.scale.setScalar(i===0?.981:1.029);
 return {node,chest,face,gun,limbs};
}
const troops=[0,1,2].map(soldier);
const start=xyz(),end=xyz(),axis=xyz(),pole=xyz(),middle=xyz(),vector=xyz();
function joint(bone,a,b,length){
 vector.subVectors(b,a);
 bone.position.copy(a);bone.scale.y=vector.length()/length;
 bone.quaternion.setFromUnitVectors(up,vector.normalize());
}
function bend(first,second,l1,l2,x,y,z){
 axis.subVectors(end,start);const d=axis.length();axis.normalize();
 pole.set(x,y,z).addScaledVector(axis,-pole.dot(axis)).normalize();
 const run=(d*d+l1*l1-l2*l2)/(2*d);
 middle.copy(start).addScaledVector(axis,run).addScaledVector(pole,Math.sqrt(Math.max(0,l1*l1-run*run)));
 joint(first,start,middle,l1);joint(second,middle,end,l2);
}
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const wrist=xyz(),inverse=new T.Quaternion();
function pose(actor,t,x,z,yaw,stride,walk,inspect,reach,lean,knock,look=0,tug=0){
 const {node,chest,face,gun,limbs}=actor;
 node.visible=true;node.position.set(x,-Math.min(1.25,Math.max(0,x-5.43)),z);node.rotation.y=yaw;
 const breath=Math.sin(t*2.4),swing=Math.cos(stride)*walk;
 const hip=.895-.014*walk*Math.cos(stride*2)-.047*reach-.065*lean;
 chest.position.set(0,hip+.003*breath,.052*lean-.014*tug);
 chest.rotation.set(.051+.06*inspect+.084*reach+.189*lean-.084*knock,
   .076*swing+.124*look,.016*swing+.022*inspect*Math.sin(t*1.4),'YXZ');
 face.rotation.set(.05+.055*inspect+.102*reach+.017*breath-.13*lean,
   .076*Math.sin(t*1.3)+.08*inspect+look-.59*lean,-.21*lean,'YXZ');
 // 枪托随枪身绕握持点翻向柜门，右腕沿同一轨迹移动。
 gun.position.set(.14+.04*reach-.055*knock,.291+.013*swing+.047*reach+.151*knock,.262+.064*swing-.15*lean*knock);
 gun.rotation.set(.054-.084*reach-1.38*knock,.106-.105*knock,.41-.36*inspect-.247*reach+.193*knock,'YXZ');
 for(const l of limbs){
   const s=l.side,step=s*swing,advance=Math.max(0,-s*Math.sin(stride))*walk;
   start.set(.1*s,hip,0);end.set(s*.116,.09+.109*advance,.251*step+.045*s*(1-walk));
   bend(l.thigh,l.shin,.433,.426,.12*s,0,1);
   l.boot.position.copy(end);l.boot.rotation.set(-.17*advance*step,s*.084,0);
   start.set(s*.206,.529,0);
   if(s===1){
     end.set(.022,-.02,-.046).applyQuaternion(gun.quaternion).add(gun.position);
     l.hand.quaternion.copy(gun.quaternion);
     l.hand.rotateZ(-pi/2);
   }else{
     // 手背从缝中央掠过。握紧后把手在世界中的位置固定，侧耳、试拉和敲门时肘部跟着弯曲。
     const sweep=Math.sin(reach*pi);
     end.set(-.235+.132*reach+.202*sweep,
       -.038+.047*walk+.021*swing+.232*inspect+.292*reach+.081*sweep,
       .12-.178*step+.105*inspect+.289*reach+.041*sweep);
     if(reach>.55){
       // 柜门微开时右把手在 (2.516,1.23,1.089)。手腕留在缝边，四指向右绕住把手。
       wrist.set(2.423-x,1.245,1.169-z).applyQuaternion(inverse.copy(node.quaternion).invert());
       wrist.sub(chest.position).applyQuaternion(inverse.copy(chest.quaternion).invert());
       end.lerp(wrist,smooth((reach-.55)/.45));
     }
     l.hand.rotation.set(1.1*(1-inspect)+.228*inspect-.151*reach-.19*lean,
       -.175-.587*reach,-.293*inspect-.22*tug,'YXZ');
   }
   bend(l.arm,l.lower,.335,.288,s*.67,-.83,-1);
   l.hand.position.copy(end);
 }
}
// 脚步声每步 0.391 秒，前后相隔两步。队列在过门后才稍稍散开，避开门扇和抽屉。
const speed=1.24,stepLength=speed*.391,lanes=[1.894,2.041,1.835];
const leadX=3.055,stop=leadX+4*stepLength-speed*2.4;
const stillFrames=[0,2,.61,2,1.4,.245,.86];
function march(i,t,x,walk,look=0){
 const actor=troops[i];
 actor.node.visible=x>.94&&x<7.66;
 if(!actor.node.visible)return;
 const z=1.45+(lanes[i]-1.45)*smooth((4.18-x)/1.05);
 pose(actor,t,x,z,-pi/2,(leadX-x)*pi/stepLength,walk,0,0,0,0,look);
}
let listen=0;
function update(t,dt,reduced,s){
 const phase=s.hidden&&s.phase>=1&&s.phase<=6?s.phase:0;
 const approach=!s.hidden&&s.searching&&!s.caught&&!s.safe?s.approach:0;
 root.visible=!!phase||approach>.6;
 if(!phase)listen=0;
 if(!root.visible)return;
 const time=reduced?0:t;
 if(!phase){
   troops[1].node.visible=troops[2].node.visible=false;
   // 门扇让开后才登上最上层台阶，在门槛外停下。柜外的玩家仍能移动。
   const arrival=reduced?Number(approach>.77):smooth((approach-.6)/.4);
   march(0,time,7.48-2.05*arrival,reduced?0:1-smooth((arrival-.84)/.16));
   return;
 }
 // 位置由关卡的段内时钟决定，暂停、低帧率或延长屏息时间不会让脚步与动作各走各的。
 const p=reduced?stillFrames[phase]:s.phaseTime;
 if(phase===1){
   const left=1-p/s.phaseLength;
   // 第一人先踏上车梯，枪口等门扇转开后才越过门槛。
   const lead=leadX+speed*s.phaseLength*left+.585*left*left;
   for(let i=0;i<3;i++)march(i,time,lead+2*i*stepLength,reduced?0:1);
   return;
 }
 if(phase===2){
   for(let i=0;i<2;i++)march(i,time,leadX+2*i*stepLength-speed*p,reduced?0:1);
   // 第三人拖住脚，先偏头听，再转肩。减速末端落在门缝的另一边。
   const brake=Math.max(0,2.62-p);
   const x=stop+speed*(brake>.44?brake-.22:brake*brake/.88);
   march(2,time,x,reduced?0:smooth(brake/.44),-.46*smooth((p-2.55)/.55));
   return;
 }
 troops[0].node.visible=troops[1].node.visible=false;
 const turn=phase===3?smooth(p/1.09):1;
 const leave=phase===6?smooth((p-.33)/.69):0;
 const reach=phase===3?0:phase===4?smooth(p/.94):phase===5?1:1-smooth(p/.48);
 const tug=phase===4?smooth((p-.94)/.12)-smooth((p-1.06)/.19):0;
 // 屏息可以发生在侧耳途中的任一帧，松开时从当前姿势收回。
 if(phase===4&&s.warned&&!s.steady)listen=reduced?1:smooth((p-3.6)/.69);
 else listen=reduced?0:Math.max(0,listen-dt*3.7);
 const knock=phase===5?smooth(p/.245)-smooth((p-.254)/.62):0;
 const look=phase===3?-.46*(1-smooth((p-.55)/.71))+.24*(smooth((p-1.7)/.62)-smooth((p-2.58)/.48)):
   phase===5?-.6*smooth((p-2.03)/.77):phase===6?-.6*(1-leave):0;
 const strideOut=phase===6?Math.max(0,p-.52):0;
 const retreat=1.57*(strideOut<.4?strideOut*strideOut/.8:strideOut-.2);
 const x=stop+(2.308-stop)*turn+retreat;
 const z=lanes[2]-.044*turn+.128*leave-.469*smooth((x-3.13)/1.05);
 const walk=reduced?0:phase===3?.46*Math.sin(pi*turn):smooth(strideOut/.4);
 pose(troops[2],time,x,z,-pi/2*(1+turn+leave),(retreat+turn*.48)*pi/stepLength,
   walk,turn-leave,reach,listen,knock,reduced?0:look,tug);
}
return {update};
};
