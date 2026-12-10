/**
 * Valley of Flowers — Application Bootstrap & Main Loop
 */
(function () {
  "use strict";

  const { CHAPTERS, LYRICS, ValleyRenderer, LiquidCursor, AudioController, ScrollEngine } = window.Valley;

  const $ = (id) => document.getElementById(id);
  const canvas = $("valley-canvas");
  const cursorSvg = $("liquid-cursor-svg");
  const cursorGroup = $("liquid-cursor-group");
  const cursorDroplet = $("cursor-droplet");
  const audioEl = $("audio-player");
  const journeyEl = $("journey");
  const heroContent = $("hero-content");
  const heroPlayBtn = $("hero-play-btn");
  const statusToggle = $("status-toggle");
  const statusLabel = $("status-label");
  const zoneNumeral = $("zone-numeral");
  const zoneName = $("zone-name");
  const chapterRail = $("chapter-rail");
  const lyricLineEl = $("lyric-line");
  const finaleZone = $("finale-zone");
  const finaleContent = $("finale-content");
  const replayBtn = $("replay-btn");
  const progressTrack = $("progress-track");
  const progressFill = $("progress-fill");

  const renderer = new ValleyRenderer(canvas);
  const liquidCursor = new LiquidCursor(cursorSvg, cursorGroup, cursorDroplet);
  const scrollEngine = new ScrollEngine();

  let currentZone = -1;
  let activeLyric = -1;
  let isScrubbing = false;
  let isDaylight = false;
  const chapterBtns = [];

  const audio = new AudioController(audioEl, ({ isPlaying, isEnded }) => {
    scrollEngine.setPlaying(isPlaying);
    statusToggle.classList.toggle("is-playing", isPlaying);
    statusLabel.textContent = isPlaying ? "Playing" : isEnded ? "Ended" : "Paused";
  });

  // Mount middle chapter markers & right-side navigation rail from CHAPTERS config
  function initChapters() {
    CHAPTERS.forEach((ch, idx) => {
      if (idx > 0 && idx < CHAPTERS.length - 1) {
        const sec = document.createElement("section");
        sec.className = "scenic-zone";
        sec.setAttribute("aria-label", ch.name);
        sec.innerHTML =
          `<div class="chapter-marker">` +
          `<span class="chapter-tag">${ch.numeral} &middot; ${ch.name}</span>` +
          `<p class="chapter-whisper">${ch.subtitle}</p>` +
          `</div>`;
        journeyEl.insertBefore(sec, finaleZone);
      }

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chapter-dot-btn";
      btn.setAttribute("aria-label", `Jump to ${ch.numeral} ${ch.name}`);
      btn.innerHTML =
        `<span class="chapter-dot-label">${ch.numeral} &middot; ${ch.name}</span>` +
        `<span class="chapter-dot-pip"></span>`;

      btn.addEventListener("click", () => {
        btn.blur();
        const ratio = idx === 0 ? 0 : ch.start + 0.015;
        audio.seekRatio(ratio);
        scrollEngine.jumpToRatio(ratio);
      });

      chapterRail.appendChild(btn);
      chapterBtns.push(btn);
    });
  }

  initChapters();

  function togglePlayback() {
    if (!audio.playing) {
      if (scrollEngine.consumeManualScrollFlag()) {
        audio.seekRatio(scrollEngine.getScrollProgress());
      }
      audio.play();
    } else {
      audio.pause();
    }
  }

  function updateLyrics(time, heroVisible) {
    const next = heroVisible ? -1 : LYRICS.findIndex((l) => time >= l.time && time < l.end);
    if (next === activeLyric) return;
    activeLyric = next;

    if (next === -1) {
      lyricLineEl.classList.remove("is-visible");
      lyricLineEl.classList.add("is-exiting");
    } else {
      lyricLineEl.textContent = LYRICS[next].text;
      lyricLineEl.classList.remove("is-exiting", "is-visible");
      void lyricLineEl.offsetWidth;
      lyricLineEl.classList.add("is-visible");
    }
  }

  function updateHUD(scrollProgress) {
    let idx = 0;
    for (let i = 0; i < CHAPTERS.length; i++) {
      if (scrollProgress >= CHAPTERS[i].start) idx = i;
    }
    if (idx === currentZone) return;
    currentZone = idx;
    zoneNumeral.textContent = CHAPTERS[idx].numeral;
    zoneName.textContent = CHAPTERS[idx].name;
    chapterBtns.forEach((b, i) => b.classList.toggle("is-active", i === idx));
  }

  function scrubAt(clientX) {
    const rect = progressTrack.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    audio.seekRatio(ratio);
    scrollEngine.jumpToRatio(ratio);
  }

  window.addEventListener("keydown", (e) => {
    const tag = e.target?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || e.target?.isContentEditable) return;
    if (e.code === "Space" || e.key === " ") {
      e.preventDefault();
      if (!e.repeat) togglePlayback();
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
    activeLyric = -1;
    lyricLineEl.classList.remove("is-visible", "is-exiting");
    scrollEngine.jumpToRatio(0);
    audio.restart();
  });

  progressTrack.addEventListener("pointerdown", (e) => {
    isScrubbing = true;
    progressTrack.setPointerCapture(e.pointerId);
    scrubAt(e.clientX);
  });
  progressTrack.addEventListener("pointermove", (e) => isScrubbing && scrubAt(e.clientX));
  progressTrack.addEventListener("pointerup", () => (isScrubbing = false));
  progressTrack.addEventListener("pointercancel", () => (isScrubbing = false));

  let resizeRaf = null;
  window.addEventListener("resize", () => {
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      renderer.resize();
      resizeRaf = null;
    });
  });

  let lastFrame = performance.now();
  function tick(now) {
    const dt = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;

    const { scrollProgress } = scrollEngine.update(dt, audio.getProgress());
    const showHero = !audio.playing && !audio.ended && scrollProgress <= 0.018;

    heroContent.classList.toggle("is-hidden", !showHero);
    updateLyrics(audio.getCurrentTime(), showHero);
    updateHUD(scrollProgress);
    finaleContent.classList.toggle("is-visible", audio.ended || (scrollProgress >= 0.945 && activeLyric === -1));

    const barRatio = audio.playing ? audio.getProgress() : scrollProgress;
    progressFill.style.width = `${(barRatio * 100).toFixed(2)}%`;
    progressTrack.setAttribute("aria-valuenow", String(Math.round(barRatio * 100)));

    renderer.setState({ scrollProgress, audioEnergy: audio.getEnergy() });
    renderer.render(now);

    const nextDaylight = renderer.daylight > 0.48;
    if (nextDaylight !== isDaylight) {
      isDaylight = nextDaylight;
      document.body.classList.toggle("is-daylight", isDaylight);
    }

    liquidCursor.setDaylight(renderer.daylight);
    liquidCursor.render(now);

    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
})();
