/**
 * HTML5 Audio controller with smooth rAF volume fades and optional Web Audio energy.
 */
window.Valley = window.Valley || {};

window.Valley.AudioController = class AudioController {
  constructor(audioEl, onStateChange) {
    this.audio = audioEl;
    this.onStateChange = onStateChange;
    this.playing = false;
    this.ended = false;
    this.fadeRaf = null;
    this.fadeToken = 0;
    this.analyser = null;
    this.freqData = null;
    this.audioCtx = null;

    this.audio.volume = 0;
    this.audio.addEventListener("ended", () => {
      this.playing = false;
      this.ended = true;
      this.cancelFade();
      this.emitState();
    });
    this.audio.addEventListener("loadedmetadata", () => this.emitState());
  }

  initAnalyser() {
    if (this.analyser) {
      if (this.audioCtx?.state === "suspended") this.audioCtx.resume().catch(() => {});
      return;
    }
    if (window.location.protocol === "file:") return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;

    try {
      this.audioCtx = new Ctx();
      const src = this.audioCtx.createMediaElementSource(this.audio);
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.84;
      src.connect(this.analyser);
      this.analyser.connect(this.audioCtx.destination);
      this.freqData = new Uint8Array(this.analyser.frequencyBinCount);
      if (this.audioCtx.state === "suspended") this.audioCtx.resume().catch(() => {});
    } catch {
      this.analyser = null;
    }
  }

  cancelFade() {
    this.fadeToken++;
    if (this.fadeRaf !== null) {
      cancelAnimationFrame(this.fadeRaf);
      this.fadeRaf = null;
    }
  }

  rampVolume(from, to, ms, done) {
    this.cancelFade();
    const token = this.fadeToken;
    const start = performance.now();

    const step = (now) => {
      if (token !== this.fadeToken) return;
      const t = Math.min(1, (now - start) / ms);
      this.audio.volume = Math.max(0, Math.min(1, from + (to - from) * (1 - Math.pow(1 - t, 2.2))));
      if (t < 1) this.fadeRaf = requestAnimationFrame(step);
      else {
        this.fadeRaf = null;
        if (done) done();
      }
    };
    this.fadeRaf = requestAnimationFrame(step);
  }

  async play() {
    this.initAnalyser();
    if (this.ended || this.audio.currentTime >= this.getDuration() - 0.15) {
      this.audio.currentTime = 0;
      this.ended = false;
    }
    const startVol = this.audio.paused ? 0 : this.audio.volume;
    this.audio.volume = startVol;

    try {
      await this.audio.play();
      this.playing = true;
      this.ended = false;
      this.rampVolume(startVol, 0.92, 450);
    } catch {
      this.playing = false;
    }
    this.emitState();
  }

  pause() {
    if (!this.playing && this.audio.paused) return;
    this.playing = false;
    this.emitState();
    this.rampVolume(this.audio.volume, 0, 320, () => {
      if (!this.playing) this.audio.pause();
    });
  }

  restart() {
    this.ended = false;
    this.audio.currentTime = 0;
    this.play();
  }

  seekRatio(ratio) {
    const r = Math.max(0, Math.min(1, ratio));
    this.audio.currentTime = r * this.getDuration();
    this.ended = r >= 0.999;
  }

  getCurrentTime() {
    return this.audio.currentTime || 0;
  }

  getDuration() {
    const d = this.audio.duration;
    return Number.isFinite(d) && d > 0 ? d : 218.72;
  }

  getProgress() {
    const d = this.getDuration();
    return d > 0 ? Math.max(0, Math.min(1, this.getCurrentTime() / d)) : 0;
  }

  getEnergy() {
    if (!this.playing) return 0;
    if (this.analyser && this.freqData) {
      this.analyser.getByteFrequencyData(this.freqData);
      let sum = 0;
      const n = Math.min(18, this.freqData.length);
      for (let i = 1; i < n; i++) sum += this.freqData[i];
      return sum / ((n - 1) * 255);
    }
    return 0.16 + 0.1 * Math.sin(this.getCurrentTime() * 3.8);
  }

  emitState() {
    if (this.onStateChange) {
      this.onStateChange({ isPlaying: this.playing, isEnded: this.ended });
    }
  }
};
