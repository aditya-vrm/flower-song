/**
 * Valley World Renderer: combines LandscapeLayer with scrolling hillside terraces,
 * 3-layer parallax flowers & grass, drifting petals, daylight wildlife, and fireflies.
 */
window.Valley = window.Valley || {};

window.Valley.ValleyRenderer = class ValleyRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.sprites = window.Valley.createSpriteLibrary();
    this.landscape = new window.Valley.LandscapeLayer(this.sprites);

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.scrollProgress = 0;
    this.audioEnergy = 0;
    this.daylight = 0;
    this.startTime = performance.now();
    this.lastTime = this.startTime;
    this.elapsed = 0;

    this.resize();
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.populate();
  }

  setState({ scrollProgress, audioEnergy }) {
    const { clamp } = window.Valley.utils;
    if (typeof scrollProgress === "number") this.scrollProgress = clamp(scrollProgress, 0, 1);
    if (typeof audioEnergy === "number") this.audioEnergy = audioEnergy;
  }

  populate() {
    const { clamp, lerp, mulberry32 } = window.Valley.utils;
    const rand = mulberry32(20261210);
    const w = this.width;
    const h = this.height;
    const density = clamp(w / 1280, 0.65, 1.35);

    this.landscape.populate(w, h, rand);

    // 12 scrolling hillside terraces
    this.terraces = Array.from({ length: 12 }, (_, i) => ({
      pAnchor: (i + 0.5) / 12,
      seed: rand() * 10,
      amp: lerp(18, 42, rand()),
      freq: lerp(0.003, 0.0055, rand()),
      blooms: Array.from({ length: Math.round(15 * density) }, () => ({
        xNorm: rand(),
        hOff: lerp(14, 42, rand()),
        scale: lerp(0.18, 0.32, rand()),
        sprite: this.sprites.sharp[Math.floor(rand() * this.sprites.sharp.length)],
        phase: rand() * Math.PI * 2
      }))
    }));

    // 3 parallax flower layers
    this.flowers = [];
    [
      [0, Math.round(40 * density), 0.2, 0.4, 0.21, 0.32, 0.52],
      [1, Math.round(46 * density), 0.18, 0.42, 0.32, 0.48, 0.88],
      [2, Math.round(30 * density), 0.13, 0.34, 0.46, 0.64, 0.98]
    ].forEach(([layer, count, minH, maxH, sMin, sMax, alpha]) => {
      const pool = layer === 0 ? this.sprites.far : this.sprites.sharp;
      for (let i = 0; i < count; i++) {
        const span = w + 360;
        this.flowers.push({
          layer,
          x: -180 + (i / count) * span + (rand() - 0.5) * (span / count) * 0.85,
          heightRatio: lerp(minH, maxH, rand()),
          scale: lerp(sMin, sMax, rand()),
          alpha: alpha * lerp(0.88, 1.0, rand()),
          curve: (rand() - 0.5) * 42,
          phase: rand() * Math.PI * 2,
          speed: lerp(0.65, 1.18, rand()),
          amp: lerp(6, 15, rand()) * (0.65 + layer * 0.25),
          tilt: (rand() - 0.5) * 0.35,
          delay: rand() * 1.35 + layer * 0.12,
          duration: lerp(1.1, 1.75, rand()),
          sprite: pool[Math.floor(rand() * pool.length)],
          hasLeaf: rand() > 0.32,
          leafSide: rand() > 0.5 ? 1 : -1,
          leafPos: lerp(0.32, 0.62, rand())
        });
      }
    });

    this.grass = Array.from({ length: Math.round(200 * density) }, (_, i) => {
      const layer = i % 3;
      return {
        layer,
        x: -90 + rand() * (w + 180),
        height: lerp(30, layer === 2 ? 120 : 90, Math.pow(rand(), 1.25)),
        width: lerp(2.2, 5.0, rand()),
        lean: (rand() - 0.5) * 26,
        phase: rand() * Math.PI * 2,
        speed: lerp(0.9, 1.6, rand()),
        delay: rand() * 0.8
      };
    });

    this.fireflies = Array.from({ length: Math.round(60 * density) }, () => ({
      x: rand() * w,
      y: lerp(h * 0.14, h * 0.94, rand()),
      r: lerp(1.3, 2.7, rand()),
      glow: lerp(16, 36, rand()),
      vx: (rand() - 0.5) * 14,
      vy: -lerp(3, 12, rand()),
      phase: rand() * Math.PI * 2,
      speed: lerp(1.2, 2.8, rand()),
      warm: rand() > 0.25
    }));

    this.petals = Array.from({ length: 46 }, () => ({
      x: rand() * (w + 200) - 100,
      y: rand() * h,
      vx: lerp(42, 98, rand()),
      vy: lerp(16, 44, rand()),
      size: lerp(9, 17, rand()),
      rot: rand() * Math.PI * 2,
      rotSpeed: (rand() - 0.5) * 2.4,
      fPhase: rand() * Math.PI * 2,
      fSpeed: lerp(2.0, 4.2, rand()),
      sprite: this.sprites.petals[Math.floor(rand() * this.sprites.petals.length)],
      alpha: lerp(0.45, 0.9, rand())
    }));

    const bfCols = ["#f4c2cc", "#f6dc82", "#b9d9f5", "#e8a87c"];
    this.butterflies = Array.from({ length: 12 }, (_, i) => ({
      x: rand() * w,
      y: lerp(h * 0.35, h * 0.82, rand()),
      vx: lerp(18, 42, rand()) * (rand() > 0.5 ? 1 : -1),
      phase: rand() * Math.PI * 2,
      flap: lerp(8, 13, rand()),
      size: lerp(7, 12, rand()),
      color: bfCols[i % bfCols.length]
    }));

    this.birds = Array.from({ length: 9 }, () => ({
      x: rand() * w,
      y: lerp(h * 0.14, h * 0.38, rand()),
      speed: lerp(16, 32, rand()),
      phase: rand() * Math.PI * 2,
      size: lerp(5, 9, rand())
    }));
  }

  drawTerraces(p, wind, t, daylight) {
    const { ctx, width: w, height: h } = this;
    const { smoothstep, lerpRGB, rgb } = window.Valley.utils;
    const cEven = lerpRGB([14, 18, 30], [42, 74, 52], daylight);
    const cOdd = lerpRGB([10, 14, 24], [30, 56, 40], daylight);
    const stemCol = rgb(lerpRGB([36, 56, 34], [64, 108, 48], daylight), 0.8);

    this.terraces.forEach((tr, i) => {
      const bandY = h * 0.72 + (tr.pAnchor - p) * h * 4.5;
      if (bandY < h * 0.36 || bandY > h * 1.25) return;
      const fade = smoothstep(h * 0.36, h * 0.56, bandY) * (1 - smoothstep(h * 0.96, h * 1.22, bandY));
      if (fade <= 0.02) return;

      const ridgeYAt = (x) => bandY - Math.sin(x * tr.freq + tr.seed) * tr.amp - Math.cos(x * tr.freq * 0.5 - tr.seed) * tr.amp * 0.45;

      ctx.save();
      ctx.globalAlpha = fade * 0.82;
      ctx.fillStyle = rgb(i % 2 === 0 ? cEven : cOdd);
      ctx.beginPath();
      ctx.moveTo(0, h + 20);
      for (let x = 0; x <= w + 28; x += 28) ctx.lineTo(x, ridgeYAt(x));
      ctx.lineTo(w, h + 20);
      ctx.fill();

      ctx.strokeStyle = stemCol;
      ctx.lineWidth = 1.2;
      for (const b of tr.blooms) {
        const bx = b.xNorm * w;
        const ry = ridgeYAt(bx);
        const sway = Math.sin(t * 1.2 + b.phase) * 5 * wind;
        const ty = ry - b.hOff;
        ctx.beginPath();
        ctx.moveTo(bx, ry + 4);
        ctx.quadraticCurveTo(bx + sway * 0.4, (ry + ty) * 0.5, bx + sway, ty);
        ctx.stroke();
        const sz = 110 * b.scale;
        ctx.drawImage(b.sprite, bx + sway - sz / 2, ty - sz / 2, sz, sz);
      }
      ctx.restore();
    });
  }

  drawMeadowLayer(layer, wind, t, daylight) {
    const { ctx, width: w, height: h, scrollProgress: p } = this;
    const { clamp, easeOutCubic, easeOutBack, bell, lerpRGB, rgb } = window.Valley.utils;
    const shift = (p - 0.5) * (layer === 0 ? 85 : layer === 1 ? 175 : 290);

    const gCol = lerpRGB([[20, 34, 18], [30, 52, 24], [42, 70, 32]][layer], [[46, 86, 40], [62, 112, 48], [78, 134, 56]][layer], daylight);
    ctx.save();
    ctx.fillStyle = rgb(gCol);
    for (const g of this.grass) {
      if (g.layer !== layer) continue;
      const open = easeOutCubic((this.elapsed - g.delay) / 1.05);
      const x = g.x - shift;
      if (open <= 0.01 || x < -40 || x > w + 40) continue;
      const sway = Math.sin(t * g.speed + g.phase + x * 0.008) * 7 * wind + (wind - 1) * 14;
      const bh = g.height * open;
      const by = h + 6;
      const tx = x + g.lean * open + sway;
      const cpx = x + g.lean * 0.45 + sway * 0.38;
      ctx.beginPath();
      ctx.moveTo(x - g.width * 0.5, by);
      ctx.quadraticCurveTo(cpx - g.width * 0.22, by - bh * 0.55, tx, by - bh);
      ctx.quadraticCurveTo(cpx + g.width * 0.22, by - bh * 0.55, x + g.width * 0.5, by);
      ctx.fill();
    }
    ctx.restore();

    const sCol = rgb(lerpRGB([[36, 54, 32], [48, 78, 38], [62, 98, 46]][layer], [[58, 98, 48], [76, 128, 56], [92, 148, 62]][layer], daylight), layer === 0 ? 0.78 : 0.94);
    const clear = bell(p, 0.67, 0.14) * 0.08;

    for (const f of this.flowers) {
      if (f.layer !== layer) continue;
      const grow = easeOutCubic((this.elapsed - f.delay) / f.duration);
      const x = f.x - shift;
      if (grow <= 0.01 || x < -90 || x > w + 90) continue;

      const curH = h * clamp(f.heightRatio - clear, 0.1, 0.48) * grow;
      if (curH < 12) continue;

      const by = h + 8;
      const sway = Math.sin(t * f.speed + f.phase + x * 0.005) * f.amp * wind + (wind - 1) * 22;
      const tx = x + f.curve * 0.45 + sway;
      const ty = by - curH;
      const cp1x = x + f.curve * 0.25 + sway * 0.2;
      const cp2x = x + f.curve * 0.55 + sway * 0.65;

      ctx.save();
      ctx.globalAlpha = f.alpha;
      ctx.strokeStyle = sCol;
      ctx.lineWidth = 1.25 + layer * 0.55;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x, by);
      ctx.bezierCurveTo(cp1x, by - curH * 0.38, cp2x, by - curH * 0.72, tx, ty);
      ctx.stroke();

      if (f.hasLeaf && grow > 0.45) {
        const lt = f.leafPos;
        const mt = 1 - lt;
        const lx = mt * mt * mt * x + 3 * mt * mt * lt * cp1x + 3 * mt * lt * lt * cp2x + lt * lt * lt * tx;
        const ly = mt * mt * mt * by + 3 * mt * mt * lt * (by - curH * 0.38) + 3 * mt * lt * lt * (by - curH * 0.72) + lt * lt * lt * ty;
        const ll = (15 + layer * 6) * clamp((grow - 0.45) / 0.45, 0, 1);
        ctx.fillStyle = sCol;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.quadraticCurveTo(lx + f.leafSide * ll * 0.65, ly - ll * 0.45, lx + f.leafSide * ll, ly - ll * 0.15);
        ctx.quadraticCurveTo(lx + f.leafSide * ll * 0.55, ly + ll * 0.22, lx, ly);
        ctx.fill();
      }

      const bloom = (grow - 0.68) / 0.32;
      if (bloom > 0) {
        const sz = 152 * easeOutBack(bloom) * f.scale;
        ctx.translate(tx, ty);
        ctx.rotate(f.tilt + sway * 0.0085);
        ctx.drawImage(f.sprite, -sz / 2, -sz / 2, sz, sz);
      }
      ctx.restore();
    }
  }

  drawParticles(dt, p, wind, t, daylight) {
    const { ctx, width: w, height: h } = this;
    const { clamp, smoothstep, bell } = window.Valley.utils;

    // Loose wind petals
    const surge = Math.max(bell(p, 0.46, 0.1), bell(p, 0.79, 0.11));
    const petalCount = Math.floor(this.petals.length * (0.12 + 0.88 * surge));
    for (let i = 0; i < petalCount; i++) {
      const pt = this.petals[i];
      pt.x += (pt.vx * wind + Math.sin(t * 0.9 + pt.fPhase) * 14) * dt;
      pt.y += pt.vy * (0.85 + wind * 0.25) * dt;
      pt.rot += pt.rotSpeed * dt;
      pt.fPhase += pt.fSpeed * dt;
      if (pt.x > w + 60 || pt.y > h + 50) {
        pt.x = i % 2 === 0 ? -40 : Math.random() * w * 0.85 - 80;
        pt.y = i % 2 === 0 ? Math.random() * h * 0.85 : -30;
      }
      ctx.save();
      ctx.globalAlpha = pt.alpha * clamp(0.35 + surge * 0.85, 0.3, 1);
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(pt.fPhase)));
      ctx.drawImage(pt.sprite, -pt.size / 2, -pt.size / 2, pt.size, pt.size);
      ctx.restore();
    }

    // Daylight birds & butterflies
    if (daylight > 0.35) {
      const lifeA = smoothstep(0.35, 0.65, daylight);
      ctx.save();
      ctx.strokeStyle = `rgba(38,52,74,${(lifeA * 0.55).toFixed(2)})`;
      ctx.lineWidth = 1.4;
      for (const b of this.birds) {
        b.x = (b.x + b.speed * dt) % (w + 120);
        const bx = b.x - 60;
        const by = b.y + Math.sin(t * 0.9 + b.phase) * 8;
        const flap = Math.sin(t * 4.2 + b.phase) * b.size * 0.45;
        ctx.beginPath();
        ctx.moveTo(bx - b.size, by + flap);
        ctx.quadraticCurveTo(bx - b.size * 0.4, by - b.size * 0.35, bx, by);
        ctx.quadraticCurveTo(bx + b.size * 0.4, by - b.size * 0.35, bx + b.size, by + flap);
        ctx.stroke();
      }
      for (const bf of this.butterflies) {
        bf.x += bf.vx * dt;
        bf.y += Math.sin(t * 2.1 + bf.phase) * 24 * dt;
        if (bf.x < -30) bf.x = w + 25;
        if (bf.x > w + 30) bf.x = -25;
        const span = Math.abs(Math.sin(t * bf.flap + bf.phase));
        ctx.globalAlpha = lifeA * 0.85;
        ctx.fillStyle = bf.color;
        ctx.save();
        ctx.translate(bf.x, bf.y);
        ctx.beginPath();
        ctx.ellipse(-bf.size * 0.42 * span, 0, bf.size * 0.52 * span + 1, bf.size * 0.38, -0.3, 0, Math.PI * 2);
        ctx.ellipse(bf.size * 0.42 * span, 0, bf.size * 0.52 * span + 1, bf.size * 0.38, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    // Nocturnal fireflies
    const ffVis = clamp(1 - daylight * 1.1, 0.12, 1);
    const ffCount = Math.floor(this.fireflies.length * (0.35 + 0.65 * ffVis));
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < ffCount; i++) {
      const ff = this.fireflies[i];
      ff.x = (ff.x + (ff.vx + (wind - 1) * 16 + Math.sin(t * 0.7 + ff.phase) * 8) * dt + w + 60) % (w + 60) - 30;
      ff.y = (ff.y + (ff.vy + Math.cos(t * 0.5 + ff.phase) * 5) * dt + h + 60) % (h + 60) - 30;
      const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * ff.speed + ff.phase));
      const glow = ff.glow * (0.85 + pulse * 0.35);
      ctx.globalAlpha = clamp(pulse * ffVis * (0.65 + this.audioEnergy * 0.35), 0, 0.95);
      ctx.drawImage(ff.warm ? this.sprites.glowWarm : this.sprites.glowPollen, ff.x - glow / 2, ff.y - glow / 2, glow, glow);
      ctx.fillStyle = ff.warm ? "#fff4cf" : "#f7efe1";
      ctx.beginPath();
      ctx.arc(ff.x, ff.y, ff.r * (0.8 + pulse * 0.35), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  render(now) {
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.elapsed = (now - this.startTime) / 1000;

    const p = this.scrollProgress;
    const t = this.elapsed;
    const sky = this.landscape.sampleSky(p);
    this.daylight = sky.daylight;

    const { bell } = window.Valley.utils;
    const wind = 1.0 + Math.max(bell(p, 0.46, 0.1), bell(p, 0.79, 0.11)) * 1.15 + Math.sin(t * 0.35) * 0.12 + this.audioEnergy * 0.16;

    this.landscape.drawSky(this.ctx, this.width, this.height, sky);
    this.landscape.drawCelestials(this.ctx, this.width, this.height, p, t, sky);
    this.landscape.drawMountains(this.ctx, this.width, this.height, p, sky.daylight);
    this.landscape.drawWaterfall(this.ctx, this.width, this.height, p, t, sky.daylight);
    this.drawTerraces(p, wind, t, sky.daylight);

    this.drawMeadowLayer(0, wind, t, sky.daylight);
    this.drawMeadowLayer(1, wind, t, sky.daylight);
    this.drawMeadowLayer(2, wind, t, sky.daylight);

    this.drawParticles(dt, p, wind, t, sky.daylight);
  }
};
