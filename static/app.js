// My Singing Band — every part of a song gets its own player on stage.
// Audio graph:
//   stem buffer -> source(playbackRate = speed) -> volume -> mute -> mix
//   mix -> Signalsmith Stretch (live pitch shift) -> master -> speakers (+ recorder)
// Speed uses playbackRate on every source (keeps stems locked together); the pitch
// shifter then cancels the speed's pitch change and adds the chosen key change.

const $ = (s) => document.querySelector(s);
const INK = "#1d1433";

// ---------------------------------------------------------------- characters
const STEMS = {
  lead:    { name: "Vocals",         color: "var(--pink)",   hex: "#ff5d8f", draw: drawSinger },
  backing: { name: "Backing",        color: "var(--violet)", hex: "#b07cff", draw: drawChoir },
  drums:   { name: "Drums",          color: "var(--orange)", hex: "#ff8a3d", draw: drawDrums },
  bass:    { name: "Bass",           color: "var(--sky)",    hex: "#55b8ff", draw: drawBass },
  guitar:  { name: "Guitar",         color: "var(--lime)",   hex: "#a6e43c", draw: drawGuitar },
  piano:   { name: "Keys",           color: "var(--teal)",   hex: "#2ee6c5", draw: drawPiano },
  other:   { name: "Extras",color: "var(--gold)",   hex: "#ffc83d", draw: drawSynth },
};

function eyes(x, y, gap = 24, r = 9) {
  const one = (cx) => `
    <ellipse cx="${cx}" cy="${y}" rx="${r * 0.82}" ry="${r}" fill="#fff" class="ink" stroke-width="4"/>
    <circle cx="${cx + 1.5}" cy="${y + 1.5}" r="${r * 0.45}" fill="${INK}"/>
    <circle cx="${cx + 3}" cy="${y - 1}" r="${r * 0.15}" fill="#fff"/>`;
  const shut = (cx) => `<path d="M${cx - r * 0.85} ${y} q${r * 0.85} ${r * 0.8} ${r * 1.7} 0" fill="none" class="ink" stroke-width="4"/>`;
  return `<g class="eyes-open">${one(x - gap / 2)}${one(x + gap / 2)}</g>
          <g class="eyes-closed">${shut(x - gap / 2)}${shut(x + gap / 2)}</g>`;
}
const cheeks = (x, y, gap) =>
  `<circle cx="${x - gap}" cy="${y}" r="5" fill="#ff9fbf" opacity=".7"/><circle cx="${x + gap}" cy="${y}" r="5" fill="#ff9fbf" opacity=".7"/>`;

function drawSinger(c) {
  return `
  <line x1="152" y1="186" x2="152" y2="112" class="ink" stroke="#6b5e94"/>
  <line x1="136" y1="186" x2="168" y2="186" class="ink"/>
  <path d="M60 186 C52 120 62 58 102 56 C142 58 150 120 142 186 Z" fill="${c}" class="ink"/>
  <path d="M86 58 C84 38 100 34 104 46 C108 30 126 36 118 60" fill="${c}" class="ink"/>
  ${eyes(100, 98, 30, 10)}${cheeks(100, 116, 26)}
  <ellipse class="mouth" cx="101" cy="126" rx="11" ry="10" fill="#5a1030" stroke="${INK}" stroke-width="4"/>
  <path d="M130 140 C142 132 146 118 150 106" fill="none" class="ink"/>
  <rect x="142" y="86" width="20" height="28" rx="10" fill="#3b3160" class="ink"/>
  <line x1="144" y1="96" x2="160" y2="96" stroke="#8c80b8" stroke-width="3"/>`;
}

function drawChoir(c) {
  const one = (x, h, k) => `
   <g class="sway d${k}">
    <path d="M${x - 24} 186 C${x - 28} ${186 - h * 0.7} ${x - 20} ${186 - h} ${x} ${186 - h} C${x + 20} ${186 - h} ${x + 28} ${186 - h * 0.7} ${x + 24} 186 Z" fill="${c}" class="ink"/>
    ${eyes(x, 186 - h + 26, 18, 7)}
    <ellipse class="mouth" cx="${x}" cy="${186 - h + 44}" rx="6" ry="7" fill="#3a1450" stroke="${INK}" stroke-width="3.5"/>
   </g>`;
  return one(52, 92, 0) + one(148, 92, 2) + one(100, 120, 1);
}

// a bean-shaped band member, like the singer
const blob = (cx, top, w, c) =>
  `<path d="M${cx - w / 2} 186 C${cx - w / 2 - 6} ${top + 70} ${cx - w / 2 + 6} ${top} ${cx} ${top} C${cx + w / 2 - 6} ${top} ${cx + w / 2 + 6} ${top + 70} ${cx + w / 2} 186 Z" fill="${c}" class="ink"/>`;
const smile = (x, y, w = 11, fill = "#5a1030") =>
  `<path class="mouth" d="M${x - w} ${y} Q${x} ${y + w * 1.3} ${x + w} ${y} Z" fill="${fill}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
const hand = (x, y, c, r = 8) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" class="ink" stroke-width="4"/>`;
const pivot = (cls, x, y, inner) => `<g class="${cls}" style="transform-origin:${x}px ${y}px">${inner}</g>`;

function drawDrums(c) {
  return `
  ${blob(100, 40, 88, c)}
  <rect x="58" y="62" width="84" height="12" rx="6" fill="#fff6e4" class="ink" stroke-width="4"/>
  <path d="M140 66 l16 -8 -4 14z" fill="#fff6e4" class="ink" stroke-width="4"/>
  ${eyes(100, 90, 28, 9)}${cheeks(100, 106, 26)}
  ${smile(100, 110, 10)}
  <line x1="168" y1="186" x2="168" y2="76" class="ink" stroke="#6b5e94"/>
  <g class="cym"><ellipse cx="168" cy="72" rx="26" ry="7" fill="#ffd34d" class="ink"/></g>
  <line x1="28" y1="186" x2="28" y2="104" class="ink" stroke="#6b5e94"/>
  <ellipse cx="28" cy="104" rx="20" ry="5" fill="#ffd34d" class="ink"/>
  <ellipse cx="28" cy="96" rx="20" ry="5" fill="#ffd34d" class="ink"/>
  <rect x="34" y="132" width="38" height="22" rx="5" fill="#ff5d8f" class="ink"/>
  <ellipse cx="53" cy="132" rx="19" ry="6" fill="#fff6e4" class="ink"/>
  <g class="pump">
    <circle cx="104" cy="152" r="32" fill="#fff6e4" class="ink"/>
    <path d="M104 136 l5 11 12 1 -9 8 3 12 -11 -6 -11 6 3 -12 -9 -8 12 -1z" fill="${c}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
  </g>
  <rect x="136" y="140" width="34" height="34" rx="6" fill="#ff5d8f" class="ink"/>
  <ellipse cx="153" cy="140" rx="17" ry="5" fill="#fff6e4" class="ink"/>
  ${pivot("arm hitL", 66, 120, `<line x1="66" y1="120" x2="44" y2="126" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>${hand(58, 124, c)}<line x1="58" y1="124" x2="30" y2="110" stroke="#e7c48c" stroke-width="6" stroke-linecap="round"/><line x1="58" y1="124" x2="30" y2="110" stroke="${INK}" stroke-width="1.5" stroke-linecap="round" opacity=".5"/>`)}
  ${pivot("arm hitR", 134, 120, `${hand(142, 126, c)}<line x1="142" y1="126" x2="172" y2="108" stroke="#e7c48c" stroke-width="6" stroke-linecap="round"/>`)}`;
}

