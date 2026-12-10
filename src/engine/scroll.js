/**
 * Auto-scroll engine synced to audio progress with smooth pause deceleration.
 */
window.Valley = window.Valley || {};

window.Valley.ScrollEngine = class ScrollEngine {
  constructor() {
    this.currentY = window.scrollY || 0;
    this.velocity = 0;
    this.isPlaying = false;
    this.isCoasting = false;
    this.manualScrolledWhilePaused = false;
    this.lastProgrammaticY = this.currentY;
    this.pausedAtY = this.currentY;

    window.addEventListener(
      "scroll",
      () => {
        const y = window.scrollY || 0;
        if (Math.abs(y - this.lastProgrammaticY) > 3) {
          this.currentY = y;
          if (!this.isPlaying) {
            this.isCoasting = false;
            this.velocity = 0;
            if (Math.abs(y - this.pausedAtY) > 28) this.manualScrolledWhilePaused = true;
          }
        }
      },
      { passive: true }
    );
  }

  getMaxScroll() {
    return Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  }

  getScrollProgress() {
    return Math.max(0, Math.min(1, (window.scrollY || 0) / this.getMaxScroll()));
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
    const y = Math.max(0, Math.min(1, ratio)) * this.getMaxScroll();
    this.currentY = y;
    this.pausedAtY = y;
    this.lastProgrammaticY = y;
    this.velocity = 0;
    this.isCoasting = false;
    this.manualScrolledWhilePaused = false;
    window.scrollTo(0, y);
  }

  update(dt, audioProgress) {
    const maxScroll = this.getMaxScroll();

    if (this.isPlaying) {
      const targetY = Math.max(0, Math.min(1, audioProgress)) * maxScroll;
      const prevY = this.currentY;
      this.currentY = prevY + (targetY - prevY) * (1 - Math.exp(-7.5 * dt));
      this.velocity = dt > 0 ? (this.currentY - prevY) / dt : 0;
      this.lastProgrammaticY = this.currentY;
      window.scrollTo(0, this.currentY);
    } else if (this.isCoasting) {
      this.velocity *= Math.exp(-7.2 * dt);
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

    return { scrollProgress: this.currentY / maxScroll, velocity: this.velocity };
  }
};
