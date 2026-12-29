// 无灯广场 · 背包里的机械组合与滑座上的光路调节。
window.createOptics=function(api){
'use strict';
const {$,head,showPanel,sound,bag,fresh,inventory,detail,icon,item,itemType,updateMarker,s,light,knowledge}=api;
const low='kerosene_lamp_low',fuel='discarded_kerosene_lamp',full='kerosene_lamp_full';
const rail='brass_focus_rail',cup='headlamp_reflector',mount='optical_component';
const withRail='rail_kerosene_lamp',withCup='reflector_kerosene_lamp';
const lamp='optical_kerosene_lamp',adjustable='adjustable_kerosene_lamp';
const recipes=[
 [[low,fuel],full],
 [[rail,cup],mount],[[full,rail],withRail],[[full,cup],withCup],
 [[full,mount],lamp],[[withCup,rail],lamp],[[withRail,cup],lamp],[[full,rail,cup],lamp]
];
const pairs={convex:['convex_lens','reading_frame'],concave:['concave_lens','myopia_frame']};
const name=id=>item(id)[0];
const button=(id,text,kind='')=>'<button type="button" id="'+id+'" class="action '+kind+'">'+text+'</button>';
const on=(id,fn)=>{$('#'+id).onclick=fn};
const back=()=>inventory();
function remove(id){bag.delete(id);fresh.delete(id)}
function grant(id){bag.add(id);fresh.add(id)}
function craft(){
 const tools=[...bag].filter(id=>itemType(id)==='工具类');
 const choice=new Set();
 const columns=innerWidth<530?3:innerWidth<715?4:5;
 const count=columns===3?9:columns*2,pages=Math.max(1,Math.ceil(tools.length/count));
 let page=0;
 const pager=pages>1?'<div class="bag-pager"><button id="craftPrev" aria-label="上一页">‹</button><span></span><button id="craftNext" aria-label="下一页">›</button></div>':'';
 showPanel('supply pack workshop',head('WERKBANK　 /　 04','合成')+pager+
   '<div id="workGrid" class="bag-grid" style="--cols:'+columns+'"></div>'+
   '<output id="workNote" aria-live="polite"></output><div class="work-actions">'+
   button('craftBack','返回背包')+button('craftClear','清空选择')+button('craftCombine','合成','primary')+'</div>');
 const grid=$('#workGrid'),note=$('#workNote');
 function refresh(){
   note.classList.remove('risk');
   note.textContent=choice.size?[...choice].map(name).join(' ＋ '):'尚未选择物品';
   $('#craftClear').disabled=!choice.size;
 }
 function render(){
   if(pager){
     $('#craftPrev').disabled=page===0;$('#craftNext').disabled=page===pages-1;
     $('.workshop .bag-pager span').textContent='第 '+(page+1)+' / '+pages+' 页';
   }
   const current=tools.slice(page*count,(page+1)*count);
   grid.innerHTML=current.map(id=>{
     const label=api.compact?.[id]||name(id).replace('眼镜镜架','镜架').replace('（煤油','（油');
     return button('craft-'+id,icon(id)+'<span>'+label+'</span>'+(fresh.has(id)?'<em>新</em>':''),'slot');
   }).join('')+'<div class="vacant" aria-hidden="true"></div>'.repeat(count-current.length);
   for(const id of current){
     const tile=$('#craft-'+id);
     tile.title=name(id)+'　'+item(id)[1];
     tile.setAttribute('aria-label',name(id));
     tile.setAttribute('aria-pressed',choice.has(id));
     tile.onclick=()=>{
       if(!choice.delete(id))choice.add(id);
       tile.setAttribute('aria-pressed',choice.has(id));
       sound.cue('click');refresh();
     };
   }
   refresh();
 }
 function turn(delta){
   page+=delta;render();
   const which=delta>0?'craftNext':'craftPrev';
   ($('#'+which).disabled?$('#craft-'+tools[page*count]):$('#'+which)).focus({preventScroll:true});
 }
 if(pager){on('craftNext',()=>turn(1));on('craftPrev',()=>turn(-1))}
 on('craftBack',back);
 on('craftClear',()=>{choice.clear();render()});
 function failed(reason){
   note.textContent=reason;note.classList.add('risk');sound.cue('error');
 }
 on('craftCombine',()=>{
   if(Object.values(pairs).some(([lens])=>choice.has(lens)))return failed('镜片边缘已经受力了。再压下去会裂，我把它收了回来。');
   if(choice.size<2)return failed('我还没选够能放在一起的东西。');
   // 必须整组相符。即使多选的一件正好是别的配件，也不拆分或部分消耗。
   const match=recipes.find(([ids])=>ids.length===choice.size&&ids.every(id=>choice.has(id)&&bag.has(id)));
   if(!match)return failed('我试了试，没有合成出新的东西。');
   const [ids,product]=match;
   ids.forEach(remove);grant(product);updateMarker();
   if(api.lamp(product))api.bindLamp(product);
   sound.cue('metal');
   showPanel('supply workshop-result',head('WERKBANK　 /　 合成成功','获得了「'+name(product)+'」')+
     '<div class="work-object">'+icon(product)+'<p>'+item(product)[1]+'</p></div>'+
     '<div class="work-actions">'+button('craftBack','返回背包')+button('craftMore','继续合成')+button('craftProduct','查看物品','primary')+'</div>');
   on('craftBack',back);on('craftMore',craft);
   on('craftProduct',()=>{fresh.delete(product);updateMarker();detail(product)});
 });
 render();
}

// 近轴示意。追踪灯焰中心发出的几条光线，镜后斜率为入射斜率减去镜上高度除以焦距。
// 示意图省略反光碗的次级光线。第 3 档时灯焰的像落在观察面，越过它后光线先交叉再散开。
function bench(lens,step){
 const x0=80,y=80,D=460,u=68+step*31,x=x0+u,wall=x0+D;
 const f=lens==='convex'?161*(D-161)/D:lens==='concave'?-119:Infinity;
 const slope=.184,h=u*slope,end=h+(slope-h/f)*(D-u);
 const cone=sign=>'M'+x0+' '+y+' L'+x+' '+(y+sign*h)+' L'+wall+' '+(y+sign*end);
 const beam=cone(1)+' L'+wall+' '+(y-end)+' L'+x+' '+(y-h)+' Z';
 const glass=lens==='convex'?'M0 -44 Q-23 0 0 44 Q23 0 0 -44Z':'M-12 -44 Q4 0 -12 44 H12 Q-4 0 12 -44Z';
 const ticks=Array.from({length:33},(_,i)=>'M'+(117+7.75*i)+' 143v'+(i%4===0?7:3)).join('');
 const label=lens?name(pairs[lens][0]):'空滑座';
 const drawing='<svg class="lamp-plate" viewBox="0 0 576 172" role="img" aria-label="灯焰、'+label+'和墙面之间的光路示意">'+
  '<defs>'+
   '<pattern id="lamp-grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M0 24V0H24" fill="none" stroke="#a77a49" stroke-opacity=".15"/></pattern>'+
   '<linearGradient id="bench-metal" x2="0" y2="1"><stop stop-color="#f6d694"/><stop offset=".38" stop-color="#ba8953"/><stop offset="1" stop-color="#4d301c"/></linearGradient>'+
   '<linearGradient id="bench-glass"><stop stop-color="#c3eef8"/><stop offset=".4" stop-color="#6a908c"/><stop offset="1" stop-color="#b0d7dd"/></linearGradient>'+
   '<radialGradient id="lamp-fire"><stop stop-color="#fff2ce"/><stop offset=".18" stop-color="#ffbf4c" stop-opacity=".68"/><stop offset="1" stop-color="#f38626" stop-opacity="0"/></radialGradient>'+
  '</defs><rect width="576" height="172" fill="url(#lamp-grid)"/>'+
  '<path d="M16 80H555" stroke="#ceaf78" stroke-dasharray="6 5" opacity=".45"/>'+
  '<path d="M42 116V140H373V149H34V116Z M43 110H111L118 123V139H38V123Z" fill="url(#bench-metal)" stroke="#946136"/>'+
  '<path d="'+ticks+'" stroke="#332215"/>'+
  '<path d="M62 31Q-2 80 62 129L68 121Q15 80 68 39Z" fill="url(#bench-metal)" stroke="#f2d28b"/>'+
  '<path d="M69 110V103H91V110 M80 104V90" stroke="#dca55b" fill="none" stroke-width="5"/>'+
  '<circle cx="80" cy="80" r="53" fill="url(#lamp-fire)"/>'+
  '<path d="M79 58C81 69 61 84 80 93C95 84 81 66 79 58" fill="#fff0ae"/>'+
  '<path d="'+beam+'" fill="#ffbc52" fill-opacity=".12"/>'+
  [-1,-.5,0,.5,1].map(sign=>'<path d="'+cone(sign)+'" stroke="#ffcf71" opacity="'+(sign===0?.55:.83)+'" stroke-width="1.5" fill="none"/>').join('')+
  '<path d="M540 6V154" stroke="#ab8762" stroke-width="5"/>'+
  '<ellipse cx="540" cy="80" rx="'+Math.min(27,8+Math.abs(end)/2)+'" ry="'+Math.min(150,10+Math.abs(end))+'" fill="url(#lamp-fire)"/>'+
  '<g transform="translate('+x+' 80)"><path d="M-4 39V56H-16V68H16V56H4V39Z" fill="url(#bench-metal)" stroke="#d3ac79"/>'+
  (lens?'<path d="'+glass+'" fill="url(#bench-glass)" fill-opacity=".7" stroke="#c7f2ff" stroke-width="1.6"/>':'<path d="M0 -44V40" stroke="#cbb593" stroke-dasharray="4 3"/>')+
  '<circle cy="62" r="3" fill="#20150c"/></g></svg>';
 return drawing.replace(/(id="|url\(#)(lamp-|bench-)/g,'$1rig-'+(lens||'open')+'-'+step+'-$2');
}
const observations={
 convex:['亮斑很宽，边缘松散。','亮斑收窄了一点，中心亮了起来。','亮斑渐渐收紧，砖缝还有一层虚影。','<b>到焦点了。</b>我看清了墙脚细细的砖缝。','光线交叉后又散开了，砖缝重新模糊起来。'],
 concave:['灯焰周围散着一圈光。','光向外散开，边缘开始发虚。','光铺得宽了，远处仍然发灰。','更大的一片地面泛起微光。','光散得很开，远处的轮廓融进了黑暗。']
};
function tune(){
 if(!bag.has(lamp)&&!bag.has(adjustable))return;
 let selected=false;
 const canFit=kind=>kind===s.lens||pairs[kind].every(id=>bag.has(id));
 const lampId=()=>s.lens?adjustable:lamp;
 function render(picking=false,notice=''){
   const choices=Object.keys(pairs).filter(canFit);
   const seeing=s.lens?observations[s.lens][s.step]:'滑座中央空着。灯焰的光越过导轨，散在前方。';
   const label=s.lens?name(pairs[s.lens][0]):'';
   const option=kind=>button('lens-'+kind,icon(pairs[kind][0])+name(pairs[kind][0])+(s.lens===kind?' · 已装':''),'fit-lens');
   const controls=picking?
     (choices.length?choices.map(option).join(''):'<p>我在背包里找不到能放进滑座的镜片。</p>')+button('lensBack','返回探灯'):
     button('pickLens','选择透镜')+
      (selected?button('lensNear','镜片向灯焰靠近')+button('lensFar','镜片向灯焰拉远'):'')+
      button('useLamp','使用探灯','primary');
   showPanel('supply lamplight',head('OPTIK　 /　 '+(picking?'背包':'光路'),picking?'选择透镜':name(lampId()))+
     '<section class="lamp-rig"><div>'+bench(s.lens,s.step)+
     '<p class="lamp-readout" role="status">'+(label?'<strong>'+label+'</strong>':'')+seeing+
      (notice?'<small>'+notice+'</small>':'')+'</p></div><div class="lamp-knobs">'+controls+'</div></section>');
   if(picking){
     for(const kind of choices)on('lens-'+kind,()=>install(kind));
     on('lensBack',()=>render());
   }else{
     on('pickLens',()=>render(true));
     on('useLamp',()=>light(lampId()));
     if(selected){
       $('#lensNear').disabled=s.step<=0;$('#lensFar').disabled=s.step>=4;
       on('lensNear',()=>adjust(-1));on('lensFar',()=>adjust(1));
     }
   }
 }
 function install(kind){
   if(!canFit(kind))return;
   selected=true;
   let notice='';
   if(s.lens!==kind){
     if(s.lens){
       const previous=pairs[s.lens];
       previous.forEach(grant);
       notice=previous.map(id=>'收回了「'+name(id)+'」').join('　');
     }else{
       remove(lamp);grant(adjustable);
       api.bindLamp(adjustable);
       notice='获得了「'+name(adjustable)+'」';
     }
     pairs[kind].forEach(remove);updateMarker();
     s.lens=kind;s.step=kind==='convex'?1:2;
     if(s.lit===adjustable&&api.outside())s.lastLens=kind;
     if(!knowledge[kind+'Light']){
       knowledge[kind+'Light']=true;
       $('#journal i').hidden=false;
       notice+='　获得了「'+name(pairs[kind][0])+'与光线」知识';
     }
     sound.cue('glass');
   }
   render(false,notice);
 }
 function adjust(delta){
   const step=s.step+delta;
   if(step<0||step>4)return;
   s.step=step;
   sound.cue('click');
   const first=s.lens==='convex'&&step===3&&!knowledge.focus;
   if(first){knowledge.focus=true;$('#journal i').hidden=false}
   render(false,first?'获得了「焦点与调焦」知识':'');
   const again=delta<0?'#lensNear':'#lensFar';
   ($(again).disabled?$('#useLamp'):$(again)).focus({preventScroll:true});
 }
 render();
}
// 相同入射方向，逐段按局部法线反射。
function reflections(){
 const flat=[0,0,0],rough=[-.22,.09,-.04];
 const panel=(offset,tilts,label)=>{
   const lines=tilts.map((tilt,i)=>{
     const x=45+i*36,y=90,dy=18*Math.tan(tilt);
     const out=.36+2*tilt;
     return '<path d="M'+(x-18)+' '+(y-dy)+'l36 '+2*dy+'" stroke="#ba9a68" stroke-width="3"/>'+
       '<path d="M'+(x-21)+' 34L'+x+' '+y+'L'+(x+55*Math.sin(out))+' '+(y-55*Math.cos(out))+'" stroke="#f0c06c" stroke-width="1.5" marker-mid="url(#mirror-arrow)" marker-end="url(#mirror-arrow)"/>';
   });
   return '<g transform="translate('+offset+' 0)">'+lines.join('')+'<text x="82" y="118" text-anchor="middle" fill="#d7b687" font-size="14">'+label+'</text></g>';
 };
 return '<svg class="lamp-plate" role="img" aria-label="平行光线在光滑平面上反射后仍然平行，在粗糙表面上则向各处反射" viewBox="0 0 336 134" fill="none">'+
 '<defs><marker id="mirror-arrow" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path d="M0 0L5 2.5L0 5Z" fill="#f0c06c"/></marker></defs>'+
 panel(0,flat,'镜面反射')+panel(166,rough,'漫反射')+'</svg>';
}
function notes(){
 if(!s.taken.has(cup))return '';
 const section=(title,body)=>'<details><summary>'+title+'</summary>'+body+'</details>';
 let html=knowledge.convex||knowledge.concave?'':'<div class="smalltitle">光　学</div>';
 html+=section('镜面反射与漫反射',reflections()+
  '<p>平行光照在平整光滑的金属面上，反射光仍沿同一方向前进。粗糙表面的各处朝向不同，反射光就散向各处。每一处的反射角仍等于入射角。</p>'+
  '<p>我转动手里的反光碗。亮斑沿着内壁滑过去。每一小块金属都像一面小镜子，弯曲的碗壁能把散向后方的光引回前面。</p>');
 if(s.taken.has(rail))html+=section('定向照明的光路',
   '<p>灯芯吸足煤油，灯焰才会稳定。弯曲的亮面放在灯焰后方，可以把原本向后散去的光引向前方。</p>'+
   '<p>一根直轨能让镜片沿光轴移动，改变它和灯焰之间的距离。镜片的形状与位置都影响照亮的范围。</p>'+
   '<p>反光碗和透镜都不会制造光。同样多的光落在越小的面积上，那里的平均照度就越高。</p>');
 if(knowledge.convexLight)html+=section('凸透镜与光线',bench('convex',1)+
  '<p>镜片使光束会聚。灯焰离镜片的距离变化，墙上亮斑的大小和清晰度也会变化。</p>');
 if(knowledge.concaveLight)html+=section('凹透镜与光线',bench('concave',2)+
  '<p>镜片让光束向外发散。同一份光铺得越开，单位面积接收到的光越少。</p>');
 if(knowledge.focus)html+=section('焦点与调焦',bench('convex',3)+
  '<p>平行于主光轴的光通过凸透镜后，在主光轴上的会聚点叫作焦点。</p>'+
  '<p>灯焰离镜片很近，发出的光向外散开。移动镜片，灯焰成像的位置也会改变。我说「到焦点了」，是指墙面上的光斑最小、轮廓最清晰。再移一点，亮斑又散开了。</p>');
 return html;
}
return {craft,tune,notes};
};