function drawBass(c) {
  return `
  ${blob(96, 44, 88, c)}
  <path d="M58 72 C58 34 134 34 134 72 Z" fill="#2e7fc4" class="ink"/>
  <rect x="54" y="66" width="84" height="14" rx="7" fill="#1f5f99" class="ink" stroke-width="4"/>
  <circle cx="96" cy="34" r="9" fill="#fff6e4" class="ink" stroke-width="4"/>
  ${eyes(96, 98, 28, 9)}${cheeks(96, 114, 26)}
  ${smile(96, 118, 9)}
  <g class="sway">
    <rect x="-6" y="-58" width="12" height="104" rx="4" fill="#8a5a33" class="ink" transform="translate(70 118) rotate(-48)"/>
    <rect x="-10" y="-74" width="20" height="18" rx="5" fill="#3b3160" class="ink" transform="translate(70 118) rotate(-48)"/>
    <path d="M100 178 C76 182 70 154 86 144 C84 128 110 124 116 138 C134 136 142 162 128 172 C120 180 110 178 100 178 Z" fill="#ff5d8f" class="ink"/>
    <line x1="92" y1="160" x2="122" y2="150" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
    ${hand(40, 96, c)}
  </g>
  ${pivot("arm pluck", 134, 130, `<path d="M134 130 C130 144 122 152 114 156" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>${hand(112, 156, c)}`)}`;
}

function drawGuitar(c) {
  return `
  ${blob(100, 48, 86, c)}
  <path d="M64 74 L66 44 L80 62 L88 34 L100 58 L112 32 L120 60 L134 42 L136 76 Z" fill="#5d8f1a" class="ink"/>
  ${eyes(100, 94, 28, 9)}${cheeks(100, 110, 26)}
  <ellipse class="mouth" cx="100" cy="118" rx="9" ry="9" fill="#2b4a10" stroke="${INK}" stroke-width="4"/>
  <g transform="rotate(-24 100 150)">
    <rect x="104" y="140" width="84" height="12" rx="4" fill="#8a5a33" class="ink"/>
    <path d="M184 136 h18 v20 h-18 z" fill="#3b3160" class="ink"/>
    <path d="M100 168 C70 176 54 156 64 142 C56 128 70 118 82 126 C88 120 100 122 104 132 C116 132 120 146 112 152 C118 166 110 170 100 168 Z" fill="#ff8a3d" class="ink"/>
    <circle cx="90" cy="148" r="7" fill="${INK}"/>
    <g class="strings"><line x1="96" y1="144" x2="186" y2="144" stroke="#fff6e4" stroke-width="1.5"/><line x1="96" y1="148" x2="186" y2="148" stroke="#fff6e4" stroke-width="1.5"/></g>
    ${hand(168, 146, c)}
  </g>
  ${pivot("arm strum", 66, 120, `<path d="M66 120 C70 134 80 140 90 142" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>${hand(92, 142, c)}`)}`;
}

function drawPiano(c) {
  let keys = "";
  for (let i = 0; i < 9; i++) keys += `<rect class="pkey" x="${30 + i * 15.6}" y="132" width="15.6" height="32" fill="#fff" stroke="${INK}" stroke-width="3"/>`;
  for (const i of [0, 1, 3, 4, 5, 7]) keys += `<rect x="${30 + i * 15.6 + 10.6}" y="132" width="10" height="19" rx="2" fill="${INK}"/>`;
  return `
  ${blob(100, 40, 92, c)}
  <path d="M100 44 C84 26 72 40 86 50 Z M100 44 C116 26 128 40 114 50 Z" fill="#ff5d8f" class="ink" stroke-width="4"/>
  <circle cx="100" cy="45" r="6" fill="#ff5d8f" class="ink" stroke-width="4"/>
  <circle cx="86" cy="86" r="13" fill="#ffffff55" class="ink" stroke-width="4"/><circle cx="114" cy="86" r="13" fill="#ffffff55" class="ink" stroke-width="4"/>
  <line x1="99" y1="86" x2="101" y2="86" class="ink" stroke-width="4"/>
  ${eyes(100, 86, 28, 7)}${cheeks(100, 104, 28)}
  ${smile(100, 108, 9, "#0d4f45")}
  <line x1="44" y1="168" x2="36" y2="188" class="ink"/><line x1="156" y1="168" x2="164" y2="188" class="ink"/>
  <rect x="22" y="122" width="156" height="48" rx="8" fill="#3b3160" class="ink"/>
  ${keys}
  <g class="tapL">${hand(70, 132, c, 9)}</g>
  <g class="tapR">${hand(130, 132, c, 9)}</g>`;
}

function drawSynth(c) {
  return `
  <path class="glow" d="M162 18 l5 12 12 5 -12 5 -5 12 -5 -12 -12 -5 12 -5z" fill="#fff6a8" stroke="${INK}" stroke-width="3"/>
  <path class="glow" d="M34 40 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z" fill="#fff6a8" stroke="${INK}" stroke-width="3"/>
  ${blob(100, 44, 88, c)}
  <path d="M58 92 C56 36 144 36 142 92" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
  <rect x="46" y="78" width="18" height="30" rx="8" fill="#ff5d8f" class="ink" stroke-width="4"/>
  <rect x="136" y="78" width="18" height="30" rx="8" fill="#ff5d8f" class="ink" stroke-width="4"/>
  ${eyes(100, 90, 28, 9)}${cheeks(100, 106, 24)}
  ${smile(100, 110, 9)}
  <rect x="26" y="134" width="148" height="44" rx="10" fill="#3b3160" class="ink"/>
  <g class="spin" style="transform-origin:64px 154px"><circle cx="64" cy="154" r="16" fill="${INK}" stroke="#8c80b8" stroke-width="3"/><circle cx="64" cy="154" r="5" fill="#ff8a3d"/><line x1="64" y1="140" x2="64" y2="146" stroke="#fff6e4" stroke-width="3"/></g>
  <circle cx="110" cy="148" r="6" fill="#fff6e4" class="ink" stroke-width="3"/><circle cx="132" cy="148" r="6" fill="#fff6e4" class="ink" stroke-width="3"/><circle cx="154" cy="148" r="6" fill="#fff6e4" class="ink" stroke-width="3"/>
  <rect x="104" y="162" width="56" height="8" rx="4" fill="#2ee6c5" class="ink" stroke-width="3"/>
  <g class="tapR">${hand(132, 142, c, 9)}</g>
  ${pivot("arm hitL", 60, 128, hand(70, 140, c, 9))}`;
}

