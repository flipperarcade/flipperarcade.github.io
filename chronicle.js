// UNDERDOG CHRONICLE: the town from game 2 of the video as a small action RPG. Drag Flipper around, pick up the lyrics to
// level up. He fights by himself, and every level hits wider and harder. Beaten haters turn into fans.
(() => {
  "use strict";
  const A = window.ARC, { D, W, BH, BITES, canvas, beep, pop, g, calm } = A, INK = "#141020", GOLD = "#f0c030", PINK = "#b04aff", LIFE = 6.8;
  const X0 = 42, X1 = W - 42, Y0 = 300, Y1 = BH - 26; // where feet can go
  const STAGES = [
    { at: 0, name: "STAGE 1", every: 1.15, max: 8, sp: 78, loud: 0.2, tough: 0 }, { at: 27.678, name: "TRAINING DAYS", every: 0.72, max: 13, sp: 108, loud: 0.32, tough: 0.16 },
    { at: 66.084, name: "NIGHT TOWN", every: 0.44, max: 20, sp: 142, loud: 0.4, tough: 0.28, life: 1 }, { at: 91.672, name: "FEVER MODE", every: 0.32, max: 24, sp: 170, loud: 0.44, tough: 0.36 },
    { at: 117.284, name: "FINAL CHAPTER", every: 0.26, max: 28, sp: 192, loud: 0.46, tough: 0.42, life: 1 },
  ];
  const LEVELS = [null, { need: 0, r: 100, cd: 0.68, dmg: 1, many: 1 }, { need: 7, r: 106, cd: 0.56, dmg: 1, many: 3, say: "HITS 3 AT ONCE" }, { need: 20, r: 120, cd: 0.55, dmg: 1, many: 5, say: "HITS 5 AT ONCE" }, { need: 40, r: 134, cd: 0.58, dmg: 2, many: 99, say: "HITS EVERYONE NEAR", c: "#5ab8ff" }, { need: 68, r: 144, cd: 0.54, dmg: 2, many: 99, say: "GOLD WAVE", c: "#ffd23a", shot: 1 }, { need: 104, r: 154, cd: 0.5, dmg: 3, many: 99, say: "VIOLET WAVE", c: "#b48aff", shot: 2 }, { need: 145, r: 166, cd: 0.45, dmg: 3, many: 99, say: "SENSEI", c: "#ff8ac8", shot: 3 }];
  const BOSSES = [{ at: 51.2, end: 65, hp: 20, pts: 5000, say: "an enemy appears" }, { at: 121, end: 141, hp: 120, pts: 10000, say: "one last time" }];
  const POWERS = { fist: { say: "POWER HITS", c: "#ffd23a", len: 7 }, spin: { say: "SPINNING STARS", c: "#3af0ff", len: 8 }, boom: { say: "BOOM", c: "#ff8a2a" }, heart: { say: "WILL +1", c: "#ff5a6a" } };
  let G = null, ART = null;

  // ---------- places
  const box = (x, c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); }, make = (w, h, fn) => { const c = canvas(w, h); fn(c.getContext("2d")); return c; };
  const rnd = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const dojo = make(340, 460, (x) => { // the video's training hall, floor seen from above
    box(x, "#e8e0c8", 0, 0, 340, 112); for (let i = 6; i < 340; i += 22) box(x, "#6a4a30", i, 0, 2, 112); for (let y = 10; y < 112; y += 26) box(x, "#6a4a30", 0, y, 340, 2); for (const i of [0, 106, 220, 326]) box(x, "#2a1a10", i, 0, 14, 122);
    for (const i of [50, 160, 266]) { box(x, "#2a1a10", i - 3, 34, 34, 66); box(x, "#f4ecd0", i, 37, 28, 60); box(x, "#c83030", i + 11, 46, 6, 40); box(x, "#c83030", i + 5, 52, 18, 5); box(x, "#c83030", i + 7, 70, 14, 5); }
    box(x, "#2a1a10", 0, 110, 340, 13); for (let y = 123, n = 0; y < 460; y += 14, n++) { box(x, n % 2 ? "#c08f50" : "#c89858", 0, y, 340, 13); box(x, "#9a6a38", 0, y + 13, 340, 1); for (let i = -40; i < 340; i += 84) box(x, "#9a6a38", i + (n % 3) * 28, y, 1, 13); }
    box(x, "#1f5244", 22, 166, 296, 270); box(x, "#3a8a70", 28, 172, 284, 258); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { box(x, (i + j) % 2 ? "#36826a" : "#3f9378", 30 + i * 71, 174 + j * 85.5, 68, 82); } x.strokeStyle = "#e8e0c8"; x.lineWidth = 3; x.strokeRect(62.5, 206.5, 215, 188);
  });
  const roof = make(340, 460, (x) => { // the fever-mode city, seen from a rooftop
    const q = x.createLinearGradient(0, 0, 0, 126); q.addColorStop(0, "#06021a"); q.addColorStop(0.6, "#1a0638"); q.addColorStop(1, "#8a1a5a"); x.fillStyle = q; x.fillRect(0, 0, 340, 126); const r = rnd(99); for (let i = 0; i < 40; i++) box(x, "#fff", Math.floor(r() * 340), Math.floor(r() * 80), 2, 1);
    x.strokeStyle = "#2affd0"; x.lineWidth = 6; x.beginPath(); x.arc(258, 62, 26, 0, 7); x.stroke();
    for (const [col, cw, a, b] of [["#4a103e", 30, 34, 46], ["#0a0414", 38, 22, 62]]) for (let i = 0; i * cw < 340; i++) { const h = a + r() * b, y = 126 - h; box(x, col, i * cw, y, cw - 4, h); if (cw > 30) for (let v = 5; v < h - 5; v += 8) for (let u = 4; u < cw - 9; u += 7) if (r() > 0.5) box(x, i % 2 ? "#2affd0" : "#ff2a6a", i * cw + u, y + v, 3, 4); }
    box(x, "#14101f", 0, 126, 340, 334); for (let y = 0; y < 9; y++) for (let i = 0; i < 9; i++) box(x, (i + y) % 2 ? "#1a1428" : "#1f1830", i * 38, 134 + y * 38, 37, 37); box(x, "#2a2038", 0, 122, 340, 10); box(x, "#2affd0", 0, 122, 340, 2);
    for (const [a, b] of [[24, 400], [284, 168]]) { box(x, "#0a0612", a, b, 34, 30); box(x, "#3a3050", a + 2, b, 30, 24); for (let k = 0; k < 4; k++) box(x, "#1a1428", a + 5, b + 4 + k * 5, 24, 2); }
    for (let i = 0; i < 6; i++) box(x, ["#ff2a4a", "#ff9a2a", "#ffe02a", "#3aff6a", "#2ab0ff", "#a04aff"][i], 0, 282 + i * 4, 340, 4); x.globalAlpha = 0.45; box(x, "#14101f", 0, 282, 340, 24); x.globalAlpha = 1;
  });
  const wash = (im, col, mode, a, extra) => make(im.width, im.height, (x) => { x.drawImage(im, 0, 0); x.globalCompositeOperation = mode; x.globalAlpha = a; x.fillStyle = col; x.fillRect(0, 0, im.width, im.height); x.globalCompositeOperation = "source-over"; x.globalAlpha = 1; extra?.(x); });

  // ---------- sprites
  const S88 = (k) => A.sheet("chibi_" + k + "_88"), SP = { idle: S88("idle"), walk: S88("walk"), run: S88("run"), punch: S88("punch"), kick: S88("kick"), hurt: A.sheet("chibi_hurt_176"), win: A.sheet("chibi_victory_176") };
  const glow = (col, r = 60) => make(r * 2, r * 2, (x) => { const q = x.createRadialGradient(r, r, 4, r, r, r); q.addColorStop(0, col); q.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = q; x.fillRect(0, 0, r * 2, r * 2); }), AURA = glow("rgba(160,74,255,.75)"), GOLDAURA = glow("rgba(255,210,58,.9)");
  const heart = A.grid([".KK.KK.", "KRRKRRK", "KRWRRRK", "KRRRRRK", ".KRRRK.", "..KRK..", "...K..."], { K: INK, R: "#e83848", W: "#fff" }), empty = A.grid([".KK.KK.", "KDDKDDK", "KDDDDDK", "KDDDDDK", ".KDDDK.", "..KDK..", "...K..."], { K: INK, D: "#3a3a7a" });
  const ICON = {
    fist: A.grid([".KKKKKK..", "KGYGYGYK.", "KYYYYYYK.", "KYYYYYYYK", "KYGGGYYYK", "KYYYYYYYK", ".KYYYYYK.", "..KWWWK..", "..KKKKK.."], { K: INK, Y: "#ffd23a", G: "#c87a10", W: "#fff" }),
    spin: A.grid(["....K....", "...KCK...", "...KCK...", ".KKCWCKK.", "KCCWWWCCK", ".KKCWCKK.", "...KCK...", "...KCK...", "....K...."], { K: INK, C: "#3af0ff", W: "#fff" }),
    boom: A.grid(["......RY.", ".....K..R", "..KKKK...", ".KDDDDK..", "KDWDDDDK.", "KDDDDDDK.", "KDDDDDDK.", ".KDDDDK..", "..KKKK..."], { K: INK, D: "#4a4a6a", W: "#fff", R: "#ff5a2a", Y: "#ffd23a" }), heart,
  };
  const panel = (x, y, w, h) => { box(g, INK, x - 4, y - 4, w + 8, h + 8); box(g, "#f4f0e8", x - 2, y - 2, w + 4, h + 4); const l = g.createLinearGradient(0, y, 0, y + h); l.addColorStop(0, "#4848c0"); l.addColorStop(1, "#20206a"); g.fillStyle = l; g.fillRect(x, y, w, h); };

  const L = () => (G.fist > 0 ? { ...LEVELS[G.lv], r: LEVELS[G.lv].r * 1.4, dmg: LEVELS[G.lv].dmg * 2, many: 99, c: "#ffd23a" } : LEVELS[G.lv]), dist = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 1.25), clampX = (x) => Math.max(X0, Math.min(X1, x)), clampY = (y) => Math.max(Y0, Math.min(Y1, y));
  function hater() {
    const s = STAGES[G.stage], m = G.me; let x, y, n = 0; do { const e = Math.floor(Math.random() * 3); x = e === 0 ? -40 : e === 1 ? W + 40 : 60 + Math.random() * (W - 120); y = e === 2 ? BH + 60 : Y0 + 20 + Math.random() * (Y1 - Y0 - 20); } while (Math.hypot(x - m.x, y - m.y) < 260 && ++n < 12);
    const tough = Math.random() < s.tough; G.foes.push({ x, y, k: 0, id: G.count++, who: G.count % 6, st: "on", hp: tough ? 3 + G.stage : 1, tough, loud: Math.random() < s.loud, sp: s.sp * (0.8 + Math.random() * 0.45) * (tough ? 0.8 : 1), say: 1 + Math.random(), hit: 0, kx: 0, ky: 0 });
  }
  function won(f) { // a hater becomes a fan
    if (f.boss) { G.boss = null; G.beaten++; G.score += f.boss.pts; pop("STAND USER BEATEN +" + f.boss.pts, W / 2, 210, "#3af0ff", 20); if (!calm) G.shake = 0.4; for (let i = 0; i < 5; i++) A.burst(f.x + (i - 2) * 24, f.y - 90, i % 2 ? PINK : "#fff", 12); beep(300, 30, 0.7, 0.09, "sawtooth"); f.st = "gone"; f.k = 0; }
    else { f.st = "fan"; f.k = 0; G.score += 60; pop("+60", f.x, f.y - 90, "#fff", 16); beep(660, 990, 0.09, 0.025); } G.opps++;
  }
  function hurt(f, n, from) { f.hp -= n; f.hit = 0.14; const a = Math.atan2(f.y - from.y, f.x - from.x), p = f.boss ? 120 : 420; f.kx = Math.cos(a) * p; f.ky = Math.sin(a) * p; A.burst(f.x, f.y - 45, L().c || "#ffd84a", 5); if (f.boss) { G.score += 50; pop("-" + n * 100, f.x + (Math.random() - 0.5) * 60, f.y - 190, "#fff", 18); } if (f.hp <= 0) { won(f); if (!f.boss && --G.till <= 0) { G.till = 18; drop(f.x, f.y); } } }
  function attack() {
    const l = L(), m = G.me, near = G.foes.filter((f) => f.st === "on" && dist(f, m) < l.r + (f.boss ? 40 : 0)).sort((a, b) => dist(a, m) - dist(b, m)), hot = G.shots.filter((s) => !s.done && dist(s, m) < l.r * 0.8); if (!near.length && !hot.length) return;
    const to = near[0] || hot[0]; G.left = to.x < m.x; G.cool = l.cd; G.act = { k: 0, kind: G.lv >= 3 && G.swings++ % 2 ? "kick" : "punch", a: Math.atan2(to.y - m.y, to.x - m.x) };
    const hits = near.slice(0, l.many); if (hits.length > 1) { G.score += hits.length * 20; pop(hits.length + " HITS!", m.x, m.y - 150, l.c || "#fff", 16 + Math.min(12, hits.length * 2)); } for (const f of hits) hurt(f, l.dmg, m); for (const s of hot) { s.done = 1; A.burst(s.x, s.y - 40, "#fff", 4); } G.waves.push({ k: 0, r: l.r, c: l.c, a: G.act.a }); beep(l.c ? 320 : 240, 70, 0.1, 0.045, "sawtooth"); if (near.length && !calm) G.shake = Math.max(G.shake, 0.05);
  }
  function shock(r, n, c) { G.rings.push({ k: 0, c }); for (const f of [...G.foes]) if (f.st === "on" && dist(f, G.me) < r) hurt(f, f.boss ? Math.min(n, 6) : n, G.me); for (const q of G.shots) if (dist(q, G.me) < r) q.done = 1; if (!calm) G.shake = Math.max(G.shake, 0.2); }
  function drop(x, y) { if (G.items.length > 1) return; const k = G.pips < 3 && Math.random() < 0.35 ? "heart" : ["fist", "spin", "boom"][G.bag++ % 3]; G.items.push({ kind: k, x: Math.max(70, Math.min(W - 70, x)), y: Math.max(340, clampY(y)), k: 0 }); }
  function take(q) { const p = POWERS[q.kind]; pop(p.say, q.x, q.y - 80, p.c, 26); A.burst(q.x, q.y - 30, p.c, 16); beep(330, 1500, 0.35, 0.06); G.score += 200; if (q.kind === "heart") G.pips = Math.min(3, G.pips + 1); else if (q.kind === "boom") { shock(900, 5, p.c); beep(140, 30, 0.6, 0.1, "sawtooth"); } else G[q.kind] = p.len; }
  function struck(x) {
    if (G.safe > 0 || G.form > 0) return; G.pips--; G.streak = 0; G.ouch = 0.3; if (!calm) G.shake = 0.25; beep(160, 60, 0.25, 0.08); A.burst(G.me.x, G.me.y - 50, "#ff5a6a", 12); if (G.pips > 0) { G.safe = 1; pop("OUCH", G.me.x, G.me.y - 125, "#ff5a6a", 20); for (const f of G.foes) if (!f.boss && dist(f, G.me) < 130) { const a = Math.atan2(f.y - G.me.y, f.x - G.me.x); f.kx = Math.cos(a) * 600; f.ky = Math.sin(a) * 600; } return; }
    G.fall = x < G.me.x ? 1 : -1; A.die(1.2);
  }
  const spot = (i) => { const a = G.time * 5 + i * 2.094; return { x: G.me.x + Math.cos(a) * 108, y: G.me.y + Math.sin(a) * 86 }; };
  function grow() { while (G.lv < 7 && G.got >= LEVELS[G.lv + 1].need) { G.lv++; const l = L(); G.rings.push({ k: 0, c: l.c || GOLD }); pop("LV " + G.lv + "  " + l.say, W / 2, Math.max(230, G.me.y - 160), l.c || GOLD, 30); beep(260, 1300, 0.4, 0.06); G.score += 500; shock(230, 2, l.c || GOLD); } }

  A.add({
    id: "underdog-chronicle", title: ["UNDERDOG", "CHRONICLE"], ready: "town of nobodies", faster: "more haters coming", stages: STAGES, lineY: 130,
    lead: "Pick up your lyrics to level up.\nFlipper hits any hater who comes close.", tip: "Grab the power-ups too.", words: "LYRICS FOUND", foes: "NEW FANS",
    touch: "On mobile? Just swipe. Flipper follows your finger.", desk: "Arrows or WASD to walk. P to pause.\nOn mobile? Just swipe to walk.",
    load: async () => { const R = window.RPG, im = await Promise.all([...R.town, R.rival, R.book, ...R.npc.flat()].map(A.loadImg)), [ta, tb] = im, night = wash(tb, "#2a2a8a", "multiply", 0.82, (x) => { x.fillStyle = "rgba(255,210,90,.95)"; for (const wx of [351, 476]) for (const [a, b] of [[4, 0], [21, 0], [4, 13], [21, 13]]) x.fillRect(wx + a, 97 + b, 13, 9); }), dawn = wash(ta, "#ff9a5a", "soft-light", 0.75, (x) => { const r = rnd(7); for (let i = 0; i < 170; i++) { x.fillStyle = ["#ff9ac8", "#ffc0dc", "#ff6aa8"][i % 3]; x.fillRect(r() * 482, 160 + r() * 490, 4, 3); } });
      const pic = (i) => { const c = canvas(i.width, i.height); c.getContext("2d").drawImage(i, 0, 0); return c; }; ART = { place: [ta, dojo, night, roof, dawn], npc: [] }; for (let i = 0; i < 6; i++) { const [n, l] = [im[4 + i * 2], im[5 + i * 2]].map(pic); ART.npc.push({ n, l, hit: A.tint(n, "#fff", 0.8), tn: A.tint(n, "#b01030", 0.42), tl: A.tint(l, "#b01030", 0.42) }); } const ring = (src, n, col) => { const p = n + 2, c = canvas(src.width + p * 2, src.height + p * 2), x = c.getContext("2d"), flat = A.tint(src, col, 1); for (let a = -n; a <= n; a += 2) for (let b = -n; b <= n; b += 2) if (a * a + b * b <= n * n + 4) x.drawImage(flat, p + a, p + b); x.drawImage(src, p, p); return c; }, user = (src) => ring(ring(src, 4, "#000000"), 6, "#a02aff"); ART.rival = [user(ART.npc[1].n), user(ART.npc[1].l)]; ART.rivalHit = user(ART.npc[1].hit); },
    fresh(s) { G = s; Object.assign(G, { me: { x: 340, y: 600 }, goal: { x: 340, y: 600 }, left: false, moving: 0, step: 0, foes: [], shots: [], waves: [], rings: [], petals: [], blades: [], items: [], bag: Math.floor(Math.random() * 3), till: 5, fist: 0, spin: 0, count: 0, spawn: 1.2, swings: 0, cool: 0, act: null, ouch: 0, lv: 1, pips: 3, form: 0, boss: null, met: 0, beaten: 0, fall: 1 }); },
    line(n) {
      BITES[n].forEach((t, i) => { const hw = A.label(t).w / 2; let x, y, k = 0; do { x = hw + 12 + Math.random() * (W - hw * 2 - 24); y = 330 + Math.random() * 520; } while (++k < 40 && (Math.hypot(x - G.me.x, y - G.me.y + 50) < 120 + (k < 25 ? 30 : 0) || Math.hypot(x - G.me.x, y - G.me.y) > 520 || G.words.some((w) => Math.abs(w.y - y) < 60 && Math.abs(w.x - x) < w.hw + hw + 14))); G.words.push({ line: n, i, t, x, y, hw, k: -i * 0.15, gold: /^WINNING$/.test(t) }); });
    },
    age(dt) {
      for (const w of G.words) w.k += dt; const n = G.words.length; G.words = G.words.filter((w) => w.k < LIFE); if (n > G.words.length) A.lost(n - G.words.length);
      for (const l of [G.waves, G.rings]) for (const q of l) q.k += dt; G.waves = G.waves.filter((q) => q.k < 0.24); G.rings = G.rings.filter((q) => q.k < 0.6); for (const f of G.foes) { f.k += dt; f.hit = Math.max(0, f.hit - dt); } G.foes = G.foes.filter((f) => !(f.st === "fan" && f.k > 1) && !(f.st === "gone" && f.k > 0.5));
      for (const p of G.petals) { p.k += dt; p.x += p.vx * dt; p.y += p.vy * dt; } G.petals = G.petals.filter((p) => p.k < 1.5); G.ouch = Math.max(0, G.ouch - dt); for (const q of G.items) q.k += dt; G.items = G.items.filter((q) => q.k < 9 && !q.done);
    },
    stage() { G.shots = []; }, steer() {},
    drag(dx, dy) { if (G.freeze > 0) return; const o = G.goal, m = G.me; o.x = clampX(o.x + dx * 1.3); o.y = clampY(o.y + dy * 1.3); const d = Math.hypot(o.x - m.x, o.y - m.y); if (d > 190) { o.x = m.x + (o.x - m.x) * 190 / d; o.y = m.y + (o.y - m.y) * 190 / d; } },
    gold() { G.form = 1.6; G.pips = Math.min(3, G.pips + 1); G.shots = []; if (!calm) { G.shake = 0.25; for (let i = 0; i < 70; i++) G.petals.push({ x: Math.random() * W, y: Math.random() * BH - 300, vx: -60 - Math.random() * 120, vy: 260 + Math.random() * 260, k: -Math.random() * 0.4, i }); } G.rings.push({ k: 0, c: "#ffd23a" }); beep(200, 1300, 0.45, 0.07); for (const f of [...G.foes]) if (f.st === "on") { if (f.boss) hurt(f, Math.min(5, f.hp - 1), G.me); else won(f); } },
    place() { const m = G.me; Object.assign(m, { x: 340, y: 600 }); G.goal = { x: 340, y: 600 }; G.pips = 3; G.shots = []; G.act = null; G.foes = G.foes.filter((f) => f.boss || f.st !== "on" || dist(f, m) > 240); if (G.boss) Object.assign(G.boss, { x: 340, y: 340, mode: "walk", k: 0 }); },
    tick(dt, t) {
      const m = G.me, K = A.keys, s = STAGES[G.stage], kx = (K.has(3) ? 1 : 0) - (K.has(1) ? 1 : 0), ky = (K.has(2) ? 1 : 0) - (K.has(0) ? 1 : 0), top = 330;
      if (kx || ky) { const q = 60 / Math.hypot(kx, ky); G.goal = { x: clampX(m.x + kx * q), y: clampY(m.y + ky * q) }; }
      const gx = G.goal.x - m.x, gy = G.goal.y - m.y, gd = Math.hypot(gx, gy), v = Math.min(top, gd * 14); if (gd > 2) { m.x += gx / gd * Math.min(gd, v * dt); m.y += gy / gd * Math.min(gd, v * dt); G.step += v * dt; if (Math.abs(gx) > 4 && !G.act) G.left = gx < 0; } G.moving = gd > 5 ? v : 0; if (!(kx || ky) && K.size === 0 && G.keyed) G.goal = { x: m.x, y: m.y }; G.keyed = !!(kx || ky);
      if (G.act && (G.act.k += dt) > 0.24) G.act = null; G.cool -= dt; G.form = Math.max(0, G.form - dt); G.fist = Math.max(0, G.fist - dt); G.spin = Math.max(0, G.spin - dt); for (const q of G.items) if (!q.done && Math.abs(q.x - m.x) < 50 && Math.abs(q.y - m.y) < 54) { q.done = 1; take(q); } if (G.cool <= 0) attack();
      if (G.spin > 0) for (let i = 0; i < 3; i++) { const p = spot(i); for (const f of [...G.foes]) if (f.st === "on" && !(f.spun > G.time) && dist(f, p) < (f.boss ? 74 : 50)) { f.spun = G.time + 0.45; hurt(f, L().dmg, m); } for (const q of G.shots) if (dist(q, p) < 42) q.done = 1; }
      // the haters
      G.spawn -= dt; const on = G.foes.filter((f) => f.st === "on"); if (G.spawn <= 0 && t < D.duration - 3) { G.spawn = s.every * (0.7 + Math.random() * 0.6) * (G.boss ? 1.5 : 1); if (on.length < s.max) hater(); }
      if (G.met < 2 && t >= BOSSES[G.met].at) { const b = BOSSES[G.met++]; G.boss = { boss: b, x: m.x < 340 ? 560 : 120, y: 330, st: "on", hp: b.hp, k: 0, mode: "walk", hit: 0, kx: 0, ky: 0, id: 0, say: 2 }; G.foes.push(G.boss); G.banner = ["STAND USER", b.say]; G.bannerT = 1.2; G.rings.push({ k: 0, c: PINK }); beep(90, 50, 0.8, 0.09, "sawtooth"); }
      if (G.boss && t > G.boss.boss.end) { G.boss.st = "gone"; G.boss.k = 0; G.boss = null; }
      for (const f of on) {
        f.x += f.kx * dt; f.y += f.ky * dt; f.kx *= Math.exp(-dt * 9); f.ky *= Math.exp(-dt * 9); const dx = m.x - f.x, dy = m.y - f.y, d = Math.hypot(dx, dy) || 1;
        if (f.boss) {
          if (f.mode === "walk") { f.x += dx / d * 105 * dt; f.y += dy / d * 105 * dt; if (f.k > 1.3) { f.mode = "aim"; f.k = 0; f.ax = dx / d; f.ay = dy / d; beep(700, 300, 0.3, 0.05); } }
          else if (f.mode === "aim") { if (f.k > 0.5) { f.mode = "dash"; f.k = 0; } } else if (f.k < 0.42) { f.x += f.ax * 860 * dt; f.y += f.ay * 860 * dt; } else { f.mode = "walk"; f.k = 0; if (f.boss.hp > 20) for (let i = 0; i < 8; i++) G.shots.push({ x: f.x, y: f.y, vx: Math.cos(i * 0.785) * 170, vy: Math.sin(i * 0.785) * 170, k: 0, orb: 1 }); }
        } else {
          const stop = f.loud && d < 250 && d > 120; if (!stop && !(f.hit > 0)) { f.x += dx / d * f.sp * dt; f.y += dy / d * f.sp * dt; } if (f.loud && d < 420 && (f.say -= dt) <= 0) { f.say = 2.1 - G.stage * 0.15 + Math.random(); G.shots.push({ x: f.x, y: f.y, vx: dx / d * (185 + G.stage * 26), vy: dy / d * (185 + G.stage * 26), k: 0, s: ["HA!", "LOL", "HA!"][f.id % 3] }); beep(420, 300, 0.08, 0.025); }
          for (const o of on) if (o !== f && !o.boss) { const ox = f.x - o.x, oy = f.y - o.y, od = Math.hypot(ox, oy); if (od < 52 && od > 0.1) { f.x += ox / od * 60 * dt; f.y += oy / od * 60 * dt; } }
        }
        if (f.boss || (f.x > 0 && f.x < W && f.y < BH)) { f.x = clampX(f.x); f.y = clampY(f.y); } if (dist(f, m) < (f.boss ? 62 : 44)) { struck(f.x); if (G.freeze > 0) return; }
      }
      for (const q of G.shots) { q.k += dt; q.x += q.vx * dt; q.y += q.vy * dt; if (!q.done && Math.abs(q.x - m.x) < 34 && Math.abs(q.y - m.y) < 40) { q.done = 1; struck(q.x); if (G.freeze > 0) return; } } G.shots = G.shots.filter((q) => !q.done && q.x > -40 && q.x < W + 40 && q.y > 240 && q.y < BH + 60);
      const l = L(); if (l.shot && (G.fire = (G.fire || 0) - dt) <= 0) { G.fire = 1.4; const far = on.filter((f) => f.st === "on" && f.x > 0 && f.x < W && dist(f, m) > l.r * 0.7).sort((a, b) => dist(a, m) - dist(b, m)).slice(0, l.shot); for (const f of far) { const a = Math.atan2(f.y - m.y, f.x - m.x); G.blades.push({ x: m.x, y: m.y, vx: Math.cos(a) * 620, vy: Math.sin(a) * 620, a, k: 0, c: l.c, been: new Set() }); } }
      for (const b of G.blades) { b.k += dt; b.x += b.vx * dt; b.y += b.vy * dt; for (const f of on) if (f.st === "on" && !b.been.has(f) && dist(f, b) < (f.boss ? 75 : 48)) { b.been.add(f); hurt(f, l.dmg, b); } } G.blades = G.blades.filter((b) => b.k < 0.7);
      for (const w of G.words) if (w.k > 0 && Math.abs(w.x - m.x) < w.hw + 24 && Math.abs(w.y - (m.y - 48)) < 64) { w.done = 1; A.bite(w, w.x, w.y); } G.words = G.words.filter((w) => !w.done); grow();
    },
    line1: () => GOLD,
    board(t, pulse) {
      const m = G.me, bi = Math.max(0, A.last(D.beats, t)), l = L(); g.imageSmoothingEnabled = false; g.drawImage(ART.place[G.stage], 0, 0, W, BH);
      if (G.stage === 3) { g.strokeStyle = ["#ff2a6a", "#2affd0", "#ffb02a", "#b02aff"][bi % 4]; g.globalAlpha = 0.3 + pulse * 0.6; g.lineWidth = 10; g.strokeRect(5, 262, W - 10, BH - 267); g.globalAlpha = 1; }
      const shade = (x, y, w) => { g.fillStyle = "rgba(10,20,16,.35)"; g.beginPath(); g.ellipse(x, y, w, w * 0.28, 0, 0, 7); g.fill(); };
      g.strokeStyle = l.c || "rgba(255,255,255,.55)"; g.globalAlpha = 0.28 + pulse * 0.12; g.lineWidth = 3; g.beginPath(); g.ellipse(m.x, m.y, l.r, l.r * 0.8, 0, 0, 7); g.stroke(); g.globalAlpha = 1; // how far he can hit
      for (const w of G.words) if (w.k > 0) { shade(w.x, w.y + 34, Math.min(60, w.hw)); }
      if (G.boss && G.boss.mode === "aim" && G.freeze <= 0) { const f = G.boss; g.globalAlpha = Math.floor(f.k * 16) % 2 ? 0.75 : 0.35; g.strokeStyle = PINK; g.lineWidth = 34; g.beginPath(); g.moveTo(f.x, f.y - 10); g.lineTo(f.x + f.ax * 360, f.y - 10 + f.ay * 360); g.stroke(); g.globalAlpha = 1; }
      for (const q of G.items) if (q.k < 6.5 || Math.floor(q.k * 8) % 2) { const p = POWERS[q.kind], y = q.y - 34 - Math.sin(G.time * 5) * 6; shade(q.x, q.y, 26); g.globalAlpha = 0.5 + pulse * 0.4; g.fillStyle = p.c; g.beginPath(); g.arc(q.x, y, 40 + pulse * 6, 0, 7); g.fill(); g.globalAlpha = 1; g.imageSmoothingEnabled = false; box(g, INK, q.x - 29, y - 29, 58, 58); box(g, "#fff", q.x - 26, y - 26, 52, 52); box(g, "#3a2a7a", q.x - 23, y - 23, 46, 46); const im = ICON[q.kind], w = im.width * 4; g.drawImage(im, q.x - w / 2, y - im.height * 2, w, im.height * 4); }
      const all = [...G.foes, { me: true, x: m.x, y: m.y }].sort((a, b) => a.y - b.y);
      for (const f of all) {
        g.imageSmoothingEnabled = false; if (f.me) { hero(t, bi, pulse, shade); continue; }
        if (f.boss) {
          if (f.st === "gone" && Math.floor(f.k * 24) % 2) continue; const im = f.hit > 0.07 ? ART.rivalHit : ART.rival[f.mode === "walk" ? (bi % 2) : 0], z = 168, by = pulse * 5; shade(f.x, f.y, 56);
          for (let i = 0; i < 4; i++) { const r = (G.time * 0.9 + i / 4) % 1, q = z * (1.05 + r * 0.35); g.globalAlpha = (1 - r) * 0.75; g.drawImage(AURA, f.x - q / 2 + Math.sin(G.time * 3 + i * 2) * 8, f.y - q * 0.92 - r * 46, q, q * 1.1); } g.globalAlpha = 1; // the menace coming off them
          g.drawImage(im, f.x - z / 2, f.y - z + 14 - by, z, z + by); for (let i = 0; i < 7; i++) { const r = (G.time * 0.8 + i / 7) % 1; box(g, i % 2 ? "#d08aff" : "#a02aff", f.x + Math.sin(i * 2.4) * 74, f.y - 10 - r * 170, 8 * (1 - r) + 2, 14 * (1 - r) + 3); } continue;
        }
        const n = ART.npc[f.who], fan = f.st === "fan", z = f.tough ? 100 : 82, laugh = (bi + f.id) % 2, hop = fan ? 0 : Math.abs(Math.sin(f.k * 9)) * 7, im = f.hit > 0.06 && !fan ? n.hit : fan ? n.n : f.tough ? (laugh ? n.tl : n.tn) : laugh ? n.l : n.n, bow = fan && f.k > 0.18 && f.k < 0.75 ? 0.76 : 1;
        if (fan && f.k > 0.75) g.globalAlpha = Math.max(0, 1 - (f.k - 0.75) * 4); shade(f.x, f.y, z * 0.34); g.drawImage(im, f.x - z / 2, f.y - z * bow - hop + 4, z, z * bow); if (fan) A.text("!", f.x, f.y - z - 14, 26, GOLD, "center", INK); g.globalAlpha = 1;
      }
      for (const w of G.waves) { const e = w.k / 0.24; g.save(); g.translate(m.x, m.y - 30); g.scale(1, 0.8); g.globalAlpha = 1 - e * e; if (w.c) { for (const [q, c, lw] of [[0.96, w.c, 26], [0.99, "#fff", 9]]) { g.strokeStyle = c; g.lineWidth = lw * (1 - e * 0.7); g.beginPath(); g.arc(0, 0, w.r * (0.62 + e * 0.38) * q, w.a - 1 + e * 5, w.a + 2.6 + e * 5); g.stroke(); } } else { g.rotate(w.a); g.translate(w.r * 0.72, 0); for (let i = 0; i < 8; i++) { g.rotate(0.785); box(g, i % 2 ? "#ffd84a" : "#fff", 10 + e * 12, -4, i % 2 ? 20 : 34, 8); } } g.restore(); }
      if (G.spin > 0 && G.freeze <= 0 && (G.spin > 1.5 || Math.floor(G.spin * 10) % 2)) for (let i = 0; i < 3; i++) { const p = spot(i); g.save(); g.translate(p.x, p.y - 36); g.rotate(G.time * 14); g.imageSmoothingEnabled = false; g.drawImage(ICON.spin, -29, -29, 58, 58); g.restore(); }
      for (const b of G.blades) { g.save(); g.translate(b.x, b.y - 36); g.rotate(b.a); g.globalAlpha = Math.min(1, (0.7 - b.k) * 5); for (const [c, w, o] of [[b.c, 16, 0], ["#fff", 6, 3]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(-34 + o, 0, 44, -0.95, 0.95); g.stroke(); } g.restore(); }
      for (const q of G.shots) { if (q.orb) { const r = 13 + pulse * 3; g.fillStyle = PINK; g.beginPath(); g.arc(q.x, q.y - 34, r, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(q.x, q.y - 34, r * 0.5, 0, 7); g.fill(); } else { const w = A.wide(q.s, 17) + 18; g.fillStyle = "#fff"; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.roundRect(q.x - w / 2, q.y - 52, w, 34, 8); g.stroke(); g.fill(); A.text(q.s, q.x, q.y - 33, 17, "#c81e30"); } }
      g.globalAlpha = 1; for (const w of G.words) if (w.k > 0) { const left = LIFE - w.k; if (left < 1.6 && Math.floor(left * 8) % 2) continue; A.drawWord(w, w.x, w.y - pulse * 5, Math.min(1, w.k * 8)); }
      for (const r of G.rings) { const e = r.k / 0.6; g.globalAlpha = 1 - e; g.strokeStyle = r.c; g.lineWidth = 18 * (1 - e) + 2; g.beginPath(); g.ellipse(m.x, m.y - 30, 30 + e * 420, (30 + e * 420) * 0.8, 0, 0, 7); g.stroke(); } g.globalAlpha = 1;
      for (const p of G.petals) if (p.k > 0) box(g, ["#ff9ac8", "#ffc0dc", "#ff6aa8", "#ffe0ee"][p.i % 4], p.x, p.y, Math.floor(p.k * 9 + p.i) % 2 ? 14 : 9, 10);
      // the two windows
      const T = 15 * Math.min(1.3, A.S), nx = LEVELS[G.lv + 1], from = l.need, v = nx ? (G.got - from) / (nx.need - from) : 1; panel(14, 14, 318, 48); A.text("LV " + G.lv, 26, 39, T, "#fff", "left"); box(g, INK, 128, 28, 194, 20); box(g, nx ? "#3af0ff" : GOLD, 131, 31, 188 * Math.min(1, v), 14);
      panel(348, 14, 318, 48); if (G.boss) { A.text("ENEMY", 360, 39, T, "#d8a0ff", "left"); box(g, INK, 466, 28, 86, 20); box(g, PINK, 469, 31, 80 * Math.max(0, G.boss.hp / G.boss.boss.hp), 14); } else A.text("WILL", 360, 39, T, "#fff", "left"); g.imageSmoothingEnabled = false; for (let i = 0; i < 3; i++) g.drawImage(i < G.pips ? heart : empty, 562 + i * 33, 24, 28, 28);
    },
    hero(c, ts) { c.imageSmoothingEnabled = false; c.drawImage(ART.place[0], 60, 0, 226, 265, 0, 0, 230, 270); const b = Math.floor(ts / 380) % 2; for (const [i, x, y] of [[2, 6, 96], [4, 160, 96]]) { const n = ART.npc[i]; c.drawImage(b ? n.l : n.n, x, y - b * 5, 64, 64); } const im = SP.win[[0, 1, 2, 1][Math.floor(ts / 260) % 4]], z = 1; c.drawImage(AURA, 45, 84, 140, 180); c.drawImage(im, 115 - im.width * z / 2, 254 - im.height * z, im.width * z, im.height * z); },
    cardBg(x) { x.imageSmoothingEnabled = false; x.globalAlpha = 0.34; x.drawImage(ART.place[0], 57, 0, 367, 652, 0, 0, 1080, 1920); x.imageSmoothingEnabled = true; },
  });

  function hero(t, bi, pulse, shade) {
    const m = G.me, z = 1.36; if (G.freeze > 0) { const q = 1.2 - G.freeze, fl = q < 0.42, im = SP.hurt[fl ? 0 : 1], h = 0.68, x = m.x + G.fall * Math.min(q, 0.42) * 130, y = m.y - (fl ? Math.sin(q / 0.42 * Math.PI) * 60 : 0); shade(x, m.y, 50); g.save(); g.translate(x, y); if (G.fall > 0) g.scale(-1, 1); g.drawImage(im, -im.width * h / 2, -im.height * h, im.width * h, im.height * h); g.restore(); return; }
    shade(m.x, m.y, 34); const big = G.form > 0 || (G.fist > 0 && (G.fist > 1.5 || Math.floor(G.fist * 10) % 2)), au = big ? GOLDAURA : G.lv > 3 ? AURA : null; if (au) { const s = 1 + pulse * 0.14; g.drawImage(au, m.x - 72 * s, m.y - 134 * s, 144 * s, 160 * s); }
    if (G.safe > 0 && G.time > 2.1 && !(G.form > 0) && Math.floor(G.time * 12) % 2) return;
    const a = G.act, im = a ? SP[a.kind][a.k < 0.16 ? 2 : 3] : G.moving > 150 ? SP.run[Math.floor(G.step / 26) % 3] : G.moving > 0 ? SP.walk[Math.floor(G.step / 20) % 4] : SP.idle[bi % 4], h = im.height * z * (1 - pulse * 0.02), w = im.width * z, foot = a?.kind === "kick" && a.k < 0.16 ? 0.55 : a && a.k < 0.16 ? 0.4 : 0.5;
    g.save(); g.translate(m.x, m.y + 4); if (G.left) g.scale(-1, 1); g.drawImage(im, -w * foot, -h, w, h); g.restore();
  }
})();
