/* Small Nudges, Right Moment. Canvas, controls, 20 iterations per second.
   Muscle Phases is an analogy drawn on the uncontrolled logistic map. */
(function () {
  "use strict";

  var M = window.SmallNudgesModel;
  var HZ = 20;
  var STEP_MS = 1000 / HZ;
  var WINDOW = 180;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var state = {
    view: "logistic",
    control: true,
    period: 1,
    paused: reduceMotion,
    r: M.muscle.presets[1],
    x: M.logistic.x0,
    y: 0,
    iter: 0,
    hist: []
  };

  var acc = 0;
  var lastNow = 0;
  var dirty = true;
  var cloud = null;
  var cloudKey = "";
  var bifData = null;
  var bifCache = null;
  var bifKey = "";
  var muscleLayout = null;
  var portraitKey = "";
  var portraitCache = null;

  var demoHeader = document.getElementById("demoHeader");
  var subLabel = document.getElementById("subLabel");
  var caption = document.getElementById("caption");
  var figure = document.getElementById("figure");
  var plot = document.getElementById("plot");
  var nudgeKey = document.getElementById("nudgeKey");
  var phaseRamp = document.getElementById("phaseRamp");
  var stats = document.getElementById("stats");
  var statePill = document.getElementById("statePill");
  var orbitNote = document.getElementById("orbitNote");
  var footStart = document.getElementById("footStart");
  var viewLogistic = document.getElementById("viewLogistic");
  var viewHenon = document.getElementById("viewHenon");
  var viewMuscle = document.getElementById("viewMuscle");
  var groupControl = document.getElementById("groupControl");
  var groupOrbit = document.getElementById("groupOrbit");
  var groupPhase = document.getElementById("groupPhase");
  var controlOff = document.getElementById("controlOff");
  var controlOn = document.getElementById("controlOn");
  var period1 = document.getElementById("period1");
  var period2 = document.getElementById("period2");
  var phase1 = document.getElementById("phase1");
  var phase2 = document.getElementById("phase2");
  var phase3 = document.getElementById("phase3");
  var ramp1 = document.getElementById("ramp1");
  var ramp2 = document.getElementById("ramp2");
  var ramp3 = document.getElementById("ramp3");
  var rSlider = document.getElementById("rSlider");
  var rReadout = document.getElementById("rReadout");
  var btnRun = document.getElementById("btnRun");
  var btnPause = document.getElementById("btnPause");
  var btnReset = document.getElementById("btnReset");
  var ctx = plot.getContext("2d");

  var statNodes = {};
  var theme = loadTheme();

  function loadTheme() {
    var s = getComputedStyle(document.documentElement);
    function v(name, fallback) {
      var x = s.getPropertyValue(name);
      x = x ? x.trim() : "";
      return x || fallback;
    }
    return {
      bg: v("--bg", "#000000"),
      ink: v("--ink", "#f0f0ec"),
      strong: v("--ink-strong", "#ffffff"),
      line: v("--line", "#e4e4de"),
      band: v("--band", "rgba(240, 240, 236, 0.35)"),
      dust: v("--dust", "#9a9a94"),
      chaos: v("--chaos", "#5c5c58"),
      ramp: [
        null,
        [v("--ramp-1", "#ffffff")],
        [v("--ramp-1", "#ffffff"), v("--ramp-2b", "#8d8d86")],
        [v("--ramp-1", "#ffffff"), v("--ramp-3b", "#c2c2ba"), v("--ramp-3c", "#8d8d86")]
      ]
    };
  }

  function formatX(v) {
    return Number.isFinite(v) ? v.toFixed(6) : "—";
  }

  function formatSmall(v) {
    if (!Number.isFinite(v)) return "—";
    if (v === 0) return "0";
    var a = Math.abs(v);
    if (a >= 1e-4) {
      var s = v.toFixed(6);
      if (s.indexOf(".") !== -1) s = s.replace(/0+$/, "").replace(/\.$/, "");
      return s;
    }
    return v.toExponential(2);
  }

  function formatIter(n) {
    return n.toLocaleString("en-US");
  }

  function quantizeR(r) {
    if (r < M.muscle.rMin) r = M.muscle.rMin;
    if (r > M.muscle.rMax) r = M.muscle.rMax;
    return Math.round(r * 1000) / 1000;
  }

  function currentPortrait() {
    var key = state.r.toFixed(3);
    if (portraitKey !== key || !portraitCache) {
      portraitCache = M.logisticPortrait(state.r);
      portraitKey = key;
    }
    return portraitCache;
  }

  function measure() {
    if (state.view === "muscle") {
      return { dr: 0, p: 0, applied: false, dist: 0 };
    }
    if (state.view === "logistic") {
      var targets = M.logisticTargets(state.period);
      if (!state.control) {
        var near = Infinity;
        for (var i = 0; i < targets.length; i++) {
          var d = Math.abs(state.x - targets[i]);
          if (d < near) near = d;
        }
        return { dr: 0, p: 0, applied: false, dist: near };
      }
      var nudge = M.logisticNudge(state.x, targets);
      return { dr: nudge.dr, p: 0, applied: nudge.applied, dist: nudge.dist };
    }
    var h = state.control ? M.henonNudge(state.x, state.y) : {
      p: 0,
      applied: false,
      dist: Math.hypot(state.x - M.henon.xF, state.y - M.henon.yF)
    };
    return { dr: 0, p: h.p, applied: h.applied, dist: h.dist };
  }

  function pushCurrent() {
    var m = measure();
    state.hist.push({
      iter: state.iter,
      x: state.x,
      y: state.y,
      dr: m.dr,
      p: m.p,
      applied: m.applied,
      dist: m.dist
    });
    if (state.hist.length > 2400) state.hist.splice(0, state.hist.length - 2000);
  }

  function remeasure() {
    if (!state.hist.length) return;
    var m = measure();
    var last = state.hist[state.hist.length - 1];
    last.dr = m.dr;
    last.p = m.p;
    last.applied = m.applied;
    last.dist = m.dist;
  }

  function reset() {
    acc = 0;
    if (state.view === "henon") {
      state.x = M.henon.x0;
      state.y = M.henon.y0;
    } else {
      state.x = M.logistic.x0;
      state.y = 0;
    }
    state.iter = 0;
    state.hist = [];
    pushCurrent();
    dirty = true;
  }

  function stepOnce() {
    var cur = state.hist[state.hist.length - 1];
    if (state.view === "logistic") {
      var r = M.logistic.r0 + (cur.applied ? cur.dr : 0);
      var next = M.logisticStep(state.x, r);
      if (!Number.isFinite(next)) {
        reset();
        return;
      }
      state.x = next;
    } else if (state.view === "henon") {
      var stepped = M.henonStep(state.x, state.y, cur.applied ? cur.p : 0);
      if (!Number.isFinite(stepped[0]) || !Number.isFinite(stepped[1])) {
        reset();
        return;
      }
      state.x = stepped[0];
      state.y = stepped[1];
    } else {
      var steppedM = M.logisticStep(state.x, state.r);
      if (!Number.isFinite(steppedM)) {
        reset();
        return;
      }
      state.x = steppedM;
    }
    state.iter += 1;
    pushCurrent();
    dirty = true;
  }

  function isPeriodic() {
    if (!state.control || state.hist.length < 8) return false;
    for (var i = state.hist.length - 8; i < state.hist.length; i++) {
      if (!(state.hist[i].dist < 0.01)) return false;
    }
    return true;
  }

  function liveSettled(period) {
    if (!(period >= 1)) return false;
    var hist = state.hist;
    if (hist.length < period * 4) return false;
    var tol = 1e-3;
    for (var i = hist.length - period * 2; i < hist.length; i++) {
      if (Math.abs(hist[i].x - hist[i - period].x) > tol) return false;
    }
    return true;
  }

  function attractorLabel(period) {
    if (period >= 1) return "Period " + period;
    return "Chaotic";
  }

  function pillLabel(period, settled) {
    if (!(period >= 1)) return "Irregular";
    if (!settled) return "Settling";
    if (period === 1) return "Hold picture";
    if (period === 2) return "Reversal picture";
    if (period === 3) return "SSC picture";
    return "Period " + period;
  }

  function muscleSentence(period) {
    if (period === 1) {
      return "One repeating value. Picture of an isometric hold: constant length, steady force.";
    }
    if (period === 2) {
      return "Two alternating values. Picture of a concentric–eccentric reversal: repeated lift and lower.";
    }
    if (period === 3) {
      return "Three repeating values, inside the chaotic region. Picture of a stretch-shortening cycle: eccentric stretch, brief transition, concentric shortening. Not a stable rhythm.";
    }
    if (period > 3) {
      return "Repeats every " + period + " steps. This period is outside the three-picture analogy.";
    }
    return "Irregular motion in the chaotic region. The logistic demonstration uses r = 3.8, in this region. Period 3 is not a stable rhythm here; the three-step picture is confined to a narrow window.";
  }

  function renderStatSkeleton() {
    var cols;
    if (state.view === "henon") {
      cols = [
        ["x<sub>n</sub>", "x"],
        ["y<sub>n</sub>", "y"],
        ["p<sub>n</sub>", "p"],
        ["Distance to z<sub>F</sub>", "dist"],
        ["Iteration", "iter"]
      ];
    } else if (state.view === "muscle") {
      cols = [
        ["r", "r"],
        ["x<sub>n</sub>", "x"],
        ["Attractor", "attr"],
        ["Iteration", "iter"]
      ];
    } else {
      cols = [
        ["x<sub>n</sub>", "x"],
        ["δr<sub>n</sub>", "dr"],
        [state.period === 2 ? "Distance to orbit" : "Distance to x*", "dist"],
        ["Iteration", "iter"]
      ];
    }
    stats.style.setProperty("--cols", String(cols.length));
    stats.textContent = "";
    statNodes = {};
    for (var i = 0; i < cols.length; i++) {
      var cell = document.createElement("div");
      cell.className = "stat";
      var k = document.createElement("div");
      k.className = "k";
      k.innerHTML = cols[i][0];
      var v = document.createElement("div");
      v.className = "v";
      cell.appendChild(k);
      cell.appendChild(v);
      stats.appendChild(cell);
      statNodes[cols[i][1]] = v;
    }
  }

  function setPressed(node, on) {
    node.setAttribute("aria-pressed", on ? "true" : "false");
  }

  function syncChrome() {
    var logistic = state.view === "logistic";
    var henon = state.view === "henon";
    var muscle = state.view === "muscle";
    setPressed(viewLogistic, logistic);
    setPressed(viewHenon, henon);
    setPressed(viewMuscle, muscle);
    setPressed(controlOff, !state.control);
    setPressed(controlOn, state.control);
    setPressed(period1, state.period === 1);
    setPressed(period2, state.period === 2);
    period1.disabled = !logistic;
    period2.disabled = !logistic;
    groupControl.hidden = muscle;
    groupOrbit.hidden = muscle;
    groupPhase.hidden = !muscle;
    setPressed(btnRun, !state.paused);
    setPressed(btnPause, state.paused);
    orbitNote.hidden = !henon;
    figure.classList.toggle("is-henon", henon);
    figure.classList.toggle("is-muscle", muscle);
    nudgeKey.hidden = !logistic;
    phaseRamp.hidden = !muscle;
    plot.style.cursor = "";
    if (logistic) {
      demoHeader.textContent = "Physics demonstration: chaos control (1-D OGY-type method)";
      subLabel.hidden = false;
      subLabel.textContent = "OGY-type control, 1-D version";
      caption.innerHTML = "Time series of x<sub>n</sub> against iteration n. Light band: within 0.01 of the target orbit.";
      footStart.innerHTML = "Start x<sub>0</sub> = 0.2";
    } else if (henon) {
      demoHeader.textContent = "Physics demonstration: chaos control (2-D OGY method, Hénon map)";
      subLabel.hidden = true;
      caption.innerHTML = "Phase portrait, x<sub>n</sub> against y<sub>n</sub>. Gray points: the Hénon attractor. Circle: saddle z<sub>F</sub>. Solid segment: unstable direction. Dashed segment: stable direction.";
      footStart.innerHTML = "Start x<sub>0</sub>, y<sub>0</sub> = " + formatX(M.henon.x0) + ", " + formatX(M.henon.y0);
    } else {
      demoHeader.textContent = "A picture of rhythm. Logistic periods as a muscle-phase analogy.";
      subLabel.hidden = false;
      subLabel.textContent = "Period 3 sits inside the chaotic region. Not a stable rhythm.";
      applyMuscleChrome();
      footStart.innerHTML = "Uncontrolled · start x<sub>0</sub> = 0.2";
    }
    renderStatSkeleton();
    dirty = true;
  }

  function applyMuscleChrome() {
    var portrait = currentPortrait();
    var sentence = muscleSentence(portrait.period);
    caption.innerHTML = "Top: bifurcation diagram, x against r. Middle: the same diagram magnified on r = 3.82–3.86, the period-3 window inside chaos. Bottom: time series of x<sub>n</sub> at r = " + state.r.toFixed(3) + ". " + sentence;
    rSlider.value = String(state.r);
    rReadout.textContent = state.r.toFixed(3);
    var p = portrait.period;
    setPressed(phase1, p === 1);
    setPressed(phase2, p === 2);
    setPressed(phase3, p === 3);
    setPressed(ramp1, p === 1);
    setPressed(ramp2, p === 2);
    setPressed(ramp3, p === 3);
    var segs = phaseRamp.querySelectorAll(".ramp-seg");
    for (var i = 0; i < segs.length; i++) {
      segs[i].classList.toggle("is-on", String(p) === segs[i].getAttribute("data-seg"));
    }
  }

  function updateReadout() {
    var last = state.hist[state.hist.length - 1];
    if (state.view === "muscle") {
      var portrait = currentPortrait();
      var settled = liveSettled(portrait.period);
      var label = pillLabel(portrait.period, settled);
      statePill.textContent = label;
      statePill.className = settled ? "pill on" : "pill off";
      statePill.dataset.state = settled ? (portrait.period === 1 ? "hold" : portrait.period === 2 ? "reversal" : portrait.period === 3 ? "ssc" : "period") : (portrait.period >= 1 ? "settling" : "irregular");
      if (statNodes.r) {
        statNodes.r.textContent = state.r.toFixed(3);
        statNodes.r.dataset.value = state.r.toFixed(3);
      }
      if (statNodes.x) {
        statNodes.x.textContent = formatX(last.x);
        statNodes.x.dataset.value = String(last.x);
      }
      if (statNodes.attr) {
        statNodes.attr.textContent = attractorLabel(portrait.period);
        statNodes.attr.dataset.value = String(portrait.period);
      }
      if (statNodes.iter) {
        statNodes.iter.textContent = formatIter(last.iter);
        statNodes.iter.dataset.value = String(last.iter);
      }
      plot.setAttribute("aria-label", "Muscle phases analogy. r " + state.r.toFixed(3) + ". Attractor " + attractorLabel(portrait.period) + ". State: " + label + ". Iteration " + formatIter(last.iter) + ".");
      return;
    }
    var periodic = isPeriodic();
    statePill.textContent = periodic ? "Periodic orbit" : "Irregular";
    statePill.className = periodic ? "pill on" : "pill off";
    statePill.dataset.state = periodic ? "periodic" : "irregular";
    if (statNodes.x) {
      statNodes.x.textContent = formatX(last.x);
      statNodes.x.dataset.value = String(last.x);
    }
    if (statNodes.y) {
      statNodes.y.textContent = formatX(last.y);
      statNodes.y.dataset.value = String(last.y);
    }
    if (statNodes.dr) {
      statNodes.dr.textContent = formatSmall(last.dr);
      statNodes.dr.dataset.value = String(last.dr);
    }
    if (statNodes.p) {
      statNodes.p.textContent = formatSmall(last.p);
      statNodes.p.dataset.value = String(last.p);
    }
    if (statNodes.dist) {
      statNodes.dist.textContent = formatSmall(last.dist);
      statNodes.dist.dataset.value = String(last.dist);
    }
    if (statNodes.iter) {
      statNodes.iter.textContent = formatIter(last.iter);
      statNodes.iter.dataset.value = String(last.iter);
    }
    var kind = state.view === "logistic" ? "Logistic map time series" : "Hénon phase portrait";
    plot.setAttribute("aria-label", kind + ". State: " + statePill.textContent + ". Iteration " + formatIter(last.iter) + ".");
  }

  function cssSize() {
    var rect = plot.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(2, Math.round(rect.width));
    var h = Math.max(2, Math.round(rect.height));
    var bw = Math.round(w * dpr);
    var bh = Math.round(h * dpr);
    if (plot.width !== bw || plot.height !== bh) {
      plot.width = bw;
      plot.height = bh;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w: w, h: h, dpr: dpr };
  }

  function drawLogistic(w, h) {
    var padL = 36;
    var padR = 12;
    var padT = 10;
    var padB = 26;
    var plotX = padL;
    var plotY = padT;
    var plotW = Math.max(10, w - padL - padR);
    var plotH = Math.max(10, h - padT - padB);
    var hist = state.hist;
    var start = Math.max(0, hist.length - WINDOW);
    var view = hist.slice(start);
    var n = view.length;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillRect(plotX, plotY, plotW, plotH);

    function yOf(v) {
      return plotY + (1 - v) * plotH;
    }
    function xOf(i) {
      if (n <= 1) return plotX;
      return plotX + (i / (n - 1)) * plotW;
    }

    var targets = M.logisticTargets(state.period);
    ctx.fillStyle = theme.band;
    for (var t = 0; t < targets.length; t++) {
      var yTop = yOf(targets[t] + M.logistic.eps);
      var yBot = yOf(targets[t] - M.logistic.eps);
      ctx.fillRect(plotX, yTop, plotW, Math.max(1, yBot - yTop));
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(plotX, plotY, plotW, plotH);
    ctx.clip();
    ctx.beginPath();
    for (var i = 0; i < n; i++) {
      var px = xOf(i);
      var py = yOf(view[i].x);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = theme.strong;
    ctx.lineWidth = 1.5;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.strokeStyle = theme.ink;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var k = 0; k < n; k++) {
      if (!view[k].applied) continue;
      var tx = xOf(k);
      ctx.moveTo(tx, plotY + plotH);
      ctx.lineTo(tx, plotY + plotH - 8);
    }
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = theme.line;
    ctx.lineWidth = 1;
    ctx.strokeRect(plotX + 0.5, plotY + 0.5, plotW - 1, plotH - 1);

    ctx.fillStyle = theme.ink;
    ctx.font = "12px 'Source Sans 3', sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText("1", plotX - 6, yOf(1));
    ctx.fillText("0.5", plotX - 6, yOf(0.5));
    ctx.fillText("0", plotX - 6, yOf(0));

    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.font = "12px 'Source Sans 3', sans-serif";
    if (n) {
      var first = view[0].iter;
      var last = view[n - 1].iter;
      var mid = view[Math.floor((n - 1) / 2)].iter;
      var labelY = plotY + plotH + 6;
      ctx.textAlign = "left";
      ctx.fillText(formatIter(first), plotX, labelY);
      ctx.textAlign = "center";
      ctx.fillText(formatIter(mid), plotX + plotW / 2, labelY);
      ctx.textAlign = "right";
      ctx.fillText(formatIter(last), plotX + plotW, labelY);
    }
  }

  var attractor = M.henonAttractor(500, 14000);
  var HENON_HALF_U = 0.68;
  var HENON_HALF_S = 0.5;

  function henonBounds() {
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (var i = 0; i < attractor.length; i++) {
      var x = attractor[i][0];
      var y = attractor[i][1];
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    var padX = (maxX - minX) * 0.08;
    var padY = (maxY - minY) * 0.1;
    minX -= padX;
    maxX += padX;
    minY -= padY;
    maxY += padY;
    var cx = (minX + maxX) / 2;
    var cy = (minY + maxY) / 2;
    var half = Math.max(maxX - minX, maxY - minY) / 2;
    return { minX: cx - half, maxX: cx + half, minY: cy - half, maxY: cy + half };
  }

  var bounds = henonBounds();

  function drawHenon(w, h, dpr) {
    var margin = 14;
    var side = Math.max(10, Math.min(w, h) - margin * 2);
    var ox = (w - side) / 2;
    var oy = (h - side) / 2;
    var spanX = bounds.maxX - bounds.minX;
    var spanY = bounds.maxY - bounds.minY;

    function mapX(x) { return ox + ((x - bounds.minX) / spanX) * side; }
    function mapY(y) { return oy + ((bounds.maxY - y) / spanY) * side; }

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillRect(ox, oy, side, side);

    var key = w + "x" + h + "@" + dpr;
    if (!cloud || cloudKey !== key) {
      var layer = document.createElement("canvas");
      layer.width = Math.round(w * dpr);
      layer.height = Math.round(h * dpr);
      var g = layer.getContext("2d");
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = theme.dust;
      for (var i = 0; i < attractor.length; i++) {
        g.fillRect(mapX(attractor[i][0]), mapY(attractor[i][1]), 1.5, 1.5);
      }
      cloud = layer;
      cloudKey = key;
    }
    ctx.drawImage(cloud, 0, 0, w, h);

    ctx.save();
    ctx.beginPath();
    ctx.rect(ox, oy, side, side);
    ctx.clip();

    var ux = M.henon.unstableDir[0];
    var uy = M.henon.unstableDir[1];
    var sx = M.henon.stableDir[0];
    var sy = M.henon.stableDir[1];
    ctx.lineWidth = 1.25;
    ctx.strokeStyle = theme.strong;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(mapX(M.henon.xF - HENON_HALF_S * sx), mapY(M.henon.yF - HENON_HALF_S * sy));
    ctx.lineTo(mapX(M.henon.xF + HENON_HALF_S * sx), mapY(M.henon.yF + HENON_HALF_S * sy));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(mapX(M.henon.xF - HENON_HALF_U * ux), mapY(M.henon.yF - HENON_HALF_U * uy));
    ctx.lineTo(mapX(M.henon.xF + HENON_HALF_U * ux), mapY(M.henon.yF + HENON_HALF_U * uy));
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(mapX(M.henon.xF), mapY(M.henon.yF), 6.5, 0, Math.PI * 2);
    ctx.lineWidth = 1.25;
    ctx.stroke();

    var last = state.hist[state.hist.length - 1];
    ctx.beginPath();
    ctx.arc(mapX(last.x), mapY(last.y), 3.1, 0, Math.PI * 2);
    ctx.fillStyle = theme.strong;
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = theme.line;
    ctx.lineWidth = 1;
    ctx.strokeRect(ox + 0.5, oy + 0.5, side - 1, side - 1);
  }

  function sampleRange(r0, r1, n) {
    var cols = new Array(n);
    for (var i = 0; i < n; i++) {
      var r = r0 + (r1 - r0) * (i / (n - 1));
      var portrait = M.logisticPortrait(r, 2500, 56, 2e-4);
      cols[i] = { r: r, period: portrait.period, pts: portrait.pts };
    }
    return cols;
  }

  function ensureBifData() {
    if (bifData) return;
    bifData = {
      full: sampleRange(M.muscle.rMin, M.muscle.rMax, 420),
      zoom: sampleRange(M.muscle.zoomMin, M.muscle.zoomMax, 280)
    };
  }

  function musclePanels(w, h) {
    var padL = 36;
    var padR = 10;
    var padT = 12;
    var padB = 18;
    var gap = 26;
    var plotW = Math.max(10, w - padL - padR);
    var inner = Math.max(30, h - padT - padB - gap * 2);
    var hBif = Math.round(inner * 0.36);
    var hZoom = Math.round(inner * 0.24);
    var hSer = inner - hBif - hZoom;
    var bif = {
      x: padL, y: padT, w: plotW, h: hBif,
      r0: M.muscle.rMin, r1: M.muscle.rMax
    };
    var zoom = {
      x: padL, y: bif.y + bif.h + gap, w: plotW, h: hZoom,
      r0: M.muscle.zoomMin, r1: M.muscle.zoomMax
    };
    var series = {
      x: padL, y: zoom.y + zoom.h + gap, w: plotW, h: hSer
    };
    return { bif: bif, zoom: zoom, series: series };
  }

  function periodColor(period) {
    if (period === 1) return theme.ramp[1][0];
    if (period === 2) return theme.ramp[2][1];
    if (period === 3) return theme.ramp[3][0];
    return theme.chaos;
  }

  function paintColumns(g, cols, panel) {
    g.save();
    g.beginPath();
    g.rect(panel.x, panel.y, panel.w, panel.h);
    g.clip();
    for (var i = 0; i < cols.length; i++) {
      var col = cols[i];
      var x = panel.x + ((i + 0.5) / cols.length) * panel.w;
      g.fillStyle = periodColor(col.period);
      var pts = col.pts;
      for (var k = 0; k < pts.length; k++) {
        var v = pts[k];
        if (v < 0 || v > 1) continue;
        var y = panel.y + (1 - v) * panel.h;
        g.fillRect(x, y, 1.45, 1.45);
      }
    }
    g.restore();
    g.strokeStyle = theme.line;
    g.lineWidth = 1;
    g.strokeRect(panel.x + 0.5, panel.y + 0.5, panel.w - 1, panel.h - 1);
    g.fillStyle = theme.ink;
    g.font = "12px 'Source Sans 3', sans-serif";
    g.textAlign = "right";
    g.textBaseline = "top";
    g.fillText("1", panel.x - 6, panel.y + 3);
    g.textBaseline = "bottom";
    g.fillText("0", panel.x - 6, panel.y + panel.h - 3);
    g.textBaseline = "top";
    var labelY = panel.y + panel.h + 4;
    g.textAlign = "left";
    g.fillText(panel.r0.toFixed(2), panel.x, labelY);
    g.textAlign = "center";
    g.fillText(((panel.r0 + panel.r1) / 2).toFixed(2), panel.x + panel.w / 2, labelY);
    g.textAlign = "right";
    g.fillText(panel.r1.toFixed(2), panel.x + panel.w, labelY);
  }

  function ensureBifCache(w, h, dpr, panels) {
    var key = w + "x" + h + "@" + dpr;
    if (bifCache && bifKey === key) return;
    var layer = document.createElement("canvas");
    layer.width = Math.round(w * dpr);
    layer.height = Math.round(h * dpr);
    var g = layer.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = theme.bg;
    g.fillRect(0, 0, w, h);
    paintColumns(g, bifData.full, panels.bif);
    paintColumns(g, bifData.zoom, panels.zoom);
    drawWindowBracket(g, panels.bif);
    bifCache = layer;
    bifKey = key;
  }

  function drawWindowBracket(g, panel) {
    var x0 = panel.x + ((M.muscle.zoomMin - panel.r0) / (panel.r1 - panel.r0)) * panel.w;
    var x1 = panel.x + ((M.muscle.zoomMax - panel.r0) / (panel.r1 - panel.r0)) * panel.w;
    g.strokeStyle = theme.strong;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x0, panel.y + 0.5);
    g.lineTo(x1, panel.y + 0.5);
    g.moveTo(x0, panel.y + 0.5);
    g.lineTo(x0, panel.y + 8);
    g.moveTo(x1, panel.y + 0.5);
    g.lineTo(x1, panel.y + 8);
    g.stroke();
  }

  function drawMarker(panel) {
    if (state.r < panel.r0 || state.r > panel.r1) return;
    var x = panel.x + ((state.r - panel.r0) / (panel.r1 - panel.r0)) * panel.w;
    ctx.beginPath();
    ctx.moveTo(Math.round(x) + 0.5, panel.y);
    ctx.lineTo(Math.round(x) + 0.5, panel.y + panel.h);
    ctx.strokeStyle = theme.strong;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function drawMuscleSeries(panel) {
    var hist = state.hist;
    var start = Math.max(0, hist.length - WINDOW);
    var view = hist.slice(start);
    var n = view.length;
    var portrait = currentPortrait();
    var settled = liveSettled(portrait.period);
    var colors = settled && portrait.period >= 1 && portrait.period <= 3 ? theme.ramp[portrait.period] : null;

    function yOf(v) {
      return panel.y + (1 - v) * panel.h;
    }
    function xOf(i) {
      if (n <= 1) return panel.x;
      return panel.x + (i / (n - 1)) * panel.w;
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(panel.x, panel.y, panel.w, panel.h);
    ctx.clip();
    ctx.lineWidth = 1.5;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    for (var i = 0; i < n; i++) {
      var px = xOf(i);
      var py = yOf(view[i].x);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = colors && colors.length === 1 ? colors[0] : theme.strong;
    ctx.stroke();
    if (colors && colors.length > 1) {
      for (var s = 0; s < n; s++) {
        ctx.fillStyle = colors[view[s].iter % colors.length];
        ctx.fillRect(xOf(s) - 2.1, yOf(view[s].x) - 2.1, 4.2, 4.2);
      }
    }
    ctx.restore();

    ctx.strokeStyle = theme.line;
    ctx.lineWidth = 1;
    ctx.strokeRect(panel.x + 0.5, panel.y + 0.5, panel.w - 1, panel.h - 1);
    ctx.fillStyle = theme.ink;
    ctx.font = "12px 'Source Sans 3', sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "top";
    ctx.fillText("1", panel.x - 6, panel.y + 3);
    ctx.textBaseline = "middle";
    ctx.fillText("0.5", panel.x - 6, panel.y + panel.h / 2);
    ctx.textBaseline = "bottom";
    ctx.fillText("0", panel.x - 6, panel.y + panel.h - 3);
    ctx.textBaseline = "top";
    if (n) {
      var labelY = panel.y + panel.h + 4;
      ctx.textAlign = "left";
      ctx.fillText(formatIter(view[0].iter), panel.x, labelY);
      ctx.textAlign = "center";
      ctx.fillText(formatIter(view[Math.floor((n - 1) / 2)].iter), panel.x + panel.w / 2, labelY);
      ctx.textAlign = "right";
      ctx.fillText(formatIter(view[n - 1].iter), panel.x + panel.w, labelY);
    }
  }

  function drawMuscle(w, h, dpr) {
    ensureBifData();
    var panels = musclePanels(w, h);
    muscleLayout = panels;
    ensureBifCache(w, h, dpr, panels);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(bifCache, 0, 0, w, h);
    drawMarker(panels.bif);
    drawMarker(panels.zoom);
    drawMuscleSeries(panels.series);
  }

  function draw() {
    var size = cssSize();
    if (state.view === "logistic") drawLogistic(size.w, size.h);
    else if (state.view === "henon") drawHenon(size.w, size.h, size.dpr);
    else drawMuscle(size.w, size.h, size.dpr);
    updateReadout();
  }

  function frame(now) {
    if (!lastNow) lastNow = now;
    var dt = now - lastNow;
    lastNow = now;
    if (!state.paused) {
      if (dt > 80) dt = 80;
      acc += dt;
      var guard = 0;
      while (acc >= STEP_MS && guard < 3) {
        stepOnce();
        acc -= STEP_MS;
        guard += 1;
      }
      if (acc > STEP_MS) acc = STEP_MS;
    } else {
      acc = 0;
    }
    if (dirty) {
      draw();
      dirty = false;
    }
    window.requestAnimationFrame(frame);
  }

  function setView(view) {
    if (state.view === view) return;
    state.view = view;
    cloud = null;
    reset();
    syncChrome();
  }

  function setControl(on) {
    if (state.view === "muscle" || state.control === on) return;
    state.control = on;
    remeasure();
    syncChrome();
  }

  function setPeriod(period) {
    if (state.view !== "logistic" || state.period === period) return;
    state.period = period;
    remeasure();
    syncChrome();
  }

  function setR(r) {
    if (state.view !== "muscle") return;
    r = quantizeR(r);
    if (state.r === r) return;
    state.r = r;
    reset();
    applyMuscleChrome();
    dirty = true;
  }

  function eventR(ev) {
    if (state.view !== "muscle" || !muscleLayout) return null;
    var rect = plot.getBoundingClientRect();
    var x = ev.clientX - rect.left;
    var y = ev.clientY - rect.top;
    var panels = [muscleLayout.bif, muscleLayout.zoom];
    for (var i = 0; i < panels.length; i++) {
      var p = panels[i];
      if (x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h) {
        return p.r0 + ((x - p.x) / p.w) * (p.r1 - p.r0);
      }
    }
    return null;
  }

  viewLogistic.addEventListener("click", function () { setView("logistic"); });
  viewHenon.addEventListener("click", function () { setView("henon"); });
  viewMuscle.addEventListener("click", function () { setView("muscle"); });
  controlOff.addEventListener("click", function () { setControl(false); });
  controlOn.addEventListener("click", function () { setControl(true); });
  period1.addEventListener("click", function () { setPeriod(1); });
  period2.addEventListener("click", function () { setPeriod(2); });
  phase1.addEventListener("click", function () { setR(M.muscle.presets[1]); });
  phase2.addEventListener("click", function () { setR(M.muscle.presets[2]); });
  phase3.addEventListener("click", function () { setR(M.muscle.presets[3]); });
  ramp1.addEventListener("click", function () { setR(M.muscle.presets[1]); });
  ramp2.addEventListener("click", function () { setR(M.muscle.presets[2]); });
  ramp3.addEventListener("click", function () { setR(M.muscle.presets[3]); });
  rSlider.addEventListener("input", function () { setR(parseFloat(rSlider.value)); });
  plot.addEventListener("click", function (ev) {
    var r = eventR(ev);
    if (r == null) return;
    setR(r);
  });
  plot.addEventListener("mousemove", function (ev) {
    if (state.view !== "muscle") {
      plot.style.cursor = "";
      return;
    }
    plot.style.cursor = eventR(ev) == null ? "" : "crosshair";
  });
  btnRun.addEventListener("click", function () {
    if (!state.paused) return;
    state.paused = false;
    lastNow = 0;
    syncChrome();
  });
  btnPause.addEventListener("click", function () {
    if (state.paused) return;
    state.paused = true;
    syncChrome();
  });
  btnReset.addEventListener("click", function () {
    reset();
    syncChrome();
  });

  if (typeof ResizeObserver === "function") {
    var observer = new ResizeObserver(function () { dirty = true; });
    observer.observe(plot);
  } else {
    window.addEventListener("resize", function () { dirty = true; });
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      bifKey = "";
      cloud = null;
      cloudKey = "";
      dirty = true;
    });
  }

  rSlider.min = String(M.muscle.rMin);
  rSlider.max = String(M.muscle.rMax);
  rSlider.step = "0.001";
  rSlider.value = String(state.r);

  reset();
  syncChrome();
  window.requestAnimationFrame(frame);
})();