// ---------------------------------------------------------------- state
const S = {
  ctx: null, mix: null, master: null, stretch: null, stretchOK: false, latency: 0.1,
  stems: [],              // {key,name,buffer,vol,on,solo,gainVol,gainMute,analyser,el,...}
  duration: 0, playing: false, startCtx: 0, startPos: 0, sources: [],
  semis: 0, speed: 1, natural: false, loop: true, vol: 1, muted: false, out: null,
  recorder: null, recDest: null, chunks: [],
  backend: false, peaks: null, hype: 0, beat: 0, lastConfetti: 0,
};

function toast(msg, ms = 2600) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), ms);
}
const fmt = (s) => { s = Math.max(0, s | 0); return `${(s / 60) | 0}:${String(s % 60).padStart(2, "0")}`; };

// ---------------------------------------------------------------- audio engine
async function ensureAudio() {
  if (S.ctx) return;
  S.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "interactive" });
  S.mix = S.ctx.createGain();
  S.master = S.ctx.createGain();
  // listening volume sits after the recorder tap, so recordings keep full level
  S.out = S.ctx.createGain();
  S.master.connect(S.out);
  S.out.connect(S.ctx.destination);
  applyVolume();
  try {
    const mod = await import(window.STRETCH_URL);
    const SignalsmithStretch = mod.default || window.SignalsmithStretch;
    S.stretch = await SignalsmithStretch(S.ctx);
    S.mix.connect(S.stretch);
    S.stretch.connect(S.master);
    await S.stretch.start();
    S.latency = Math.max(0.02, Number(await S.stretch.latency()) || 0.1);
    S.stretchOK = true;
  } catch (e) {
    console.warn("Pitch engine unavailable, falling back to tape-style pitch:", e);
    S.mix.connect(S.master);
    S.stretchOK = false;
    S.latency = 0;
  }
  applyPitch();
}

function applyVolume() {
  const v = S.muted ? 0 : S.vol;
  if (S.out) S.out.gain.setTargetAtTime(v * v, S.ctx.currentTime, 0.02); // squared = natural-feeling fader
  $("#volOut").textContent = S.muted ? "Muted" : Math.round(S.vol * 100) + "%";
  $("#muteBtn").textContent = S.muted || S.vol === 0 ? "🔇" : S.vol < 0.5 ? "🔈" : "🔊";
  $("#muteBtn").classList.toggle("on", S.muted);
  $("#masterVol").value = Math.round(S.vol * 100);
}
function setVolume(v) {
  S.vol = Math.max(0, Math.min(1.5, v)); S.muted = false; applyVolume();
  try { localStorage.setItem("stemVol", String(S.vol)); } catch {}
}

function rateFor() {
  // without the pitch engine, key changes also change speed (like a tape deck)
  return S.stretchOK ? S.speed : S.speed * Math.pow(2, S.semis / 12);
}
function applyPitch() {
  if (S.stretchOK) {
    const total = S.semis - 12 * Math.log2(S.speed);
    S.stretch.schedule({ semitones: total, formantCompensation: S.natural, formantSemitones: 0, formantBaseHz: S.natural ? 0 : 200 });
  }
  $("#pitchOut").textContent = (S.semis > 0 ? "+" : "") + S.semis;
  $("#tempoOut").textContent = Math.round(S.speed * 100) + "%";
}

function position() {
  if (!S.playing) return S.startPos;
  return S.startPos + (S.ctx.currentTime - S.startCtx) * rateFor();
}

function startSources(at) {
  stopSources();
  const t = S.ctx.currentTime + 0.03;
  const rate = rateFor();
  for (const st of S.stems) {
    const src = S.ctx.createBufferSource();
    src.buffer = st.buffer;
    src.playbackRate.value = rate;
    src.connect(st.gainVol);
    src.start(t, Math.min(at, st.buffer.duration - 0.001));
    S.sources.push(src);
  }
  S.startCtx = t; S.startPos = at;
}
function stopSources() {
  for (const s of S.sources) { try { s.stop(); } catch {} s.disconnect(); }
  S.sources = [];
}

async function play() {
  if (!S.stems.length) return openLoad();
  await ensureAudio();
  await S.ctx.resume();
  if (S.startPos >= S.duration - 0.05) S.startPos = 0;
  startSources(S.startPos);
  S.playing = true; setPlayIcon();
}
function pause() {
  if (!S.playing) return;
  S.startPos = position(); stopSources(); S.playing = false; setPlayIcon();
}
function seek(to) {
  to = Math.max(0, Math.min(S.duration, to));
  if (S.playing) startSources(to); else S.startPos = to;
}
function setSpeed(v) {
  const pos = position();
  S.speed = v;
  if (S.playing) {
    const now = S.ctx.currentTime, rate = rateFor();
    for (const s of S.sources) s.playbackRate.setValueAtTime(rate, now);
    S.startCtx = now; S.startPos = pos;
  }
  applyPitch();
}
function setSemis(v) {
  v = Math.max(-24, Math.min(24, v));
  if (!S.stretchOK && S.playing) { const pos = position(); S.semis = v; const now = S.ctx.currentTime;
    for (const s of S.sources) s.playbackRate.setValueAtTime(rateFor(), now); S.startCtx = now; S.startPos = pos; }
  else S.semis = v;
  applyPitch();
}
function setPlayIcon() {
  $("#playIcon").innerHTML = S.playing ? '<path d="M6 4h4.5v16H6zM13.5 4H18v16h-4.5z"/>' : '<path d="M7 4.5v15l13-7.5z"/>';
  $("#playBtn").setAttribute("aria-label", S.playing ? "Pause" : "Play");
}

