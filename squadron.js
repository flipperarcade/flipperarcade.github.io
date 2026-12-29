// HUNNID SQUADRON: space shooter from game 3 of the video. The ship fires on the beat, drones arrive on the
// downbeats, and every lyric line sends its words down the screen to be caught.
(() => {
  "use strict";
  const A = window.ARC, { D, W, BH, BITES, canvas, beep, pop, burst, g, calm } = A, P = { drone: "#7ae06a", dark: "#3a8a3a", eye: "#ff3a5a", ink: "#0c0414", gold: "#ffd23a", cyan: "#3af0ff" };
  const STAGES = [
    { at: 0, name: "STAGE 1", hp: 1, v: 120 }, { at: 27.678, name: "STAGE 2", hp: 1, v: 135, aim: 1 }, { at: 66.084, name: "STAGE 3", hp: 2, v: 150, aim: 1, life: 1 },
    { at: 91.672, name: "STAGE 4", hp: 2, v: 158, aim: 1, life: 1 }, { at: 117.284, name: "FINAL STAGE", hp: 2, v: 165, aim: 2, life: 1 },
  ];
  const BOSSES = [{ at: 84.6, end: 91.278, hp: 60 }, { at: 128.4, end: 140.9, hp: 170 }]; // the first one comes when it comes in the video
  const FALL = 175, MAXGUN = 5, U = 3.2;
  let G = null;

  // ---------- art
  const disc = (x, col, cx, cy, r) => { x.fillStyle = col; for (let d = -r; d <= r; d++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - d * d))); x.fillRect(cx - w, cy + d, w * 2 + 1, 1); } };
  const box = (x, col, a, b, w, h) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  const side = A.grid(["......KKK...............", ".....KGGGK..............", "....KGGGGGKKK...........", "KKKKKRRRRRRRRKKKK.......", "KOOKRRRRRRRRRRRRRKKK....", "KOYKRRWRRRCCCCRRRRRRKK..", "KOYKRRRRRCCCCCCRRRRRRRK.", "KOYKRRRRRCCCCCCRRRRRRRRK", "KOYKRRRRRCCCCCCRRRRRRRK.", "KOYKRRWRRRCCCCRRRRRRKK..", "KOOKRRRRRRRRRRRRRKKK....", "KKKKKRRRRRRRRKKKK.......", "....KGGGGGKKK...........", ".....KGGGK..............", "......KKK..............."], { K: "#140820", R: "#ff3a5a", W: "#ffffff", C: "#3af0ff", G: "#ffd23a", O: "#ff8a2a", Y: "#fff6b0" });
  const up = canvas(side.height, side.width); { const x = up.getContext("2d"); x.translate(0, side.width); x.rotate(-Math.PI / 2); x.drawImage(side, 0, 0); }
  const ship = A.scale2x(up), shipHit = A.tint(ship, "#ffffff", 0.8), pilot = A.sheet("chibi_turn_176")[0];
  const drone = (hit) => { const c = canvas(29, 21), x = c.getContext("2d"); disc(x, P.ink, 14, 10, 9); disc(x, hit ? "#ffffff" : P.drone, 14, 10, 8); disc(x, hit ? "#e8ffe0" : P.dark, 15, 12, 5); disc(x, P.ink, 14, 10, 3); box(x, P.eye, 13, 9, 3, 3); box(x, P.dark, 2, 9, 4, 3); box(x, P.dark, 23, 9, 4, 3); return c; };
  const drones = [drone(false), drone(true)];
  const boss = (hit) => {
    const c = canvas(130, 84), x = c.getContext("2d"), m = 65, n = 42;
    for (const s of [-1, 1]) { box(x, P.ink, m + s * 48 - 15, n - 12, 30, 40); box(x, hit ? "#8ad070" : P.dark, m + s * 48 - 13, n - 10, 26, 36); box(x, "#ff5a3a", m + s * 48 - 4, n + 22, 8, 9); }
    disc(x, P.ink, m, n, 41); disc(x, hit ? "#c8ffb0" : P.drone, m, n, 38); disc(x, P.dark, m + 3, n + 7, 28); disc(x, P.ink, m, n, 18); disc(x, "#fff", m, n, 14); box(x, P.ink, m - 26, n - 25, 24, 5); box(x, P.ink, m + 3, n - 25, 24, 5); return c;
  };
  const bosses = [boss(false), boss(true)], eye = canvas(15, 15); disc(eye.getContext("2d"), P.eye, 7, 7, 7);
  const ball = canvas(9, 9); { const x = ball.getContext("2d"); disc(x, P.ink, 4, 4, 4); disc(x, "#ff3a9a", 4, 4, 3); disc(x, "#fff", 4, 4, 1); }
  const blast = [["#ffffff", 7], ["#ffd23a", 11], ["#ff5a3a", 14]].map(([col, r]) => { const c = canvas(29, 29); disc(c.getContext("2d"), col, 14, 14, r); return c; });
  // the bullets: a new look at every gun level (none are pink, that is the enemy's colour)
  const LV = [null, { w: 5, h: 13, c: ["#0a5a8a", "#3af0ff", "#ffffff"] }, { w: 7, h: 18, c: ["#1a3aff", "#5ab8ff", "#ffffff"] }, { w: 9, h: 21, c: ["#c86a00", "#ffd23a", "#fffbe0"] }, { w: 11, h: 26, c: ["#d02a00", "#ff8a1a", "#fff6b0"] }, { w: 13, h: 34, c: ["#5a1aff", "#b48aff", "#ffffff"] }];
  LV.forEach((l, n) => { if (!l) return; l.im = [0, 1].map((flip) => { const c = canvas(l.w + 2, l.h), x = c.getContext("2d"), m = (l.w + 2) >> 1, r = l.w / 2; for (let y = 0; y < l.h; y++) { const p = y / l.h, w = y < r ? Math.sqrt(r * r - (r - y) ** 2) : r * (1 - ((y - r) / (l.h - r)) ** 1.5 * 0.85); if (n > 1 && p > 0.55 && (y + flip) % 3 === 0) continue; [1, 0.66, 0.3].forEach((k, i) => { const q = Math.round(w * k * (i ? 1 - p * 0.35 : 1)); if (q > 0 || !i) box(x, l.c[i], m - q, y, q * 2 + 1, 1); }); } return c; }); const h = canvas(33, 33); { const x = h.getContext("2d"), q = x.createRadialGradient(16.5, 16.5, 1, 16.5, 16.5, 16); q.addColorStop(0, l.c[1]); q.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = q; x.fillRect(0, 0, 33, 33); } l.glow = h; });
  const planet = (r, a, b) => { const c = canvas(r * 2 + 1, r * 2 + 1), x = c.getContext("2d"); disc(x, a, r, r, r); disc(x, b, Math.round(r * 0.75), Math.round(r * 0.75), Math.round(r * 0.6)); return c; };
  const planets = [[38, "#2a1060", "#3a1a78", 40], [26, "#4a1470", "#5e2088", 600], [18, "#1a2a70", "#2a4090", 230], [44, "#3a1060", "#4e1a78", 660], [14, "#7a2a6a", "#9a3a80", 380]].map(([r, a, b, x], i) => ({ c: planet(r, a, b), r: r * 3.4, x, i }));
  const sky = canvas(1, 34); { const x = sky.getContext("2d"), q = x.createLinearGradient(0, 0, 0, 34); ["#06041a", "#1a0a3a", "#3a0f5e", "#6a1a6e"].forEach((c, i) => q.addColorStop(i / 3, c)); x.fillStyle = q; x.fillRect(0, 0, 1, 34); }
  const stars = Array.from({ length: 110 }, () => [Math.random(), Math.random(), Math.random()]);

  // ---------- drones: each one follows a fixed path from the moment it appears
  const PATHS = [
    (f, a) => [340 + Math.sin(f.ph + f.q * 1.1 + a * 0.9) * 230, -40 - (f.q % 2) * 55 + a * f.v],
    (f, a) => [f.x + (f.q - (f.n - 1) / 2) * 88, -40 - Math.abs(f.q - (f.n - 1) / 2) * 50 + a * f.v],
    (f, a) => [340 + Math.sin(f.ph + a * 1.6 - f.q * 0.35) * 270, -40 - f.q * 58 + a * f.v],
    (f, a) => [f.side > 0 ? -50 - f.q * 80 + a * f.v * 1.7 : W + 50 + f.q * 80 - a * f.v * 1.7, 90 + (f.ph % 1) * 160 + a * 40 + Math.sin(a * 2 + f.q) * 24],
  ];
  function wave(i) {
    const s = STAGES[G.stage], n = 3 + Math.min(2, G.stage) + Math.floor(Math.random() * 2), kind = i % 4, base = { n, kind, v: s.v, ph: Math.random() * 6.28, x: 240 + Math.random() * 200, side: Math.random() < 0.5 ? 1 : -1 };
    for (let q = 0; q < n; q++) { const f = { ...base, q, a: 0, hp: s.hp, hit: 0 }; [f.px, f.py] = PATHS[kind](f, 0); G.foes.push(f); }
  }
  const shoot = (x, y, ang, v) => { if (G.balls.length < 40) G.balls.push({ x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v }); };
  const aim = (x, y) => Math.atan2(G.me.y - y, G.me.x - x);
  const boom = (x, y, s = 1, ring) => { G.booms.push({ x, y, s, k: 0, ring }); burst(x, y, ring || P.gold, 8); };
  const spark = (s, x, y) => { if (G.sparks.length < 24) G.sparks.push({ x, y, k: 0, lv: s.lv, r: Math.random() * 6 }); };
  const bossPos = () => { const b = G.boss, k = G.now - b.at, e = Math.min(1, k / 1.2), gone = Math.max(0, G.now - b.end); return [340 + Math.sin(k * 0.9) * 110, -170 + 350 * (1 - (1 - e) ** 3) + Math.sin(k * 2) * 8 - gone * 700]; };

  function everyBeat(i, down) {
    const s = STAGES[G.stage];
    if (G.boss && G.now > G.boss.at + 1 && G.now < G.boss.end) { const [x, y] = bossPos(); if (down) { const n = 11, o = Math.random(); for (let q = 0; q < n; q++) shoot(x, y + 60, (q + o) / n * Math.PI * 2, 175); } else if (i % 2) for (const o of G.boss.hp0 > 100 ? [-0.22, 0, 0.22] : [0]) shoot(x, y + 60, aim(x, y + 60) + o, 235); }
    else if (s.aim) { const c = G.foes.filter((f) => f.py > 20 && f.py < 480 && f.px > 20 && f.px < W - 20); for (let q = 0; q < s.aim && c.length; q++) { const f = c.splice(Math.floor(Math.random() * c.length), 1)[0]; shoot(f.px, f.py + 20, aim(f.px, f.py), 185 + G.stage * 14); } }
  }
  function fire() { const n = G.gun, m = G.me; for (let q = 0; q < n; q++) { const o = q - (n - 1) / 2; G.shots.push({ x: m.x + o * (20 + n), y: m.y - 56 + Math.abs(o) * 10, vx: o * 26, lv: n }); } G.flash = 1; }
  function crash() { boom(G.me.x, G.me.y, 2.2); G.gun = Math.max(1, G.gun - 1); G.wins = 0; A.die(0.9); }

  A.add({
    id: "hunnid-squadron", title: ["HUNNID", "SQUADRON"], ready: "catch the lyrics", faster: "more drones", stages: STAGES,
    lead: "Catch the lyrics. Shoot the drones.\nYour ship fires on the beat.", tip: "WINNING powers up your guns.", words: "LYRICS CAUGHT", foes: "DRONES SHOT",
    touch: "On mobile? Just swipe to fly the ship.", desk: "Arrow keys or WASD to fly. P to pause.\nOn mobile? Just swipe to fly.",
    fresh(s) { G = s; Object.assign(G, { me: { x: 340, y: 780, bank: 0, px: 340 }, foes: [], shots: [], balls: [], booms: [], sparks: [], rings: [], flash: 0, gun: 1, wins: 0, power: 0, big: null, hyper: 0, half: -1, beat: -1, bar: -1, boss: null, beaten: 0, now: 0, lane: 340 }); },
    line(n) { // the words of a line come down one after another, close enough together to catch them all
      BITES[n].forEach((t, i) => { const h = A.label(t).w / 2 + 14, d = 70 + Math.random() * 130; let x = G.lane + (Math.random() < 0.5 ? -d : d); if (x < h || x > W - h) x = 2 * G.lane - x; x = G.lane = Math.max(h, Math.min(W - h, x)); G.words.push({ line: n, i, t, x, y: -30 - i * 88, hw: h - 14, k: 0, gold: /^WINNING$/.test(t) }); });
    },
    age(dt) { const v = FALL; for (const w of G.words) w.y += v * dt; const n = G.words.length; G.words = G.words.filter((w) => w.y < BH + 30); if (n > G.words.length) A.lost(n - G.words.length); G.hyper = Math.max(0, G.hyper - dt * 0.9); if (G.big && (G.big.k += dt) > 1.1) G.big = null; for (const b of G.booms) b.k += dt; G.booms = G.booms.filter((b) => b.k < 0.36); for (const b of G.sparks) b.k += dt; G.sparks = G.sparks.filter((b) => b.k < 0.16); for (const b of G.rings) b.k += dt; G.rings = G.rings.filter((b) => b.k < 0.55); G.flash = Math.max(0, G.flash - dt * 9); },
    stage() {},
    place() { G.balls = []; G.foes = G.foes.filter((f) => f.py < 420); },
    gold() { // every second WINNING adds a gun, up to five
      G.power = 1; G.hyper = 1; G.balls = []; if (++G.wins % 2 === 0 && G.gun < MAXGUN) { G.gun++; G.rings.push({ k: 0, col: LV[G.gun].c[1] }); G.shake = calm ? 0 : 0.18; beep(110, 990, 0.45, 0.06, "sawtooth"); } G.big = { s: "x" + G.gun, k: 0 }; beep(220, 880, 0.3, 0.05);
    },
    drag(dx, dy) { if (G.freeze > 0) return; const m = G.me; m.x = Math.max(34, Math.min(W - 34, m.x + dx * 1.25)); m.y = Math.max(300, Math.min(BH - 60, m.y + dy * 1.25)); },
    tick(dt, t) {
      G.now = t; const m = G.me, K = A.keys, kx = (K.has(3) ? 1 : 0) - (K.has(1) ? 1 : 0), ky = (K.has(2) ? 1 : 0) - (K.has(0) ? 1 : 0), kl = kx && ky ? 0.75 : 1;
      m.x = Math.max(34, Math.min(W - 34, m.x + kx * 560 * kl * dt)); m.y = Math.max(300, Math.min(BH - 60, m.y + ky * 480 * kl * dt));
      const vx = (m.x - m.px) / dt; m.px = m.x; m.bank += (Math.max(-0.35, Math.min(0.35, vx / 1800)) - m.bank) * Math.min(1, dt * 12);
      // the song drives everything: guns on every half beat, drones on every downbeat
      const bi = A.last(D.beats, t), next = D.beats[bi + 1] ?? D.beats[bi] + 0.4, half = bi * 2 + (bi >= 0 && t > (D.beats[bi] + next) / 2 ? 1 : 0), bar = A.last(D.downbeats, t);
      if (half !== G.half) { G.half = half; fire(); }
      const b = BOSSES.find((q) => t >= q.at && t < q.end + 0.6); if (b && G.beaten !== b.at && G.boss?.at !== b.at) { G.boss = { ...b, hp0: b.hp, hit: 0 }; G.banner = ["WARNING", "big drone coming"]; G.bannerT = 1.1; beep(500, 250, 0.5, 0.05); }
      if (G.boss && t > G.boss.end + 0.5) G.boss = null;
      if (bar !== G.bar) { G.bar = bar; if (!G.boss && t < D.duration - 5) wave(bar); }
      if (bi !== G.beat) { G.beat = bi; everyBeat(bi, bar >= 0 && Math.abs(D.downbeats[bar] - D.beats[bi]) < 0.05); }
      for (const s of G.shots) { s.y -= 1050 * dt; s.x += s.vx * dt; } for (const s of G.balls) { s.x += s.vx * dt; s.y += s.vy * dt; }
      for (const f of G.foes) { f.a += dt; f.hit -= dt; [f.px, f.py] = PATHS[f.kind](f, f.a); }
      // hits
      for (const s of G.shots) {
        for (const f of G.foes) if (!s.done && f.hp > 0 && Math.abs(s.x - f.px) < 38 && Math.abs(s.y - f.py) < 34) { s.done = 1; f.hit = 0.07; spark(s, s.x, f.py + 14); if (--f.hp <= 0) { G.opps++; const pts = 50 * Math.min(5, 1 + Math.floor(G.streak / 6)); G.score += pts; boom(f.px, f.py, 0.85 + s.lv * 0.22, LV[s.lv].c[1]); if (s.lv > 3 && !calm) G.shake = Math.max(G.shake, 0.09); pop("+" + pts, f.px, f.py - 24, "#7af0a0", 14); beep(290 - s.lv * 30, 60 - s.lv * 5, 0.11 + s.lv * 0.03, 0.022 + s.lv * 0.004, "sawtooth"); } }
        if (!s.done && G.boss && t < G.boss.end) { const [x, y] = bossPos(); if (Math.hypot(s.x - x, s.y - y) < 122) { s.done = 1; G.boss.hit = 0.06; spark(s, s.x, s.y); G.score += 10; if (--G.boss.hp <= 0) { for (let i = 0; i < 7; i++) boom(x + Math.cos(i * 2.4) * i * 24, y + Math.sin(i * 2.4) * i * 16, 2.4); G.score += 5000; G.opps++; pop("+5000", x, y, P.gold, 34); G.beaten = G.boss.at; G.boss = null; G.balls = []; G.shake = calm ? 0 : 0.4; beep(300, 40, 0.8, 0.09, "sawtooth"); } } }
      }
      if (G.boss) G.boss.hit -= dt;
      G.shots = G.shots.filter((s) => !s.done && s.y > -20); G.foes = G.foes.filter((f) => f.hp > 0 && f.py < BH + 50 && !(f.kind === 3 && (f.side > 0 ? f.px > W + 60 : f.px < -60))); G.balls = G.balls.filter((s) => s.y > -20 && s.y < BH + 20 && s.x > -20 && s.x < W + 20);
      for (const w of G.words) if (Math.abs(w.x - m.x) < w.hw + 30 && Math.abs(w.y - m.y) < 58) { w.done = 1; A.bite(w, w.x, w.y); } G.words = G.words.filter((w) => !w.done);
      if (G.safe <= 0) {
        const f = G.foes.find((q) => Math.hypot(q.px - m.x, q.py - m.y) < 42), s = G.balls.find((q) => Math.hypot(q.x - m.x, q.y - m.y) < 23), [x, y] = G.boss ? bossPos() : [0, -999];
        if (f) { f.hp = 0; boom(f.px, f.py); } if (f || s || Math.hypot(m.x - x, m.y - y) < 140) crash();
      }
    },
    line1: (ci) => ["#ff3a9a", "#ffd23a", "#3af0ff", "#7ae06a"][ci],
    board(t, pulse) {
      const m = G.me, hy = calm ? 0 : G.hyper; g.imageSmoothingEnabled = false; g.drawImage(sky, 0, 0, W, BH);
      for (const p of planets) { const y = ((p.i * 330 + t * (30 + p.i * 7)) % 1500) - 300; g.drawImage(p.c, p.x - p.r, y, p.r * 2, p.r * 2); }
      for (const [a, b, c] of stars) { g.fillStyle = c > 0.7 ? "#fff" : hy > 0.2 ? "#7af0ff" : "#8a7ad0"; g.fillRect(a * W, (b * BH + t * (90 + c * 520)) % BH, 3, 4 + c * 14 + hy * 110 * c); }
      if (G.boss) { const [x, y] = bossPos(), h = G.boss.hit > 0; g.drawImage(bosses[h ? 1 : 0], x - 65 * 3, y - 42 * 3, 390, 252); g.drawImage(eye, x - 22 + Math.max(-14, Math.min(14, (m.x - x) * 0.05)), y - 8, 45, 45); g.fillStyle = P.ink; g.fillRect(188, 14, 304, 16); g.fillStyle = "#ff3a5a"; g.fillRect(190, 16, 300 * Math.max(0, G.boss.hp / G.boss.hp0), 12); }
      for (const f of G.foes) g.drawImage(drones[f.hit > 0 ? 1 : 0], f.px - 14.5 * U, f.py - 10.5 * U, 29 * U, 21 * U);
      g.globalCompositeOperation = "lighter"; for (const s of G.shots) if (s.lv > 1) { const z = 26 + s.lv * 15; g.globalAlpha = 0.16 + s.lv * 0.055; g.drawImage(LV[s.lv].glow, s.x - z / 2, s.y - z * 0.6, z, z * 1.5); } g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
      for (const s of G.shots) { const l = LV[s.lv], im = l.im[Math.floor(G.time * 24) % 2], z = 2.6; g.save(); g.translate(s.x, s.y); g.rotate(s.vx / 1050); g.drawImage(im, -im.width * z / 2, -20, im.width * z, im.height * z); g.restore(); }
      for (const b of G.sparks) { const e = b.k / 0.16, c = LV[b.lv].c, n = 4 + b.lv, r = (8 + e * 16) * (0.7 + b.lv * 0.22), z = Math.max(3, (3 + b.lv * 1.6) * (1 - e * 0.6)); g.fillStyle = c[2]; const q = z * 2.2 * (1 - e); g.fillRect(b.x - q / 2, b.y - q / 2, q, q); g.fillStyle = c[1]; for (let i = 0; i < n; i++) { const a = b.r + i / n * 6.283; g.fillRect(b.x + Math.cos(a) * r - z / 2, b.y + Math.sin(a) * r - z / 2, z, z); } }
      for (const w of G.words) A.drawWord(w, w.x, w.y - pulse * 3);
      if (!(G.freeze > 0) && !(G.safe > 0 && G.time > 2.1 && Math.floor(G.time * 10) % 2)) {
        const fl = (Math.floor(G.time * 20) % 2 ? 34 : 22) + hy * 60; g.save(); g.translate(m.x, m.y + pulse * 4); g.rotate(m.bank); g.fillStyle = "#ff8a2a"; g.fillRect(-13, 50, 26, fl); g.fillStyle = "#fff6b0"; g.fillRect(-6, 50, 12, fl * 0.6); g.drawImage(ship, -36, -55, 72, 110); if (G.flash > 0) { const l = LV[G.gun], z = (34 + G.gun * 16) * (0.6 + G.flash * 0.4); g.globalAlpha = G.flash * 0.85; g.globalCompositeOperation = "lighter"; g.drawImage(l.glow, -z / 2, -60 - z / 2, z, z); } g.restore();
      }
      for (const s of G.balls) g.drawImage(ball, s.x - 13, s.y - 13, 26, 26);
      for (const b of G.booms) { const e = b.k / 0.36, i = Math.min(2, Math.floor(e * 3)), z = (50 + e * 60) * b.s; g.globalAlpha = 1 - e * 0.5; g.drawImage(blast[i], b.x - z / 2, b.y - z / 2, z, z); if (b.ring && b.s > 1.2) { g.strokeStyle = b.ring; g.lineWidth = 6 * (1 - e) + 1; g.beginPath(); g.arc(b.x, b.y, 18 + e * 46 * b.s, 0, 7); g.stroke(); } } g.globalAlpha = 1;
      for (const b of G.rings) { const e = b.k / 0.55; g.globalAlpha = 1 - e; g.strokeStyle = b.col; g.lineWidth = 16 * (1 - e) + 2; g.beginPath(); g.arc(m.x, m.y, 40 + e * 420, 0, 7); g.stroke(); } g.globalAlpha = 1;
      A.text("PWR LV" + G.gun, 12, BH - 18, 15 * A.S, LV[G.gun].c[1], "left", "#0c0618");
      if (G.big) { const k = G.big.k; g.globalAlpha = Math.min(1, (1.1 - k) / 0.3) * 0.9; g.save(); g.translate(W / 2, 330); const z = 1 + 1.2 * Math.exp(-k * 12); g.scale(z, z); A.text(G.big.s, 0, 0, 110, "#ffe66a", "center", "#ff3a9a"); g.restore(); g.globalAlpha = 1; }
    },
    hero(c, ts) { const b = Math.sin(ts / 300) * 5; c.drawImage(pilot, 0, 0, pilot.width, 118, 6, 62, 122, 122 * 118 / pilot.width); c.fillStyle = "#ff8a2a"; c.fillRect(165, 196 + b, 24, Math.floor(ts / 60) % 2 ? 36 : 24); c.fillStyle = "#fff6b0"; c.fillRect(171, 196 + b, 12, 16); c.drawImage(ship, 132, 60 + b, 90, 138); },
    cardBg(x) { x.imageSmoothingEnabled = false; x.globalAlpha = 0.55; x.drawImage(sky, 0, 0, 1080, 1920); for (const [a, b, c] of stars) { x.fillStyle = "#8a7ad0"; x.fillRect(a * 1080, b * 1920, 5, 6 + c * 20); } x.imageSmoothingEnabled = true; },
  });
})();
