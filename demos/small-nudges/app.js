/* Small Nudges, Right Moment. Canvas, controls, 20 iterations per second. */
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

  var demoHeader = document.getElementById("demoHeader");
  var subLabel = document.getElementById("subLabel");
  var caption = document.getElementById("caption");
  var figure = document.getElementById("figure");
  var plot = document.getElementById("plot");
  var nudgeKey = document.getElementById("nudgeKey");
  var stats = document.getElementById("stats");
  var statePill = document.getElementById("statePill");
  var orbitNote = document.getElementById("orbitNote");
  var footStart = document.getElementById("footStart");
  var viewLogistic = document.getElementById("viewLogistic");
  var viewHenon = document.getElementById("viewHenon");
  var controlOff = document.getElementById("controlOff");
  var controlOn = document.getElementById("controlOn");
  var period1 = document.getElementById("period1");
  var period2 = document.getElementById("period2");
  var btnRun = document.getElementById("btnRun");
  var btnPause = document.getElementById("btnPause");
  var btnReset = document.getElementById("btnReset");
  var ctx = plot.getContext("2d");

  var statNodes = {};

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

  function measure() {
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
    if (state.view === "logistic") {
      state.x = M.logistic.x0;
      state.y = 0;
    } else {
      state.x = M.henon.x0;
      state.y = M.henon.y0;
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
    } else {
      var stepped = M.henonStep(state.x, state.y, cur.applied ? cur.p : 0);
      if (!Number.isFinite(stepped[0]) || !Number.isFinite(stepped[1])) {
        reset();
        return;
      }
      state.x = stepped[0];
      state.y = stepped[1];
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

  function syncChrome() {
    var logistic = state.view === "logistic";
    viewLogistic.setAttribute("aria-pressed", logistic ? "true" : "false");
    viewHenon.setAttribute("aria-pressed", logistic ? "false" : "true");
    controlOff.setAttribute("aria-pressed", state.control ? "false" : "true");
    controlOn.setAttribute("aria-pressed", state.control ? "true" : "false");
    period1.setAttribute("aria-pressed", state.period === 1 ? "true" : "false");
    period2.setAttribute("aria-pressed", state.period === 2 ? "true" : "false");
    period1.disabled = !logistic;
    period2.disabled = !logistic;
    btnRun.setAttribute("aria-pressed", state.paused ? "false" : "true");
    btnPause.setAttribute("aria-pressed", state.paused ? "true" : "false");
    orbitNote.hidden = logistic;
    figure.classList.toggle("is-henon", !logistic);
    nudgeKey.hidden = !logistic;
    subLabel.hidden = !logistic;
    if (logistic) {
      demoHeader.textContent = "Physics demonstration: chaos control (1-D OGY-type method)";
      caption.innerHTML = "Time series of x<sub>n</sub> against iteration n. Gray band: within 0.01 of the target orbit.";
      footStart.innerHTML = "Start x<sub>0</sub> = 0.2";
    } else {
      demoHeader.textContent = "Physics demonstration: chaos control (2-D OGY method, Hénon map)";
      caption.innerHTML = "Phase portrait, x<sub>n</sub> against y<sub>n</sub>. Gray points: the Hénon attractor. Circle: saddle z<sub>F</sub>. Solid segment: unstable direction. Dashed segment: stable direction.";
      footStart.innerHTML = "Start x<sub>0</sub>, y<sub>0</sub> = " + formatX(M.henon.x0) + ", " + formatX(M.henon.y0);
    }
    renderStatSkeleton();
    dirty = true;
  }

  function updateReadout() {
    var last = state.hist[state.hist.length - 1];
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
    ctx.fillStyle = "#fff";
    ctx.fillRect(plotX, plotY, plotW, plotH);

    function yOf(v) {
      return plotY + (1 - v) * plotH;
    }
    function xOf(i) {
      if (n <= 1) return plotX;
      return plotX + (i / (n - 1)) * plotW;
    }

    var targets = M.logisticTargets(state.period);
    ctx.fillStyle = "#d2d2d2";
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
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 1.5;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.strokeStyle = "#000";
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

    ctx.strokeStyle = "#000";
    ctx.lineWidth = 1;
    ctx.strokeRect(plotX + 0.5, plotY + 0.5, plotW - 1, plotH - 1);

    ctx.fillStyle = "#000";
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
    ctx.fillStyle = "#fff";
    ctx.fillRect(ox, oy, side, side);

    var key = w + "x" + h + "@" + dpr;
    if (!cloud || cloudKey !== key) {
      var layer = document.createElement("canvas");
      layer.width = Math.round(w * dpr);
      layer.height = Math.round(h * dpr);
      var g = layer.getContext("2d");
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = "#6f6f6f";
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
    ctx.strokeStyle = "#000";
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
    ctx.fillStyle = "#000";
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = "#000";
    ctx.lineWidth = 1;
    ctx.strokeRect(ox + 0.5, oy + 0.5, side - 1, side - 1);
  }

  function draw() {
    var size = cssSize();
    if (state.view === "logistic") drawLogistic(size.w, size.h);
    else drawHenon(size.w, size.h, size.dpr);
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
    if (state.control === on) return;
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

  viewLogistic.addEventListener("click", function () { setView("logistic"); });
  viewHenon.addEventListener("click", function () { setView("henon"); });
  controlOff.addEventListener("click", function () { setControl(false); });
  controlOn.addEventListener("click", function () { setControl(true); });
  period1.addEventListener("click", function () { setPeriod(1); });
  period2.addEventListener("click", function () { setPeriod(2); });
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
    document.fonts.ready.then(function () { dirty = true; });
  }

  reset();
  syncChrome();
  window.requestAnimationFrame(frame);
})();