function updateGains() {
  const anySolo = S.stems.some((s) => s.solo);
  for (const st of S.stems) {
    const audible = anySolo ? st.solo : st.on;
    st.gainMute.gain.setTargetAtTime(audible ? 1 : 0, S.ctx.currentTime, 0.015);
    st.el.classList.toggle("off", !audible);
    st.el.querySelector(".solo").classList.toggle("on", st.solo);
  }
  drawOverview();
}

// ---------------------------------------------------------------- loading
function guessKey(name) {
  const n = name.toLowerCase();
  if (/back|harmon|bgv|choir/.test(n)) return "backing";
  if (/lead|vocal|vox|voice|sing/.test(n)) return "lead";
  if (/drum|perc|kick|snare/.test(n)) return "drums";
  if (/bass/.test(n)) return "bass";
  if (/guitar|gtr/.test(n)) return "guitar";
  if (/piano|key|organ/.test(n)) return "piano";
  return "other";
}

async function setStems(list, title) {
  // list: [{key, name?, buffer}]
  await ensureAudio();
  pause(); stopSources();
  for (const st of S.stems) { st.gainVol.disconnect(); st.gainMute.disconnect(); }
  S.stems = []; S.startPos = 0; S.semis = 0; S.speed = 1; $("#tempo").value = 100; applyPitch();
  const order = Object.keys(STEMS);
  list.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
  const band = $("#band"); band.innerHTML = "";
  list.forEach((item, i) => {
    const def = STEMS[item.key] || STEMS.other;
    const st = {
      key: item.key, name: item.name || def.name, buffer: item.buffer, on: true, solo: false,
      gainVol: S.ctx.createGain(), gainMute: S.ctx.createGain(), analyser: S.ctx.createAnalyser(),
      delay: S.ctx.createDelay(1), lvl: 0, hit: 0, avg: 0, peak: 0.05, lastNote: 0, lastKeys: 0,
      data: null,
    };
    st.gainVol.connect(st.gainMute); st.gainMute.connect(S.mix);
    // visual tap, delayed to line up with what comes out of the pitch engine
    st.delay.delayTime.value = Math.min(0.9, S.latency);
    st.analyser.fftSize = 1024; st.data = new Float32Array(st.analyser.fftSize);
    st.gainMute.connect(st.delay); st.delay.connect(st.analyser);
    st.el = makeMember(st, def, i);
    band.appendChild(st.el);
    S.stems.push(st);
  });
  S.duration = Math.max(...S.stems.map((s) => s.buffer.duration));
  $("#tDur").textContent = fmt(S.duration);
  $("#songname").innerHTML = `Now playing: <b></b>`; $("#songname b").textContent = title;
  $("#empty").style.display = S.stems.length ? "none" : "";
  $("#hype").hidden = !S.stems.length;
  computePeaks(); updateGains();
}

function makeMember(st, def, i) {
  const el = document.createElement("div");
  el.className = "member";
  el.style.setProperty("--c", def.color);
  el.innerHTML = `
    <div class="spot"></div>
    <button class="hitbox" title="Click: wake up / sleep · Double-click: solo">
      <svg class="char" viewBox="0 0 200 200" aria-hidden="true">${def.draw(def.color)}</svg>
      <div class="zzz">z<small>z</small></div><div class="notes"></div>
    </button>
    <div class="pedestal"></div>
    <div class="tag"><span class="name"></span>${i < 9 ? `<span class="key">${i + 1}</span>` : ""}</div>
    <div class="mini"><button class="solo" title="Solo (Shift+${i + 1})">S</button>
      <input class="vol" type="range" min="0" max="150" value="100" aria-label="Volume"></div>`;
  el.querySelector(".name").textContent = st.name;
  const hb = el.querySelector(".hitbox");
  hb.setAttribute("aria-label", st.name);
  let clickT = null;
  hb.addEventListener("click", () => {
    clearTimeout(clickT);
    clickT = setTimeout(() => toggle(st), 210);
  });
  hb.addEventListener("dblclick", () => { clearTimeout(clickT); solo(st); });
  el.querySelector(".solo").addEventListener("click", () => solo(st));
  el.querySelector(".vol").addEventListener("input", (e) => st.gainVol.gain.setTargetAtTime(e.target.value / 100, S.ctx.currentTime, 0.02));
  return el;
}
function toggle(st) {
  if (S.stems.some((s) => s.solo)) { S.stems.forEach((s) => (s.solo = false)); st.on = true; }
  else st.on = !st.on;
  updateGains();
}
function solo(st) { st.solo = !st.solo; updateGains(); }

async function decodeFile(file) {
  const ab = await file.arrayBuffer();
  return await S.ctx.decodeAudioData(ab);
}

async function loadStemFiles(files) {
  await ensureAudio();
  status(`Loading ${files.length} files...`);
  const used = new Set(); const list = [];
  for (const f of files) {
    let key = guessKey(f.name);
    if (used.has(key)) key = "other";
    used.add(key);
    try { list.push({ key, name: used.has(key) && key === "other" ? prettyName(f.name) : undefined, buffer: await decodeFile(f) }); }
    catch { toast(`Couldn't read ${f.name}`); }
  }
  if (!list.length) return status("No playable files.", true);
  await setStems(list, "Your stems");
  closeLoad();
}
const prettyName = (n) => n.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").slice(0, 22);

async function loadSongFromServer(meta) {
  await ensureAudio();
  status(`Loading "${meta.title}"...`); showBar(true); setBar(10);
  const list = []; let n = 0;
  await Promise.all(meta.stems.map(async (s) => {
    const r = await fetch(`/stems/${meta.id}/${s.file}`);
    const buf = await S.ctx.decodeAudioData(await r.arrayBuffer());
    list.push({ key: s.key, buffer: buf });
    setBar(10 + (90 * ++n) / meta.stems.length);
  }));
  await setStems(list, meta.title);
  showBar(false); status(""); closeLoad();
  toast("Click any player to send them to sleep 💤");
}

async function splitUpload(file) {
  if (!S.backend) return toast("Splitting needs the local app running (start.bat / start.sh).");
  const fd = new FormData(); fd.append("file", file); fd.append("preset", $("#preset").value);
  showBar(true); setBar(2); status("Uploading...");
  const res = await fetch("/api/split", { method: "POST", body: fd });
  if (!res.ok) { showBar(false); return status((await res.json().catch(() => ({}))).detail || "The split couldn't start.", true); }
  const { job } = await res.json();
  for (;;) {
    await new Promise((r) => setTimeout(r, 900));
    const j = await (await fetch(`/api/jobs/${job}`)).json();
    setBar(j.pct); status(j.msg);
    if (j.done) {
      if (j.error) { showBar(false); return status(j.error, true); }
      refreshRecent();
      return loadSongFromServer(j.song);
    }
  }
}

