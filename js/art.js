(function () {
  "use strict";
  if (!window.BWArtCore) return;

  var core = window.BWArtCore;
  var drawers = {
    eyeListen: core.drawEyeListen,
    orbBurst: core.drawOrbBurst,
    stageRead: core.drawStageRead,
    stageExplore: core.drawStageExplore,
    stageRhythm: core.drawStageRhythm,
    waveEvolve: core.drawWaveEvolve,
    phaseLock: core.drawPhaseLock,
    networkSphere: core.drawNetworkSphere
  };

  function reducedMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function mountCanvas(canvas) {
    var kind = canvas.getAttribute("data-art");
    var draw = drawers[kind];
    if (!draw) return;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;
    core.bindJourney();
    var reduced = reducedMotion();
    var raf = 0;
    var running = true;
    var visible = true;

    function paint(now) {
      var rect = canvas.getBoundingClientRect();
      var cssW = Math.max(1, rect.width);
      var cssH = Math.max(1, rect.height);
      var mobile = window.innerWidth < 760;
      var dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.6);
      var pw = Math.round(cssW * dpr);
      var ph = Math.round(cssH * dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      core.stepJourney(now);
      var m = {
        p: reduced ? 0.5 : core.viewProgress(canvas),
        rush: reduced ? 0 : core.journey.rush * (1 - core.journey.settle * 0.75),
        settle: reduced ? 1 : core.journey.settle,
        reduced: reduced
      };
      if (kind === "networkSphere") draw(ctx, cssW, cssH, now, m);
      else draw(ctx, cssW, cssH, now, mobile, m);
    }

    function loop(now) {
      if (!running) return;
      if (visible) paint(now);
      if (!reduced) raf = requestAnimationFrame(loop);
    }

    var io = new IntersectionObserver(function (entries) {
      visible = entries.some(function (e) { return e.isIntersecting; });
    }, { rootMargin: "100px" });
    io.observe(canvas);
    paint(performance.now());
    if (!reduced) raf = requestAnimationFrame(loop);
    window.addEventListener("resize", function () { paint(performance.now()); });
  }

  function mountThread(canvas) {
    var ctx = canvas.getContext("2d");
    if (!ctx) return;
    core.bindJourney();
    var reduced = reducedMotion();
    var raf = 0;
    var running = true;

    function paint(now) {
      core.stepJourney(now);
      var mobile = window.innerWidth < 760;
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      var cssW = mobile ? window.innerWidth : 34;
      var cssH = mobile ? 20 : window.innerHeight;
      if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
      }
      canvas.style.width = cssW + "px";
      canvas.style.height = cssH + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);

      var m = { p: 0.5, rush: reduced ? 0 : core.journey.rush, settle: core.journey.settle, reduced: reduced };
      var c = core.masterClock(now, m);
      var prog = reduced ? 1 : Math.max(0.08, c.pageP);

      if (!mobile) {
        var cx = 17;
        ctx.beginPath();
        ctx.moveTo(cx, 16);
        ctx.lineTo(cx, cssH - 16);
        ctx.strokeStyle = "rgba(245,240,230,0.14)";
        ctx.lineWidth = 1;
        ctx.stroke();
        var stations = [0.07, 0.22, 0.37, 0.52, 0.67, 0.81, 0.94];
        for (var i = 0; i < stations.length; i++) {
          var s = stations[i];
          var active = prog >= s - 0.04;
          ctx.beginPath();
          ctx.arc(cx, s * cssH, active ? 2.9 : 1.9, 0, Math.PI * 2);
          ctx.fillStyle = active ? "rgba(107,140,255,0.92)" : "rgba(245,240,230,0.32)";
          ctx.fill();
        }
        var len = Math.max(24, cssH * prog);
        ctx.beginPath();
        for (var y = 0; y <= len; y += 4) {
          var u = y / cssH;
          var amp = (3.2 + u * 5.0) * (0.72 + c.breath * 0.35);
          var x = cx + Math.sin(u * Math.PI * 4.2 - c.phase) * amp;
          if (y === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = "rgba(107,140,255,0.88)";
        ctx.lineWidth = 1.7;
        ctx.stroke();
      } else {
        var cy = 10;
        ctx.beginPath();
        ctx.moveTo(12, cy);
        ctx.lineTo(cssW - 12, cy);
        ctx.strokeStyle = "rgba(245,240,230,0.14)";
        ctx.lineWidth = 1;
        ctx.stroke();
        var mlen = Math.max(24, cssW * prog);
        ctx.beginPath();
        for (var x2 = 0; x2 <= mlen; x2 += 5) {
          var u2 = x2 / cssW;
          var y2 = cy + Math.sin(u2 * Math.PI * 5 - c.phase) * (2.6 + u2 * 3.4) * (0.75 + c.breath * 0.3);
          if (x2 === 0) ctx.moveTo(x2, y2);
          else ctx.lineTo(x2, y2);
        }
        ctx.strokeStyle = "rgba(107,140,255,0.88)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    function loop(now) {
      if (!running) return;
      paint(now);
      if (!reduced) raf = requestAnimationFrame(loop);
    }
    paint(performance.now());
    if (!reduced) raf = requestAnimationFrame(loop);
    window.addEventListener("resize", function () { paint(performance.now()); });
  }

  function startUnderline() {
    var reduced = reducedMotion();
    var raf = 0;
    function paint(now) {
      var c = core.masterClock(now, { p: 0.5, rush: 0, settle: 1, reduced: reduced });
      var listen = document.querySelector(".ea-h1 em");
      if (listen) listen.style.setProperty("--ea-pulse", c.breath.toFixed(3));
      var paths = document.querySelectorAll(".ea-wave path");
      for (var k = 0; k < paths.length; k++) {
        var d = "";
        for (var i = 0; i <= 40; i++) {
          var u = i / 40;
          var amp = (k === 0 ? 3.0 : 2.0) + c.breath * (k === 0 ? 2.6 : 1.6);
          var y = (k === 0 ? 8 : 13) + Math.sin(u * Math.PI * 3 - c.phase + k * 0.8) * amp * (0.35 + 0.65 * Math.sin(u * Math.PI));
          d += (i === 0 ? "M " : " L ") + (u * 200).toFixed(1) + " " + y.toFixed(2);
        }
        paths[k].setAttribute("d", d);
      }
      if (!reduced) raf = requestAnimationFrame(paint);
    }
    paint(performance.now());
  }

  function boot() {
    document.querySelectorAll("canvas[data-art]").forEach(mountCanvas);
    var thread = document.querySelector("canvas.ea-thread");
    if (thread) mountThread(thread);
    if (document.querySelector(".ea-wave")) startUnderline();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
