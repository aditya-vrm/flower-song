/**
 * Audio Playback Engine
 * Wraps the HTML5 <audio> element with smooth rAF volume fade-in / fade-out,
 * safe Web Audio API energy analysis (for subtle breeze/firefly shimmer),
 * and clean play / pause / seek / replay controls.
 */
window.ValleyAudio = (function () {
  "use strict";

  const TARGET_VOLUME = 0.92;
  const FADE_IN_MS = 450;
  const FADE_OUT_MS = 320;
  const FALLBACK_DURATION = 218.72;

  class AudioController {
    constructor(audioEl, onStateChange) {
      this.audio = audioEl;
      this.onStateChange = onStateChange;

      this.playing = false;
      this.ended = false;
      this.fadeRaf = null;
      this.fadeToken = 0;

      // Optional Web Audio analyser (enabled over http/https)
      this.audioCtx = null;
      this.analyser = null;
      this.freqData = null;
      this.webAudioAttached = false;

      this.audio.volume = 0;

      this.audio.addEventListener("ended", () => {
        this.playing = false;
        this.ended = true;
        this.cancelFade();
        this.emitState();
      });

      this.audio.addEventListener("loadedmetadata", () => {
        this.emitState();
      });
    }

    initAnalyserIfAllowed() {
      if (this.webAudioAttached) {
        if (this.audioCtx && this.audioCtx.state === "suspended") {
          this.audioCtx.resume().catch(() => {});
        }
        return;
      }

      // Skip createMediaElementSource on file:// so local file playback is never muted by CORS
      if (window.location.protocol === "file:") return;

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      try {
        this.audioCtx = new AudioCtx();
        const source = this.audioCtx.createMediaElementSource(this.audio);
        this.analyser = this.audioCtx.createAnalyser();
        this.analyser.fftSize = 128;
        this.analyser.smoothingTimeConstant = 0.84;

        source.connect(this.analyser);
        this.analyser.connect(this.audioCtx.destination);
        this.freqData = new Uint8Array(this.analyser.frequencyBinCount);
        this.webAudioAttached = true;

        if (this.audioCtx.state === "suspended") {
          this.audioCtx.resume().catch(() => {});
        }
      } catch (_err) {
        // Fallback gracefully to plain HTML5 Audio without analyser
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

    rampVolume(fromVol, toVol, durationMs, onComplete) {
      this.cancelFade();
      const token = this.fadeToken;
      const startTime = performance.now();

      const step = (now) => {
        if (token !== this.fadeToken) return;
        const t = Math.min(1, (now - startTime) / durationMs);
        const eased = 1 - Math.pow(1 - t, 2.2);
        this.audio.volume = Math.max(0, Math.min(1, fromVol + (toVol - fromVol) * eased));

        if (t < 1) {
          this.fadeRaf = requestAnimationFrame(step);
        } else {
          this.fadeRaf = null;
          if (onComplete) onComplete();
        }
      };

      this.fadeRaf = requestAnimationFrame(step);
    }

    async play() {
      this.initAnalyserIfAllowed();

      if (this.ended || (this.getDuration() > 0 && this.audio.currentTime >= this.getDuration() - 0.15)) {
        this.audio.currentTime = 0;
        this.ended = false;
      }

      const startVol = this.audio.paused ? 0 : this.audio.volume;
      this.audio.volume = startVol;

      try {
        await this.audio.play();
        this.playing = true;
        this.ended = false;
        this.rampVolume(startVol, TARGET_VOLUME, FADE_IN_MS);
        this.emitState();
      } catch (_err) {
        this.playing = false;
        this.emitState();
      }
    }

    pause() {
      if (!this.playing && this.audio.paused) return;
      this.playing = false;
      this.emitState();

      const currentVol = this.audio.volume;
      this.rampVolume(currentVol, 0, FADE_OUT_MS, () => {
        if (!this.playing) {
          this.audio.pause();
        }
      });
    }

    toggle() {
      if (this.playing) {
        this.pause();
      } else {
        this.play();
      }
    }

    restart() {
      this.ended = false;
      this.audio.currentTime = 0;
      this.play();
    }

    seekRatio(ratio) {
      const clamped = Math.max(0, Math.min(1, ratio));
      const dur = this.getDuration();
      if (dur > 0) {
        this.audio.currentTime = clamped * dur;
        this.ended = clamped >= 0.999;
      }
    }

    getCurrentTime() {
      return this.audio.currentTime || 0;
    }

    getDuration() {
      const d = this.audio.duration;
      return Number.isFinite(d) && d > 0 ? d : FALLBACK_DURATION;
    }

    getProgress() {
      const dur = this.getDuration();
      return dur > 0 ? Math.max(0, Math.min(1, this.getCurrentTime() / dur)) : 0;
    }

    getEnergy() {
      if (!this.playing) return 0;
      if (this.analyser && this.freqData) {
        this.analyser.getByteFrequencyData(this.freqData);
        let sum = 0;
        // Focus on warm bass + mid frequencies (bins 1..18)
        const count = Math.min(18, this.freqData.length);
        for (let i = 1; i < count; i++) {
          sum += this.freqData[i];
        }
        return (sum / (count - 1)) / 255;
      }
      // Subtle organic fallback pulse when on file://
      return 0.16 + 0.1 * Math.sin(this.getCurrentTime() * 3.8);
    }

    emitState() {
      if (this.onStateChange) {
        this.onStateChange({
          isPlaying: this.playing,
          isEnded: this.ended,
          progress: this.getProgress()
        });
      }
    }
  }

  return {
    AudioController
  };
})();
