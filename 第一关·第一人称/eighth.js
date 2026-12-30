// 第八节。列车、柜外搜查和柜内视角共用活动时间；阅读、暂停和切后台不消耗反应时间。
window.createEighth=function(api){
'use strict';
const {$,sound,head,showPanel,closePanel,speak,toast,sleeper,knowledge}=api;
const s={drawers:[false,false]};
const stills={
 door:'../scenes/capture-door.webp?v=0b8ed568ccc18f75',timeout:'../scenes/capture-timeout.webp?v=15efff8fe64a9e30',
 early:'../scenes/capture-early.webp?v=a3faa50dff24a4f7',breath:'../scenes/capture-breath.webp?v=74f1a2e86edfb28c',
 fight:'../scenes/capture-fight.webp?v=1840639bee8db66b'
};
const failures={
 door:'门刚推开，两支步枪就顶住了我的胸口。我连退一步的余地都没有。',
 timeout:'脚步声忽然停了。我还站在过道里。下一刻，脸就贴上了冰冷的地板。',
 early:'柜门才推开一掌宽，那双皮靴就停住了。士兵回过头，正对上我的眼睛。',
 breath:'我又喘了一口气。门缝里的光暗了下去。柜门猛地被拉开。',
 fight:'离我最近的士兵死了。另两人把我按倒在地，刺刀滑出了指尖。'
};
const traits={
 brave:['勇敢之心','我会勇敢发声。'],
 calm:['冷静之心','让我想一下。'],
 citizen:['普世之人','我们首先是人，其次才是德国人。']
};
const orders=['“一至八节，逐节搜查。查完到第八节集合下车。”','“九、十节是特别关押区，有专门的看守负责，不用检查。”'];
const lengths=[0,2,3.1,3.6,3.6,3.1,3.4];
const radioTime=7600,approachTime=6000;
const radio=$('#trainRadio');
const act=(id,label,attrs='')=>'<button id="'+id+'" '+attrs+'>'+label+'</button>';
const actions=(...buttons)=>'<div class="end-actions">'+buttons.join('')+'</div>';
const use=(id,fn)=>{$('#'+id).onclick=fn};
const menu=()=>api.inTrial?act('finishTrial','返回主菜单'):'';
const linkMenu=()=>{if(api.inTrial)use('finishTrial',api.backToMenu)};
const effect=(name,text)=>'<div class="trait-effect"><b>'+name+'发挥了作用</b>'+text+'</div>';
let last=null,replyUntil=0,listenUntil=0,lean=0,peek=0,look=0;
function pause(){last=null}
function setSpeed(speed){
 if(speed===s.speed)return;
 s.speed=speed;sound.setSpeed(speed);
}
function reset(){
 sound.clearSearch();
 Object.assign(s,{drawerOpen:-1,open:false,hidden:false,searching:false,phase:0,heard:false,safe:false,caught:'',heldHanger:false,revisiting:false,
   departing:false,departureTime:0,remaining:0,steady:false,warned:false,prepared:false,braking:false,
   phaseTime:0,phaseLength:0,insideTime:0,approach:0,doorOpen:false,paused:false,order:-1,unlockTime:0});
 radio.hidden=true;$('#veil').style.opacity=0;
 listenUntil=lean=0;pause();setSpeed(1);sound.setWindow(false);
 $('#game').classList.remove('raid','concealed');
}
reset();
sleeper.bindEight({state:s,active:api.active,unlock,memory,bindMemory,discoverOptics(kind){
 if(knowledge[kind])return '';
 knowledge[kind]=true;$('#journal i').hidden=false;
 return kind==='convex'?'凸透镜':'凹透镜';
}});
function notes(){
 const trait=traits[s.trait];
 let html=trait?'<div class="observations"><b>人格 · '+trait[0]+'</b><p>“'+trait[1]+'”</p></div>':'';
 if(knowledge.announcement)html+='<details><summary>第八节 · 列车广播</summary><p>'+orders.slice(0,knowledge.announcement).join('<br>')+'</p></details>';
 if(knowledge.convex||knowledge.concave)html+='<div class="smalltitle">光　学</div>';
 if(knowledge.convex)html+='<details><summary>凸透镜</summary><p>老花镜的镜片中央厚，边缘薄。平行于主光轴的光通过它后，会聚在另一侧的焦点附近。</p></details>';
 if(knowledge.concave)html+='<details><summary>凹透镜</summary><p>近视眼镜的镜片中央薄，边缘厚。平行于主光轴的光通过它后散开，仿佛来自镜片前方的同一个点。</p></details>';
 return html;
}
function intro(){
 api.enter();
 $('#journal i').hidden=false;
}
// 探索模式没有序章。开柜前可在手记中回想课堂，不替玩家回答。
function memory(){
 if(s.trait||s.open)return '';
 return '<section class="recollection"><b>课堂回忆</b><p>“教授，有同学退学参军了。您怎么看？”</p>'+
   actions(...Object.entries(traits).map(([key,[,line]])=>act(key,'「'+line+'」')))+'</section>';
}
function bindMemory(){
 if(!$('.recollection'))return;
 for(const [key,[name]] of Object.entries(traits))use(key,()=>{
   s.trait=key;closePanel();toast('获得了「'+name+'」人格');
 });
}
function solid(x,z){
 return (Math.abs(x+2.78)<1.24&&z<.82)||(Math.abs(x+2.64)<1.24&&z>2.27)||
   (z>2.31&&(Math.abs(x-3.75)<.57||Math.abs(x+.7)<.57))||
   (Math.abs(x-2.3)<.941&&z<(s.open?1.87:1.3))||
   (Math.abs(x-3.84)<.74&&z<1.30);
}
function focusState(){
 if(!s.open)return 'locked';
 if(s.unlockTime<.76)return 'unlocking';
 return s.safe?'safe':s.searching?'raid':'open';
}
function inspect(id){
 if(sleeper.inspectEight(id))return;
 switch(id){
 case 'number':speak('黄铜牌上刻着「№ 8」。第三等车厢。');break;
 case 'nightWindow':speak(!s.speed?'车停了。只有雪花还在落。':s.braking?'树影移得越来越慢了。':'我看见一排排树影从雪幕里掠过。');break;
 case 'speaker':speak(s.searching?'我听见喇叭里只剩下沙沙声。':'我看见一只老式喇叭。格栅上积着灰。');break;
 case 'beacon':speak(s.searching&&!s.safe?'红光闪得我眼睛发疼。':'铁丝罩里有一盏红灯。灯没亮。');break;
 case 'rear':
   if(s.searching&&!s.safe){sound.cue('lock');speak('广播响起时，门里咔哒一声。我已经压不下把手了。');return}
   sound.cue('open');api.moveCar(false);break;
 case 'door':
   if(s.safe){exit();return}
   if(s.searching){caught('door');return}
   speak('我把门推开一条缝。冷风灌进来，车轮还在飞转。');break;
 case 'wardrobe':
   if(s.safe){
     showPanel('supply quiet-locker',head('WAGEN　 /　 08','军衣柜')+
       '<p id="cabinetScar">两扇门敞着。把手旁多了一道凹痕。</p>'+
       actions(act('touchScar','摸一摸凹痕'),act('returnInside','再进去坐一会儿')));
     use('touchScar',()=>{sound.cue('paper');$('#cabinetScar').textContent='我用拇指摸了摸枪托砸出来的凹痕。一根细木刺扎进了指腹。'});
     use('returnInside',()=>{closePanel();hide()});
     return;
   }
   if(focusState()!=='unlocking')hide();break;
 }
}
function unlock(){
 api.faceLocker();s.open=true;s.remaining=6500;sound.cue('metal');
 speak('',0);pause();
}
function tick(now,free){
 if(s.departing){
   if(s.departureTime<1.85){
     s.departureTime+=elapsed(now);
     if(s.departureTime>=1.85)api.toYard();
   }
   return false;
 }
 if(!s.open||s.caught||s.safe&&!s.hidden)return false;
 const frozen=s.paused||!s.hidden&&!free;
 sound.pauseSearch(frozen);
 if(frozen){pause();return true}
 const dt=elapsed(now);
 if(s.unlockTime<1.2){
   const before=s.unlockTime;s.unlockTime+=dt;
   if(before<.57&&s.unlockTime>=.57){
     sound.cue('open');speak('锁舌弹开了。大衣后面还空着。',2500);
   }
 }
 if(s.hidden){
   s.insideTime+=dt;
   peek+=(look-peek)*(1-Math.exp(-dt*7));
   lean+=(Number(listenUntil>s.insideTime)-lean)*(1-Math.exp(-dt*5));
   if(replyUntil&&s.insideTime>=replyUntil){replyUntil=0;$('#listenReply').textContent=''}
 }
 if(s.safe)return false;
 if(!s.braking&&!s.searching&&s.remaining<=4230){
   s.braking=true;sound.cue('brake');
   if(!s.hidden)speak('脚下一晃。车轮声慢了下来。',3900);
   else paint();
 }
 // 即使玩家一直留在过道，车轮也要在车梯上出现士兵之前停住。
 if(s.braking)setSpeed(Math.max(0,s.speed-dt*.086));
 if(s.phase){
   s.phaseTime+=dt;
   if(s.phaseTime>=s.phaseLength){
     if(s.phase===4&&!s.steady){
       if(s.warned) caught('breath');
       else {s.warned=true;s.phaseLength+=4;sound.cue('strain');paint()}
     }else advance();
   }
   return false;
 }
 s.remaining=Math.max(0,s.remaining-1000*dt);
 if(!s.searching){
   if(!s.remaining)broadcast();
 }else if(!s.heard){
   if(s.order===0&&s.remaining<=4200)announce(1);
   if(!s.remaining){
     s.heard=true;radio.hidden=true;
     if(!s.hidden){
       s.remaining=approachTime;sound.cue('approach');
       speak('我听见车门外的脚步声。越来越近了。',4400);
     }else paint();
   }
 }else if(!s.hidden){
   s.approach=1-s.remaining/approachTime;
   if(!s.doorOpen&&s.approach>.6){s.doorOpen=true;sound.cue('open')}
   if(!s.remaining)caught('timeout');
 }
 if(s.hidden&&s.heard&&s.insideTime>=1.75)advance();
 return false;
}
function elapsed(now){
 // 忙帧不应让玩家在一帧里错过整段动作。
 const seconds=last===null?0:Math.min(.45,Math.max(0,(now-last)/1000));
 last=now;return seconds;
}
function announce(i){
 s.order=i;
 knowledge.announcement=Math.max(knowledge.announcement||0,i+1);
 if(s.hidden)paint();
 else{
   radio.hidden=false;
   radio.innerHTML='<b>列车广播</b>'+orders[i]+(s.trait==='calm'&&i===0?
     effect('冷静之心','我得在他们进来前找地方藏好。'):'');
 }
}
function broadcast(){
 s.searching=true;s.remaining=radioTime;sound.cue('radio');$('#game').classList.add('raid');
 speak('',0);announce(0);
}
function advance(){
 s.phase++;s.phaseTime=0;s.phaseLength=lengths[s.phase]||0;
 switch(s.phase){
 case 1:
   if(!s.doorOpen)sound.cue('open');
   s.doorOpen=true;sound.cue('march');break;
 case 2:sound.cue('pass');break;
 case 3:if(!s.steady)sound.cue('strain');break;
 case 4:sound.cue('handle');if(!s.steady)sound.cue('strain');break;
 case 5:setSpeed(0);s.braking=false;sound.cue('knock');break;
 case 6:s.prepared=false;sound.cue('recede');break;
 case 7:
   sound.clearSearch();
   s.safe=true;s.searching=s.doorOpen=false;$('#game').classList.remove('raid');
   sound.setWindow(true);sound.cue('open');
 }
 paint();
}
function hide(){
 s.revisiting=!!s.safe;
 api.faceLocker();s.hidden=true;s.phase=s.safe?7:0;s.steady=s.safe||s.trait==='brave';s.warned=s.prepared=false;
 s.heldHanger=false;
 if(s.heard)s.remaining=0;
 s.insideTime=replyUntil=listenUntil=lean=peek=look=0;radio.hidden=true;
 $('#game').classList.add('concealed');
 sound.cue('closet');speak('',0);slit();
}
function smooth(value){const p=Math.min(1,Math.max(0,value));return p*p*(3-2*p)}
function cameraView(camera,reduced){
 if(s.departing){
   const t=s.departureTime;
   if(!reduced){
     const p=smooth((t-.13)/1.55);
     camera.position.x+=p*1.43;
     camera.position.y+=Math.sin(3*Math.PI*p)*.033-.21*smooth((p-.68)/.32);
     camera.rotation.x-=.125*p;
   }
   $('#veil').style.opacity=smooth((t-1.28)/.56);
   return;
 }
 if(!s.hidden){
   if(s.open&&s.unlockTime<1.14&&!reduced){
     const p=smooth(s.unlockTime/.32)*(1-smooth((s.unlockTime-.62)/.52));
     camera.position.y-=.17*p;camera.position.z-=.33*p;
     camera.rotation.x-=.2*p;camera.rotation.y-=.06*p;
   }
   if(s.braking&&!s.searching&&!reduced){
     const t=(4230-s.remaining)/1000;
     const lurch=Math.sin(t*5.4)*Math.exp(-t*2.6);
     camera.rotation.z+=lurch*.048;camera.rotation.x-=lurch*.063;
   }
   return;
 }
 // 衣摆遮住视野时才转换朝向，在柜门内缓缓俯身。
 const t=s.insideTime;
 $('#veil').style.opacity=reduced?0:smooth((t-.09)/.21)*(1-smooth((t-.39)/.44));
 if(!reduced&&t<.31){
   const p=smooth(t/.42);
   camera.position.z-=1.02*p;camera.position.y-=.19*p;
   camera.rotation.z=-.11*p;return;
 }
 const portrait=camera.aspect<1.2;
 const fov=portrait?82:71;
 if(camera.fov!==fov||!!camera.view?.enabled!==portrait){
   camera.fov=fov;
   if(portrait)camera.setViewOffset(innerWidth,innerHeight,0,innerHeight*.165,innerWidth,innerHeight);
   else camera.clearViewOffset();
   camera.updateProjectionMatrix();
 }
 const risk=breathing();
 const age=s.phaseTime-.246;
 const bump=!reduced&&s.phase===5&&age>=0?.028*Math.exp(-age*8)*Math.cos(age*49):0;
 const shift=reduced?0:Math.sin(t*(risk?5.43:2.29))*(risk?.011:.002);
 const settle=reduced?0:1-smooth((t-.31)/.72);
 const ear=reduced?0:lean,side=(reduced?look:peek)*(portrait?.58:1);
 camera.position.set(2.30+shift+.042*side+.012*ear,1.32+shift*.7+.09*settle,.76-bump-.05*settle+.026*ear);
 camera.rotation.set(.043+shift-bump,Math.PI-.154*side-.047*ear,shift*.45+.08*settle-.038*ear,'YXZ');
}
function exitHide(){
 const content=$('#content');
 content.onpointermove=content.onpointerdown=content.onpointerleave=content.onpointerup=content.onpointercancel=content.onkeyup=null;
 s.hidden=false;$('#game').classList.remove('concealed');$('#veil').style.opacity=0;
 api.fieldOfView();api.faceLocker();
}
function leave(){
 if(s.paused)return;
 if(s.searching&&!s.safe){caught('early');return}
 s.heldHanger=false;exitHide();closePanel(true);sound.cue('open');
 if(s.revisiting){s.revisiting=false;speak('我走出衣柜。门槛上积了一层薄雪。');return}
 speak(s.safe?'车停了。士兵没把车厢门带上，雪落在门槛上。':'我从柜里出来。车轮声还在变慢。');
}
function breathing(){return !s.steady&&(s.phase===3||s.phase===4)}
function canFight(){return sleeper.state.dead&&sleeper.hasKnife()&&(s.phase===4||s.phase===5)}
function lines(){
 const brave=s.trait==='brave';
 switch(s.phase){
 case 0:
   if(s.searching&&!s.heard)return ['列车广播',orders[s.order],s.order===1?'第八节。他们都要到这里来。':''];
   return ['军衣柜','我拨开大衣，侧身钻进柜里。',!s.speed?'车轮声停了。':s.braking?'车轮声越来越慢。':'门缝里只剩一线光。'];
 case 1:return ['脚步声','又一双皮靴踏上车梯。',''];
 case 2:return ['“最后一节。”','“外面还等着交接，快些。”',sleeper.state.dead?'刺刀柄上的血已经干了。':'希望隔壁那个人还睡着。'];
 case 3:return ['有人停下了','枪管横在门缝前。',brave?'我能听清脚步，一共三个人。':s.steady?'我咬住了袖口，慢慢吐气。':'我喘得越来越急了。'];
 case 4:
   if(s.warned&&!s.steady)return ['他在听','黑手套不动了。他把耳朵贴了过来。','我的喘息撞在木板上。'];
   return ['铜把手响了','那只手离我只有几寸。',brave?'我盯着手套上的一道裂口。':s.steady?'我屏住气，等他松手。':'我的呼吸在柜里响得出奇。'];
 case 5:return ['咚。','“八号车厢，集合下车！”','木屑落在我肩上。'];
 case 6:return ['脚步远了','人影一晃，灯又露了出来。','都走了？'];
 default:return ['车厢静了下来','风吹动了大衣的下摆。','我又等了几次呼吸。没人回来。'];
 }
}
function slit(){
 const shortcut=text=>api.isTouch?'':'<kbd>'+text+'</kbd>';
 showPanel('end slit','<section class="slit-read" aria-live="polite"><small>WAGEN　 /　 08</small>'+
   '<h2 tabindex="-1" data-default></h2><p id="sight"></p><p class="inside"></p><div id="slitTrait"></div></section>'+
   '<section class="slit-controls"><output id="listenReply" aria-live="polite"></output>'+
   act('listen','贴门听'+shortcut('F'))+act('steady','呼吸平稳','disabled')+
   act('hanger','按住衣架','hidden')+act('leaveSlit','出去')+act('fight','握紧带血的刺刀')+'</section>'+
   act('pauseSearch','暂停'+shortcut('P'),'aria-pressed="false"'));
 $('#modal').setAttribute('aria-label','军衣柜内');
 // 透过门缝左右探看。鼠标移到选项时回正，触屏手指离开时回正。
 const content=$('#content');
 const peer=e=>{
   if(s.paused)return;
   look=e.target.closest('button')?0:Math.max(-1,Math.min(1,(e.clientX/innerWidth-.5)*4.6));
 };
 content.onpointermove=content.onpointerdown=peer;
 content.onpointerleave=content.onpointerup=content.onpointercancel=()=>{if(!s.paused)look=0};
 content.onkeyup=e=>{if(!s.paused&&['ArrowLeft','ArrowRight'].includes(e.code))look=0};
 use('listen',listen);use('steady',steady);use('fight',fight);use('leaveSlit',leave);use('pauseSearch',togglePause);
 use('hanger',()=>{
   if(!s.safe||s.paused)return;
   s.heldHanger=!s.heldHanger;
   $('#hanger').setAttribute('aria-pressed',String(s.heldHanger));
   $('#hanger').textContent=s.heldHanger?'松开衣架':'按住衣架';
   $('#listenReply').textContent=s.heldHanger?'我的手指扣住铁钩。只剩风声了。':'两只衣架又碰到了一起。';
   replyUntil=s.insideTime+3.4;
   if(!s.heldHanger)sound.cue('metal');
 });
 paint();
}
function paint(){
 const [title,sight,thought]=lines(),risk=breathing(),brave=s.trait==='brave';
 $('.slit-read h2').textContent=title;
 $('#sight').textContent=sight;$('.slit-read .inside').textContent=thought;
 $('#slitTrait').innerHTML=s.prepared?effect('不惜一切','我抽出了带血的刺刀。'):
   s.trait==='calm'&&s.searching&&!s.heard?effect('冷静之心','我缩进大衣后面。门缝里看不见我。'):
   brave&&(!s.phase||s.phase===3)?effect('勇敢之心','我没有慌，呼吸很稳。'):'';
 const modal=$('#modal');
 modal.classList.toggle('short-breath',risk);
 modal.classList.toggle('alert-breath',s.warned&&risk);
 modal.classList.toggle('paused',s.paused);
 $('#steady').disabled=!risk||s.paused;
 $('#steady').hidden=!!s.safe;$('#hanger').hidden=!s.safe;$('#hanger').disabled=s.paused;
 $('#hanger').setAttribute('aria-pressed',String(s.heldHanger));
 $('#pauseSearch').hidden=!!s.safe;
 if(s.revisiting){
   $('#sight').textContent='门缝外，车厢空了。大衣的下摆还在晃。';
   $('.slit-read .inside').textContent='我在暗处坐了一会儿。什么也没有发生。';
 }
 $('#steady').innerHTML=risk?'压低呼吸'+(api.isTouch?'':'<kbd>空格</kbd>'):s.steady&&!brave?'呼吸已压低':'呼吸平稳';
 $('#fight').textContent=s.prepared?'推开柜门':'握紧带血的刺刀';
 $('#fight').disabled=!canFight()||s.paused;
 $('#fight').classList.toggle('absent',!canFight());
 $('#listen').disabled=$('#leaveSlit').disabled=s.paused;
 $('#pauseSearch').setAttribute('aria-pressed',String(s.paused));
 $('#pauseSearch').innerHTML=(s.paused?'恢复':'暂停')+(api.isTouch?'':'<kbd>P</kbd>');
}
function togglePause(){
 if(s.safe)return;
 if(s.paused)look=0;
 s.paused=!s.paused;pause();sound.pauseSearch(s.paused);paint();
}
function interrupt(){
 pause();
 if(s.hidden&&!s.paused)togglePause();
 else if(s.open&&!s.caught&&!s.safe)sound.pauseSearch(true);
}
function handleKey(e){
 if(!s.hidden)return false;
 if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
   if(!s.paused)look=e.code==='ArrowLeft'?-1:1;
   e.preventDefault();return true;
 }
 const action={KeyP:togglePause,Escape:togglePause,KeyF:listen,Space:steady}[e.code];
 if(!action||e.code==='Space'&&!breathing()&&e.target.tagName==='BUTTON')return false;
 e.preventDefault();
 if(!e.repeat)action();
 return true;
}
function listen(){
 if(s.paused)return;
 const replies=[
   !s.searching?'车轮声的间隔越来越长。':s.heard?'车梯在响。':'喇叭的杂音里夹着脚步声。',
   '我数出三种不同的步子。有一双靴子拖着地。',
   '两个人继续往前走。拖着脚的那个正走向我。',
   '钥匙碰了一下门板。他就在我面前。',
   s.warned&&!s.steady?'我听见他也屏住了呼吸。':'皮手套轻轻擦过铜把手。',
   '木板还在颤。枪托抵着门。','两双脚步远了。门边，枪带的金属扣又碰了一下。','风声里，两只衣架轻轻碰在一起。'
 ];
 replyUntil=listenUntil=s.insideTime+2.6;
 $('#listenReply').textContent=s.heldHanger?'只有风从车门灌进来。':replies[s.phase];
 if(s.safe&&!s.heldHanger)sound.cue('metal');
}
function steady(){
 if(!breathing()||s.paused)return;
 s.steady=true;sound.cue('breath');
 if(s.warned)s.phaseLength=s.phaseTime+.95;
 replyUntil=s.insideTime+1.85;
 $('#listenReply').textContent='我把袖口抵在嘴边，缓缓吐气。';
 paint();
}
function fight(){
 if(!canFight()||s.paused)return;
 if(!s.prepared){s.prepared=true;sound.cue('metal');paint();return}
 sound.cue('swing');caught('fight');
}
function caught(reason){
 if(s.caught||s.safe)return;
 sound.clearSearch();radio.hidden=true;
 s.caught=reason;s.remaining=0;s.searching=s.braking=s.doorOpen=false;
 $('#game').classList.remove('raid');
 if(s.hidden)exitHide();
 sound.cue('lock');
 const first=!knowledge.lightcone;knowledge.lightcone=true;
 let reply='';
 if(s.trait==='citizen'){
   const words=reason==='fight'?
     '我说：“你们奉命带回的是活人。杀了我，谁来回答你们的问题？”<br>“那就把这些话留给审讯官。”':
     '我说：“你们要找的人还锁在第九、十节。”<br>“那里有专门的看守。你又是怎么出来的？”<br>“放下枪，我就告诉你。”<br>“留着跟审讯官说吧。”';
   reply=effect('普世之人',words);
 }
 showPanel('end arrest-eight'+(reply?' debate':''),head('WAGEN　 08　 /　 1940','历史已被锁定')+
   '<div class="caught-scene"><img id="arrest" alt="搜查队发现了我"><div><p>'+failures[reason]+'</p>'+reply+'</div></div>'+
   (first?'<small>获得了「光锥与重始」</small>':'')+
   actions(act('retryEight','重回第八节'),menu()));
 const still=$('#arrest');still.onerror=()=>still.hidden=true;still.src=stills[reason];
 use('retryEight',api.retry);linkMenu();
}
function exit(){
 if(api.visitedYard()){api.toYard();return}
 s.departing=true;api.depart();sound.cue('open');
 speak('风里有湿冷的煤烟味。',1600);
}
return {state:s,solid,intro,inspect,focusState,tick,pause,interrupt,cameraView,handleKey,memory,bindMemory,notes,reset};
};
