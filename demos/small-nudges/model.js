/* Small Nudges model.
   1-D logistic map, OGY-type control, and the 2-D Hénon map from Ott,
   Grebogi & Yorke 1990. Deterministic. No network, no randomness. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.SmallNudgesModel = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var R0 = 3.8;
  var EPS = 0.01;
  var DMAX = 0.1;
  var X_STAR = 1 - 1 / R0;

  var p2disc = Math.sqrt((R0 + 1) * (R0 - 3));
  var PERIOD2 = [
    (R0 + 1 - p2disc) / (2 * R0),
    (R0 + 1 + p2disc) / (2 * R0)
  ];

  var A0 = 1.4;
  var B = 0.3;
  var P_MAX = 0.2;
  var hDisc = Math.sqrt((1 - B) * (1 - B) + 4 * A0);
  var X_F = (-(1 - B) + hDisc) / 2;
  var Y_F = X_F;
  var LAMBDA_U = -X_F - Math.sqrt(X_F * X_F + B);
  var LAMBDA_S = -X_F + Math.sqrt(X_F * X_F + B);
  /* g = ∂z_F/∂A. Left eigenvector f_u = [1, 2 x_F + λ_u]; its scale cancels. */
  var G_X = 1 / hDisc;
  var F_UY = 2 * X_F + LAMBDA_U;

  function unit(x, y) {
    var n = Math.hypot(x, y);
    return [x / n, y / n];
  }

  function logisticTargets(period) {
    return period === 2 ? [PERIOD2[0], PERIOD2[1]] : [X_STAR];
  }

  function nearestDistance(x, targets) {
    var best = Math.abs(x - targets[0]);
    var point = targets[0];
    for (var i = 1; i < targets.length; i++) {
      var d = Math.abs(x - targets[i]);
      if (d < best) {
        best = d;
        point = targets[i];
      }
    }
    return { dist: best, target: point };
  }

  /* δr = clamp(−λ (x − x_i) / g, ±0.1), only when |x − x_i| < 0.01. */
  function logisticNudge(x, targets) {
    var near = nearestDistance(x, targets);
    if (!(near.dist < EPS)) {
      return { dr: 0, applied: false, dist: near.dist, target: near.target };
    }
    var lambda = R0 * (1 - 2 * near.target);
    var g = near.target * (1 - near.target);
    if (!(g > 1e-12)) {
      return { dr: 0, applied: false, dist: near.dist, target: near.target };
    }
    var dr = -lambda * (x - near.target) / g;
    if (dr > DMAX) dr = DMAX;
    if (dr < -DMAX) dr = -DMAX;
    return { dr: dr, applied: true, dist: near.dist, target: near.target };
  }

  function logisticStep(x, r) {
    return r * x * (1 - x);
  }

  /* p = λ_u / (λ_u − 1) · (f_u · δz) / (f_u · g), applied only if |p| < 0.2. */
  function henonNudge(x, y) {
    var dx = x - X_F;
    var dy = y - Y_F;
    var dist = Math.hypot(dx, dy);
    var fDot = dx + F_UY * dy;
    var fDotG = G_X * (1 + F_UY);
    var raw = (LAMBDA_U / (LAMBDA_U - 1)) * (fDot / fDotG);
    if (Math.abs(raw) < P_MAX) {
      return { p: raw, raw: raw, applied: true, dist: dist };
    }
    return { p: 0, raw: raw, applied: false, dist: dist };
  }

  function henonStep(x, y, p) {
    var a = A0 + p;
    return [a - x * x + B * y, x];
  }

  function henonInitial() {
    var x = 0;
    var y = 0;
    for (var i = 0; i < 1000; i++) {
      var n = henonStep(x, y, 0);
      x = n[0];
      y = n[1];
    }
    return [x, y];
  }

  function henonAttractor(transient, count) {
    var x = 0;
    var y = 0;
    var i;
    var n;
    for (i = 0; i < transient; i++) {
      n = henonStep(x, y, 0);
      x = n[0];
      y = n[1];
    }
    var pts = new Array(count);
    for (i = 0; i < count; i++) {
      n = henonStep(x, y, 0);
      x = n[0];
      y = n[1];
      pts[i] = [x, y];
    }
    return pts;
  }

  var start = henonInitial();
  var eU = unit(LAMBDA_U, 1);
  var eS = unit(LAMBDA_S, 1);

  return {
    logistic: {
      r0: R0,
      eps: EPS,
      dMax: DMAX,
      xStar: X_STAR,
      period2: PERIOD2,
      x0: 0.2
    },
    henon: {
      A0: A0,
      B: B,
      pMax: P_MAX,
      xF: X_F,
      yF: Y_F,
      lambdaU: LAMBDA_U,
      lambdaS: LAMBDA_S,
      unstableDir: eU,
      stableDir: eS,
      x0: start[0],
      y0: start[1]
    },
    logisticTargets: logisticTargets,
    logisticNudge: logisticNudge,
    logisticStep: logisticStep,
    henonNudge: henonNudge,
    henonStep: henonStep,
    henonAttractor: henonAttractor
  };
});
