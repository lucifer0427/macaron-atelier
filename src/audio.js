// Synthesized tactile patisserie audio via Web Audio API (zero external files)
class PatisserieAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.lastTick = 0;
  }

  ensure() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setEnabled(val) {
    this.enabled = val;
  }

  playTone(freq, duration = 0.08, type = 'sine', gainVal = 0.08, slideTo = null) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playNoise(duration = 0.07, filterFreq = 900, gainVal = 0.05) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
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
    filter.Q.setValueAtTime(1.5, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  click() {
    this.playTone(540, 0.045, 'triangle', 0.06, 680);
  }

  stirTick() {
    const now = performance.now();
    if (now - this.lastTick < 95) return;
    this.lastTick = now;
    this.playNoise(0.06, 650, 0.035);
  }

  pipeTick() {
    const now = performance.now();
    if (now - this.lastTick < 110) return;
    this.lastTick = now;
    this.playTone(260, 0.06, 'sine', 0.04, 310);
  }

  trayTap() {
    this.playTone(140, 0.09, 'triangle', 0.12, 70);
    setTimeout(() => this.playTone(720, 0.04, 'sine', 0.05, 980), 25);
  }

  fanTick() {
    const now = performance.now();
    if (now - this.lastTick < 130) return;
    this.lastTick = now;
    this.playNoise(0.11, 1400, 0.025);
  }

  crack() {
    this.playNoise(0.14, 2200, 0.09);
    this.playTone(190, 0.12, 'sawtooth', 0.06, 95);
  }

  ovenDing() {
    this.playTone(1046.5, 0.25, 'sine', 0.09);
    setTimeout(() => this.playTone(1318.5, 0.35, 'sine', 0.08), 110);
  }

  cap() {
    this.playTone(420, 0.07, 'sine', 0.07, 560);
  }

  serveFanfare(isGood = true) {
    if (isGood) {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        setTimeout(() => this.playTone(f, 0.22, 'triangle', 0.08), i * 85);
      });
    } else {
      [330, 293.66, 246.94].forEach((f, i) => {
        setTimeout(() => this.playTone(f, 0.2, 'sawtooth', 0.05), i * 110);
      });
    }
  }
}

export const audio = new PatisserieAudio();