function status(msg, err) { const s = $("#status"); s.textContent = msg; s.classList.toggle("err", !!err); }
function showBar(v) { $("#bar").style.display = v ? "block" : "none"; }
function setBar(p) { $("#bar i").style.width = p + "%"; }

async function refreshRecent() {
  if (!S.backend) return;
  const songs = await (await fetch("/api/songs")).json();
  const box = $("#recent"); box.innerHTML = "";
  if (!songs.length) return;
  box.innerHTML = "<h3>Your library</h3>";
  for (const m of songs.slice(0, 12)) {
    const b = document.createElement("button"); b.className = "song";
    b.innerHTML = `<span></span><small>${m.stems.length} players</small>`;
    b.querySelector("span").textContent = m.title;
    b.onclick = () => loadSongFromServer(m);
    box.appendChild(b);
  }
}

// ---------------------------------------------------------------- demo song (synthesized)
async function makeDemo() {
  const sr = 44100, bpm = 104, beat = 60 / bpm, bars = 8, len = bars * 4 * beat + 1.5;
  const chords = [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]]; // C Am F G
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const render = async (fn) => {
    const oc = new OfflineAudioContext(2, Math.ceil(len * sr), sr);
    const out = oc.createGain(); out.connect(oc.destination);
    const noise = oc.createBuffer(1, sr, sr); const d = noise.getChannelData(0);
    for (let i = 0; i < sr; i++) d[i] = Math.random() * 2 - 1;
    fn(oc, out, noise);
    return oc.startRendering();
  };
  const env = (oc, g, t, a, peak, dec) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); };
  const tone = (oc, out, type, f, t, a, peak, dec, pan = 0, filt) => {
    const o = oc.createOscillator(), g = oc.createGain(), p = oc.createStereoPanner();
    o.type = type; o.frequency.value = f; p.pan.value = pan;
    let node = o;
    if (filt) { const bq = oc.createBiquadFilter(); bq.type = "lowpass"; bq.frequency.value = filt; o.connect(bq); node = bq; }
    node.connect(g); g.connect(p); p.connect(out); env(oc, g, t, a, peak, dec); o.start(t); o.stop(t + a + dec + 0.05);
    return o;
  };
  const hitNoise = (oc, out, noise, t, type, f, peak, dec, pan = 0) => {
    const s = oc.createBufferSource(), bq = oc.createBiquadFilter(), g = oc.createGain(), p = oc.createStereoPanner();
    s.buffer = noise; bq.type = type; bq.frequency.value = f; p.pan.value = pan;
    s.connect(bq); bq.connect(g); g.connect(p); p.connect(out); env(oc, g, t, 0.002, peak, dec); s.start(t); s.stop(t + dec + 0.05);
  };
  const T = (bar, b) => 0.05 + (bar * 4 + b) * beat;

  const drums = await render((oc, out, noise) => {
    for (let bar = 0; bar < bars; bar++) {
      for (const b of [0, 2, 2.5]) {
        const t = T(bar, b), o = oc.createOscillator(), g = oc.createGain();
        o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
        o.connect(g); g.connect(out); env(oc, g, t, 0.003, 0.9, 0.32); o.start(t); o.stop(t + 0.4);
      }
      for (const b of [1, 3]) { hitNoise(oc, out, noise, T(bar, b), "bandpass", 1800, 0.55, 0.18); tone(oc, out, "triangle", 190, T(bar, b), 0.002, 0.3, 0.08); }
      for (let e = 0; e < 8; e++) hitNoise(oc, out, noise, T(bar, e / 2), "highpass", 8000, e % 2 ? 0.12 : 0.2, 0.05, 0.3);
    }
  });
  const bass = await render((oc, out) => {
    for (let bar = 0; bar < bars; bar++) {
      const r = chords[bar % 4][0] - 12;
      [[0, r], [1.5, r], [2, r + 7], [3, r + 12], [3.5, r + 7]].forEach(([b, m]) => tone(oc, out, "sawtooth", hz(m), T(bar, b), 0.005, 0.45, beat * 0.9, 0, 700));
    }
  });
  const piano = await render((oc, out) => {
    for (let bar = 0; bar < bars; bar++) for (const b of [0, 1.5, 3]) for (const m of chords[bar % 4]) {
      tone(oc, out, "triangle", hz(m + 12), T(bar, b), 0.004, 0.16, 1.1, -0.35);
      tone(oc, out, "sine", hz(m + 24), T(bar, b), 0.004, 0.05, 0.6, -0.35);
    }
  });
  const guitar = await render((oc, out) => {
    for (let bar = 0; bar < bars; bar++) for (const b of [0.5, 1.5, 2.5, 3.5]) chords[bar % 4].forEach((m, k) =>
      tone(oc, out, "sawtooth", hz(m + 12 + (k === 0 ? 12 : 0)), T(bar, b) + k * 0.008, 0.003, 0.09, 0.22, 0.45, 2600));
  });
  const melody = [[72, 0, 1], [74, 1, .5], [76, 1.5, 1.5], [79, 3, 1], [76, 4, 1], [74, 5, 1], [72, 6, 2], [69, 8, 1], [72, 9, 1], [74, 10, 1.5], [72, 11.5, .5], [71, 12, 2], [67, 14, 2]];
  const lead = await render((oc, out) => {
    for (const rep of [0, 16]) for (const [m, b, d] of melody) {
      const t = 0.05 + (b + rep) * beat, o = oc.createOscillator(), lfo = oc.createOscillator(), lg = oc.createGain(), g = oc.createGain(), bq = oc.createBiquadFilter();
      o.type = "sawtooth"; o.frequency.value = hz(m); lfo.frequency.value = 5.5; lg.gain.value = 5;
      lfo.connect(lg); lg.connect(o.frequency); bq.type = "bandpass"; bq.frequency.value = 1100; bq.Q.value = 1.2;
      o.connect(bq); bq.connect(g); g.connect(out);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.7, t + 0.06); g.gain.setValueAtTime(0.6, t + d * beat * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + d * beat + 0.1);
      o.start(t); lfo.start(t); o.stop(t + d * beat + 0.15); lfo.stop(t + d * beat + 0.15);
    }
  });
  const backing = await render((oc, out) => {
    for (let bar = 0; bar < bars; bar++) chords[bar % 4].forEach((m, k) => {
      const t = T(bar, 0), o = oc.createOscillator(), g = oc.createGain(), p = oc.createStereoPanner();
      o.type = "sine"; o.frequency.value = hz(m + 12); p.pan.value = [-0.6, 0, 0.6][k];
      o.connect(g); g.connect(p); p.connect(out);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.13, t + 0.4); g.gain.linearRampToValueAtTime(0.0001, t + 4 * beat);
      o.start(t); o.stop(t + 4 * beat + 0.05);
    });
  });
  const other = await render((oc, out) => {
    for (let bar = 4; bar < bars; bar++) for (let s = 0; s < 16; s++) {
      const c = chords[bar % 4]; tone(oc, out, "square", hz(c[s % 3] + 24 + (s % 6 === 5 ? 12 : 0)), T(bar, s / 4), 0.002, 0.045, 0.09, s % 2 ? 0.5 : -0.5);
    }
  });
  return [
    { key: "lead", buffer: lead }, { key: "backing", buffer: backing }, { key: "drums", buffer: drums },
    { key: "bass", buffer: bass }, { key: "guitar", buffer: guitar }, { key: "piano", buffer: piano }, { key: "other", buffer: other },
  ];
}

