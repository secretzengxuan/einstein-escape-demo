// 第九节起共享背包。车外沿用同一组物品、已读标记和武器格。
window.createSleeper=function(api){
'use strict';
const {$,sound,head,showPanel,closePanel,speak,toast,plateHTML,openLock,discovery,knowledge,seconds,isTouch,resumeMouse,study}=api;
const atlas='../scenes/ui-essentials.webp?v=11d174fd8e93cfb5';
const optics='../scenes/ui-optics.webp?v=ab03cf1d3dcae8e7';
const capture='../scenes/capture-buzzer.webp?v=f8c8d6127ef2831f';
const drawing='../circuit_diagram_v3.svg?v=690fe7c7cba15022';
const code='4271';
const pins=['A','B','C','D'];
const m=Object.freeze({supplyV:12,ratedV:3,suppressorOhm:6,buzzerOhm:12,fixedOhm:6,rho:1e-5,area:1e-8,maxLengthCm:3});
// 门开时继电器吸合。D 独立驱动线圈。A 在干路，B 与抑制器串联，C 与蜂鸣器串联。
function measure(pos,cm){
 const resistance=m.rho*(cm/100)/m.area;
 const main=pos==='A'?resistance:0;
 const lower=m.suppressorOhm+(pos==='B'?resistance:0);
 const upper=m.buzzerOhm+m.fixedOhm+(pos==='C'?resistance:0);
 const parallel=lower*upper/(lower+upper);
 const voltage=m.supplyV*parallel/(main+parallel)*m.suppressorOhm/lower;
 return {resistance,voltage};
}
const state={};
const fresh=new Set(),bag=new Set();
const isWeapon=id=>id==='knife'||field?.lamp(id);
const coatItems=['knife','pencil','memo'];
const drawers=[['reading_glasses','myopia_glasses'],['military_transfer_file']];
const parts={reading_glasses:['convex_lens','reading_frame'],myopia_glasses:['concave_lens','myopia_frame']};
const opticsItems={
 reading_glasses:['老花镜','镜架略有变形。镜片没有裂痕，中央比边缘厚。',0,'👓'],
 myopia_glasses:['近视眼镜','细金属镜架保存完好。镜片中央比边缘薄。',1,'👓'],
 convex_lens:['凸透镜','从老花镜上拆下的镜片，中间比边缘厚。',2,'🔍'],
 concave_lens:['凹透镜','从近视眼镜上拆下的镜片，中间比边缘薄。',3,'🔎'],
 reading_frame:['老花镜镜架','拆去镜片的细金属镜架。鼻梁处的卡口还很牢。',4,'👓'],
 myopia_frame:['近视眼镜镜架','拆去镜片的细金属镜架。鼻梁处的卡口还很牢。',5,'👓']
};
let clockTimer,eight=null,field=null,bagPage=0,circuitPage=0;
function reset(){
 eight=null;bagPage=circuitPage=0;
 Object.assign(state,{dead:false,coatOpen:false,pocketOpen:false,taken:new Set(),keyTaken:false,stained:false,coatEmpty:false,buzzerOpen:false,circuitOpen:false,
   alarm:false,position:'',resistance:0,length:0,plate:false,read:false,departure:null,
   bootsStraight:false,covered:false,flowerPage:0,flowerHeld:false,petalLost:false,
   slots:Array(4).fill(''),weapon:''});
 fresh.clear();bag.clear();bag.add('watch');
 updateTouchWeapon();
 updateMarker();
}
function updateMarker(){$('#bag i').hidden=!fresh.size}
function hasKnife(){return bag.has('knife')}
function bindEight(scene){
 eight=scene;
 eight.state.drawerTaken=state.taken;
 syncDrawers();
 // 进第八节才请求光学物品图。资源不可用时仍显示相应图标。
 if(document.documentElement.classList.contains('has-optics'))return;
 const img=new Image();
 img.onload=()=>{
   document.documentElement.style.setProperty('--optics','url("'+optics+'")');
   document.documentElement.classList.add('has-optics');
 };
 img.src=optics;
}
function updateTouchWeapon(){
 if(isTouch)$('#useWeapon').innerHTML=icon('knife')+'用刀';
}
function preload(){
 const portrait=new Image();
 portrait.onload=()=>document.documentElement.style.setProperty('--portraits','url("'+portrait.src+'")');
 portrait.src='../scenes/ui-portraits.webp?v=4fdffbf575cac889';
 // 车厢开启前不取图。弱网时保留图标和文字，电路图另备一份接线说明。
 for(const url of [atlas,drawing,capture]){
   const img=new Image();
   if(url===atlas)img.onload=()=>{
     document.documentElement.style.setProperty('--items','url("'+atlas+'")');
     document.documentElement.classList.add('has-items');
   };
   img.src=url;
 }
}
function item(id){
 const {dead,stained}=state;
 switch(id){
 case 'watch':return ['镀金怀表','我从第十节车厢带来的怀表。表背有几道浅浅的划痕。',0,'⌚'];
 case 'military_transfer_file':return ['押运交接文件','牛皮纸袋的封口松了。目的地的印章上涂满黑墨。',6,'📁'];
 case 'memo':return ['德军中士备忘录',state.flowerHeld?'一本磨损的随身笔记。我手里还捧着那枝干花。':'一本磨损的随身笔记，纸页间夹着一枝干花。封皮内侧贴着一张剪报。',1,'📓'];
 case 'pencil':return ['半截铅笔','木杆上有两排浅浅的齿痕。黑色的 HB 铅芯只剩三厘米左右。',2,'✏️'];
 case 'graphite':return ['石墨棒','我剥去了木壳。里面藏着一截细细的石墨，长约 '+m.maxLengthCm+' cm。',3,'✎'];
 case 'key':return (state.keyTaken?stained:dead)?
   ['沾血的钥匙','一把黄铜钥匙，柄上的细麻绳被血浸红了一小截。',5,'🔑']:
   ['黄铜钥匙','齿形简单，柄上缠着一圈细麻绳。',4,'🔑'];
 case 'knife':return dead?['沾血的刺刀','我擦过刀刃。护手和刃槽里还留着暗红的血。']:
   ['德军靴刺刀','我掀开一角旧布。刀刃很薄，木柄上还留着体温。'];
 default:return opticsItems[id]||field?.items[id];
 }
}
function icon(id){
 if(id==='knife')return '<svg class="relic" viewBox="0 0 100 100" aria-hidden="true"><use href="#boot-knife"/>'+(state.dead?'<use href="#boot-knife-stain"/>':'')+'</svg>';
 const [,,i,fallback,sheet]=item(id);
 return '<span class="relic '+(sheet||(opticsItems[id]?'optics':'atlas'))+'" aria-hidden="true" style="background-position:'+i%3*50+'% '+Math.floor(i/3)*50+'%"><span>'+fallback+'</span></span>';
}
const button=(id,text,kind='')=>'<button type="button" class="action '+kind+'" id="'+id+'">'+text+'</button>';
const row=(...parts)=>'<div class="actions">'+parts.join('')+'</div>';
const back=()=>button('previous','返回');
const use=(id,fn)=>{$('#'+id).onclick=fn};
const itemType=id=>id==='knife'?'近战武器':id.endsWith('_uniform')?'服装':id==='memo'||id==='military_transfer_file'||id.endsWith('_list')?'文件类':'工具类';
function bindField(create){
 field=create({$,sound,head,showPanel,closePanel,speak,toast,bag,fresh,inventory,detail,icon,item,itemType,updateMarker,knowledge,
   button,row,use,back,discovery,binding,bindKeys,bindLamp,bindInspection,study,disarm(){state.weapon=''}});
 return field;
}
function slot(id,number){
 const key=number?'<kbd>'+number+'</kbd>':'';
 if(!id)return '<div class="vacant'+(number?' weapon-slot':'')+'" aria-hidden="true">'+key+'</div>';
 const active=state.weapon===id||field?.equipped(id);
 const badge=fresh.has(id)?'<em>新</em>':'';
 const label=field?.compact[id]||item(id)[0].replace(/德军中士|交接|眼镜(?=镜架)/,'<span class="long-name">$&</span>');
 return button('item-'+id,key+icon(id)+'<span class="slot-name">'+label+'</span>'+badge,
   'slot'+(number?' weapon-slot':'')+(active?' drawn':''));
}
// 记录实物从哪里被取走，分解、安装镜片或折返车厢都不会补回原件。
function syncDrawers(){
 drawers.forEach((ids,i)=>{eight.state.drawers[i]=ids.every(id=>state.taken.has(id))});
}
function exposed(id){
 if(state.taken.has(id))return false;
 if(eight?.active())return !!drawers[eight.state.drawerOpen]?.includes(id);
 return id==='key'?state.pocketOpen:state.coatOpen&&coatItems.includes(id);
}
function previewInfo(id){
 if(!inspectObject.has(id))return null;
 if(field?.outside()){
   if(!field.items[id]||!field.canSee(id))return null;
   const [title,description]=item(id);
   return {title,description:id==='discarded_kerosene_lamp'?'破灯里还剩一点油，旁边搁着一只玻璃瓶。':description};
 }
 if(!exposed(id))return null;
 const [title,description]=item(id);
 return {title,description,stained:(id==='key'||id==='knife')&&state.dead};
}
function pickupLabel(id){
 if(id==='boots')return state.bootsStraight?'军靴':'摆正军靴';
 if(id==='bed'&&!state.covered&&!state.dead)return '拉好毛毯';
 if(exposed(id))return '拾取 · '+item(id)[0];
 if(id==='wardrobe'&&!eight?.state.open)return '军衣柜 · 柜锁';
 if(id==='drawer0'||id==='drawer1'){
   const i=Number(id.slice(-1));
   return (eight.state.drawerOpen===i?'推回':'拉开')+' · '+(i?'下层抽屉':'上层抽屉');
 }
 if(id==='guard'&&!state.pocketOpen)return '查看 · 军衣内袋';
 if(id==='coat'&&!state.coatOpen)return '翻看 · 脱下的物品';
}
function pickup(id){
 if(!exposed(id))return;
 const index=state.slots.indexOf('');
 if(id==='knife'){
   if(index<0){toast('武器栏已满');return}
   state.slots[index]=id;
 }
 if(id==='key'){state.keyTaken=true;state.stained=state.dead}
 bag.add(id);fresh.add(id);updateMarker();
 state.taken.add(id);
 state.coatEmpty=coatItems.every(key=>state.taken.has(key));
 if(eight?.active())syncDrawers();
 const name=item(id)[0];
 sound.cue(id==='knife'||id==='key'?'metal':'paper');
 toast('获得了「'+name+'」'+(id==='knife'&&!isTouch?' · 按 '+(index+1)+' 装备':''));
 speak(id==='key'?(state.dead?'我抽出钥匙。血沾到了指尖。':'我屏住气抽出钥匙。他还睡着。'):item(id)[1]);
}
function inspectEight(id){
 if(id==='wardrobe'&&!eight.state.open){
   sound.cue('lock');inventory('lock',bag.has('key')?'key':'');return true;
 }
 if(exposed(id)){pickup(id);return true}
 if(id==='cabinet'){
   study('cabinet');
   speak(eight.state.drawers.every(Boolean)?'两层抽屉都空了。':'',2200);
   return true;
 }
 if(id!=='drawer0'&&id!=='drawer1')return false;
 const i=Number(id.slice(-1)),closing=eight.state.drawerOpen===i;
 eight.state.drawerOpen=closing?-1:i;
 sound.cue(closing?'lock':'open');
 study(closing?'cabinet':id);
 speak(!closing&&eight.state.drawers[i]?'这层抽屉已经空了。':'',2400);
 return true;
}
function bindLamp(id){
 const old=state.slots.findIndex(key=>field.lamp(key));
 const index=old<0?state.slots.indexOf(''):old;
 if(index<0)return;
 if(old>=0&&field.state.lit===state.slots[old])field.state.lit=id;
 state.slots[index]=id;
 return index+1;
}
function armed(){return state.weapon}
function selectWeapon(index){
 const id=state.slots[index];
 if(!id||!bag.has(id)){toast('第 '+(index+1)+' 格 · 空');return}
 if(field?.lamp(id)){
   if(field.equipped(id))field.stow();else field.light(id);
   return;
 }
 const sheathe=armed()===id;
 field?.stow(false);
 state.weapon=sheathe?'':id;
 if(!isTouch)resumeMouse();
 sound.cue('metal');
 const name=item(id)[0];
 toast(sheathe?'已收起「'+name+'」':'已装备「'+name+'」'+(isTouch?'':' · 左键使用 · E 观察'));
}
function portrait(){
 const outfit=field?.state.outfit;
 const frame=outfit?field.items[outfit][2]:0;
 const name=outfit?item(outfit)[0]:'押运囚服';
 return '<aside class="pack-person"><div class="smalltitle">爱因斯坦</div><div class="portrait" role="img" aria-label="爱因斯坦 · '+name+'" style="background-position:'+frame*50+'% center"></div></aside>';
}
function rack(){
 const equipped=state.weapon||(field?.outside()&&field.state.lit);
 const slots=state.slots.map((id,i)=>slot(id,i+1)).join('');
 return '<section class="rack"><div class="smalltitle">武器栏<small>'+
   (equipped?(state.slots.indexOf(equipped)+1)+' 号 · 已装备':'未装备')+
   '</small></div><div class="weapon-grid">'+slots+'</div></section>';
}
function binding(id){
 const keys=state.slots.map((v,i)=>'<button type="button" aria-label="武器格 '+(i+1)+'" aria-pressed="'+(id===v)+'" data-number="'+(i+1)+'">'+(i+1)+'</button>').join('');
 return '<div class="binding"><span>快捷格</span>'+keys+'</div>';
}
function bindKeys(id){
 for(const key of document.querySelectorAll('.binding button'))key.onclick=()=>{
   const from=state.slots.indexOf(id),to=Number(key.dataset.number)-1;
   if(from<0||from===to)return;
   [state.slots[from],state.slots[to]]=[state.slots[to],id];
   $('.binding [aria-pressed=true]').setAttribute('aria-pressed','false');
   key.setAttribute('aria-pressed','true');sound.cue('click');
 };
}
function bindInspection(id){
 if(!window.inspectObject?.has(id))return;
 const row=$('#content .actions');
 if(!row)return;
 const control=document.createElement('button');
 control.className='action';control.id='inspectItem';control.textContent='端详';
 control.onclick=()=>inspectObject(id,{title:item(id)[0],description:item(id)[1],
   stained:id==='key'?state.stained:id==='knife'&&state.dead});
 row.insertBefore(control,row.lastElementChild);
}
function weaponDetail(id){
 const [name,desc]=item(id);
 showPanel('supply weapon-info',head('近战武器',icon(id)+name)+'<p>'+desc+'</p>'+binding(id)+
   row(button('use',state.weapon===id?'收起':'装备','primary'),back()));
 bindKeys(id);
 bindInspection(id);
 use('previous',()=>inventory(false,id));
 use('use',()=>{closePanel();selectWeapon(state.slots.indexOf(id))});
}
function inventory(circuit=false,restore=''){
 const lock=circuit==='lock';
 const items=[...bag].filter(id=>!isWeapon(id));
 const pages=Math.ceil(items.length/6),index=items.indexOf(restore);
 const requested=lock?0:circuit?circuitPage:bagPage;
 const page=index<0?Math.max(0,Math.min(pages-1,requested)):Math.floor(index/6);
 if(!lock){if(circuit)circuitPage=page;else bagPage=page;}
 const visible=items.slice(6*page,6*page+6);
 const slots=visible.map(id=>slot(id)).join('')+slot().repeat(6-visible.length);
 const pager=pages>1?'<div class="bag-pager"><button type="button" id="bagPrev" aria-label="上一页"'+(page===0?' disabled':'')+'>‹ 上一页</button>'+
   '<span>第 '+(page+1)+' / '+pages+' 页</span><button type="button" id="bagNext" aria-label="下一页"'+(page===pages-1?' disabled':'')+'>下一页 ›</button></div>':'';
 const supplies='<section><div class="smalltitle">随身物品<small>'+items.length+' 件</small></div><div class="bag-grid">'+slots+'</div></section>';
 showPanel('supply pack'+(circuit?' at-board':' loadout')+(pager?' paged':'')+(field&&!circuit?' outdoor-bag':''),head('GEPÄCK　 /　 '+(field?.outside()?'IV':eight?.active()?'08':'09'),lock?'柜锁 · 需要钥匙':circuit?'电路箱 · 背包':'背包')+pager+
   (field&&!circuit?field.toolbar():'')+
   '<div class="pack-body">'+supplies+(circuit?'':rack()+portrait())+'</div>'+
   '<div class="bag-preview" role="status" aria-atomic="true"></div>'+(circuit&&!lock?row(back()):''));
 if(field&&!circuit)field.bindToolbar();
 if(lock&&eight.memory()){
   const prompt=document.createElement('button');
   prompt.id='rememberLecture';prompt.textContent='回想课堂';prompt.className='action';
   $('#content .smalltitle').append(prompt);
   prompt.onclick=()=>{
     showPanel('notebook',head('第八节','我想起了那间教室')+eight.memory());
     eight.bindMemory();
   };
 }
 if(pager){
   use('bagPrev',()=>inventory(circuit,items[(page-1)*6]));
   use('bagNext',()=>inventory(circuit,items[(page+1)*6]));
 }
 if(circuit&&!lock)use('previous',()=>board());
 const previewBox=$('.bag-preview');
 function highlight(id){
   const tile=$('#item-'+id);
   if(!tile||tile.classList.contains('inspected'))return;
   $('.slot.inspected')?.classList.remove('inspected');
   tile.classList.add('inspected');
   const [name,desc]=item(id);
   const extra=state.weapon===id||field?.equipped(id)?' · 已装备':id==='graphite'&&state.position?' · 已接入 '+state.position+' 点':'';
   const brief=id==='memo'?desc.split('。')[0]+'。':desc;
   previewBox.innerHTML=icon(id)+'<div><strong>'+name+'</strong><small>'+itemType(id)+extra+'</small><p>'+brief+'</p></div>';
 }
 // 预览只读，移到其他格子不会翻阅文件、装备武器或清掉「新」。
 for(const id of bag){
   const tile=$('#item-'+id);
   if(!tile)continue;
   tile.setAttribute('aria-label',[isWeapon(id)?'武器格 '+(state.slots.indexOf(id)+1):'',item(id)[0],fresh.has(id)?'新获得':''].filter(Boolean).join('，'));
   tile.setAttribute('aria-description',item(id)[1]+(state.weapon===id?' 已装备。':''));
   tile.onpointerenter=()=>highlight(id);
   tile.onfocus=()=>highlight(id);
   tile.onclick=()=>{
     highlight(id);fresh.delete(id);updateMarker();tile.querySelector('em')?.remove();
     if(circuit)tile.setAttribute('aria-label',item(id)[0]);
     if(lock){
       if(id==='key'){closePanel();eight.unlock()}
       else previewBox.querySelector('p').textContent='柜门锁着。我需要一把钥匙。';
     }else if(circuit){
       if(id==='graphite'){
         showPanel('supply',head('工具类',icon(id)+item(id)[0])+'<p>'+item(id)[1]+'</p>'+params()+
          row(button('install','使用','primary'),back()));
         use('install',()=>board(true));use('previous',()=>inventory(true,id));
       }else{
         previewBox.querySelector('p').textContent='我没法把'+item(id)[0]+'接在这里。';
       }
     }else detail(id);
   };
 }
 if(restore&&$('#item-'+restore))$('#item-'+restore).focus({preventScroll:true});
 else highlight(visible[0]);
}
function memo(page){
 const pages=[
   '这本备忘录属于连队文书弗里德里希·克拉特中士。入伍前，他在一所中学教物理。<br>封皮里贴着我在 1919 年的剪报照片。下边一行铅笔字。<br>「是他。这个人。」',
   '1919 年那次日全食，人人都在谈爱因斯坦预言的光线弯曲。我在黑板上写，听听就好了，别信。<br>几天后，学生们借来了他的论文。他们说，老师，他是对的。<br>我这才坐下来读。读到《论动体的电动力学》，我以为自己在读诗。',
   '玛丽，你说小汉斯会走路了。上个月他从床上摔下来三次，每一次你都扶好了。<br>家里那棵樱桃树还在吧？春天我就回来，给他带一包柏林的白巧克力。<br>他会吃一半，留一半吧。这性子像我。',
   '我希望汉斯长大后也能读读他的文章。<br>第 27 页，两行值勤记录之间，有一组从门锁说明书上抄下来的数字。<strong class="memo-code">'+code.split('').join(' ')+'</strong>'
 ];
 if(page>=2)state.read=true;
 sound.cue('paper');
 showPanel('paper memo','<div class="stationery">'+head('F. KLATT　 /　 '+(page+1)+'  ·  4','德军中士备忘录')+'<div id="flowerSlot"></div><p>'+pages[page]+'</p>'+
 row(button('prevPage',page?'上一页':'背包'),button('nextPage',page===3?'合上':'下一页'))+'</div>');
 use('prevPage',()=>page?memo(page-1):inventory(false,'memo'));
 use('nextPage',()=>page===3?closePanel():memo(page+1));
 showFlower(page);
 bindInspection('memo');
}
function showFlower(page,words=''){
 const slot=$('#flowerSlot');
 if(!state.flowerHeld&&state.flowerPage!==page)return;
 const label=state.flowerHeld?'夹在这页':'捧起干花';
 const petals=Array.from({length:state.petalLost?5:6},(_,i)=>'<path transform="rotate('+i*60+' 56 23)" d="M56 23 Q39 4 56 4 Q71 7 56 23" fill="'+['#955538','#a26a48','#854130'][i%3]+'" stroke="#633624"/>').join('');
 slot.innerHTML='<button type="button" class="flower '+(state.flowerHeld?'held':'')+'" aria-label="'+label+'">'+
  '<svg viewBox="0 0 82 100" aria-hidden="true"><path d="M56 21Q48 54 15 98M36 68Q8 68 6 43Q21 44 36 68M41 58Q49 33 76 39Q68 57 41 58" stroke="#5e5430" fill="#817746" stroke-width="2"/>'+petals+'<circle cx="56" cy="23" r="5" fill="#bc8a42" stroke="#543122"/></svg><span>'+label+'</span></button>'+
  (words?'<small role="status">'+words+'</small>':'');
 slot.querySelector('button').onclick=()=>{
   sound.cue('paper');
   state.flowerHeld=!state.flowerHeld;
   if(!state.flowerHeld)state.flowerPage=page;
   const lost=state.dead&&state.flowerHeld&&!state.petalLost;
   if(lost)state.petalLost=true;
   showFlower(page,lost?'一片花瓣碎在了我的指尖。':state.flowerHeld?'花瓣薄得透光。':'我小心地把花夹了回去。');
   slot.querySelector('button').focus({preventScroll:true});
 };
}
function handover(page){
 const contents=[
   ['特别押运列车 · 夜间交接单','列车抵达后，第 1—8 节的押运人员须在外场完成交接。第 9、10 节属于特别关押区，只由车内的专门看守负责。','目的地一栏被黑墨反复涂过，只剩下“中央设施”几个压痕。'],
   ['特别关押区附则','到站后，任何外场人员不得靠近第 9、10 节车门。若车内无人回应，不得自行开门，须立即通知本部值夜军官。<br>车内传出的呼救、敲击或其他异常声响，不得写入普通勤务记录。','末尾没有单位名称和地址，只有一枚暗红色“绝密”印章。']
 ];
 const [title,body,note]=contents[page];
 sound.cue('paper');
 showPanel('paper memo handover','<div class="stationery">'+head('押运交接文件　 /　 '+(page+1)+' · 2',title)+
    (page?'<span class="seal" aria-hidden="true">绝密</span>':'')+
    '<p>'+body+'</p><p class="annotation">'+note+'</p>'+row(button('prevPage',page?'上一页':'背包'),button('nextPage',page?'合上':'下一页'))+'</div>');
 use('prevPage',()=>page?handover(0):inventory(false,'military_transfer_file'));
 use('nextPage',()=>page?closePanel():handover(1));
}
function splitGlasses(id){
 if(!bag.delete(id))return;
 api.tryGlasses.clear();
 const [lens,frame]=parts[id];
 for(const part of parts[id]){bag.add(part);fresh.add(part)}
 updateMarker();
 const fact=eight.discoverOptics(lens==='convex_lens'?'convex':'concave');
 closePanel();sound.cue('metal');
 // 同一次提示中依次出现镜片、镜架，后续广播不会被延迟回调覆盖。
 toast('获得了「'+item(lens)[0]+'」');
 const follow=document.createElement('span');
 follow.className='item-followup';
 follow.textContent='获得了「'+item(frame)[0]+'」';
 $('#message').appendChild(follow);
 speak('我掰开固定爪，取下完整的镜片。'+(fact?'\n获得了「'+fact+'」知识':''));
}
function detail(id){
 if(field?.items[id]){field.detail(id);return}
 if(isWeapon(id)){weaponDetail(id);return}
 if(id==='memo'){memo(0);return}
 const [name,desc]=item(id),fitted=id==='graphite'&&state.position;
 const useLabel=parts[id]?'拆开镜片':id==='military_transfer_file'?'阅读':id==='pencil'?'分解':id==='watch'||id==='graphite'&&!fitted?'使用':'';
 showPanel('supply',head(itemType(id),icon(id)+name)+'<p>'+desc+'</p>'+
   (id==='graphite'?params():'')+(fitted?connection():'')+
   row(useLabel?button('use',useLabel,'primary'):'',back()));
 bindInspection(id);
 if(parts[id]){
   $('#use').insertAdjacentHTML('beforebegin',button('wearSpecs','试戴'));
   use('wearSpecs',()=>{closePanel();api.tryGlasses(id)});
 }
 use('previous',()=>inventory(false,id));
 if(!useLabel)return;
 use('use',()=>{
   if(parts[id]){splitGlasses(id);return}
   if(id==='military_transfer_file'){handover(0);return}
   if(id==='watch'){pocketWatch();return}
   if(id==='pencil'){
     bag.delete(id);bag.add('graphite');fresh.add('graphite');updateMarker();
     closePanel();sound.cue('paper');
     if(!discovery('rho','电阻率公式','获得了「石墨棒」 · 记起了电阻率公式'))toast('获得了「石墨棒」');
     speak('木屑落在掌心。这截石墨能导电，电阻比金属大得多。');return;
   }
   closePanel();
   if(id==='graphite'){speak('我捏着石墨棒。只有把它接进线路，电阻才会改变。');return}
 });
}
function pocketWatch(){
 sound.cue('watch');
 showPanel('supply timepiece',head('TASCHENUHR　 /　 DR','镀金怀表')+
   '<div class="dial"><b>Ⅻ</b><b>Ⅲ</b><b>Ⅵ</b><b>Ⅸ</b><i></i><i></i><i></i></div><output id="time"></output>'+row(back()));
 function tick(){
   const t=Math.floor(seconds())+10*3600+8*60;
   $('#time').textContent=[Math.floor(t/3600)%12||12,Math.floor(t/60)%60,t%60].map(n=>String(n).padStart(2,'0')).join(' · ');
   document.querySelectorAll('.dial i').forEach((hand,i)=>hand.style.transform='rotate('+(t/[43200,3600,60][i])+'turn)');
 }
 tick();clockTimer=setInterval(tick,200);
 use('previous',()=>inventory(false,'watch'));
}
function onPanelChange(){clearInterval(clockTimer)}
function strikeGuard(){
 state.dead=true;fresh.add('knife');updateMarker();updateTouchWeapon();sound.cue('swing');
 toast('获得了「不惜一切」人格');
 const follow=document.createElement('span');follow.className='item-followup';
 follow.textContent='获得了「沾血的刺刀」';$('#message').appendChild(follow);
 speak((eight?.state.safe?'窗外还在下雪。':'车轮又碾过一道接缝。')+'我没再听见他的呼吸。'+
   (state.read?'\n那包白巧克力，他带不回去了。':''),6700);
}
function params(){
 const power=n=>'10<sup>'+Math.log10(n).toString().replace('-','−')+'</sup>';
 return '<details class="params"><summary>物理经验 · 石墨参数</summary><p>电阻率 ρ　'+power(m.rho)+' Ω·m<br>横截面积 S　'+power(m.area)+' m²<br>总长约 '+m.maxLengthCm+' cm，代入公式时 L 用米。</p></details>';
}
function plateRows(){
 return [['工作电源',m.supplyV+' V'],['抑制器额定电压',m.ratedV+' V'],['抑制器内阻',m.suppressorOhm+' Ω'],['蜂鸣器内阻',m.buzzerOhm+' Ω'],['定值电阻 Rₛ',m.fixedOhm+' Ω']];
}
const rule=()=>'<p class="rule">开门时，抑制器两端电压恰好为 '+m.ratedV+' V，蜂鸣器才静音。</p>';
function ratings(){return '<div class="rating">'+plateRows().map(([label,val])=>'<div>'+label+'<b>'+val+'</b></div>').join('')+rule()+'</div>'}
function nameplate(){
 state.plate=true;
 showPanel('plaque ratings',plateHTML('蜂鸣器 · 出厂铭牌','DR　 /　 SCHALTPLAN',plateRows()).replace('</dl>','</dl>'+rule()));
}
function connection(){return '<p class="connected">已接入 '+state.position+' 点　·　'+state.length+' cm　·　'+state.resistance.toFixed(1)+' Ω</p>'}
function board(wiring=false){
 discovery('ohm','欧姆定律');
 const ref=state.plate?ratings():'';
 const schematic='<div class="drawing"><img src="'+drawing+'" alt="开门发声电路"><p hidden>A 位于干路。上支路 C 串联蜂鸣器、定值电阻与常开触点，下支路 B 接抑制器。门控回路 D 独立供电。</p></div>';
 const form='<form id="wireForm" novalidate><div class="formula">R = ρL / S</div>'+params()+
   '<fieldset><legend>接入位置</legend>'+pins.map(pos=>'<label><input type="radio" name="point" value="'+pos+'"><span>'+pos+'</span></label>').join('')+'</fieldset>'+
   '<label class="length">长度<input type="number" step="0.01" min="0" max="'+m.maxLengthCm+'" id="length" placeholder="0.00" inputmode="decimal">cm</label>'+
   '<p id="reading" role="status"></p>'+row('<button type="submit" class="action primary" id="connect">确认接入</button>',back())+'</form>';
 showPanel('supply board'+(wiring?' wiring':''),head('SCHALTPLAN　 /　 09',wiring?'接入石墨':'开门发声电路')+
   '<div class="schematic"><div>'+schematic+'<p class="relay">门一开，右侧开关闭合，继电器接通左上方的触点。</p>'+(wiring&&ref?'<details class="board-ref"><summary>蜂鸣器 · 出厂铭牌</summary>'+ref+'</details>':'')+'</div><div>'+
   (wiring?form:ref+(state.position?connection():row(button('pick','打开背包','primary'))))+'</div></div>');
 const expandable=$('.board-ref');
 if(expandable)expandable.open=innerHeight>625||innerWidth<660;
 const img=$('.drawing img');
 img.onerror=()=>{img.hidden=true;$('.drawing p').hidden=false};
 if(img.complete&&!img.naturalWidth)img.onerror();
 if(!wiring){
   if(!state.position)use('pick',()=>inventory(true));
   return;
 }
 use('previous',()=>board());
 const formEl=$('#wireForm'),reading=$('#reading');
 formEl.oninput=()=>reading.textContent='';
 formEl.onsubmit=e=>{
   e.preventDefault();
   if(state.position)return;
   const pos=formEl.elements.point.value,cm=Number($('#length').value);
   if(!pins.includes(pos)){reading.textContent='还没选接入位置。';return}
   if(!Number.isFinite(cm)||cm<=0){reading.textContent='长度必须大于零。';return}
   if(cm>m.maxLengthCm){reading.textContent='这截石墨没有这么长。';return}
   const {resistance,voltage}=measure(pos,cm);
   if(Math.abs(voltage-m.ratedV)>=1e-9){
     sound.cue('error');
     reading.textContent=pos+' 点 · '+resistance.toFixed(2)+' Ω。开门时，抑制器电压不对。';
     return;
   }
   Object.assign(state,{position:pos,resistance,length:cm});
   closePanel();sound.cue('metal');
   speak('我把石墨接在了 '+pos+' 点。开门时，抑制器两端正好是 '+m.ratedV+' V。\n蜂鸣器不会响。');
 };
}
function useWeapon(id){
 if(armed()!=='knife')return;
 if(eight?.active()){
   if(id)speak(id==='wardrobe'&&!eight.state.open?'刀尖顶在锁面上，滑开了。':'我试了一下。没什么用。');
   return;
 }
 if(id==='guard'&&!state.dead){strikeGuard();return}
 if(id==='buzzer'||id==='circuit'){
   const key=id+'Open';
   if(state[key]){speak('我已经拆开了外壳。');return}
   state[key]=true;sound.cue('metal');
   speak(id==='buzzer'?'我旋松了四颗螺丝。盖板底下，露出一块黄铜铭牌。':'我撬开外壳。几根铜线从胶木板上绕过一只继电器。');
   return;
 }
 if(id)speak('我试了一下。没什么用。');
}
function inspect(id){
 if(exposed(id)){pickup(id);return}
 switch(id){
 case 'number':speak('黄铜牌上刻着「№ 9」。');break;
 case 'rear':sound.cue('lock');speak('我试着推了一下。来时的门已经锁死了。');break;
 case 'nightWindow':speak(eight?.state.safe?'雪还在下。窗外的灯已经不动了，列车停了。':'雪还在下。山影一座接一座地往后退。');break;
 case 'bed':
   if(state.dead){speak('毛毯上洇开了一片暗红。');break}
   if(state.covered){speak('毛毯随着他的呼吸轻轻起伏。');break}
   state.covered=true;sound.cue('paper');speak('我把滑下来的毯角搭回他膝上。他动了一下，又睡熟了。');break;
 case 'radiator':
   sound.cue('metal');speak(eight?.state.safe?'我摸了摸铸铁片。只剩下一点余温了。':'我把冻僵的手贴了上去。暖和多了。');break;
 case 'boots':
   if(state.bootsStraight){speak('两只靴尖整齐地朝着过道。');break}
   state.bootsStraight=true;sound.cue('paper');speak('我把军靴靠在一起，摆齐了靴尖。');break;
 case 'coat':
   state.coatOpen=true;sound.cue('paper');study('coat');
   speak(state.coatEmpty?'我摸了摸口袋和靴筒。都空了。':'',2800);
   break;
 case 'guard':
   state.pocketOpen=true;sound.cue('paper');study(state.dead?'fallen':'guard');
   speak(state.keyTaken?'军衣内袋已经空了。':'',2600);
   break;
 case 'buzzer':
   if(!state.buzzerOpen)speak('蜂鸣器下方的盖板被四颗黄铜螺丝锁住了。槽口很窄，我的指甲伸不进去。');
   else nameplate();
   break;
 case 'circuit':
   if(!state.circuitOpen)speak('电路箱盖得很严。四角各有一颗小螺丝。');
   else board();
   break;
 case 'door':sound.cue('lock');openLock();break;
 }
}
function notes(){
 let list='';
 if(knowledge.ohm)list+='<details><summary>欧姆定律</summary><p class="formula">U = I · R</p><p>串联时，电流相同，各段电压按电阻分配。</p><p class="formula">R = R₁ + R₂</p><p>并联时，各支路两端电压相同，干路电流等于各支路电流之和。</p><p class="formula">1 / R = 1 / R₁ + 1 / R₂</p></details>';
 if(knowledge.rho)list+='<details><summary>电阻率公式</summary><p class="formula">R = ρL / S</p><p>同种材料，长度 L 越长，电阻越大。横截面积 S 越大，电阻越小。电阻率 ρ 用 Ω·m，长度用米，面积用平方米。</p></details>'+params();
 if(state.plate)list+='<details><summary>蜂鸣器 · 出厂铭牌</summary>'+ratings()+'</details>';
 let html=list?'<div class="smalltitle">电　学</div>'+list:'';
 if(state.dead)html+='<div class="observations"><b>人格 · 不惜一切</b><p>那一刀，是我自己的选择。</p></div>';
 if(knowledge.lightcone)html+='<div class="observations"><b>能力 · 光锥与重始</b><p>我回到了那一刻，还记得已经弄懂的事。</p></div>';
 return html;
}
reset();
return {state,bag,fresh,updateMarker,code,reset,inspect,pickupLabel,previewInfo,inventory,notes,onPanelChange,preload,capture,armed,selectWeapon,useWeapon,bindEight,inspectEight,hasKnife,bindField};
};
