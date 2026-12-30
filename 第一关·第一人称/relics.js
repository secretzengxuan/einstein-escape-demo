/* 第十节车厢 · 悬挂的旧钢盔和镀金怀表。单位为米。
 * 所有静态零件以材质分批，指针只转动独立的小组。
 */
window.buildRelics = function buildRelics(scene, renderer, camera) {
  'use strict';
  const T = THREE, PI = Math.PI, TAU = 2 * PI;
  const group = (parent, name) => {
    const g = new T.Group();
    g.name = name;
    parent.add(g);
    return g;
  };
  const helmet = group(scene, 'helmet');
  // 旋转轴在墙钩上，只有挂环、皮带和盔体随摆角移动。
  const pivot=group(helmet,'helmet-pivot'), shell=group(pivot,'helmet-shell');
  pivot.position.set(0,.793,-.12);shell.position.copy(pivot.position).negate();
  let lastPush=-Infinity,impulse=0,angle=0;
  const decay=.94,omega=Math.sqrt(9.81/.68-decay*decay);
  function push(t){
    // 再次拨动也从当前摆角开始，避免盔体跳回中线。
    angle=pivot.rotation.z;lastPush=t;impulse=angle>0?-.28:.28;
  }
  function updateSwing(t,reduced){
    const dt=t-lastPush;
    pivot.rotation.z=dt>6||reduced?0:Math.exp(-decay*dt)*(angle*Math.cos(omega*dt)+impulse*Math.sin(omega*dt));
  }
  const watch = group(scene, 'pocket-watch');
  const chain = group(scene, 'chain');
  const at = (node, x, y, z) => { node.position.set(x, y, z); return node; };
  function add(parent, geometry, material, x=0, y=0, z=0) {
    const mesh = new T.Mesh(geometry, material);
    parent.add(mesh);
    return at(mesh,x,y,z);
  }
  const box = (g,m,x,y,z,w,h,d) => add(g,new T.BoxGeometry(w,h,d),m,x,y,z);
  const oval = (g,m,x,y,z,a,b,c) => {
    const mesh=add(g,new T.SphereGeometry(1,18,10),m,x,y,z);
    mesh.scale.set(a,b,c);
    return mesh;
  };
  function hoop(g,m,x,y,z,r,wire,segments=44) {
    return add(g,new T.TorusGeometry(r,wire,8,segments),m,x,y,z);
  }
  function disc(g,m,x,y,z,r,d,n=40) {
    const a=add(g,new T.CylinderGeometry(r,r,d,n),m,x,y,z);
    a.rotation.x=PI/2;
    return a;
  }
  function tube(g,m,pts,radius,steps=32) {
    const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
    return add(g,new T.TubeGeometry(curve,steps,radius,8,false),m);
  }
  function lathe(g,mat,pts) {
    const geo=new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),104);
    geo.rotateX(PI/2);
    return add(g,geo,mat);
  }
  function texture(w,h,paint) {
    const el=document.createElement('canvas');
    el.width=w; el.height=h;
    paint(el.getContext('2d'),w,h);
    const tex=new T.CanvasTexture(el);
    tex.colorSpace=T.SRGBColorSpace;
    tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
    return tex;
  }
  // 零件只在创建时合批。保留根节点与表针的坐标系供拾取、手持与计时使用。
  function batch(g) {
    const byMaterial=new Map();
    for (const child of g.children) {
      if (!child.isMesh) continue;
      if (!byMaterial.has(child.material)) byMaterial.set(child.material,[]);
      byMaterial.get(child.material).push(child);
    }
    for (const [m,parts] of byMaterial) {
      if (parts.length<2) continue;
      const xyz=[], normal=[], uv=[], indices=[];
      for (const mesh of parts) {
        mesh.updateMatrix();
        const geo=mesh.geometry, offset=xyz.length/3;
        geo.applyMatrix4(mesh.matrix);
        for (const [name,data] of [['position',xyz],['normal',normal],['uv',uv]]) {
          const a=geo.attributes[name].array;
          for(let j=0;j<a.length;j++) data.push(a[j]);
        }
        if(geo.index){
          for(const i of geo.index.array) indices.push(offset+i);
        } else {
          for(let i=0;i<geo.attributes.position.count;i++) indices.push(offset+i);
        }
        g.remove(mesh);
        geo.dispose();
      }
      const joined=new T.BufferGeometry();
      joined.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
      joined.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
      joined.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      joined.setIndex(indices);
      add(g,joined,m);
    }
  }

  let seed=193712;
  function rand(){ seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296; }
  function patina(c,w,h,n,difference) {
    const img=c.getImageData(0,0,w,h), p=img.data;
    for(let i=0;i<p.length;i+=4) {
      const v=(rand()+rand()-1)*n;
      p[i]+=v;p[i+1]+=v;p[i+2]+=v;
    }
    c.putImageData(img,0,0);
    for(let i=0;i<difference;i++){
      const x=rand()*w,y=rand()*h, length=1+rand()**3*w*.058, a=TAU*rand();
      c.beginPath();c.moveTo(x,y);
      c.lineTo(x+length*Math.cos(a),y+.68*length*Math.sin(a));
      c.lineWidth=rand()*1.5;
      c.strokeStyle=rand()<.46?'rgba(24,13,6,.43)':'rgba(247,223,163,.29)';
      c.stroke();
    }
  }
  const metal=(color,metalness,roughness,emissive=0,extra={})=>
    new T.MeshStandardMaterial({color,metalness,roughness,emissive,...extra});
  const dark=metal(0x2c221d,.76,.57,0x0b0705);
  const steel=metal(0xa2997a,.66,.43,0x251d0e);
  const brass=metal(0xba7832,.77,.42,0x301606);
  const gold=metal(0xeab65b,.76,.29,0x542a0b);
  const edge=metal(0xffdb8a,.65,.22,0x744015);
  const black=new T.MeshBasicMaterial({color:0x170f09});

  // 旧军绿色搪漆。沿壳体展开画擦痕，铆钉和卷边用独立几何。
  const enamel=texture(1024,384,(c,w,h)=>{
    const fill=c.createLinearGradient(0,0,0,h);
    [[0,'#8c8a6c'],[.15,'#666855'],[.53,'#595b48'],[.65,'#4b4b3e'],
     [.88,'#414330'],[.97,'#575238'],[1,'#392b21']].forEach(p=>fill.addColorStop(...p));
    c.fillStyle=fill;c.fillRect(0,0,w,h);
    for (let i=0;i<500;i++){
      const x=rand()*w, y=rand()*h, r=3+25*rand();
      const s=c.createRadialGradient(x,y,0,x,y,r);
      s.addColorStop(0,rand()>.5?'#cec2a123':'#150a0432');
      s.addColorStop(1,'#00000000');
      c.fillStyle=s;c.fillRect(x-r,y-r,r*2,r*2);
    }
    patina(c,w,h,34,450);
    for(let i=0;i<950;i++){
      const x=rand()*w,y=h-1-rand()**4*62;
      c.fillStyle=rand()<.4?'#ad8d55b0':'#27160980';
      c.fillRect(x,y,rand()*5,rand()*2);
    }
  });
  const fieldGreen=metal(0xffffff,.27,.59,0x111109,{
    map:enamel,bumpMap:enamel,bumpScale:.0008,side:T.DoubleSide
  });
  // 下摆前短后长，盔檐从两耳前端抬起，卷边沿同一条曲线回折。
  const profile=[
    [.202,.004,1],[.206,.008,1],[.205,.013,.97],[.198,.021,.88],
    [.181,.045,.61],[.170,.075,.28],[.167,.099,.09],[.166,.131,0],
    [.158,.165,0],[.144,.191,0],[.121,.216,0],[.087,.234,0],
    [.052,.243,0],[.022,.247,0],[0,.248,0]
  ];
  const bearing=-1.13;
  function shellPoint(a, r, y, e) {
    const front=Math.cos(a),side=Math.sin(a);
    const q=T.MathUtils.smoothstep(front,.18,.62);
    const d=r*(1.037+e*(.095*q+.034));
    const x=side*r*.918,z=front*d;
    const raised=y+e*(.061*q-.015*Math.max(0,front)**4);
    return new T.Vector3(x*Math.cos(bearing)+z*Math.sin(bearing),raised,z*Math.cos(bearing)-x*Math.sin(bearing));
  }
  const pos=[],uv=[],tri=[],lip=[];
  const N=84;
  for(let j=0;j<profile.length;j++){
    for(let i=0;i<=N;i++){
      const point=shellPoint(i*TAU/N,...profile[j]);
      if(j===0&&i<N)lip.push(point);
      pos.push(point.x,point.y,point.z);
      uv.push(i/N,j/(profile.length-1));
      if(i<N&&j<profile.length-1){
        const a=j*(N+1)+i,b=a+N+1;
        tri.push(a,a+1,b,a+1,b+1,b);
      }
    }
  }
  const dome=new T.BufferGeometry();
  dome.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  dome.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  dome.setIndex(tri);dome.computeVertexNormals();
  add(shell,dome,fieldGreen);
  add(shell,new T.TubeGeometry(new T.CatmullRomCurve3(lip,true),N,.0034,7,true),
      metal(0x827056,.66,.48,0x1f1208));
  oval(shell,dark,0,.083,0,.159,.046,.142);
  for(const a of [1.4,-1.4]){
    const p=shellPoint(a,.163,.147,0);
    const n=new T.Vector3(p.x,.027,p.z).normalize();
    const orient=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),n);
    hoop(shell,steel,p.x,p.y,p.z,.009,.0027,20).quaternion.copy(orient);
    disc(shell,black,p.x,p.y,p.z,.0063,.002,16).quaternion.copy(orient);
  }
  for(const a of [.82,-.82,PI]){
    const p=shellPoint(a,.168,.119,0);
    oval(shell,steel,p.x,p.y,p.z,.009,.009,.009);
  }

  // 墙扣、挂钩、双层皮带。
  box(helmet,dark,0,.816,-.203,.079,.143,.014);
  box(helmet,steel,0,.816,-.195,.068,.132,.004);
  box(helmet,dark,0,.816,-.191,.062,.127,.006);
  for(const sign of [-1,1])for(const y of [.770,.866]){
    disc(helmet,brass,sign*.021,y,-.186,.006,.005,14);
    box(helmet,black,sign*.021,y,-.183,.008,.0012,.001).rotation.z=.48;
  }
  tube(helmet,dark,[[0,.816,-.194],[0,.801,-.151],[0,.787,-.117],[0,.794,-.089],[0,.827,-.086]],.009);
  oval(helmet,steel,0,.831,-.086,.010,.01,.01);
  hoop(shell,brass,0,.764,-.12,.032,.0042,28);
  const hide=texture(128,512,(c,w,h)=>{
    const l=c.createLinearGradient(0,0,w,0);
    [[0,'#2e1204'],[.05,'#b88555'],[.1,'#66422a'],[.6,'#7e4f32'],[.9,'#754628'],[1,'#26120b']].forEach(p=>l.addColorStop(...p));
    c.fillStyle=l;c.fillRect(0,0,w,h);patina(c,w,h,35,170);
    for(let y=0;y<h;y+=10){
      for(const x of [10,116]){
        c.fillStyle='#2f190a';c.fillRect(x,y,3,8);
        c.fillStyle='#c09e77';c.fillRect(x+1,y,1.8,6);
      }
    }
  });
  const leather=metal(0xffffff,.04,.82,0x130906,{map:hide});
  box(shell,leather,0,.474,-.123,.056,.522,.007);
  box(shell,leather,0,.481,-.116,.054,.511,.007);
  box(shell,leather,0,.707,-.110,.054,.062,.007);
  box(shell,leather,0,.228,-.116,.058,.105,.01);
  for(const y of [.701,.684,.254,.232]){
    disc(shell,brass,0,y,-.104,.005,.005,14);
  }
  for(let i=0;i<7;i++)disc(shell,black,0,.344+i*.034,-.111,.004,.004,12);
  for (const sign of [-1,1]){
    box(shell,brass,sign*.033,.582,-.107,.005,.062,.007);
    box(shell,brass,0,.582+sign*.031,-.107,.070,.006,.007);
  }
  box(shell,edge,.002,.582,-.102,.004,.068,.004).rotation.z=.07;
  box(shell,leather,0,.635,-.106,.060,.018,.009);

  // 镀金表壳，环槽、小齿和吊环。正面在 z=0，最厚处向后 .026。
  lathe(watch,gold,[
    [0,-.026],[.055,-.026],[.076,-.024],[.085,-.020],[.091,-.014],
    [.092,-.009],[.091,-.004],[.088,-.001],[.085,.003],[.081,.005],
    [.078,.005],[.075,.002],[.074,-.001],[0,-.001]
  ]);
  for(const [r,z,w,m] of [
    [.091,-.009,.0017,brass],[.088,-.0005,.0016,edge],[.084,.003,.0012,brass],
    [.0818,.0048,.001,edge],[.0762,.003,.0018,brass],[.0742,.001,.00068,dark]
  ]) hoop(watch,m,0,0,z,r,w,92);
  // 翻面可见车花纹、旧划痕与后盖接缝，不在背面另写线索。
  const cover=texture(512,512,(c,w,h)=>{
    c.fillStyle='#e4ba72';c.fillRect(0,0,w,h);
    patina(c,w,h,22,270);c.translate(w/2,h/2);
    for(let j=0;j<72;j++){
      c.rotate(TAU/72);c.strokeStyle='#84522085';c.beginPath();
      c.ellipse(99,0,124,36,0,0,TAU);c.stroke();
      c.strokeStyle='#fff6b890';c.beginPath();c.ellipse(101,0,124,36,0,0,TAU);c.stroke();
    }
    for(const r of [223,226,238,240]){
      c.strokeStyle=r%2?'#ffe7a2':'#774216';c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();
    }
    for(const [x,y,a,b] of [[-147,-73,110,103],[-144,-69,-21,16],[22,135,132,87]]){
      c.strokeStyle='#623b19';c.lineWidth=1.6;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke();
    }
  });
  add(watch,new T.CircleGeometry(.055,80),metal(0xffe5b5,.46,.47,0x291600,{map:cover}),0,0,-.02615).rotation.y=PI;
  hoop(watch,brass,0,0,-.026,.055,.0014,80);
  hoop(watch,gold,0,0,-.0244,.073,.0012,80);
  for(let j=0;j<112;j++){
    const a=j*TAU/112;
    const bead=box(watch,edge,Math.sin(a)*.085,Math.cos(a)*.085,.00258,.001,.00295,.001);
    bead.rotation.set(-.49,0,-a,'ZXY');
  }
  box(watch,brass,0,.091,-.010,.018,.012,.018);
  const stem = (r,h,y,m) => add(watch,new T.CylinderGeometry(r,r,h,24),m,0,y,-.009);
  stem(.009,.013,.098,edge);
  stem(.011,.003,.102,brass);
  stem(.013,.012,.111,gold);
  stem(.011,.003,.118,edge);
  for(let j=0;j<22;j++){
    const a=j*TAU/22;
    box(watch,brass,.013*Math.sin(a),.111,-.009+.013*Math.cos(a),.0014,.010,.0018);
  }
  hoop(watch,gold,0,.121,-.009,.024,.0033,42);
  for(const s of [-1,1])oval(watch,brass,s*.009,.099,-.009,.005,.005,.005);
  const dial=texture(768,768,(c,w,h)=>{
    c.translate(w/2,h/2);
    const ground=c.createRadialGradient(-95,-70,50,0,0,384);
    [[0,'#fffdf2'],[.66,'#f6ebcb'],[.89,'#e2cfaa'],[.96,'#c8ad81'],[1,'#643b1f']].forEach(p=>ground.addColorStop(...p));
    c.fillStyle=ground;c.fillRect(-384,-384,768,768);
    for(let j=0;j<3400;j++){
      const a=rand()*TAU,r=384*rand()**.25;
      c.fillStyle='rgba(82,42,16,'+(.035+rand()*.13)+')';
      c.fillRect(r*Math.cos(a),r*Math.sin(a),rand()**4*6+.6,rand()*2.8+.6);
    }
    function ring(r,width,color){
      c.lineWidth=width;c.strokeStyle=color;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();
    }
    ring(348,3,'#47301c');ring(343,1.5,'#855938');ring(315,2,'#50311d');ring(214,1.5,'#90683e');
    c.textAlign='center';c.textBaseline='middle';
    for(let j=0;j<60;j++){
      c.save();c.rotate(TAU*j/60);
      const wide=j%5===0;
      c.fillStyle='#1f1915';c.fillRect(wide?-4:-2,-345,wide?8:4,wide?30:19);
      if(wide){
        c.fillStyle='#4a2d1d'; c.beginPath();c.arc(0,-307,4.5,0,TAU);c.fill();
      }
      c.restore();
      if(wide){
        const x=Math.sin(TAU*j/60), y=-Math.cos(TAU*j/60);
        c.font='bold 77px Georgia, "Times New Roman", serif';
        c.fillStyle='#211407';c.fillText(j/5||12,x*265,y*265+4);
        c.font='bold 23px Georgia,serif';c.fillStyle='#862e15';
        c.fillText(String(j||60).padStart(2,'0'),x*363,y*363+3);
      }
    }
    c.fillStyle='#48301e';c.font='italic 46px "Snell Roundhand","Apple Chancery",cursive';
    c.fillText('Rosenthal',0,-133);
    c.font='19px Georgia, serif';c.fillText('G L A S H Ü T T E',0,-87);
    c.font='18px Georgia,serif';c.fillText('1 7   R U B I N E',0,129);
    c.font='italic 21px Georgia,serif';c.fillText('Nº  18477',0,157);
    c.strokeStyle='#8c5a34';c.lineWidth=1.3;
    c.beginPath();c.moveTo(-54,99);c.lineTo(54,99);c.stroke();
    c.beginPath();c.moveTo(-34,-186);c.lineTo(34,-186);c.stroke();
  });
  const porcelain=metal(0xeee3ce,.04,.66,0xfff4db,{map:dial,emissiveMap:dial,emissiveIntensity:.67});
  add(watch,new T.CircleGeometry(.0755,96),porcelain);
  // 三层指针，蓝钢时分针与朱红大秒针。
  const blue=new T.MeshBasicMaterial({color:0x13222a,side:T.DoubleSide});
  const red=new T.MeshBasicMaterial({color:0xab2011,side:T.DoubleSide});
  function hand(name,length,width,z){
    const h=at(group(watch,name),0,0,z);
    const shape=new T.Shape();
    shape.moveTo(0,length);
    shape.lineTo(width*.48,length*.67);shape.lineTo(width*.13,.011);
    shape.lineTo(width*.22,-.011);shape.lineTo(0,-.014);
    shape.lineTo(-width*.22,-.011);shape.lineTo(-width*.13,.011);
    shape.lineTo(-width*.48,length*.67);shape.closePath();
    add(h,new T.ShapeGeometry(shape),blue);
    box(h,edge,0,length*.44,.00008,width*.1,length*.57,.00013);
    return h;
  }
  const hour=hand('hour',.044,.009,.00074);
  const minute=hand('minute',.061,.006,.00139);
  const second=at(group(watch,'second'),0,0,.00222);
  box(second,red,0,.0255,0,.00155,.084,.00021);
  hoop(second,red,0,-.019,0,.003,.00088,16);
  oval(watch,brass,0,0,.0028,.0048,.0048,.001);
  disc(watch,edge,0,0,.0038,.0027,.0004,22);
  // 弧面表镜只保留掠射反光，避免环境贴图遮蔽刻度。
  const glass=texture(256,256,(c,w,h)=>{
    const l=c.createLinearGradient(56,15,195,252);
    [[0,'#ddf4ff65'],[.22,'#cdeeff29'],[.23,'#cdeeff08'],[.75,'#ffffff00'],[.98,'#fff8ce25']].forEach(p=>l.addColorStop(...p));
    c.fillStyle=l;c.fillRect(0,0,w,h);
  });
  const crystal=add(watch,new T.CircleGeometry(.074,84),
    new T.MeshBasicMaterial({map:glass,transparent:true,depthWrite:false,toneMapped:false}),0,0,.0046);
  crystal.renderOrder=2;
  const updateWatch=window.watchMovement(watch);
  updateWatch(0);


  // 交叠链节。靠近表冠的第一节逐渐落到凳面。
  const path=new T.CatmullRomCurve3([
    [0,.018,0],[.071,.006,-.008],[.138,.006,.035],[.172,.006,.112],
    [.255,.006,.125],[.289,.006,.062],[.249,.006,.044],[.23,.006,.076],
    [.312,.006,.086],[.332,.006,.048]
  ].map(v=>new T.Vector3(...v)));
  const n=Math.round(path.getLength()/.014);
  const ground=new T.MeshBasicMaterial({color:0x170a05,transparent:true,opacity:.46,depthWrite:false});
  for(let j=0;j<n;j++){
    const t=j/n,p=path.getPointAt(t), tangent=path.getTangentAt(t);
    const a=hoop(chain,j%2?brass:gold,p.x,p.y,p.z,.006,.0014,12);
    a.scale.set(1.76,.84,1);
    a.rotation.set(j%2?.44:1.36,-Math.atan2(tangent.z,tangent.x),0,'YXZ');
    const shadow=add(chain,new T.CircleGeometry(.007,10),ground,p.x+.001,.0009,p.z+.002);
    shadow.scale.x=1.53;
    shadow.rotation.set(-PI/2,a.rotation.y,0,'YXZ');
  }
  const end=path.getPointAt(1);
  hoop(chain,edge,end.x,end.y,end.z,.009,.0024,24).rotation.x=PI/2;
  for(const g of [helmet,shell,watch,chain,hour,minute,second]) batch(g);
  return {helmet,watch,chain,push,updateSwing,updateWatch};
};

