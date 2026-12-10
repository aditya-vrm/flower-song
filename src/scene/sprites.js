/**
 * Pre-rendered offscreen botanical & glow sprites for 60fps Canvas performance.
 */
window.Valley = window.Valley || {};

window.Valley.createSpriteLibrary = function () {
  const { mulberry32 } = window.Valley.utils;

  const PALETTES = {
    blushPink: { base: "#e8a8b4", tip: "#f5ccd4", inner: "#c97b8b", center: "#d9a54c", dark: "#8f6123" },
    cream: { base: "#efe7d6", tip: "#faf6ec", inner: "#d2c6b0", center: "#d69e3d", dark: "#8c5f1c" },
    coral: { base: "#df8174", tip: "#f0a799", inner: "#b5564d", center: "#3b231d", dark: "#21120e" },
    butterYellow: { base: "#e8be52", tip: "#f6d97e", inner: "#c49229", center: "#322016", dark: "#1c100a" },
    lavender: { base: "#b9a7cc", tip: "#d5c9e3", inner: "#8c78a3", center: "#dfc077", dark: "#8f6f2b" },
    rosePoppy: { base: "#cb5f63", tip: "#e28382", inner: "#8d323a", center: "#24161a", dark: "#140b0e" }
  };

  function makeCanvas(size) {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    return c;
  }

  function drawCenter(ctx, coreR, pal, isSunflower) {
    const grad = ctx.createRadialGradient(-coreR * 0.2, -coreR * 0.2, coreR * 0.1, 0, 0, coreR);
    grad.addColorStop(0, pal.center);
    grad.addColorStop(1, pal.dark);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, coreR, 0, Math.PI * 2);
    ctx.fill();

    const dots = isSunflower ? 26 : 12;
    ctx.fillStyle = isSunflower ? "rgba(218,166,74,0.36)" : "rgba(255,238,195,0.42)";
    for (let i = 0; i < dots; i++) {
      const a = i * 2.39996;
      const d = coreR * 0.78 * Math.sqrt((i + 0.5) / dots);
      ctx.beginPath();
      ctx.arc(Math.cos(a) * d, Math.sin(a) * d, Math.max(0.8, coreR * 0.09), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPetalRing(ctx, count, r, wRatio, notched, pal, rand, offsetAngle = 0) {
    for (let i = 0; i < count; i++) {
      const angle = offsetAngle + (i * Math.PI * 2) / count + (rand() - 0.5) * 0.07;
      const len = r * (0.85 + rand() * 0.13);
      const w = len * wRatio;

      ctx.save();
      ctx.rotate(angle);
      const grad = ctx.createLinearGradient(0, -len * 0.12, 0, -len);
      grad.addColorStop(0, pal.inner);
      grad.addColorStop(0.42, pal.base);
      grad.addColorStop(1, pal.tip);
      ctx.fillStyle = grad;

      ctx.beginPath();
      ctx.moveTo(0, 0);
      if (notched) {
        ctx.bezierCurveTo(-w * 0.85, -len * 0.35, -w, -len * 0.88, -w * 0.28, -len * 0.96);
        ctx.quadraticCurveTo(0, -len * 0.89, w * 0.28, -len * 0.96);
        ctx.bezierCurveTo(w, -len * 0.88, w * 0.85, -len * 0.35, 0, 0);
      } else {
        ctx.bezierCurveTo(-w, -len * 0.35, -w * 0.88, -len * 0.94, 0, -len);
        ctx.bezierCurveTo(w * 0.88, -len * 0.94, w, -len * 0.35, 0, 0);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  function makeFlowerSprite(species, paletteKey, seed, blurPx) {
    const size = 160;
    const canvas = makeCanvas(size);
    const ctx = canvas.getContext("2d");
    const pal = PALETTES[paletteKey];
    const rand = mulberry32(seed);

    if (blurPx > 0 && "filter" in ctx) ctx.filter = `blur(${blurPx}px)`;

    ctx.save();
    ctx.translate(size / 2, size / 2);
    const r = size * 0.4;
    const baseA = rand() * Math.PI * 2;

    if (species === "cosmos") {
      drawPetalRing(ctx, 8, r, 0.34, true, pal, rand, baseA);
      drawCenter(ctx, r * 0.21, pal, false);
    } else if (species === "daisy") {
      drawPetalRing(ctx, 15, r, 0.165, false, pal, rand, baseA);
      drawCenter(ctx, r * 0.23, pal, false);
    } else if (species === "poppy") {
      drawPetalRing(ctx, 5, r, 0.56, false, pal, rand, baseA);
      drawCenter(ctx, r * 0.2, pal, false);
    } else {
      drawPetalRing(ctx, 18, r, 0.15, false, pal, rand, baseA);
      drawPetalRing(ctx, 16, r * 0.92, 0.17, false, pal, rand, baseA + 0.18);
      drawCenter(ctx, r * 0.34, pal, true);
    }
    ctx.restore();
    return canvas;
  }

  function makePetalSprite(paletteKey) {
    const canvas = makeCanvas(36);
    const ctx = canvas.getContext("2d");
    const pal = PALETTES[paletteKey];
    ctx.translate(18, 18);
    const grad = ctx.createLinearGradient(0, -12, 0, 12);
    grad.addColorStop(0, pal.tip);
    grad.addColorStop(1, pal.inner);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 11);
    ctx.bezierCurveTo(-9, 3, -8, -10, 0, -12);
    ctx.bezierCurveTo(8, -10, 9, 3, 0, 11);
    ctx.fill();
    return canvas;
  }

  function makeGlowSprite(inner, mid) {
    const canvas = makeCanvas(64);
    const ctx = canvas.getContext("2d");
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, inner);
    grad.addColorStop(0.28, mid);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    return canvas;
  }

  const specs = [
    ["cosmos", "blushPink"], ["cosmos", "cream"], ["cosmos", "lavender"], ["cosmos", "coral"],
    ["daisy", "cream"], ["daisy", "blushPink"], ["daisy", "lavender"],
    ["poppy", "rosePoppy"], ["poppy", "coral"], ["poppy", "cream"],
    ["sunflower", "butterYellow"]
  ];

  const sharp = [];
  const far = [];
  specs.forEach(([species, palette], idx) => {
    for (let v = 0; v < 2; v++) {
      const seed = 1000 + idx * 37 + v * 13;
      sharp.push(makeFlowerSprite(species, palette, seed, 0));
      far.push(makeFlowerSprite(species, palette, seed, 2.2));
    }
  });

  return {
    sharp,
    far,
    petals: ["blushPink", "cream", "coral", "butterYellow", "lavender"].map(makePetalSprite),
    glowWarm: makeGlowSprite("rgba(255,232,164,0.95)", "rgba(235,188,92,0.28)"),
    glowMoon: makeGlowSprite("rgba(220,224,240,0.22)", "rgba(170,182,214,0.06)"),
    glowPollen: makeGlowSprite("rgba(246,228,198,0.72)", "rgba(240,212,170,0.14)")
  };
};
