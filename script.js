/* =========================================================================
   JAVA AFTER DARK — script.js
   -------------------------------------------------------------------------
   1. CONFIG ........ touringData (photos & stories) + playlist  ← EDIT ME
   2. Utilities
   3. Audio engine .. Web Audio analyser, autoplay, player UI, Beat object
   4. Night sky ..... canvas: moon, stars, mist, ridges, particles, wave
   5. Map ........... stylized SVG map of Java, pins, tooltip, zoom/pan
   6. Gallery ....... drawer / bottom sheet + preview uploads
   7. Lightbox ...... full-screen photo viewer
   8. Page UI ....... cards, chips, reveal, moon toggle
   9. Main loop
   ========================================================================= */
'use strict';

/* =========================================================================
   1. CONFIG — edit this section to make the site yours
   ========================================================================= */

/*
  PHOTOS & STORIES
  ----------------
  1. Copy your photos into the matching folder, e.g.  assets/images/sarangan/1.jpg
  2. List them below (any file names / extensions work, add or remove freely).
  3. Edit the story and captions. Commit + push — GitHub Pages does the rest.

  Coordinates are approximate. To fine-tune a pin: open the spot in Google Maps,
  right-click it and click the coordinates to copy "lat, lng".
*/
const touringData = {
  sarangan: {
    name: 'Telaga Sarangan',
    region: 'Magetan, East Java',
    lat: -7.6736,
    lng: 111.1935,
    story:
      'A cool highland lake on the slopes of Mount Lawu. After the long climb the engine finally goes quiet, the air turns crisp, and the lights across the water are all that is left of the day.',
    photos: [
      { src: 'assets/images/sarangan/1.jpg', caption: 'Cold air at the lake’s edge' },
      { src: 'assets/images/sarangan/2.jpg', caption: 'Parked and finally still' },
      { src: 'assets/images/sarangan/3.jpg', caption: 'Dusk over the water' },
      { src: 'assets/images/sarangan/4.jpg', caption: 'Back on the winding road' },
    ],
  },

  karangbolong: {
    name: 'Pantai Karang Bolong',
    region: 'Pacitan, East Java',
    lat: -8.2250,
    lng: 111.1150,
    story:
      'The south coast does not whisper: waves hit pale rock, wind carries salt, and the road home feels very far away in the best possible way.',
    photos: [
      { src: 'assets/images/karangbolong/1.jpg', caption: 'First glimpse of the Indian Ocean' },
      { src: 'assets/images/karangbolong/2.jpg', caption: 'Rock, surf and open sky' },
      { src: 'assets/images/karangbolong/3.jpg', caption: 'Salt on the visor' },
      { src: 'assets/images/karangbolong/4.jpg', caption: 'Last light on the shore' },
    ],
  },

  buyutan: {
    name: 'Pantai Buyutan',
    region: 'Pacitan, East Java',
    lat: -8.2380,
    lng: 111.0270,
    story:
      'A quieter pocket of the Pacitan coastline, a short ride from the last stop. Less noise, more horizon, and plenty of time to just sit with the sound of the sea.',
    photos: [
      { src: 'assets/images/buyutan/1.jpg', caption: 'A quiet stretch of sand' },
      { src: 'assets/images/buyutan/2.jpg', caption: 'Footprints and tide lines' },
      { src: 'assets/images/buyutan/3.jpg', caption: 'Waiting for the sky to turn' },
      { src: 'assets/images/buyutan/4.jpg', caption: 'The bike, the beach, the evening' },
    ],
  },

  dieng: {
    name: 'Dataran Tinggi Dieng',
    region: 'Wonosobo / Banjarnegara, Central Java',
    lat: -7.2000,
    lng: 109.9100,
    story:
      'A volcanic plateau where the mist pours between the hills and breath turns to cloud. Layers on, gloves tight, and the road seems to climb straight into the sky.',
    photos: [
      { src: 'assets/images/dieng/1.jpg', caption: 'Mist rolling over the plateau' },
      { src: 'assets/images/dieng/2.jpg', caption: 'Cold hands, warm drinks' },
      { src: 'assets/images/dieng/3.jpg', caption: 'Ridge lines in the haze' },
      { src: 'assets/images/dieng/4.jpg', caption: 'Descending through the clouds' },
    ],
  },

  telomoyo: {
    name: 'Gunung Telomoyo',
    region: 'Magelang / Semarang, Central Java',
    lat: -7.3800,
    lng: 110.4000,
    story:
      'A long ride up to a wide-open ridge with big views of the neighbouring volcanoes. Come early or stay late: the light up here does half the storytelling for you.',
    photos: [
      { src: 'assets/images/telomoyo/1.jpg', caption: 'Switchbacks toward the summit' },
      { src: 'assets/images/telomoyo/2.jpg', caption: 'Volcanoes on the horizon' },
      { src: 'assets/images/telomoyo/3.jpg', caption: 'Wide sky, thin air' },
      { src: 'assets/images/telomoyo/4.jpg', caption: 'One more look before heading down' },
    ],
  },
};

/*
  MUSIC
  -----
  Drop your MP3 at assets/music/night-ride.mp3, or add more tracks here.
  With several tracks, the prev/next buttons and auto-advance work automatically.
*/
const playlist = [
  { title: 'Night Ride', artist: 'Your track here', src: 'assets/music/night-ride.mp3' },
  // { title: 'Another Song', artist: 'Artist', src: 'assets/music/another-song.mp3' },
];

const AUDIO_SETTINGS = {
  startVolume: 0.7,   // 0 – 1
  fftSize: 1024,      // analyser resolution
  smoothing: 0.78,    // analyser smoothing 0 – 1
};

/* =========================================================================
   2. UTILITIES
   ========================================================================= */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
/** Frame-rate independent smoothing with separate attack / release speeds. */
const smoothTo = (cur, target, up, down, dt) =>
  cur + (target - cur) * (1 - Math.pow(1 - (target > cur ? up : down), dt * 60));

const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const IS_TOUCH = window.matchMedia('(pointer: coarse)').matches;

const fmtCoord = (lat, lng) =>
  `${Math.abs(lat).toFixed(4)}° ${lat < 0 ? 'S' : 'N'}, ${Math.abs(lng).toFixed(4)}° ${lng < 0 ? 'W' : 'E'}`;

