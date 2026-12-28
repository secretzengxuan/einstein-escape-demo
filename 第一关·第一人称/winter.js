// 第 10 节车窗。以米为单位，共用列车时钟。各景层只因距离不同而有视差。
(function () {
'use strict';
window.buildWinter = function buildWinter(scene, renderer, model) {
  const world = new THREE.Group();
  world.name = 'winter';
  scene.add(world);
  const floor = -1.55, drift = [], trees = [];
  let seed = 19401207;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const mix = (a,b,t) => a+(b-a)*t;
  const clamp = v => Math.max(0,Math.min(1,v));
  function paint(w,h,draw) {
    const el=document.createElement('canvas');
    el.width=w; el.height=h;
    draw(el.getContext('2d'),w,h);
    const texture=new THREE.CanvasTexture(el);
    texture.colorSpace=THREE.SRGBColorSpace;
    return texture;
  }
  function line(g,x,y,x2,y2,width,ink) {
    g.lineWidth=width;
    g.strokeStyle=ink;
    g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();
  }
  function plane(w,h,x,y,z,options,order=-80) {
    const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial(options));
    p.position.set(x,y,z);
    p.renderOrder=order;
    world.add(p);
    return p;
  }
  function panorama(map,width,height,distance,baseline,order,opacity=1) {
    map.wrapS=THREE.RepeatWrapping;
    map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
    const span=2240;
    map.repeat.x=span/width;
    drift.push({map,width});
    return plane(span,height,0,baseline+height/2,-distance,
      {map,transparent:true,depthWrite:false,opacity},order);
  }

  // 带周期的多尺度噪声，接缝两边的山脊、云和雪痕连续。
  const grain=Float32Array.from({length:256*256},rand);
  function noise(x,y,period=256) {
    const a=Math.floor(x),b=Math.floor(y);
    const l=(a&(period-1))&255, r=((a+1)&(period-1))&255;
    const t=(b&255)<<8, u=((b+1)&255)<<8;
    let fx=x-a, fy=y-b;
    fx=fx*fx*(3-2*fx); fy=fy*fy*(3-2*fy);
    return mix(mix(grain[t+l],grain[t+r],fx),mix(grain[u+l],grain[u+r],fx),fy);
  }

  // 天光覆盖近看时越过山顶的视角。远处云团与山峦相接。
  const dome=new THREE.Mesh(new THREE.SphereGeometry(1050,36,24),new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,
    vertexShader:'varying float y; void main(){y=position.y/1050.0;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    uniforms:{horizon:{value:new THREE.Vector3(.81,.87,.91)},zenith:{value:new THREE.Vector3(.35,.43,.52)}},
    fragmentShader:'uniform vec3 horizon,zenith; varying float y; void main(){gl_FragColor=vec4(mix(horizon,zenith,smoothstep(0.0,0.8,y)),1.0);}'
  }));
  dome.renderOrder=-100;
  world.add(dome);

  function mountains(g,w,h) {
    const img=g.createImageData(w,h), a=img.data;
    for(let y=0;y<h;y++) {
      const glow=clamp((y/h-.20)*2.3);
      for(let x=0;x<w;x++) {
        const u=x/w,v=y/h;
        const cloud=noise(u*8,v*7,8)*.48+noise(u*16,v*15,16)*.25+
          noise(u*32,v*30,32)*.15+noise(u*64,v*54,64)*.08+noise(u*128,v*99,128)*.04;
        const light=145+glow*73+(cloud-.42)*113+rand()*3;
        const k=(y*w+x)*4;
        a[k]=light-7+glow*10; a[k+1]=light+7; a[k+2]=light+20-glow*8;
        a[k+3]=255*clamp(v*6);
      }
    }
    // 由远到近逐行投影起伏的雪坡，背光面露出冷色岩石。
    const last=new Float32Array(w), row=new Float32Array(w);
    for(let range=0;range<2;range++) {
      last.fill(0);
      for(let d=0;d<=96;d++) {
        const z=d/96;
        for(let x=0;x<w;x++) {
          const u=x/w;
          const warp=noise(u*16,11+z*.8,16)*.012 + noise(u*64,z*2,64)*.004;
          let v=u+warp+z*.043, n=0;
          for(let j=0,f=8;j<6;j++,f*=2) {
            const r=noise(v*f,range*7.7+z*f*.103,f);
            n+=(1-Math.abs(2*r-1))*Math.pow(.47,j);
          }
          row[x]=h*(.78 - (.055+(range ? 0 : .085)+n*.158)*Math.pow(1-z,1.1));
        }
        for(let x=0;x<w;x++) {
          const y0=last[x]|0, y1=row[x]|0;
          const slope=(row[(x+1)%w]-row[(x+w-1)%w])*.5;
          const shade=clamp(.45+slope*.60+(row[x]-last[x]-.75)*.18);
          for(let y=y0;y<y1 && d>0;y++) {
            const k=(y*w+x)*4;
            const fog=clamp((y/h-.58)*5);
            const rock=clamp((Math.abs(slope)-.54)*1.1+z*.55+rand()*.35);
            const tone=mix(110+shade*104-rock*49,204,fog)+rand()*11;
            const blue=range ? 23 : 13;
            a[k]=mix(tone-blue,193,range ? .06 : .52);
            a[k+1]=mix(tone,205,range ? .06 : .52);
            a[k+2]=mix(tone+blue*.9,217,range ? .06 : .52);
            a[k+3]=255;
          }
        }
        last.set(row);
      }
    }
    g.putImageData(img,0,0);
  }
  // 视野正前方的山峦保持平直。余下两端绕到侧面，贴近窗户斜望也看不到贴图边。
  const alps=panorama(paint(2048,512,mountains),1112,228,395,-53,-75);
  const bend=new THREE.PlaneGeometry(2240,228,80);
  const pos=bend.attributes.position, radius=395;
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i), turn=Math.min(1.56,Math.max(0,Math.abs(x)-480)/radius);
    if(turn>0){
      pos.setX(i,Math.sign(x)*(480+radius*Math.sin(turn)));
      pos.setZ(i,radius*(1-Math.cos(turn)));
    }
  }
  alps.geometry.dispose();
  alps.geometry=bend;


  const meadow=paint(768,768,(g,w,h)=>{
    const image=g.createImageData(w,h), a=image.data;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++) {
      const u=i/w,v=j/h;
      const fold=noise(u*8,v*8,8);
      const snow=noise(u*16,64*v+fold*3,16);
      const y=187+fold*26+snow*23+rand()*7;
      const k=(j*w+i)*4;
      a[k]=y-11;a[k+1]=y;a[k+2]=y+12;a[k+3]=255;
    }
    g.putImageData(image,0,0);
    for(let j=0;j<75;j++) {
      const x=rand()*w,y=rand()*h;
      for (let i=0;i<10;i++){
        const u=x+rand()*65,v=y+rand()*10;
        line(g,u,v,u+rand()*34,v+rand(),1,rand()<.5?'#526d8522':'#ffffff38');
      }
    }
  });
  meadow.wrapS=meadow.wrapT=THREE.RepeatWrapping;
  meadow.repeat.set(2240/32,525/32);
  drift.push({map:meadow,width:32});
  const ground=plane(2240,525,0,floor,-262.5,{map:meadow});
  ground.rotation.x=-Math.PI/2;

  function forest(g,w,h) {
    const profile=x => h*(.64-.24*noise(x/w*8,4,8)-.13*noise(x/w*16,1,16));
    for(let row=0;row<3;row++) {
      const base=h*(.78+.088*row);
      for(let i=0;i<1100;i++) {
        const x=rand()*w;
        const high=profile(x)+row*29+rand()*43;
        const width=(base-high)*(.085+rand()*.09);
        const hue=(140-row*17+rand()*28)|0;
        const ink='rgb('+(hue-15)+','+hue+','+(hue+14)+')';
        g.fillStyle=ink;
        g.beginPath();
        g.moveTo(x,high);
        for(let s=1;s<=8;s++) g.lineTo(x-width*s/8*(.6+rand()*.5),mix(high,base,s/8));
        for(let s=8;s>=0;s--) g.lineTo(x+width*s/8*(.6+rand()*.5),mix(high,base,s/8));
        g.fill();
        for(let j=0;j<4;j++){
          const y=high+rand()*(base-high)*.9;
          line(g,x,y,x-width*rand()*.7,y+4,1,'rgba(229,238,242,.42)');
        }
      }
    }
    const mist=g.createLinearGradient(0,h*.54,0,h);
    mist.addColorStop(0,'rgba(192,208,221,0)');
    mist.addColorStop(1,'#c4d2dd');
    g.globalCompositeOperation='source-atop';g.fillStyle=mist;g.fillRect(0,0,w,h);
  }
  panorama(paint(1536,256,forest),396,28,166,floor,-65,.84);
  panorama(paint(1536,256,forest),316,15,95,floor,-62,.55);

  function willow(g,x,y,dx,dy,width,depth) {
    const X=x+dx,Y=y+dy;
    line(g,x,y,X,Y,width,'#525e68');
    if(depth===0) return;
    willow(g,X,Y,dx*.74+dy*(rand()-.5),dy*.65,width*.72,depth-1);
    willow(g,X,Y,dx*.22+dy*(rand()-.5)*1.7,dy*(.2+rand()*.64),width*.53,depth-1);
  }
  const scrub=paint(2048,256,(g,w,h)=>{
    g.lineCap='round';
    for(let i=0;i<25;i++) {
      const x=rand()*w, height=(.05+rand()*.51)*h;
      for(let j=0;j<3;j++) {
        willow(g,x,h,rand()*height*.3-height*.15,-height*.45,2,6);
      }
    }
  });
  panorama(scrub,254,11,77,floor,-60,.48);

  // 草根与雪垄。近处细节越小，越需要避免高对比度的闪烁。
  function bank(g,w,h){
    for(let i=0;i<35;i++) {
      const x=rand()*w, y=h-12-rand()*15;
      const high=6+rand()*rand()*70;
      for(let j=0;j<15;j++) {
        const px=x+rand()*24-12, py=y+rand()*4;
        const tip=px+(rand()-.35)*high*.58;
        const top=py-rand()*high;
        line(g,px,py,tip,top,rand()*1.2+.6,'#72675b');
        line(g,tip,top,tip+1.5,top-4,2.6,'#88847c');
      }
      line(g,x-17,y,x+24,y,7,'#dce2e9');
    }
  }
  panorama(paint(1536,128,bank),44,1.4,21,floor-.1,-48,.51);
  panorama(paint(1536,128,bank),59,1.2,16,floor-.1,-45,.35);
  // 风吹起的薄雪遮住远处树根，松树近景仍保持深色，便于计时。
  const spindrift=paint(768,96,(g,w,h)=>{
    for(let j=0;j<180;j++){
      const x=w*rand(),y=h*(.5+.52*rand()),r=30+90*rand();
      for(const left of [x,x-w,x+w]){
        g.save();
        g.translate(left,y);g.scale(1,.22);
        const patch=g.createRadialGradient(0,0,0,0,0,r);
        patch.addColorStop(0,'rgba(228,237,244,.13)');patch.addColorStop(1,'rgba(216,228,239,0)');
        g.fillStyle=patch;g.fillRect(-r,-r,2*r,2*r);g.restore();
      }
    }
  });
  panorama(spindrift,89,8,53,floor-.03,-59,.75);
  panorama(paint(1536,128,bank),68,.92,12.5,floor-.08,-42,.43);

  // 一棵独立的计时黑松。松枝末端分叉、枝上积雪、树干轮廓和投影分层绘制。
  function pine(g,w,h) {
    g.lineCap='round';
    const mid=w/2;
    const bark=g.createLinearGradient(mid-22,0,mid+22,0);
    bark.addColorStop(0,'#62584c'); bark.addColorStop(.3,'#413932');
    bark.addColorStop(.65,'#292a2b'); bark.addColorStop(1,'#232731');
    g.fillStyle=bark;
    g.beginPath();g.moveTo(mid,0);
    for(let j=0;j<=100;j++)g.lineTo(mid-(3+16*j/100+rand()*3),j/100*h);
    for(let j=100;j>=0;j--)g.lineTo(mid+(3+16*j/100+rand()*3),j/100*h);
    g.fill();
    for(let j=0;j<780;j++){
      const y=rand()*h, x=mid+(rand()-.5)*(4+34*y/h);
      line(g,x,y,x+rand()*3-1.5,y+rand()*17,rand()*2,rand()>.5?'rgba(220,210,190,.16)':'rgba(0,0,0,.3)');
    }

    function tuft(x,y,r,lit,layer) {
      const len=r*(.65+rand()*.55);
      const ink=layer<0?'#36424a':(rand()<.45?'#1f3037':'#2c3c41');
      const snow=layer<0?'#9fadb8':(rand()<.55?'#c9d5df':'#adbdcb');
      for(let j=0;j<7;j++) {
        const dx=(rand()-.5)*r*1.4, dy=rand()*len;
        line(g,x,y,x+dx,y+dy,r*.25,ink);
        line(g,x+dx*.4,y+dy*.7,x+dx,y+dy+rand()*6,r*.07,ink);
      }
      if(lit){
        line(g,x-r*.59,y,x+r*.45,y+1,r*.47,snow);
        line(g,x-r*.44,y-r*.20,x+r*.28,y-r*.12,r*.22,'#e1ecf3');
      }
    }


    for(let layer=-1;layer<=1;layer++) {
      for(let j=0;j<38;j++){
        const p=j/38;
        const y=(p*.68+.01+rand()*.017)*h;
        const radius=w*(.055+.42*Math.pow(p,.68))*(.68+rand()*.29);
        const downward=(.064+rand()*.14)*radius;
        const direction=rand()>.5?1:-1;
        const span=radius*(layer===0?1:layer===1 ? .56 : .8)*direction;
        const yAt=t=>y+downward*t+Math.sin(t*2.6)*radius*.11;
        const xAt=t=>mid+t*span;
        const path=(j===0 ? .25 : 1);
        for(let k=0;k<12;k++) {
          const t=k/12;
          line(g,xAt(t),yAt(t),xAt(t+1/12),yAt(t+1/12),(1-t*.75)*(7+p*4),'#343738');
        }
        for(let k=0;k<52;k++){
          const t=rand(),x=xAt(t),y0=yAt(t);
          const dx=direction*radius*(1-t)*.21*rand();
          const dy=(rand()-.4)*radius*.23;
          line(g,x,y0,x+dx,y0+dy,2,'#3b4747');
          tuft(x+dx,y0+dy,(9+rand()*17)*(path*.8+p*.5),rand()>.44,layer);
        }
      }
    }
    for(let j=0;j<72;j++){
      const length=3+rand()*17,dx=length*(rand()-.45);
      line(g,mid+dx,h-7,mid+dx*2,h,2,'#e1eaf2');
    }
  }
  const firMap=paint(512,1024,pine);
  const shadow=paint(256,64,(g,w,h)=>{
    const gt=g.createRadialGradient(128,32,0,128,32,128);
    gt.addColorStop(0,'#44576cc8');
    gt.addColorStop(.3,'#53637e55');
    gt.addColorStop(1,'#42547000');
    g.scale(1,.25);g.translate(0,96);g.fillStyle=gt;
    g.fillRect(0,-96,w,h*4);
  });
  // 30 m 从观察点量起。车厢对面是玻璃，窗平面在 z=0。
  const distance=model.treeDistance;
  const spacing=model.speed*model.period, z=model.width-distance;
  const firMat={map:firMap,transparent:true,depthWrite:false,alphaTest:.012};
  const treeCount=7, cycle=treeCount*spacing;
  for(let i=0;i<treeCount;i++){
    const fir=plane(6.05,12.1,0,floor+6.05,z,firMat,-55);
    fir.name='timing-pine-'+i;
    fir.userData.timingTree=true;
    if(i%2) fir.scale.x=-1;
    const contact=plane(6,2.2,0,floor+.014,z,{map:shadow,transparent:true,depthWrite:false},-56);
    contact.rotation.x=-Math.PI/2;
    trees.push({fir,contact});
  }
  // 近景雪幕在真实坐标中穿过视野。适度拉长颗粒，远处淡化。
  const count=11400, dots=new Float32Array(count*3);
  for(let i=0;i<dots.length;i++)dots[i]=rand();
  const flurry=new THREE.BufferGeometry();
  flurry.setAttribute('position',new THREE.BufferAttribute(dots,3));
  const skyTime={value:0}, distanceTime={value:0}, scale={value:1};
  const snow=new THREE.Points(flurry,new THREE.ShaderMaterial({
    transparent:true, depthWrite:false,
    uniforms:{travel:skyTime,rail:distanceTime,scale,speed:{value:model.speed}},
    vertexShader:`
    uniform float travel, rail, scale, speed;
    varying float alpha, blur;
    void main(){
      float a=position.z;
      float seed=fract(position.x*121.37);
      float wind=0.8*sin(1.7*travel+position.y*5.);
      float dx=mod(100.*position.x-speed*rail+wind,100.)-50.;
      float dy=mod(16.*position.y-travel*(1.2+seed),16.)-4.;
      vec3 p=vec3(dx,dy,-.35-33.*a);
      vec4 view=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*view;
      float r=scale*(.036+seed*.094)/max(.2,-view.z);
      gl_PointSize=clamp(r,1.1,14.);
      alpha=(.77+seed*.22)*smoothstep(0.,1.2,r);
      blur=smoothstep(4.,14.,r);
    }`,
    fragmentShader:`
    varying float alpha, blur;
    void main(){
      vec2 p=gl_PointCoord*2.-1.;
      float d=length(vec2(p.x*.92,(p.y+p.x*.18)*1.6));
      float f=1.-smoothstep(.18-.16*blur,1.,d);
      gl_FragColor=vec4(1.,1.,1.,alpha*f*(1.-.37*blur));
    }`
  }));
  snow.renderOrder=-18;
  snow.frustumCulled=false;
  world.add(snow);
  let seconds=0;
  function updateWinter(timeSeconds,dt,reduceMotion,snowSeconds=timeSeconds) {
    // t=0 时一棵树干恰在右框，6s 后同一树干恰在左框。绝对时间避免帧率累积误差。
    for(let i=0;i<trees.length;i++) {
      const x=distance+i*spacing-model.speed*timeSeconds;
      trees[i].fir.position.x=trees[i].contact.position.x=x-cycle*Math.floor(x/cycle+.5);
    }
    snow.visible=!reduceMotion;
    if(!reduceMotion) seconds=timeSeconds;
    skyTime.value=snowSeconds%10000;
    distanceTime.value=seconds%10000;
    scale.value=renderer.domElement.height*.85;
    for(const band of drift) band.map.offset.x=(model.speed*seconds/band.width)%1;
  }
  updateWinter(0,0,false);
  // 入夜时只改变光色，视差、风雪和列车速度始终共用一个时钟。
  updateWinter.night=()=>{
    for(const object of world.children){
      if(object.material?.color)object.material.color.setRGB(.095,.185,.32);
    }
    dome.material.uniforms.horizon.value.set(.22,.32,.48);
    dome.material.uniforms.zenith.value.set(.04,.08,.15);
  };
  return updateWinter;
};
})();