async function loadDemo() {
  status("Warming up the band...");
  await ensureAudio();
  const list = await makeDemo();
  await setStems(list, "Demo jam (synthesized)");
  status(""); closeLoad();
  toast("Hit play, then click players to wake them up or send them to sleep");
}

// ---------------------------------------------------------------- overview waveform
function computePeaks() {
  const bins = 400;
  for (const st of S.stems) {
    const ch = st.buffer.getChannelData(0), per = Math.floor(ch.length / bins) || 1, out = new Float32Array(bins);
    const stride = Math.max(1, (per / 200) | 0);
    for (let b = 0; b < bins; b++) { let m = 0; for (let i = b * per; i < (b + 1) * per && i < ch.length; i += stride) { const v = Math.abs(ch[i]); if (v > m) m = v; } out[b] = m; }
    st.peaks = out;
  }
  drawOverview();
}
let overviewImg = null;
function drawOverview() {
  const cv = $("#wave"), dpr = devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
  cv.width = w * dpr; cv.height = h * dpr;
  const off = document.createElement("canvas"); off.width = cv.width; off.height = cv.height;
  const g = off.getContext("2d"); g.scale(dpr, dpr);
  if (!S.stems.length) { overviewImg = off; return; }
  const anySolo = S.stems.some((s) => s.solo), bins = S.stems[0].peaks?.length || 0;
  const bw = w / bins;
  const live = S.stems.filter((st) => (anySolo ? st.solo : st.on));
  let top = 0.001;
  for (let b = 0; b < bins; b++) { let sum = 0; for (const st of live) sum += st.peaks[b] || 0; top = Math.max(top, sum); }
  for (let b = 0; b < bins; b++) {
    let y = h / 2;
    for (const st of live) {
      const v = ((st.peaks[b] || 0) / top) * (h / 2 - 4);
      g.fillStyle = (STEMS[st.key] || STEMS.other).hex;
      g.fillRect(b * bw, y - v, Math.max(1, bw - 0.6), v * 2 > 0 ? v : 0);
      g.fillRect(b * bw, h - y, Math.max(1, bw - 0.6), v);
      y -= v;
    }
  }
  overviewImg = off;
}
function drawProgress() {
  const cv = $("#wave"), g = cv.getContext("2d"), dpr = devicePixelRatio || 1;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
  if (overviewImg) g.drawImage(overviewImg, 0, 0);
  if (!S.duration) return;
  const x = (position() / S.duration) * cv.width;
  g.fillStyle = "rgba(26,18,51,.55)"; g.fillRect(x, 0, cv.width - x, cv.height);
  g.fillStyle = "#fff6e4"; g.fillRect(x - dpr, 0, 3 * dpr, cv.height);
}

// ---------------------------------------------------------------- animation loop
function frame(now) {
  requestAnimationFrame(frame);
  if (S.playing) {
    let pos = position();
    if (pos >= S.duration) {
      if (S.loop) { startSources(0); pos = 0; } else { S.playing = false; S.startPos = S.duration; stopSources(); setPlayIcon(); }
    }
    $("#tCur").textContent = fmt(pos);
  }
  for (const st of S.stems) {
    let rms = 0;
    if (S.playing) { st.analyser.getFloatTimeDomainData(st.data); for (let i = 0; i < st.data.length; i++) rms += st.data[i] * st.data[i]; rms = Math.sqrt(rms / st.data.length); }
    st.peak = Math.max(rms, st.peak * 0.9995, 0.02);
    const target = Math.min(1, rms / st.peak);
    st.lvl += (target - st.lvl) * (target > st.lvl ? 0.5 : 0.12);
    if (rms > st.avg * 1.35 && rms > st.peak * 0.35) st.hit = 1; else st.hit *= 0.82;
    st.avg = st.avg * 0.85 + rms * 0.15;
    st.el.style.setProperty("--lvl", st.lvl.toFixed(3));
    st.el.style.setProperty("--hit", st.hit.toFixed(3));
    const awake = !st.el.classList.contains("off");
    if (awake && S.playing && (st.key === "lead" || st.key === "backing") && st.lvl > 0.55 && now - st.lastNote > 420) { st.lastNote = now; spawnNote(st); }
    if (st.key === "piano" && now - st.lastKeys > 110) {
      st.lastKeys = now;
      st.el.querySelectorAll(".pkey").forEach((k) => k.classList.toggle("down", awake && S.playing && Math.random() < st.lvl * 0.45));
    }
  }
  updateCrowd(now);
  drawProgress();
}
function spawnNote(st) {
  const box = st.el.querySelector(".notes"), n = document.createElement("span");
  n.className = "note"; n.textContent = Math.random() < 0.5 ? "♪" : "♫";
  n.style.left = 30 + Math.random() * 45 + "%"; n.style.top = "18%"; n.style.setProperty("--dx", (Math.random() * 50 - 25) + "px");
  box.appendChild(n); setTimeout(() => n.remove(), 1500);
}

// ---------------------------------------------------------------- audience
const FAN_COLORS = ["#6a4fb3", "#c2457a", "#3f86c9", "#4fa87a", "#d08a3a", "#8d5bd6", "#c9465a", "#3aa3a0"];
const HAIR = [
  (c) => `<circle cx="30" cy="10" r="8" fill="${c}" class="ink" stroke-width="3.5"/>`,                       // bun
  (c) => `<path d="M14 26 L18 6 L24 18 L30 2 L36 18 L42 6 L46 26 Z" fill="${c}" class="ink" stroke-width="3.5"/>`, // spikes
  (c) => `<path d="M12 26 C12 8 48 8 48 26 Z" fill="${c}" class="ink" stroke-width="3.5"/><rect x="8" y="22" width="30" height="7" rx="3" fill="${c}" class="ink" stroke-width="3.5"/>`, // cap
  () => "",
  (c) => `<path d="M14 30 C6 40 8 58 14 62 M46 30 C54 40 52 58 46 62" fill="none" stroke="${c}" stroke-width="9" stroke-linecap="round"/>`, // long hair
];
const CHEERS = ["WOO!", "YEAH!", "ENCORE!", "LET'S GO!", "♪♪", "AYY!"];