/** Small seeded random generator, so the sky looks identical on every resize. */
function rng(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const stops = Object.entries(touringData).map(([key, d]) => ({ key, ...d }));
const stopKeys = stops.map((s) => s.key);

const ICON_CAMERA =
  '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="M4 7h3l2-2h6l2 2h3v12H4z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';

/* =========================================================================
   3. AUDIO ENGINE — Web Audio API analyser + floating player
   -------------------------------------------------------------------------
   `Beat` is the shared, read-only-by-others snapshot of the music:
     bass / mid / treble : smoothed energy 0–1
     pulse               : jumps to 1 on every detected beat, then decays
     level               : 0–1 "is music active" envelope
     bands               : 48 log-spaced frequency bands (0–1) for the wave
   ========================================================================= */
const Beat = { bass: 0, mid: 0, treble: 0, pulse: 0, level: 0, bands: new Float32Array(48) };

const AudioEngine = (() => {
  const el = $('#audio');
  const ui = {
    player: $('#player'), play: $('#pPlay'), prev: $('#pPrev'), next: $('#pNext'),
    mute: $('#pMute'), vol: $('#pVol'), title: $('#pTitle'), sub: $('#pSub'),
    prog: $('#pProgress'), bar: $('#pBar'), viz: $('#pViz'),
  };
  const vctx = ui.viz.getContext('2d');
  const vizDpr = Math.min(window.devicePixelRatio || 1, 2);
  ui.viz.width = 64 * vizDpr; ui.viz.height = 24 * vizDpr; vctx.scale(vizDpr, vizDpr);

  const SUB_IDLE = 'Tap play · or click anywhere';
  let ctx = null, analyser = null, gainNode = null, freq = null, wired = false;
  let index = 0, playing = false, demo = false, muted = false;
  let volume = AUDIO_SETTINGS.startVolume;
  let avgBass = 0, lastBeatAt = 0, lastSimBeat = -1;

  /* ---- Web Audio graph: <audio> → analyser → gain → speakers ---- */
  function getCtx() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e) { ctx = null; }
    return ctx;
  }

  // Opened by double-clicking index.html (file://)? Browsers block analysing local audio,
  // so we play it normally and drive the visuals with the simulated beat. On GitHub Pages
  // (https://) the real analyser is used.
  const LOCAL_FILE = location.protocol === 'file:';
  if (LOCAL_FILE) el.removeAttribute('crossorigin');

  function wire() {
    if (wired) return true;
    if (LOCAL_FILE) return false;
    const c = getCtx();
    if (!c) return false;
    try {
      const src = c.createMediaElementSource(el);
      analyser = c.createAnalyser();
      analyser.fftSize = AUDIO_SETTINGS.fftSize;
      analyser.smoothingTimeConstant = AUDIO_SETTINGS.smoothing;
      gainNode = c.createGain();
      gainNode.gain.value = muted ? 0 : volume;
      src.connect(analyser);
      analyser.connect(gainNode);
      gainNode.connect(c.destination);
      freq = new Uint8Array(analyser.frequencyBinCount);
      wired = true;
      el.volume = 1; // loudness is now controlled by gainNode
      return true;
    } catch (err) {
      console.warn('[audio] Web Audio graph unavailable; using simulated beat.', err);
      analyser = null;
      return false;
    }
  }

  /* ---- UI helpers ---- */
  const setSub = (text) => { ui.sub.textContent = text; };
  function setPlaying(on) {
    playing = on;
    ui.player.classList.toggle('is-playing', on);
    ui.play.setAttribute('aria-label', on ? 'Pause music' : 'Play music');
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = on ? 'playing' : 'paused';
  }
  function applyVolume() {
    const v = muted ? 0 : volume;
    if (gainNode && ctx) gainNode.gain.setTargetAtTime(v, ctx.currentTime, 0.03);
    else el.volume = v;
    ui.player.classList.toggle('is-muted', muted || v === 0);
    ui.vol.style.setProperty('--v', (muted ? 0 : volume * 100) + '%');
    ui.mute.setAttribute('aria-label', muted ? 'Unmute' : 'Mute');
  }

  /* ---- Transport ---- */
  function load(i) {
    index = (i + playlist.length) % playlist.length;
    const t = playlist[index];
    demo = false;
    el.loop = playlist.length === 1;
    el.src = t.src;
    el.load();
    ui.title.textContent = t.title;
    setSub(SUB_IDLE);
    ui.bar.style.width = '0%';
    if ('mediaSession' in navigator && window.MediaMetadata) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.artist || 'Java After Dark' });
    }
  }

  function enterDemo() {
    demo = true;
    setPlaying(true);
    setSub('Demo beat · add your MP3');
  }

  async function play() {
    wire();
    try {
      if (ctx && ctx.state !== 'running') await ctx.resume();
      await el.play();
      demo = false;
      setPlaying(true);
      setSub(playlist[index].artist || '');
    } catch (err) {
      if ((err && err.name === 'NotSupportedError') || el.error) {
        // MP3 file missing: run a simulated beat so you can still preview the visuals.
        enterDemo();
      } else {
        setPlaying(false);
        arm(); // browser blocked autoplay: try again on the next interaction
      }
    }
  }
  function pause() { el.pause(); setPlaying(false); }
  const toggle = () => (playing ? pause() : play());
  function skip(delta) { load(index + delta); play(); }

  /* ---- Smart autoplay: start now if allowed, otherwise on the first interaction ---- */
  const FIRST_EVENTS = ['click', 'touchend', 'keydown'];
  let armed = false;
  function onFirst(e) {
    disarm();
    Sky.enableTilt(); // iOS needs a user gesture to allow device-tilt parallax
    if (e.target && e.target.closest && e.target.closest('#pPlay')) return; // the button handles itself
    play();
  }
  function arm() {
    if (armed) return;
    armed = true;
    FIRST_EVENTS.forEach((ev) => window.addEventListener(ev, onFirst, true));
  }
  function disarm() {
    armed = false;
    FIRST_EVENTS.forEach((ev) => window.removeEventListener(ev, onFirst, true));
  }

  function init() {
    load(0);
    ui.vol.value = Math.round(volume * 100);
    applyVolume();

    ui.play.addEventListener('click', toggle);
    ui.prev.addEventListener('click', () => skip(-1));
    ui.next.addEventListener('click', () => skip(1));
    ui.mute.addEventListener('click', () => { muted = !muted; applyVolume(); });
    ui.vol.addEventListener('input', () => { volume = ui.vol.value / 100; muted = false; applyVolume(); });

    el.addEventListener('timeupdate', () => {
      if (el.duration && isFinite(el.duration)) ui.bar.style.width = (el.currentTime / el.duration) * 100 + '%';
    });
    el.addEventListener('ended', () => { if (playlist.length > 1) skip(1); });
    el.addEventListener('error', () => { setSub('Add your MP3 at ' + playlist[index].src); });
    ui.prog.addEventListener('click', (e) => {
      if (!el.duration || !isFinite(el.duration)) return;
      const r = ui.prog.getBoundingClientRect();
      el.currentTime = clamp((e.clientX - r.left) / r.width, 0, 1) * el.duration;
    });

    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.setActionHandler('play', play);
        navigator.mediaSession.setActionHandler('pause', pause);
        navigator.mediaSession.setActionHandler('previoustrack', () => skip(-1));
        navigator.mediaSession.setActionHandler('nexttrack', () => skip(1));
      } catch (e) { /* unsupported action: ignore */ }
    }

    // Autoplay: only attempt immediately if the browser already lets audio run.
    const c = getCtx();
    if (!c || c.state === 'running') play(); else arm();
  }

  /* ---- Per-frame analysis → Beat ---- */
  function avgRange(arr, a, b) {
    const lo = Math.max(1, Math.floor(a));
    const hi = Math.max(lo + 1, Math.min(arr.length, Math.ceil(b)));
    let s = 0;
    for (let i = lo; i < hi; i++) s += arr[i];
    return s / (hi - lo) / 255;
  }

  function update(dt, nowMs) {
    const bands = Beat.bands, nb = bands.length;
    let rawBass = 0, rawMid = 0, rawTre = 0;
    const live = playing && !demo && analyser && !el.paused;
    const simulated = playing && (demo || !analyser);

    if (live) {
      analyser.getByteFrequencyData(freq);
      const hz = ctx.sampleRate / analyser.fftSize;
      rawBass = avgRange(freq, 40 / hz, 150 / hz);
      rawMid = avgRange(freq, 250 / hz, 2000 / hz);
      rawTre = avgRange(freq, 4000 / hz, 10000 / hz);
      for (let i = 0; i < nb; i++) {
        const f0 = 40 * Math.pow(300, i / nb), f1 = 40 * Math.pow(300, (i + 1) / nb); // 40 Hz → 12 kHz
        const v = Math.pow(avgRange(freq, f0 / hz, f1 / hz), 1.15);
        bands[i] = smoothTo(bands[i], v, 0.6, 0.15, dt);
      }
      // Beat = bass energy clearly above its recent average
      avgBass = lerp(avgBass, rawBass, 0.03);
      if (rawBass > avgBass * 1.28 && rawBass > 0.32 && nowMs - lastBeatAt > 230) {
        Beat.pulse = 1;
        lastBeatAt = nowMs;
      }
    } else if (simulated) {
      // Gentle 84 BPM pulse so the visuals can be previewed without an MP3
      const t = nowMs / 1000, len = 60 / 84, ph = (t % len) / len, n = Math.floor(t / len);
      const hat = Math.exp(-((ph + 0.5) % 1) * 9) * 0.35;
      rawBass = Math.exp(-ph * 5.5) * 0.9;
      rawMid = 0.25 + 0.15 * Math.sin(t * 1.7) + hat * 0.3;
      rawTre = hat * 0.5;
      if (n !== lastSimBeat) { lastSimBeat = n; Beat.pulse = 1; }
      for (let i = 0; i < nb; i++) {
        const u = i / nb;
        const v = rawBass * Math.pow(1 - u, 2) + rawMid * 0.45 * Math.pow(Math.sin(i * 0.5 + t * 2), 2) + rawTre * u * 0.6;
        bands[i] = smoothTo(bands[i], clamp(v, 0, 1), 0.5, 0.15, dt);
      }
    } else {
      for (let i = 0; i < nb; i++) bands[i] = smoothTo(bands[i], 0, 0.5, 0.12, dt);
    }

    Beat.bass = smoothTo(Beat.bass, rawBass, 0.55, 0.12, dt);
    Beat.mid = smoothTo(Beat.mid, rawMid, 0.4, 0.1, dt);
    Beat.treble = smoothTo(Beat.treble, rawTre, 0.4, 0.1, dt);
    Beat.pulse *= Math.exp(-dt * 7);
    Beat.level = smoothTo(Beat.level, playing ? 1 : 0, 0.05, 0.04, dt);
  }

  /** Tiny equaliser inside the player pill. */
  function drawViz() {
    vctx.clearRect(0, 0, 64, 24);
    const n = 12, w = 3.4, gap = 2.6;
    for (let i = 0; i < n; i++) {
      const v = Beat.bands[Math.min(Beat.bands.length - 1, i * 3)];
      const h = Math.max(2, v * 26);
      vctx.fillStyle = `rgba(255, ${190 + Math.round(v * 40)}, 110, ${0.45 + v * 0.55})`;
      vctx.fillRect(i * (w + gap), 12 - h / 2, w, h);
    }
  }

  return { init, update, drawViz };
})();

