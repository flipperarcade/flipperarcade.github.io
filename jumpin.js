// KEEP JUMPIN': tower climb from game 1 of the video. Flipper bounces by himself; steer him from platform to platform
// and through the lyrics. Four handheld greens, and WINNING lets the colour in and sends him flying.
(() => {
  "use strict";
  const A = window.ARC, { D, W, BH, BITES, canvas, beep, pop, g, calm } = A, U = W / 180, GRAV = 3000, JUMP = 1200, HIGH = 1750, FLOOR = 760, L = 114, R = W - 114, LIFE = 6.5;
  const GREEN = ["#122a1c", "#2e5c34", "#7ea644", "#cde38f"], WINPAL = [["#160a34", "#3c5cd8", "#ff70a8", "#ffec96"], ["#160a34", "#8a3cd0", "#4adcf0", "#ffec96"], ["#160a34", "#1c9a80", "#ffb43c", "#fff0b0"], ["#160a34", "#d85a20", "#78e878", "#ffec96"]];
  const STAGES = [
    { at: 0, name: "STAGE 1", gap: 118, blocks: 4, move: 0, foe: 0, spike: 0, crack: 0, rise: 25 }, { at: 27.678, name: "STAGE 2", gap: 126, blocks: 4, move: 0.15, foe: 0.12, spike: 0.12, crack: 0.12, rise: 35 },
    { at: 66.084, name: "STAGE 3", gap: 132, blocks: 4, move: 0.25, foe: 0.16, spike: 0.18, crack: 0.2, rise: 42, life: 1 }, { at: 91.672, name: "STAGE 4", gap: 138, blocks: 3, move: 0.28, foe: 0.2, spike: 0.18, crack: 0.22, rise: 46, life: 1 },
    { at: 117.284, name: "FINAL STAGE", gap: 142, blocks: 3, move: 0.32, foe: 0.22, spike: 0.2, crack: 0.24, rise: 50, life: 1 },
  ];
  let G = null;
  const Y = (h) => FLOOR - (h - G.cam); // height above the ground to screen

  // ---------- art, once in green and once for each winning colour set
  const box = (x, col, a, b, w, h) => { x.fillStyle = col; x.fillRect(a, b, w, h); }, make = (w, h, fn) => { const c = canvas(w, h); fn(c.getContext("2d")); return c; };
  const lum = (h) => parseInt(h.slice(1, 3), 16) * 0.3 + parseInt(h.slice(3, 5), 16) * 0.59 + parseInt(h.slice(5, 7), 16) * 0.11;
  const inGreen = Object.fromEntries(D.sheets.chibi_pal.map((c, i) => { const l = lum(c); return ["ABCDEFGHIJKLMNOPQRSTUVWXYZ"[i], GREEN[l < 34 ? 0 : l < 70 ? 1 : l < 150 ? 2 : 3]]; }));
  const edge = (src) => { // light arms and shoes would melt into the light sky: one even pixel of mid green beside them
    const w = src.width + 2, h = src.height + 2, c = canvas(w, h), x = c.getContext("2d"); x.drawImage(src, 1, 1); const id = x.getImageData(0, 0, w, h), d = id.data, put = [];
    const light = (a, b) => { if (a < 0 || b < 0 || a >= w || b >= h) return false; const p = (b * w + a) * 4; return d[p + 3] > 127 && d[p + 1] > 130; };
    for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) { const p = (b * w + a) * 4; if (d[p + 3] < 128 && (light(a - 1, b) || light(a + 1, b) || light(a, b - 1) || light(a, b + 1))) put.push(p); }
    for (const p of put) { d[p] = 46; d[p + 1] = 92; d[p + 2] = 52; d[p + 3] = 255; } x.putImageData(id, 0, 0); return c;
  };
  const green = (k) => D.sheets[k].map((r) => edge(A.grid(r, inGreen))), SP = { jump: green("chibi_jump_88"), hurt: green("chibi_hurt_88"), hit: green("chibi_hit_88"), idle: green("chibi_idle_88") }, colour = A.sheet("chibi_jump_88");
  const disc = (x, col, cx, cy, r) => { x.fillStyle = col; for (let d = -r; d <= r; d++) { const w = Math.round(Math.sqrt(r * r - d * d)); x.fillRect(cx - w, cy + d, w * 2 + 1, 1); } };
  const paint = ([D0, D1, D2, D3]) => ({
    pal: [D0, D1, D2, D3],
    cloud: make(42, 22, (x) => { disc(x, D2, 8, 13, 7); disc(x, D2, 20, 10, 10); disc(x, D2, 33, 13, 7); box(x, D2, 8, 13, 25, 8); }),
    tower: [30, 38].map((tw) => make(tw, 300, (x) => { box(x, D2, 0, 0, tw, 300); for (let j = 0; j < 10; j++) { box(x, D3, 6, j * 30 + 4, 6, 10); box(x, D3, tw - 13, j * 30 + 16, 6, 10); } })),
    wall: make(15, 272, (x) => { for (let j = 0; j < 34; j++) { const y = j * 8, o = j % 2; box(x, D1, 0, y, 14, 8); box(x, D0, 0, y, 14, 1); for (let q = 0; q < 2; q++) box(x, D0, q * 12 + o * 6, y, 1, 8); box(x, D2, 2 + o * 6, y + 2, 3, 1); } box(x, D0, 14, 0, 1, 272); }),
    ground: make(180, 60, (x) => { box(x, D1, 0, 0, 180, 60); box(x, D0, 0, 0, 180, 1); for (let q = 0; q < 20; q++) box(x, D2, q * 9 + 2, 3, 4, 2); }),
    plat: [false, true].map((crack) => [0, 1, 2, 3, 4].map((n) => (n ? make(n * 8, 8, (x) => { for (let q = 0; q < n; q++) { const b = q * 8; box(x, D0, b, 0, 8, 8); box(x, D1, b + 1, 1, 6, 6); box(x, D2, b + 1, 1, 6, 1); if (crack) { box(x, D3, b + 3, 1, 1, 4); box(x, D3, b + 4, 4, 2, 1); box(x, D0, b + 1, 5, 2, 2); } } }) : null))),
    spike: make(8, 9, (x) => { box(x, D0, 3, 0, 1, 9); box(x, D0, 2, 3, 3, 6); box(x, D0, 1, 6, 5, 3); }),
    grumble: A.scale2x(A.grid(["..KKKKKKKKKK....", ".KMMMMMMMMMMK...", "KMMMMMMMMMMMMK..", "KMKKMMMMMKKMMK..", "KMMKKMMMKKMMMK..", "KMWKMMMMMKWMMK..", "KMMMMMMMMMMMMK..", "KMMMKKKKKMMMMK..", "KMMKMMMMMKMMMK..", "KMMMMMMMMMMMMK..", ".KMMMMMMMMMMK...", "..KKK....KKK...."], { K: D0, M: D1, W: D3 })),
  });
  const art = paint(GREEN), winArt = WINPAL.map(paint);

  // ---------- the tower: a main path that can always be climbed, plus spiked blocks beside it
  function build(to) {
    while (G.top < to) {
      const s = STAGES[G.stage], first = G.count < 6, h = G.top + s.gap * (0.85 + Math.random() * 0.35), half = s.blocks * 4 * U; let x;
      do x = L + half - 60 + Math.random() * (R - L - half * 2 + 120); while (Math.abs(x - G.lastX) < 70 || Math.abs(x - G.lastX) > 330);
      const p = { h, x, x0: x, n: s.blocks, half, main: true, id: G.count++ }, r = Math.random();
      if (!first) { if (r < s.move) { p.move = 40 + Math.random() * 45; p.ph = Math.random() * 6; p.x0 = Math.max(L + p.move, Math.min(R - p.move, x)); } else if (r < s.move + s.crack) p.crack = true; else if (r < s.move + s.crack + s.foe && G.count > G.foeAt + 3) { p.foe = { x: 0, d: 1 }; G.foeAt = G.count; } }
      G.plats.push(p);
      if (!first && Math.random() < s.spike) { const sx = x < W / 2 ? R - 20 - Math.random() * 60 : L + 20 + Math.random() * 60; if (Math.abs(sx - x) > 190) G.plats.push({ h: h + 20, x: sx, x0: sx, n: 2, half: 8 * U, spike: true }); }
      G.top = h; G.lastX = p.x0;
    }
  }
  const slotFree = (h, x) => !G.words.some((w) => Math.abs(w.h - h) < 42 && Math.abs(w.x - x) < 200);
  const steerTo = (x) => { const m = G.me; if (Math.abs(x - m.x) > 1) m.left = x < m.x; m.x = Math.max(84, Math.min(W - 84, x)); };
  function fall(freeze, how) { G.how = how; G.power = 0; A.die(freeze); }
  const bounce = (v) => { G.me.v = v; G.me.sq = 1; for (const s of [-1, 1]) G.dust.push({ x: G.me.x, h: G.me.h, s, k: 0 }); };

  A.add({
    id: "keep-jumpin", title: ["KEEP", "JUMPIN'"], ready: "climb with the lyrics", faster: "watch your step", stages: STAGES,
    lead: "Flipper jumps by himself.\nLand on the blocks. Grab the lyrics.", tip: "WINNING sends you flying.", words: "LYRICS GRABBED", foes: "HEIGHT",
    touch: "On mobile? Just swipe left and right to steer.", desk: "Left and right arrows or A and D. P to pause.\nOn mobile? Just swipe to steer.",
    fresh(s) {
      G = s; Object.assign(G, { me: { x: 340, h: 0, v: JUMP, vx: 0, left: false, sq: 0 }, cam: 0, max: 0, plats: [], top: 0, count: 0, lastX: 340, foeAt: 0, dust: [], bitsH: [], power: 0, chunks: [], how: "", bar: 0 });
      build(1200);
    },
    line(n) { // each word waits at the next free spot on the way up
      const m = G.me, main = G.plats.filter((p) => p.main && !p.gone && p.h > m.h + 20).sort((a, b) => a.h - b.h), slots = [];
      main.forEach((p, i) => { slots.push({ p, h: p.h + 66, x: p.x }); const q = main[i + 1]; if (q) slots.push({ h: (p.h + q.h) / 2 + 66, x: (p.x + q.x) / 2 }); });
      const far = G.cam + FLOOR - 40; let k = 0;
      BITES[n].forEach((t, i) => {
        while (k < slots.length - 1 && !slotFree(slots[k].h, slots[k].x)) k++;
        let s = slots[k++] || { h: m.h + 200 + i * 60, x: 340 }; if (s.h > far + 260) s = { h: m.h + 150 + i * 50, x: L + Math.random() * (R - L) };
        G.words.push({ line: n, i, t, h: s.h, x: s.x, p: s.p, hw: A.label(t).w / 2, k: -i * 0.12, gold: /^WINNING$/.test(t) });
      });
    },
    age(dt) {
      for (const w of G.words) { w.k += dt; if (w.p) w.x = w.p.x; } const n = G.words.length; G.words = G.words.filter((w) => w.k < LIFE && w.h > G.cam - 190); if (n > G.words.length) A.lost(n - G.words.length);
      for (const d of G.dust) d.k += dt; G.dust = G.dust.filter((d) => d.k < 0.22); for (const c of G.chunks) { c.k += dt; c.h += c.v * dt; c.v -= 1800 * dt; } G.chunks = G.chunks.filter((c) => c.k < 1);
    },
    stage() {},
    gold() { G.power = 1.5; G.me.v = Math.max(G.me.v, HIGH); beep(200, 1200, 0.4, 0.06); },
    steer() {},
    drag(dx) { if (!(G.freeze > 0)) steerTo(G.me.x + dx * 1.25); },
    place() { // back on the lowest good block in view
      let p = G.plats.filter((q) => q.main && !q.gone && !q.foe && !q.crack && q.h > G.cam + 40).sort((a, b) => a.h - b.h)[0];
      if (!p || p.h > G.cam + 420) { p = { h: G.cam + 120, x: 340, x0: 340, n: 4, half: 16 * U, main: true }; G.plats.push(p); }
      Object.assign(G.me, { x: p.x, h: p.h, v: JUMP, sq: 0 });
    },
    tick(dt, t) {
      const m = G.me, K = A.keys, kx = (K.has(3) ? 1 : 0) - (K.has(1) ? 1 : 0), s = STAGES[G.stage];
      m.vx += (kx * 560 - m.vx) * Math.min(1, dt * 14); if (Math.abs(m.vx) > 5) steerTo(m.x + m.vx * dt);
      m.sq = Math.max(0, m.sq - dt * 6); G.power = Math.max(0, G.power - dt); if (G.power > 0 && m.v < -200) G.power = 0;
      const was = m.h; m.v -= GRAV * dt; m.h += m.v * dt;
      for (const p of G.plats) { if (p.move) p.x = p.x0 + Math.sin(G.time * 1.5 + p.ph) * p.move; if (p.foe) { p.foe.x += p.foe.d * 45 * dt; if (Math.abs(p.foe.x) > p.half - 22) p.foe.d = -Math.sign(p.foe.x); } }
      if (G.power <= 0 || m.v < 0) for (const p of G.plats) {
        if (p.gone) continue;
        if (p.foe) { // stomp it from above; jumping up fast through its block is fine
          const dx = Math.abs(p.x + p.foe.x - m.x), dy = m.h - p.h; if (dx < 50 && dy > -70 && dy < 46) { if (m.v < 0 && was > p.h + 6) { p.foe = null; G.score += 200; pop("+200", m.x, Y(p.h) - 60, "#fff", 20); A.burst(p.x, Y(p.h) - 20, GREEN[0], 12); bounce(JUMP * 1.12); beep(500, 120, 0.15, 0.05); break; } else if (G.safe <= 0 && G.power <= 0 && dy > -25 && dy < 36 && m.v < 450) return fall(0.9, "hit"); }
        }
        if (m.v < 0 && was >= p.h && m.h <= p.h && Math.abs(m.x - p.x) < p.half + 16) {
          if (p.spike && G.safe <= 0) { m.h = p.h + 20; return fall(0.9, "hit"); }
          m.h = p.h; bounce(JUMP); beep(p.crack ? 180 : 260, p.crack ? 90 : 520, 0.09, 0.022);
          if (p.crack) { p.gone = true; for (let q = 0; q < p.n; q++) G.chunks.push({ x: p.x - p.half + (q + 0.5) * 8 * U, h: p.h, v: 120 - q % 2 * 160, k: 0 }); }
          break;
        }
      }
      if (m.h <= 0 && G.cam < 60) { m.h = 0; bounce(JUMP); beep(260, 520, 0.09, 0.022); }
      if (m.h > G.max) { const a = Math.floor(G.max / 40), b = Math.floor(m.h / 40); G.score += (b - a) * 10; G.max = m.h; G.opps = b; }
      const want = Math.max(G.cam + (G.max > 300 ? s.rise * dt : 0), m.h - 270); G.cam += (want - G.cam) * Math.min(1, m.h - 270 > G.cam ? dt * 11 : 1);
      build(G.cam + 1300); G.plats = G.plats.filter((p) => p.h > G.cam - 220);
      for (const w of G.words) if (w.k > 0 && Math.abs(w.x - m.x) < w.hw + 26 && Math.abs(w.h - (m.h + 48)) < 66) { w.done = 1; A.bite(w, w.x, Y(w.h)); } G.words = G.words.filter((w) => !w.done);
      if (m.h < G.cam - 210) fall(0.6, "fell");
    },
    line1: () => GREEN[2],
    board(t, pulse) {
      const m = G.me, c = G.cam / U, bar = Math.max(0, A.last(D.downbeats, t)), S = G.power > 0 ? winArt[bar % 4] : art, [D0, D1, D2, D3] = S.pal, img = (im, x, y) => g.drawImage(im, x * U, y * U, im.width * U, im.height * U);
      g.imageSmoothingEnabled = false; box(g, D3, 0, 0, W, BH);
      for (let i = 0; i < 7; i++) img(S.cloud, 14 + (i * 67) % 120, ((i * 61 + c * 0.35) % 330) - 40);
      img(S.tower[0], 24, -30 + (c * 0.55) % 30); img(S.tower[1], 118, -30 + (c * 0.6) % 30);
      if (G.power > 0 && !calm) for (let i = 0; i < 16; i++) box(g, D2, 70 + (i * 197) % 540, ((i * 263 + G.time * 1500) % 1100) - 120, 6, 90);
      const gy = Y(0); if (gy < BH) g.drawImage(S.ground, 0, gy, W, 60 * U);
      img(S.wall, 0, -16 + c % 16); g.save(); g.translate(W, 0); g.scale(-1, 1); img(S.wall, 0, -16 + c % 16); g.restore();
      for (const p of G.plats) {
        const y = Y(p.h); if (p.gone || y < -60 || y > BH + 20) continue; const im = S.plat[p.crack ? 1 : 0][p.n]; g.drawImage(im, p.x - p.half, y, p.half * 2, 8 * U);
        if (p.spike) for (let q = 0; q < p.n; q++) g.drawImage(S.spike, p.x - p.half + q * 8 * U, y - 9 * U, 8 * U, 9 * U);
        if (p.foe) { const h = 48 - pulse * 5; g.drawImage(S.grumble, p.x + p.foe.x - 32, y - h, 72, h); }
      }
      for (const q of G.chunks) g.drawImage(S.plat[1][1], q.x - 15, Y(q.h), 30, 30);
      for (const d of G.dust) { const e = d.k / 0.22; box(g, D0, d.x + d.s * (26 + e * 46) - 5, Y(d.h) - 10 - e * 10, 11 * (1 - e * 0.5), 8); }
      for (const w of G.words) if (w.k > 0) { const left = LIFE - w.k; if (left < 1.5 && Math.floor(left * 8) % 2) continue; A.drawWord(w, w.x, Y(w.h) - pulse * 3, Math.min(1, w.k * 8)); }
      const z = 1.18; // Flipper
      if (G.freeze > 0) { if (G.how === "hit") { const q = 0.9 - G.freeze, im = q < 0.15 ? SP.hit[SP.hit.length - 1] : SP.hurt[0]; g.save(); g.translate(m.x, Y(m.h) - 50 - (q < 0.15 ? 0 : 500 * (q - 0.15) - 1900 * (q - 0.15) ** 2)); g.rotate(q < 0.15 ? 0 : (q - 0.15) * 6); g.drawImage(im, -im.width * z / 2, -im.height * z / 2, im.width * z, im.height * z); g.restore(); } }
      else if (!(G.safe > 0 && G.time > 2.1 && Math.floor(G.time * 10) % 2)) {
        const f = m.v > 700 ? 0 : m.v > 0 ? 1 : m.v > -600 ? 2 : 3, set = G.power > 0 ? colour : SP.jump, im = set[Math.min(f, set.length - 1)], q = m.sq * 0.14, h = im.height * z * (1 - q), w = im.width * z * (1 + q); g.save(); g.translate(m.x, Y(m.h)); if (m.left) g.scale(-1, 1); g.drawImage(im, -w / 2, -h + 2, w, h); g.restore();
      }
      const s = "HEIGHT " + G.opps, wd = A.wide(s, 15 * A.S) + 20; box(g, D0, 66, BH - 42, wd, 32); A.text(s, 76, BH - 25, 15 * A.S, D3, "left");
    },
    hero(c, ts) { const im = SP.jump[[0, 1, 2, 3][Math.floor(ts / 200) % 4] % SP.jump.length], y = Math.abs(Math.sin(ts / 255)) * 50, z = 2; c.fillStyle = GREEN[3]; c.fillRect(0, 0, 230, 270); for (let i = 0; i < 3; i++) c.drawImage(art.cloud, 20 + i * 70, 22 + (i % 2) * 46, 84, 44); c.drawImage(art.plat[0][4], 51, 238, 128, 32); c.drawImage(im, 115 - im.width * z / 2, 240 - im.height * z - y * 0.6, im.width * z, im.height * z); },
    cardBg(x) { x.imageSmoothingEnabled = false; x.fillStyle = "#0b1a11"; x.fillRect(0, 0, 1080, 1920); x.globalAlpha = 0.5; for (let i = 0; i < 2; i++) { x.save(); if (i) { x.translate(1080, 0); x.scale(-1, 1); } x.drawImage(art.wall, 0, 0, 84, 1920); x.restore(); } x.imageSmoothingEnabled = true; },
  });
})();