function buildCrowd() {
  const crowd = $("#crowd"); if (!crowd) return;
  const W = crowd.clientWidth || innerWidth, front = Math.max(5, Math.round(W / 78)), back = Math.max(4, Math.round(W / 70));
  let html = "", k = 0;
  const fan = (x, cls) => {
    const c = FAN_COLORS[k % FAN_COLORS.length], hair = HAIR[(k * 7 + 3) % HAIR.length](shade(c, -0.35));
    const stick = ["#2ee6c5", "#ffc83d", "#ff5d8f", "#a6e43c"][k % 4], th = (0.25 + ((k * 37) % 60) / 100).toFixed(2);
    const j = (0.55 + ((k * 53) % 50) / 100).toFixed(2), dir = k % 2 ? 1 : -1, d = (-(k % 5) * 0.13).toFixed(2) + "s";
    k++;
    return `<div class="fan ${cls}" style="left:${x}px;--j:${j};--th:${th};--dir:${-dir};--d:${d}">
      <svg viewBox="0 0 60 80"><g class="wave">
        <g class="arm" style="transform-origin:${dir > 0 ? 46 : 14}px 52px">
          <line x1="${dir > 0 ? 46 : 14}" y1="52" x2="${dir > 0 ? 56 : 4}" y2="66" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
          <circle cx="${dir > 0 ? 56 : 4}" cy="66" r="5" fill="${c}" class="ink" stroke-width="3"/>
          <line class="stick" x1="${dir > 0 ? 56 : 4}" y1="66" x2="${dir > 0 ? 58 : 2}" y2="84" stroke="${stick}" stroke-width="5" stroke-linecap="round" style="filter:drop-shadow(0 0 4px ${stick})"/>
        </g>
        <path d="M2 82 C2 58 12 48 30 48 C48 48 58 58 58 82 Z" fill="${shade(c, -0.15)}" class="ink" stroke-width="3.5"/>
        <circle cx="30" cy="32" r="19" fill="${c}" class="ink" stroke-width="3.5"/>
        <path d="M16 24 C20 16 40 16 44 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".35"/>
        ${hair}
      </g></svg></div>`;
  };
  for (let i = 0; i < back; i++) html += fan((i + 0.2 + ((i * 31) % 10) / 25) * (W / back) - 30, "back");
  for (let i = 0; i < front; i++) html += fan((i + ((i * 17) % 10) / 30) * (W / front) - 22, "front");
  crowd.innerHTML = html;
  crowd.querySelectorAll(".fan").forEach((f) => f.addEventListener("click", () => cheer(f)));
}
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16), f = (v) => Math.max(0, Math.min(255, Math.round(v * (1 + amt))));
  return "#" + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(f).map((v) => v.toString(16).padStart(2, "0")).join("");
}
function cheer(f) {
  f.classList.add("cheer"); setTimeout(() => f.classList.remove("cheer"), 260);
  const b = document.createElement("span"); b.className = "bubble"; b.textContent = CHEERS[(Math.random() * CHEERS.length) | 0];
  f.appendChild(b); setTimeout(() => b.remove(), 900);
  S.hype = Math.min(1, S.hype + 0.06);
}
function confetti() {
  const stage = $(".stage"), cols = ["#ff5d8f", "#ffc83d", "#2ee6c5", "#55b8ff", "#a6e43c", "#b07cff"];
  for (let i = 0; i < 36; i++) {
    const c = document.createElement("div"); c.className = "confetti";
    c.style.left = Math.random() * 100 + "%"; c.style.background = cols[i % cols.length];
    c.style.setProperty("--dx", (Math.random() * 160 - 80) + "px"); c.style.setProperty("--r", (Math.random() * 900 - 450) + "deg");
    c.style.animationDuration = 1.8 + Math.random() * 1.6 + "s"; c.style.animationDelay = Math.random() * 0.4 + "s";
    stage.appendChild(c); setTimeout(() => c.remove(), 4200);
  }
}
const HYPE_WORDS = [[0.9, "ON FIRE"], [0.7, "going wild"], [0.5, "vibing"], [0.25, "nodding"], [0.08, "chilling"], [0, "zzz..."]];
function updateCrowd(now) {
  const crowd = $("#crowd"); if (!crowd || !S.stems.length) return;
  const anySolo = S.stems.some((s) => s.solo), live = S.stems.filter((s) => (anySolo ? s.solo : s.on));
  // crowd loves a full band playing loud; a lone part keeps them politely nodding
  let target = 0, beat = 0;
  if (S.playing && live.length) {
    const lvl = live.reduce((a, s) => a + s.lvl, 0) / live.length;
    target = Math.min(1, 0.15 + (live.length / S.stems.length) * 0.6 + lvl * 0.35);
    const drums = live.find((s) => s.key === "drums");
    beat = drums ? drums.hit : Math.max(...live.map((s) => s.hit)) * 0.6;
  }
  S.hype += (target - S.hype) * (target > S.hype ? 0.02 : 0.01);
  S.beat = beat;
  crowd.style.setProperty("--hype", S.hype.toFixed(3));
  crowd.style.setProperty("--beat", beat.toFixed(3));
  crowd.classList.toggle("hyped", S.hype > 0.6);
  crowd.classList.toggle("bored", !S.playing || S.hype < 0.12);
  $("#hypeBar").style.width = Math.round(S.hype * 100) + "%";
  $("#hypeWord").textContent = HYPE_WORDS.find(([t]) => S.hype >= t)[1];
  if (S.hype > 0.88 && now - S.lastConfetti > 9000) { S.lastConfetti = now; confetti(); }
}

