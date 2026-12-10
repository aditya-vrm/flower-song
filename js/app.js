/**
 * Valley of Flowers — Main Application Orchestrator
 * Coordinates 12-Chapter World Canvas, WebGL Liquid Cursor, Spacebar Audio,
 * Auto-Scroll Choreography, Synchronized Lyrics, and Scenic Chapter Rail.
 */
(function () {
  "use strict";

  const { LYRICS, ZONES } = window.ValleyConfig;
  const { ValleyRenderer } = window.ValleyCanvas;
  const { FluidCursor } = window.LiquidCursor;
  const { AudioController } = window.ValleyAudio;
  const { ScrollEngine } = window.ValleyScroll;

  const canvas = document.getElementById("valley-canvas");
  const cursorCanvas = document.getElementById("liquid-cursor-canvas");
  const cursorDroplet = document.getElementById("cursor-droplet");
  const audioEl = document.getElementById("audio-player");
  const heroContent = document.getElementById("hero-content");
  const heroPlayBtn = document.getElementById("hero-play-btn");
  const statusToggle = document.getElementById("status-toggle");
  const statusLabel = document.getElementById("status-label");
  const zoneNumeral = document.getElementById("zone-numeral");
  const zoneName = document.getElementById("zone-name");
  const chapterRail = document.getElementById("chapter-rail");
  const lyricLineEl = document.getElementById("lyric-line");
  const finaleContent = document.getElementById("finale-content");
  const replayBtn = document.getElementById("replay-btn");
  const progressTrack = document.getElementById("progress-track");
  const progressFill = document.getElementById("progress-fill");

  const renderer = new ValleyRenderer(canvas);
  const liquidCursor = new FluidCursor(cursorCanvas, cursorDroplet);
  const scrollEngine = new ScrollEngine();

  let currentZoneIndex = -1;
  let activeLyricIndex = -1;
  let isScrubbing = false;
  let isDaylightTheme = false;
  const chapterButtons = [];

  const audioController = new AudioController(audioEl, (state) => {
    scrollEngine.setPlaying(state.isPlaying);
    updateStatusUI(state);
  });

  // Build 12-Chapter Scenic Navigation Rail
  function buildChapterRail() {
    ZONES.forEach((zone, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chapter-dot-btn";
      btn.setAttribute("aria-label", `Jump to ${zone.numeral} ${zone.name}`);

      const label = document.createElement("span");
      label.className = "chapter-dot-label";
      label.textContent = `${zone.numeral} · ${zone.name}`;

      const pip = document.createElement("span");
      pip.className = "chapter-dot-pip";

      btn.appendChild(label);
      btn.appendChild(pip);

      btn.addEventListener("click", () => {
        btn.blur();
        const targetRatio = idx === 0 ? 0 : (zone.start + 0.015);
        audioController.seekRatio(targetRatio);
        scrollEngine.jumpToRatio(targetRatio);
      });

      chapterRail.appendChild(btn);
      chapterButtons.push(btn);
    });
  }

  buildChapterRail();

  function updateStatusUI({ isPlaying, isEnded }) {
    if (isPlaying) {
      statusToggle.classList.add("is-playing");
      statusLabel.textContent = "Playing";
    } else {
      statusToggle.classList.remove("is-playing");
      statusLabel.textContent = isEnded ? "Ended" : "Paused";
    }
  }

  function togglePlayback() {
    if (!audioController.playing) {
      // If user scrolled manually while paused, resume audio from that exact spot
      if (scrollEngine.consumeManualScrollFlag()) {
        audioController.seekRatio(scrollEngine.getScrollProgress());
      }
      audioController.play();
    } else {
      audioController.pause();
    }
  }

  function findLyricIndex(time) {
    for (let i = 0; i < LYRICS.length; i++) {
      if (time >= LYRICS[i].time && time < LYRICS[i].end) {
        return i;
      }
    }
    return -1;
  }

  function updateLyrics(currentTime, heroVisible) {
    if (heroVisible) {
      if (activeLyricIndex !== -1) {
        activeLyricIndex = -1;
        lyricLineEl.classList.remove("is-visible");
        lyricLineEl.classList.add("is-exiting");
      }
      return;
    }

    const nextIdx = findLyricIndex(currentTime);
    if (nextIdx === activeLyricIndex) return;

    activeLyricIndex = nextIdx;

    if (nextIdx === -1) {
      lyricLineEl.classList.remove("is-visible");
      lyricLineEl.classList.add("is-exiting");
    } else {
      lyricLineEl.textContent = LYRICS[nextIdx].text;
      lyricLineEl.classList.remove("is-exiting", "is-visible");
      void lyricLineEl.offsetWidth;
      lyricLineEl.classList.add("is-visible");
    }
  }

  function updateZoneHUD(scrollProgress) {
    let idx = 0;
    for (let i = 0; i < ZONES.length; i++) {
      if (scrollProgress >= ZONES[i].start) {
        idx = i;
      }
    }
    if (idx !== currentZoneIndex) {
      currentZoneIndex = idx;
      zoneNumeral.textContent = ZONES[idx].numeral;
      zoneName.textContent = ZONES[idx].name;

      for (let i = 0; i < chapterButtons.length; i++) {
        chapterButtons[i].classList.toggle("is-active", i === idx);
      }
    }
  }

  function scrubFromClientX(clientX) {
    const rect = progressTrack.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    audioController.seekRatio(ratio);
    scrollEngine.jumpToRatio(ratio);
    progressFill.style.width = `${(ratio * 100).toFixed(2)}%`;
    progressTrack.setAttribute("aria-valuenow", String(Math.round(ratio * 100)));
  }

  // Spacebar Play/Pause (never jump-scrolls)
  window.addEventListener("keydown", (e) => {
    const tag = e.target && e.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || (e.target && e.target.isContentEditable)) {
      return;
    }

    if (e.code === "Space" || e.key === " ") {
      e.preventDefault();
      if (e.repeat) return;
      togglePlayback();
    }
  });

  heroPlayBtn.addEventListener("click", () => {
    heroPlayBtn.blur();
    togglePlayback();
  });

  statusToggle.addEventListener("click", () => {
    statusToggle.blur();
    togglePlayback();
  });

  replayBtn.addEventListener("click", () => {
    replayBtn.blur();
    activeLyricIndex = -1;
    lyricLineEl.classList.remove("is-visible", "is-exiting");
    scrollEngine.jumpToRatio(0);
    audioController.restart();
  });

  // Progress bar click & drag scrubbing
  progressTrack.addEventListener("pointerdown", (e) => {
    isScrubbing = true;
    progressTrack.setPointerCapture(e.pointerId);
    scrubFromClientX(e.clientX);
  });

  progressTrack.addEventListener("pointermove", (e) => {
    if (!isScrubbing) return;
    scrubFromClientX(e.clientX);
  });

  progressTrack.addEventListener("pointerup", () => {
    isScrubbing = false;
  });

  progressTrack.addEventListener("pointercancel", () => {
    isScrubbing = false;
  });

  // Crisp High-DPI Resize for World & Liquid Cursor
  let resizeRaf = null;
  window.addEventListener("resize", () => {
    if (resizeRaf !== null) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      renderer.resize();
      liquidCursor.resize();
      resizeRaf = null;
    });
  });

  // Main 60fps Animation Loop
  let lastFrame = performance.now();

  function tick(now) {
    const dt = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;

    const audioProgress = audioController.getProgress();
    const currentTime = audioController.getCurrentTime();
    const isPlaying = audioController.playing;
    const isEnded = audioController.ended;

    const { scrollProgress, velocity } = scrollEngine.update(dt, audioProgress);

    // Hero visibility: visible at top when paused; smoothly yields once playing or scrolled
    const showHero = !isPlaying && !isEnded && scrollProgress <= 0.018;
    heroContent.classList.toggle("is-hidden", !showHero);

    // Synchronized lyrics
    updateLyrics(currentTime, showHero);

    // Scenic zone HUD & 12-chapter rail
    updateZoneHUD(scrollProgress);

    // Finale Horizon visibility
    const showFinale = isEnded || (scrollProgress >= 0.945 && activeLyricIndex === -1);
    finaleContent.classList.toggle("is-visible", showFinale);

    // Progress bar (tracks audio while playing, or manual scroll position while browsing paused)
    const displayProgress = isPlaying ? audioProgress : scrollProgress;
    progressFill.style.width = `${(displayProgress * 100).toFixed(2)}%`;
    progressTrack.setAttribute("aria-valuenow", String(Math.round(displayProgress * 100)));

    // Render 12-chapter World Canvas
    renderer.setState({
      scrollProgress,
      scrollVelocity: velocity,
      audioEnergy: audioController.getEnergy(),
      isPlaying
    });
    renderer.render(now);

    // Adaptive HUD / Lyrics contrast between night and day
    const daylight = renderer.getDaylight();
    const nextDaylightTheme = daylight > 0.48;
    if (nextDaylightTheme !== isDaylightTheme) {
      isDaylightTheme = nextDaylightTheme;
      document.body.classList.toggle("is-daylight", isDaylightTheme);
    }

    // Render Liquid Cursor fluid trail
    liquidCursor.setDaylight(daylight);
    liquidCursor.render(now);

    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
})();
