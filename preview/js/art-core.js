var BWArtCore = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // ../../../tmp/bw-build/art-core.ts
  var art_core_exports = {};
  __export(art_core_exports, {
    bindJourney: () => bindJourney,
    drawEyeListen: () => drawEyeListen,
    drawNetworkSphere: () => drawNetworkSphere,
    drawOrbBurst: () => drawOrbBurst,
    drawPhaseLock: () => drawPhaseLock,
    drawStageExplore: () => drawStageExplore,
    drawStageRead: () => drawStageRead,
    drawStageRhythm: () => drawStageRhythm,
    drawWaveEvolve: () => drawWaveEvolve,
    journey: () => journey,
    masterClock: () => masterClock,
    stepJourney: () => stepJourney,
    viewProgress: () => viewProgress
  });
  var PAL = {
    cream: [245, 240, 230],
    warmWhite: [221, 221, 217],
    gold: [107, 140, 255],
    champagne: [208, 208, 208],
    aqua: [179, 179, 179],
    teal: [107, 140, 255],
    plum: [176, 176, 176],
    orchid: [179, 179, 179],
    ink: [16, 16, 16]
  };
  function rgba(c, a) {
    return "rgba(" + Math.round(c[0]) + "," + Math.round(c[1]) + "," + Math.round(c[2]) + "," + a + ")";
  }
  function mix(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  var MASTER_ORIGIN = typeof performance !== "undefined" ? performance.now() : 0;
  var MASTER_PERIOD = 6.6;
  var pointer = { x: 0.58, y: 0.42, tx: 0.58, ty: 0.42 };
  var artBound = false;
  var journey = {
    rush: 0,
    instant: 0,
    lastY: 0,
    lastT: 0,
    settle: 0
  };
  var sig = {
    seed: Math.random(),
    pace: 0,
    rhythm: 0.35,
    pauses: 0,
    reversals: 0,
    path: 0,
    curve: 0,
    taps: [],
    lastDir: 0,
    lastY: 0,
    lastScrollT: 0,
    stillSince: 0,
    paused: false,
    speeds: [],
    lastPX: 0.5,
    lastPY: 0.35,
    lastAng: 0
  };
  function clamp01(v) {
    return Math.max(0, Math.min(1, v));
  }
  function smoothstep(a, b, x) {
    const t = clamp01((x - a) / Math.max(1e-4, b - a));
    return t * t * (3 - 2 * t);
  }
  function viewProgress(el) {
    const r = el.getBoundingClientRect();
    const vh = window.innerHeight || 1;
    return clamp01((vh - r.top) / (vh + r.height));
  }
  function pageProgress() {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    return clamp01(window.scrollY / max);
  }
  function bindJourney() {
    if (artBound || typeof window === "undefined") return;
    artBound = true;
    journey.lastY = window.scrollY;
    journey.lastT = performance.now();
    sig.lastY = window.scrollY;
    sig.lastScrollT = performance.now();
    sig.stillSince = performance.now();
    window.addEventListener("pointermove", (e) => {
      const nx = e.clientX / Math.max(1, window.innerWidth);
      const ny = e.clientY / Math.max(1, window.innerHeight);
      pointer.tx = nx;
      pointer.ty = ny;
      const dx = nx - sig.lastPX;
      const dy = ny - sig.lastPY;
      const d = Math.hypot(dx, dy);
      if (d > 2e-3) {
        sig.path += d;
        const ang = Math.atan2(dy, dx);
        let da = ang - sig.lastAng;
        while (da > Math.PI) da -= Math.PI * 2;
        while (da < -Math.PI) da += Math.PI * 2;
        sig.curve += Math.abs(da) * Math.min(1, d * 8);
        sig.lastAng = ang;
        sig.lastPX = nx;
        sig.lastPY = ny;
      }
    }, { passive: true });
    window.addEventListener("pointerdown", (e) => {
      sig.taps.push({ x: e.clientX / Math.max(1, window.innerWidth), y: e.clientY / Math.max(1, window.innerHeight) });
      if (sig.taps.length > 12) sig.taps.shift();
    }, { passive: true });
    window.addEventListener("scroll", () => {
      const now = performance.now();
      const y = window.scrollY;
      const dt = Math.max(8, now - journey.lastT);
      const dy = y - journey.lastY;
      const speed = Math.abs(dy) / dt;
      journey.instant = speed;
      journey.lastY = y;
      journey.lastT = now;
      const dir = dy > 1 ? 1 : dy < -1 ? -1 : 0;
      if (dir !== 0 && sig.lastDir !== 0 && dir !== sig.lastDir) sig.reversals += 1;
      if (dir !== 0) sig.lastDir = dir;
      sig.pace += (speed - sig.pace) * 0.18;
      sig.speeds.push(speed);
      if (sig.speeds.length > 24) sig.speeds.shift();
      if (sig.speeds.length > 4) {
        const mean = sig.speeds.reduce((a, b) => a + b, 0) / sig.speeds.length;
        let v = 0;
        for (const sp of sig.speeds) v += (sp - mean) * (sp - mean);
        sig.rhythm = clamp01(Math.sqrt(v / sig.speeds.length) / 1.4);
      }
      sig.lastY = y;
      sig.lastScrollT = now;
      sig.stillSince = now;
      sig.paused = false;
    }, { passive: true });
  }
  function stepJourney(now) {
    const age = now - journey.lastT;
    const target = age > 90 ? 0 : Math.min(1, journey.instant / 1.6);
    const k = target > journey.rush ? 0.16 : 0.045;
    journey.rush += (target - journey.rush) * k;
    if (now - sig.stillSince > 420 && !sig.paused && sig.lastScrollT > 0) {
      sig.pauses += 1;
      sig.paused = true;
    }
    const base = document.getElementById("baseline");
    if (base) {
      const r = base.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      journey.settle = smoothstep(0.15, 0.72, (vh - r.top) / vh);
    }
  }
  function masterClock(now, m) {
    const time = m.reduced ? MASTER_PERIOD * 0.34 : (now - MASTER_ORIGIN) / 1e3;
    const u = (time / MASTER_PERIOD % 1 + 1) % 1;
    const phase = u * Math.PI * 2;
    const breath = 0.5 - 0.5 * Math.cos(phase);
    const rush = m.reduced ? 0 : clamp01(m.rush);
    const pageP = m.reduced ? 0.55 : pageProgress();
    const load = clamp01(0.2 + pageP * 0.8 + rush * 0.22);
    return { time, u, phase, h2: phase * 2, breath, rush, pageP, load };
  }
  var grainTile = null;
  function grain(ctx, w, h, alpha) {
    if (!grainTile) {
      grainTile = document.createElement("canvas");
      grainTile.width = 128;
      grainTile.height = 128;
      const g = grainTile.getContext("2d");
      if (g) {
        const img = g.createImageData(128, 128);
        let s = 1337;
        for (let i = 0; i < img.data.length; i += 4) {
          s = s * 16807 % 2147483647;
          const v = (s & 255) > 128 ? 255 : 0;
          img.data[i] = v;
          img.data[i + 1] = v;
          img.data[i + 2] = v;
          img.data[i + 3] = 24;
        }
        g.putImageData(img, 0, 0);
      }
    }
    ctx.save();
    ctx.globalAlpha = alpha;
    const pat = ctx.createPattern(grainTile, "repeat");
    if (pat) {
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
  }
  function ground(ctx, w, h, color) {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
  }
  function glow(ctx, x, y, r, col, alpha) {
    if (r < 0.5 || alpha <= 2e-3) return;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(col, alpha));
    g.addColorStop(0.45, rgba(col, alpha * 0.36));
    g.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  function disc(ctx, x, y, r, col, alpha = 0.96) {
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0.6, r), 0, Math.PI * 2);
    ctx.fillStyle = rgba(col, alpha);
    ctx.fill();
  }
  function poly(ctx, pts, width, col, alpha) {
    if (pts.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.strokeStyle = rgba(col, alpha);
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
  }
  function organicRing(ctx, cx, cy, rx, ry, col, alpha, width, phase, wobble = 0.03, seed = 0) {
    if (rx < 1 || alpha <= 5e-3) return;
    const steps = 60;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const a = i / steps * Math.PI * 2;
      const mod = 1 + Math.sin(a * 2 + phase + seed) * wobble + Math.cos(a * 3 - phase * 0.7 + seed * 1.7) * wobble * 0.55;
      const x = cx + Math.cos(a) * rx * mod;
      const y = cy + Math.sin(a) * ry * mod;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = rgba(col, alpha);
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function noteDot(ctx, x, y, r, col, alpha = 0.95) {
    glow(ctx, x, y, r * 3.8, col, alpha * 0.42);
    disc(ctx, x, y, r, col, alpha);
    disc(ctx, x, y, r * 0.45, PAL.cream, alpha * 0.9);
  }
  function samplePoly(pts, u) {
    const n = pts.length - 1;
    if (n <= 0) return pts[0] || [0, 0];
    const f = clamp01(u) * n;
    const i = Math.min(n - 1, Math.floor(f));
    const t = f - i;
    return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t];
  }
  function signalRibbon(ctx, pts, width, col, alpha, travelPhase, noteCount, noteR, noteCol = PAL.cream) {
    poly(ctx, pts, width * 2.8, col, alpha * 0.16);
    poly(ctx, pts, width, col, alpha);
    for (let i = 0; i < noteCount; i++) {
      const u = ((travelPhase + i / Math.max(1, noteCount)) % 1 + 1) % 1;
      const env = Math.sin(u * Math.PI);
      const [nx, ny] = samplePoly(pts, u);
      noteDot(ctx, nx, ny, noteR * (0.68 + env * 0.45), noteCol, alpha * (0.35 + env * 0.65));
    }
  }
  function handoffPort(ctx, x, y, col, pulse, dir, w) {
    glow(ctx, x, y, Math.min(w * 0.12, 30) * (0.8 + pulse * 0.3), col, 0.22 + pulse * 0.12);
    const len = 20;
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const u = i / 10;
      const yy = dir === 1 ? y + u * len : y - (1 - u) * len;
      const xx = x + Math.sin(u * Math.PI * 2 + pulse * 4) * 3 * (1 - u * 0.5);
      pts.push([xx, yy]);
    }
    poly(ctx, pts, 1.3, col, 0.4 + pulse * 0.25);
    const [dx, dy] = samplePoly(pts, pulse % 1);
    noteDot(ctx, dx, dy, 2.2, PAL.cream, 0.7);
  }
  function drawDumbbell(ctx, cx, cy, halfSpan, orbR, stemW, opts = {}) {
    var _a;
    const sway = opts.sway || 0;
    const comp = opts.compress || 0;
    const pulse = (_a = opts.pulse) != null ? _a : 0.5;
    const span = halfSpan * (1 - comp * 0.14);
    const upperY = cy - span;
    const lowerY = cy + span;
    ctx.strokeStyle = rgba(PAL.cream, 1);
    ctx.lineWidth = stemW;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx + sway, upperY + orbR * 0.65);
    ctx.lineTo(cx - sway, lowerY - orbR * 0.65);
    ctx.stroke();
    const neck = (orbY, dir, ox) => {
      const bx = cx + ox * 0.18;
      const by = cy + dir * span * 0.18;
      const mx = cx + ox * 0.65;
      ctx.beginPath();
      ctx.moveTo(bx - stemW * 0.5, by);
      ctx.bezierCurveTo(
        mx - stemW * 0.48,
        orbY - dir * orbR * 1.15,
        cx + ox - orbR * 0.42,
        orbY - dir * orbR * 0.72,
        cx + ox - orbR * 0.16,
        orbY - dir * orbR * 0.15
      );
      ctx.lineTo(cx + ox + orbR * 0.16, orbY - dir * orbR * 0.15);
      ctx.bezierCurveTo(
        cx + ox + orbR * 0.42,
        orbY - dir * orbR * 0.72,
        mx + stemW * 0.48,
        orbY - dir * orbR * 1.15,
        bx + stemW * 0.5,
        by
      );
      ctx.closePath();
      ctx.fillStyle = rgba(PAL.cream, 1);
      ctx.fill();
    };
    neck(upperY, -1, sway);
    neck(lowerY, 1, -sway);
    const orb = (ox, oy, p) => {
      const r = orbR * (0.96 + p * 0.06);
      glow(ctx, ox, oy, r * 2.1, PAL.cream, 0.08 + p * 0.12);
      disc(ctx, ox, oy, r, PAL.cream, 1);
    };
    orb(cx + sway, upperY, pulse);
    orb(cx - sway, lowerY, 1 - pulse);
    if (opts.beadT !== void 0) {
      const bt = clamp01(opts.beadT);
      const y0 = lowerY - orbR * 0.85;
      const y1 = upperY + orbR * 0.85;
      noteDot(ctx, cx - sway + 2 * sway * bt, y0 + (y1 - y0) * bt, Math.max(2.1, stemW * 0.8), opts.beadCol || PAL.gold, 0.96);
    }
  }
  function drawTower(ctx, cx, baseY, height, scale, phase, ringCol, opts = {}) {
    var _a, _b, _c;
    const sway = opts.sway || 0;
    const pulse = (_a = opts.pulse) != null ? _a : 0.5 - 0.5 * Math.cos(phase);
    const topY = baseY - height;
    const midY = baseY - height * 0.48;
    const stemW = Math.max(1.8, 3 * scale);
    const crownR = Math.max(4.5, 8.4 * scale);
    const rCount = (_b = opts.ringCount) != null ? _b : 3;
    const rSpan = (_c = opts.ringSpan) != null ? _c : height * 0.42;
    for (let i = 0; i < rCount; i++) {
      const flow = ((phase / (Math.PI * 2) + i / rCount) % 1 + 1) % 1;
      const rx = crownR * 1.4 + flow * rSpan;
      const ry = rx * 0.26;
      const env = Math.sin(flow * Math.PI);
      const col = i % 2 === 0 ? ringCol : opts.accentCol || PAL.gold;
      organicRing(ctx, cx + sway, topY + crownR * 0.3, rx, ry, col, 0.6 * (0.28 + env * 0.72), Math.max(1, 1.7 * scale * (1 - flow * 0.45)), phase + i, 0.03, i * 1.3);
      if (opts.showNotes && i < 2) {
        const a = phase * (i === 0 ? 1 : -1) + i * 2.1;
        noteDot(ctx, cx + sway + Math.cos(a) * rx, topY + crownR * 0.3 + Math.sin(a) * ry, Math.max(1.8, 2.4 * scale), col, 0.85 * env);
      }
    }
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx + sway * 0.45, midY, cx + sway, topY);
    ctx.strokeStyle = rgba(PAL.cream, 0.94);
    ctx.lineWidth = stemW;
    ctx.lineCap = "round";
    ctx.stroke();
    glow(ctx, cx + sway, topY, crownR * 2.3, PAL.cream, 0.1 + pulse * 0.14);
    disc(ctx, cx, baseY, crownR * 0.76, PAL.cream, 0.96);
    disc(ctx, cx + sway * 0.45, midY, crownR * 0.6 * (0.94 + pulse * 0.08), PAL.cream, 0.96);
    disc(ctx, cx + sway, topY, crownR * (0.95 + pulse * 0.08), PAL.cream, 1);
    return { topX: cx + sway, topY, midX: cx + sway * 0.45, midY };
  }
  function drawEyeListen(ctx, w, h, now, _mobile, m) {
    ground(ctx, w, h, "#1C1C1C");
    const c = masterClock(now, m);
    const cx = w * 0.5;
    const cy = h * 0.5;
    const minD = Math.min(w, h);
    const lookX = m.reduced ? 0 : (pointer.x - 0.5) * minD * 0.045;
    const lookY = m.reduced ? 0 : (pointer.y - 0.5) * minD * 0.03;
    handoffPort(ctx, cx, 0, PAL.gold, c.u, 1, w);
    handoffPort(ctx, cx, h, PAL.aqua, (c.u + 0.5) % 1, -1, w);
    glow(ctx, cx, cy, minD * 0.44, PAL.teal, 0.34 + c.breath * 0.14);
    glow(ctx, cx + lookX, cy + lookY, minD * 0.24, PAL.gold, 0.2 + c.breath * 0.12);
    const eyeW = minD * 0.42;
    const eyeH = minD * (0.21 + c.breath * 0.035);
    for (const dir of [-1, 1]) {
      const pts = [];
      for (let i = 0; i <= 48; i++) {
        const u = i / 48;
        const x = cx - eyeW + u * eyeW * 2;
        const arch = Math.sin(u * Math.PI);
        const y = cy + dir * arch * eyeH + Math.sin(u * Math.PI * 3 - c.phase) * 2.5 * arch;
        pts.push([x, y]);
      }
      poly(ctx, pts, 1.8, dir === -1 ? PAL.gold : PAL.aqua, 0.72);
      for (let b = 0; b < 15; b++) {
        const u = (b + 0.5) / 15;
        const [bx, by] = samplePoly(pts, u);
        const env = Math.sin(u * Math.PI);
        const drift = Math.sin(c.phase + b * 1.3) * 4;
        const br = (2.4 + b % 4 * 1.5) * (0.55 + env * 0.65);
        const col = b % 3 === 0 ? PAL.aqua : b % 3 === 1 ? PAL.gold : PAL.plum;
        ctx.beginPath();
        ctx.arc(bx, by + dir * (4 + b % 3 * 4) + drift, br, 0, Math.PI * 2);
        ctx.fillStyle = rgba(col, 0.18 + env * 0.26);
        ctx.fill();
        ctx.strokeStyle = rgba(col, 0.65 + env * 0.25);
        ctx.lineWidth = 1.1;
        ctx.stroke();
        disc(ctx, bx - br * 0.28, by + dir * (4 + b % 3 * 4) + drift - br * 0.28, br * 0.22, PAL.cream, 0.7);
      }
    }
    for (let i = 0; i < 4; i++) {
      const flow = ((c.u + i / 4) % 1 + 1) % 1;
      const r = minD * (0.07 + flow * 0.16);
      const col = i % 2 === 0 ? PAL.aqua : PAL.gold;
      organicRing(ctx, cx + lookX, cy + lookY, r, r * 0.92, col, Math.sin(flow * Math.PI) * 0.78, 1.5, c.phase + i, 0.025, i);
    }
    drawDumbbell(ctx, cx + lookX, cy + lookY, minD * 0.088, minD * 0.028, 2.2, {
      compress: c.breath * 0.25,
      pulse: c.breath,
      beadT: c.u,
      beadCol: PAL.gold
    });
    grain(ctx, w, h, 0.03);
  }
  function drawOrbBurst(ctx, w, h, now, mobile, m) {
    ground(ctx, w, h, "#262626");
    const c = masterClock(now, m);
    const cx = w * 0.5;
    const cy = h * 0.5;
    const minD = Math.min(w, h);
    const burst = m.reduced ? 0.65 : clamp01(0.35 + c.breath * 0.55 + m.p * 0.25);
    handoffPort(ctx, cx, 0, PAL.aqua, c.u, 1, w);
    handoffPort(ctx, cx, h, PAL.gold, (c.u + 0.5) % 1, -1, w);
    glow(ctx, cx, cy, minD * 0.65, PAL.aqua, 0.24 + burst * 0.15);
    glow(ctx, cx, cy, minD * 0.36, PAL.gold, 0.18 + burst * 0.14);
    for (let i = 0; i < 5; i++) {
      const flow = ((c.u + i / 5) % 1 + 1) % 1;
      const rx = minD * 0.16 + flow * w * 0.44;
      const env = Math.sin(flow * Math.PI);
      const col = i % 3 === 0 ? PAL.gold : i % 3 === 1 ? PAL.aqua : PAL.plum;
      organicRing(ctx, cx, cy, rx, Math.min(h * 0.42, rx * 0.28), col, 0.52 * env, 1.7 - flow * 0.7, c.phase + i, 0.03, i);
    }
    const orbCount = mobile ? 32 : 52;
    for (let i = 0; i < orbCount; i++) {
      const ang = i * 2.399963 + c.phase * 0.08;
      const flow = ((c.u * 0.85 + i % 13 / 13) % 1 + 1) % 1;
      const dist = minD * 0.1 + flow * (w * 0.42) * (0.45 + i % 5 * 0.14);
      const ox = cx + Math.cos(ang) * dist;
      const oy = cy + Math.sin(ang) * dist * 0.46;
      const env = Math.sin(flow * Math.PI);
      const r = (2 + i % 5 * 1.65) * (0.55 + env * 0.65);
      const col = i % 4 === 0 ? PAL.gold : i % 4 === 1 ? PAL.aqua : i % 4 === 2 ? PAL.plum : PAL.champagne;
      glow(ctx, ox, oy, r * 2.6, col, 0.22 * env);
      disc(ctx, ox, oy, r, col, 0.78 * env);
    }
    drawDumbbell(ctx, cx, cy, minD * 0.24, minD * 0.068, Math.max(2.6, minD * 0.014), {
      sway: Math.sin(c.phase) * 3,
      compress: burst * 0.75,
      pulse: burst,
      beadT: c.u,
      beadCol: PAL.gold
    });
    grain(ctx, w, h, 0.03);
  }
  function drawStageRead(ctx, w, h, now, _mobile, m) {
    ground(ctx, w, h, "#1C1C1C");
    const c = masterClock(now, m);
    const minD = Math.min(w, h);
    const tune = m.reduced ? 0.72 : smoothstep(0.08, 0.85, c.breath);
    const detune = (1 - tune) * 1.3;
    handoffPort(ctx, w * 0.5, 0, PAL.gold, c.u, 1, w);
    handoffPort(ctx, w * 0.5, h, PAL.aqua, (c.u + 0.5) % 1, -1, w);
    for (let gy = 0; gy < 5; gy++) {
      for (let gx = 0; gx < 7; gx++) {
        const px = w * (0.14 + gx / 6 * 0.72);
        const py = h * (0.18 + gy / 4 * 0.42);
        const wave = 0.5 + 0.5 * Math.sin(gx * 0.7 - c.phase + gy * 0.5);
        disc(ctx, px, py, 1.3 + wave * 1.6, gx % 2 === 0 ? PAL.aqua : PAL.gold, 0.16 + wave * 0.24);
      }
    }
    const baseY = h * 0.84;
    const scale = minD / 260;
    const tL = drawTower(ctx, w * 0.28, baseY, h * 0.39, scale * 0.94, c.phase - detune, PAL.aqua, {
      ringCount: 3,
      ringSpan: minD * 0.26,
      sway: Math.sin(c.phase - detune) * 4,
      accentCol: PAL.gold,
      showNotes: true
    });
    const tR = drawTower(ctx, w * 0.72, baseY, h * 0.49, scale * 1.02, c.phase + detune * 0.7, PAL.plum, {
      ringCount: 3,
      ringSpan: minD * 0.27,
      sway: Math.sin(c.phase + detune * 0.7) * 4,
      accentCol: PAL.gold,
      showNotes: true
    });
    for (let wIdx = 0; wIdx < 2; wIdx++) {
      const pts = [];
      const x0 = wIdx === 0 ? tL.topX : tL.midX;
      const y0 = wIdx === 0 ? tL.topY : tL.midY;
      const x1 = wIdx === 0 ? tR.topX : tR.topX;
      const y1 = wIdx === 0 ? tR.topY : tR.midY + 6;
      const arch = wIdx === 0 ? -18 : 16;
      for (let i = 0; i <= 36; i++) {
        const u = i / 36;
        const env = Math.sin(u * Math.PI);
        const y = y0 + (y1 - y0) * u + arch * env + Math.sin(u * Math.PI * (2 + wIdx) - c.phase) * 11 * env;
        pts.push([x0 + (x1 - x0) * u, y]);
      }
      signalRibbon(ctx, pts, 1.9 - wIdx * 0.35, mix(wIdx === 0 ? PAL.aqua : PAL.plum, PAL.gold, tune * 0.75), 0.6 + tune * 0.34, (c.u + wIdx * 0.5) % 1, 2, 2.5, PAL.cream);
    }
    grain(ctx, w, h, 0.03);
  }
  function drawStageExplore(ctx, w, h, now, _mobile, m) {
    ground(ctx, w, h, "#262626");
    const c = masterClock(now, m);
    const minD = Math.min(w, h);
    const cx = w * 0.5;
    const cy = h * 0.5;
    const loadAmp = m.reduced ? 0.68 : clamp01(0.28 + c.breath * 0.58 + c.load * 0.2);
    handoffPort(ctx, cx, 0, PAL.gold, c.u, 1, w);
    handoffPort(ctx, cx, h, PAL.gold, (c.u + 0.5) % 1, -1, w);
    const cols = [PAL.plum, PAL.aqua, PAL.gold, PAL.aqua, PAL.plum];
    const spread = h * (0.14 + loadAmp * 0.23);
    for (let b = -2; b <= 2; b++) {
      const idx = b + 2;
      const pts = [];
      for (let i = 0; i <= 52; i++) {
        const u = i / 52;
        const env = Math.sin(u * Math.PI);
        const y = cy + b / 2 * spread * (0.35 + env * 0.65) + Math.sin(u * Math.PI * (2.6 + Math.abs(b) * 0.9) - c.phase + b * 0.6) * minD * (0.04 + loadAmp * 0.06) * env;
        pts.push([w * 0.05 + w * 0.9 * u, y]);
      }
      signalRibbon(ctx, pts, b === 0 ? 2.5 : 1.5, cols[idx], b === 0 ? 0.9 : 0.52 + loadAmp * 0.3, (c.u + idx * 0.19) % 1, b === 0 ? 3 : 2, b === 0 ? 3 : 2.1, b === 0 ? PAL.cream : cols[idx]);
    }
    for (let i = 0; i < 4; i++) {
      const flow = ((c.u + i / 4) % 1 + 1) % 1;
      const rx = minD * (0.12 + flow * (0.36 + loadAmp * 0.18));
      organicRing(ctx, cx, cy, rx, rx * 0.25, i % 2 === 0 ? PAL.gold : PAL.aqua, 0.7 * Math.sin(flow * Math.PI), 2.1 - flow * 0.9, c.phase + i, 0.03, i + 3);
    }
    drawDumbbell(ctx, cx, cy, minD * 0.23, minD * 0.07, Math.max(2.8, minD * 0.016), {
      sway: Math.sin(c.phase) * 3,
      compress: loadAmp * 0.85,
      pulse: loadAmp,
      beadT: c.u,
      beadCol: PAL.gold
    });
    grain(ctx, w, h, 0.03);
  }
  function drawStageRhythm(ctx, w, h, now, _mobile, m) {
    ground(ctx, w, h, "#1C1C1C");
    const c = masterClock(now, m);
    const minD = Math.min(w, h);
    const cx = w * 0.5;
    const cy = h * 0.5;
    const baseY = h * 0.83;
    const scale = minD / 270;
    const sway = Math.sin(c.phase) * 4;
    handoffPort(ctx, cx, 0, PAL.gold, c.u, 1, w);
    handoffPort(ctx, cx, h, PAL.plum, (c.u + 0.5) % 1, -1, w);
    const tL = drawTower(ctx, w * 0.24, baseY, h * 0.36, scale * 0.88, c.phase, PAL.aqua, { ringCount: 3, ringSpan: minD * 0.22, sway, pulse: c.breath, accentCol: PAL.gold });
    const tC = drawTower(ctx, cx, baseY, h * 0.48, scale * 1.05, c.phase, PAL.gold, { ringCount: 4, ringSpan: minD * 0.28, sway, pulse: c.breath, accentCol: PAL.aqua });
    const tR = drawTower(ctx, w * 0.76, baseY, h * 0.36, scale * 0.88, c.phase, PAL.plum, { ringCount: 3, ringSpan: minD * 0.22, sway, pulse: c.breath, accentCol: PAL.gold });
    const loopPts = [];
    for (let i = 0; i <= 88; i++) {
      const a = i / 88 * Math.PI * 2;
      loopPts.push([cx + Math.sin(a) * w * 0.34, cy - h * 0.03 + Math.sin(a * 2) * h * 0.16 * (0.85 + c.breath * 0.22)]);
    }
    signalRibbon(ctx, loopPts, 2.2, PAL.gold, 0.88, c.u, 6, 2.9, PAL.cream);
    for (const [nx, ny] of [[(tL.topX + tC.topX) * 0.5, (tL.topY + tC.topY) * 0.5], [(tC.topX + tR.topX) * 0.5, (tC.topY + tR.topY) * 0.5]]) {
      glow(ctx, nx, ny, 22 * (0.7 + c.breath * 0.5), PAL.gold, 0.38 + c.breath * 0.3);
      noteDot(ctx, nx, ny, 3.1, PAL.cream, 0.95);
    }
    grain(ctx, w, h, 0.03);
  }
  var SPHERE_NODES = [];
  (() => {
    const N = 46;
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - i / (N - 1) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * i;
      SPHERE_NODES.push([Math.cos(theta) * r, y, Math.sin(theta) * r]);
    }
  })();
  function drawNetworkSphere(ctx, w, h, now, m) {
    ctx.clearRect(0, 0, w, h);
    const c = masterClock(now, m);
    const cx = w * 0.5;
    const cy = h * 0.5;
    const R = Math.min(w, h) * 0.42;
    glow(ctx, cx, cy, R * 1.15, PAL.teal, 0.24 + c.breath * 0.1);
    glow(ctx, cx, cy, R * 0.68, PAL.gold, 0.14 + c.breath * 0.1);
    const rotY = m.reduced ? 0.55 : c.time * 0.22 + (pointer.x - 0.5) * 0.45;
    const rotX = 0.24 + (pointer.y - 0.5) * 0.22;
    const cyR = Math.cos(rotY), syR = Math.sin(rotY);
    const cxR = Math.cos(rotX), sxR = Math.sin(rotX);
    const proj = SPHERE_NODES.map(([nx, ny, nz]) => {
      const x1 = nx * cyR - nz * syR;
      const z1 = nx * syR + nz * cyR;
      const y2 = ny * cxR - z1 * sxR;
      const z2 = ny * sxR + z1 * cxR;
      const persp = 1 / (1 - z2 * 0.22);
      const pulseR = R * (0.96 + c.breath * 0.05);
      return { x: cx + x1 * pulseR * persp, y: cy + y2 * pulseR * persp, z: z2 };
    });
    for (let i = 0; i < proj.length; i++) {
      for (let j = i + 1; j < proj.length; j++) {
        const [ax, ay, az] = SPHERE_NODES[i];
        const [bx, by, bz] = SPHERE_NODES[j];
        const d = Math.hypot(ax - bx, ay - by, az - bz);
        if (d < 0.66) {
          const depth = (proj[i].z + proj[j].z) * 0.5;
          const alpha = clamp01((depth + 1.1) / 2.1) * 0.36;
          ctx.beginPath();
          ctx.moveTo(proj[i].x, proj[i].y);
          ctx.lineTo(proj[j].x, proj[j].y);
          ctx.strokeStyle = rgba((i + j) % 3 === 0 ? PAL.gold : PAL.aqua, alpha);
          ctx.lineWidth = depth > 0 ? 1.15 : 0.75;
          ctx.stroke();
        }
      }
    }
    const order = proj.map((p, idx) => ({ p, idx })).sort((a, b) => a.p.z - b.p.z);
    for (const { p, idx } of order) {
      const front = clamp01((p.z + 1) / 2);
      const nr = (1.6 + front * 2.8) * (0.92 + c.breath * 0.14);
      const col = idx % 5 === 0 ? PAL.gold : idx % 3 === 0 ? PAL.aqua : PAL.cream;
      disc(ctx, p.x, p.y, nr, col, 0.22 + front * 0.74);
    }
    const vDensity = clamp01(sig.pace * 0.7 + sig.path * 0.15);
    const vLobes = 4 + Math.round(vDensity * 3);
    const vPhase = sig.seed * Math.PI * 2 + sig.reversals * 0.8;
    const vPts = [];
    for (let i = 0; i <= 88; i++) {
      const a = i / 88 * Math.PI * 2;
      const mod = 1 + Math.sin(a * vLobes + c.phase + vPhase) * (0.06 + clamp01(sig.curve / 10) * 0.06);
      const rx = R * 1.07 * mod;
      const ry = R * 0.36 * mod;
      vPts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    }
    signalRibbon(ctx, vPts, 1.9, PAL.gold, 0.82, c.u, 4, 2.8, PAL.cream);
    drawDumbbell(ctx, cx, cy, R * 0.44, R * 0.076, 2.4, {
      sway: Math.sin(c.phase) * 2,
      compress: c.breath * 0.18,
      pulse: c.breath
    });
  }
  function drawWaveEvolve(ctx, w, h, now, mobile, m) {
    ground(ctx, w, h, "#262626");
    const c = masterClock(now, m);
    const sec = document.getElementById("wavelength");
    let e = 1;
    if (!m.reduced && sec) {
      const r = sec.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      e = smoothstep(0, 1, (vh * 0.8 - r.top) / (vh * 0.3 + r.height * 0.5));
    }
    const x0 = mobile ? w * 0.05 : w * 0.04;
    const x1 = mobile ? w * 0.95 : w * 0.96;
    const cy = h * 0.5;
    const span = x1 - x0;
    const front = x0 + span * (0.05 + 0.95 * e);
    const stages = mobile ? [0.17, 0.5, 0.83] : [0.17, 0.5, 0.83];
    const guide = [];
    for (let i = 0; i <= 80; i++) {
      const u = i / 80;
      guide.push([x0 + span * u, cy + Math.sin(u * Math.PI * 2 - c.phase) * 1.2]);
    }
    poly(ctx, guide, 1.2, PAL.cream, 0.2);
    const reveal = (x) => 1 - smoothstep(front - span * 0.06, front + span * 0.05, x);
    const layers = [
      { start: 0, amp: 0.035, freq: 2.2, col: PAL.gold, width: 2, off: 0, notes: 4 },
      { start: 0.26, amp: 0.12, freq: 3.1, col: PAL.aqua, width: 1.5, off: 0.9, notes: 3 },
      { start: 0.3, amp: 0.12, freq: 2.6, col: PAL.plum, width: 1.4, off: -0.9, notes: 3 },
      { start: 0.56, amp: 0.22, freq: 4.2, col: PAL.champagne, width: 1.2, off: 1.7, notes: 3 },
      { start: 0.6, amp: 0.22, freq: 3.6, col: PAL.aqua, width: 1.1, off: -1.7, notes: 3 },
      { start: 0.78, amp: 0.31, freq: 5.1, col: PAL.gold, width: 1, off: 2.4, notes: 2 },
      { start: 0.8, amp: 0.31, freq: 4.6, col: PAL.plum, width: 1, off: -2.4, notes: 2 }
    ];
    const maxAmp = h * (mobile ? 0.36 : 0.4);
    layers.forEach((L, li) => {
      const pts = [];
      const alphas = [];
      const steps = 150;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = x0 + span * u;
        const grow = smoothstep(L.start, Math.min(1, L.start + 0.34), u);
        const env = Math.sin(u * Math.PI * L.freq - c.phase + L.off);
        const band = L.amp * grow * (0.86 + c.breath * 0.22);
        const y = cy + env * maxAmp * band + Math.sin(u * Math.PI) * L.off * maxAmp * 0.08 * grow;
        pts.push([x, y]);
        alphas.push(reveal(x) * (li === 0 ? 1 : grow));
      }
      for (let i = 1; i < pts.length; i++) {
        const a = Math.min(alphas[i - 1], alphas[i]);
        if (a <= 0.01) continue;
        ctx.beginPath();
        ctx.moveTo(pts[i - 1][0], pts[i - 1][1]);
        ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.strokeStyle = rgba(L.col, (li === 0 ? 0.92 : 0.62) * a);
        ctx.lineWidth = L.width;
        ctx.lineCap = "round";
        ctx.stroke();
      }
      for (let n = 0; n < L.notes; n++) {
        const u = ((c.u + n / L.notes + li * 0.13) % 1 + 1) % 1;
        const [nx, ny] = samplePoly(pts, u);
        const idx = Math.min(pts.length - 1, Math.round(u * (pts.length - 1)));
        const a = alphas[idx];
        if (a > 0.05) noteDot(ctx, nx, ny, li === 0 ? 2.6 : 2, li === 0 ? PAL.cream : L.col, 0.9 * a);
      }
    });
    stages.forEach((sx, i) => {
      const x = x0 + span * sx;
      const a = reveal(x);
      if (a <= 0.02) return;
      const pulseT = ((c.u - i * 0) % 1 + 1) % 1;
      const pulse = 0.5 - 0.5 * Math.cos(c.phase);
      ctx.save();
      ctx.globalAlpha = a;
      for (let k = 0; k < 2; k++) {
        const flow = (pulseT + k / 2) % 1;
        const rr = (8 + flow * (26 + i * 22)) * (mobile ? 0.8 : 1);
        organicRing(ctx, x, cy, rr, rr * 0.42, i === 2 ? PAL.gold : PAL.aqua, Math.sin(flow * Math.PI) * 0.55, 1.2, c.phase + k, 0.03, k + i);
      }
      const hs = (mobile ? 26 : 38) * (0.8 + i * 0.12);
      drawDumbbell(ctx, x, cy, hs, hs * 0.27, Math.max(2, hs * 0.06), {
        compress: pulse * (0.3 + i * 0.25),
        pulse,
        beadT: c.u,
        beadCol: PAL.gold
      });
      ctx.restore();
    });
    if (!m.reduced && e < 0.995) {
      glow(ctx, front, cy, 26, PAL.gold, 0.3);
    }
    grain(ctx, w, h, 0.03);
  }
  var phaseLockBorn = 0;
  function drawPhaseLock(ctx, w, h, now, mobile, m) {
    ground(ctx, w, h, "#262626");
    const c = masterClock(now, m);
    const stage = document.querySelector(".ea-wpage-stage");
    let scrollSettle = 0;
    if (stage) {
      const r = stage.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      scrollSettle = smoothstep(0, 1, (vh * 0.95 - r.top) / (vh * 0.62));
    }
    if (!m.reduced && stage) {
      const r = stage.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      if (r.top < vh * 0.95 && r.bottom > 0) {
        if (!phaseLockBorn) phaseLockBorn = now;
      }
    }
    const timed = phaseLockBorn ? clamp01((now - phaseLockBorn) / (MASTER_PERIOD * 2e3)) : 0;
    const settle = m.reduced ? 1 : clamp01(Math.max(scrollSettle, timed));
    const cx = w * 0.5;
    const cy = h * 0.52;
    const pulse = c.breath;
    drawDumbbell(ctx, cx, cy, (mobile ? 46 : 68) * (0.96 + pulse * 0.04), mobile ? 13 : 18, 3.2, {
      compress: pulse * 0.35,
      pulse,
      beadT: c.u,
      beadCol: PAL.gold
    });
    const receivers = mobile ? 4 : 6;
    for (let i = 0; i < receivers; i++) {
      const ang = -Math.PI * 0.92 + i / (receivers - 1) * Math.PI * 1.84;
      const radX = w * (mobile ? 0.36 : 0.38);
      const radY = h * (mobile ? 0.32 : 0.34);
      const x = cx + Math.cos(ang) * radX;
      const y = cy + Math.sin(ang) * radY * 0.72;
      const offset = (i - (receivers - 1) / 2) * 0.85;
      const local = c.phase + offset * (1 - settle);
      const wobble = Math.sin(local);
      organicRing(ctx, x, y, 16 + settle * 10 + pulse * 3, 8 + settle * 5, i % 2 === 0 ? PAL.aqua : PAL.plum, 0.35 + settle * 0.45, 1.3, local, 0.04, i + 2);
      disc(ctx, x + wobble * (1 - settle) * 16, y + Math.cos(local) * (1 - settle) * 6, 3.2 + settle * 1.4, settle > 0.82 ? PAL.gold : PAL.cream, 0.92);
      const pts = [];
      for (let k = 0; k <= 28; k++) {
        const u = k / 28;
        const px = x + (cx - x) * u;
        const py = y + (cy - y) * u + Math.sin(u * Math.PI * 2 + local) * (10 * (1 - settle) + 4) * Math.sin(u * Math.PI);
        pts.push([px, py]);
      }
      signalRibbon(ctx, pts, 1.4, mix(PAL.aqua, PAL.gold, settle), 0.28 + settle * 0.5, (c.u + i * 0.08) % 1, 2, 2.2, PAL.cream);
    }
    organicRing(ctx, cx, cy, (mobile ? 78 : 118) * (0.94 + pulse * 0.06), mobile ? 30 : 46, PAL.gold, 0.18 + settle * 0.5, 1.4, c.phase, 0.035, 1);
    grain(ctx, w, h, 0.03);
  }
  return __toCommonJS(art_core_exports);
})();
