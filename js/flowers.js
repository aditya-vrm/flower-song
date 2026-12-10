/**
 * Procedural Valley of Flowers — 12-Chapter Vertical Scrolling World
 * Transitions smoothly from starry Midnight through Rose Dawn, Golden Sunrise,
 * Bright Daylight Meadow, Alpine Mountains, Cascading Waterfall, Blossom Wind,
 * Crimson Sunset, and back to a Starlit Finale Horizon — with real vertical
 * camera parallax so scrolling is unmistakably visible at all times.
 */
window.ValleyCanvas = (function () {
  "use strict";

  const { buildLibrary, mulberry32 } = window.ValleySprites;

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  }

  function easeOutBack(t) {
    const c1 = 1.45;
    const c3 = c1 + 1;
    const x = clamp(t, 0, 1);
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  function bell(p, center, width) {
    const d = (p - center) / width;
    return Math.exp(-d * d);
  }

  function lerpRGB(a, b, t) {
    return [
      Math.round(lerp(a[0], b[0], t)),
      Math.round(lerp(a[1], b[1], t)),
      Math.round(lerp(a[2], b[2], t))
    ];
  }

  function rgbStr(c, alpha) {
    if (typeof alpha === "number") {
      return `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${alpha.toFixed(3)})`;
    }
    return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
  }

  // 12 atmospheric sky keyframes across scrollProgress 0.0 -> 1.0
  const SKY_KEYFRAMES = [
    { p: 0.0, top: [5, 6, 11], mid: [8, 10, 19], bot: [13, 16, 28], daylight: 0.0 },       // 01 Midnight Awakening
    { p: 0.09, top: [8, 12, 28], mid: [15, 22, 48], bot: [24, 34, 66], daylight: 0.04 },   // 02 Astral Meadow
    { p: 0.18, top: [20, 18, 44], mid: [44, 32, 68], bot: [84, 52, 82], daylight: 0.14 },  // 03 Pre-Dawn Mist
    { p: 0.27, top: [38, 32, 66], mid: [112, 58, 88], bot: [216, 128, 112], daylight: 0.35 }, // 04 Rose Dawn
    { p: 0.36, top: [54, 84, 130], mid: [206, 136, 102], bot: [246, 206, 132], daylight: 0.68 }, // 05 Golden Sunrise
    { p: 0.45, top: [68, 132, 188], mid: [134, 186, 226], bot: [216, 236, 250], daylight: 0.94 }, // 06 Morning Breeze
    { p: 0.54, top: [46, 118, 184], mid: [108, 180, 228], bot: [204, 234, 248], daylight: 1.0 },  // 07 Sunlit Day Meadow
    { p: 0.63, top: [54, 120, 178], mid: [122, 178, 218], bot: [212, 232, 244], daylight: 0.96 }, // 08 Alpine Mountains
    { p: 0.72, top: [46, 106, 158], mid: [110, 168, 208], bot: [198, 228, 238], daylight: 0.92 }, // 09 Great Waterfall
    { p: 0.80, top: [68, 100, 140], mid: [156, 134, 154], bot: [228, 176, 144], daylight: 0.65 }, // 10 Blossom Wind
    { p: 0.89, top: [34, 34, 68], mid: [124, 62, 92], bot: [226, 136, 92], daylight: 0.32 },     // 11 Crimson Sunset
    { p: 1.0, top: [8, 11, 22], mid: [15, 20, 38], bot: [24, 30, 52], daylight: 0.02 }          // 12 Starlit Finale
  ];

  class ValleyRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d", { alpha: false });
      this.sprites = buildLibrary();

      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.scrollProgress = 0;
      this.scrollVelocity = 0;
      this.audioEnergy = 0;
      this.isPlaying = false;
      this.daylight = 0;

      this.startTime = performance.now();
      this.lastTime = this.startTime;
      this.elapsed = 0;

      this.stars = [];
      this.clouds = [];
      this.terraces = [];
      this.flowers = [];
      this.grass = [];
      this.fireflies = [];
      this.petals = [];
      this.butterflies = [];
      this.birds = [];
      this.waterStreaks = [];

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

      this.populateWorld();
    }

    setState({ scrollProgress, scrollVelocity, audioEnergy, isPlaying }) {
      if (typeof scrollProgress === "number") this.scrollProgress = clamp(scrollProgress, 0, 1);
      if (typeof scrollVelocity === "number") this.scrollVelocity = scrollVelocity;
      if (typeof audioEnergy === "number") this.audioEnergy = audioEnergy;
      if (typeof isPlaying === "boolean") this.isPlaying = isPlaying;
    }

    getDaylight() {
      return this.daylight;
    }

    sampleSky(p) {
      for (let i = 0; i < SKY_KEYFRAMES.length - 1; i++) {
        const a = SKY_KEYFRAMES[i];
        const b = SKY_KEYFRAMES[i + 1];
        if (p >= a.p && p <= b.p) {
          const t = smoothstep(a.p, b.p, p);
          return {
            top: lerpRGB(a.top, b.top, t),
            mid: lerpRGB(a.mid, b.mid, t),
            bot: lerpRGB(a.bot, b.bot, t),
            daylight: lerp(a.daylight, b.daylight, t)
          };
        }
      }
      const last = SKY_KEYFRAMES[SKY_KEYFRAMES.length - 1];
      return { top: last.top, mid: last.mid, bot: last.bot, daylight: last.daylight };
    }

    populateWorld() {
      const rand = mulberry32(20261210);
      const w = this.width;
      const h = this.height;
      const densityScale = clamp(w / 1280, 0.65, 1.35);

      this.stars = [];
      this.clouds = [];
      this.terraces = [];
      this.flowers = [];
      this.grass = [];
      this.fireflies = [];
      this.petals = [];
      this.butterflies = [];
      this.birds = [];
      this.waterStreaks = [];

      // Starfield
      const starCount = Math.round(130 * densityScale);
      for (let i = 0; i < starCount; i++) {
        this.stars.push({
          x: rand() * w,
          y: rand() * h * 1.15,
          r: lerp(0.6, 1.9, Math.pow(rand(), 2)),
          phase: rand() * Math.PI * 2,
          speed: lerp(1.0, 2.8, rand())
        });
      }

      // Soft drifting clouds across daytime/dawn/sunset
      const cloudCount = 11;
      for (let i = 0; i < cloudCount; i++) {
        this.clouds.push({
          x: rand() * (w + 400) - 200,
          baseY: lerp(h * 0.08, h * 0.48, rand()),
          scale: lerp(0.7, 1.6, rand()),
          speed: lerp(6, 15, rand()),
          alpha: lerp(0.32, 0.7, rand()),
          pAnchor: lerp(0.22, 0.94, i / cloudCount)
        });
      }

      // 12 scrolling hillside terraces so vertical motion is unmistakably visible
      for (let i = 0; i < 12; i++) {
        const pAnchor = (i + 0.5) / 12;
        const miniBlooms = [];
        const count = Math.round(16 * densityScale);
        for (let b = 0; b < count; b++) {
          const sp = this.sprites.sharp[Math.floor(rand() * this.sprites.sharp.length)];
          miniBlooms.push({
            xNorm: rand(),
            hOffset: lerp(14, 42, rand()),
            scale: lerp(0.18, 0.32, rand()),
            sprite: sp.canvas,
            phase: rand() * Math.PI * 2
          });
        }
        this.terraces.push({
          pAnchor,
          seedOffset: rand() * 10,
          amp: lerp(18, 42, rand()),
          freq: lerp(0.003, 0.0055, rand()),
          miniBlooms
        });
      }

      // Foreground & mid-ground lush flower layers
      const layerSpecs = [
        { layer: 0, count: Math.round(42 * densityScale), minH: 0.2, maxH: 0.4, scaleMin: 0.21, scaleMax: 0.32, alpha: 0.52 },
        { layer: 1, count: Math.round(48 * densityScale), minH: 0.18, maxH: 0.42, scaleMin: 0.32, scaleMax: 0.48, alpha: 0.88 },
        { layer: 2, count: Math.round(32 * densityScale), minH: 0.13, maxH: 0.34, scaleMin: 0.46, scaleMax: 0.64, alpha: 0.98 }
      ];

      layerSpecs.forEach((spec) => {
        for (let i = 0; i < spec.count; i++) {
          const span = w + 360;
          const x = -180 + (i / spec.count) * span + (rand() - 0.5) * (span / spec.count) * 0.85;
          const spriteList = spec.layer === 0 ? this.sprites.far : this.sprites.sharp;
          const spriteObj = spriteList[Math.floor(rand() * spriteList.length)];

          this.flowers.push({
            layer: spec.layer,
            x,
            baseHeightRatio: lerp(spec.minH, spec.maxH, rand()),
            scale: lerp(spec.scaleMin, spec.scaleMax, rand()),
            alpha: spec.alpha * lerp(0.88, 1.0, rand()),
            curveBias: (rand() - 0.5) * 42,
            swayPhase: rand() * Math.PI * 2,
            swaySpeed: lerp(0.65, 1.18, rand()),
            swayAmp: lerp(6, 15, rand()) * (0.65 + spec.layer * 0.25),
            headTilt: (rand() - 0.5) * 0.35,
            growDelay: rand() * 1.35 + spec.layer * 0.12,
            growDuration: lerp(1.1, 1.75, rand()),
            sprite: spriteObj.canvas,
            hasLeaf: rand() > 0.32,
            leafSide: rand() > 0.5 ? 1 : -1,
            leafPos: lerp(0.32, 0.62, rand())
          });
        }
      });

      // Grass blades
      const grassCount = Math.round(210 * densityScale);
      for (let i = 0; i < grassCount; i++) {
        const layer = i % 3;
        this.grass.push({
          layer,
          x: -90 + rand() * (w + 180),
          height: lerp(30, layer === 2 ? 120 : 90, Math.pow(rand(), 1.25)),
          width: lerp(2.2, 5.0, rand()),
          lean: (rand() - 0.5) * 26,
          phase: rand() * Math.PI * 2,
          speed: lerp(0.9, 1.6, rand()),
          shade: rand(),
          growDelay: rand() * 0.8
        });
      }

      // Fireflies
      const fireflyCount = Math.round(64 * densityScale);
      for (let i = 0; i < fireflyCount; i++) {
        this.fireflies.push({
          x: rand() * w,
          y: lerp(h * 0.14, h * 0.94, rand()),
          radius: lerp(1.3, 2.7, rand()),
          glowSize: lerp(16, 36, rand()),
          vx: (rand() - 0.5) * 14,
          vy: -lerp(3, 12, rand()),
          phase: rand() * Math.PI * 2,
          pulseSpeed: lerp(1.2, 2.8, rand()),
          warmth: rand() > 0.25 ? "warm" : "pollen"
        });
      }

      // Loose drifting petals
      for (let i = 0; i < 48; i++) {
        this.petals.push({
          x: rand() * (w + 200) - 100,
          y: rand() * h,
          vx: lerp(42, 98, rand()),
          vy: lerp(16, 44, rand()),
          size: lerp(9, 17, rand()),
          rot: rand() * Math.PI * 2,
          rotSpeed: (rand() - 0.5) * 2.4,
          flutterPhase: rand() * Math.PI * 2,
          flutterSpeed: lerp(2.0, 4.2, rand()),
          sprite: this.sprites.petals[Math.floor(rand() * this.sprites.petals.length)],
          alpha: lerp(0.45, 0.9, rand())
        });
      }

      // Daytime butterflies
      const butterflyPalette = ["#f4c2cc", "#f6dc82", "#b9d9f5", "#e8a87c"];
      for (let i = 0; i < 12; i++) {
        this.butterflies.push({
          x: rand() * w,
          y: lerp(h * 0.35, h * 0.82, rand()),
          vx: lerp(18, 42, rand()) * (rand() > 0.5 ? 1 : -1),
          vyPhase: rand() * Math.PI * 2,
          flapSpeed: lerp(8, 13, rand()),
          size: lerp(7, 12, rand()),
          color: butterflyPalette[i % butterflyPalette.length]
        });
      }

      // Distant birds in morning/day/mountains
      for (let i = 0; i < 9; i++) {
        this.birds.push({
          x: rand() * w,
          y: lerp(h * 0.14, h * 0.38, rand()),
          speed: lerp(16, 32, rand()),
          wingPhase: rand() * Math.PI * 2,
          size: lerp(5, 9, rand())
        });
      }

      // Animated waterfall water streaks
      for (let i = 0; i < 38; i++) {
        this.waterStreaks.push({
          lane: rand(),
          offset: rand(),
          speed: lerp(0.65, 1.35, rand()),
          len: lerp(0.14, 0.34, rand()),
          width: lerp(1.5, 4.2, rand()),
          alpha: lerp(0.35, 0.85, rand())
        });
      }
    }

    drawSky(sky) {
      const { ctx, width: w, height: h } = this;
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, rgbStr(sky.top));
      grad.addColorStop(0.54, rgbStr(sky.mid));
      grad.addColorStop(1, rgbStr(sky.bot));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    drawStarsAndMoon(p, t, daylight) {
      const { ctx, width: w, height: h } = this;
      const nightStrength = clamp(1 - daylight * 1.45, 0, 1);
      if (nightStrength <= 0.02) return;

      // Stars scroll gently upward as you travel from midnight to dawn
      const starScrollY = p * h * 0.45;
      ctx.save();
      for (let i = 0; i < this.stars.length; i++) {
        const s = this.stars[i];
        const y = ((s.y - starScrollY) % (h * 0.85) + h * 0.85) % (h * 0.85);
        const twinkle = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
        ctx.globalAlpha = nightStrength * twinkle * 0.85;
        ctx.fillStyle = "#f2f4ff";
        ctx.beginPath();
        ctx.arc(s.x, y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Crescent moon in early night (0..0.22) and returning subtly at finale (0.91..1.0)
      const earlyMoon = 1 - smoothstep(0.06, 0.24, p);
      const lateMoon = smoothstep(0.90, 0.99, p);
      const moonAlpha = Math.max(earlyMoon, lateMoon) * nightStrength;
      if (moonAlpha > 0.03) {
        const mx = earlyMoon > lateMoon ? w * 0.78 - p * 180 : w * 0.24 + (p - 0.9) * 140;
        const my = earlyMoon > lateMoon ? h * 0.2 - p * h * 0.55 : h * 0.24 - (1 - p) * h * 0.2;
        const r = Math.min(w, h) * 0.038;

        ctx.save();
        ctx.globalAlpha = moonAlpha * 0.65;
        ctx.drawImage(this.sprites.glowMoon, mx - r * 5.5, my - r * 5.5, r * 11, r * 11);

        ctx.globalAlpha = moonAlpha * 0.92;
        ctx.fillStyle = "#f4eedc";
        ctx.beginPath();
        ctx.arc(mx, my, r, 0, Math.PI * 2);
        ctx.fill();

        // Crescent cutout matched to upper sky color
        const sky = this.sampleSky(p);
        ctx.fillStyle = rgbStr(sky.top);
        ctx.beginPath();
        ctx.arc(mx + r * 0.38, my - r * 0.14, r * 0.88, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    drawSunAndClouds(p, t, daylight) {
      const { ctx, width: w, height: h } = this;

      // Sun trajectory from sunrise (0.31) -> high noon (0.55) -> sunset (0.91)
      const sunVisibility = smoothstep(0.27, 0.35, p) * (1 - smoothstep(0.88, 0.95, p));
      if (sunVisibility > 0.02) {
        const sunArc = clamp((p - 0.30) / 0.60, 0, 1);
        const sx = lerp(w * 0.18, w * 0.84, sunArc);
        const sy = h * 0.66 - Math.sin(sunArc * Math.PI) * h * 0.5;
        const sunR = Math.min(w, h) * 0.045;

        const isGolden = daylight < 0.78;
        const coreCol = isGolden ? "rgba(255, 224, 152, 0.96)" : "rgba(255, 248, 220, 0.96)";
        const haloCol = isGolden ? "rgba(248, 178, 96, 0.34)" : "rgba(255, 242, 196, 0.28)";

        ctx.save();
        ctx.globalAlpha = sunVisibility;
        const grad = ctx.createRadialGradient(sx, sy, sunR * 0.2, sx, sy, sunR * 7);
        grad.addColorStop(0, coreCol);
        grad.addColorStop(0.22, haloCol);
        grad.addColorStop(1, "rgba(255, 220, 150, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sx, sy, sunR * 7, 0, Math.PI * 2);
        ctx.fill();

        // Subtle volumetric diagonal sunbeams during sunrise & sunlit meadow
        const beamStrength = bell(p, 0.42, 0.14) * 0.14;
        if (beamStrength > 0.01) {
          for (let b = 0; b < 4; b++) {
            const angle = 0.55 + b * 0.22 + Math.sin(t * 0.2 + b) * 0.02;
            ctx.fillStyle = `rgba(255, 236, 185, ${beamStrength.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx + Math.cos(angle - 0.06) * h * 1.3, sy + Math.sin(angle - 0.06) * h * 1.3);
            ctx.lineTo(sx + Math.cos(angle + 0.06) * h * 1.3, sy + Math.sin(angle + 0.06) * h * 1.3);
            ctx.closePath();
            ctx.fill();
          }
        }
        ctx.restore();
      }

      // Soft drifting clouds (scroll vertically + horizontally)
      const cloudVis = smoothstep(0.24, 0.36, p) * (1 - smoothstep(0.88, 0.96, p));
      if (cloudVis > 0.02) {
        const cloudColor = daylight > 0.72
          ? [252, 254, 255]
          : p > 0.7
            ? [248, 196, 168]
            : [248, 212, 196];

        ctx.save();
        for (let i = 0; i < this.clouds.length; i++) {
          const c = this.clouds[i];
          const cx = ((c.x + t * c.speed) % (w + 360) + (w + 360)) % (w + 360) - 180;
          const cy = c.baseY + (c.pAnchor - p) * h * 0.65;
          if (cy < -120 || cy > h * 0.78) continue;

          ctx.globalAlpha = cloudVis * c.alpha * 0.72;
          ctx.fillStyle = rgbStr(cloudColor);
          const s = c.scale * 46;
          ctx.beginPath();
          ctx.arc(cx, cy, s, 0, Math.PI * 2);
          ctx.arc(cx + s * 0.85, cy - s * 0.2, s * 0.78, 0, Math.PI * 2);
          ctx.arc(cx - s * 0.82, cy + s * 0.08, s * 0.68, 0, Math.PI * 2);
          ctx.arc(cx + s * 1.45, cy + s * 0.14, s * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    drawMountainLandscape(p, daylight) {
      const { ctx, width: w, height: h } = this;

      // Mountain presence rises dramatically in Chapter 8-10 (p ~ 0.52 -> 0.88)
      const mountainVis = smoothstep(0.49, 0.59, p) * (1 - smoothstep(0.84, 0.95, p));
      // Vertical scroll entrance from bottom & gradual exit upward
      const mountainSlideY = (1 - smoothstep(0.51, 0.61, p)) * h * 0.42 - smoothstep(0.81, 0.94, p) * h * 0.28;

      if (mountainVis > 0.02) {
        const farPeakCol = lerpRGB([18, 24, 42], [116, 146, 178], daylight);
        const midPeakCol = lerpRGB([14, 20, 36], [78, 108, 138], daylight);
        const nearRidgeCol = lerpRGB([12, 18, 30], [48, 76, 84], daylight);
        const snowCol = lerpRGB([145, 160, 190], [244, 250, 255], daylight);

        const peaks = [
          { x: 0.12, y: 0.34, width: 0.36, snow: 0.36 },
          { x: 0.38, y: 0.26, width: 0.42, snow: 0.42 },
          { x: 0.68, y: 0.31, width: 0.38, snow: 0.38 },
          { x: 0.92, y: 0.36, width: 0.34, snow: 0.32 }
        ];

        ctx.save();
        ctx.globalAlpha = mountainVis;

        // Far snow-capped alpine peaks
        const parallaxX1 = (p - 0.65) * 90;
        peaks.forEach((pk) => {
          const px = pk.x * w - parallaxX1;
          const py = pk.y * h + mountainSlideY;
          const halfW = pk.width * w * 0.55;
          const baseY = h * 0.88 + mountainSlideY;

          ctx.fillStyle = rgbStr(farPeakCol);
          ctx.beginPath();
          ctx.moveTo(px - halfW, baseY);
          ctx.lineTo(px, py);
          ctx.lineTo(px + halfW, baseY);
          ctx.closePath();
          ctx.fill();

          // Snow cap
          ctx.fillStyle = rgbStr(snowCol, 0.88);
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px - halfW * pk.snow * 0.65, lerp(py, baseY, pk.snow * 0.7));
          ctx.lineTo(px - halfW * 0.08, lerp(py, baseY, pk.snow * 0.52));
          ctx.lineTo(px + halfW * 0.12, lerp(py, baseY, pk.snow * 0.68));
          ctx.lineTo(px + halfW * pk.snow * 0.62, lerp(py, baseY, pk.snow * 0.62));
          ctx.closePath();
          ctx.fill();
        });

        // Mid mountain ridge with pine silhouette
        const parallaxX2 = (p - 0.65) * 160;
        ctx.fillStyle = rgbStr(midPeakCol);
        ctx.beginPath();
        ctx.moveTo(-60, h);
        const ridgePoints = [
          [0.0, 0.58],
          [0.18, 0.46],
          [0.34, 0.56],
          [0.52, 0.42],
          [0.72, 0.55],
          [0.88, 0.44],
          [1.06, 0.58]
        ];
        ridgePoints.forEach(([rx, ry]) => {
          ctx.lineTo(rx * w - parallaxX2 * 0.35, ry * h + mountainSlideY * 0.8);
        });
        ctx.lineTo(w + 60, h);
        ctx.closePath();
        ctx.fill();

        // Near evergreen foothills
        ctx.fillStyle = rgbStr(nearRidgeCol);
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w + 24; x += 24) {
          const y =
            h * 0.69 +
            mountainSlideY * 0.65 -
            Math.sin(x * 0.0045 + p * 3.2) * 26 -
            Math.cos(x * 0.009 - p * 2.0) * 14;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
      }
    }

    drawWaterfallScene(p, t, daylight) {
      const { ctx, width: w, height: h } = this;

      // Chapter 9: The Great Waterfall (active smoothly across p = 0.60 .. 0.79)
      const wfAlpha = smoothstep(0.60, 0.655, p) * (1 - smoothstep(0.735, 0.795, p));
      if (wfAlpha <= 0.02) return;

      // Vertical scroll motion: enters from bottom (+0.45h), centers at p=0.695, exits upward (-0.38h)
      const rel = (p - 0.695) / 0.1;
      const scrollY = -rel * h * 0.36;

      const cliffX = w * 0.56;
      const cliffTop = h * 0.34 + scrollY;
      const poolY = h * 0.74 + scrollY;
      const streamW = Math.max(58, Math.min(118, w * 0.095));

      const rockDark = lerpRGB([18, 22, 32], [58, 66, 78], daylight);
      const rockMid = lerpRGB([28, 34, 48], [86, 94, 108], daylight);
      const mossCol = lerpRGB([24, 42, 32], [68, 108, 66], daylight);

      ctx.save();
      ctx.globalAlpha = wfAlpha;

      // Rugged cliff face behind & flanking waterfall
      ctx.fillStyle = rgbStr(rockDark);
      ctx.beginPath();
      ctx.moveTo(cliffX - streamW * 2.4, h);
      ctx.lineTo(cliffX - streamW * 1.9, cliffTop + 36);
      ctx.lineTo(cliffX - streamW * 0.9, cliffTop);
      ctx.lineTo(cliffX + streamW * 1.15, cliffTop + 8);
      ctx.lineTo(cliffX + streamW * 2.5, cliffTop + 56);
      ctx.lineTo(cliffX + streamW * 3.1, h);
      ctx.closePath();
      ctx.fill();

      // Cliff rock facets
      ctx.fillStyle = rgbStr(rockMid, 0.68);
      ctx.beginPath();
      ctx.moveTo(cliffX - streamW * 1.7, poolY + 40);
      ctx.lineTo(cliffX - streamW * 1.35, cliffTop + 44);
      ctx.lineTo(cliffX - streamW * 0.55, cliffTop + 14);
      ctx.lineTo(cliffX - streamW * 0.55, poolY + 10);
      ctx.closePath();
      ctx.fill();

      // Mossy cliff top ledge
      ctx.fillStyle = rgbStr(mossCol);
      ctx.beginPath();
      ctx.ellipse(cliffX - streamW * 0.95, cliffTop + 12, streamW * 0.8, 16, -0.08, 0, Math.PI * 2);
      ctx.ellipse(cliffX + streamW * 1.1, cliffTop + 20, streamW * 0.95, 18, 0.1, 0, Math.PI * 2);
      ctx.fill();

      // Main waterfall column gradient
      const fallHeight = Math.max(40, poolY - cliffTop);
      const waterGrad = ctx.createLinearGradient(0, cliffTop, 0, poolY);
      waterGrad.addColorStop(0, "rgba(182, 228, 245, 0.85)");
      waterGrad.addColorStop(0.45, "rgba(142, 206, 232, 0.72)");
      waterGrad.addColorStop(1, "rgba(226, 246, 255, 0.9)");

      ctx.fillStyle = waterGrad;
      ctx.beginPath();
      ctx.moveTo(cliffX - streamW * 0.48, cliffTop);
      ctx.lineTo(cliffX + streamW * 0.48, cliffTop + 4);
      ctx.lineTo(cliffX + streamW * 0.62, poolY);
      ctx.lineTo(cliffX - streamW * 0.58, poolY);
      ctx.closePath();
      ctx.fill();

      // Animated falling foam streaks inside the cascade
      for (let i = 0; i < this.waterStreaks.length; i++) {
        const st = this.waterStreaks[i];
        const cycle = (st.offset + t * st.speed) % 1;
        const sy1 = cliffTop + cycle * fallHeight;
        const sy2 = Math.min(poolY, sy1 + st.len * fallHeight);
        const sx = lerp(cliffX - streamW * 0.44, cliffX + streamW * 0.46, st.lane);

        ctx.strokeStyle = `rgba(246, 252, 255, ${st.alpha.toFixed(2)})`;
        ctx.lineWidth = st.width;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(sx, sy1);
        ctx.lineTo(sx + (st.lane - 0.5) * 6, sy2);
        ctx.stroke();
      }

      // Splash pool at waterfall base
      const poolGrad = ctx.createRadialGradient(cliffX, poolY + 12, 8, cliffX, poolY + 18, streamW * 2.2);
      poolGrad.addColorStop(0, "rgba(235, 250, 255, 0.85)");
      poolGrad.addColorStop(0.4, "rgba(104, 184, 208, 0.55)");
      poolGrad.addColorStop(1, "rgba(42, 92, 118, 0)");
      ctx.fillStyle = poolGrad;
      ctx.beginPath();
      ctx.ellipse(cliffX, poolY + 14, streamW * 2.1, 28, 0, 0, Math.PI * 2);
      ctx.fill();

      // Expanding water ripples
      for (let r = 0; r < 3; r++) {
        const ripT = (t * 0.55 + r * 0.33) % 1;
        ctx.strokeStyle = `rgba(240, 252, 255, ${((1 - ripT) * 0.55).toFixed(2)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(cliffX, poolY + 10, streamW * (0.55 + ripT * 1.45), 6 + ripT * 16, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Rising sunlit mist plumes + subtle rainbow arc
      for (let m = 0; m < 5; m++) {
        const mx = cliffX + Math.sin(t * 0.8 + m * 1.4) * (streamW * 0.85);
        const my = poolY - 6 - ((t * 18 + m * 14) % 44);
        const mistR = 32 + m * 10;
        const mg = ctx.createRadialGradient(mx, my, 4, mx, my, mistR);
        mg.addColorStop(0, "rgba(244, 250, 255, 0.32)");
        mg.addColorStop(1, "rgba(244, 250, 255, 0)");
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(mx, my, mistR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Delicate rainbow mist arc
      const rainbowColors = [
        "rgba(245, 145, 145, 0.16)",
        "rgba(245, 205, 130, 0.16)",
        "rgba(165, 232, 175, 0.15)",
        "rgba(145, 200, 245, 0.16)"
      ];
      rainbowColors.forEach((col, idx) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cliffX - streamW * 0.25, poolY + 8, streamW * 1.15 - idx * 4, Math.PI * 1.08, Math.PI * 1.82);
        ctx.stroke();
      });

      ctx.restore();
    }

    drawScrollingTerraces(p, windStrength, t, daylight) {
      const { ctx, width: w, height: h } = this;

      const hillBase = lerpRGB([14, 18, 30], [42, 74, 52], daylight);
      const hillDeep = lerpRGB([10, 14, 24], [30, 56, 40], daylight);

      for (let i = 0; i < this.terraces.length; i++) {
        const tr = this.terraces[i];
        // Map terrace pAnchor relative to current scrollProgress so hills physically scroll upward!
        const deltaP = tr.pAnchor - p;
        const bandY = h * 0.72 + deltaP * h * 4.5;

        if (bandY < h * 0.36 || bandY > h * 1.25) continue;

        const fade = smoothstep(h * 0.36, h * 0.56, bandY) * (1 - smoothstep(h * 0.96, h * 1.22, bandY));
        if (fade <= 0.02) continue;

        ctx.save();
        ctx.globalAlpha = fade * 0.82;
        ctx.fillStyle = rgbStr(i % 2 === 0 ? hillBase : hillDeep);
        ctx.beginPath();
        ctx.moveTo(0, h + 20);
        const step = Math.max(24, Math.floor(w / 36));
        for (let x = 0; x <= w + step; x += step) {
          const y =
            bandY -
            Math.sin(x * tr.freq + tr.seedOffset) * tr.amp -
            Math.cos(x * tr.freq * 0.5 - tr.seedOffset) * (tr.amp * 0.45);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h + 20);
        ctx.closePath();
        ctx.fill();

        // Draw terrace mini blooms riding on the scrolling hill ridge!
        for (let b = 0; b < tr.miniBlooms.length; b++) {
          const mb = tr.miniBlooms[b];
          const bx = mb.xNorm * w;
          const ridgeY =
            bandY -
            Math.sin(bx * tr.freq + tr.seedOffset) * tr.amp -
            Math.cos(bx * tr.freq * 0.5 - tr.seedOffset) * (tr.amp * 0.45);
          const sway = Math.sin(t * 1.2 + mb.phase) * 5 * windStrength;
          const topY = ridgeY - mb.hOffset;

          ctx.strokeStyle = rgbStr(lerpRGB([36, 56, 34], [64, 108, 48], daylight), 0.8);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(bx, ridgeY + 4);
          ctx.quadraticCurveTo(bx + sway * 0.4, (ridgeY + topY) * 0.5, bx + sway, topY);
          ctx.stroke();

          const size = 110 * mb.scale;
          ctx.drawImage(mb.sprite, bx + sway - size / 2, topY - size / 2, size, size);
        }

        ctx.restore();
      }
    }

    drawGrassLayer(layer, windStrength, t, daylight) {
      const { ctx, height: h, scrollProgress: p } = this;
      const parallaxShift = (p - 0.5) * (layer === 0 ? 75 : layer === 1 ? 150 : 240);

      const nightGreens = [
        [20, 34, 18],
        [30, 52, 24],
        [42, 70, 32]
      ];
      const dayGreens = [
        [46, 86, 40],
        [62, 112, 48],
        [78, 134, 56]
      ];
      const baseCol = lerpRGB(nightGreens[layer], dayGreens[layer], daylight);

      ctx.save();
      ctx.fillStyle = rgbStr(baseCol);
      for (let i = 0; i < this.grass.length; i++) {
        const g = this.grass[i];
        if (g.layer !== layer) continue;

        const openT = easeOutCubic((this.elapsed - g.growDelay) / 1.05);
        if (openT <= 0.01) continue;

        const x = g.x - parallaxShift;
        if (x < -40 || x > this.width + 40) continue;

        const sway =
          Math.sin(t * g.speed + g.phase + x * 0.008) * (7 * windStrength) +
          (windStrength - 1) * 14;
        const bladeH = g.height * openT;
        const baseY = h + 6;
        const tipX = x + g.lean * openT + sway;
        const tipY = baseY - bladeH;
        const cpX = x + (g.lean * 0.45 + sway * 0.38);
        const cpY = baseY - bladeH * 0.55;

        ctx.beginPath();
        ctx.moveTo(x - g.width * 0.5, baseY);
        ctx.quadraticCurveTo(cpX - g.width * 0.22, cpY, tipX, tipY);
        ctx.quadraticCurveTo(cpX + g.width * 0.22, cpY, x + g.width * 0.5, baseY);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    drawFlowerLayer(layer, windStrength, t, daylight) {
      const { ctx, height: h, width: w, scrollProgress: p } = this;
      const parallaxFactor = layer === 0 ? 90 : layer === 1 ? 185 : 310;
      const parallaxShift = (p - 0.5) * parallaxFactor;

      const nightStems = [
        [36, 54, 32],
        [48, 78, 38],
        [62, 98, 46]
      ];
      const dayStems = [
        [58, 98, 48],
        [76, 128, 56],
        [92, 148, 62]
      ];
      const stemCol = rgbStr(lerpRGB(nightStems[layer], dayStems[layer], daylight), layer === 0 ? 0.78 : 0.94);

      // Gentle vertical rhythm across chapters so foreground clears slightly for mountains/waterfall
      const mountainClear = bell(p, 0.67, 0.14) * 0.08;

      for (let i = 0; i < this.flowers.length; i++) {
        const f = this.flowers[i];
        if (f.layer !== layer) continue;

        const stemGrow = easeOutCubic((this.elapsed - f.growDelay) / f.growDuration);
        if (stemGrow <= 0.01) continue;

        const x = f.x - parallaxShift;
        if (x < -90 || x > w + 90) continue;

        const targetHeightRatio = clamp(f.baseHeightRatio - mountainClear, 0.1, 0.48);
        const currentH = h * targetHeightRatio * stemGrow;
        if (currentH < 12) continue;

        const baseY = h + 8;
        const sway =
          Math.sin(t * f.swaySpeed + f.swayPhase + x * 0.005) * (f.swayAmp * windStrength) +
          (windStrength - 1) * 22;

        const tipX = x + f.curveBias * 0.45 + sway;
        const tipY = baseY - currentH;
        const cp1X = x + f.curveBias * 0.25 + sway * 0.2;
        const cp1Y = baseY - currentH * 0.38;
        const cp2X = x + f.curveBias * 0.55 + sway * 0.65;
        const cp2Y = baseY - currentH * 0.72;

        ctx.save();
        ctx.globalAlpha = f.alpha;

        ctx.strokeStyle = stemCol;
        ctx.lineWidth = layer === 0 ? 1.25 : layer === 1 ? 1.85 : 2.35;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x, baseY);
        ctx.bezierCurveTo(cp1X, cp1Y, cp2X, cp2Y, tipX, tipY);
        ctx.stroke();

        if (f.hasLeaf && stemGrow > 0.45) {
          const lt = f.leafPos;
          const mt = 1 - lt;
          const lx =
            mt * mt * mt * x +
            3 * mt * mt * lt * cp1X +
            3 * mt * lt * lt * cp2X +
            lt * lt * lt * tipX;
          const ly =
            mt * mt * mt * baseY +
            3 * mt * mt * lt * cp1Y +
            3 * mt * lt * lt * cp2Y +
            lt * lt * lt * tipY;

          const leafLen = (15 + layer * 6) * clamp((stemGrow - 0.45) / 0.45, 0, 1);
          const dir = f.leafSide;

          ctx.fillStyle = stemCol;
          ctx.beginPath();
          ctx.moveTo(lx, ly);
          ctx.quadraticCurveTo(lx + dir * leafLen * 0.65, ly - leafLen * 0.45, lx + dir * leafLen, ly - leafLen * 0.15);
          ctx.quadraticCurveTo(lx + dir * leafLen * 0.55, ly + leafLen * 0.22, lx, ly);
          ctx.fill();
        }

        const bloomRaw = (stemGrow - 0.68) / 0.32;
        if (bloomRaw > 0) {
          const bloomScale = easeOutBack(bloomRaw) * f.scale;
          const headSize = 152 * bloomScale;
          const tilt = f.headTilt + sway * 0.0085;

          ctx.translate(tipX, tipY);
          ctx.rotate(tilt);
          ctx.drawImage(f.sprite, -headSize / 2, -headSize / 2, headSize, headSize);
        }

        ctx.restore();
      }
    }

    updateAndDrawPetals(dt, p, windStrength) {
      const { ctx, width: w, height: h } = this;
      // Surge in Chapter 6 (Morning Breeze) and Chapter 10 (Blossom Wind Valley)
      const breezeSurge = Math.max(bell(p, 0.46, 0.1), bell(p, 0.79, 0.11));
      const activeCount = Math.floor(this.petals.length * (0.12 + 0.88 * breezeSurge));

      for (let i = 0; i < activeCount; i++) {
        const pt = this.petals[i];
        pt.x += (pt.vx * windStrength + Math.sin(this.elapsed * 0.9 + pt.flutterPhase) * 14) * dt;
        pt.y += pt.vy * (0.85 + windStrength * 0.25) * dt;
        pt.rot += pt.rotSpeed * dt;
        pt.flutterPhase += pt.flutterSpeed * dt;

        if (pt.x > w + 60 || pt.y > h + 50) {
          if (i % 2 === 0) {
            pt.x = -40;
            pt.y = Math.random() * h * 0.85;
          } else {
            pt.x = Math.random() * w * 0.85 - 80;
            pt.y = -30;
          }
        }

        const flutterScale = 0.35 + 0.65 * Math.abs(Math.cos(pt.flutterPhase));
        ctx.save();
        ctx.globalAlpha = pt.alpha * clamp(0.35 + breezeSurge * 0.85, 0.3, 1);
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        ctx.scale(1, flutterScale);
        ctx.drawImage(pt.sprite, -pt.size / 2, -pt.size / 2, pt.size, pt.size);
        ctx.restore();
      }
    }

    updateAndDrawDayLife(dt, p, t, daylight) {
      const { ctx, width: w, height: h } = this;
      if (daylight <= 0.35) return;

      const lifeAlpha = smoothstep(0.35, 0.65, daylight);

      // Distant birds gliding in morning/mountains
      ctx.save();
      ctx.strokeStyle = `rgba(38, 52, 74, ${(lifeAlpha * 0.55).toFixed(2)})`;
      ctx.lineWidth = 1.4;
      for (let i = 0; i < this.birds.length; i++) {
        const b = this.birds[i];
        b.x = (b.x + b.speed * dt) % (w + 120);
        const bx = b.x - 60;
        const by = b.y + Math.sin(t * 0.9 + b.wingPhase) * 8;
        const flap = Math.sin(t * 4.2 + b.wingPhase) * b.size * 0.45;
        ctx.beginPath();
        ctx.moveTo(bx - b.size, by + flap);
        ctx.quadraticCurveTo(bx - b.size * 0.4, by - b.size * 0.35, bx, by);
        ctx.quadraticCurveTo(bx + b.size * 0.4, by - b.size * 0.35, bx + b.size, by + flap);
        ctx.stroke();
      }
      ctx.restore();

      // Butterflies fluttering over sunlit meadow
      ctx.save();
      for (let i = 0; i < this.butterflies.length; i++) {
        const bf = this.butterflies[i];
        bf.x += bf.vx * dt;
        bf.y += Math.sin(t * 2.1 + bf.vyPhase) * 24 * dt;
        if (bf.x < -30) bf.x = w + 25;
        if (bf.x > w + 30) bf.x = -25;

        const wingSpan = Math.abs(Math.sin(t * bf.flapSpeed + bf.vyPhase));
        ctx.globalAlpha = lifeAlpha * 0.85;
        ctx.fillStyle = bf.color;
        ctx.save();
        ctx.translate(bf.x, bf.y);
        ctx.beginPath();
        ctx.ellipse(-bf.size * 0.42 * wingSpan, 0, bf.size * 0.52 * wingSpan + 1, bf.size * 0.38, -0.3, 0, Math.PI * 2);
        ctx.ellipse(bf.size * 0.42 * wingSpan, 0, bf.size * 0.52 * wingSpan + 1, bf.size * 0.38, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    updateAndDrawFireflies(dt, p, windStrength, t, daylight) {
      const { ctx, width: w, height: h } = this;
      const fireflyVis = clamp(1 - daylight * 1.1, 0.12, 1);
      const count = Math.floor(this.fireflies.length * (0.35 + 0.65 * fireflyVis));

      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      for (let i = 0; i < count; i++) {
        const ff = this.fireflies[i];
        ff.x += (ff.vx + (windStrength - 1) * 16 + Math.sin(t * 0.7 + ff.phase) * 8) * dt;
        ff.y += (ff.vy + Math.cos(t * 0.5 + ff.phase) * 5) * dt;

        if (ff.y < -30) ff.y = h + 20;
        if (ff.y > h + 30) ff.y = -20;
        if (ff.x < -30) ff.x = w + 20;
        if (ff.x > w + 30) ff.x = -20;

        const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * ff.pulseSpeed + ff.phase));
        const alpha = pulse * fireflyVis * (0.65 + this.audioEnergy * 0.35);
        const sprite = ff.warmth === "warm" ? this.sprites.glowWarm : this.sprites.glowPollen;
        const glow = ff.glowSize * (0.85 + pulse * 0.35);

        ctx.globalAlpha = clamp(alpha, 0, 0.95);
        ctx.drawImage(sprite, ff.x - glow / 2, ff.y - glow / 2, glow, glow);

        ctx.fillStyle = ff.warmth === "warm" ? "#fff4cf" : "#f7efe1";
        ctx.beginPath();
        ctx.arc(ff.x, ff.y, ff.radius * (0.8 + pulse * 0.35), 0, Math.PI * 2);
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

      const sky = this.sampleSky(p);
      this.daylight = sky.daylight;

      const breezeBoost = Math.max(bell(p, 0.46, 0.1), bell(p, 0.79, 0.11));
      const windStrength = 1.0 + breezeBoost * 1.15 + Math.sin(t * 0.35) * 0.12 + this.audioEnergy * 0.16;

      // 1. Dynamic sky gradient (Midnight -> Dawn -> Day -> Sunset -> Starlight)
      this.drawSky(sky);

      // 2. Stars & crescent moon
      this.drawStarsAndMoon(p, t, sky.daylight);

      // 3. Sun, volumetric sunbeams & drifting clouds
      this.drawSunAndClouds(p, t, sky.daylight);

      // 4. Layered Alpine Mountains & pine foothills
      this.drawMountainLandscape(p, sky.daylight);

      // 5. Animated Cascading Waterfall, splash pool, mist & rainbow
      this.drawWaterfallScene(p, t, sky.daylight);

      // 6. Scrolling hillside flower terraces (visibly scrolling upward as you descend!)
      this.drawScrollingTerraces(p, windStrength, t, sky.daylight);

      // 7. Three parallax foreground meadow layers
      this.drawGrassLayer(0, windStrength, t, sky.daylight);
      this.drawFlowerLayer(0, windStrength, t, sky.daylight);

      this.drawGrassLayer(1, windStrength, t, sky.daylight);
      this.drawFlowerLayer(1, windStrength, t, sky.daylight);

      this.updateAndDrawPetals(dt, p, windStrength);

      this.drawGrassLayer(2, windStrength, t, sky.daylight);
      this.drawFlowerLayer(2, windStrength, t, sky.daylight);

      // 8. Daylight birds & butterflies / Nighttime fireflies
      this.updateAndDrawDayLife(dt, p, t, sky.daylight);
      this.updateAndDrawFireflies(dt, p, windStrength, t, sky.daylight);
    }
  }

  return {
    ValleyRenderer
  };
})();
