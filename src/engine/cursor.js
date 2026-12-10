/**
 * Liquid Gooey Cursor Effect
 * Smooth spring-chain metaball trail rendered through an SVG gooey filter,
 * with click splash droplets and adaptive night/day translucency.
 */
window.Valley = window.Valley || {};

window.Valley.LiquidCursor = class LiquidCursor {
  constructor(svgEl, groupEl, dropletEl) {
    this.svg = svgEl;
    this.group = groupEl;
    this.dropletEl = dropletEl;
    this.active = false;
    this.daylight = 0;
    this.target = { x: window.innerWidth / 2, y: window.innerHeight / 2 };

    const NS = "http://www.w3.org/2000/svg";
    this.blobs = Array.from({ length: 14 }, (_, i) => {
      const el = document.createElementNS(NS, "circle");
      const r = 16 * Math.pow(0.88, i);
      el.setAttribute("r", r.toFixed(1));
      el.setAttribute("cx", "-100");
      el.setAttribute("cy", "-100");
      this.group.appendChild(el);
      return { el, x: this.target.x, y: this.target.y, baseR: r };
    });

    this.splashes = [];
    this.lastTime = performance.now();

    window.addEventListener(
      "pointermove",
      (e) => {
        this.target.x = e.clientX;
        this.target.y = e.clientY;
        if (!this.active) {
          this.active = true;
          this.blobs.forEach((b) => {
            b.x = e.clientX;
            b.y = e.clientY;
          });
          this.svg.classList.add("is-active");
          this.dropletEl.classList.add("is-active");
        }
      },
      { passive: true }
    );

    window.addEventListener(
      "pointerdown",
      (e) => this.spawnSplash(e.clientX, e.clientY),
      { passive: true }
    );

    document.addEventListener("mouseleave", () => {
      this.active = false;
      this.svg.classList.remove("is-active");
      this.dropletEl.classList.remove("is-active");
    });
  }

  spawnSplash(x, y) {
    const NS = "http://www.w3.org/2000/svg";
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6 + Math.random() * 0.4;
      const spd = 95 + Math.random() * 75;
      const el = document.createElementNS(NS, "circle");
      el.setAttribute("r", "7");
      this.group.appendChild(el);
      this.splashes.push({ el, x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 1 });
    }
  }

  setDaylight(d) {
    this.daylight = Math.max(0, Math.min(1, d));
  }

  render(now) {
    const dt = Math.min(0.033, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    if (!this.active && this.splashes.length === 0) return;

    const lead = this.blobs[0];
    const follow = 1 - Math.exp(-26 * dt);
    lead.x += (this.target.x - lead.x) * follow;
    lead.y += (this.target.y - lead.y) * follow;

    // Velocity-stretched outer droplet ring
    const vx = this.target.x - lead.x;
    const vy = this.target.y - lead.y;
    const speed = Math.min(26, Math.hypot(vx, vy));
    const stretch = 1 + speed * 0.022;
    this.dropletEl.style.transform =
      `translate3d(${lead.x.toFixed(1)}px,${lead.y.toFixed(1)}px,0) translate(-50%,-50%) ` +
      `rotate(${Math.atan2(vy, vx).toFixed(3)}rad) scale(${stretch.toFixed(3)},${(1 / Math.sqrt(stretch)).toFixed(3)})`;

    // Spring-follow liquid chain
    const chainRate = 1 - Math.exp(-20 * dt);
    for (let i = 0; i < this.blobs.length; i++) {
      const b = this.blobs[i];
      if (i > 0) {
        b.x += (this.blobs[i - 1].x - b.x) * chainRate;
        b.y += (this.blobs[i - 1].y - b.y) * chainRate;
      }
      b.el.setAttribute("cx", b.x.toFixed(1));
      b.el.setAttribute("cy", b.y.toFixed(1));
    }

    for (let i = this.splashes.length - 1; i >= 0; i--) {
      const s = this.splashes[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.92;
      s.vy *= 0.92;
      s.life -= dt * 2.2;
      if (s.life <= 0) {
        s.el.remove();
        this.splashes.splice(i, 1);
      } else {
        s.el.setAttribute("cx", s.x.toFixed(1));
        s.el.setAttribute("cy", s.y.toFixed(1));
        s.el.setAttribute("r", (7 * s.life).toFixed(1));
      }
    }
  }
};
