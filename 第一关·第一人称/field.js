// 第四关共用车上的背包。是否搜过由地点记录，合成、换装和往返都不会补回原物品。
window.createField=function(api){
'use strict';
const {$,head,showPanel,closePanel,speak,toast,sound,button,row,use,back,inventory,bag,fresh,updateMarker,
 item,icon,itemType,knowledge,discovery,inTrial,trait,train,travel,outside}=api;
const s={taken:new Set(),read:new Set(),lit:'',lens:'',step:0,outfit:'escort_uniform',seen:false,visits:0,debated:false,completed:false};
const images={outfits:'../scenes/ui-outfits.webp?v=16f1e2e10e99ce7a',portraits:'../scenes/ui-portraits.webp?v=4fdffbf575cac889',
 coat:'../scenes/capture-coat.webp?v=afd8d4fe15db8ec1',leather:'../scenes/capture-leather.webp?v=9ca767423562168d'};
for(const key of ['outfits','portraits']){
 const img=new Image();
 img.onload=()=>{
   document.documentElement.style.setProperty('--'+key,'url("'+images[key]+'")');
   document.documentElement.classList.add('has-'+key);
 };
 img.src=images[key];
}
const items={
 escort_uniform:['押运囚服','深褐色的旧大衣。领口和袖口在押运途中被扯皱了。',0,'🧥','outfits'],
 motorcycle_uniform:['摩托服','一件厚重的皮革摩托服。肩头沾着干泥，领子上还有一股机油味。',1,'🧥','outfits'],
 cleaning_uniform:['清洁工作服','粗布衣襟上缝着编号。软帽里裹着一条沾满煤灰的旧布巾。',2,'🥼','outfits'],
 kerosene_lamp_low:['煤油灯（煤油不足）','灯芯末端刚够到油面。玻璃罩完好，火苗却忽明忽暗。',3,'🏮','outfits'],
 kerosene_lamp_full:['煤油灯（煤油充足）','灯芯吸足了油，火焰不再闪烁。光散向四周。',4,'🏮','outfits'],
 rail_kerosene_lamp:['带导轨的煤油灯','灯口一侧固定着黄铜导轨。滑座可以前后移动。',5,'🏮','outfits'],
 reflector_kerosene_lamp:['带反光碗的煤油灯','弧形的金属亮面在灯焰后方。灯口前空着。',6,'🏮','outfits'],
 optical_component:['光学器件','反光碗固定在黄铜导轨的一端，滑座还能前后移动。',7,'⚙','outfits'],
 optical_kerosene_lamp:['煤油探灯','灯焰后方是反光碗。导轨的滑座中央有一道空槽。',8,'🔦','outfits'],
 adjustable_kerosene_lamp:['可调式煤油探灯','细金属架卡在滑座上。镜片和灯焰之间的距离可以改变。',8,'🔦','outfits'],
 headlamp_reflector:['车灯反光碗','浅碗的内侧光滑，边沿有三枚螺孔，底部留着灯座的定位圈。',6,'🪞','optics'],
 brass_focus_rail:['黄铜调焦导轨','一根带滑座的黄铜直轨，侧面的卡簧能把滑座停在不同位置。',7,'📏','optics'],
 discarded_kerosene_lamp:['少量煤油','破灯的灯腹里还剩一点清亮的煤油。旁边滚着一只带塞的小瓶。',8,'🛢️','optics'],
 equipment_procurement_list:['实验器材清单','纸上有夜班入库戳。收货地点被墨线涂去。',7,'📋','atlas'],
 procurement_list:['材料采购清单','纸边沾着黑色矿粉。几处材料名称被反复核改。',8,'📄','atlas']
};
bag.add('escort_uniform');
const compact={kerosene_lamp_low:'缺油煤油灯',kerosene_lamp_full:'满油煤油灯',rail_kerosene_lamp:'导轨煤油灯',
 reflector_kerosene_lamp:'反光煤油灯',adjustable_kerosene_lamp:'可调探灯',brass_focus_rail:'黄铜导轨',
 equipment_procurement_list:'器材清单',procurement_list:'材料清单',military_transfer_file:'押运文件',myopia_frame:'近视镜架'};
const equipped=id=>s.outfit===id||(outside()&&s.lit===id);
const installed=id=>id==='reading_glasses'?s.lens==='convex':id==='myopia_glasses'&&s.lens==='concave';
const lamp=id=>['kerosene_lamp_low','kerosene_lamp_full','rail_kerosene_lamp','reflector_kerosene_lamp',
 'optical_kerosene_lamp','adjustable_kerosene_lamp'].includes(id);
const bright=()=>s.lit&&s.lit!=='kerosene_lamp_low';
const focused=()=>s.lit==='adjustable_kerosene_lamp'&&s.lens==='convex'&&s.step===3;
const optics=createOptics({...api,s,light,compact});
function toolbar(){
 return '<div class="field-tools">'+button('craft','合成')+
    button('outfit',icon(s.outfit)+item(s.outfit)[0])+'</div>';
}
function bindToolbar(){use('craft',optics.craft);use('outfit',clothes)}
function clothes(){
 const options=[...bag].filter(id=>itemType(id)==='服装');
 showPanel('supply',head('KLEIDUNG　 /　 IV','服装')+
   '<div class="clothes"><div class="portrait" style="background-position:'+items[s.outfit][2]*50+'% center"></div><div>'+
   options.map(id=>button('wear-'+id,icon(id)+item(id)[0]+(id===s.outfit?' · 已穿':'')+(fresh.has(id)?' · 新':''),id===s.outfit?'primary':'')).join('')+
   '</div></div>'+row(back()));
 for(const id of options)use('wear-'+id,()=>{fresh.delete(id);updateMarker();detail(id,true)});
 use('previous',()=>inventory());
}
function light(id){
 if(!bag.has(id)||!lamp(id))return;
 closePanel();
 if(!outside()){stow(false);speak('车厢里还亮着灯。我把灯收了起来。');return}
 api.disarm();s.lit=id;if(s.lens)s.lastLens=s.lens;
 sound.cue('metal');speak('',0);
 if(!api.isTouch)api.resumeMouse();
 if(!s.raised){toast(item(id)[0]+(api.isTouch?' · 轻触空白收起':' · L 收起'));s.raised=true}
 else $('#message').hidden=true;
}
function stow(notify=true){
 if(!s.lit)return false;
 s.lit='';
 if(notify){sound.cue('metal');toast('我收起了灯。')}
 return true;
}
function toggle(){
 if(stow())return;
 const id=[...bag].find(lamp);
 if(id)light(id);
}
function detail(id,wardrobe=false){
 const [name,desc]=item(id),wear=itemType(id)==='服装',doc=itemType(id)==='文件类',tune=id==='optical_kerosene_lamp'||id==='adjustable_kerosene_lamp';
 const action=wear?(s.outfit===id?'':id==='escort_uniform'?'换回':'换上'):doc?'阅读':lamp(id)?equipped(id)?'收起':'使用':'';
 const extra=wear&&equipped(id)?'<p>我正穿着这身衣服。</p>':id==='adjustable_kerosene_lamp'?'<p>滑座上是'+(s.lens==='convex'?'凸':'凹')+'透镜。</p>':'';
 showPanel('supply yard-detail',head(itemType(id),icon(id)+name)+'<p>'+desc+'</p>'+extra+
   row(action?button('use',action,'primary'):'',tune?button('tune','调节光路'):'',back()));
 use('previous',()=>wardrobe?clothes():inventory(false,id));
 if(tune)use('tune',optics.tune);
 if(action)use('use',()=>{
   if(doc){read(id,0);return}
   if(wear){
     s.outfit=id;sound.cue('paper');closePanel();toast('换上了「'+name+'」');
     speak(id==='cleaning_uniform'?'我把白发塞进灰帽，拉起布巾，遮住下半张脸。':id==='motorcycle_uniform'?'我竖起皮领，袖口硬得硌手。':'我又穿上了那件旧大衣。');return;
   }
   if(s.lit===id){stow();closePanel()}else light(id);
 });
}
const pages={
 equipment_procurement_list:[
  ['夜间入库','中子计数管　四支<br>铅屏蔽箱　两只<br>防护手套　十二双','收货地点被一道粗墨线涂掉了。'],
  ['续页','石墨减速块　六箱<br>镉制吸收片　一批','用途栏空着。领用人的签名也被涂掉了。']
 ],
 procurement_list:[
  ['夜间收货','沥青铀矿石<br>包装　铅衬木箱四只<br>产地与承运单位　封存','纸上的黑粉沾在了我指尖。'],
  ['附加材料','高纯石墨砖　杂质限量另附密封页<br><br>镉板　军需名称已涂去','铀矿、石墨、镉……为什么会同时送到这里？'],
  ['手写补注','所有空袋、破损容器及清理用具，必须于夜班结束前送往焚烧处。<br><br>清洁劳工不得接触登记室。','铅笔几乎划破了纸。']
 ]
};
function read(id,page){
 const [title,text,note]=pages[id][page],last=page===pages[id].length-1;
 sound.cue('paper');
 showPanel('paper memo handover','<div class="stationery">'+head(item(id)[0]+'　 /　 '+(page+1)+' · '+pages[id].length,title)+
   '<p>'+text+'</p><p class="annotation">'+note+'</p>'+row(button('prevPage',page?'上一页':'返回'),button('nextPage',last?'合上':'下一页'))+'</div>');
 if(last){
   s.read.add(id);
   if(id==='procurement_list')discovery('chain','裂变与链式反应');
 }
 use('prevPage',()=>page?read(id,page-1):detail(id));
 use('nextPage',()=>{
   if(!last){read(id,page+1);return}
   closePanel();
   if(id==='procurement_list')speak('铀矿、石墨和镉。他们在研究核裂变。\n他们也在试着造原子弹吗？',7800);
 });
}
function notes(){
 return optics.notes()+(knowledge.chain?'<div class="smalltitle">核物理</div><details><summary>裂变与链式反应</summary><p>有的原子核裂开时会释放能量和中子。中子又可能引起其他原子核裂变，这就是链式反应。</p><p>石墨能减慢中子，镉能吸收中子。这些材料和铀矿一起出现，让我想到了核研究。仅凭清单，还无法断定他们的目的。</p></details>':'');
}
const sites={
 hook:['列车旁的挂钩',['kerosene_lamp_low'],'煤油灯在风里晃。火苗缩在玻璃罩底部。','挂钩空了，只留下一圈烟熏的黑痕。'],
 debris:['废弃物品堆',['discarded_kerosene_lamp'],'我拨开破布。空罐和碎玻璃下面，压着一盏摔坏的灯。','我摇了摇破灯。里面已经空了。'],
 bike:['损坏的军用摩托车',['headlamp_reflector','motorcycle_uniform'],'前轮撞歪了。车灯壳里露出一圈亮边，座垫上还搭着一件皮衣。','我再看时，车灯壳和座垫都空了。'],
 crate:['器材箱',['brass_focus_rail','equipment_procurement_list'],'木箱没扣紧，缝里露出一角纸。盖上搁着一台镜头碎裂的折叠相机。','箱里已经空了。相机还在，伸缩架缺了一侧导轨。'],
 refuse:['清洁垃圾堆',['procurement_list'],'抹布、碎玻璃和沾着矿粉的空麻袋堆在墙边。垃圾桶底压着一张纸。','我又翻了翻。除了抹布和空麻袋，什么都没剩下。'],
 workers:['倒下的清洁工',['cleaning_uniform'],'两个人都没了呼吸。干血凝在砖缝里，一人的手臂有大片灼痕。\n我翻开露在衣袋外的强制劳役证。「犹太人」一栏盖着红章。','我替他们理了理衣领。地上的拖痕一直延伸到门前。']
};
const remarks={
 kerosene_lamp_low:'我取下灯。油面已经低到灯芯末端。',
 discarded_kerosene_lamp:'我把剩下的煤油倒进小玻璃瓶，塞紧了瓶口。',
 headlamp_reflector:'浅碗内侧映出了一团扭曲的火光。',
 motorcycle_uniform:'我拎起摩托服。皮革已经发硬。',
 brass_focus_rail:'我松开卡扣，把黄铜直轨从折叠架上抽了出来。',
 equipment_procurement_list:'我从箱底抽出了清单。收货地点被涂掉了。',
 procurement_list:'我抖开那张纸。黑色矿粉从折痕里簌簌落下。',
 cleaning_uniform:'我替他合上眼睛，解下外层工作服。\n我想记住他们的名字。'
};
function search(id){
 const [name,all,desc,empty]=sites[id],left=all.filter(key=>!s.taken.has(key));
 const lastItem={
   headlamp_reflector:'座垫空了。我弯下腰，车灯壳里还有一圈金属亮边。',
   motorcycle_uniform:'灯壳里只剩三枚螺孔。座垫上还搭着那件皮衣。',
   brass_focus_rail:'纸已经抽走了。箱盖上还搁着那台折叠相机。',
   equipment_procurement_list:'相机的伸缩架缺了一侧。箱底还有一张折起来的纸。'
 };
 const description=!left.length?empty:left.length===all.length?desc:lastItem[left[0]];
 speak('',0);
 sound.cue('paper');
 showPanel('supply field-search',head(s.area==='service'?'DIENSTGANG　 /　 IV':'VORPLATZ　 /　 IV',name)+
   '<p>'+description+'</p><div class="drawer-items">'+left.map(key=>button('search-'+key,icon(key)+item(key)[0])).join('')+'</div>');
 for(const key of left)use('search-'+key,()=>{
   const [title,text]=item(key);
   showPanel('supply yard-detail',head(itemType(key),icon(key)+title)+'<p>'+text+'</p>'+row(button('take','拾取','primary'),back()));
   use('previous',()=>search(id));
   use('take',()=>{
     if(s.taken.has(key))return;
     s.taken.add(key);bag.add(key);fresh.add(key);updateMarker();closePanel();
     sound.cue(itemType(key)==='工具类'?'metal':'paper');
     const earned=[];
     if(key==='headlamp_reflector')earned.push('镜面反射与漫反射');
     if((key==='brass_focus_rail'||key==='headlamp_reflector')&&s.taken.has('headlamp_reflector')&&s.taken.has('brass_focus_rail'))earned.push('定向照明');
     if(earned.length)$('#journal i').hidden=false;
     toast('获得了「'+title+'」');
     speak(remarks[key]+(earned.length?'\n获得了「'+earned.join('」「')+'」知识':''),7500);
   });
 });
}

function menu(){return inTrial?button('finishTrial','返回主菜单'):''}
function link(){if(inTrial)use('finishTrial',api.backToMenu)}
function beat(title,text,done,traitText=''){
 showPanel('end scene-beat',head('DIENSTGANG　 /　 IV',title)+'<p>'+text+'</p>'+traitText+
    '<div class="end-actions">'+button('fieldNext','继续')+'</div>');
 use('fieldNext',done);
}
function captured(){
 const leather=s.outfit==='motorcycle_uniform';
 sound.cue('lock');
 const fail=()=>{
   const first=!knowledge.lightcone;knowledge.lightcone=true;
   showPanel('end arrest-eight',head('DIENSTGANG　 /　 1940','历史已被锁定')+
     '<img id="arrest" alt="值夜士兵拦住了我"><p>'+
     (leather?'“摩托兵走正门。你的通行证呢？”<br>我刚想开口，枪口已经抵住了我的胸口。':'他一眼就认出了押运囚服。我还没跨过门槛，手腕就被反扣在身后。')+'</p>'+
     (first?'<small>获得了「光锥与重始」</small>':'')+
   '<div class="end-actions">'+button('retryField','重回无灯广场')+menu()+'</div>');
   const img=$('#arrest');img.onerror=()=>img.hidden=true;img.src=leather?images.leather:images.coat;
   use('retryField',()=>{s.debated=false;travel('arrival','retry')});link();
 };
 if(trait!=='citizen'||s.debated){fail();return}
 s.debated=true;s.negotiated=true;
 const talk=[
  ['我','“等一下。我是随列车抵达的夜班人员。”'],
  ['士兵','“编号。证件。”'],
  ['我','“交接记录如果完整，我就不会从后勤门进来。让我去登记室，你们就知道我为什么在这里了。”'],
  ['士兵','他打量了一下我的衣服。<br>“很好。登记室的人会亲自问你。”']
 ];
 function reply(i){
   if(i===talk.length){fail();return}
   beat(...talk[i],()=>reply(i+1),i===0?'<div class="trait-effect"><b>普世之人发挥了作用</b>我还想替自己争取几秒钟。</div>':'');
 }
 reply(0);
}
function finish(){
 const dead=train.dead,paths={
  brave:['克制的行动者','承担代价的突围者','有人来搜查时，你的呼吸始终很稳。'],
  calm:['理性解局者','计算代价的生存者','广播刚响，你就听出了搜查的范围。'],
  citizen:['不伤人的调停者','负重的理想主义者',s.negotiated?'在门口被拦下时，你仍试图说服值夜士兵。':'你还记得课堂上的回答。「我们首先是人。」']
 };
 const [peace,cost,character]=paths[trait];
 const {departure}=train;
 const path=departure.dead?
   (departure.position?'你杀死了看守，也接好了电路。开门时，蜂鸣器没响。':'你杀死了看守。蜂鸣器响了，再没人被吵醒。'):
   (dead?'你用石墨让蜂鸣器静了下来。折返时，你杀死了看守。':'你用石墨接通了抑制器。离开时，看守还在睡。');
 const clue=s.read.has('procurement_list')?(s.read.has('equipment_procurement_list')?'两份清单互相印证，留下了核研究的线索。':'你从铀矿、石墨和镉的采购记录中看出了核研究的迹象。'):s.taken.has('procurement_list')?'材料清单还在你口袋里，没来得及读完。':'你换上工作服，先通过了值夜士兵的检查。';
 const lightPath=s.lastLens==='concave'?'你换用凹透镜照亮了近处。':'你用凸透镜照清了通道。';
 s.completed=true;
 showPanel('field-ending',head('1940　 /　 IV　 ·　 探索模式','我进了总部')+
   '<section><h3>'+(dead?cost:peace)+'</h3><p>'+path+character+'</p><p>'+lightPath+clue+'</p></section>'+
   '<small>第四关已通过　·　后续关卡仍在设计中</small>'+
   '<div class="end-actions">'+button('again','重新开始')+menu()+'</div>');
 use('again',api.restart);link();
}
function inspect(id){
 if(id==='train'){sound.cue('open');travel('train');return}
 if(id==='return'){travel('arrival');return}
 if(id==='passage'){
   if(s.seen){travel('service');return}
   if(!focused()){
     if(s.lit&&s.lens==='concave')speak('近处照得更宽了。光铺得太散，远处的墙脚还是一团灰。');
     else if(s.lit&&s.lens==='convex')speak('光聚成了一团，边缘还是虚的。我分不清砖缝和地面的界线。');
     else speak('这点光照不清墙后的路。我得先看清脚下才敢过去。');
     return;
   }
   beat('墙角','圆形光斑里，砖缝一条条显了出来。<br>墙后是条后勤通道，尽头有一扇供清洁工出入的小门。路上没有士兵。',()=>{
     s.seen=true;travel('service');
   });return;
 }
 if(id==='serviceDoor'){
   if(s.completed){finish();return}
   if(s.outfit!=='cleaning_uniform'){captured();return}
   sound.cue('open');
   beat('后勤小门','我压低灰帽，推开小门。<br>值夜士兵扫了一眼我胸前的编号，又低头去看登记册。',()=>{
     sound.cue('lock');
     beat('门在身后合上','一股消毒水味扑面而来，盖不住那股铁锈似的腥味。<br>我沿着后勤走廊往里走。',finish);
   });return;
 }
 if(sites[id]){
   if(id!=='hook'&&id!=='debris'&&!bright()){speak('光太弱了。我看不清面前有什么。');return}
   search(id);
 }
}
function label(o){
 if(['bike','crate','workers','refuse'].includes(o.id)&&!bright())return '模糊的轮廓';
 return sites[o.id]?.[0]||o.label;
}
function arrived(area,from){
 s.area=area;
 if(s.lit&&s.lens)s.lastLens=s.lens;
 if(area==='service'){
   s.visits++;
   const first=s.visits===1;
   speak(first?'到了跟前，这束光有些刺眼。凹透镜也许能把近处照得更宽。':'我沿着记住的墙脚，回到了后勤通道。',7000);
 }else if(from==='retry')speak('光锥收拢。我又站在火车旁，脚下是广场冰冷的石板。');
 else if(from==='service')speak('我沿着墙退回广场。火车还停在原处。');
 else if(s.arrived)speak('我再次踏下车梯。广场上依然没有灯。');
 else{
   s.arrived=true;
   if(trait==='brave')toast('勇敢之心发挥了作用 · 我没有退回车厢。');
   speak('我回头望去，列车旁还剩一点火光。雪落在铁皮上，沙沙地响。');
 }
}
return {state:s,items,installed,compact,equipped,outside,toolbar,bindToolbar,stow,toggle,detail,inspect,label,arrived,notes};
};
