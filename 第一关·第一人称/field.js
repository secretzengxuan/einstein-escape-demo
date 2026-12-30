// 第四关共用车上的背包。是否搜过由地点记录，合成、换装和往返都不会补回原物品。
window.createField=function(api){
'use strict';
const {$,head,showPanel,closePanel,speak,toast,sound,button,row,use,back,inventory,bag,fresh,updateMarker,
 item,icon,itemType,knowledge,discovery,inTrial,trait,train,travel,outside}=api;
const s={dialClean:false,collarTended:false,crateOpen:false,taken:new Set(),read:new Set(),lit:'',lens:'',step:0,outfit:'escort_uniform',seen:false,visits:0,debated:false,completed:false};
// 短动作只在当前场景播放。擦过的表盘和理好的衣领随进度保留。
Object.defineProperty(s,'gesture',{value:null,writable:true});
const images={outfits:'../scenes/ui-outfits.webp?v=16f1e2e10e99ce7a',
 coat:'../scenes/capture-coat.webp?v=afd8d4fe15db8ec1',leather:'../scenes/capture-leather.webp?v=9ca767423562168d'};
{
 const img=new Image();
 img.onload=()=>{
   document.documentElement.style.setProperty('--outfits','url("'+images.outfits+'")');
   document.documentElement.classList.add('has-outfits');
 };
 img.src=images.outfits;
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
 discarded_kerosene_lamp:['少量煤油','我从破灯里倒出来的煤油。小瓶底部有一层黑色的沉淀。',8,'🛢️','optics'],
 equipment_procurement_list:['实验器材清单','纸上有夜班入库戳。收货地点被墨线涂去。',7,'📋','atlas'],
 procurement_list:['材料采购清单','纸边沾着黑色矿粉。几处材料名称被反复核改。',8,'📄','atlas']
};
bag.add('escort_uniform');
const compact={kerosene_lamp_low:'缺油煤油灯',kerosene_lamp_full:'满油煤油灯',rail_kerosene_lamp:'导轨煤油灯',
 reflector_kerosene_lamp:'反光煤油灯',adjustable_kerosene_lamp:'可调探灯',brass_focus_rail:'黄铜导轨',
 equipment_procurement_list:'器材清单',procurement_list:'材料清单',military_transfer_file:'押运文件',myopia_frame:'近视镜架'};
const equipped=id=>s.outfit===id||(outside()&&s.lit===id);
const lamp=id=>['kerosene_lamp_low','kerosene_lamp_full','rail_kerosene_lamp','reflector_kerosene_lamp',
 'optical_kerosene_lamp','adjustable_kerosene_lamp'].includes(id);
const bright=()=>s.lit&&s.lit!=='kerosene_lamp_low';
const focused=()=>s.lit==='adjustable_kerosene_lamp'&&s.lens==='convex'&&s.step===3;
const optics=createOptics({...api,s,light,lamp,compact});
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
 const number=api.train.slots.indexOf(id)+1;
 toast('已装备「'+item(id)[0]+'」'+(api.isTouch?' · 轻触空白收起':' · 按 '+number+' 收起'));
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
 showPanel('supply yard-detail',head(lamp(id)?'武器栏 · 照明':itemType(id),icon(id)+name)+'<p>'+desc+'</p>'+extra+(lamp(id)?api.binding(id):'')+
   row(action?button('use',action,'primary'):'',tune?button('tune','调节光路'):'',back()));
 api.bindInspection(id);
 use('previous',()=>wardrobe?clothes():inventory(false,id));
 if(lamp(id))api.bindKeys(id);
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
 debris:['废弃物品堆',['discarded_kerosene_lamp'],'破灯里还剩一点油。旁边滚着一只小瓶。','我摇了摇破灯。里面已经空了。'],
 bike:['损坏的军用摩托车',['headlamp_reflector','motorcycle_uniform'],'前轮撞歪了。车灯壳里露出一圈亮边，座垫上还搭着一件皮衣。','我再看时，车灯壳和座垫都空了。'],
 crate:['器材箱',['brass_focus_rail','equipment_procurement_list'],'箱里侧放着一架折叠相机。镜头已经碎了。','只剩一架坏相机。'],
 refuse:['清洁垃圾堆',['procurement_list'],'抹布、碎玻璃和沾着矿粉的空麻袋堆在墙边。桶边散落着一张纸。','我又翻了翻。除了抹布和空麻袋，什么都没剩下。'],
 workers:['倒下的清洁工',['cleaning_uniform'],'两个人都没了呼吸。干血凝在砖缝里，一人的手臂有大片灼痕。\n我翻开露在衣袋外的强制劳役证。「犹太人」一栏盖着红章。','我看见两道拖痕，一直延伸到门前。']
};
const remarks={
 kerosene_lamp_low:'我取下灯。油面已经低到灯芯末端。',
 discarded_kerosene_lamp:'我把剩下的煤油倒进小玻璃瓶，塞紧了瓶口。',
 headlamp_reflector:'浅碗内侧映出了一团扭曲的火光。',
 motorcycle_uniform:'我拎起摩托服。皮革已经发硬。',
 brass_focus_rail:'我松开卡扣，把黄铜直轨从折叠架上抽了出来。',
 equipment_procurement_list:'我从箱底抽出了清单。收货地点被涂掉了。',
 procurement_list:'我抖开那张纸。黑色矿粉从折痕里簌簌落下。',
 cleaning_uniform:'我解下工作服。衣袋里的强制劳役证上，\n「犹太人」一栏盖着红章。'
};
const origin=new Map(Object.entries(sites).flatMap(([id,[,keys]])=>keys.map(key=>[key,id])));
function canSee(id){
 const site=origin.get(id)||id;
 if(s.taken.has(id)||site==='crate'&&id!==site&&!s.crateOpen)return false;
 return site==='hook'||site==='debris'||!!bright();
}
function pickup(key){
 const id=origin.get(key);
 if(!id||!canSee(key))return;
 s.taken.add(key);bag.add(key);fresh.add(key);updateMarker();
 const number=lamp(key)?api.bindLamp(key):0;
 sound.cue(itemType(key)==='工具类'?'metal':'paper');
 const earned=[];
 if(key==='headlamp_reflector')earned.push('镜面反射与漫反射');
 if((key==='brass_focus_rail'||key==='headlamp_reflector')&&s.taken.has('headlamp_reflector')&&s.taken.has('brass_focus_rail'))earned.push('定向照明');
 if(earned.length)$('#journal i').hidden=false;
 toast('获得了「'+item(key)[0]+'」'+(number&&!api.isTouch?' · 按 '+number+' 装备':''));
 const text=remarks[key];
 speak(text+(earned.length?'\n获得了「'+earned.join('」「')+'」知识':''),id==='workers'?10500:7500);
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
 const [peace,cost,character]=paths[trait]||['谨慎的探索者','孤身突围者','你在衣柜里稳住了呼吸，等搜查队走远。'];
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
function passageWarning(){
 if(s.lit&&s.lens==='concave')speak('近处照得更宽了。光铺得太散，远处的墙脚还是一团灰。');
 else if(s.lit&&s.lens==='convex')speak('光聚成了一团，边缘还是虚的。我分不清砖缝和地面的界线。');
 else speak('这点光照不清墙后的路。我得先看清脚下才敢过去。');
}
const gestures={
 snow:[2.55,'','雪落在我手心，转眼就化了。'],
 throttle:[.58,'throttle','我一松手，油门就弹了回去。'],
 lever:[.64,'lever','我捏到底，刹车线还是松的。'],
 starter:[.91,'starter','我踩下启动杆。发动机咳了两声，又静了。'],
 wipe:[.49,'wipe','我抹开积雪。指针还停在零刻度。'],
 collar:[.85,'paper','我替他把翻起的衣领理好，掸去了肩头的雪。']
};
function inspect(id){
 if(gestures[id]){
   if(s.gesture?.id===id)return;
   if(id!=='snow'&&(!bright()||(id==='collar'?'service':'arrival')!==s.area))return;
   if(id==='wipe'&&s.dialClean||id==='collar'&&s.collarTended)return;
   const [duration,cue,text]=gestures[id];
   s.gesture={id,elapsed:0,duration};
   if(id==='wipe')s.dialClean=true;
   if(id==='collar')s.collarTended=true;
   if(cue)sound.cue(cue);
   speak(text);return;
 }
 if(id==='train'){sound.cue('open');travel('train');return}
 if(id==='return'){travel('arrival');return}
 if(id==='passage'){
   if(!s.seen&&!focused()){passageWarning();return}
   s.seen=true;travel('service');return;
 }
 if(id==='serviceDoor'){
   if(s.completed){finish();return}
   if(s.outfit!=='cleaning_uniform'){captured();return}
   sound.cue('open');
   finish();return;
 }
 if(origin.has(id)){pickup(id);return}
 const lid=id==='crateLid';
 if(lid)id='crate';
 if(!sites[id])return;
 if(!canSee(id)){speak('光太弱了。我看不清面前有什么。');return}
 if(lid&&s.crateOpen){
   s.crateOpen=false;sound.cue('lock');speak('',0);return;
 }
 if(id==='crate'&&!s.crateOpen){s.crateOpen=true;sound.cue('open')}
 const [,keys,observation,empty]=sites[id];
 const searched=keys.every(key=>s.taken.has(key));
 if(!searched||id==='crate')api.study(id);
 const changed=id==='bike'&&keys.some(key=>s.taken.has(key));
 speak(searched?empty:changed?'摩托车的前轮撞歪了。':observation,3800);
}
function label(o){
 if(origin.has(o.id))return '拾取 · '+item(o.id)[0];
 const id=o.id==='crateLid'?'crate':o.id;
 if(sites[id]&&!canSee(id))return '模糊的轮廓';
 if(id==='crate'&&!s.crateOpen)return '打开 · 器材箱';
 if(o.id==='crateLid')return '合上 · 器材箱';
 return sites[id]?.[0]||o.label;
}
function arrived(area,from){
 s.gesture=null;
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
   speak('我终于下了火车。列车旁还剩一点火光。雪落在铁皮上，沙沙地响。');
 }
}
// 首次过墙角要聚焦。认过路后，即使收灯也可以按原路往返。
let warnedAt=-Infinity;
function blocked(from,to){
 if(s.area!=='arrival'||s.seen||to<=from)return false;
 const limit=!bright()?-3.9:focused()?Infinity:4.35;
 if(to<=limit)return false;
 if(performance.now()-warnedAt>3700){
   warnedAt=performance.now();
   if(bright())passageWarning();else speak('脚下全是黑的。我得有更亮的光才敢往前走。');
 }
 return true;
}
return {state:s,items,blocked,lamp,light,canSee,compact,equipped,outside,toolbar,bindToolbar,stow,toggle,detail,inspect,label,arrived,notes};
};
