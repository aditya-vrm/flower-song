/**
 * Auto-Scroll Choreography Engine
 * Syncs vertical scroll position smoothly to audio.currentTime / audio.duration
 * using requestAnimationFrame, with gentle deceleration on pause and seamless
 * resumption from the exact current position.
 */
window.ValleyScroll = (function () {
  "use strict";

  class ScrollEngine {
    constructor() {
      this.currentY = window.scrollY || 0;
      this.velocity = 0;
      this.isPlaying = false;
      this.isCoasting = false;
      this.manualScrolledWhilePaused = false;
      this.lastProgrammaticY = this.currentY;
      this.pausedAtY = this.currentY;

      this.onManualScroll = this.onManualScroll.bind(this);
      window.addEventListener("scroll", this.onManualScroll, { passive: true });
    }

    getMaxScroll() {
      return Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    }

    getScrollProgress() {
      return Math.max(0, Math.min(1, (window.scrollY || 0) / this.getMaxScroll()));
    }

    onManualScroll() {
      const y = window.scrollY || 0;
      // Distinguish user wheel/touch/scrollbar movement from programmatic scrollTo
      if (Math.abs(y - this.lastProgrammaticY) > 3) {
        this.currentY = y;
        if (!this.isPlaying) {
          this.isCoasting = false;
          this.velocity = 0;
          if (Math.abs(y - this.pausedAtY) > 28) {
            this.manualScrolledWhilePaused = true;
          }
        }
      }
    }

    setPlaying(playing) {
      if (playing === this.isPlaying) return;
      this.isPlaying = playing;

      if (playing) {
        this.isCoasting = false;
        this.currentY = window.scrollY || 0;
        this.lastProgrammaticY = this.currentY;
      } else {
        this.isCoasting = true;
        this.pausedAtY = this.currentY;
        this.manualScrolledWhilePaused = false;
      }
    }

    consumeManualScrollFlag() {
      const flag = this.manualScrolledWhilePaused;
      this.manualScrolledWhilePaused = false;
      return flag;
    }

    jumpToRatio(ratio) {
      const targetY = Math.max(0, Math.min(1, ratio)) * this.getMaxScroll();
      this.currentY = targetY;
      this.pausedAtY = targetY;
      this.lastProgrammaticY = targetY;
      this.velocity = 0;
      this.isCoasting = false;
      this.manualScrolledWhilePaused = false;
      window.scrollTo(0, targetY);
    }

    update(dt, audioProgress) {
      const maxScroll = this.getMaxScroll();

      if (this.isPlaying) {
        const targetY = Math.max(0, Math.min(1, audioProgress)) * maxScroll;
        const prevY = this.currentY;
        const alpha = 1 - Math.exp(-7.5 * dt);
        this.currentY = prevY + (targetY - prevY) * alpha;
        this.velocity = dt > 0 ? (this.currentY - prevY) / dt : 0;

        this.lastProgrammaticY = this.currentY;
        window.scrollTo(0, this.currentY);
      } else if (this.isCoasting) {
        // Smooth deceleration on pause
        const decay = Math.exp(-7.2 * dt);
        this.velocity *= decay;
        this.currentY = Math.max(0, Math.min(maxScroll, this.currentY + this.velocity * dt));
        this.pausedAtY = this.currentY;
        this.lastProgrammaticY = this.currentY;
        window.scrollTo(0, this.currentY);

        if (Math.abs(this.velocity) < 1.5) {
          this.velocity = 0;
          this.isCoasting = false;
        }
      } else {
        this.currentY = window.scrollY || 0;
        this.velocity = 0;
      }

      return {
        scrollProgress: this.currentY / maxScroll,
        velocity: this.velocity
      };
    }

    destroy() {
      window.removeEventListener("scroll", this.onManualScroll);
    }
  }

  return {
    ScrollEngine
  };
})();
