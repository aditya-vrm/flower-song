/**
 * Procedural Botanical Sprite Generator
 * Pre-renders high-DPI flower heads, loose petals, and glow sprites
 * onto offscreen canvases so the main render loop stays locked at 60fps.
 */
window.ValleySprites = (function () {
  "use strict";

  const PALETTES = {
    blushPink: {
      base: "#e8a8b4",
      tip: "#f5ccd4",
      inner: "#c97b8b",
      center: "#d9a54c",
      centerDark: "#8f6123"
    },
    cream: {
      base: "#efe7d6",
      tip: "#faf6ec",
      inner: "#d2c6b0",
      center: "#d69e3d",
      centerDark: "#8c5f1c"
    },
    coral: {
      base: "#df8174",
      tip: "#f0a799",
      inner: "#b5564d",
      center: "#3b231d",
      centerDark: "#21120e"
    },
    butterYellow: {
      base: "#e8be52",
      tip: "#f6d97e",
      inner: "#c49229",
      center: "#322016",
      centerDark: "#1c100a"
    },
    lavender: {
      base: "#b9a7cc",
      tip: "#d5c9e3",
      inner: "#8c78a3",
      center: "#dfc077",
      centerDark: "#8f6f2b"
    },
    rosePoppy: {
      base: "#cb5f63",
      tip: "#e28382",
      inner: "#8d323a",
      center: "#24161a",
      centerDark: "#140b0e"
    }
  };

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function createCanvas(size) {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    return c;
  }

  /**
   * Draws a cosmos flower (8 broad gently notched petals)
   */
  function drawCosmos(ctx, r, pal, rand) {
    const petals = 8;
    const baseAngle = rand() * Math.PI * 2;
    for (let i = 0; i < petals; i++) {
      const angle = baseAngle + (i * Math.PI * 2) / petals + (rand() - 0.5) * 0.08;
      const len = r * (0.86 + rand() * 0.12);
      const w = len * 0.34;

      ctx.save();
      ctx.rotate(angle);

      const grad = ctx.createRadialGradient(0, -len * 0.1, len * 0.08, 0, -len * 0.55, len);
      grad.addColorStop(0, pal.inner);
      grad.addColorStop(0.45, pal.base);
      grad.addColorStop(1, pal.tip);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-w * 0.85, -len * 0.35, -w, -len * 0.88, -w * 0.28, -len * 0.96);
      ctx.quadraticCurveTo(0, -len * 0.89, w * 0.28, -len * 0.96);
      ctx.bezierCurveTo(w, -len * 0.88, w * 0.85, -len * 0.35, 0, 0);
      ctx.closePath();
      ctx.fill();

      // Subtle petal vein highlight
      ctx.strokeStyle = "rgba(255, 250, 245, 0.14)";
      ctx.lineWidth = Math.max(0.8, r * 0.02);
      ctx.beginPath();
      ctx.moveTo(0, -len * 0.18);
      ctx.lineTo(0, -len * 0.72);
      ctx.stroke();

      ctx.restore();
    }

    drawDiskCenter(ctx, r * 0.21, pal.center, pal.centerDark, rand);
  }

  /**
   * Draws a delicate daisy (14–18 slender radiating petals)
   */
  function drawDaisy(ctx, r, pal, rand) {
    const petals = 14 + Math.floor(rand() * 4);
    const baseAngle = rand() * Math.PI * 2;
    for (let i = 0; i < petals; i++) {
      const angle = baseAngle + (i * Math.PI * 2) / petals + (rand() - 0.5) * 0.05;
      const len = r * (0.85 + rand() * 0.14);
      const w = len * 0.165;

      ctx.save();
      ctx.rotate(angle);

      const grad = ctx.createLinearGradient(0, 0, 0, -len);
      grad.addColorStop(0, pal.inner);
      grad.addColorStop(0.35, pal.base);
      grad.addColorStop(1, pal.tip);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-w, -len * 0.38, -w * 0.85, -len * 0.94, 0, -len);
      ctx.bezierCurveTo(w * 0.85, -len * 0.94, w, -len * 0.38, 0, 0);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    drawDiskCenter(ctx, r * 0.23, pal.center, pal.centerDark, rand);
  }

  /**
   * Draws a soft cupped poppy (4–5 overlapping broad silken petals)
   */
  function drawPoppy(ctx, r, pal, rand) {
    const petals = 5;
    const baseAngle = rand() * Math.PI * 2;
    for (let i = 0; i < petals; i++) {
      const angle = baseAngle + (i * Math.PI * 2) / petals + (rand() - 0.5) * 0.12;
      const len = r * (0.84 + rand() * 0.14);
      const w = len * 0.58;

      ctx.save();
      ctx.rotate(angle);

      const grad = ctx.createRadialGradient(0, -len * 0.12, len * 0.06, 0, -len * 0.52, len * 0.95);
      grad.addColorStop(0, pal.centerDark);
      grad.addColorStop(0.22, pal.inner);
      grad.addColorStop(0.62, pal.base);
      grad.addColorStop(1, pal.tip);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-w * 0.95, -len * 0.26, -w * 0.85, -len * 0.98, 0, -len);
      ctx.bezierCurveTo(w * 0.85, -len * 0.98, w * 0.95, -len * 0.26, 0, 0);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "rgba(18, 10, 14, 0.22)";
      ctx.lineWidth = Math.max(0.8, r * 0.02);
      ctx.stroke();

      ctx.restore();
    }

    // Stamen crown
    const coreR = r * 0.2;
    ctx.fillStyle = pal.centerDark;
    ctx.beginPath();
    ctx.arc(0, 0, coreR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(232, 200, 130, 0.72)";
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      const d = coreR * 1.15;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * d, Math.sin(a) * d, Math.max(1, r * 0.028), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /**
   * Draws a sunflower (double ring of pointed golden petals + textured seed disc)
   */
  function drawSunflower(ctx, r, pal, rand) {
    const outerCount = 18;
    const innerCount = 16;

    // Back ring
    for (let i = 0; i < outerCount; i++) {
      const angle = (i * Math.PI * 2) / outerCount + (rand() - 0.5) * 0.05;
      const len = r * (0.9 + rand() * 0.08);
      const w = len * 0.16;

      ctx.save();
      ctx.rotate(angle);
      ctx.fillStyle = pal.inner;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-w, -len * 0.52, 0, -len);
      ctx.quadraticCurveTo(w, -len * 0.52, 0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Front ring
    for (let i = 0; i < innerCount; i++) {
      const angle = ((i + 0.5) * Math.PI * 2) / innerCount + (rand() - 0.5) * 0.05;
      const len = r * (0.82 + rand() * 0.1);
      const w = len * 0.17;

      ctx.save();
      ctx.rotate(angle);
      const grad = ctx.createLinearGradient(0, -r * 0.2, 0, -len);
      grad.addColorStop(0, pal.inner);
      grad.addColorStop(0.45, pal.base);
      grad.addColorStop(1, pal.tip);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-w, -len * 0.48, 0, -len);
      ctx.quadraticCurveTo(w, -len * 0.48, 0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    drawDiskCenter(ctx, r * 0.34, pal.center, pal.centerDark, rand, true);
  }

  function drawDiskCenter(ctx, coreR, colorA, colorB, rand, isSunflower) {
    const grad = ctx.createRadialGradient(-coreR * 0.2, -coreR * 0.2, coreR * 0.1, 0, 0, coreR);
    grad.addColorStop(0, colorA);
    grad.addColorStop(1, colorB);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, coreR, 0, Math.PI * 2);
    ctx.fill();

    // Subtle phyllotaxis seed stippling
    const dots = isSunflower ? 28 : 12;
    ctx.fillStyle = isSunflower ? "rgba(218, 166, 74, 0.36)" : "rgba(255, 238, 195, 0.42)";
    for (let i = 0; i < dots; i++) {
      const angle = i * 2.39996;
      const dist = coreR * 0.78 * Math.sqrt((i + 0.5) / dots);
      ctx.beginPath();
      ctx.arc(
        Math.cos(angle) * dist,
        Math.sin(angle) * dist,
        Math.max(0.8, coreR * (isSunflower ? 0.08 : 0.11)),
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  function makeFlowerSprite(species, paletteKey, seed, blurPx) {
    const size = 160;
    const canvas = createCanvas(size);
    const ctx = canvas.getContext("2d");
    const pal = PALETTES[paletteKey];
    const rand = mulberry32(seed);

    if (blurPx > 0 && "filter" in ctx) {
      ctx.filter = `blur(${blurPx}px)`;
    }

    ctx.save();
    ctx.translate(size / 2, size / 2);
    const radius = size * 0.4;

    if (species === "cosmos") {
      drawCosmos(ctx, radius, pal, rand);
    } else if (species === "daisy") {
      drawDaisy(ctx, radius, pal, rand);
    } else if (species === "poppy") {
      drawPoppy(ctx, radius, pal, rand);
    } else {
      drawSunflower(ctx, radius, pal, rand);
    }
    ctx.restore();

    return canvas;
  }

  function makeLoosePetalSprite(paletteKey) {
    const size = 40;
    const canvas = createCanvas(size);
    const ctx = canvas.getContext("2d");
    const pal = PALETTES[paletteKey];

    ctx.save();
    ctx.translate(size / 2, size / 2);
    const grad = ctx.createLinearGradient(0, -14, 0, 14);
    grad.addColorStop(0, pal.tip);
    grad.addColorStop(0.65, pal.base);
    grad.addColorStop(1, pal.inner);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 13);
    ctx.bezierCurveTo(-10, 4, -9, -11, 0, -14);
    ctx.bezierCurveTo(9, -11, 10, 4, 0, 13);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    return canvas;
  }

  function makeGlowSprite(innerColor, midColor) {
    const size = 64;
    const canvas = createCanvas(size);
    const ctx = canvas.getContext("2d");
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(0.28, midColor);
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    return canvas;
  }

  function buildLibrary() {
    const specs = [
      { species: "cosmos", palette: "blushPink" },
      { species: "cosmos", palette: "cream" },
      { species: "cosmos", palette: "lavender" },
      { species: "cosmos", palette: "coral" },
      { species: "daisy", palette: "cream" },
      { species: "daisy", palette: "blushPink" },
      { species: "daisy", palette: "lavender" },
      { species: "poppy", palette: "rosePoppy" },
      { species: "poppy", palette: "coral" },
      { species: "poppy", palette: "cream" },
      { species: "sunflower", palette: "butterYellow" }
    ];

    // Pre-build sharp (mid/fore) and softened (far) variants
    const library = {
      sharp: [],
      far: [],
      petals: [],
      glowWarm: makeGlowSprite("rgba(255, 232, 164, 0.95)", "rgba(235, 188, 92, 0.28)"),
      glowMoon: makeGlowSprite("rgba(220, 224, 240, 0.22)", "rgba(170, 182, 214, 0.06)"),
      glowPollen: makeGlowSprite("rgba(246, 228, 198, 0.72)", "rgba(240, 212, 170, 0.14)")
    };

    specs.forEach((spec, idx) => {
      // Two micro-variations per species+palette for organic diversity
      for (let v = 0; v < 2; v++) {
        const seed = 1000 + idx * 37 + v * 13;
        library.sharp.push({
          ...spec,
          canvas: makeFlowerSprite(spec.species, spec.palette, seed, 0)
        });
        library.far.push({
          ...spec,
          canvas: makeFlowerSprite(spec.species, spec.palette, seed, 2.2)
        });
      }
    });

    ["blushPink", "cream", "coral", "butterYellow", "lavender"].forEach((key) => {
      library.petals.push(makeLoosePetalSprite(key));
    });

    return library;
  }

  return {
    buildLibrary,
    mulberry32
  };
})();
