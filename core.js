// Shared shell for the Flipper v2.0 arcade: menu, song clock, lyrics, score, screens, sound, controls.
// Each game registers itself with ARC.add(...); see munch.js and squadron.js.
(() => {
  "use strict";
  const D = window.LM, $ = (id) => document.getElementById(id), TEST = location.hash === "#test";
  const HUD = 116, BAR = 154, W = 680, BH = 920, H = HUD + BH + BAR; // the board is 680 x 920 in every game
  const FONT = "'Press Start 2P','Noto Sans Myanmar','Noto Sans JP',monospace";
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const A = window.ARC = { D, W, BH, HUD, FONT, calm, games: {}, G: null, K: 1, S: 1, keys: new Set(), add(g) { this.games[g.id] = g; } };
  let game = null, mode = "menu", manual = 0;

  // older phones
  if (!Array.prototype.findLastIndex) Array.prototype.findLastIndex = function (f) { for (let i = this.length - 1; i >= 0; i--) if (f(this[i], i)) return i; return -1; };
  if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) { this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };

  // ---------- the menu, in the order the games appear in the video
  const MENU = [["keep-jumpin", "KEEP JUMPIN'"], ["underdog-chronicle", "UNDERDOG CHRONICLE"], ["hunnid-squadron", "HUNNID SQUADRON"], ["opp-season", "OPP SEASON"], ["lyric-munch", "LYRIC MUNCH"]];

  // ---------- lyrics: every line is cut into at most three bites
  const BITES = A.BITES = D.lyrics.map((l) => {
    const w = l.t.split(/\s+/), n = Math.min(3, w.length), total = l.t.length, out = [];
    let cur = [], len = 0;
    w.forEach((q, i) => { cur.push(q); len += q.length + 1; const left = w.length - i - 1, need = n - out.length - 1; if (need > 0 && (len >= total * (out.length + 1) / n || left === need)) { out.push(cur.join(" ")); cur = []; } });
    if (cur.length) out.push(cur.join(" "));
    return out.map((s) => (l.my ? s : s.toUpperCase()));
  });
  const TOTAL = BITES.reduce((a, b) => a + b.length, 0);

  // ---------- sprites
  const KEYS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ", canvas = A.canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
  const grid = A.grid = (rows, pal) => { const c = canvas(rows[0].length, rows.length), x = c.getContext("2d"); rows.forEach((r, y) => { for (let i = 0; i < r.length; i++) if (pal[r[i]]) { x.fillStyle = pal[r[i]]; x.fillRect(i, y, 1, 1); } }); return c; };
  A.scale2x = (src) => { // smooths the stair steps of a pixel drawing
    const w = src.width, h = src.height, d = new Uint32Array(src.getContext("2d").getImageData(0, 0, w, h).data.buffer), c = canvas(w * 2, h * 2), x = c.getContext("2d"), out = x.createImageData(w * 2, h * 2), o = new Uint32Array(out.data.buffer);
    const at = (i, j) => d[Math.max(0, Math.min(h - 1, j)) * w + Math.max(0, Math.min(w - 1, i))];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = at(i, j), a = at(i, j - 1), b = at(i + 1, j), l = at(i - 1, j), u = at(i, j + 1), q = (j * w * 2 + i) * 2; o[q] = l === a && l !== u && a !== b ? a : p; o[q + 1] = a === b && a !== l && b !== u ? b : p; o[q + w * 2] = u === l && u !== b && l !== a ? l : p; o[q + w * 2 + 1] = b === u && b !== a && u !== l ? u : p; }
    x.putImageData(out, 0, 0); return c;
  };
  const chibi = Object.fromEntries(D.sheets.chibi_pal.map((c, i) => [KEYS[i], c]));
  const sheet = A.sheet = (k) => D.sheets[k].map((rows) => grid(rows, chibi));
  const tint = A.tint = (src, col, a) => { const c = canvas(src.width, src.height), x = c.getContext("2d"); x.drawImage(src, 0, 0); x.globalCompositeOperation = "source-atop"; x.globalAlpha = a; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return c; };
  A.rimmed = (src) => { const c = canvas(src.width + 2, src.height + 2), x = c.getContext("2d"), r = tint(src, "#bfe8ff", 1); x.globalAlpha = 0.75; for (const [a, b] of [[0, 1], [2, 1], [1, 0], [1, 2]]) x.drawImage(r, a, b); x.globalAlpha = 1; x.drawImage(src, 1, 1); return c; };
  const face = sheet("chibi_turn_28")[0], win = A.win = sheet("chibi_victory_176");

  // ---------- sound
  const track = (u) => { const a = new Audio(); a.src = u.startsWith("data:") ? URL.createObjectURL(new Blob([Uint8Array.from(atob(u.slice(u.indexOf(",") + 1)), (c) => c.charCodeAt(0))], { type: u.slice(5, u.indexOf(";")) })) : u; return a; }, song = track("assets/song.mp3"), beat = track("assets/menu.wav"); beat.loop = true; beat.preload = "auto"; // the beat plays in the menu // iPhones need a blob, not a data: address
  song.preload = "auto";
  let ac = null, muted = false;
  const load = (id) => { try { return JSON.parse(localStorage.getItem(id) || "{}"); } catch { return {}; } };
  let store = {};
  const save = () => { try { localStorage.setItem(game.id, JSON.stringify(store)); } catch { /* private mode */ } };
  const beep = A.beep = (f0, f1, len, vol = 0.05, type = "square") => {
    if (!ac || muted) return; const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime;
    o.type = type; o.frequency.setValueAtTime(f0, n); o.frequency.exponentialRampToValueAtTime(f1, n + len); g.gain.setValueAtTime(vol, n); g.gain.exponentialRampToValueAtTime(0.0001, n + len); o.connect(g).connect(ac.destination); o.start(); o.stop(n + len);
  };
  // the arcade jingles
  const tunes = {}; let playing = null;
  const loadJingles = () => { for (const k of ["start", "over"]) tunes[game.id + k] ??= new Promise((r, j) => ac.decodeAudioData(Uint8Array.from(atob(window.LMV[game.id][k]), (c) => c.charCodeAt(0)).buffer, r, j)); };
  async function jingle(k) {
    if (!ac || muted) return; try { loadJingles(); const buf = await tunes[game.id + k]; if (muted) return; hush(); const s = playing = ac.createBufferSource(), v = ac.createGain(); s.buffer = buf; v.gain.value = 0.9; s.connect(v).connect(ac.destination); s.start(); window.LMV.last = game.id + " " + k; if (k === "start") { song.volume = 0.45; s.onended = () => { song.volume = 1; }; } } catch { song.volume = 1; }
  }
  const audio = () => { if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { /* no sound effects */ } ac?.resume?.(); try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch { /* older phones */ } }; // heard with the iPhone ring switch off, like the song
  async function chosen() { // the game select sound
    audio(); if (!ac || muted) return; try { const buf = await (tunes.select ??= new Promise((r, j) => ac.decodeAudioData(Uint8Array.from(atob(window.LMV.select), (c) => c.charCodeAt(0)).buffer, r, j))); const s = ac.createBufferSource(); s.buffer = buf; s.connect(ac.destination); s.start(); window.LMV.last = "select"; } catch { /* silent */ }
  }
  const music = () => { if ((mode === "menu" || mode === "title") && !document.hidden) { beat.muted = muted; return beat.play(); } beat.pause(); return Promise.resolve(); };
  const hush = () => { try { playing?.stop(); } catch { /* already done */ } playing = null; song.volume = 1; };

  // ---------- state shared by every game
  const now = () => (TEST ? manual : song.currentTime);
  const last = A.last = (a, t) => { let l = 0, r = a.length; while (l < r) { const m = (l + r) >> 1; if (a[m] <= t) l = m + 1; else r = m; } return l - 1; };
  function newGame() {
    A.G = { score: 0, lives: 3, stage: 0, line: -1, words: [], eaten: BITES.map((b) => b.map(() => 0)), got: 0, opps: 0, streak: 0, best: 0, safe: 2, freeze: 0, pops: [], bits: [], banner: ["READY!", game.ready], bannerT: 1.8, time: 0, shake: 0 };
    game.fresh(A.G);
  }
  A.pop = (s, x, y, col, size = 18) => A.G.pops.push({ s, x, y, col, size, k: 0 });
  A.burst = (x, y, col, n = 10) => { if (calm) return; for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = 60 + Math.random() * 160; A.G.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, k: 0, col }); } };
  A.bite = (w, x, y) => { // a lyric word was caught
    const G = A.G, mult = Math.min(5, 1 + Math.floor(G.streak / 6)), cash = /HUNNID/.test(w.t), pts = (cash ? 500 : 100) * mult;
    G.eaten[w.line][w.i] = 1; G.got++; G.streak++; G.best = Math.max(G.best, G.streak); G.score += pts;
    A.pop("+" + pts, x, y - 20, cash ? "#3aff6a" : "#ffd23a"); A.burst(x, y, w.gold ? "#ffd23a" : "#3af0ff");
    beep(520 + G.streak % 6 * 90, 900 + G.streak % 6 * 90, 0.1);
    if (w.gold) game.gold();
    if (G.eaten[w.line].every(Boolean) && G.eaten[w.line].length > 1) { G.score += 300; A.pop("FULL LINE +300", W / 2, game.lineY || 60, "#3af0ff", 20); }
  };
  A.lost = (n) => { A.G.streak = Math.max(0, A.G.streak - 3 * n); }; // words that got away
  A.die = (freeze) => {
    const G = A.G; G.lives--; G.streak = 0; G.freeze = freeze; G.shake = calm ? 0 : 0.4; beep(400, 60, 0.6, 0.09, "sawtooth");
    if (G.lives > 0) { G.banner = [G.lives === 1 ? "LAST LIFE" : "KEEP GOING", "never giving up"]; G.bannerT = 1.3; }
  };
  function tick(dt) {
    const G = A.G, t = now(); G.time += dt;
    for (const p of G.pops) p.k += dt; G.pops = G.pops.filter((p) => p.k < 1);
    for (const b of G.bits) { b.k += dt; b.x += b.vx * dt; b.y += b.vy * dt; } G.bits = G.bits.filter((b) => b.k < 0.45);
    G.bannerT -= dt; G.shake = Math.max(0, G.shake - dt);
    while (G.line + 1 < D.lyrics.length && D.lyrics[G.line + 1].s <= t) { game.line(G.line + 1); G.line++; }
    game.age(dt);
    const st = game.stages.findLastIndex((s) => s.at <= t);
    if (st > G.stage) { G.stage = st; const s = game.stages[st]; if (s.life && G.lives < 5) G.lives++; G.banner = [s.name, s.life ? "extra life" : game.faster]; G.bannerT = 1.8; game.stage(); }
    if (t >= D.duration - 0.6 || (!TEST && song.ended)) return finish(true);
    if (G.freeze > 0) { G.freeze -= dt; if (G.freeze <= 0) { if (G.lives <= 0) return finish(false); game.place(); G.safe = 2; } return; }
    G.safe -= dt; game.tick(dt, t);
  }

  // ---------- drawing
  const cv = $("game"), g = A.g = cv.getContext("2d");
  // Every screen shape: upright puts the score above the board and the lyrics under it; sideways puts them left and right,
  // so the board can use the whole height. Whatever is left over is filled with a soft glow of the game itself.
  let LAY = { side: false, x: 0, y: HUD, w: W, h: H, bar: BAR, pw: 0 }; const amb = canvas(34, 46), ax = amb.getContext("2d", { willReadFrequently: false }); let ambN = 0;
  function resize() {
    const s = $("stage"), w = s.clientWidth, h = s.clientHeight; if (!w || !h) return;
    const up = Math.min(w / W, h / H), wideK = Math.min(h / BH, w / (W + 2 * 236)), side = wideK > up * 1.03, k = side ? wideK : up, dpr = Math.min(2.5, devicePixelRatio || 1, Math.sqrt(7e6 / (w * h))), fw = w / k, fh = h / k;
    A.S = k < 0.5 ? 1.38 : k < 0.65 ? 1.22 : 1; // bigger lettering on small screens
    if (side) LAY = { side, x: (fw - W) / 2, y: (fh - BH) / 2, w: fw, h: fh, pw: Math.min(430, (fw - W) / 2) };
    else { const extra = fh - H, top = Math.min(70, extra * 0.3); LAY = { side, x: (fw - W) / 2, y: HUD + top, w: fw, h: fh, bar: Math.min(BAR + extra - top, 300), pw: 0 }; }
    A.k = k; A.K = k * dpr; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = w + "px"; cv.style.height = h + "px";
    const p = $("pauseBtn").style; p.right = Math.max(4, side ? (LAY.x - LAY.pw) * k + 6 : LAY.x * k + 4) + "px"; p.top = (side ? 6 : (LAY.y - HUD) * k + 4) + "px";
    if (A.G) { game.resize?.(); draw(); }
  }
  const text = A.text = (s, x, y, size, col, al = "center", shadow) => { g.font = `${size}px ${FONT}`; g.textAlign = al; g.textBaseline = "middle"; if (shadow) { g.fillStyle = shadow; g.fillText(s, x + 3, y + 3); } g.fillStyle = col; g.fillText(s, x, y); };
  const wide = A.wide = (s, size) => { g.font = `${size}px ${FONT}`; return g.measureText(s).width; };
  A.spr = (im, x, y, h, flip) => { const w = im.width * h / im.height; g.save(); g.translate(x, y); if (flip) g.scale(-1, 1); g.drawImage(im, -w / 2, -h, w, h); g.restore(); };
  const isMy = (s) => /[\u1000-\u109f]/.test(s);
  A.label = (t) => { const my = isMy(t), size = Math.round((my ? 24 : t.length > 12 ? 14 : 17) * A.S); return { my, size, w: wide(t, size) + 16, h: 17 * (A.S > 1 ? 1.12 : 1) }; };
  A.drawWord = (w, x, y, z = 1) => { // one lyric word on its little sign
    const l = A.label(w.t), cash = /HUNNID/.test(w.t); x = Math.max(l.w / 2 + 2, Math.min(W - l.w / 2 - 2, x));
    g.save(); g.translate(x, y); g.scale(z, z); g.fillStyle = w.gold ? "#ffd23a" : "rgba(8,5,28,.92)"; g.strokeStyle = w.gold ? "#fff" : cash ? "#3aff6a" : "#ffd23a"; g.lineWidth = 2; g.beginPath(); g.roundRect(-l.w / 2, -l.h, l.w, l.h * 2, 7); g.fill(); g.stroke(); text(w.t, 0, l.my ? 0 : 2, l.size, w.gold ? "#1a0d00" : cash ? "#3aff6a" : "#ffe27a"); g.restore();
  };
  function draw() {
    const G = A.G, t = now(), bi = last(D.beats, t), pulse = bi < 0 ? 0 : Math.exp(-(t - D.beats[bi]) * 7), ci = calm ? 0 : Math.max(0, bi) >> 1 & 3, S = A.S;
    const X = LAY.x, Y = LAY.y, best = Math.max(store.best || 0, G.score), mult = Math.min(5, 1 + Math.floor(G.streak / 6)), six = (n) => String(n).padStart(6, "0"), prog = Math.min(1, t / D.duration), hot = mult > 1 ? "#ffd23a" : "#8f88b8";
    if (ambN++ % 6 === 0 && cv.width > 1) { ax.globalAlpha = ambN < 3 ? 1 : 0.2; ax.drawImage(cv, X * A.K, Y * A.K, W * A.K, BH * A.K, 0, 0, 34, 46); } // the glow around the board
    g.setTransform(A.K, 0, 0, A.K, 0, 0); g.imageSmoothingEnabled = true; g.fillStyle = "#05030f"; g.fillRect(0, 0, LAY.w, LAY.h); g.drawImage(amb, 0, 0, LAY.w, LAY.h); g.fillStyle = "rgba(5,3,15,.84)"; g.fillRect(0, 0, LAY.w, LAY.h);
    if (LAY.side) { // score on the left
      const u = Math.min(1.5, LAY.pw / 236), x = X - LAY.pw / 2, y = Math.max(30 * u, BH * 0.13); const at = (v) => y + v * u;
      text("SCORE", x, at(0), 19 * u, "#ff5a6a"); text(six(G.score), x, at(38), 32 * u, "#fff"); text("BEST", x, at(108), 19 * u, "#ff5a6a"); text(six(best), x, at(144), 28 * u, "#fff");
      const n = Math.max(3, G.lives), z = Math.min(44, 210 / n) * u; for (let i = 0; i < G.lives; i++) g.drawImage(face, 0, 0, face.width, 19, x + (i - G.lives / 2) * z + z * 0.05, at(200), z * 0.9, z * 0.9);
      text("COMBO x" + mult, x, at(290), 22 * u, hot); g.fillStyle = "#1d1748"; g.fillRect(x - 95 * u, at(330), 190 * u, 11 * u); g.fillStyle = "#3af0ff"; g.fillRect(x - 95 * u, at(330), 190 * u * prog, 11 * u);
    } else {
      g.save(); g.translate(X, Y - HUD); text("SCORE", 14, 24, 15 * Math.min(S, 1.3), "#ff5a6a", "left"); text(six(G.score), 14, 52, 24, "#fff", "left"); text("BEST", 340, 24, 15 * Math.min(S, 1.3), "#ff5a6a"); text(six(best), 340, 52, 24, "#fff");
      text("COMBO x" + mult, 560, 90, 16, hot, "right"); for (let i = 0; i < G.lives; i++) g.drawImage(face, 0, 0, face.width, 19, 14 + i * 38, 76, 32, 32);
      g.fillStyle = "#1d1748"; g.fillRect(236, 86, 184, 8); g.fillStyle = "#3af0ff"; g.fillRect(236, 86, 184 * prog, 8); g.restore();
    }
    // the board
    g.save(); g.beginPath(); g.rect(X, Y, W, BH); g.clip(); g.translate(X, Y); if (G.shake) g.translate((Math.random() - 0.5) * 14 * G.shake / 0.4, (Math.random() - 0.5) * 14 * G.shake / 0.4);
    game.board(t, pulse, ci);
    for (const b of G.bits) { g.globalAlpha = 1 - b.k / 0.45; g.fillStyle = b.col; g.fillRect(b.x - 3, b.y - 3, 6, 6); } g.globalAlpha = 1;
    for (const p of G.pops) { g.globalAlpha = 1 - p.k * p.k; const hw = wide(p.s, p.size) / 2 + 4; text(p.s, Math.max(hw, Math.min(W - hw, p.x)), p.y - p.k * 40, p.size, p.col, "center", "#000"); } g.globalAlpha = 1;
    if (G.bannerT > 0 && G.freeze <= 0) { g.fillStyle = "rgba(5,3,15,.86)"; g.fillRect(0, BH / 2 - 62, W, 124); text(G.banner[0], W / 2, BH / 2 - 18, 40, "#ffd23a", "center", "#e8283a"); text(G.banner[1].toUpperCase(), W / 2, BH / 2 + 32, 17, "#3af0ff"); }
    g.restore();
    // the line being sung: caught words light up
    g.fillStyle = game.line1(ci); if (LAY.side) { g.fillRect(X - 5, Y, 3, BH); g.fillRect(X + W + 2, Y, 3, BH); } else g.fillRect(X, Y + BH + 6, W, 3);
    if (G.line < 0) return; const line = D.lyrics[G.line], b = BITES[G.line], fit = (s, max, big) => { let z = big; while (z > 9 && wide(s, z) > max) z--; return z; };
    if (LAY.side) { // lyrics on the right, word under word
      const u = Math.min(1.5, LAY.pw / 236), max = LAY.pw - 26, x = X + W + LAY.pw / 2, flow = (toks, z) => { const rows = [[]]; let w = 0; for (const q of toks) { const l = wide(q.s, z), gap = w ? wide(" ", z) : 0; if (w && w + gap + l > max) { rows.push([]); w = 0; } rows[rows.length - 1].push(q); w += (w ? gap : 0) + l; } return rows; };
      const toks = b.flatMap((s, i) => s.split(" ").map((q) => ({ s: q, on: G.eaten[G.line][i] }))); let z = Math.round((line.my ? 42 : 36) * u); while (z > 12 && (toks.some((q) => wide(q.s, z) > max) || flow(toks, z).length > 6)) z--; const rows = flow(toks, z), en = line.en ? line.en.split(" ").map((q) => ({ s: q })) : []; let ez = Math.round(20 * u); while (ez > 11 && en.some((q) => wide(q.s, ez) > max)) ez--; const er = en.length ? flow(en, ez) : [], lh = z * (line.my ? 1.75 : 1.45); let y = BH * 0.46 - (rows.length * lh + er.length * ez * 1.6) / 2 + lh / 2;
      for (const r of rows) { let q = x - wide(r.map((v) => v.s).join(" "), z) / 2; for (const v of r) { text(v.s, q, y, z, v.on ? "#fff" : "#8f88b8", "left", v.on ? "#e8283a" : undefined); q += wide(v.s + " ", z); } y += lh; }
      y += ez * 0.6; for (const r of er) { text(r.map((v) => v.s).join(" "), x, y, ez, "#3af0ff"); y += ez * 1.6; }
    } else {
      const y0 = Y + BH, c = (LAY.bar - BAR) / 2, big = 1 + Math.min(0.25, c / 200), all = b.join(" "), z = fit(all, W - 28, (line.my ? 40 : 34) * big); let x = X + (W - wide(all, z)) / 2;
      b.forEach((s, i) => { text(s, x, y0 + c + (line.en ? 56 : 78), z, G.eaten[G.line][i] ? "#fff" : "#8f88b8", "left", G.eaten[G.line][i] ? "#e8283a" : undefined); x += wide(s + " ", z); });
      if (line.en) text(line.en, X + W / 2, y0 + c + 112 + c * 0.2, fit(line.en, W - 28, 17 * big), "#3af0ff");
    }
  }

  // ---------- screens
  const show = (id) => { for (const s of ["splash", "menu", "title", "paused", "over"]) $(s).hidden = s !== id; $("pauseBtn").hidden = !!id; };
  function menu() {
    hush(); if (mode !== "menu" && mode !== "title") beat.currentTime = 0; mode = "menu"; music().catch(() => {}); $("games").replaceChildren(...MENU.map(([id, name], i) => {
      const b = document.createElement("button"), on = !!A.games[id], best = load(id).best, im = new Image(), tx = document.createElement("span"), a = document.createElement("b"), s = document.createElement("small");
      im.src = window.THUMBS[i]; im.alt = ""; a.textContent = name; s.textContent = on ? (best ? "BEST " + best : "PLAY NOW") : "COMING SOON"; tx.append(a, s); b.append(im, tx); b.disabled = !on; b.onclick = () => { chosen(); pick(id); }; return b;
    })); show("menu");
  }
  function pick(id) {
    game = A.games[id]; store = load(id); mode = "title"; music().catch(() => {}); newGame(); resize();
    $("name").replaceChildren(...game.title.map((s) => Object.assign(document.createElement("span"), { textContent: s }))); $("title").dataset.game = id;
    $("lead").textContent = game.lead; $("tip").textContent = game.tip; $("how").textContent = matchMedia("(pointer: coarse)").matches ? game.touch : game.desk; $("lWords").textContent = game.words; $("lOpps").textContent = game.foes; show("title");
  }
  async function start() {
    beat.pause(); audio(); jingle("start");
    A.keys.clear(); newGame(); draw(); show(null); song.currentTime = 0; song.muted = muted; mode = "play"; prev = 0; stuck = 0;
    if (!TEST) try { await song.play(); } catch { mode = "title"; music().catch(() => {}); show("title"); $("how").textContent = "The song could not start. Tap START again."; }
  }
  function pause() { if (mode !== "play") return; mode = "pause"; A.keys.clear(); song.pause(); show("paused"); $("resume").focus({ preventScroll: true }); }
  function resume() { if (mode !== "pause") return; mode = "play"; prev = 0; show(null); if (!TEST) song.play(); }

  // the score page as a 1080 x 1920 picture, made ahead so the button can save it at once
  let card = null;
  function makeCard(won) {
    card = null; const c = canvas(1080, 1920), x = c.getContext("2d"), M = 540;
    const put = (s, X, y, size, col, al = "center", sh, max = 960) => { x.font = `${size}px ${FONT}`; while (size > 14 && x.measureText(s).width > max) x.font = `${--size}px ${FONT}`; x.textAlign = al; x.textBaseline = "middle"; if (sh) { x.fillStyle = sh; x.fillText(s, X + size / 11, y + size / 11); } x.fillStyle = col; x.fillText(s, X, y); };
    x.fillStyle = "#05030f"; x.fillRect(0, 0, 1080, 1920); game.cardBg(x); x.globalAlpha = 1;
    put(game.title[0], M, 215, 128, "#ffd23a", "center", "#e8283a"); put(game.title[1], M, 365, 128, "#ffd23a", "center", "#e8283a");
    const im = won ? win[win.length - 1] : $("loseImg"), iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, z = Math.max(1, Math.floor(Math.min(450 / ih, 800 / iw))), h = ih * z, w = iw * z; x.imageSmoothingEnabled = false; x.drawImage(im, Math.round(M - w / 2), 880 - h, w, h);
    put($("overTitle").textContent, M, 980, 76, "#ffffff", "center", "#e8283a");
    const words = $("rank").textContent.split(" "), lines = [""]; x.font = `34px ${FONT}`; for (const q of words) { const s = (lines[lines.length - 1] + " " + q).trim(); if (x.measureText(s).width > 900) lines.push(q); else lines[lines.length - 1] = s; }
    lines.forEach((s, i) => put(s, M, 1085 + (i - (lines.length - 1) / 2) * 56, 34, "#3af0ff"));
    [["SCORE", "oScore"], ["BEST", "oBest"], [game.words, "oWords"], [game.foes, "oOpps"]].forEach(([s, id], i) => { const y = 1230 + i * 92; put(s, 130, y, 34, "#b9b2d8", "left"); put($(id).textContent, 950, y, i ? 40 : 52, i ? "#fff" : "#ffd23a", "right"); });
    put("Flipper v2.0", M, 1650, 40, "#ffd23a"); put("Flipper x Teenwitch", M, 1715, 28, "#fff"); put("Prod, mix & master by Teenwitch", M, 1765, 24, "#b9b2d8");
    if (location.protocol === "https:") put("PLAY: " + (location.host + location.pathname).replace(/\/(index\.html)?$/, ""), M, 1835, 26, "#3af0ff");
    c.toBlob((b) => { card = b; }, "image/png");
  }
  function finish(won) {
    const G = A.G; mode = "over"; song.pause(); if (!won) jingle("over"); const pc = Math.round(G.got / TOTAL * 100), record = G.score > (store.best || 0); if (record) { store.best = G.score; save(); }
    $("overTitle").textContent = won ? "SONG CLEAR" : "GAME OVER";
    $("loseImg").hidden = won; $("rank").textContent = (record ? "NEW BEST! " : "") + (won ? (pc >= 50 ? "Now you're winning winning" : pc >= 28 ? "You keep it hunnid" : "Certified underdog") : "Back then you're a loser. Run it back.");
    $("oScore").textContent = G.score; $("oBest").textContent = store.best || 0; $("oWords").textContent = pc + "%"; $("oOpps").textContent = G.opps; $("share").textContent = "DOWNLOAD MY SCORE"; makeCard(won); show("over"); $("again").focus({ preventScroll: true });
  }
  const setMute = () => { muted = !muted; song.muted = beat.muted = muted; if (muted) hush(); $("mute").textContent = $("sound").textContent = "SOUND: " + (muted ? "OFF" : "ON"); };
  $("start").onclick = $("again").onclick = start; $("pauseBtn").onclick = pause; $("resume").onclick = resume; $("mute").onclick = $("sound").onclick = setMute; $("press").onclick = () => { chosen(); music().catch(() => {}); show("menu"); };
  $("quit").onclick = $("back").onclick = $("home").onclick = menu;
  const UA = navigator.userAgent, iphone = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), inApp = /FBAN|FBAV|Instagram|musical_ly|Bytedance|TikTok|; wv\)/i.test(UA);
  $("share").onclick = async () => {
    if (!card) return; const name = game.id + "-score.png", file = new File([card], name, { type: "image/png" });
    if (iphone && !inApp && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === "AbortError") return; } } // offers Save Image, which goes to Photos
    const url = URL.createObjectURL(card);
    if (inApp) { $("cardImg").src = url; $("card").hidden = false; return; } // app browsers block downloads, so hold the picture to save it
    const a = document.body.appendChild(Object.assign(document.createElement("a"), { href: url, download: name })); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); $("share").textContent = "DOWNLOADED";
  };
  $("cardClose").onclick = () => { $("card").hidden = true; URL.revokeObjectURL($("cardImg").src); };

  // ---------- controls: directions are 0 up, 1 left, 2 down, 3 right
  const KEYMAP = { ArrowUp: 0, KeyW: 0, ArrowLeft: 1, KeyA: 1, ArrowDown: 2, KeyS: 2, ArrowRight: 3, KeyD: 3 };
  addEventListener("keydown", (e) => {
    if (e.code in KEYMAP && mode === "play") { A.keys.add(KEYMAP[e.code]); if (!game.tap || !e.repeat) game.steer?.(KEYMAP[e.code]); e.preventDefault(); }
    else if ((e.code === "KeyP" || e.code === "Escape") && !e.repeat) mode === "pause" ? resume() : pause();
    else if (e.code === "KeyM" && !e.repeat) setMute();
  });
  addEventListener("keyup", (e) => A.keys.delete(KEYMAP[e.code])); addEventListener("blur", () => A.keys.clear());
  let sx = 0, sy = 0, finger = null;
  addEventListener("pointerdown", (e) => { finger = e.pointerId; sx = e.clientX; sy = e.clientY; if (game?.tap && mode === "play" && e.button < 1 && !e.target.closest("button")) { const r = cv.getBoundingClientRect(); game.tap((e.clientX - r.left) / A.k - LAY.x); } }); // the newest finger steers
  addEventListener("pointermove", (e) => {
    if (mode !== "play" || game.tap || e.pointerId !== finger || !(e.buttons || e.pointerType === "touch")) return; const dx = e.clientX - sx, dy = e.clientY - sy;
    if (game.drag) game.drag(dx / A.k, dy / A.k); // the ship follows the finger
    else { if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return; game.steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 3 : 1) : dy > 0 ? 2 : 0); } // swipe anywhere; keep the finger down to steer on
    sx = e.clientX; sy = e.clientY;
  });
  addEventListener("contextmenu", (e) => mode === "play" && e.preventDefault());
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); music().catch(() => {}); }); addEventListener("resize", resize); if (window.ResizeObserver) new ResizeObserver(resize).observe($("stage"));
  song.addEventListener("pause", () => { if (mode === "play" && !song.ended) pause(); }); // a phone call or another app took the sound
  matchMedia("(orientation: portrait)").addEventListener?.("change", () => { if (matchMedia("(pointer: coarse)").matches) pause(); }); // turning the phone pauses, so nobody loses a life while turning it

  let prev = 0, stuck = 0, heard = 0;
  function frame(ts) {
    requestAnimationFrame(frame);
    if (mode === "title") { const c = $("hero").getContext("2d"); c.clearRect(0, 0, 230, 270); c.imageSmoothingEnabled = false; game.hero(c, ts); return; }
    if (mode !== "play" || TEST) return; const dt = prev ? Math.min(0.05, (ts - prev) / 1000) : 0; prev = ts;
    if (song.currentTime === heard) stuck += dt; else stuck = 0; heard = song.currentTime;
    if (stuck > 0.4 && !song.ended) { draw(); g.setTransform(A.K, 0, 0, A.K, 0, 0); text("LOADING SONG", LAY.x + W / 2, LAY.y + 40, 20, "#fff", "center", "#000"); return; } // wait for a slow connection
    tick(dt); draw();
  }
  A.loadImg = (u) => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = u; });
  A.boot = () => Promise.all([...Object.values(A.games).map((q) => q.load?.()), ...["16px 'Press Start 2P'", "16px 'Noto Sans Myanmar'", "16px 'Noto Sans JP'"].map((f, i) => document.fonts.load(f, ["A", "မ", "先生★"][i]))]).then(() => {
    menu(); requestAnimationFrame(frame); if (!TEST) music().catch(() => { if (mode === "menu") { show("splash"); $("press").focus({ preventScroll: true }); } }); // browsers keep music off until the first tap
    if (TEST) window.__LM = { get lay() { return LAY; }, get G() { return A.G; }, get mode() { return mode; }, start, draw, pick, menu, BITES, TOTAL, step(dt) { manual += dt; tick(dt); }, set t(v) { manual = v; }, get t() { return manual; }, ...A.games["lyric-munch"].test };
  });
})();
