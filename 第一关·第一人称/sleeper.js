// 第九节 · 卧铺车厢。物件、接线、看守按本次时间线记录，知识由手记保管。
window.createSleeper=function(api){
'use strict';
const {$,sound,head,showPanel,closePanel,speak,toast,plateHTML,openLock,discovery,knowledge,seconds,isTouch,resumeMouse}=api;
const atlas='../scenes/ui-essentials.webp?v=11d174fd8e93cfb5';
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
const weapons=new Set(['knife']);
const sites=['memo','pencil','knife'];
const labels=['左侧口袋','右侧口袋','军靴'];
let held='',clockTimer;
function reset(){
 Object.assign(state,{dead:false,keyTaken:false,stained:false,coatEmpty:false,buzzerOpen:false,circuitOpen:false,
   alarm:false,position:'',resistance:0,length:0,plate:false,read:false,
   slots:Array(4).fill(''),weapon:''});
 fresh.clear();bag.clear();bag.add('watch');
 updateTouchWeapon();
 cancel();
 updateMarker();
}
function updateMarker(){$('#bag i').hidden=!fresh.size}
function updateTouchWeapon(){
 if(isTouch)$('#useWeapon').innerHTML=icon('knife')+'用刀';
}
function preload(){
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
 case 'watch':return ['镀金怀表','我从上一节车厢带来的怀表。表背有几道浅浅的划痕。',0,'⌚'];
 case 'memo':return ['德军中士备忘录','一本磨损的随身笔记，纸页间夹着一枝干花。封皮内侧贴着一张剪报。',1,'📓'];
 case 'pencil':return ['半截铅笔','木杆上有两排浅浅的齿痕。黑色的 HB 铅芯只剩三厘米左右。',2,'✏️'];
 case 'graphite':return ['石墨棒','我剥去了木壳。里面藏着一截细细的石墨，长约 '+m.maxLengthCm+' cm。',3,'✎'];
 case 'key':return (state.keyTaken?stained:dead)?
   ['沾血的钥匙','一把黄铜钥匙，柄上的细麻绳被血浸红了一小截。',5,'🔑']:
   ['黄铜钥匙','齿形简单，柄上缠着一圈细麻绳。',4,'🔑'];
 case 'knife':return dead?['沾血的刺刀','我擦过刀刃。护手和刃槽里还留着暗红的血。']:
   ['德军靴刺刀','我掀开一角旧布。刀刃很薄，木柄上还留着体温。'];
 }
}
function icon(id){
 if(id==='knife')return '<svg class="relic" viewBox="0 0 100 100" aria-hidden="true"><use href="#boot-knife"/>'+(state.dead?'<use href="#boot-knife-stain"/>':'')+'</svg>';
 const [,,i,fallback]=item(id);
 return '<span class="relic atlas" aria-hidden="true" style="background-position:'+i%3*50+'% '+Math.floor(i/3)*50+'%"><span>'+fallback+'</span></span>';
}
const button=(id,text,kind='')=>'<button type="button" class="action '+kind+'" id="'+id+'">'+text+'</button>';
const row=(...parts)=>'<div class="actions">'+parts.join('')+'</div>';
const back=()=>button('previous','返回');
const use=(id,fn)=>{$('#'+id).onclick=fn};
const slot=id=>button('item-'+id,icon(id)+'<span>'+item(id)[0]+'</span>'+(fresh.has(id)?'<em>新</em>':''),'slot');
function coat(){
 sound.cue('paper');
 showPanel('supply',head('MANTEL　 /　 09','脱下的物品')+
   (state.coatEmpty?'<p>我翻过两只口袋，又摸了摸靴筒。都空了。</p>':
   '<p>一件军大衣挂在钩子上。下面是一双脱下的军靴。</p><div class="search">'+
   sites.map((id,i)=>taken(id)?'<span>'+labels[i]+'　·　已空</span>':
     button('search-'+id,'察看'+labels[i])).join('')+'</div>'));
 for(const id of sites)if(!taken(id))use('search-'+id,()=>preview(id));
}
function taken(id){return bag.has(id)||(id==='pencil'&&bag.has('graphite'))}
function guard(){
 const dead=state.dead;
 showPanel('supply',head('WACHE　 /　 09',dead?'士兵的尸体':'士兵的军衣')+
   (state.keyTaken?'<p>'+(dead?'他的身体还没凉。':'我听见他均匀的呼吸。')+'军衣内袋已经空了。</p>':
   '<p>'+(dead?'血正从衣领往下渗。':'他睡得很沉。每一次呼吸，军衣都跟着起伏。')+'</p><p>贴胸的内袋鼓起了一小块。</p>'+button('pocket','察看内袋','primary')));
 if(!state.keyTaken)use('pocket',()=>preview('key'));
}
function preview(id){
 const [name,desc]=item(id);
 showPanel('supply',head(weapons.has(id)?'近战武器':id==='memo'?'文件类':'工具类',icon(id)+name)+'<p>'+desc+'</p>'+
   row(button('take','拾取','primary'),back()));
 use('previous',id==='key'?guard:coat);
 use('take',()=>{
   if(taken(id))return;
   if(id==='key'){state.keyTaken=true;state.stained=state.dead}
   const index=state.slots.indexOf('');
   if(weapons.has(id)){
     if(index<0){toast('武器栏已满');return}
     state.slots[index]=id;
   }
   bag.add(id);fresh.add(id);updateMarker();
   state.coatEmpty=sites.every(taken);
   closePanel();sound.cue(id==='knife'||id==='key'?'metal':'paper');
   toast('获得了「'+name+'」'+(weapons.has(id)&&!isTouch?' · 按 '+(index+1)+' 装备':''));
   speak(id==='key'?(state.dead?'我抽出钥匙。血沾到了指尖。':'我抽出钥匙，屏住气听了一会儿。他还睡着。'):
     state.coatEmpty?'我又摸了一遍。没有别的东西了。':id==='knife'?'刀柄上还留着一点余温。':'我把'+name+'收进了大衣。');
 });
}
// 快捷格只记录武器的位置。临时拿出钥匙时腾出手，收起后仍用原来的武器。
function armed(){return held?'':state.weapon}
function selectWeapon(index){
 const id=state.slots[index];
 if(!id||!bag.has(id)){toast('第 '+(index+1)+' 格 · 空');return}
 const sheathe=armed()===id;
 cancel();
 state.weapon=sheathe?'':id;
 if(!isTouch)resumeMouse();
 sound.cue('metal');
 const name=item(id)[0];
 toast(sheathe?'已收起「'+name+'」':'已装备「'+name+'」'+(isTouch?'':' · 左键使用 · E 观察'));
}
function rack(){
 const slots=state.slots.map((id,i)=>{
   const key='<kbd>'+(i+1)+'</kbd>';
   if(!id)return '<div class="weapon-slot vacant" aria-label="武器格 '+(i+1)+'，空">'+key+'<span>◇</span></div>';
   const active=id===state.weapon;
   return button('item-'+id,key+icon(id)+'<span>'+item(id)[0]+'</span>'+
     (fresh.has(id)?'<em>新</em>':''),'slot weapon-slot'+(active?' drawn':''));
 }).join('');
 return '<section class="rack"><div class="smalltitle">武器栏<small>'+
   (state.weapon?(state.slots.indexOf(state.weapon)+1)+' 号 · 已装备':'未装备')+
   '</small></div><div class="weapon-grid">'+slots+'</div></section>';
}
function weaponDetail(id){
 const [name,desc]=item(id);
 const keys=state.slots.map((v,i)=>'<button type="button" aria-label="武器格 '+(i+1)+'" aria-pressed="'+(id===v)+'" data-number="'+(i+1)+'">'+(i+1)+'</button>').join('');
 showPanel('supply weapon-info',head('近战武器',icon(id)+name)+'<p>'+desc+'</p>'+
   '<div class="binding"><span>武器格</span>'+keys+'</div>'+
   row(button('use',state.weapon===id?'收起':'装备','primary'),back()));
 for(const key of document.querySelectorAll('.binding button'))key.onclick=()=>{
   const from=state.slots.indexOf(id),to=Number(key.dataset.number)-1;
   if(from===to)return;
   [state.slots[from],state.slots[to]]=[state.slots[to],id];
   $('.binding [aria-pressed=true]').setAttribute('aria-pressed','false');
   key.setAttribute('aria-pressed','true');sound.cue('click');
 };
 use('previous',()=>inventory());
 use('use',()=>{closePanel();selectWeapon(state.slots.indexOf(id))});
}
function inventory(circuit=false){
 cancel();
 const items=[...bag].filter(id=>!circuit||!weapons.has(id)),tools=items.filter(id=>id!=='memo'&&!weapons.has(id));
 const section=(name,ids)=>ids.length?'<div class="smalltitle">'+name+'</div><div class="bag-list">'+ids.map(id=>slot(id)).join('')+'</div>':'';
 const supplies=section('文件类',items.filter(id=>id==='memo'))+section('工具类',tools);
 showPanel('supply pack'+(circuit?'':' loadout'),head('GEPÄCK　 /　 09',circuit?'电路箱 · 背包':'背包')+
   (circuit?supplies+row(back()):'<div class="pack-body"><section>'+supplies+'</section>'+rack()+'</div>'));
 if(circuit)use('previous',()=>board());
 for(const id of items)use('item-'+id,()=>{
   fresh.delete(id);updateMarker();$('#item-'+id+' em')?.remove();
   if(circuit){
     if(id==='graphite'){
       showPanel('supply',head('工具类',icon(id)+item(id)[0])+'<p>'+item(id)[1]+'</p>'+params()+
        row(button('install','使用','primary'),back()));
       use('install',()=>board(true));use('previous',()=>inventory(true));
     }else{
       const line=$('#circuitHint')||document.createElement('p');
       line.id='circuitHint';line.role='status';line.textContent='我没法把'+item(id)[0]+'接在这里。';
       $('#item-'+id).after(line);line.scrollIntoView({block:'nearest'});
     }
   }else detail(id);
 });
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
 showPanel('paper memo','<div class="stationery">'+head('F. KLATT　 /　 '+(page+1)+'  ·  4','德军中士备忘录')+'<p>'+pages[page]+'</p>'+
 row(button('prevPage',page?'上一页':'背包'),button('nextPage',page===3?'合上':'下一页'))+'</div>');
 use('prevPage',()=>page?memo(page-1):inventory());
 use('nextPage',()=>page===3?closePanel():memo(page+1));
}
function detail(id){
 if(weapons.has(id)){weaponDetail(id);return}
 if(id==='memo'){memo(0);return}
 const [name,desc]=item(id),fitted=id==='graphite'&&state.position;
 showPanel('supply',head('工具类',icon(id)+name)+'<p>'+desc+'</p>'+
   (id==='graphite'?params():'')+(fitted?connection():'')+
   row(fitted?'':button('use',id==='pencil'?'分解':'使用','primary'),back()));
 use('previous',()=>inventory());
 if(fitted)return;
 use('use',()=>{
   if(id==='watch'){pocketWatch();return}
   if(id==='pencil'){
     bag.delete(id);bag.add('graphite');fresh.add('graphite');updateMarker();
     closePanel();sound.cue('paper');
     if(!discovery('rho','电阻率公式','获得了「石墨棒」 · 记起了电阻率公式'))toast('获得了「石墨棒」');
     speak('木屑落在掌心。这截石墨能导电，电阻比金属大得多。');return;
   }
   closePanel();
   if(id==='graphite'){speak('我捏着石墨棒。只有把它接进线路，电阻才会改变。');return}
   if(!isTouch)resumeMouse();
   held=id;$('#equipped').hidden=false;
   $('#equipped').textContent=name+'已选中 · 点击物品使用 · 点击空白取消';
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
 use('previous',()=>inventory());
}
function onPanelChange(){clearInterval(clockTimer)}
function cancel(){
 if(!held)return false;
 held='';$('#equipped').hidden=true;return true;
}
function decide(confirm=false){
 showPanel('supply resolve',head('WACHE　 /　 09',confirm?'再次确认':'刺刀 · 抉择')+
   (confirm?'<p>刀尖已经挨着他的衣领。我的手在抖。</p><p>我总告诉学生，先想清楚。可眼前这个人，已经没有机会选择了。</p>':
    '<p>我握着刀柄。他低着头，睡得很沉。</p><p>'+(state.read?'我想起玛丽，想起那包还没买的白巧克力。':'也许有人在等他回家。')+'</p>')+
   row(button('withdraw','放下刀尖'),button('strike',confirm?'刺下去':'举起刺刀','danger')));
 use('withdraw',()=>{closePanel();speak('我垂下了手。他还在睡。')});
 use('strike',()=>{
   if(!confirm){decide(true);return}
   state.dead=true;fresh.add('knife');updateMarker();updateTouchWeapon();sound.cue('lock');
   speak('',0);
   showPanel('supply resolve',head('获得了「不惜一切」人格','我松开了手')+
     '<p>车轮又碾过一道接缝。我等了很久，都没再听见他的呼吸。</p><p>'+
     (state.read?'那包白巧克力，他带不回去了。':'一个人在边境站写下拘捕令。另一个人为它付出了一切。')+'</p>'+row(button('continueAfter','继续')));
   use('continueAfter',()=>{closePanel();toast('获得了「沾血的刺刀」')});
 });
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
 if(id==='guard'&&!state.dead){decide();return}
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
 if(cancel()){speak('我试了一下。没什么用。');return}
 switch(id){
 case 'number':speak('黄铜牌上刻着「№ 9」。');break;
 case 'rear':sound.cue('lock');speak('我试着推了一下。来时的门已经锁死了。');break;
 case 'nightWindow':speak('雪还在下。山影一座接一座地往后退。');break;
 case 'bed':speak(state.dead?'毛毯上洇开了一片暗红。':'床单皱成一团。我能听见他睡梦里的呼吸声。');break;
 case 'coat':coat();break;
 case 'guard':guard();break;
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
return {state,code,reset,inspect,inventory,notes,cancel,onPanelChange,preload,capture,armed,selectWeapon,useWeapon};
};