// ---------------------------------------------------------------- recording
async function toggleRec() {
  if (!S.stems.length) return toast("Load a song first");
  await ensureAudio();
  if (S.recorder) { S.recorder.stop(); return; }
  if (!window.MediaRecorder) return toast("Recording isn't supported in this browser");
  S.recDest = S.recDest || (() => { const d = S.ctx.createMediaStreamDestination(); S.master.connect(d); return d; })();
  S.chunks = [];
  const rec = new MediaRecorder(S.recDest.stream);
  rec.ondataavailable = (e) => e.data.size && S.chunks.push(e.data);
  rec.onstop = () => {
    const blob = new Blob(S.chunks, { type: rec.mimeType || "audio/webm" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = `my-remix-${new Date().toISOString().slice(11, 19).replace(/:/g, "")}.webm`; a.click();
    S.recorder = null; $("#recBtn").classList.remove("on"); $("#recBtn").textContent = "● Rec";
    toast("Saved your remix 🎉");
  };
  rec.start(); S.recorder = rec;
  $("#recBtn").classList.add("on"); $("#recBtn").textContent = "■ Stop";
  if (!S.playing) play();
}

// ---------------------------------------------------------------- wiring
function openLoad() { $("#overlay").classList.add("open"); refreshRecent(); }
function closeLoad() { $("#overlay").classList.remove("open"); }

$("#loadBtn").onclick = openLoad; $("#emptyLoad").onclick = openLoad; $("#closeLoad").onclick = closeLoad;
$("#overlay").addEventListener("click", (e) => { if (e.target.id === "overlay") closeLoad(); });
$("#demoBtn").onclick = loadDemo;
$("#fileIn").onchange = (e) => e.target.files[0] && splitUpload(e.target.files[0]);
$("#stemsIn").onchange = (e) => e.target.files.length && loadStemFiles([...e.target.files]);
const drop = $("#drop");
["dragenter", "dragover"].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add("hover"); }));
["dragleave", "drop"].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.remove("hover"); }));
drop.addEventListener("drop", (e) => { const fs = [...e.dataTransfer.files]; if (fs.length > 1) loadStemFiles(fs); else if (fs[0]) splitUpload(fs[0]); });

$("#playBtn").onclick = () => (S.playing ? pause() : play());
$("#backBtn").onclick = () => seek(position() - 5);
$("#loopBtn").onclick = () => { S.loop = !S.loop; $("#loopBtn").classList.toggle("on", S.loop); };
$("#loopBtn").classList.toggle("on", S.loop);
$("#semUp").onclick = () => setSemis(S.semis + 1); $("#semDn").onclick = () => setSemis(S.semis - 1);
$("#octUp").onclick = () => setSemis(S.semis + 12); $("#octDn").onclick = () => setSemis(S.semis - 12);
$("#tempo").oninput = (e) => setSpeed(e.target.value / 100);
$("#resetBtn").onclick = () => { setSemis(0); $("#tempo").value = 100; setSpeed(1); };
$("#natBtn").onclick = () => { S.natural = !S.natural; $("#natBtn").classList.toggle("on", S.natural); applyPitch();
  toast(S.natural ? "Natural voices: key changes keep singers sounding human" : "Cartoon voices: key up = chipmunks, key down = giants"); };
$("#allBtn").onclick = () => { S.stems.forEach((s) => { s.on = true; s.solo = false; }); updateGains(); };
$("#diceBtn").onclick = remix;
$("#masterVol").oninput = (e) => setVolume(e.target.value / 100);
$("#muteBtn").onclick = () => { S.muted = !S.muted; applyVolume(); };
try { const v = parseFloat(localStorage.getItem("stemVol")); if (v >= 0 && v <= 1.5) S.vol = v; } catch {}
applyVolume();
$("#recBtn").onclick = toggleRec;
$("#wave").addEventListener("pointerdown", (e) => { if (!S.duration) return; const r = e.currentTarget.getBoundingClientRect(); seek(((e.clientX - r.left) / r.width) * S.duration); });
addEventListener("resize", () => { drawOverview(); clearTimeout(buildCrowd._t); buildCrowd._t = setTimeout(buildCrowd, 200); });
buildCrowd();

function remix() {
  if (!S.stems.length) return toast("Load a song first");
  S.stems.forEach((s) => { s.solo = false; s.on = Math.random() < 0.55; });
  if (!S.stems.some((s) => s.on)) S.stems[(Math.random() * S.stems.length) | 0].on = true;
  updateGains(); toast("🎲 " + S.stems.filter((s) => s.on).map((s) => s.name).join(" + "));
}

addEventListener("keydown", (e) => {
  if (e.target.matches("input[type=text],select") || e.metaKey || e.ctrlKey) return;
  const n = parseInt(e.code.replace(/\D/g, ""), 10);
  if (/^(Digit|Numpad)\d$/.test(e.code) && n >= 1 && S.stems[n - 1]) { e.preventDefault(); e.shiftKey ? solo(S.stems[n - 1]) : toggle(S.stems[n - 1]); return; }
  if (e.code === "Digit0") return $("#resetBtn").click();
  switch (e.key) {
    case " ": e.preventDefault(); S.playing ? pause() : play(); break;
    case "ArrowUp": e.preventDefault(); setSemis(S.semis + 1); break;
    case "ArrowDown": e.preventDefault(); setSemis(S.semis - 1); break;
    case "ArrowLeft": seek(position() - 5); break;
    case "ArrowRight": seek(position() + 5); break;
    case "[": $("#tempo").value = Math.round(S.speed * 100) - 5; setSpeed($("#tempo").value / 100); break;
    case "]": $("#tempo").value = Math.round(S.speed * 100) + 5; setSpeed($("#tempo").value / 100); break;
    case "r": case "R": remix(); break;
    case "m": case "M": $("#muteBtn").click(); break;
    case "-": case "_": setVolume(S.vol - 0.05); break;
    case "=": case "+": setVolume(S.vol + 0.05); break;
    case "a": case "A": $("#allBtn").click(); break;
    case "l": case "L": $("#loopBtn").click(); break;
  }
});

// installed app, first launch: the splitter downloads while the page is already usable
async function waitForSplitter(msg) {
  status(msg);
  for (;;) {
    await new Promise((r) => setTimeout(r, 5000));
    let h; try { h = await (await fetch("/api/health", { cache: "no-store" })).json(); } catch { continue; }
    if (h.setup === "installing") continue;
    if (h.message) return status(h.message, true);
    status("The song splitter is ready."); return toast("The song splitter is ready. Load a song!", 5000);
  }
}

// backend?
(async () => {
  try {
    const r = await fetch("/api/health", { cache: "no-store" });
    const h = await r.json();
    S.backend = !!h.ok;
    if (h.setup === "installing") waitForSplitter(h.message);
    else if (h.message) status(h.message, true);
    else if (!h.separator) status("The splitter isn't installed yet. Run start.bat / start.sh once to set it up.", true);
  } catch { S.backend = false; }
  if (!S.backend) {
    $("#splitArea").style.display = "none";
    $("#loadIntro").textContent = "This is the web demo. Splitting a new song runs in the app on your PC; here you can play the demo or load stems you already have.";
  }
  drawOverview();
  requestAnimationFrame(frame);
  window.__S = S; // for debugging
})();
