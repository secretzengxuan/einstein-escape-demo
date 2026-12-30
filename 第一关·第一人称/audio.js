// 列车环境音。所有音源在首次手势后创建，车轮节奏独立于画面帧率。
(() => {
  'use strict';
  let started = false, enabled = true, windowOpen = false, away = false;
  let outside=false, searchPaused=false;
  function outdoors(next){
    if(next)clearSearch();
    if(inTrial||outside===next)return;
    outside=next;
    music?.pause();
    music=null;
    sync();
  }
  let music, ctx, master, gust, hiss, rail, rolling, speed=1, lastStep = -1, foot = 1;
  const audible = () => started && enabled && !document.hidden && !away;
  const variation = () => .93 + Math.random() * .14;

  // 轮对先后压过接缝。每段四组，首尾各留下静音，循环处不会爆音。
  function wheels() {
    const rate = 24000;
    const rail = ctx.createBuffer(2, rate * 6, rate);
    for (let ear = 0; ear < 2; ear++) {
      const samples = rail.getChannelData(ear);
      for (let n = 0; n < 4; n++) {
        for (const [offset, weight] of [[.04,1],[.23,.72],[.77,.46],[.96,.32]]) {
          const start = Math.round((n * 1.5 + offset) * rate);
          const strength = weight * variation() * (ear ? .78 : 1);
          let wood = 0;
          for (let i = 0; i < rate * .43; i++) {
            const t = i / rate;
            wood += ((Math.random() * 2 - 1) - wood) * .13;
            const ring = Math.sin(t * 480) * .058 + Math.sin(t * 917) * .014;
            const clack = wood * .24 + Math.sin(t * 2350) * .021;
            samples[start + i] += strength * Math.min(1, t * 370) *
              (ring * Math.exp(-t * 15) + clack * Math.exp(-t * 53));
          }
        }
      }
    }
    const source = ctx.createBufferSource();
    source.buffer = rail;
    source.loop = true;
    source.connect(rolling);
    railPlayer(source);
    source.start();
  }
  function railPlayer(source){
    rail=source;
    rail.playbackRate.value=Math.max(.12,speed);
    rolling.gain.value=speed;
  }
  function setSpeed(ratio){
    speed=ratio;
    if(!rail)return;
    rail.playbackRate.setTargetAtTime(Math.max(.12,ratio),ctx.currentTime,.09);
    rolling.gain.setTargetAtTime(Math.sqrt(ratio),ctx.currentTime,.12);
  }

  // 同一段噪声以不同速度循环，车底低频、木板共鸣和风声各自起伏。
  function air(target, rate, hz, level, swell) {
    const src = ctx.createBufferSource(), band = ctx.createBiquadFilter();
    const gain = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain();
    src.buffer = hiss;
    src.loop = true;
    src.playbackRate.value = rate;
    band.type = 'bandpass';
    band.frequency.value = hz;
    band.Q.value = 1.4;
    gain.gain.value = level;
    lfo.frequency.value = swell;
    depth.gain.value = level * .24;
    lfo.connect(depth).connect(gain.gain);
    src.connect(band).connect(gain).connect(target);
    lfo.start();
    src.start();
  }

  function build() {
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    hiss = ctx.createBuffer(1, 24000 * 3, 24000);
    const samples = hiss.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    gust = ctx.createGain();
    gust.gain.value = windowOpen ? 1 : .045;
    gust.connect(master);
    rolling=ctx.createGain();rolling.connect(master);
    air(rolling, .60, 81, .49, .16);
    air(rolling, .84, 178, .105, .32);
    air(rolling, .74, 580, .045, .091);
    air(gust, .67, 406, .20, .27);
    air(gust, .91, 1460, .066, .41);
    wheels();
  }

  function setWindow(open) {
    windowOpen = !!open;
    if (gust) gust.gain.setTargetAtTime(windowOpen ? 1 : .045, ctx.currentTime, .22);
  }

  // 柜内暂停只冻结音效时钟，所有排好的脚步随车轮一起停下。音乐由各场景独立管理。
  function syncEffects() {
    if (!audible() || searchPaused) {
      if (ctx && master) {
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.value = 0;
        ctx.suspend().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      if (!ctx) {
        ctx = new AudioCtx();
        build();
      }
      ctx.resume().catch(() => {});
      master.gain.setTargetAtTime(.78, ctx.currentTime, .055);
    } catch {
      // 音频上下文受限时，保留无声操作和文字反馈。
    }
  }

  function sync() {
    if (!audible()) {
      if (music) music.pause();
    } else if (!inTrial) {
      if (!music) {
        music = new Audio();
        music.loop = true;
        music.volume = .115;
        music.src = outside?'../chai1.mp3':'twin.mp3';
      }
      if (music.paused && !music.error) music.play()?.catch(() => {});
    }
    syncEffects();
  }
  function pauseSearch(paused){
    if(searchPaused===!!paused)return;
    searchPaused=!!paused;
    syncEffects();
  }

  // 把手摩擦与喘息可以重叠。压低呼吸时只截断喘息，不打断门外的动作。
  const searchGroups={
    brake:'rail',radio:'radio',closet:'closet',handle:'door',knock:'door',
    approach:'feet',march:'feet',pass:'feet',recede:'feet',
    pulse:'breathing',strain:'breathing',breath:'breathing'
  };
  const channels=new Map();
  let cueChannel;
  function cancelGroup(group){
    const channel=channels.get(group);
    if(!channel)return;
    channels.delete(group);
    const now=ctx.currentTime;
    const cut=now+(searchPaused||!audible()?0:.012);
    channel.output.gain.setValueAtTime(1,now);
    channel.output.gain.linearRampToValueAtTime(0,cut);
    for(const src of channel.sources)src.stop(cut);
  }
  function dropCues(){
    for(const group of channels.keys())cancelGroup(group);
  }
  function clearSearch(){
    dropCues();
    pauseSearch(false);
  }
  function stereo(left,right,duration,delay=0){
    if(!ctx.createStereoPanner)return cueChannel.output;
    const node=ctx.createStereoPanner();
    const start=ctx.currentTime+delay;
    node.pan.setValueAtTime(left,start);
    node.pan.linearRampToValueAtTime(right,start+duration);
    node.connect(cueChannel.output);
    return node;
  }

  // 正频率为金属或木材共鸣，负频率为滤过的摩擦声。
  function strike(delay, hz, amplitude, duration, end = hz, attack = .004, speaker) {
    const t = ctx.currentTime + delay;
    const gain = ctx.createGain();
    let src;
    if (hz < 0) {
      src = ctx.createBufferSource();
      src.buffer = hiss;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(-hz, t);
      filter.frequency.exponentialRampToValueAtTime(-end, t + duration);
      src.connect(filter).connect(gain);
    } else {
      src = ctx.createOscillator();
      src.frequency.setValueAtTime(hz, t);
      src.frequency.exponentialRampToValueAtTime(end, t + duration);
      src.connect(gain);
    }
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(amplitude, t + attack);
    gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
    const channel=cueChannel;
    gain.connect(speaker || channel?.output || master);
    if(channel){
      channel.sources.add(src);
      src.onended=()=>{
        channel.sources.delete(src);
        if(channel.sources.size)return;
        if(channels.get(channel.group)===channel)channels.delete(channel.group);
        channel.output.disconnect();
      };
    }
    if (hz < 0) src.start(t, Math.random() * 2);
    else src.start(t);
    src.stop(t + duration);
  }

  function step(surface) {
    if (!audible() || searchPaused || !ctx || ctx.state !== 'running' || ctx.currentTime - lastStep < .18) return;
    lastStep = ctx.currentTime;
    foot *= -1;
    if(surface==='snow'){
      // 鞋底先压实积雪，再擦过一层松软的雪粒。
      strike(0,96+foot*6,.041,.19,54,.012);
      strike(.008,-1640*variation(),.145,.28,-495,.037);
      strike(.063,-3030*variation(),.067,.26,-885,.048);
      return;
    }
    if(surface==='stone'){
      strike(0,155+foot*7,.077,.17,69);
      strike(.001,-1700*variation(),.175,.105,-660);
      strike(.066,-710,.105,.158,-320);
      return;
    }
    strike(0, 114 + foot * 7, .069 * variation(), .18, 61);
    strike(.005, -485 * variation(), .14, .13);
    strike(.063, -800, .057, .21, -350, .03);
  }

  // 落跟、地板共鸣、靴底擦过木板。远处先听到低频，走近才听得到皮革摩擦。
  function boot(delay,pitch,level,clarity,speaker){
    const gain=level*variation();
    strike(delay,pitch,.16*gain,.23,54,.006,speaker);
    strike(delay+.007,-(350+450*clarity),.24*gain,.16,-310,.004,speaker);
    strike(delay+.055,-2580,.17*gain*clarity,.13,-920,.014,speaker);
  }
  function cue(name) {
    if (!audible() || searchPaused || !ctx || ctx.state === 'closed') return;
    const group=searchGroups[name];
    if(group){
      if(name==='closet')cancelGroup('feet');
      cancelGroup(group);
      cueChannel={group,output:ctx.createGain(),sources:new Set()};
      cueChannel.output.connect(master);
      channels.set(group,cueChannel);
    }
    switch (name) {
      case 'knockWood':
        strike(0,-644,.205,.117,-278);
        strike(.002,213*variation(),.105,.22,137);
        strike(.004,372,.037,.14,307);
        break;
      case 'knockGlass':
        strike(0,-2109,.095,.074);
        strike(.002,1318,.044,.31,1311);
        strike(.004,2513,.015,.184,2506);
        break;
      case 'knockMetal':
        strike(0,-1826,.156,.107,-670);
        strike(.002,405,.061,.48,389);
        strike(.006,964,.032,.62,955);
        strike(.008,2166,.013,.31,2154);
        break;
      case 'throttle':
        strike(0,-1210,.09,.29,-2640,.04);
        strike(.37,-2150,.098,.205,-990,.021);
        strike(.50,512,.032,.18,447);
        break;
      case 'lever':
        strike(.04,678,.018,.27,843,.034);
        strike(.23,-1240,.12,.123,-445);
        strike(.56,921,.031,.24,878);
        break;
      case 'starter':
        strike(.016,-935,.23,.346,-191,.077);
        for(const [delay,hz,level] of [[.14,123,.16],[.29,96,.115],[.52,78,.063]]){
          strike(delay,hz,level,.31,36);
          strike(delay,-409,level*1.76,.249,-198);
        }
        strike(.78,-1476,.10,.17,-580);
        break;
      case 'wipe':
        strike(0,-2387,.13,.547,-617,.115);
        strike(.157,-3320,.067,.336,-1037,.097);
        break;
      case 'brake':
        strike(0,-680,.12,1.83,-1260,.15);
        strike(.12,968,.019,1.65,633,.27);
        strike(.26,481,.012,1.6,315,.24);
        break;
      case 'radio':
        strike(0,-2000,.28,.26,-680);
        strike(.18,683,.056,.43,662);
        strike(.09,-1200,.15,1.44,-1750);
        strike(1.32,-753,.23,.13);
        break;
      case 'approach': {
        const speaker=stereo(-.16,-.54,5.8);
        for(let i=0;i<15;i++){
          const near=i/14, delay=i*.395, level=.14+.84*near*near;
          boot(delay,i%2?106:122,level,near,speaker);
          if(i%3!==1)boot(delay+.155,91,level*.54,near*.76,speaker);
        }
        break;
      }
      case 'pass':
        // 从柜内朝过道看时，三双靴子从左侧先后穿过门缝。最后一人拖了一下脚。
        for(let i=0;i<3;i++){
          const offset=.785*i, speaker=stereo(-.67,.62,1.46,offset);
          for(let j=0;j<4;j++){
            boot(offset+j*.391,109+8*i-10*(j%2),[.66,.98,.81,.44][j],1,speaker);
          }
          if(i===2)strike(2.62,-1410,.09,.34,-460,.083,speaker);
        }
        break;
      case 'closet':
        strike(0,-1780,.17,.64,-617,.14);
        strike(.17,-958,.14,.41,-550,.088);
        strike(.29,295,.034,.34,202,.048);
        strike(.51,126,.24,.28,57,.007);
        strike(.517,-593,.29,.24,-228);
        strike(.55,471,.057,.18,347);
        break;
      case 'handle':
        strike(.29,-836,.083,.57,-1472,.19);
        strike(.77,-1816,.12,.35,-573,.049);
        strike(.94,688,.048,.35,654);
        strike(.951,1313,.026,.22,1302);
        strike(1.06,143,.081,.3,75);
        strike(1.2,-976,.064,.46,-372,.071);
        break;
      case 'strain':
        for(const t of [0,.58,1.12,1.65,2.15,2.67,3.15]){
          strike(t,78,.168,.215,43,.016);
          strike(t+.142,94,.103,.196,53,.023);
        }
        for(const t of [.078,1.19,2.18,3.02]){
          strike(t,-679,.175,.438,-1432,.171);
          if(t<3)strike(t+.452,-1368,.14,.46,-473,.073);
        }
        break;
      case 'march':case 'recede':
        for(let i=0;i<6;i++){
          const power=.48+(name==='march'?i:5-i)*.12;
          strike(.35*i,122-i%2*15,.178*power,.21,60);
          strike(.35*i,-712,.24*power,.15,-320);
          strike(.35*i+.06,-3220,.15*power,.16,-1480);
        }
        break;
      case 'pulse':
        for(let i=0;i<3;i++){
          strike(i*.56,76,.21,.24,43,.02);
          strike(i*.56+.15,85,.12,.17,40);
        }
        break;
      case 'breath':
        strike(0,-1078,.16,.67,-400,.149);
        break;
      case 'knock':
        strike(.245,138,.49,.54,51);
        strike(.244,-467,.68,.23,-200);
        strike(.26,-2300,.25,.48,-723);
        break;
      case 'buzzer':
        // 门触点接通后的双音，静音设置仍由总混音控制。
        for(const t of [0,.38,.76]){
          strike(t,854,.14,.34,854);
          strike(t+.015,1210,.068,.31,1210);
        }
        break;
      case 'swing':
        strike(0, -720, .096, .21, -2160, .046);
        break;
      case 'paper':
        strike(0, -1710, .11, .19, -3440, .048);
        strike(.09, -2470, .084, .26, -920, .036);
        break;
      case 'lock':
        strike(0, -820, .19, .19, -420);
        strike(.08, 284, .074, .28, 191);
        strike(.086, 1550, .022, .26);
        break;
      case 'error':
        strike(0, -492, .19, .12);
        strike(.105, 185, .071, .19, 114);
        strike(.11, -804, .137, .12);
        break;
      case 'open':
        strike(0, -344, .16, .6, -812, .13);
        strike(.04, 186, .035, .71, 289, .15);
        strike(.155, 368, .016, .43, 319, .04);
        strike(.56, 102, .075, .33, 65);
        break;
      case 'watch':
        strike(0, -2800, .085, .09);
        strike(.046, 2460, .022, .16);
        strike(.053, 1620, .013, .23);
        break;
      case 'glass':
        strike(0, 1880, .017, .26);
        strike(.04, -574, .13, .51, -1250, .08);
        strike(.37, 154, .068, .19, 104);
        break;
      case 'metal':
        strike(0, -1690, .091, .12);
        strike(.005, 613, .028, .37, 608);
        strike(.01, 1024, .015, .26);
        break;
      case 'click':
        strike(0, -1300, .106, .075);
        strike(.012, 530 * variation(), .033, .068, 390);
    }
    cueChannel=null;
  }

  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', () => { away = true; sync(); });
  window.addEventListener('pageshow', () => { away = false; sync(); });
  window.railSound = {
    start() { if (started && (searchPaused||ctx?.state==='running') && !music?.paused) return; started = true; sync(); },
    setEnabled(on) { enabled = !!on; if(!enabled)dropCues(); sync(); },
    setWindow, setSpeed, step, cue, clearSearch, pauseSearch, outdoors,
    stop() { started = false; clearSearch(); sync(); }
  };
})();
