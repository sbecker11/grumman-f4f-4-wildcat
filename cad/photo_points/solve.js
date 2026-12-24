/* PhotoSolve — fit the page's photo camera {az,el,ft,roll,pitch} plus the photo's
 * on-screen similarity (s,tx,ty) to clicked landmark pairs. No dependencies.
 * Screen coords: canvas-height units, origin at canvas centre, x right, y down.
 * Photo pixel (u,v) appears at screen s*(u,v)/imgH + (tx,ty).
 */
(function (root) {
  'use strict';
  var DEG = Math.PI / 180;
  var DEF = { ZC: -24.0903125, CY: -42 };
  var NAMES = ['az', 'el', 'ft', 'roll', 'pitch'];
  var BOUNDS = { az: [-180, 180], el: [-30, 45], ft: [6, 300], roll: [-45, 45], pitch: [-20, 30] };
  var LOCK_ORDER = ['roll', 'pitch', 'ft', 'el', 'az'];

  function opt(o) { o = o || {}; return { ZC: o.ZC != null ? o.ZC : DEF.ZC, CY: o.CY != null ? o.CY : DEF.CY }; }

  // Build a 3x4 affine "model -> camera" transform and the focal factor f = 0.5/tan(fov/2).
  function camSetup(p, o) {
    o = opt(o);
    var d = p.ft * 12 * 25.4 / 32, az = p.az * DEG, el = p.el * DEG;
    var fovDeg = Math.min(95, Math.max(2, 2 * Math.atan(58 / d) / DEG));
    var f = 0.5 / Math.tan(DEG * 0.5 * fovDeg);
    // eye
    var ex = d * Math.sin(az) * Math.cos(el), ey = o.CY + d * Math.sin(el), ez = d * Math.cos(az) * Math.cos(el);
    // three.js Matrix4.lookAt(eye, target, up) for cameras: z = eye - target
    var zx = ex, zy = ey - o.CY, zz = ez, zl = Math.hypot(zx, zy, zz) || 1;
    zx /= zl; zy /= zl; zz /= zl;
    // x = up x z, up = (0,1,0)
    var xx = zz, xy = 0, xz = -zx, xl = Math.hypot(xx, xy, xz);
    if (xl === 0) { zz += 1e-4; xx = zz; xz = -zx; xl = Math.hypot(xx, xz); } // three's degenerate nudge
    xx /= xl; xy /= xl; xz /= xl;
    var yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    // scene rotation: Euler XYZ (a=-pitch, 0, b=roll) => R = Rx(a) * Rz(b)
    var a = -p.pitch * DEG, b = p.roll * DEG, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    var R = [cb, -sb, 0,
      ca * sb, ca * cb, -sa,
      sa * sb, sa * cb, ca];
    // world = R(P - C) + C, C=(0,ZC,0); world = R P + tw
    var tw = [-R[1] * o.ZC, o.ZC - R[4] * o.ZC, -R[7] * o.ZC];
    // camera = B (world - eye), B rows = x,y,z axes
    var B = [xx, xy, xz, yx, yy, yz, zx, zy, zz];
    var M = new Array(9), t = new Array(3), wx = tw[0] - ex, wy = tw[1] - ey, wz = tw[2] - ez;
    for (var i = 0; i < 3; i++) {
      for (var j = 0; j < 3; j++) M[i * 3 + j] = B[i * 3] * R[j] + B[i * 3 + 1] * R[3 + j] + B[i * 3 + 2] * R[6 + j];
      t[i] = B[i * 3] * wx + B[i * 3 + 1] * wy + B[i * 3 + 2] * wz;
    }
    return { M: M, t: t, f: f };
  }

  function projWith(S, P, out, k) {
    var M = S.M, t = S.t;
    var cx = M[0] * P[0] + M[1] * P[1] + M[2] * P[2] + t[0];
    var cy = M[3] * P[0] + M[4] * P[1] + M[5] * P[2] + t[1];
    var cz = M[6] * P[0] + M[7] * P[1] + M[8] * P[2] + t[2];
    var w = -cz; // depth in front of camera (positive when visible)
    out[k] = S.f * cx / w; out[k + 1] = -S.f * cy / w;
    return w;
  }

  function depth(params, P, opts) { return projWith(camSetup(params, opts), P, [0, 0], 0); }
  function project(params, P, opts) {
    var o = [0, 0]; projWith(camSetup(params, opts), P, o, 0); return o;
  }

  // Inverse similarity fit in photo space: w ≈ a*q + b (w = uv/imgH, q = screen), weighted by K.
  // Residuals (photo px, times sqrt(K)) are scale-invariant in q, so the camera can't cheat by zooming.
  function fitSim(Q, W, K, n, imgH, res) {
    var qx = 0, qy = 0, wx = 0, wy = 0, sk = 0, i, k;
    for (i = 0; i < n; i++) { k = K[i]; sk += k; qx += k * Q[2 * i]; qy += k * Q[2 * i + 1]; wx += k * W[2 * i]; wy += k * W[2 * i + 1]; }
    qx /= sk; qy /= sk; wx /= sk; wy /= sk;
    var num = 0, den = 0;
    for (i = 0; i < n; i++) {
      var dqx = Q[2 * i] - qx, dqy = Q[2 * i + 1] - qy; k = K[i];
      num += k * (dqx * (W[2 * i] - wx) + dqy * (W[2 * i + 1] - wy)); den += k * (dqx * dqx + dqy * dqy);
    }
    var a = den > 1e-300 ? num / den : 0;
    for (i = 0; i < n; i++) {
      var sq = Math.sqrt(K[i]) * imgH;
      res[2 * i] = (W[2 * i] - wx - a * (Q[2 * i] - qx)) * sq;
      res[2 * i + 1] = (W[2 * i + 1] - wy - a * (Q[2 * i + 1] - qy)) * sq;
    }
    // screen = s*w + t  with s = 1/a, t = q̄ - s w̄
    var s = a !== 0 ? 1 / a : NaN;
    return { s: s, tx: qx - s * wx, ty: qy - s * wy, a: a };
  }

  function clampP(p) {
    var az = ((p.az + 180) % 360 + 360) % 360 - 180;
    return {
      az: az,
      el: Math.min(BOUNDS.el[1], Math.max(PhotoSolve.elMin ? Math.max(BOUNDS.el[0], PhotoSolve.elMin(p.ft)) : BOUNDS.el[0], p.el)),   // elMin(ft): optional distance-dependent floor (camera above the ground)
      ft: Math.min(BOUNDS.ft[1], Math.max(BOUNDS.ft[0], p.ft)),
      roll: Math.min(BOUNDS.roll[1], Math.max(BOUNDS.roll[0], p.roll)),
      pitch: Math.min(BOUNDS.pitch[1], Math.max(BOUNDS.pitch[0], p.pitch))
    };
  }

  // Free-parameter vector: degrees, except ft as 10*ln(ft) (~degree-sized steps).
  function toVec(p, free) { return free.map(function (k) { return k === 'ft' ? 10 * Math.log(p[k]) : p[k]; }); }
  function fromVec(v, base, free) {
    var p = { az: base.az, el: base.el, ft: base.ft, roll: base.roll, pitch: base.pitch };
    for (var i = 0; i < free.length; i++) p[free[i]] = free[i] === 'ft' ? Math.exp(v[i] / 10) : v[i];
    return clampP(p);
  }

  // Solve small dense SPD-ish system (A is m x m) by Gaussian elimination with pivoting.
  function linSolve(A, b, m) {
    var M = A.map(function (r, i) { return r.concat([b[i]]); });
    for (var c = 0; c < m; c++) {
      var piv = c;
      for (var r = c + 1; r < m; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
      if (Math.abs(M[piv][c]) < 1e-300) return null;
      var tmp = M[c]; M[c] = M[piv]; M[piv] = tmp;
      for (r = c + 1; r < m; r++) {
        var fct = M[r][c] / M[c][c];
        for (var k = c; k <= m; k++) M[r][k] -= fct * M[c][k];
      }
    }
    var x = new Array(m);
    for (var i = m - 1; i >= 0; i--) {
      var sum = M[i][m];
      for (var j = i + 1; j < m; j++) sum -= M[i][j] * x[j];
      x[i] = sum / M[i][i];
    }
    return x;
  }

  function makeEval(pairs, imgH, o, K, prior) {
    var n = pairs.length, W = new Float64Array(2 * n), Q = new Float64Array(2 * n);
    for (var i = 0; i < n; i++) { W[2 * i] = pairs[i].uv[0] / imgH; W[2 * i + 1] = pairs[i].uv[1] / imgH; }
    return function (p, res) {
      var S = camSetup(p, o), behind = 0;
      for (var i = 0; i < n; i++) if (projWith(S, pairs[i].P, Q, 2 * i) <= 1e-6) behind++;
      var sim = fitSim(Q, W, K, n, imgH, res);
      // weak prior: el and pitch are nearly interchangeable once the photo offset is free,
      // optional (pitchPriorDeg>0): softly hold pitch at init, 1 px of cost per pitchPriorDeg degrees.
      res[2 * n] = prior ? (p.pitch - prior.pitch) / prior.sigma : 0;
      var c = 0; for (i = 0; i <= 2 * n; i++) c += res[i] * res[i];
      if (behind || !(sim.a > 0)) c += 1e12 * (1 + behind); // points behind camera / mirrored fit
      sim.cost = c; return sim;
    };
  }

  function lm(evalF, start, free, nres, maxIt) {
    var m = free.length, r = new Float64Array(nres), rt = new Float64Array(nres);
    var v = toVec(start, free), p = fromVec(v, start, free); v = toVec(p, free);
    var cur = evalF(p, r).cost, lambda = 1e-3, h = 1e-5;
    if (m === 0) return { p: p, cost: cur };
    var J = []; for (var k = 0; k < m; k++) J.push(new Float64Array(nres));
    for (var it = 0; it < maxIt; it++) {
      for (k = 0; k < m; k++) {
        var v2 = v.slice(); v2[k] += h;
        evalF(fromVec(v2, start, free), rt);
        // (handles az wrap: fromVec wraps, residual still continuous)
        for (var i = 0; i < nres; i++) J[k][i] = (rt[i] - r[i]) / h;
      }
      var A = [], g = [];
      for (var a = 0; a < m; a++) {
        A.push(new Array(m)); var s = 0;
        for (i = 0; i < nres; i++) s += J[a][i] * r[i];
        g.push(-s);
        for (var b = 0; b < m; b++) { var t = 0; for (i = 0; i < nres; i++) t += J[a][i] * J[b][i]; A[a][b] = t; }
      }
      var improved = false;
      for (var tries = 0; tries < 12; tries++) {
        var Ad = A.map(function (row, ii) { var q = row.slice(); q[ii] += lambda * (row[ii] + 1e-9); return q; });
        var dx = linSolve(Ad, g, m);
        if (!dx) { lambda *= 10; continue; }
        var vn = v.map(function (x, ii) { return x + dx[ii]; });
        var pn = fromVec(vn, start, free), cn = evalF(pn, rt).cost;
        if (cn < cur) {
          var rel = (cur - cn) / (cur + 1e-30);
          p = pn; v = toVec(pn, free); cur = cn; r.set(rt);
          lambda = Math.max(lambda / 5, 1e-9); improved = true;
          var stepSz = 0; for (var ii = 0; ii < m; ii++) stepSz = Math.max(stepSz, Math.abs(dx[ii]));
          if (rel < 1e-10 || stepSz < 1e-8) return { p: p, cost: cur };
          break;
        }
        lambda *= 8;
      }
      if (!improved || cur < 1e-20) break;
    }
    return { p: p, cost: cur };
  }

  function solve(args) {
    var pairs = (args.pairs || []).filter(function (q) { return q && q.uv && q.P; });
    var imgH = args.imgH, o = opt(args.opts), n = pairs.length;
    var init = clampP(Object.assign({ az: 0, el: 10, ft: 30, roll: 0, pitch: 0 }, args.init || {}));
    var lock = Object.assign({}, args.lock || {}), warnings = [];
    if (n < 2 || !imgH) return { ok: false, params: init, sim: null, residualsPx: [], rmsPx: NaN, warning: 'need at least 2 point pairs' };
    var free = NAMES.filter(function (k) { return !lock[k]; });
    var auto = [];
    for (var li = 0; 2 * n < 3 + free.length && li < LOCK_ORDER.length; li++) {
      var k = LOCK_ORDER[li];
      if (free.indexOf(k) >= 0) { free.splice(free.indexOf(k), 1); auto.push(k); }
    }
    if (auto.length) warnings.push('too few points: locked ' + auto.join(', ') + ' at initial values');
    var exact = 2 * n === 3 + free.length;
    if (exact) warnings.push('exactly determined: residuals cannot reveal a bad click (add more points)');

    var sig = args.pitchPriorDeg != null ? args.pitchPriorDeg : 0;
    var prior = free.indexOf('pitch') >= 0 && sig > 0 ? { pitch: init.pitch, sigma: sig } : null;
    var K = new Float64Array(n).fill(1), nres = 2 * n + 1, evalF = makeEval(pairs, imgH, o, K, prior);
    // Starts
    var starts = [init], fr = function (k) { return free.indexOf(k) >= 0; };
    function add(d) { var s = Object.assign({}, init, d); starts.push(clampP(s)); }
    if (fr('az')) [30, -30, 60, -60, 180].forEach(function (d) { add({ az: init.az + d }); });
    if (fr('ft')) { add({ ft: init.ft * 0.5 }); add({ ft: init.ft * 2 }); }
    if (fr('roll') || fr('pitch')) add({ roll: fr('roll') ? 0 : init.roll, pitch: fr('pitch') ? 0 : init.pitch });
    if (fr('el')) add({ el: -init.el });

    // Distance from init (for breaking near-ties between equivalent views).
    function dist(p) {
      var d = 0; free.forEach(function (k) {
        var e = k === 'ft' ? 30 * Math.log(p.ft / init.ft) : k === 'az' ? ((p.az - init.az + 540) % 360) - 180 : p[k] - init[k];
        d += e * e;
      }); return d;
    }
    var sols = [];
    for (var si = 0; si < starts.length; si++) {
      var rr = lm(evalF, starts[si], free, nres, 100);
      sols.push(rr);
      if (si === 0 && rr.cost / n < 1e-16) break; // init basin already fits perfectly
    }
    sols.sort(function (x, y) { return x.cost - y.cost; });
    var best = sols[0], tieTol = Math.max(1e-6, best.cost * 0.02) + 0.01 * n; // ~0.1px rms
    sols.forEach(function (sl) { if (sl.cost <= best.cost + tieTol && dist(sl.p) < dist(best.p)) best = sl; });
    var r2 = lm(evalF, best.p, free, nres, 200); if (r2.cost <= best.cost) best = r2;

    var tmp = new Float64Array(nres), robust = args.robust !== false && !exact && 2 * n - 3 - free.length >= 2;
    function resids(p) {
      var sv = K.slice(); K.fill(1); var sim = evalF(p, tmp); K.set(sv);
      var e = []; for (var i = 0; i < n; i++) e.push(Math.hypot(tmp[2 * i], tmp[2 * i + 1]));
      return { sim: sim, e: e };
    }
    // Robust refinement (IRLS, Cauchy weights) so one bad click can't drag the fit.
    if (robust) {
      for (var ir = 0; ir < 6; ir++) {
        var e0 = resids(best.p).e, srt = e0.slice().sort(function (x, y) { return x - y; });
        var c = Math.max(3, 1.5 * srt[n >> 1]);
        for (var j = 0; j < n; j++) K[j] = 1 / (1 + (e0[j] / c) * (e0[j] / c));
        var r3 = lm(evalF, best.p, free, nres, 40); best = r3;
      }
      K.fill(1);
    }
    var R = resids(best.p), sim = R.sim, res = R.e, ss = 0;
    for (var i = 0; i < n; i++) ss += res[i] * res[i];
    var rms = Math.sqrt(ss / n);
    var ok = sim.cost < 1e11 && isFinite(rms);
    if (!ok) warnings.push('no valid solution (points behind camera or degenerate)');
    var outlier = -1;
    if (ok && !exact) {
      var sorted = res.slice().sort(function (x, y) { return x - y; }), med = sorted[n >> 1];
      if (sorted[n - 1] > Math.max(4 * med, 4)) {
        outlier = res.indexOf(sorted[n - 1]);
        warnings.push('pair ' + outlier + ' looks like a bad click (' + sorted[n - 1].toFixed(1) + ' px)');
      }
    }
    var params = {}; NAMES.forEach(function (k2) { params[k2] = best.p[k2]; });
    var out = { ok: ok, params: params, sim: { s: sim.s, tx: sim.tx, ty: sim.ty }, residualsPx: res, rmsPx: rms, free: free };
    if (outlier >= 0) out.outlier = outlier;
    if (warnings.length) out.warning = warnings.join('; ');
    return out;
  }

  var PhotoSolve = { project: project, depth: depth, solve: solve, bounds: BOUNDS, _camSetup: camSetup };
  if (typeof module !== 'undefined' && module.exports) module.exports = PhotoSolve;
  else root.PhotoSolve = PhotoSolve;
})(typeof globalThis !== 'undefined' ? globalThis : this);
