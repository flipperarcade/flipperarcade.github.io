// OPP SEASON: the fight from game 4 of the video. Flipper stands in the middle, the opps run in from both sides carrying
// the lyrics. One button for each side: hit left or hit right when an opp steps into the light.
(() => {
  "use strict";
  const A = window.ARC, { D, W, BH, BITES, canvas, beep, pop, g, calm } = A, CX = W / 2, FEET = 725, REACH = 222, NEAR = 104, BORDER = "#f2d27a", HITS = ["-99", "-1250", "-1400", "-1500", "-2048"];
  const STAGES = [
    { at: 0, name: "STAGE 1", sp: 225, gap: 0.5, fill: 1.05, tough: 0 }, { at: 27.678, name: "STAGE 2", sp: 275, gap: 0.42, fill: 0.75, tough: 0.16 },
    { at: 66.084, name: "STAGE 3", sp: 320, gap: 0.37, fill: 0.58, tough: 0.24, life: 1 }, { at: 91.672, name: "STAGE 4", sp: 355, gap: 0.34, fill: 0.5, tough: 0.26 },
    { at: 117.284, name: "FINAL STAGE", sp: 385, gap: 0.31, fill: 0.44, tough: 0.3, life: 1 },
  ];
  const BOSSES = [{ at: 93.4, end: 110.5, hp: 12, pts: 5000 }, { at: 124, end: 141, hp: 14, pts: 10000 }];
  let G = null, GOB = null;

  // ---------- art
  const box = (x, c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
  const SP = Object.fromEntries(["guard", "punch", "kick", "hit", "hurt"].map((k) => [k, A.sheet("chibi_" + k + "_176")]));
  const FOOT = { punch: [0.5, 0.5, 0.38, 0.5], kick: [0.5, 0.62, 0.55, 0.5] }; // where his feet are inside each picture
  const LET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ", fpal = Object.fromEntries(D.sheets.fighter_pal.map((c, i) => [LET[i], c])), fighter = D.sheets.fighter_L_400.map((r) => A.grid(r, fpal));
  const HZ = 130, backdrop = (() => { // 170 x 230, drawn four times bigger
    const c = canvas(170, 230), x = c.getContext("2d"), grad = (cols, y, h, n) => { const q = canvas(1, n), z = q.getContext("2d"), l = z.createLinearGradient(0, 0, 0, n); cols.forEach((k, i) => l.addColorStop(i / (cols.length - 1), k)); z.fillStyle = l; z.fillRect(0, 0, 1, n); x.imageSmoothingEnabled = false; x.drawImage(q, 0, y, 170, h); };
    grad(["#2a1450", "#3a1660", "#7a2a70", "#e0605a"], 0, HZ, 26); x.fillStyle = "#ffb05a"; for (let d = -24; d <= 24; d++) { const w = Math.round(Math.sqrt(24 * 24 - d * d)); x.fillRect(118 - w, 82 + d, w * 2, 1); } for (let i = 0; i < 6; i++) box(x, "#b0406a", 92, 84 + i * 5, 54, 1 + Math.round(i * 0.4));
    for (const [col, a, s] of [["#4a1a5a", 48, 31], ["#1a0c30", 27, 23]]) { x.fillStyle = col; for (let i = 0, p = 0; i < 170; i++) { const j = Math.floor(i / 14), f = (i % 14) / 14, h = (n) => a - ((n * 14 + 30) * s) % 33 + 8; p = Math.round(h(j) + (h(j + 1) - h(j)) * f); x.fillRect(i, HZ - p, 1, p); } }
    grad(["#4a3a72", "#3a2a5a", "#241838", "#0e0820"], HZ, 100, 18); for (let i = 0; i < 10; i++) box(x, "#5e4c90", 0, Math.round(HZ + i * i * 1.15), 170, 1);
    x.fillStyle = "#3a2a62"; for (let y = 0; y < 100; y++) for (let i = -12; i <= 12; i++) x.fillRect(Math.round(85 + i * (9 + y * 0.42)), HZ + y, 1, 1); return c;
  })();
  const panel = (x, y, w, h) => { box(g, "#000", x - 4, y - 4, w + 8, h + 8); box(g, BORDER, x - 2, y - 2, w + 4, h + 4); const l = g.createLinearGradient(0, y, 0, y + h); l.addColorStop(0, "#2a1a5a"); l.addColorStop(1, "#120a2a"); g.fillStyle = l; g.fillRect(x, y, w, h); };

  // ---------- the opps: d is the distance from Flipper, side is -1 left or 1 right
  const px = (f) => CX + f.side * f.d, live = (f) => f.st === "run" || f.st === "wind", reach = (f) => (f.boss ? REACH + 45 : REACH), near = (f) => (f.boss ? NEAR + 45 : NEAR);
  const travel = (sp) => (450 - REACH) / sp;
  function send(t, w) { // every opp steps into the light at their own moment, so two never have to be hit at once
    const s = STAGES[G.stage], at = Math.max(t + travel(s.sp), G.next + s.gap * (G.boss ? 1.3 : 1)); G.next = at;
    let side = Math.random() < 0.5 ? -1 : 1; if (side === G.same[0]) { if (++G.same[1] > 3) { side = -side; G.same = [side, 1]; } } else G.same = [side, 1];
    const tough = !(w && w.gold) && Math.random() < s.tough; G.foes.push({ side, d: REACH + s.sp * (at - t), sp: s.sp, hp: tough ? 2 : 1, tough, w, st: "run", k: 0, id: G.count++, row: G.count % 3 });
  }
  const fly = (f, power = 1) => Object.assign(f, { st: "fly", k: 0, x: px(f), y: 0, vx: f.side * (520 + Math.random() * 260) * power, vy: -(420 + Math.random() * 320), r: 0 });
  function ko(f) { fly(f, f.boss ? 0.8 : 1); G.opps++; const x = px(f); if (f.w) { const w = f.w; f.w = null; A.bite(w, x, FEET - 210); } else { G.score += 50; pop(HITS[Math.floor(Math.random() * 5)], x, FEET - 190, "#fff", 20); } }
  const star = (f, big) => G.stars.push({ x: CX + f.side * Math.min(f.d, REACH) * 0.86, y: FEET - (f.boss ? 170 : 115), k: 0, z: big ? 1.7 : 1, r: Math.random() * 6 });
  const hop = (f) => Object.assign(f, { st: "hop", k: 0, from: px(f), side: -f.side, to: REACH + (f.boss ? 110 : 40) });
  function strike(f) {
    star(f, f.boss || f.w?.gold); if (!calm) G.shake = Math.max(G.shake, f.boss ? 0.16 : 0.07); beep(f.boss ? 150 : 230, 45, 0.13, 0.07, "sawtooth"); f.hit = 0.16; f.hp--;
    if (f.hp > 0) { if (f.boss) { G.score += 150; pop("-1000", px(f), FEET - 330, "#fff", 24); if (Math.random() < 0.4) hop(f); else Object.assign(f, { st: "push", k: 0 }); } else { pop("AGAIN!", px(f), FEET - 200, "#b48aff", 16); hop(f); } return; }
    if (f.boss) { fly(f, 0.8); G.boss = null; G.opps++; G.score += f.boss.pts; G.beaten++; pop("-9999", CX, FEET - 420, "#fff", 40); pop("BIG OPP DOWN +" + f.boss.pts, CX, 200, "#3af0ff", 20); if (!calm) G.shake = 0.4; for (let i = 0; i < 4; i++) A.burst(px(f), FEET - 80 - i * 50, BORDER, 12); beep(300, 30, 0.7, 0.09, "sawtooth"); } else ko(f);
  }
  function swing(side) {
    const f = G.foes.filter((q) => live(q) && q.side === side && q.d <= reach(q)).sort((a, b) => a.d - b.d)[0]; G.left = side < 0;
    G.act = { k: 0, side, kind: G.swings++ % 3 === 2 ? "kick" : "punch", go: f ? Math.max(0, Math.min(f.d, REACH) - 130) : 24 };
    if (f) { G.cool = 0.15; strike(f); } else { G.cool = 0.34; G.streak = Math.max(0, G.streak - 2); pop("MISS", CX + side * 130, FEET - 190, "#8f88b8", 16); beep(180, 120, 0.08, 0.03, "triangle"); } // no wild swinging
  }
  const tap = (side) => { if (G.freeze > 0) return; if (G.cool > 0) G.want = { side, k: 0.16 }; else swing(side); };
  const drop = (f) => { if (f.w) { f.w = null; A.lost(1); } };
  function struck(f) { // an opp landed one
    drop(f); if (f.boss) Object.assign(f, { st: "push", k: 0 }); else Object.assign(f, { st: "back", k: 0 }); if (G.safe > 0) return;
    G.pips--; G.act = null; G.ouch = 0.32; G.left = f.side < 0; if (!calm) G.shake = 0.25; G.streak = 0; beep(160, 60, 0.25, 0.08, "square"); A.burst(CX, FEET - 120, "#ff5a6a", 12);
    if (G.pips > 0) { G.safe = 0.7; pop("-333", CX, FEET - 270, "#ff5a6a", 24); return; }
    G.fall = f.side; for (const q of G.foes) if (live(q) || q.st === "hop") { drop(q); if (!q.boss) Object.assign(q, { st: "back", k: 0 }); else Object.assign(q, { st: "push", k: 0 }); } A.die(1.2);
  }

  A.add({
    id: "opp-season", title: ["OPP", "SEASON"], ready: "opps on both sides", faster: "more opps coming", stages: STAGES, lineY: 130,
    lead: "Opps run in with your lyrics.\nHit them when they step into the light.", tip: "WINNING knocks out everybody.", words: "LYRICS WON", foes: "OPPS KO'D",
    touch: "On mobile? Tap the left side to hit left. Tap the right side to hit right.", desk: "Left and right arrows or A and D to hit. P to pause.\nOn mobile? Tap the left or right side.",
    load: async () => { const cut = (im, col, a) => { const c = canvas(im.width, im.height); c.getContext("2d").drawImage(im, 0, 0); return col ? A.tint(c, col, a) : c; }, im = {}; for (const k of ["idle", "hit", "down"]) im[k] = await Promise.all(D.goblin[k].map(A.loadImg)); GOB = Object.fromEntries([["red"], ["tough", "#4a2aff", 0.45], ["gold", "#ffd23a", 0.55], ["white", "#ffffff", 0.75]].map(([n, c, a]) => [n, Object.fromEntries(Object.entries(im).map(([k, v]) => [k, v.map((i) => cut(i, c, a))]))])); },
    fresh(s) { G = s; Object.assign(G, { foes: [], stars: [], next: 0, same: [0, 0], count: 0, swings: 0, cool: 0, want: null, act: null, ouch: 0, left: false, pips: 3, boss: null, met: 0, beaten: 0, flash: 0, fall: 1 }); },
    line(n) { const t = D.lyrics[n].s; BITES[n].forEach((s, i) => send(t, { line: n, i, t: s, gold: /^WINNING$/.test(s) })); },
    age(dt) {
      for (const f of G.foes) { f.k += dt; f.hit = Math.max(0, (f.hit || 0) - dt); if (f.st === "fly") { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 1700 * dt; f.r += f.side * 7 * dt; if (f.y > 0 && f.vy > 0) { f.y = 0; f.st = "down"; f.k = 0; } } else if (f.st === "back") f.d += 620 * dt; }
      G.foes = G.foes.filter((f) => !(f.st === "down" && f.k > 0.55) && !(f.st === "back" && f.d > 560)); for (const s of G.stars) s.k += dt; G.stars = G.stars.filter((s) => s.k < 0.16); G.flash = Math.max(0, G.flash - dt * 3); G.ouch = Math.max(0, G.ouch - dt);
    },
    stage() {}, steer(d) { if (d === 1) tap(-1); else if (d === 3) tap(1); }, tap(x) { tap(x < CX ? -1 : 1); },
    gold() { G.pips = 3; G.flash = 1; G.shake = calm ? 0 : 0.3; beep(200, 1300, 0.45, 0.07); for (const f of [...G.foes]) if ((live(f) || f.st === "hop") && f.d < 400) { star(f, true); if (f.boss) { f.hp = Math.max(1, f.hp - 2); f.hit = 0.2; if (live(f)) Object.assign(f, { st: "push", k: 0 }); } else ko(f); } },
    place() { G.pips = 3; G.cool = 0; G.want = null; G.act = null; },
    tick(dt, t) {
      const s = STAGES[G.stage]; if (G.act && (G.act.k += dt) > 0.26) G.act = null; G.cool -= dt; if (G.want && (G.want.k -= dt) < 0) G.want = null; if (G.cool <= 0 && G.want) { const q = G.want.side; G.want = null; swing(q); }
      if (G.met < 2 && t >= BOSSES[G.met].at) { const b = BOSSES[G.met++]; G.boss = { side: Math.random() < 0.5 ? -1 : 1, d: 520, sp: 190 + G.met * 15, hp: b.hp, st: "run", k: 0, boss: b, id: 0 }; G.foes.push(G.boss); G.banner = ["BIG OPP", "now we meet again"]; G.bannerT = 1.2; beep(90, 50, 0.8, 0.09, "sawtooth"); }
      if (G.boss && t > G.boss.boss.end) { G.boss.st = "back"; G.boss = null; }
      if (t > 1 && t < D.duration - 3 && G.next < t + travel(s.sp) - s.fill * (G.boss ? 1.2 : 1)) send(t, null);
      for (const f of [...G.foes]) {
        if (f.st === "run") { f.d -= f.sp * dt; if (f.d <= near(f)) { f.d = near(f); f.st = "wind"; f.k = 0; } }
        else if (f.st === "wind") { if (f.k > (f.boss ? 0.45 : 0.27)) { struck(f); if (G.freeze > 0) return; } }
        else if (f.st === "push") { f.d += 900 * dt * Math.max(0, 1 - f.k / 0.32); if (f.k > 0.42) f.st = "run"; }
        else if (f.st === "hop") { const q = Math.min(1, f.k / 0.42); f.x = f.from + (CX + f.side * f.to - f.from) * q; f.y = -Math.sin(q * Math.PI) * 230; if (q >= 1) { f.d = f.to; f.st = "run"; } }
      }
    },
    line1: () => BORDER,
    board(t, pulse) {
      g.imageSmoothingEnabled = false; g.drawImage(backdrop, 0, 0, W, BH); const bi = Math.max(0, A.last(D.beats, t));
      if (!calm) for (let i = 0; i < 18; i++) { const y = 920 - (G.time * (30 + (i * 37) % 60) + i * 173) % 920; box(g, i % 3 ? "#ff8a5a" : "#ffd27a", (i * 97) % 680 + Math.sin(G.time + i) * 14, y, 6, 6); }
      for (const side of [-1, 1]) { // the light on the floor
        const on = G.freeze <= 0 && G.foes.some((f) => live(f) && f.side === side && f.d <= reach(f)); g.fillStyle = on ? "rgba(255,226,120,.5)" : "rgba(160,140,255,.15)"; g.beginPath(); g.ellipse(CX, FEET - 4, REACH + 34, 48, 0, side < 0 ? Math.PI / 2 : -Math.PI / 2, side < 0 ? Math.PI * 1.5 : Math.PI / 2); g.fill(); g.strokeStyle = on ? "#ffe27a" : "rgba(180,160,255,.5)"; g.lineWidth = on ? 5 : 3; g.stroke();
        if (on && G.opps < 6 && G.bannerT <= 0) A.text("HIT!", CX + side * 180, FEET + 90, 30 + pulse * 4, "#ffe27a", "center", "#000");
      }
      const shade = (x, w) => { g.fillStyle = "rgba(10,4,24,.45)"; g.beginPath(); g.ellipse(x, FEET - 3, w, 12, 0, 0, 7); g.fill(); };
      g.imageSmoothingEnabled = true;
      for (const f of [...G.foes].sort((a, b) => (b.boss ? 1 : 0) - (a.boss ? 1 : 0) || b.d - a.d)) {
        const air = f.st === "fly" || f.st === "hop" || f.st === "down", x = air ? f.x : px(f), y = air ? f.y : f.st === "run" ? -Math.abs(Math.sin(f.k * 11 + f.id)) * 12 : 0; if (x < -260 || x > W + 260) continue;
        const set = GOB[f.hit > 0.08 ? "white" : f.w?.gold ? "gold" : f.tough ? "tough" : "red"], im = f.st === "down" ? set.down[0] : f.st === "fly" || f.st === "push" || f.hit > 0 ? set.hit[f.id % 2] : f.st === "wind" ? set.hit[0] : set.idle[(bi + f.id) % 4], z = (f.boss ? 1.45 : 0.74) * (f.st === "wind" ? 1 + Math.min(0.12, f.k * 0.4) : 1), w = im.width * z, h = im.height * z, pad = 22 * z;
        shade(x, (f.boss ? 120 : 62)); g.save(); g.translate(x, FEET + y); if ((air && f.st !== "hop" ? f.vx < 0 : f.side < 0) === false) g.scale(-1, 1); if (f.st === "fly") { g.translate(0, -h / 2); g.rotate(-Math.abs(f.r)); g.translate(0, h / 2); } if (f.st === "down" && f.k > 0.3) g.globalAlpha = Math.floor(f.k * 24) % 2 ? 0.2 : 1; g.drawImage(im, -w / 2, -h + pad, w, h); g.restore();
        if (f.st === "wind") A.text("!", x, FEET - (f.boss ? 400 : 215), 34, "#ff5a6a", "center", "#000");
      }
      // Flipper
      const z = 1.28; g.imageSmoothingEnabled = false;
      if (G.freeze > 0) { const q = 1.2 - G.freeze, fl = q < 0.45, im = SP.hurt[fl ? 0 : 1], x = CX - G.fall * Math.min(q, 0.45) * 200, y = fl ? -Math.sin(q / 0.45 * Math.PI) * 90 : 0; shade(x, 80); g.save(); g.translate(x, FEET + y); if (G.fall < 0) g.scale(-1, 1); g.drawImage(im, -im.width * z / 2, -im.height * z, im.width * z, im.height * z); g.restore(); }
      else {
        const a = G.act; let im, foot = 0.5, x = CX; if (G.ouch > 0) { im = SP.hit[2]; x -= (G.left ? -1 : 1) * 14; } else if (a) { const n = a.k < 0.02 ? 1 : a.k < 0.17 ? 2 : 3; im = SP[a.kind][n]; foot = FOOT[a.kind][n]; x += a.side * a.go * Math.sin(Math.min(1, a.k / 0.26) * Math.PI) ** 0.5; } else im = SP.guard[bi % 3];
        shade(x, 74); if (!(G.safe > 0 && G.time > 2.1 && Math.floor(G.time * 12) % 2)) { const h = im.height * z * (1 - pulse * 0.02), w = im.width * z; g.save(); g.translate(x, FEET); if (G.left) g.scale(-1, 1); g.drawImage(im, -w * foot, -h, w, h); g.restore(); }
      }
      for (const s of G.stars) { const e = s.k / 0.16; g.save(); g.translate(s.x, s.y); g.scale(s.z * (0.55 + e * 0.6), s.z * (0.55 + e * 0.6)); g.rotate(s.r); g.globalAlpha = 1 - e * e; for (let i = 0; i < 10; i++) { g.rotate(0.6283); box(g, i % 2 ? "#ffd84a" : "#fff", 26, -5, i % 2 ? 48 : 88, 10); } g.restore(); }
      g.imageSmoothingEnabled = true;
      for (const f of [...G.foes].sort((a, b) => b.d - a.d)) if (f.w && f.st !== "back") { const x = f.st === "hop" ? f.x : px(f); if (x < -30 || x > W + 30) continue; const y = FEET - 205 - f.row * 46 + (f.st === "hop" ? f.y * 0.5 : 0); g.strokeStyle = "rgba(255,226,122,.5)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x, FEET - 160); g.stroke(); A.drawWord(f.w, x, y - pulse * 3); }
      if (G.flash > 0) { g.fillStyle = `rgba(255,236,150,${G.flash * 0.6})`; g.fillRect(0, 0, W, BH); }
      // the two windows from the video
      const T = 15 * Math.min(1.3, A.S); panel(14, 14, 318, 48); A.text(G.boss ? "BIG OPP" : "OPPS KO", 26, 39, T, "#fff", "left"); if (G.boss) { box(g, "#000", 168, 28, 154, 20); const v = G.boss.hp / G.boss.boss.hp; box(g, v < 0.35 ? "#f04a4a" : "#5ae06a", 171, 31, 148 * v, 14); } else A.text(String(G.opps), 320, 39, T, BORDER, "right");
      panel(348, 14, 318, 48); A.text("FLIPPER", 360, 39, T, "#fff", "left"); A.text(String(Math.max(0, G.pips) * 333), 654, 39, T, G.pips < 2 ? "#f04a4a" : "#5ae06a", "right");
    },
    hero(c, ts) { c.imageSmoothingEnabled = false; c.drawImage(backdrop, 20, 60, 140, 165, 0, 0, 230, 270); c.imageSmoothingEnabled = true; const b = Math.floor(ts / 380) % 2, q = GOB.red.idle[b], f = fighter[b]; c.drawImage(q, -8, 128 + b * 3, q.width * 0.48, q.height * 0.48); c.drawImage(f, 88, 262 - 216, 216 * f.width / f.height, 216); },
    cardBg(x) { x.imageSmoothingEnabled = false; x.globalAlpha = 0.45; x.drawImage(backdrop, 20, 0, 129, 230, 0, 0, 1080, 1920); x.imageSmoothingEnabled = true; },
  });
})();
