// 第 10 节车厢。所有音源在首次手势后创建，车轮节奏独立于画面帧率。
(() => {
  'use strict';
  let started = false, enabled = true, windowOpen = false, away = false;
  let music, ctx, master, gust, hiss, lastStep = -1, foot = 1;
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
    source.connect(master);
    source.start();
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
    air(master, .60, 81, .49, .16);
    air(master, .84, 178, .105, .32);
    air(master, .74, 580, .045, .091);
    air(gust, .67, 406, .20, .27);
    air(gust, .91, 1460, .066, .41);
    wheels();
  }

  function setWindow(open) {
    windowOpen = !!open;
    if (gust) gust.gain.setTargetAtTime(windowOpen ? 1 : .045, ctx.currentTime, .22);
  }

  function sync() {
    if (!audible()) {
      if (music) music.pause();
      if (ctx && master) {
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.value = 0;
        ctx.suspend().catch(() => {});
      }
      return;
    }
    if (!inTrial && !music) {
      music = new Audio();
      music.loop = true;
      music.volume = .115;
      music.src = 'twin.mp3';
    }
    if (music?.paused && !music.error) music.play()?.catch(() => {});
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

  // 正频率为金属或木材共鸣，负频率为滤过的摩擦声。
  function strike(delay, hz, amplitude, duration, end = hz, attack = .004) {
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
    gain.connect(master);
    if (hz < 0) src.start(t, Math.random() * 2);
    else src.start(t);
    src.stop(t + duration);
  }

  function step() {
    if (!audible() || !ctx || ctx.state !== 'running' || ctx.currentTime - lastStep < .18) return;
    lastStep = ctx.currentTime;
    foot *= -1;
    strike(0, 114 + foot * 7, .069 * variation(), .18, 61);
    strike(.005, -485 * variation(), .14, .13);
    strike(.063, -800, .057, .21, -350, .03);
  }

  function cue(name) {
    if (!audible() || !ctx || ctx.state === 'closed') return;
    switch (name) {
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
  }

  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', () => { away = true; sync(); });
  window.addEventListener('pageshow', () => { away = false; sync(); });
  window.railSound = {
    start() { if (started && ctx?.state==='running' && !music?.paused) return; started = true; sync(); },
    setEnabled(on) { enabled = !!on; sync(); },
    setWindow, step, cue,
    stop() { started = false; sync(); }
  };
})();