/* =========================================================================
   4. NIGHT SKY — canvas scene
   Layers (back → front): gradient, milky way, stars, moon halo, moon,
   high mist, far ridge, low mist, near ridge, ground fog, particles,
   audio wave, shooting star. Everything shifts with mouse / tilt / scroll.
   ========================================================================= */
const Sky = (() => {
  const canvas = $('#sky');
  const ctx = canvas.getContext('2d', { alpha: false });
  const LOW_POWER = IS_TOUCH || window.innerWidth < 720;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const moon = { x: 0, y: 0, R: 60, size: 0, phase: 1, target: 1, composed: -1, full: null, sprite: null, tmp: null };

  let W = 0, H = 0, dpr = 1, maxDpr = 2;
  let bgGrad, waveGrad, fogGrad, milky = null;
  let stars = [], clouds = [], motes = [], ridges = [];
  let mist = [], glow = {}, halo = {};
  let shoot = null, nextShoot = 6, tiltOn = false;

  /* ---------- sprite factories (drawn once, reused every frame) ---------- */
  function softSprite(rgb, size, stops) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const r = size / 2;
    const gr = g.createRadialGradient(r, r, 0, r, r, r);
    stops.forEach(([o, a]) => gr.addColorStop(o, `rgba(${rgb},${a})`));
    g.fillStyle = gr;
    g.fillRect(0, 0, size, size);
    return c;
  }

  function makeSprites() {
    glow = {
      amber: softSprite('255,190,100', 64, [[0, 1], [0.25, 0.45], [1, 0]]),
      silver: softSprite('200,215,255', 64, [[0, 1], [0.25, 0.4], [1, 0]]),
      cool: softSprite('190,210,255', 32, [[0, 0.9], [1, 0]]),
    };
    const haloStops = [[0, 1], [0.15, 0.55], [0.4, 0.18], [0.7, 0.05], [1, 0]];
    halo = {
      blue: softSprite('110,150,230', 256, haloStops),
      silver: softSprite('190,210,255', 256, haloStops),
      white: softSprite('240,244,255', 256, haloStops),
    };
    mist = [1, 2, 3].map((seed) => {
      const c = document.createElement('canvas');
      c.width = 512; c.height = 220;
      const g = c.getContext('2d');
      const r = rng(seed * 17);
      for (let i = 0; i < 16; i++) {
        const x = 60 + r() * 392, y = 60 + r() * 100, rad = 50 + r() * 80;
        const gr = g.createRadialGradient(x, y, 0, x, y, rad);
        gr.addColorStop(0, `rgba(165,185,220,${0.05 + r() * 0.09})`);
        gr.addColorStop(1, 'rgba(165,185,220,0)');
        g.fillStyle = gr;
        g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
      return c;
    });
  }

  /* ---------- moon: procedural craters + maria, optional crescent ---------- */
  function buildMoon() {
    const R = moon.R, size = Math.ceil(R * 2 + 8), s = Math.ceil(size * dpr);
    const c = document.createElement('canvas');
    c.width = c.height = s;
    const g = c.getContext('2d');
    g.scale(dpr, dpr);
    const cx = size / 2, cy = size / 2, rand = rng(7);

    g.save();
    g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.clip();

    // Base disc with soft limb shading
    let gr = g.createRadialGradient(cx - R * 0.25, cy - R * 0.3, R * 0.1, cx, cy, R);
    gr.addColorStop(0, '#fbf8ee'); gr.addColorStop(0.55, '#dfe2e6'); gr.addColorStop(1, '#a9b2c2');
    g.fillStyle = gr; g.fillRect(0, 0, size, size);

    // Maria (the dark "seas")
    [[-0.32, -0.28, 0.34, 0.5], [0.1, -0.38, 0.22, 0.45], [0.28, -0.05, 0.26, 0.5], [-0.45, 0.05, 0.3, 0.42],
     [-0.1, 0.28, 0.26, 0.38], [0.3, 0.4, 0.16, 0.3], [0, 0, 0.18, 0.15]].forEach(([mx, my, mr, a]) => {
      const x = cx + mx * R, y = cy + my * R, r = mr * R;
      const mg = g.createRadialGradient(x, y, 0, x, y, r);
      mg.addColorStop(0, `rgba(78,90,112,${a * 0.55})`); mg.addColorStop(1, 'rgba(78,90,112,0)');
      g.fillStyle = mg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    });

    // Craters
    for (let i = 0; i < 46; i++) {
      const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * R * 0.92;
      const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, r = R * (0.012 + rand() * rand() * 0.07);
      g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = `rgba(60,70,92,${0.08 + rand() * 0.12})`; g.fill();
      g.beginPath(); g.arc(x - r * 0.2, y - r * 0.2, r, 0, 7); g.strokeStyle = `rgba(255,255,255,${0.1 + rand() * 0.15})`; g.lineWidth = 0.6; g.stroke();
    }

    // Limb darkening
    const limb = g.createRadialGradient(cx, cy, R * 0.6, cx, cy, R);
    limb.addColorStop(0, 'rgba(8,14,30,0)'); limb.addColorStop(1, 'rgba(8,14,30,0.5)');
    g.fillStyle = limb; g.fillRect(0, 0, size, size);
    g.restore();

    moon.full = c; moon.size = size; moon.composed = -1;
    moon.sprite = document.createElement('canvas');
    moon.tmp = document.createElement('canvas');
  }

  /** Builds the current phase from the full-moon sprite (only when phase changes). */
  function composeMoon() {
    const { full, size, R, phase, sprite, tmp } = moon;
    const s = full.width;
    sprite.width = s; sprite.height = s;
    const g = sprite.getContext('2d');
    if (phase >= 0.995) { g.drawImage(full, 0, 0); moon.composed = phase; return; }

    g.globalAlpha = 0.07; g.drawImage(full, 0, 0); g.globalAlpha = 1; // faint earthshine on the dark side

    tmp.width = s; tmp.height = s;
    const t = tmp.getContext('2d');
    t.drawImage(full, 0, 0);
    t.globalCompositeOperation = 'destination-out';
    t.setTransform(dpr, 0, 0, dpr, 0, 0);
    const off = lerp(R * 0.55, R * 2.4, phase);
    const cx = size / 2 + off * 0.96, cy = size / 2 - off * 0.28;
    const gr = t.createRadialGradient(cx, cy, 0, cx, cy, R * 1.06);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.93, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    t.fillStyle = gr; t.fillRect(0, 0, size, size);
    g.drawImage(tmp, 0, 0);
    moon.composed = phase;
  }

  /* ---------- scene content ---------- */
  function makeStars() {
    const r = rng(42), n = LOW_POWER ? 170 : 300;
    const tints = ['#dfe8ff', '#fff1d6', '#bcd2ff', '#ffffff'];
    stars = [];
    for (let i = 0; i < n; i++) {
      const layer = i % 10 < 6 ? 0 : i % 10 < 9 ? 1 : 2;
      stars.push({
        x: r(), y: Math.pow(r(), 1.25) * 0.92, layer,
        r: 0.35 + r() * [0.5, 0.8, 1.2][layer],
        a: 0.35 + r() * 0.6, sp: 0.6 + r() * 2.2, ph: r() * 6.28,
        c: tints[(r() * tints.length) | 0],
      });
    }
  }

  function makeClouds() {
    const r = rng(11);
    clouds = [];
    const high = LOW_POWER ? 4 : 6, low = LOW_POWER ? 3 : 5;
    for (let i = 0; i < high; i++) clouds.push({ x: r() * 1.6 - 0.3, y: 0.08 + r() * 0.42, s: 1.2 + r() * 1.6, v: 0.004 + r() * 0.006, a: 0.5 + r() * 0.5, spr: i % 3, low: false });
    for (let i = 0; i < low; i++) clouds.push({ x: r() * 1.6 - 0.3, y: 0.66 + r() * 0.2, s: 1.8 + r() * 1.8, v: 0.006 + r() * 0.01, a: 0.55 + r() * 0.45, spr: (i + 1) % 3, low: true });
  }

  function makeMotes() {
    const r = rng(99), n = LOW_POWER ? 34 : 70;
    motes = [];
    for (let i = 0; i < n; i++) {
      motes.push({ x: r(), y: r(), z: r(), vx: (r() - 0.5) * 0.01, vy: -(0.008 + r() * 0.03), s: 0.6 + r() * 1.4, ph: r() * 6.28, amber: r() < 0.6 });
    }
  }

  /** Faint milky-way band, pre-rendered once per resize at half resolution. */
  function buildMilky() {
    if (LOW_POWER) { milky = null; return; }
    const w = Math.ceil(W / 2), h = Math.ceil(H / 2);
    milky = document.createElement('canvas');
    milky.width = w; milky.height = h;
    const g = milky.getContext('2d');
    const r = rng(5), diag = Math.hypot(w, h);
    g.translate(w * 0.45, h * 0.4);
    g.rotate(-0.55);
    const gr = g.createLinearGradient(0, -h * 0.2, 0, h * 0.2);
    gr.addColorStop(0, 'rgba(150,175,235,0)'); gr.addColorStop(0.5, 'rgba(150,175,235,0.11)'); gr.addColorStop(1, 'rgba(150,175,235,0)');
    g.fillStyle = gr; g.fillRect(-diag, -h * 0.2, diag * 2, h * 0.4);
    for (let i = 0; i < 700; i++) {
      const x = (r() - 0.5) * diag * 1.4, y = (r() + r() + r() - 1.5) * h * 0.11;
      g.fillStyle = `rgba(215,225,255,${0.12 + r() * 0.35})`;
      g.fillRect(x, y, 0.8, 0.8);
    }
  }

  /** Two layered silhouette ridges with volcano cones (very Java). */
  function buildRidges() {
    const defs = [
      { base: 0.80, amp: 0.05, depth: 26, seed: 2, peaks: [[0.24, 0.13, 0.17], [0.62, 0.09, 0.14]], top: '#12203a', bot: '#070d1b', edge: 0.16 },
      { base: 0.90, amp: 0.035, depth: 46, seed: 5, peaks: [[0.86, 0.10, 0.2]], top: '#0a1426', bot: '#03060d', edge: 0.10 },
    ];
    const step = 8, pad = 80;
    ridges = defs.map((d) => {
      const pts = [];
      for (let x = -pad; x <= W + pad; x += step) {
        const u = x / W;
        const n = 0.5 * Math.sin(u * 7 + d.seed) + 0.28 * Math.sin(u * 17 + d.seed * 2.1) + 0.14 * Math.sin(u * 41 + d.seed * 3.3);
        let y = d.base - n * d.amp;
        d.peaks.forEach(([pu, ph, pw]) => { y -= ph * Math.pow(Math.max(0, 1 - Math.abs(u - pu) / pw), 1.35); });
        pts.push(x, y * H);
      }
      const grad = ctx.createLinearGradient(0, H * (d.base - 0.14), 0, H);
      grad.addColorStop(0, d.top); grad.addColorStop(1, d.bot);
      return { ...d, pts, grad, pad };
    });
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#01030a'); bgGrad.addColorStop(0.35, '#050c1c');
    bgGrad.addColorStop(0.7, '#0a1730'); bgGrad.addColorStop(1, '#0e1f3a');
    waveGrad = ctx.createLinearGradient(0, 0, W, 0);
    waveGrad.addColorStop(0, 'rgba(255,190,110,0.9)'); waveGrad.addColorStop(0.5, 'rgba(210,225,255,0.9)'); waveGrad.addColorStop(1, 'rgba(255,190,110,0.9)');
    fogGrad = ctx.createLinearGradient(0, H * 0.7, 0, H);
    fogGrad.addColorStop(0, 'rgba(3,6,14,0)'); fogGrad.addColorStop(1, 'rgba(3,6,14,0.7)');

    moon.R = clamp(Math.min(W, H) * 0.085, 44, 92);
    moon.x = W * (W < 720 ? 0.72 : 0.76);
    moon.y = H * (W < 720 ? 0.2 : 0.26);
    buildMoon();
    buildRidges();
    buildMilky();
  }

  /* ---------- per-frame drawing ---------- */
  function drawRidge(rd, ox) {
    const p = rd.pts, n = p.length;
    ctx.beginPath();
    ctx.moveTo(p[0] + ox, p[1]);
    for (let i = 2; i < n; i += 2) ctx.lineTo(p[i] + ox, p[i + 1]);
    ctx.lineTo(W + rd.pad + ox, H + 2); ctx.lineTo(-rd.pad + ox, H + 2); ctx.closePath();
    ctx.fillStyle = rd.grad; ctx.fill();
    // Moonlit rim
    ctx.beginPath();
    ctx.moveTo(p[0] + ox, p[1]);
    for (let i = 2; i < n; i += 2) ctx.lineTo(p[i] + ox, p[i + 1]);
    ctx.strokeStyle = `rgba(170,195,245,${rd.edge * (0.55 + 0.45 * moon.phase)})`;
    ctx.lineWidth = 1; ctx.stroke();
  }

  function drawCloud(c, t, dt, px, mx, my) {
    c.x += c.v * dt * (REDUCED ? 0.3 : 1);
    if (c.x > 1.35) c.x = -0.4;
    const cw = Math.max(280, W * 0.42) * c.s, ch = (cw * 220) / 512;
    const x = c.x * W - cw / 2 - px * (c.low ? 40 : 30), y = c.y * H - ch / 2;
    const dist = Math.hypot(x + cw / 2 - mx, y + ch / 2 - my);
    const boost = clamp(1 - dist / (moon.R * 8), 0, 1); // clouds near the moon catch its light
    ctx.globalAlpha = clamp(c.a * (0.7 + boost * 0.9) + Beat.bass * 0.12 * boost, 0, 1);
    ctx.drawImage(mist[c.spr], x, y, cw, ch);
  }

  function drawWave(t) {
    const lvl = Beat.level;
    if (lvl < 0.02) return;
    const b = Beat.bands, n = b.length, base = H - 14, amp = Math.min(70, H * 0.09);
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = waveGrad;
    [[1, 0, 1.5, 1], [-0.45, 1.3, 1, 0.45]].forEach(([dir, phaseShift, lw, alphaMul]) => {
      ctx.lineWidth = lw;
      ctx.globalAlpha = lvl * (0.14 + Beat.bass * 0.34 + Beat.pulse * 0.14) * alphaMul;
      ctx.beginPath();
      let x0 = 0, y0 = base - dir * b[0] * amp;
      ctx.moveTo(x0, y0);
      for (let i = 1; i < n; i++) {
        const x = (i / (n - 1)) * W;
        const y = base - dir * b[i] * amp * (0.55 + 0.45 * Math.sin(t * 2 + i * 0.5 + phaseShift));
        ctx.quadraticCurveTo(x0, y0, (x0 + x) / 2, (y0 + y) / 2);
        x0 = x; y0 = y;
      }
      ctx.lineTo(x0, y0);
      ctx.stroke();
    });
  }

  function frame(t, dt) {
    const k = 1 - Math.exp(-dt * 3.2);
    pointer.x += (pointer.tx - pointer.x) * k;
    pointer.y += (pointer.ty - pointer.y) * k;
    const px = REDUCED ? 0 : pointer.x, py = REDUCED ? 0 : pointer.y;
    const sy = window.scrollY || 0;
    const bass = Beat.bass, pulse = Beat.pulse;

    // Ease the moon phase toward its target
    moon.phase += (moon.target - moon.phase) * (1 - Math.exp(-dt * 2.2));
    if (Math.abs(moon.target - moon.phase) < 0.002) moon.phase = moon.target;
    if (moon.composed !== moon.phase) composeMoon();

    // 1. Background + milky way
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);
    if (milky) {
      ctx.globalAlpha = 0.75;
      ctx.drawImage(milky, -px * 6 - 20, -py * 4 - sy * 0.01 - 20, W + 40, H + 40);
    }

    // 2. Twinkling stars (3 parallax layers)
    const depths = [5, 11, 19];
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i], d = depths[s.layer];
      const x = s.x * W - px * d, y = s.y * H - py * d * 0.6 - sy * 0.02 * (s.layer + 1);
      if (y < -4) continue;
      const tw = 0.55 + 0.45 * Math.sin(t * s.sp + s.ph);
      ctx.globalAlpha = clamp(s.a * tw * (0.85 + bass * 0.3), 0, 1);
      ctx.fillStyle = s.c;
      if (s.r < 0.9) ctx.fillRect(x, y, s.r * 1.6, s.r * 1.6);
      else { ctx.beginPath(); ctx.arc(x, y, s.r, 0, 6.283); ctx.fill(); }
      if (s.layer === 2 && s.r > 1.1) { ctx.globalAlpha = s.a * tw * 0.35; ctx.drawImage(glow.cool, x - 9, y - 9, 18, 18); }
    }

    // 3. Moon halo — pulses with the bass
    const mx = moon.x - px * 24, my = moon.y - py * 16 - Math.min(sy, H) * 0.12;
    const kPhase = 0.55 + 0.45 * moon.phase, breathe = 0.5 + 0.5 * Math.sin(t * 0.55);
    ctx.globalCompositeOperation = 'lighter';
    let r = moon.R * (6.5 + bass * 1.8 + pulse * 1.0);
    ctx.globalAlpha = (0.2 + 0.05 * breathe + bass * 0.22 + pulse * 0.1) * kPhase;
    ctx.drawImage(halo.blue, mx - r, my - r, r * 2, r * 2);
    r = moon.R * (3.0 + bass * 0.7 + pulse * 0.4);
    ctx.globalAlpha = (0.22 + bass * 0.25 + pulse * 0.12) * kPhase;
    ctx.drawImage(halo.silver, mx - r, my - r, r * 2, r * 2);
    r = moon.R * (1.55 + pulse * 0.18);
    ctx.globalAlpha = (0.35 + bass * 0.3) * kPhase;
    ctx.drawImage(halo.white, mx - r, my - r, r * 2, r * 2);

    // 4. Moon
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    const sz = moon.size * (1 + bass * 0.014 + pulse * 0.01);
    ctx.drawImage(moon.sprite, mx - sz / 2, my - sz / 2, sz, sz);

    // 5. High mist drifting across the moon
    for (let i = 0; i < clouds.length; i++) if (!clouds[i].low) drawCloud(clouds[i], t, dt, px, mx, my);
    ctx.globalAlpha = 1;

    // 6. Ridges with valley mist between them
    drawRidge(ridges[0], -px * ridges[0].depth);
    for (let i = 0; i < clouds.length; i++) if (clouds[i].low) drawCloud(clouds[i], t, dt, px, mx, my);
    ctx.globalAlpha = 1;
    drawRidge(ridges[1], -px * ridges[1].depth);
    ctx.fillStyle = fogGrad; ctx.fillRect(0, H * 0.7, W, H * 0.3);

    // 7. Floating particles — swell and speed up on the beat
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      m.y += m.vy * dt * (1 + bass * 2.2 + pulse * 1.2);
      m.x += (m.vx + Math.sin(t * 0.4 + m.ph) * 0.006) * dt;
      if (m.y < -0.05) { m.y = 1.05; m.x = Math.random(); }
      if (m.x < -0.05) m.x = 1.05; else if (m.x > 1.05) m.x = -0.05;
      const tw = 0.5 + 0.5 * Math.sin(t * 1.3 + m.ph);
      const size = (5 + m.s * 7) * (1 + pulse * 0.7 + bass * 0.3);
      ctx.globalAlpha = clamp((0.18 + 0.45 * m.z) * tw * (0.6 + bass * 0.9 + pulse * 0.5), 0, 1);
      ctx.drawImage(m.amber ? glow.amber : glow.silver, m.x * W - px * (10 + m.z * 24) - size, m.y * H - py * (6 + m.z * 14) - size, size * 2, size * 2);
    }

    // 8. Minimal audio wave along the bottom edge
    drawWave(t);

    // 9. Occasional shooting star
    if (!REDUCED) {
      nextShoot -= dt;
      if (nextShoot <= 0 && !shoot) {
        shoot = { x: W * (0.2 + Math.random() * 0.7), y: H * (0.05 + Math.random() * 0.25), vx: -(400 + Math.random() * 250), vy: 180 + Math.random() * 120, life: 0 };
        nextShoot = 9 + Math.random() * 14;
      }
    }
    if (shoot) {
      shoot.life += dt; shoot.x += shoot.vx * dt; shoot.y += shoot.vy * dt;
      const a = Math.sin(Math.min(1, shoot.life / 0.9) * Math.PI);
      const ang = Math.atan2(shoot.vy, shoot.vx), len = 90;
      const tx = shoot.x - Math.cos(ang) * len, ty = shoot.y - Math.sin(ang) * len;
      const g = ctx.createLinearGradient(shoot.x, shoot.y, tx, ty);
      g.addColorStop(0, `rgba(255,255,255,${0.9 * a})`); g.addColorStop(1, 'rgba(160,190,255,0)');
      ctx.globalAlpha = 1; ctx.strokeStyle = g; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(shoot.x, shoot.y); ctx.lineTo(tx, ty); ctx.stroke();
      if (shoot.life > 0.9) shoot = null;
    }

    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  /* ---------- input: mouse + device tilt ---------- */
  function onTilt(e) {
    if (e.gamma == null || e.beta == null) return;
    pointer.tx = clamp(e.gamma / 28, -1, 1);
    pointer.ty = clamp((e.beta - 50) / 28, -1, 1);
  }
  /** Device-tilt parallax. iOS requires a user gesture to grant permission. */
  function enableTilt() {
    if (tiltOn || REDUCED || typeof DeviceOrientationEvent === 'undefined') return;
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
      DeviceOrientationEvent.requestPermission()
        .then((res) => { if (res === 'granted') { tiltOn = true; window.addEventListener('deviceorientation', onTilt); } })
        .catch(() => {});
    } else if (IS_TOUCH) {
      tiltOn = true;
      window.addEventListener('deviceorientation', onTilt);
    }
  }

  function init() {
    makeSprites(); makeStars(); makeClouds(); makeMotes();
    resize();
    let timer = 0;
    window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(resize, 120); });
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      pointer.tx = (e.clientX / W - 0.5) * 2;
      pointer.ty = (e.clientY / H - 0.5) * 2;
    }, { passive: true });
    if (IS_TOUCH && typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission !== 'function') enableTilt();
  }

  /** Called by the main loop if frames are consistently slow. */
  function degrade() {
    if (dpr > 1) { maxDpr = 1; resize(); }
    motes = motes.slice(0, Math.floor(motes.length / 2));
    milky = null;
  }

  /** Switch between full moon and crescent. Returns true when crescent. */
  function togglePhase() {
    moon.target = moon.target > 0.6 ? 0.28 : 1;
    return moon.target < 0.6;
  }

  return { init, frame, enableTilt, degrade, togglePhase };
})();

