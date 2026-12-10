/**
 * Liquid Cursor Effect
 * Real-time GPU WebGL Navier-Stokes fluid trail with subtle liquid specular sheen
 * and automatic Canvas 2D gooey ribbon fallback. Adapts pigment translucency
 * seamlessly between nocturnal and daylight skies.
 */
window.LiquidCursor = (function () {
  "use strict";

  class FluidCursor {
    constructor(canvas, dropletEl) {
      this.canvas = canvas;
      this.dropletEl = dropletEl;
      this.daylight = 0; // 0 = night, 1 = bright day

      this.pointer = {
        x: window.innerWidth * 0.5,
        y: window.innerHeight * 0.5,
        prevX: window.innerWidth * 0.5,
        prevY: window.innerHeight * 0.5,
        dx: 0,
        dy: 0,
        moved: false,
        active: false
      };

      this.droplet = {
        x: this.pointer.x,
        y: this.pointer.y,
        vx: 0,
        vy: 0
      };

      this.colorPhase = 0;
      this.lastTime = performance.now();

      this.bindEvents();
      this.useWebGL = this.initWebGL();

      if (!this.useWebGL) {
        this.initFallback2D();
      }
    }

    setDaylight(amount) {
      this.daylight = Math.max(0, Math.min(1, amount));
    }

    bindEvents() {
      window.addEventListener(
        "pointermove",
        (e) => {
          const x = e.clientX;
          const y = e.clientY;
          if (!this.pointer.active) {
            this.pointer.prevX = x;
            this.pointer.prevY = y;
            this.droplet.x = x;
            this.droplet.y = y;
            this.pointer.active = true;
            if (this.dropletEl) this.dropletEl.classList.add("is-active");
          } else {
            this.pointer.prevX = this.pointer.x;
            this.pointer.prevY = this.pointer.y;
          }
          this.pointer.x = x;
          this.pointer.y = y;
          this.pointer.dx = x - this.pointer.prevX;
          this.pointer.dy = y - this.pointer.prevY;
          this.pointer.moved = true;
        },
        { passive: true }
      );

      window.addEventListener(
        "pointerdown",
        (e) => {
          this.pointer.x = e.clientX;
          this.pointer.y = e.clientY;
          this.splatBurst(e.clientX, e.clientY);
        },
        { passive: true }
      );

      document.addEventListener("mouseleave", () => {
        if (this.dropletEl) this.dropletEl.classList.remove("is-active");
      });
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.floor(window.innerWidth * dpr);
      const h = Math.floor(window.innerHeight * dpr);
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
      if (this.useWebGL && this.gl) {
        this.initFramebuffers();
      }
    }

    getPaletteColor(phase) {
      // Shift from warm nocturnal gold/rose/lavender to bright sunlit cyan/petal/amber
      const nightColors = [
        [0.92, 0.66, 0.72], // blush rose
        [0.90, 0.79, 0.55], // warm amber
        [0.72, 0.66, 0.84], // twilight lavender
        [0.56, 0.76, 0.88]  // moonlight mist
      ];
      const dayColors = [
        [0.24, 0.58, 0.86], // sky azure
        [0.92, 0.56, 0.62], // wildflower coral
        [0.94, 0.74, 0.32], // sunlit gold
        [0.45, 0.78, 0.72]  // waterfall turquoise
      ];

      const idx = Math.floor(phase) % 4;
      const nextIdx = (idx + 1) % 4;
      const frac = phase - Math.floor(phase);

      const nA = nightColors[idx];
      const nB = nightColors[nextIdx];
      const dA = dayColors[idx];
      const dB = dayColors[nextIdx];

      const d = this.daylight;
      return [
        (nA[0] + (nB[0] - nA[0]) * frac) * (1 - d) + (dA[0] + (dB[0] - dA[0]) * frac) * d,
        (nA[1] + (nB[1] - nA[1]) * frac) * (1 - d) + (dA[1] + (dB[1] - dA[1]) * frac) * d,
        (nA[2] + (nB[2] - nA[2]) * frac) * (1 - d) + (dA[2] + (dB[2] - dA[2]) * frac) * d
      ];
    }

    initWebGL() {
      const params = {
        alpha: true,
        depth: false,
        stencil: false,
        antialias: false,
        preserveDrawingBuffer: false,
        premultipliedAlpha: false
      };

      let gl = this.canvas.getContext("webgl2", params);
      const isWebGL2 = Boolean(gl);
      if (!isWebGL2) {
        gl = this.canvas.getContext("webgl", params) || this.canvas.getContext("experimental-webgl", params);
      }
      if (!gl) return false;

      let halfFloatTexType;
      let supportLinearFiltering;
      let formatRGBA;
      let formatRG;
      let formatR;

      if (isWebGL2) {
        gl.getExtension("EXT_color_buffer_float");
        supportLinearFiltering = gl.getExtension("OES_texture_float_linear");
        halfFloatTexType = gl.HALF_FLOAT;
        formatRGBA = { internalFormat: gl.RGBA16F, format: gl.RGBA };
        formatRG = { internalFormat: gl.RG16F, format: gl.RG };
        formatR = { internalFormat: gl.R16F, format: gl.RED };
      } else {
        const halfFloat = gl.getExtension("OES_texture_half_float");
        supportLinearFiltering = gl.getExtension("OES_texture_half_float_linear");
        if (!halfFloat) return false;
        halfFloatTexType = halfFloat.HALF_FLOAT_OES;
        formatRGBA = { internalFormat: gl.RGBA, format: gl.RGBA };
        formatRG = { internalFormat: gl.RGBA, format: gl.RGBA };
        formatR = { internalFormat: gl.RGBA, format: gl.RGBA };
      }

      if (!this.checkRenderTargetSupport(gl, formatRGBA.internalFormat, formatRGBA.format, halfFloatTexType)) {
        return false;
      }

      this.gl = gl;
      this.isWebGL2 = isWebGL2;
      this.halfFloatTexType = halfFloatTexType;
      this.filtering = supportLinearFiltering ? gl.LINEAR : gl.NEAREST;
      this.formats = { rgba: formatRGBA, rg: formatRG, r: formatR };

      this.resize();
      this.buildPrograms();
      this.initFramebuffers();
      this.setupQuad();
      return true;
    }

    checkRenderTargetSupport(gl, internalFormat, format, type) {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, 4, 4, 0, format, type, null);

      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.deleteFramebuffer(fbo);
      gl.deleteTexture(tex);
      return status === gl.FRAMEBUFFER_COMPLETE;
    }

    compileShader(type, source) {
      const gl = this.gl;
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(shader));
      }
      return shader;
    }

    createProgram(vsSrc, fsSrc) {
      const gl = this.gl;
      const program = gl.createProgram();
      gl.attachShader(program, this.compileShader(gl.VERTEX_SHADER, vsSrc));
      gl.attachShader(program, this.compileShader(gl.FRAGMENT_SHADER, fsSrc));
      gl.linkProgram(program);

      const uniforms = {};
      const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < count; i++) {
        const name = gl.getActiveUniform(program, i).name;
        uniforms[name] = gl.getUniformLocation(program, name);
      }
      return { program, uniforms };
    }

    buildPrograms() {
      const baseVS = `
        precision highp float;
        attribute vec2 aPosition;
        varying vec2 vUv;
        varying vec2 vL;
        varying vec2 vR;
        varying vec2 vT;
        varying vec2 vB;
        uniform vec2 texelSize;
        void main () {
          vUv = aPosition * 0.5 + 0.5;
          vL = vUv - vec2(texelSize.x, 0.0);
          vR = vUv + vec2(texelSize.x, 0.0);
          vT = vUv + vec2(0.0, texelSize.y);
          vB = vUv - vec2(0.0, texelSize.y);
          gl_Position = vec4(aPosition, 0.0, 1.0);
        }
      `;

      const splatFS = `
        precision highp float;
        varying vec2 vUv;
        uniform sampler2D uTarget;
        uniform float aspectRatio;
        uniform vec3 color;
        uniform vec2 point;
        uniform float radius;
        void main () {
          vec2 p = vUv - point.xy;
          p.x *= aspectRatio;
          vec3 splat = exp(-dot(p, p) / radius) * color;
          vec3 base = texture2D(uTarget, vUv).xyz;
          gl_FragColor = vec4(base + splat, 1.0);
        }
      `;

      const advectionFS = `
        precision highp float;
        varying vec2 vUv;
        uniform sampler2D uVelocity;
        uniform sampler2D uSource;
        uniform vec2 texelSize;
        uniform float dt;
        uniform float dissipation;
        void main () {
          vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texelSize;
          vec4 result = texture2D(uSource, coord);
          float decay = 1.0 + dissipation * dt;
          gl_FragColor = result / decay;
        }
      `;

      const divergenceFS = `
        precision mediump float;
        varying vec2 vUv;
        varying vec2 vL;
        varying vec2 vR;
        varying vec2 vT;
        varying vec2 vB;
        uniform sampler2D uVelocity;
        void main () {
          float L = texture2D(uVelocity, vL).x;
          float R = texture2D(uVelocity, vR).x;
          float T = texture2D(uVelocity, vT).y;
          float B = texture2D(uVelocity, vB).y;
          vec2 C = texture2D(uVelocity, vUv).xy;
          if (vL.x < 0.0) L = -C.x;
          if (vR.x > 1.0) R = -C.x;
          if (vT.y > 1.0) T = -C.y;
          if (vB.y < 0.0) B = -C.y;
          float div = 0.5 * (R - L + T - B);
          gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
        }
      `;

      const curlFS = `
        precision mediump float;
        varying vec2 vUv;
        varying vec2 vL;
        varying vec2 vR;
        varying vec2 vT;
        varying vec2 vB;
        uniform sampler2D uVelocity;
        void main () {
          float L = texture2D(uVelocity, vL).y;
          float R = texture2D(uVelocity, vR).y;
          float T = texture2D(uVelocity, vT).x;
          float B = texture2D(uVelocity, vB).x;
          float vorticity = R - L - T + B;
          gl_FragColor = vec4(0.5 * vorticity, 0.0, 0.0, 1.0);
        }
      `;

      const vorticityFS = `
        precision highp float;
        varying vec2 vUv;
        varying vec2 vL;
        varying vec2 vR;
        varying vec2 vT;
        varying vec2 vB;
        uniform sampler2D uVelocity;
        uniform sampler2D uCurl;
        uniform float curl;
        uniform float dt;
        void main () {
          float L = texture2D(uCurl, vL).x;
          float R = texture2D(uCurl, vR).x;
          float T = texture2D(uCurl, vT).x;
          float B = texture2D(uCurl, vB).x;
          float C = texture2D(uCurl, vUv).x;
          vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
          force /= length(force) + 0.0001;
          force *= curl * C;
          force.y *= -1.0;
          vec2 vel = texture2D(uVelocity, vUv).xy + force * dt;
          gl_FragColor = vec4(vel, 0.0, 1.0);
        }
      `;

      const pressureFS = `
        precision mediump float;
        varying vec2 vUv;
        varying vec2 vL;
        varying vec2 vR;
        varying vec2 vT;
        varying vec2 vB;
        uniform sampler2D uPressure;
        uniform sampler2D uDivergence;
        void main () {
          float L = texture2D(uPressure, vL).x;
          float R = texture2D(uPressure, vR).x;
          float T = texture2D(uPressure, vT).x;
          float B = texture2D(uPressure, vB).x;
          float div = texture2D(uDivergence, vUv).x;
          float pressure = (L + R + B + T - div) * 0.25;
          gl_FragColor = vec4(pressure, 0.0, 0.0, 1.0);
        }
      `;

      const gradientSubtractFS = `
        precision mediump float;
        varying vec2 vUv;
        varying vec2 vL;
        varying vec2 vR;
        varying vec2 vT;
        varying vec2 vB;
        uniform sampler2D uPressure;
        uniform sampler2D uVelocity;
        void main () {
          float L = texture2D(uPressure, vL).x;
          float R = texture2D(uPressure, vR).x;
          float T = texture2D(uPressure, vT).x;
          float B = texture2D(uPressure, vB).x;
          vec2 vel = texture2D(uVelocity, vUv).xy;
          vel.xy -= vec2(R - L, T - B);
          gl_FragColor = vec4(vel, 0.0, 1.0);
        }
      `;

      const displayFS = `
        precision highp float;
        varying vec2 vUv;
        varying vec2 vL;
        varying vec2 vR;
        varying vec2 vT;
        varying vec2 vB;
        uniform sampler2D uTexture;
        uniform float uOpacityScale;
        void main () {
          vec3 c = texture2D(uTexture, vUv).rgb;
          vec3 lc = texture2D(uTexture, vL).rgb;
          vec3 rc = texture2D(uTexture, vR).rgb;
          vec3 tc = texture2D(uTexture, vT).rgb;
          vec3 bc = texture2D(uTexture, vB).rgb;

          // Liquid specular edge highlight from dye gradient
          float lum = max(c.r, max(c.g, c.b));
          float dx = length(rc) - length(lc);
          float dy = length(tc) - length(bc);
          vec3 normal = normalize(vec3(dx, dy, 0.14));
          float spec = pow(max(dot(normal, normalize(vec3(-0.35, 0.55, 0.8))), 0.0), 6.0);

          vec3 liquidColor = c + vec3(0.95, 0.97, 1.0) * spec * 0.35 * smoothstep(0.05, 0.5, lum);
          float alpha = clamp(lum * uOpacityScale, 0.0, 0.78);
          gl_FragColor = vec4(liquidColor, alpha);
        }
      `;

      this.programs = {
        splat: this.createProgram(baseVS, splatFS),
        advection: this.createProgram(baseVS, advectionFS),
        divergence: this.createProgram(baseVS, divergenceFS),
        curl: this.createProgram(baseVS, curlFS),
        vorticity: this.createProgram(baseVS, vorticityFS),
        pressure: this.createProgram(baseVS, pressureFS),
        gradientSubtract: this.createProgram(baseVS, gradientSubtractFS),
        display: this.createProgram(baseVS, displayFS)
      };
    }

    setupQuad() {
      const gl = this.gl;
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]), gl.STATIC_DRAW);

      const idxBuf = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW);

      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.enableVertexAttribArray(0);
    }

    createFBO(w, h, internalFormat, format, type, filter) {
      const gl = this.gl;
      gl.activeTexture(gl.TEXTURE0);
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, w, h, 0, format, type, null);

      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      gl.viewport(0, 0, w, h);
      gl.clear(gl.COLOR_BUFFER_BIT);

      return {
        texture,
        fbo,
        width: w,
        height: h,
        texelSizeX: 1 / w,
        texelSizeY: 1 / h,
        attach(id) {
          gl.activeTexture(gl.TEXTURE0 + id);
          gl.bindTexture(gl.TEXTURE_2D, texture);
          return id;
        }
      };
    }

    createDoubleFBO(w, h, internalFormat, format, type, filter) {
      let fbo1 = this.createFBO(w, h, internalFormat, format, type, filter);
      let fbo2 = this.createFBO(w, h, internalFormat, format, type, filter);
      return {
        width: w,
        height: h,
        texelSizeX: fbo1.texelSizeX,
        texelSizeY: fbo1.texelSizeY,
        get read() {
          return fbo1;
        },
        get write() {
          return fbo2;
        },
        swap() {
          const temp = fbo1;
          fbo1 = fbo2;
          fbo2 = temp;
        }
      };
    }

    initFramebuffers() {
      const aspect = window.innerWidth / Math.max(1, window.innerHeight);
      const simBase = 128;
      const dyeBase = 512;
      const simW = aspect >= 1 ? Math.round(simBase * aspect) : simBase;
      const simH = aspect >= 1 ? simBase : Math.round(simBase / aspect);
      const dyeW = aspect >= 1 ? Math.round(dyeBase * aspect) : dyeBase;
      const dyeH = aspect >= 1 ? dyeBase : Math.round(dyeBase / aspect);

      const { rgba, rg, r } = this.formats;
      const type = this.halfFloatTexType;
      const f = this.filtering;

      this.density = this.createDoubleFBO(dyeW, dyeH, rgba.internalFormat, rgba.format, type, f);
      this.velocity = this.createDoubleFBO(simW, simH, rg.internalFormat, rg.format, type, f);
      this.divergence = this.createFBO(simW, simH, r.internalFormat, r.format, type, this.gl.NEAREST);
      this.curl = this.createFBO(simW, simH, r.internalFormat, r.format, type, this.gl.NEAREST);
      this.pressure = this.createDoubleFBO(simW, simH, r.internalFormat, r.format, type, this.gl.NEAREST);
    }

    blit(target) {
      const gl = this.gl;
      if (!target) {
        gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      } else {
        gl.viewport(0, 0, target.width, target.height);
        gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
      }
      gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
    }

    splat(xNorm, yNorm, dx, dy, color, radius) {
      const gl = this.gl;
      const aspect = this.canvas.width / Math.max(1, this.canvas.height);

      const p = this.programs.splat;
      gl.useProgram(p.program);
      gl.uniform1i(p.uniforms.uTarget, this.velocity.read.attach(0));
      gl.uniform1f(p.uniforms.aspectRatio, aspect);
      gl.uniform2f(p.uniforms.point, xNorm, yNorm);
      gl.uniform3f(p.uniforms.color, dx, dy, 0.0);
      gl.uniform1f(p.uniforms.radius, radius);
      this.blit(this.velocity.write);
      this.velocity.swap();

      gl.uniform1i(p.uniforms.uTarget, this.density.read.attach(0));
      gl.uniform3f(p.uniforms.color, color[0], color[1], color[2]);
      this.blit(this.density.write);
      this.density.swap();
    }

    splatBurst(clientX, clientY) {
      if (this.useWebGL) {
        const xNorm = clientX / Math.max(1, window.innerWidth);
        const yNorm = 1.0 - clientY / Math.max(1, window.innerHeight);
        for (let i = 0; i < 6; i++) {
          const angle = (i * Math.PI * 2) / 6 + Math.random() * 0.4;
          const speed = 260 + Math.random() * 180;
          const col = this.getPaletteColor(this.colorPhase + i * 0.65);
          this.splat(
            xNorm,
            yNorm,
            Math.cos(angle) * speed,
            Math.sin(angle) * speed,
            [col[0] * 0.55, col[1] * 0.55, col[2] * 0.55],
            0.0022
          );
        }
      } else if (this.trailNodes) {
        for (let i = 0; i < 8; i++) {
          const angle = (i * Math.PI * 2) / 8;
          this.trailNodes.push({
            x: clientX,
            y: clientY,
            vx: Math.cos(angle) * 2.4,
            vy: Math.sin(angle) * 2.4,
            r: 18,
            life: 1,
            color: this.getPaletteColor(this.colorPhase + i * 0.4)
          });
        }
      }
    }

    initFallback2D() {
      this.ctx2d = this.canvas.getContext("2d");
      this.trailNodes = [];
      this.resize();
    }

    updateDroplet(dt) {
      if (!this.dropletEl || !this.pointer.active) return;

      const follow = 1 - Math.exp(-18 * dt);
      const prevX = this.droplet.x;
      const prevY = this.droplet.y;
      this.droplet.x += (this.pointer.x - prevX) * follow;
      this.droplet.y += (this.pointer.y - prevY) * follow;

      const vx = this.pointer.x - this.droplet.x;
      const vy = this.pointer.y - this.droplet.y;
      const speed = Math.min(28, Math.hypot(vx, vy));
      const angle = Math.atan2(vy, vx);
      const stretch = 1 + speed * 0.018;
      const squash = 1 / Math.sqrt(stretch);

      this.dropletEl.style.transform =
        `translate3d(${this.droplet.x.toFixed(1)}px, ${this.droplet.y.toFixed(1)}px, 0) ` +
        `translate(-50%, -50%) rotate(${angle.toFixed(3)}rad) scale(${stretch.toFixed(3)}, ${squash.toFixed(3)})`;
    }

    stepWebGL(dt) {
      const gl = this.gl;
      gl.disable(gl.BLEND);

      if (this.pointer.moved) {
        this.pointer.moved = false;
        const xNorm = this.pointer.x / Math.max(1, window.innerWidth);
        const yNorm = 1.0 - this.pointer.y / Math.max(1, window.innerHeight);
        const dx = Math.max(-90, Math.min(90, this.pointer.dx)) * 6.5;
        const dy = Math.max(-90, Math.min(90, -this.pointer.dy)) * 6.5;
        const col = this.getPaletteColor(this.colorPhase);
        this.splat(
          xNorm,
          yNorm,
          dx,
          dy,
          [col[0] * 0.42, col[1] * 0.42, col[2] * 0.42],
          0.0018
        );
      }

      // Curl
      let prog = this.programs.curl;
      gl.useProgram(prog.program);
      gl.uniform2f(prog.uniforms.texelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
      gl.uniform1i(prog.uniforms.uVelocity, this.velocity.read.attach(0));
      this.blit(this.curl);

      // Vorticity
      prog = this.programs.vorticity;
      gl.useProgram(prog.program);
      gl.uniform2f(prog.uniforms.texelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
      gl.uniform1i(prog.uniforms.uVelocity, this.velocity.read.attach(0));
      gl.uniform1i(prog.uniforms.uCurl, this.curl.attach(1));
      gl.uniform1f(prog.uniforms.curl, 24.0);
      gl.uniform1f(prog.uniforms.dt, dt);
      this.blit(this.velocity.write);
      this.velocity.swap();

      // Divergence
      prog = this.programs.divergence;
      gl.useProgram(prog.program);
      gl.uniform2f(prog.uniforms.texelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
      gl.uniform1i(prog.uniforms.uVelocity, this.velocity.read.attach(0));
      this.blit(this.divergence);

      // Pressure solve
      prog = this.programs.pressure;
      gl.useProgram(prog.program);
      gl.uniform2f(prog.uniforms.texelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
      gl.uniform1i(prog.uniforms.uDivergence, this.divergence.attach(0));
      for (let i = 0; i < 14; i++) {
        gl.uniform1i(prog.uniforms.uPressure, this.pressure.read.attach(1));
        this.blit(this.pressure.write);
        this.pressure.swap();
      }

      // Gradient subtract
      prog = this.programs.gradientSubtract;
      gl.useProgram(prog.program);
      gl.uniform2f(prog.uniforms.texelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
      gl.uniform1i(prog.uniforms.uPressure, this.pressure.read.attach(0));
      gl.uniform1i(prog.uniforms.uVelocity, this.velocity.read.attach(1));
      this.blit(this.velocity.write);
      this.velocity.swap();

      // Advect velocity
      prog = this.programs.advection;
      gl.useProgram(prog.program);
      gl.uniform2f(prog.uniforms.texelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
      gl.uniform1i(prog.uniforms.uVelocity, this.velocity.read.attach(0));
      gl.uniform1i(prog.uniforms.uSource, this.velocity.read.attach(0));
      gl.uniform1f(prog.uniforms.dt, dt);
      gl.uniform1f(prog.uniforms.dissipation, 1.4);
      this.blit(this.velocity.write);
      this.velocity.swap();

      // Advect dye
      gl.uniform2f(prog.uniforms.texelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
      gl.uniform1i(prog.uniforms.uVelocity, this.velocity.read.attach(0));
      gl.uniform1i(prog.uniforms.uSource, this.density.read.attach(1));
      gl.uniform1f(prog.uniforms.dissipation, 2.6);
      this.blit(this.density.write);
      this.density.swap();

      // Display to screen with smooth transparency
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      prog = this.programs.display;
      gl.useProgram(prog.program);
      gl.uniform2f(prog.uniforms.texelSize, this.density.texelSizeX, this.density.texelSizeY);
      gl.uniform1i(prog.uniforms.uTexture, this.density.read.attach(0));
      gl.uniform1f(prog.uniforms.uOpacityScale, 0.72 + this.daylight * 0.22);
      gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
    }

    stepFallback2D(dt) {
      const ctx = this.ctx2d;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      if (this.pointer.moved) {
        this.pointer.moved = false;
        this.trailNodes.push({
          x: this.pointer.x,
          y: this.pointer.y,
          vx: this.pointer.dx * 0.14,
          vy: this.pointer.dy * 0.14,
          r: 22,
          life: 1,
          color: this.getPaletteColor(this.colorPhase)
        });
      }

      for (let i = this.trailNodes.length - 1; i >= 0; i--) {
        const n = this.trailNodes[i];
        n.x += n.vx;
        n.y += n.vy;
        n.vx *= 0.94;
        n.vy *= 0.94;
        n.life -= dt * 1.9;
        n.r += dt * 14;
        if (n.life <= 0) {
          this.trailNodes.splice(i, 1);
          continue;
        }
        const [r, g, b] = n.color;
        const grad = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
        grad.addColorStop(0, `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${(n.life * 0.42).toFixed(3)})`);
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    render(now) {
      const dt = Math.min(0.033, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.colorPhase += dt * 0.45;

      this.updateDroplet(dt);

      if (this.useWebGL) {
        this.stepWebGL(dt);
      } else {
        this.stepFallback2D(dt);
      }
    }
  }

  return {
    FluidCursor
  };
})();
