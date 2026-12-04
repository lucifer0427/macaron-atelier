// Synthesized tactile patisserie audio via Web Audio API (zero external files)
class PatisserieAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = true;
    this.lastTick = 0;
  }

  _initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.75;
      const comp = this.ctx.createDynamicsCompressor();
      this.master.connect(comp);
      comp.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  unlock() {
    if (!this.enabled) return;
    const ctx = this._initContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    // Play a 1-sample silent buffer to unlock iOS/Safari WebAudio immediately on gesture
    try {
      const buf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // ignore
    }
  }

  _withReadyCtx(fn) {
    if (!this.enabled) return;
    const ctx = this._initContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().then(() => {
        if (this.enabled && ctx.state === 'running') fn(ctx);
      }).catch(() => {});
    } else {
      fn(ctx);
    }
  }

  setEnabled(val) {
    this.enabled = val;
    if (val) this.unlock();
  }

  playTone(freq, duration = 0.1, type = 'sine', gainVal = 0.22, slideTo = null) {
    this._withReadyCtx((ctx) => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      }
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(gainVal, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(this.master || ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.03);
    });
  }

  playNoise(duration = 0.09, filterFreq = 900, gainVal = 0.18) {
    this._withReadyCtx((ctx) => {
      const now = ctx.currentTime;
      const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(filterFreq, now);
      filter.Q.setValueAtTime(1.4, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(gainVal, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master || ctx.destination);
      src.start(now);
    });
  }

  click() {
    this.playTone(540, 0.06, 'triangle', 0.2, 720);
  }

  stirTick() {
    const now = performance.now();
    if (now - this.lastTick < 95) return;
    this.lastTick = now;
    this.playNoise(0.075, 720, 0.16);
  }

  pipeTick() {
    const now = performance.now();
    if (now - this.lastTick < 110) return;
    this.lastTick = now;
    this.playTone(260, 0.075, 'sine', 0.18, 330);
  }

  trayTap() {
    this.playTone(150, 0.11, 'triangle', 0.32, 72);
    setTimeout(() => this.playTone(760, 0.06, 'sine', 0.18, 1020), 25);
  }

  fanTick() {
    const now = performance.now();
    if (now - this.lastTick < 130) return;
    this.lastTick = now;
    this.playNoise(0.12, 1300, 0.14);
  }

  crack() {
    this.playNoise(0.16, 2200, 0.28);
    this.playTone(190, 0.14, 'sawtooth', 0.2, 95);
  }

  ovenDing() {
    this.playTone(1046.5, 0.28, 'sine', 0.25);
    setTimeout(() => this.playTone(1318.5, 0.38, 'sine', 0.22), 110);
  }

  cap() {
    this.playTone(420, 0.09, 'sine', 0.22, 580);
  }

  serveFanfare(isGood = true) {
    if (isGood) {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        setTimeout(() => this.playTone(f, 0.24, 'triangle', 0.22), i * 85);
      });
    } else {
      [330, 293.66, 246.94].forEach((f, i) => {
        setTimeout(() => this.playTone(f, 0.22, 'sawtooth', 0.16), i * 110);
      });
    }
  }
}

export const audio = new PatisserieAudio();