/* =========================================================================
   5. MAP — stylized dark SVG of Java, built from lat/lng pairs
   Equirectangular projection: 100 SVG units per degree.
   ========================================================================= */
const MapView = (() => {
  const svg = $('#mapSvg');
  const stage = $('#mapStage');
  const tip = $('#mapTooltip');
  const NS = 'http://www.w3.org/2000/svg';
  const L0 = 105, LAT0 = -5.2, S = 100;
  const proj = (lng, lat) => [(lng - L0) * S, (LAT0 - lat) * S];
  const WORLD = { x: 0, y: 0, w: 1100, h: 400 };
  const view = { cx: 0, cy: 0, k: 1 };
  let wideMode = true; // wide stages show the whole island; narrow (phone) stages open on the pins

  /** Opening view: whole of Java on wide screens, a closer look at the five pins on phones. */
  function defaultView() {
    const r = stage.getBoundingClientRect();
    wideMode = r.width / Math.max(1, r.height) >= 1.2;
    const [cx, cy] = wideMode ? proj(109.85, -7.35) : proj(110.5, -7.6);
    return { cx, cy, k: 1 };
  }
  const screenItems = []; // groups that keep a constant pixel size while zooming
  let onSelect = () => {};

  /* Simplified coastlines [lng, lat], clockwise from Merak (north-west tip) */
  const JAVA = [
    [105.99, -5.92], [106.40, -6.02], [106.70, -6.05], [106.98, -6.00], [107.20, -5.93], [107.65, -6.20],
    [108.10, -6.25], [108.35, -6.33], [108.58, -6.72], [109.00, -6.85], [109.40, -6.87], [109.70, -6.88],
    [110.15, -6.90], [110.42, -6.94], [110.62, -6.88], [110.75, -6.55], [110.88, -6.43], [111.15, -6.55],
    [111.45, -6.68], [111.80, -6.80], [112.10, -6.90], [112.45, -6.90], [112.65, -7.13], [112.78, -7.20],
    [113.00, -7.62], [113.50, -7.72], [114.00, -7.68], [114.35, -7.78], [114.45, -8.20], [114.40, -8.55],
    [114.35, -8.74], [114.05, -8.65], [113.80, -8.45], [113.45, -8.37], [113.10, -8.30], [112.70, -8.42],
    [112.30, -8.40], [111.90, -8.30], [111.55, -8.33], [111.30, -8.27], [111.10, -8.24], [110.90, -8.22],
    [110.60, -8.17], [110.40, -8.12], [110.30, -8.02], [110.00, -7.95], [109.75, -7.82], [109.40, -7.73],
    [109.00, -7.73], [108.70, -7.70], [108.40, -7.72], [107.90, -7.72], [107.60, -7.50], [107.20, -7.42],
    [106.40, -7.38], [106.55, -7.05], [106.45, -6.95], [106.30, -6.80], [105.60, -6.85], [105.25, -6.80],
    [105.22, -6.75], [105.35, -6.50], [105.60, -6.20], [105.90, -6.05],
  ];
  const MADURA = [
    [112.72, -7.05], [112.90, -6.90], [113.30, -6.88], [113.70, -6.90], [114.10, -7.00],
    [113.90, -7.15], [113.50, -7.20], [113.10, -7.20], [112.75, -7.15],
  ];
  const BALI = [
    [114.43, -8.15], [114.80, -8.15], [115.40, -8.10], [115.70, -8.40],
    [115.70, -8.75], [115.20, -8.85], [114.80, -8.65], [114.50, -8.50],
  ];
  const CITIES = [
    ['Jakarta', 106.85, -6.2], ['Bandung', 107.61, -6.91], ['Semarang', 110.42, -6.97], ['Yogyakarta', 110.37, -7.8],
    ['Surakarta', 110.82, -7.57], ['Surabaya', 112.75, -7.25], ['Malang', 112.63, -7.98],
  ];

  const mk = (name, attrs = {}, parent) => {
    const n = document.createElementNS(NS, name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };
  const screenGroup = (x, y, parent, cls) => {
    const g = mk('g', { class: 'sp' + (cls ? ' ' + cls : '') }, parent);
    screenItems.push({ g, x, y });
    return g;
  };

  /** Closed Catmull-Rom spline through the points → smooth, natural coastline. */
  function smoothPath(ll) {
    const pts = ll.map(([lng, lat]) => proj(lng, lat));
    const n = pts.length, f = (v) => v.toFixed(1);
    let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)},${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)},${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])},${f(p2[1])}`;
    }
    return d + 'Z';
  }

  /* ---------- view (pan / zoom) ---------- */
  function dims() {
    const r = stage.getBoundingClientRect();
    const cw = Math.max(1, r.width), ch = Math.max(1, r.height), aspect = cw / ch;
    const w = (aspect >= 1.2 ? 1000 : 330) / view.k;
    return { w, h: w / aspect, cw, ch, rect: r };
  }

  function applyView() {
    const { w, h, cw } = dims();
    view.cx = clamp(view.cx, WORLD.x, WORLD.x + WORLD.w);
    view.cy = clamp(view.cy, WORLD.y, WORLD.y + WORLD.h);
    svg.setAttribute('viewBox', `${view.cx - w / 2} ${view.cy - h / 2} ${w} ${h}`);
    const u = w / cw; // SVG units per screen pixel
    for (const it of screenItems) it.g.setAttribute('transform', `translate(${it.x} ${it.y}) scale(${u})`);
    stage.classList.toggle('zoomed', view.k > 1.05);
    stage.classList.toggle('show-labels', view.k >= 2.2);
    hideTip();
  }

  function zoomAt(factor, clientX, clientY) {
    const d = dims();
    const fx = (clientX - d.rect.left) / d.cw, fy = (clientY - d.rect.top) / d.ch;
    const wx = view.cx - d.w / 2 + fx * d.w, wy = view.cy - d.h / 2 + fy * d.h;
    view.k = clamp(view.k * factor, 0.7, 7);
    const d2 = dims();
    view.cx = wx - (fx - 0.5) * d2.w;
    view.cy = wy - (fy - 0.5) * d2.h;
    applyView();
  }

  function panBy(dx, dy) {
    const { w, cw } = dims();
    view.cx -= dx * (w / cw);
    view.cy -= dy * (w / cw);
    applyView();
  }

  let anim = 0;
  function animateTo(target, ms = 450) {
    cancelAnimationFrame(anim);
    if (REDUCED) { Object.assign(view, target); applyView(); return; }
    const from = { ...view }, t0 = performance.now();
    const step = (now) => {
      const p = clamp((now - t0) / ms, 0, 1), e = 1 - Math.pow(1 - p, 3);
      view.cx = lerp(from.cx, target.cx, e); view.cy = lerp(from.cy, target.cy, e); view.k = lerp(from.k, target.k, e);
      applyView();
      if (p < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }

  /* ---------- tooltip ---------- */
  function showTip(key, pin) {
    const d = touringData[key];
    tip.innerHTML = '<strong></strong><span></span><code></code>';
    tip.children[0].textContent = d.name;
    tip.children[1].textContent = d.region;
    tip.children[2].textContent = fmtCoord(d.lat, d.lng);
    const pr = pin.querySelector('.pin-core').getBoundingClientRect();
    const sr = stage.getBoundingClientRect();
    const tw = tip.offsetWidth || 180;
    tip.style.left = clamp(pr.left + pr.width / 2 - sr.left, tw / 2 + 8, sr.width - tw / 2 - 8) + 'px';
    tip.style.top = Math.max(pr.top - sr.top, (tip.offsetHeight || 70) + 24) + 'px';
    tip.classList.add('show');
    tip.setAttribute('aria-hidden', 'false');
  }
  function hideTip() {
    tip.classList.remove('show');
    tip.setAttribute('aria-hidden', 'true');
  }

  /* ---------- build ---------- */
  function build() {
    svg.innerHTML = `
      <defs>
        <linearGradient id="landGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#1f365f"/><stop offset="1" stop-color="#0f1d38"/>
        </linearGradient>
        <filter id="mapBlur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>
      </defs>`;

    // Graticule
    const grat = mk('g', { class: 'graticule' }, svg);
    for (let lng = 103; lng <= 118; lng++) { const x = (lng - L0) * S; mk('line', { x1: x, y1: -200, x2: x, y2: 700 }, grat); }
    for (let lat = -4; lat >= -11; lat--) { const y = (LAT0 - lat) * S; mk('line', { x1: -200, y1: y, x2: 1300, y2: y }, grat); }

    // Land masses: blurred moonlit rim underneath + crisp fill on top
    [JAVA, MADURA, BALI].forEach((poly) => {
      const d = smoothPath(poly);
      mk('path', { d, class: 'land-glow' }, svg);
      mk('path', { d, class: 'land' }, svg);
    });

    // Sea labels
    [['JAVA SEA', 110.4, -6.0], ['INDIAN OCEAN', 110.6, -9.0]].forEach(([txt, lng, lat]) => {
      const [x, y] = proj(lng, lat);
      const g = screenGroup(x, y, svg);
      mk('text', { class: 'sea-label' }, g).textContent = txt;
    });

    // Reference cities
    CITIES.forEach(([name, lng, lat]) => {
      const [x, y] = proj(lng, lat);
      const g = screenGroup(x, y, svg, 'city');
      mk('circle', { r: 2.5 }, g);
      mk('text', { x: 7, y: 3.5 }, g).textContent = name;
    });

    // Destination pins (drawn last so they sit on top)
    stops.forEach((s, i) => {
      const [x, y] = proj(s.lng, s.lat);
      const g = screenGroup(x, y, svg, 'pin');
      g.setAttribute('tabindex', '0');
      g.setAttribute('role', 'button');
      g.setAttribute('aria-label', `${s.name}, ${s.region}. Open photo gallery`);
      g.dataset.key = s.key;
      g.innerHTML = `
        <circle class="pin-ripple" r="7" style="animation-delay:${(i * 0.65).toFixed(2)}s"></circle>
        <circle class="pin-ripple" r="7" style="animation-delay:${(i * 0.65 + 1.7).toFixed(2)}s"></circle>
        <g class="pin-body">
          <circle class="pin-glow" r="10"></circle>
          <circle class="pin-core" r="4.5"></circle>
          <circle class="pin-dot" r="1.7"></circle>
        </g>
        <circle class="pin-hit" r="11"></circle>
        <text class="pin-label" y="-14"></text>`;
      g.querySelector('.pin-label').textContent = s.name;

      g.addEventListener('pointerenter', () => showTip(s.key, g));
      g.addEventListener('pointerleave', hideTip);
      g.addEventListener('focus', () => showTip(s.key, g));
      g.addEventListener('blur', hideTip);
      g.addEventListener('click', () => { hideTip(); onSelect(s.key, g); });
      g.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hideTip(); onSelect(s.key, g); }
      });
    });
  }

  function bindControls() {
    $('#zoomIn').addEventListener('click', () => animateTo({ cx: view.cx, cy: view.cy, k: clamp(view.k * 1.6, 0.7, 7) }, 350));
    $('#zoomOut').addEventListener('click', () => animateTo({ cx: view.cx, cy: view.cy, k: clamp(view.k / 1.6, 0.7, 7) }, 350));
    $('#zoomReset').addEventListener('click', () => animateTo(defaultView(), 600));

    // Ctrl/⌘ + wheel (or trackpad pinch) zooms; a plain wheel still scrolls the page
    stage.addEventListener('wheel', (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      zoomAt(Math.exp(-e.deltaY * 0.0025), e.clientX, e.clientY);
    }, { passive: false });

    // Drag to pan, two fingers to pinch
    const pts = new Map();
    let drag = false, pinchDist = 0;
    svg.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.pin')) return;
      svg.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 1) { drag = true; stage.classList.add('dragging'); }
      else if (pts.size === 2) { drag = false; const [a, b] = [...pts.values()]; pinchDist = Math.hypot(a.x - b.x, a.y - b.y); }
    });
    svg.addEventListener('pointermove', (e) => {
      const prev = pts.get(e.pointerId);
      if (!prev) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) {
        const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinchDist) zoomAt(d / pinchDist, (a.x + b.x) / 2, (a.y + b.y) / 2);
        pinchDist = d;
      } else if (drag) {
        panBy(e.clientX - prev.x, e.clientY - prev.y);
      }
    });
    const end = (e) => {
      pts.delete(e.pointerId);
      if (pts.size < 2) pinchDist = 0;
      if (pts.size === 0) { drag = false; stage.classList.remove('dragging'); }
      else if (pts.size === 1) drag = true;
    };
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', end);
  }

  function init(selectCb) {
    onSelect = selectCb;
    build();
    bindControls();
    Object.assign(view, defaultView());
    applyView();
    // If the stage flips between wide and narrow (e.g. phone rotation), re-open on the matching default view
    const onResize = () => {
      const r = stage.getBoundingClientRect();
      if ((r.width / Math.max(1, r.height) >= 1.2) !== wideMode) Object.assign(view, defaultView());
      applyView();
    };
    if ('ResizeObserver' in window) new ResizeObserver(onResize).observe(stage);
    else window.addEventListener('resize', onResize);
  }

  return { init, stage };
})();

/* =========================================================================
   6. GALLERY — glass drawer (desktop) / bottom sheet (mobile)
   ========================================================================= */
const Gallery = (() => {
  const el = $('#gallery');
  const backdrop = $('#backdrop');
  const grid = $('#photoGrid');
  const input = $('#photoInput');
  const closeBtn = $('#galleryClose');
  const userPhotos = {};         // key → [{ src, caption, preview: true }] (this session only)
  const objectUrls = [];         // revoked on page unload
  let current = null, opener = null;

  const photosFor = (key) => [...touringData[key].photos, ...(userPhotos[key] || [])];

  /** Friendly placeholder when an image file hasn't been added yet. */
  function placeholder(photo) {
    const d = document.createElement('div');
    d.className = 'ph';
    d.innerHTML = ICON_CAMERA + '<span></span><code></code>';
    d.children[1].textContent = photo.preview ? 'This file can’t be previewed (try JPG, PNG or WebP)' : 'Add your photo at';
    d.children[2].textContent = photo.preview ? '' : photo.src;
    return d;
  }

  function photoItem(photo, i) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'photo';
    btn.style.setProperty('--i', Math.min(i, 8));
    btn.setAttribute('aria-label', `Open photo ${i + 1}${photo.caption ? ': ' + photo.caption : ''}`);

    const img = new Image();
    img.alt = photo.caption || '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.addEventListener('error', () => { img.remove(); btn.prepend(placeholder(photo)); }, { once: true });
    img.src = photo.src;
    btn.appendChild(img);

    if (photo.caption) {
      const cap = document.createElement('span');
      cap.className = 'cap';
      cap.textContent = photo.caption;
      btn.appendChild(cap);
    }
    if (photo.preview) {
      const b = document.createElement('span');
      b.className = 'badge';
      b.textContent = 'Preview';
      btn.appendChild(b);
    }
    btn.addEventListener('click', () => Lightbox.open(photosFor(current), i, btn));
    return btn;
  }

  function renderGrid() {
    const list = photosFor(current);
    grid.textContent = '';
    list.forEach((p, i) => grid.appendChild(photoItem(p, i)));
    $('#galleryCount').textContent = `${list.length} photo${list.length === 1 ? '' : 's'}`;
  }

  function renderAll() {
    const d = touringData[current];
    $('#galleryTitle').textContent = d.name;
    $('#galleryRegion').textContent = d.region;
    $('#galleryCoords').textContent = fmtCoord(d.lat, d.lng);
    $('#galleryStory').textContent = d.story;
    renderGrid();
  }

  function open(key, openerEl) {
    if (!touringData[key]) return;
    const wasOpen = !!current;
    current = key;
    if (!wasOpen) opener = openerEl || document.activeElement;
    renderAll();
    el.scrollTop = 0;
    el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap');
    el.inert = false;
    el.classList.add('open');
    el.setAttribute('aria-hidden', 'false');
    backdrop.classList.add('show');
    document.documentElement.classList.add('lock');
    try { history.replaceState(null, '', '#' + key); } catch (e) { /* file:// */ }
    if (!wasOpen) setTimeout(() => closeBtn.focus({ preventScroll: true }), 80);
  }

  function close() {
    if (!current) return;
    el.classList.remove('open');
    el.setAttribute('aria-hidden', 'true');
    el.inert = true;
    backdrop.classList.remove('show');
    document.documentElement.classList.remove('lock');
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* file:// */ }
    const o = opener;
    current = null; opener = null;
    if (o && o.focus) o.focus({ preventScroll: true });
  }

  const go = (delta) => {
    const i = stopKeys.indexOf(current);
    open(stopKeys[(i + delta + stopKeys.length) % stopKeys.length]);
  };

  /* ---- Preview-mode uploads: nothing is uploaded anywhere ---- */
  function addFiles(fileList) {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
    if (!files.length || !current) return;
    userPhotos[current] = userPhotos[current] || [];
    files.forEach((f) => {
      const url = URL.createObjectURL(f);
      objectUrls.push(url);
      userPhotos[current].push({ src: url, caption: f.name.replace(/\.[^.]+$/, ''), preview: true });
    });
    renderGrid();
    if (grid.lastElementChild) grid.lastElementChild.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'nearest' });
  }

  function init() {
    closeBtn.addEventListener('click', close);
    backdrop.addEventListener('click', close);
    $('#gPrev').addEventListener('click', () => go(-1));
    $('#gNext').addEventListener('click', () => go(1));
    $('#addPhotosBtn').addEventListener('click', () => input.click());
    input.addEventListener('change', () => { addFiles(input.files); input.value = ''; });

    // Drag & drop images straight onto the grid
    ['dragenter', 'dragover'].forEach((ev) => grid.addEventListener(ev, (e) => { e.preventDefault(); grid.classList.add('drag'); }));
    ['dragleave', 'drop'].forEach((ev) => grid.addEventListener(ev, (e) => { e.preventDefault(); grid.classList.remove('drag'); }));
    grid.addEventListener('drop', (e) => addFiles(e.dataTransfer && e.dataTransfer.files));

    window.addEventListener('pagehide', () => objectUrls.forEach((u) => URL.revokeObjectURL(u)));

    // Deep link: yoursite.com/#dieng opens that gallery on load
    const hash = location.hash.slice(1);
    if (touringData[hash]) setTimeout(() => open(hash), 400);
  }

  return { init, open, close, isOpen: () => !!current, el };
})();

/* =========================================================================
   7. LIGHTBOX — full-screen viewer (arrows, swipe, keyboard)
   ========================================================================= */
const Lightbox = (() => {
  const el = $('#lightbox');
  const img = $('#lbImg');
  const missing = $('#lbMissing');
  let list = [], idx = 0, opener = null, isOpen = false;

  function render() {
    const p = list[idx];
    $('#lbCount').textContent = `${idx + 1} / ${list.length}`;
    $('#lbCaption').textContent = p.caption || '';
    $('#lbPrev').style.visibility = $('#lbNext').style.visibility = list.length > 1 ? 'visible' : 'hidden';
    missing.hidden = true;
    img.hidden = false;
    img.alt = p.caption || '';
    img.onerror = () => {
      img.hidden = true;
      missing.hidden = false;
      $('#lbMissingMsg').textContent = p.preview ? 'This file can’t be previewed' : 'Photo not added yet';
      $('#lbPath').textContent = p.preview ? '' : p.src;
    };
    // Restart the entrance animation for each photo
    img.style.animation = 'none'; void img.offsetWidth; img.style.animation = '';
    img.src = p.src;
    // Preload neighbours for instant navigation
    [1, -1].forEach((d) => { if (list.length > 1) new Image().src = list[(idx + d + list.length) % list.length].src; });
  }

  function open(photos, i, openerEl) {
    list = photos; idx = i; opener = openerEl; isOpen = true;
    render();
    el.inert = false;
    el.classList.add('open');
    el.setAttribute('aria-hidden', 'false');
    $('#lbClose').focus({ preventScroll: true });
  }
  function close() {
    if (!isOpen) return;
    isOpen = false;
    el.classList.remove('open');
    el.setAttribute('aria-hidden', 'true');
    el.inert = true;
    if (opener && opener.focus) opener.focus({ preventScroll: true });
  }
  const step = (d) => { if (list.length < 2) return; idx = (idx + d + list.length) % list.length; render(); };

  function init() {
    $('#lbClose').addEventListener('click', close);
    $('#lbPrev').addEventListener('click', () => step(-1));
    $('#lbNext').addEventListener('click', () => step(1));
    // Click on the dark area closes
    el.addEventListener('click', (e) => { if (e.target === el || e.target === $('#lbStage')) close(); });

    // Swipe left / right
    let sx = null;
    const stage = $('#lbStage');
    stage.addEventListener('pointerdown', (e) => { sx = e.clientX; });
    stage.addEventListener('pointerup', (e) => {
      if (sx === null) return;
      const dx = e.clientX - sx; sx = null;
      if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
    });
    stage.addEventListener('pointercancel', () => { sx = null; });
  }

  return { init, open, close, step, isOpen: () => isOpen, el };
})();

/* ---- Global keyboard handling: Esc, arrows, and a simple focus trap ---- */
function trapFocus(e, container) {
  if (e.key !== 'Tab') return;
  const f = $$('button, [href], input:not([hidden]), [tabindex]:not([tabindex="-1"])', container)
    .filter((n) => !n.disabled && n.getClientRects().length);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
window.addEventListener('keydown', (e) => {
  if (Lightbox.isOpen()) {
    if (e.key === 'Escape') Lightbox.close();
    else if (e.key === 'ArrowLeft') Lightbox.step(-1);
    else if (e.key === 'ArrowRight') Lightbox.step(1);
    else trapFocus(e, Lightbox.el);
  } else if (Gallery.isOpen()) {
    if (e.key === 'Escape') Gallery.close();
    else trapFocus(e, Gallery.el);
  }
});

/* =========================================================================
   8. PAGE UI — destination cards, quick-pick chips, reveal, moon toggle
   ========================================================================= */
function buildCards() {
  const wrap = $('#cards');
  stops.forEach((s, i) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'card glass';
    card.innerHTML = `
      <div class="card-thumb"><span class="card-num"></span></div>
      <div class="card-body"><h3></h3><p></p><span class="go">View photos →</span></div>`;
    card.querySelector('.card-num').textContent = String(i + 1).padStart(2, '0');
    card.querySelector('h3').textContent = s.name;
    card.querySelector('p').textContent = s.region;

    // Thumbnail = first photo; if the file isn't there yet, fall back to the gradient
    const first = s.photos[0];
    if (first) {
      const img = new Image();
      img.alt = '';
      img.loading = 'lazy';
      img.addEventListener('error', () => img.remove(), { once: true });
      img.src = first.src;
      card.querySelector('.card-thumb').prepend(img);
    }
    card.addEventListener('click', () => Gallery.open(s.key, card));
    wrap.appendChild(card);
  });
}

function buildChips() {
  const ul = $('#pinChips');
  stops.forEach((s, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.innerHTML = '<i></i><span></span>';
    b.querySelector('i').textContent = i + 1;
    b.querySelector('span').textContent = s.name;
    b.addEventListener('click', () => Gallery.open(s.key, b));
    li.appendChild(b);
    ul.appendChild(li);
  });
}

function initReveal() {
  const items = $$('.reveal');
  if (!('IntersectionObserver' in window)) { items.forEach((n) => n.classList.add('in')); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { threshold: 0.12 });
  items.forEach((n) => io.observe(n));
}

function initMoonToggle() {
  const btn = $('#moonToggle');
  btn.addEventListener('click', () => {
    const crescent = Sky.togglePhase();
    btn.setAttribute('aria-pressed', String(crescent));
  });
}

/* =========================================================================
   9. MAIN LOOP — one requestAnimationFrame drives everything
   ========================================================================= */
function start() {
  Sky.init();
  AudioEngine.init();
  Lightbox.init();
  Gallery.init();
  MapView.init((key, pinEl) => Gallery.open(key, pinEl));
  buildCards();
  buildChips();
  initReveal();
  initMoonToggle();

  // Elements that receive the live --bass / --pulse CSS variables
  const hero = $('.hero');
  const reactive = [
    { el: MapView.stage, visible: true },
    { el: hero, visible: true },
    { el: $('#player'), visible: true },
  ];
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { const r = reactive.find((x) => x.el === en.target); if (r) r.visible = en.isIntersecting; });
    });
    reactive.slice(0, 2).forEach((r) => io.observe(r.el));
  }

  let last = performance.now(), slowFrames = 0, degraded = false, lastBass = -1, lastPulse = -1;

  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    AudioEngine.update(dt, now);
    Sky.frame(now / 1000, dt);
    AudioEngine.drawViz();

    // Push the beat into CSS (only when it visibly changed)
    if (Math.abs(Beat.bass - lastBass) > 0.008 || Math.abs(Beat.pulse - lastPulse) > 0.012) {
      lastBass = Beat.bass; lastPulse = Beat.pulse;
      const b = Beat.bass.toFixed(3), p = Beat.pulse.toFixed(3);
      for (const r of reactive) {
        if (!r.visible) continue;
        r.el.style.setProperty('--bass', b);
        r.el.style.setProperty('--pulse', p);
      }
    }

    // Auto-quality: if the device struggles for ~2 seconds, lighten the scene once
    if (!degraded) {
      slowFrames = dt > 0.034 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      if (slowFrames > 90) { degraded = true; Sky.degrade(); }
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

start();
