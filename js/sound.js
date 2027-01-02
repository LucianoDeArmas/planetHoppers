/* Small, locally generated mechanical effects. No network or media playback. */
(function (root) {
  'use strict';
  let ctx = null,
    master,
    rumble,
    noise,
    enabled = true;
  function open() {
    if (!enabled) return;
    if (!ctx) {
      const AudioContext = root.AudioContext || root.webkitAudioContext;
      if (!AudioContext) return;
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.55;
      master.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = noise.getChannelData(0);
      let last = 0;
      for (let i = 0; i < data.length; i++) {
        const v = Math.random() * 2 - 1;
        last = last * 0.87 + v * 0.13;
        data[i] = last * 1.9 + v * 0.18;
      }
      const src = ctx.createBufferSource();
      src.buffer = noise;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 510;
      rumble = ctx.createGain();
      rumble.gain.value = 0;
      src.connect(filter).connect(rumble).connect(master);
      src.start();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }
  function tone(from, to, duration, volume, type = 'sine') {
    if (!ctx || !enabled) return;
    const t = ctx.currentTime,
      osc = ctx.createOscillator(),
      amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + duration);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(volume, t + 0.007);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(amp).connect(master);
    osc.start();
    osc.stop(t + duration + 0.01);
  }
  function hiss(duration, high, low, amount) {
    if (!ctx || !enabled) return;
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      amp = ctx.createGain(),
      t = ctx.currentTime;
    src.buffer = noise;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(high, t);
    filter.frequency.exponentialRampToValueAtTime(low, t + duration);
    amp.gain.setValueAtTime(amount, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(filter).connect(amp).connect(master);
    src.start();
    src.stop(t + duration);
  }
  function cue(type) {
    if (!ctx || !enabled) return;
    if (type === 'impact') {
      hiss(0.86, 3550, 110, 0.71);
      tone(126, 23, 0.74, 0.68, 'triangle');
      hiss(0.31, 1900, 65, 0.48);
    } else if (type === 'build') {
      tone(186, 46, 0.34, 0.35, 'triangle');
      hiss(0.33, 4700, 400, 0.46);
      tone(1841, 744, 0.144, 0.085);
    } else if (type === 'dock') {
      tone(131, 38, 0.69, 0.63);
      hiss(1.1, 2350, 160, 0.56);
    } else if (type === 'launch') {
      tone(86, 36, 1.31, 0.24);
      hiss(1.83, 1143, 378, 0.73);
    } else if (type === 'reject') tone(291, 92, 0.26, 0.177, 'triangle');
    else if (type === 'accept') tone(570, 1310, 0.186, 0.12);
    else if (type === 'snap') tone(579, 334, 0.056, 0.06);
    else {
      tone(713, 399, 0.073, 0.097);
      hiss(0.075, 4300, 600, 0.109);
    }
  }
  let previous = 0;
  function engine(level) {
    if (!ctx) return;
    if (!enabled || document.hidden) level = 0;
    if (Math.abs(previous - level) < 0.008 && Boolean(previous) === Boolean(level)) return;
    previous = level;
    rumble.gain.setTargetAtTime(level * 0.61, ctx.currentTime, 0.074);
  }
  function set(value) {
    enabled = value;
    if (!enabled) engine(0);
    if (ctx) master.gain.setTargetAtTime(enabled ? 0.55 : 0, ctx.currentTime, 0.025);
  }
  root.Sfx = { open, cue, engine, set };
})(window);
