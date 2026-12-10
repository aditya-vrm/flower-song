/**
 * Atmospheric Sky, Celestials, Clouds, Alpine Mountains & Waterfall Renderer.
 */
window.Valley = window.Valley || {};

window.Valley.LandscapeLayer = class LandscapeLayer {
  constructor(sprites) {
    this.sprites = sprites;
    this.stars = [];
    this.clouds = [];
    this.waterStreaks = [];
  }

  populate(w, h, rand) {
    const scale = window.Valley.utils.clamp(w / 1280, 0.65, 1.35);
    const { lerp } = window.Valley.utils;

    this.stars = Array.from({ length: Math.round(120 * scale) }, () => ({
      x: rand() * w,
      y: rand() * h * 1.15,
      r: lerp(0.6, 1.8, Math.pow(rand(), 2)),
      phase: rand() * Math.PI * 2,
      speed: lerp(1.0, 2.8, rand())
    }));

    this.clouds = Array.from({ length: 10 }, (_, i) => ({
      x: rand() * (w + 360) - 180,
      baseY: lerp(h * 0.08, h * 0.45, rand()),
      scale: lerp(0.7, 1.5, rand()),
      speed: lerp(6, 14, rand()),
      alpha: lerp(0.32, 0.68, rand()),
      pAnchor: lerp(0.22, 0.94, i / 10)
    }));

    this.waterStreaks = Array.from({ length: 34 }, () => ({
      lane: rand(),
      offset: rand(),
      speed: lerp(0.65, 1.35, rand()),
      len: lerp(0.14, 0.32, rand()),
      width: lerp(1.5, 4.0, rand()),
      alpha: lerp(0.35, 0.85, rand())
    }));
  }

  sampleSky(p) {
    const { smoothstep, lerp, lerpRGB } = window.Valley.utils;
    const frames = window.Valley.SKY_KEYFRAMES;

    for (let i = 0; i < frames.length - 1; i++) {
      const a = frames[i];
      const b = frames[i + 1];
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
    return frames[frames.length - 1];
  }

  drawSky(ctx, w, h, sky) {
    const { rgb } = window.Valley.utils;
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, rgb(sky.top));
    grad.addColorStop(0.54, rgb(sky.mid));
    grad.addColorStop(1, rgb(sky.bot));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  drawCelestials(ctx, w, h, p, t, sky) {
    const { clamp, lerp, smoothstep, bell, rgb } = window.Valley.utils;
    const night = clamp(1 - sky.daylight * 1.45, 0, 1);

    if (night > 0.02) {
      const scrollY = p * h * 0.45;
      ctx.save();
      for (const s of this.stars) {
        const y = ((s.y - scrollY) % (h * 0.85) + h * 0.85) % (h * 0.85);
        ctx.globalAlpha = night * (0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase))) * 0.85;
        ctx.fillStyle = "#f2f4ff";
        ctx.beginPath();
        ctx.arc(s.x, y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      const early = 1 - smoothstep(0.06, 0.24, p);
      const late = smoothstep(0.9, 0.99, p);
      const moonA = Math.max(early, late) * night;
      if (moonA > 0.03) {
        const mx = early > late ? w * 0.78 - p * 180 : w * 0.24 + (p - 0.9) * 140;
        const my = early > late ? h * 0.2 - p * h * 0.55 : h * 0.24 - (1 - p) * h * 0.2;
        const r = Math.min(w, h) * 0.038;
        ctx.save();
        ctx.globalAlpha = moonA * 0.65;
        ctx.drawImage(this.sprites.glowMoon, mx - r * 5.5, my - r * 5.5, r * 11, r * 11);
        ctx.globalAlpha = moonA * 0.92;
        ctx.fillStyle = "#f4eedc";
        ctx.beginPath();
        ctx.arc(mx, my, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = rgb(sky.top);
        ctx.beginPath();
        ctx.arc(mx + r * 0.38, my - r * 0.14, r * 0.88, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    const sunVis = smoothstep(0.27, 0.35, p) * (1 - smoothstep(0.88, 0.95, p));
    if (sunVis > 0.02) {
      const arc = clamp((p - 0.3) / 0.6, 0, 1);
      const sx = lerp(w * 0.18, w * 0.84, arc);
      const sy = h * 0.66 - Math.sin(arc * Math.PI) * h * 0.5;
      const sunR = Math.min(w, h) * 0.045;
      const golden = sky.daylight < 0.78;

      ctx.save();
      ctx.globalAlpha = sunVis;
      const grad = ctx.createRadialGradient(sx, sy, sunR * 0.2, sx, sy, sunR * 7);
      grad.addColorStop(0, golden ? "rgba(255,224,152,0.96)" : "rgba(255,248,220,0.96)");
      grad.addColorStop(0.22, golden ? "rgba(248,178,96,0.34)" : "rgba(255,242,196,0.28)");
      grad.addColorStop(1, "rgba(255,220,150,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, sunR * 7, 0, Math.PI * 2);
      ctx.fill();

      const beam = bell(p, 0.42, 0.14) * 0.13;
      if (beam > 0.01) {
        ctx.fillStyle = `rgba(255,236,185,${beam.toFixed(3)})`;
        for (let b = 0; b < 4; b++) {
          const a = 0.55 + b * 0.22 + Math.sin(t * 0.2 + b) * 0.02;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + Math.cos(a - 0.06) * h * 1.3, sy + Math.sin(a - 0.06) * h * 1.3);
          ctx.lineTo(sx + Math.cos(a + 0.06) * h * 1.3, sy + Math.sin(a + 0.06) * h * 1.3);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();
    }

    const cloudVis = smoothstep(0.24, 0.36, p) * (1 - smoothstep(0.88, 0.96, p));
    if (cloudVis > 0.02) {
      const col = sky.daylight > 0.72 ? [252, 254, 255] : p > 0.7 ? [248, 196, 168] : [248, 212, 196];
      ctx.save();
      ctx.fillStyle = rgb(col);
      for (const c of this.clouds) {
        const cx = ((c.x + t * c.speed) % (w + 360) + (w + 360)) % (w + 360) - 180;
        const cy = c.baseY + (c.pAnchor - p) * h * 0.65;
        if (cy < -120 || cy > h * 0.78) continue;
        const s = c.scale * 46;
        ctx.globalAlpha = cloudVis * c.alpha * 0.72;
        ctx.beginPath();
        ctx.arc(cx, cy, s, 0, Math.PI * 2);
        ctx.arc(cx + s * 0.85, cy - s * 0.2, s * 0.78, 0, Math.PI * 2);
        ctx.arc(cx - s * 0.82, cy + s * 0.08, s * 0.68, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  drawMountains(ctx, w, h, p, daylight) {
    const { smoothstep, lerp, lerpRGB, rgb } = window.Valley.utils;
    const vis = smoothstep(0.49, 0.59, p) * (1 - smoothstep(0.84, 0.95, p));
    if (vis <= 0.02) return;

    const slideY = (1 - smoothstep(0.51, 0.61, p)) * h * 0.42 - smoothstep(0.81, 0.94, p) * h * 0.28;
    const farCol = lerpRGB([18, 24, 42], [116, 146, 178], daylight);
    const midCol = lerpRGB([14, 20, 36], [78, 108, 138], daylight);
    const nearCol = lerpRGB([12, 18, 30], [48, 76, 84], daylight);
    const snowCol = lerpRGB([145, 160, 190], [244, 250, 255], daylight);

    ctx.save();
    ctx.globalAlpha = vis;

    const peaks = [[0.12, 0.34, 0.36, 0.36], [0.38, 0.26, 0.42, 0.42], [0.68, 0.31, 0.38, 0.38], [0.92, 0.36, 0.34, 0.32]];
    const pxShift = (p - 0.65) * 90;
    for (const [rx, ry, rw, snow] of peaks) {
      const px = rx * w - pxShift;
      const py = ry * h + slideY;
      const hw = rw * w * 0.55;
      const by = h * 0.88 + slideY;
      ctx.fillStyle = rgb(farCol);
      ctx.beginPath();
      ctx.moveTo(px - hw, by);
      ctx.lineTo(px, py);
      ctx.lineTo(px + hw, by);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = rgb(snowCol, 0.88);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - hw * snow * 0.65, lerp(py, by, snow * 0.7));
      ctx.lineTo(px - hw * 0.08, lerp(py, by, snow * 0.52));
      ctx.lineTo(px + hw * 0.12, lerp(py, by, snow * 0.68));
      ctx.lineTo(px + hw * snow * 0.62, lerp(py, by, snow * 0.62));
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = rgb(midCol);
    ctx.beginPath();
    ctx.moveTo(-60, h);
    [[0, 0.58], [0.18, 0.46], [0.34, 0.56], [0.52, 0.42], [0.72, 0.55], [0.88, 0.44], [1.06, 0.58]].forEach(([rx, ry]) => {
      ctx.lineTo(rx * w - (p - 0.65) * 56, ry * h + slideY * 0.8);
    });
    ctx.lineTo(w + 60, h);
    ctx.fill();

    ctx.fillStyle = rgb(nearCol);
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w + 24; x += 24) {
      ctx.lineTo(x, h * 0.69 + slideY * 0.65 - Math.sin(x * 0.0045 + p * 3.2) * 26 - Math.cos(x * 0.009 - p * 2) * 14);
    }
    ctx.lineTo(w, h);
    ctx.fill();
    ctx.restore();
  }

  drawWaterfall(ctx, w, h, p, t, daylight) {
    const { smoothstep, lerp, lerpRGB, rgb } = window.Valley.utils;
    const alpha = smoothstep(0.6, 0.655, p) * (1 - smoothstep(0.735, 0.795, p));
    if (alpha <= 0.02) return;

    const scrollY = -((p - 0.695) / 0.1) * h * 0.36;
    const cx = w * 0.56;
    const top = h * 0.34 + scrollY;
    const poolY = h * 0.74 + scrollY;
    const sw = Math.max(58, Math.min(118, w * 0.095));

    ctx.save();
    ctx.globalAlpha = alpha;

    ctx.fillStyle = rgb(lerpRGB([18, 22, 32], [58, 66, 78], daylight));
    ctx.beginPath();
    ctx.moveTo(cx - sw * 2.4, h);
    ctx.lineTo(cx - sw * 1.9, top + 36);
    ctx.lineTo(cx - sw * 0.9, top);
    ctx.lineTo(cx + sw * 1.15, top + 8);
    ctx.lineTo(cx + sw * 2.5, top + 56);
    ctx.lineTo(cx + sw * 3.1, h);
    ctx.fill();

    ctx.fillStyle = rgb(lerpRGB([24, 42, 32], [68, 108, 66], daylight));
    ctx.beginPath();
    ctx.ellipse(cx - sw * 0.95, top + 12, sw * 0.8, 16, -0.08, 0, Math.PI * 2);
    ctx.ellipse(cx + sw * 1.1, top + 20, sw * 0.95, 18, 0.1, 0, Math.PI * 2);
    ctx.fill();

    const fallH = Math.max(40, poolY - top);
    const wg = ctx.createLinearGradient(0, top, 0, poolY);
    wg.addColorStop(0, "rgba(182,228,245,0.85)");
    wg.addColorStop(0.45, "rgba(142,206,232,0.72)");
    wg.addColorStop(1, "rgba(226,246,255,0.9)");
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(cx - sw * 0.48, top);
    ctx.lineTo(cx + sw * 0.48, top + 4);
    ctx.lineTo(cx + sw * 0.62, poolY);
    ctx.lineTo(cx - sw * 0.58, poolY);
    ctx.fill();

    ctx.lineCap = "round";
    for (const st of this.waterStreaks) {
      const cyc = (st.offset + t * st.speed) % 1;
      const y1 = top + cyc * fallH;
      const y2 = Math.min(poolY, y1 + st.len * fallH);
      const sx = lerp(cx - sw * 0.44, cx + sw * 0.46, st.lane);
      ctx.strokeStyle = `rgba(246,252,255,${st.alpha.toFixed(2)})`;
      ctx.lineWidth = st.width;
      ctx.beginPath();
      ctx.moveTo(sx, y1);
      ctx.lineTo(sx + (st.lane - 0.5) * 6, y2);
      ctx.stroke();
    }

    const pg = ctx.createRadialGradient(cx, poolY + 12, 8, cx, poolY + 18, sw * 2.2);
    pg.addColorStop(0, "rgba(235,250,255,0.85)");
    pg.addColorStop(0.45, "rgba(104,184,208,0.5)");
    pg.addColorStop(1, "rgba(42,92,118,0)");
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.ellipse(cx, poolY + 14, sw * 2.1, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    for (let r = 0; r < 3; r++) {
      const rt = (t * 0.55 + r * 0.33) % 1;
      ctx.strokeStyle = `rgba(240,252,255,${((1 - rt) * 0.5).toFixed(2)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(cx, poolY + 10, sw * (0.55 + rt * 1.45), 6 + rt * 16, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ["rgba(245,145,145,0.16)", "rgba(245,205,130,0.16)", "rgba(165,232,175,0.15)", "rgba(145,200,245,0.16)"].forEach((col, i) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx - sw * 0.25, poolY + 8, sw * 1.15 - i * 4, Math.PI * 1.08, Math.PI * 1.82);
      ctx.stroke();
    });

    ctx.restore();
  }
};