// 持表计时和翻看实物使用同一车厢时钟。
window.watchMovement=function(watch){
  const [hour,minute,second]=['hour','minute','second'].map(name=>watch.getObjectByName(name));
  return seconds=>{
    const t=seconds+10*3600+8*60;
    hour.rotation.z=-2*Math.PI*(t%43200)/43200;
    minute.rotation.z=-2*Math.PI*(t%3600)/3600;
    second.rotation.z=-2*Math.PI*(Math.floor(t)%60)/60;
  };
};

// 靴刺刀用独立的相机空间模型。刀尖朝前，握把是挥动的支点。
window.buildKnifeView=function buildKnifeView(camera){
  'use strict';
  const T=THREE,view=new T.Group(),knife=new T.Group();
  view.name='手持靴刺刀';view.visible=false;
  if(camera){camera.add(view);view.add(knife)}
  const metal=(color,roughness,metalness,options={})=>new T.MeshStandardMaterial({
    color,roughness,metalness,emissive:color,emissiveIntensity:.09,...options
  });
  const gold=metal(0xc4975d,.31,.62),patina=metal(0x755236,.53,.42),
    wood=metal(0x8e4a29,.53,.04),dark=metal(0x3a2416,.65,.08),
    skin=metal(0xc58b67,.81,0),nail=metal(0xdba783,.63,0),
    wool=metal(0x423830,.96,0),seam=metal(0x665445,.91,0);
  const sphere=new T.SphereGeometry(1,18,12),unit=new T.BoxGeometry();
  function add(g,m,x=0,y=0,z=0){
    const o=new T.Mesh(g,m);o.position.set(x,y,z);knife.add(o);return o;
  }
  function shape(g,m,x,y,z,w,h,d){
    const o=add(g,m,x,y,z);o.scale.set(w,h,d);return o;
  }
  function oval(m,...dims){return shape(sphere,m,...dims)}
  function pin(x,y,z,r){
    const p=add(new T.CylinderGeometry(r,r,.002,16),gold,x,y,z);
    p.rotation.x=Math.PI/2;
    shape(unit,dark,x,y,z+.0011,r*1.27,.0007,.0002).rotation.z=-.36;
  }
  // 刀身由分段截面生成，刃口、血槽和刀背各有自己的折面。
  const rows=[[.069,-.026,.024],[.085,-.026,.024],[.222,-.025,.024],
    [.248,-.021,.024],[.267,-.013,.022],[.287,.001,.017],[.298,.014,.0142]];
  const ridges=[[0,.0002],[.068,.0014],[.297,.0041],[.53,.0041],[.58,.0029],[.714,.0029],[.76,.0041],[.955,.0041],[1,.0032]];
  const xyz=[],uv=[],indices=[];
  for(const face of [1,-1]){
    for(const [y,l,r] of rows){
      for(const [u,d] of ridges){
        xyz.push(l+u*(r-l),y,d*face*Math.min(1,(r-l)/.04));
        uv.push(u,(y-.069)/.229);
        const k=xyz.length/3-1,n=ridges.length;
        if(y>.069&&u>0)indices.push(k-n-1,k-n,k,k-n-1,k,k-1);
      }
    }
  }
  const count=rows.length*ridges.length;
  for(let i=ridges.length*2-1;i<count;i+=ridges.length){
    const j=i-ridges.length;
    indices.push(j,i,i+count,j,i+count,j+count);
  }
  const bladeMesh=new T.BufferGeometry();
  bladeMesh.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  bladeMesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  bladeMesh.setIndex(indices);bladeMesh.computeVertexNormals();
  const sheet=document.createElement('canvas');sheet.width=192;sheet.height=768;
  const c=sheet.getContext('2d'),glint=c.createLinearGradient(0,0,192,0);
  for(const [x,color] of [[0,'#fff6e3'],[.06,'#fffffa'],[.07,'#afafa9'],[.298,'#d4d8d5'],[.30,'#767e82'],[.53,'#b5bbba'],[.58,'#42484d'],[.713,'#59626a'],[.76,'#e0ded1'],[.78,'#929797'],[.948,'#969c9a'],[.96,'#fef5e4'],[1,'#c4c0b2']])glint.addColorStop(x,color);
  c.fillStyle=glint;c.fillRect(0,0,192,768);
  let seed=178;
  function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  for(let i=0;i<1600;i++){
    c.fillStyle=i%2?'#f3e5d126':'#202a361f';
    c.fillRect(random()*192,random()*768,.45+random(),2+random()**4*104);
  }
  function snapshot(){
    const copy=document.createElement('canvas');copy.width=192;copy.height=768;
    copy.getContext('2d').drawImage(sheet,0,0);
    const tex=new T.CanvasTexture(copy);tex.colorSpace=T.SRGBColorSpace;return tex;
  }
  const clean=snapshot();
  for(let i=0;i<125;i++){
    const t=random(),x=16+random()*154,y=(i%4?737:262)-t*168;
    c.fillStyle=i%3?'#5e1711bb':'#862014b0';
    c.beginPath();c.ellipse(x,y,1+random()*21*(1-t),1+random()**3*80*(1-t),-.1,0,Math.PI*2);c.fill();
  }
  const red=snapshot();
  const blade=metal(0xffffff,.31,.47,{side:T.DoubleSide,map:clean,emissiveMap:clean,emissiveIntensity:.28});
  add(bladeMesh,blade);
  // 黄铜护手、木质握柄、铆钉与尾帽。
  const rim=new T.Shape();
  rim.moveTo(-.052,-.006);rim.lineTo(.054,-.006);rim.lineTo(.058,.005);
  rim.lineTo(-.044,.008);rim.lineTo(-.051,.013);rim.closePath();
  add(new T.ExtrudeGeometry(rim,{depth:.026,bevelSize:.002,bevelThickness:.002,bevelSegments:3}),gold,0,.059,-.013);
  shape(unit,patina,0,.055,.016,.096,.002,.001);
  for(const s of [-1,1])pin(s*.04,.061,.016,.003);
  shape(unit,dark,0,-.007,0,.037,.122,.024);
  shape(unit,wood,0,-.007,.011,.035,.119,.011);
  for(const y of [.042,-.055])pin(0,y,.017,.0042);
  shape(unit,patina,0,-.071,0,.046,.014,.032);
  shape(unit,gold,0,-.064,0,.044,.003,.033);
  // 在背包里翻看同一把刀时不带握刀的手。
  if(!camera)return {knife,setStained(on){blade.map=blade.emissiveMap=on?red:clean}};
  // 四指自掌心绕入，拇指压在食指第二节上。袖口随手腕转动。
  oval(skin,.021,-.023,-.014,.037,.056,.034);
  oval(skin,.024,-.065,-.011,.039,.057,.032).rotation.z=.23;
  for(let j=0;j<4;j++){
    const y=.024-j*.0225,r=.0127-j*.00068;
    oval(skin,-.021,y,-.003,r*1.2,r,.029);
    oval(skin,-.011,y,.022,.025-j*.0017,r,.012).rotation.z=.075;
    oval(skin,.012-j*.002,y+.002,.021,.014,r*.94,.011);
    oval(nail,.013-j*.002,y+.003,.031,.007,.005,.0017);
  }
  oval(skin,.032,-.004,.014,.022,.042,.018).rotation.z=.3;
  oval(skin,.016,.023,.037,.014,.03,.012).rotation.z=.91;
  oval(nail,.004,.0315,.047,.0072,.0102,.0026).rotation.z=.98;
  function cuff(m,y,r1,r2,h){
    const part=add(new T.CylinderGeometry(r1,r2,h,26),m,.03,y,-.012);
    part.rotation.z=.06;
  }
  cuff(wool,-.18,.049,.069,.211);
  cuff(seam,-.079,.051,.051,.006);
  cuff(dark,-.088,.051,.052,.012);
  cuff(wool,-.099,.053,.055,.019);
  // 合并手部、袖口和铆钉的相同几何体。
  for(const g of [sphere,unit]){
    const batches=new Map();
    for(const child of knife.children)if(child.geometry===g){
      if(!batches.has(child.material))batches.set(child.material,[]);
      batches.get(child.material).push(child);
    }
    for(const [m,parts] of batches){
      if(parts.length<2)continue;
      const inst=new T.InstancedMesh(g,m,parts.length);
      parts.forEach((o,i)=>{o.updateMatrix();inst.setMatrixAt(i,o.matrix);knife.remove(o)});
      knife.add(inst);
    }
  }
  let elapsed=1,step=0,bob=0;
  function swing(){if(elapsed>.31)elapsed=0}
  function update(dt,shown,stained,walking,reduced){
    view.visible=!!shown;
    if(!shown){elapsed=1;bob=0;return}
    blade.map=blade.emissiveMap=stained?red:clean;
    const a=camera.aspect,z=.073,h=Math.tan(camera.fov*Math.PI/360)*z;
    const tiny=Math.min(1,a/.95),tilt=Math.atan(Math.min(.92,.39*a));
    elapsed=Math.min(1,elapsed+dt);
    bob+=((walking?1:0)-bob)*(1-Math.exp(-10*dt));
    if(walking)step+=dt*9;
    const k=Math.min(1,elapsed/.39);
    const thrust=reduced?0:Math.sin(Math.PI*k)**2;
    const arc=reduced?0:Math.sin(2*Math.PI*k)*thrust;
    const sway=reduced?0:.013*bob*Math.sin(step);
    // 按画幅和视野换算相机空间尺寸，近墙时仍处于眼前。
    view.position.set(h*a*(.69-.19*thrust+.12*arc+sway),h*(-.78+.24*thrust+.12*arc+sway),-z);
    view.scale.setScalar(h*2.27*(.57+.43*tiny));
    knife.rotation.set(-.17-.39*thrust,.15+.26*arc,tilt+.72*thrust-.47*arc+sway,'ZXY');
  }
  return {update,swing};
};
