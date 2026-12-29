// LYRIC MUNCH: maze game from game 5 of the video. Every lyric line drops its words into the maze as it is sung.
(() => {
  "use strict";
  const A = window.ARC, { D, W, BH, BITES, canvas, sheet, tint, rimmed, beep, pop, burst, g } = A, T = 40, COLS = 17, ROWS = 23, SPEED = 5.6, WORD_LIFE = 5.5, POWER = 4.5;
  const DIR = [[0, -1], [-1, 0], [0, 1], [1, 0]], opp = (d) => (d + 2) % 4, cx = (x) => x * T + 20;
  const COLORS = [["#2a4aff", "#8aa0ff"], ["#ff2ad0", "#ff9aee"], ["#20c8ff", "#b0f8ff"], ["#ffb020", "#fff0a0"]];
  const MAZES = [
    "#################|#...#.......#...#|#.#.#.#####.#.#.#|#.#.....#.....#.#|#.#.###.#.###.#.#|#.#.#.......#.#.#|#.#.#.#.#.#.#.#.#|#.#.#.......#.#.#|#.#.#.#.#.#.#.#.#|#.....#...#.....#|#.#.#.#.#.#.#.#.#|..#.#...#...#.#..|#.#.###.#.###.#.#|#.#.#.......#.#.#|#.#.#.#.#.#.#.#.#|#...............#|#######.#.#######|#.......#.......#|#.#.###.#.###.#.#|#.....#.#.#.....#|#.###.#.#.#.###.#|#.....#...#.....#|#################",
    "#################|#.....#...#.....#|#.#.#.#.#.#.#.#.#|#.#...........#.#|#.#.###.#.###.#.#|#...#...#...#...#|#####.#.#.#.#####|#.....#...#.....#|#.#####.#.#####.#|#.......#.......#|#.###.#####.###.#|........#........|#.#####.#.#####.#|#.......#.......#|#.#.#########.#.#|#...#.......#...#|###.#.#.#.#.#.###|#.......#.......#|#.#.#########.#.#|#...............#|#.#.#.#.#.#.#.#.#|#.....#...#.....#|#################",
    "#################|#...............#|#.#############.#|#...............#|###.#.#####.#.###|#...#.......#...#|#.#####.#.#####.#|#.#...........#.#|#.#.#.#.#.#.#.#.#|#...#.......#...#|#.#####.#.#####.#|........#........|#.#.#.#####.#.#.#|#.......#.......#|#.#.#.#.#.#.#.#.#|#.#.#.......#.#.#|#.#.###.#.###.#.#|#...#.......#...#|###.#.#####.#.###|#...#...#...#...#|#.#.#.#.#.#.#.#.#|#...#...#...#...#|#################",
  ].map((m) => m.split("|"));
  // stages change where the games change in the video
  const STAGES = [
    { at: 0, name: "STAGE 1", opps: 2, v: 3.5 }, { at: 27.678, name: "STAGE 2", opps: 3, v: 3.8 },
    { at: 66.084, name: "STAGE 3", opps: 3, v: 4.1, life: 1 }, { at: 91.672, name: "STAGE 4", opps: 4, v: 4.3 },
    { at: 117.284, name: "FINAL STAGE", opps: 4, v: 4.5, life: 1 },
  ];
  const run = sheet("chibi_run_56").map(rimmed), hurt = sheet("chibi_hurt_56").map(rimmed);
  let G = null, gob = [], gobBlue = [], gobPale = [], walls = [];
  const open = (x, y) => { if (y < 0 || y >= ROWS) return false; return G.map[y][(x + COLS) % COLS] !== "#"; };
  const nearest = (cx, cy) => { let b = null, bd = 1e9; for (let y = 1; y < ROWS - 1; y++) for (let x = 1; x < COLS - 1; x++) if (open(x, y)) { const d = Math.hypot(x - cx, y - cy); if (d < bd) { bd = d; b = [x, y]; } } return b; };
  const pos = (e) => [e.x + DIR[e.d][0] * e.p, e.y + DIR[e.d][1] * e.p];
  const dist = (a, b) => { const p = pos(a), q = pos(b); return Math.hypot(p[0] - q[0], p[1] - q[1]); };

  function loadMaze() {
    G.map = MAZES[G.level % MAZES.length]; G.words = []; G.head = null; G.dots = new Map();
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (open(x, y)) G.dots.set(y * COLS + x, 1);
    for (const [x, y] of [[1, 3], [15, 3], [1, 19], [15, 19]]) if (open(x, y)) G.dots.set(y * COLS + x, 2);
    place(); paintMaze();
  }
  function place() {
    const [x, y] = nearest(8, 17); G.me = { x, y, d: 3, p: 0, moving: false, left: false }; G.want = 3; G.dots.delete(y * COLS + x);
    G.foes = []; for (let i = 0; i < STAGES[G.stage].opps; i++) addFoe(i);
  }
  function addFoe(i) { const [x, y] = nearest(8, 9 - (i % 2) * 2); G.foes.push({ i, x, y, d: i % 2 ? 1 : 3, p: 0, wait: 0.6 + i * 1.3, scared: false }); }

  // ---------- movement
  const step = (e) => { e.x = (e.x + DIR[e.d][0] + COLS) % COLS; e.y += DIR[e.d][1]; e.p = 0; };
  const can = (e, d) => open(e.x + DIR[d][0], e.y + DIR[d][1]);
  function moveMe(dist) {
    const m = G.me;
    if (m.p > 0 && G.want === opp(m.d)) { const p = m.p; step(m); m.d = G.want; m.p = 1 - p; }
    while (dist > 0) {
      if (m.p === 0) { if (can(m, G.want)) m.d = G.want; else if (!can(m, m.d)) { m.moving = false; return; } }
      m.moving = true; if (m.d === 1) m.left = true; if (m.d === 3) m.left = false;
      const q = Math.min(dist, 1 - m.p); m.p += q; dist -= q; if (m.p > 0.9999) { step(m); chew(); }
    }
  }
  function goal(f) {
    const m = G.me, far = Math.hypot(f.x - m.x, f.y - m.y);
    if (G.time % 21 > 17) return [[1, 1], [15, 1], [1, 21], [15, 21]][f.i]; // the opps back off for a moment
    if (f.i === 1) return [m.x + DIR[m.d][0] * 4, m.y + DIR[m.d][1] * 4];
    if (f.i === 2 && far < 5) return [15, 21];
    if (f.i === 3) return [m.x - DIR[m.d][0] * 3, m.y - DIR[m.d][1] * 3];
    return [m.x, m.y];
  }
  function moveFoe(f, dt) {
    if (f.wait > 0) { f.wait -= dt; return; }
    let dist = dt * (f.scared ? 2.6 : STAGES[G.stage].v);
    while (dist > 0) {
      if (f.p === 0) {
        const c = [0, 1, 2, 3].filter((d) => d !== opp(f.d) && can(f, d)); if (!c.length) c.push(opp(f.d));
        if (f.scared) f.d = c[Math.floor(Math.random() * c.length)];
        else { const g = goal(f), s = (d) => Math.hypot(f.x + DIR[d][0] - g[0], f.y + DIR[d][1] - g[1]); f.d = c.reduce((a, b) => (s(b) < s(a) ? b : a)); }
      }
      const q = Math.min(dist, 1 - f.p); f.p += q; dist -= q; if (f.p > 0.9999) step(f);
    }
  }

  // ---------- eating
  function powerUp() { G.power = Math.max(G.power, POWER); G.chain = 0; for (const f of G.foes) if (!f.scared && !(f.wait > 0)) { f.scared = true; if (f.p > 0) { const p = f.p; step(f); f.d = opp(f.d); f.p = 1 - p; } } beep(220, 880, 0.3, 0.05); }
  function chew() {
    const m = G.me, k = m.y * COLS + m.x, dot = G.dots.get(k);
    if (dot) { G.dots.delete(k); G.score += dot === 2 ? 50 : 10; if (dot === 2) powerUp(); else beep(G.dots.size % 2 ? 300 : 380, 200, 0.04, 0.018); }
    if (!G.dots.size) { G.score += 5000; G.level++; G.banner = ["MAZE CLEAR", "+5000"]; G.bannerT = 1.6; G.safe = 2.5; G.power = 0; loadMaze(); beep(440, 1320, 0.5); }
  }

  // ---------- lyrics drop into the maze as a trail, so a good run can follow the song
  const span = (t) => (/[\u1000-\u109f]/.test(t) ? t.length * 0.3 : t.length * (t.length > 12 ? 0.35 : 0.43)) * A.S + 0.4; // label width in tiles
  function dropLine(n) {
    const m = G.me, busy = new Set(G.words.map((w) => w.y * COLS + w.x));
    let h = G.head; const last = G.words[G.words.length - 1];
    if (!h || !last || Math.hypot(h.x - m.x, h.y - m.y) > 9) h = { x: m.x, y: m.y, d: m.d };
    BITES[n].forEach((t, i) => {
      let best = null, bs = -1e9;
      for (let tr = 0; tr < 30; tr++) { // walk 3 to 4 steps on; keep the roomiest spot
        let { x, y, d } = h; const len = 3 + (tr % 2);
        for (let s = 0; s < len; s++) { const c = [0, 1, 2, 3].filter((q) => q !== opp(d) && open(x + DIR[q][0], y + DIR[q][1])); d = c.length ? c[Math.floor(Math.random() * c.length)] : opp(d); x = (x + DIR[d][0] + COLS) % COLS; y += DIR[d][1]; }
        if (x < 1 || x > 15) continue;
        let sc = Math.random(); if (busy.has(y * COLS + x)) sc -= 50;
        for (const w of G.words) if (w.y === y && Math.abs(w.x - x) < (span(w.t) + span(t)) / 2 + 0.2) sc -= 12; else if (Math.abs(w.y - y) < 2 && Math.abs(w.x - x) < 2) sc -= 2;
        for (const f of G.foes) if (Math.hypot(f.x - x, f.y - y) < 3) sc -= 4;
        sc += Math.min(4, Math.hypot(x - m.x, y - m.y)); if (sc > bs) { bs = sc; best = { x, y, d }; }
      }
      if (!best) best = h; h = best; busy.add(best.y * COLS + best.x);
      G.words.push({ line: n, i, t, x: best.x, y: best.y, k: -i * 0.12, gold: /^WINNING$/.test(t) });
    });
    G.head = h;
  }

  // ---------- drawing
  function paintMaze() {
    const K = A.K;
    walls = COLORS.map(([a, b]) => {
      const c = canvas(Math.ceil(W * K), Math.ceil(BH * K)), x = c.getContext("2d"); x.scale(K, K); x.fillStyle = "#0b0826"; x.fillRect(0, 0, W, BH); x.lineCap = x.lineJoin = "round"; x.beginPath();
      for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) if (open(q, r)) { const X = q * T + 20, Y = r * T + 20; if (q + 1 < COLS && open(q + 1, r)) { x.moveTo(X, Y); x.lineTo(X + T, Y); } if (r + 1 < ROWS && open(q, r + 1)) { x.moveTo(X, Y); x.lineTo(X, Y + T); } if (q === 0) { x.moveTo(X, Y); x.lineTo(-T, Y); } if (q === COLS - 1) { x.moveTo(X, Y); x.lineTo(W + T, Y); } }
      x.shadowColor = a; x.shadowBlur = 12 * K; x.strokeStyle = a; x.lineWidth = 46; x.stroke(); x.shadowBlur = 0; x.strokeStyle = b; x.lineWidth = 42; x.stroke(); x.strokeStyle = a; x.lineWidth = 40; x.stroke(); x.strokeStyle = "#000"; x.lineWidth = 37; x.stroke();
      return c;
    });
  }

  A.add({
    id: "lyric-munch", title: ["LYRIC", "MUNCH"], ready: "eat the lyrics", faster: "the opps speed up", stages: STAGES,
    lead: "Eat the lyrics before they fade.\nKeep away from the opps.", tip: "WINNING turns the opps blue. Eat them.", words: "LYRICS EATEN", foes: "OPPS EATEN",
    touch: "On mobile? Just swipe anywhere to move.", desk: "Arrow keys or WASD to move. P to pause.\nOn mobile? Just swipe to move.",
    test: { open: (x, y) => open(x, y), pos, DIR },
    async load() {
      const im = (await Promise.all(D.goblin.idle.map(A.loadImg))).map((i) => { const c = canvas(Math.round(i.width / 2), Math.round(i.height / 2)); c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); return c; });
      gob = im; gobBlue = im.map((i) => tint(i, "#2a3aff", 0.72)); gobPale = im.map((i) => tint(i, "#f4f4ff", 0.75));
    },
    fresh(s) { G = s; Object.assign(G, { level: 0, power: 0, chain: 0, head: null, want: 3, foes: [] }); loadMaze(); },
    line: dropLine, place, gold: powerUp, resize: paintMaze, steer(d) { G.want = d; },
    stage() { while (G.foes.length < STAGES[G.stage].opps) addFoe(G.foes.length); },
    age(dt) { for (const w of G.words) w.k += dt; const gone = G.words.filter((w) => w.k > WORD_LIFE); if (gone.length) { G.words = G.words.filter((w) => w.k <= WORD_LIFE); A.lost(gone.length); } },
    tick(dt) {
      if (G.power > 0) { G.power -= dt; if (G.power <= 0) for (const f of G.foes) f.scared = false; }
      moveMe(SPEED * dt); for (const f of G.foes) moveFoe(f, dt);
      const [mx, my] = pos(G.me);
      for (const w of G.words) if (w.k > 0 && Math.hypot(w.x - mx, w.y - my) < 0.75) { w.done = 1; A.bite(w, cx(w.x), cx(w.y)); } G.words = G.words.filter((w) => !w.done);
      for (const f of G.foes) if (!(f.wait > 0) && dist(f, G.me) < 0.7) {
        if (f.scared) { G.opps++; const pts = 200 * 2 ** Math.min(3, G.chain++); G.score += pts; pop("+" + pts, cx(mx), my * T, "#3af0ff", 22); burst(cx(mx), cx(my), "#6a7aff", 16); beep(200, 1200, 0.25); const [x, y] = nearest(8, 9); Object.assign(f, { x, y, p: 0, scared: false, wait: 3 }); }
        else if (G.safe <= 0) { G.power = 0; A.die(1.1); break; }
      }
    },
    line1: (ci) => COLORS[ci][0],
    board(t, pulse, ci) {
      g.drawImage(walls[ci], 0, 0, W, BH);
      g.fillStyle = "#ffb8a0"; for (const [k, v] of G.dots) { const x = k % COLS * T + 20, y = Math.floor(k / COLS) * T + 20; if (v === 1) g.fillRect(x - 3, y - 3, 6, 6); else { g.beginPath(); g.arc(x, y, 10 + pulse * 4, 0, 7); g.fill(); } }
      for (const w of G.words) if (w.k > 0) { const left = WORD_LIFE - w.k; if (left < 1.5 && Math.floor(left * 8) % 2) continue; A.drawWord(w, cx(w.x), cx(w.y) - pulse * 3, Math.min(1, w.k * 8)); }
      const tail = G.power > 0 && G.power < 1.3 && Math.floor(G.power * 6) % 2;
      for (const f of G.foes) { const [x, y] = pos(f), set = f.scared ? (tail ? gobPale : gobBlue) : gob; g.globalAlpha = f.wait > 0 ? 0.45 : 1; A.spr(set[Math.floor(G.time * 7 + f.i) % set.length], cx(x), y * T + 44, 54, f.d === 1); } g.globalAlpha = 1;
      const m = G.me, [px, py] = pos(m); // Flipper
      if (G.freeze > 0) { const im = hurt[G.freeze > 0.75 ? 0 : 1]; A.spr(im, cx(px), py * T + 42, im.height * 1.12, m.left); } // falls once, then stays down
      else if (!(G.safe > 0 && Math.floor(G.time * 10) % 2)) A.spr(run[m.moving ? Math.floor(G.time * 12) % run.length : 0], cx(px), py * T + 45, 56, m.left);
      if (G.power > 0) { g.strokeStyle = "rgba(255,210,58,.8)"; g.lineWidth = 4; g.beginPath(); g.arc(cx(px), py * T + 18, 34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, G.power / POWER)); g.stroke(); }
    },
    hero(c, ts) { const im = A.win[Math.floor(ts / 180) % A.win.length], h = 260, w = im.width * h / im.height; c.drawImage(im, (230 - w) / 2, 270 - h, w, h); },
    cardBg(x) { x.globalAlpha = 0.12; x.drawImage(walls[0], -170, 0, 1420, 1920); },
  });
})();
