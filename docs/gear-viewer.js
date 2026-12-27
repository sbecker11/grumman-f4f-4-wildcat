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

/* PhotoPoints: mark where named model landmarks appear in a photo, then ask the host to solve the camera.
   Points are kept in PHOTO PIXELS of the image's natural size: {lm_id:[u,v]}.
   No dependencies. All CSS classes use the pp- prefix (points.css). */
(function (global) {
  'use strict';
  const SVGNS = 'http://www.w3.org/2000/svg';
  let uid = 0;

  function el(tag, attrs, parent) {
    const e = tag.startsWith('svg:') ? document.createElementNS(SVGNS, tag.slice(4)) : document.createElement(tag);
    if (attrs) for (const k in attrs) {
      if (k === 'text') e.textContent = attrs[k];
      else if (k === 'class') e.setAttribute('class', attrs[k]);
      else e.setAttribute(k, attrs[k]);
    }
    if (parent) parent.appendChild(e);
    return e;
  }
  const errClass = px => px < 3 ? 'pp-good' : px < 8 ? 'pp-fair' : 'pp-bad';
  const fmt = px => (px < 10 ? px.toFixed(1) : Math.round(px)) + ' px';
  const short = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;

  function create(opts) {
    const o = Object.assign({ minPoints: 4, labelChars: 20 }, opts);
    const { container, img, overlayParent } = o;
    const lms = o.landmarks.slice();
    const byId = Object.fromEntries(lms.map(l => [l.id, l]));
    const id = 'pp' + (++uid);
    let points = {};            // lm_id -> [u,v]
    let solved = null;          // last solve result, or null
    let stale = false;          // points changed since that solve
    let sel = null;             // selected lm_id (marker)
    let placing = false;
    let active = true;
    let drag = null;
    let rect = null;            // last overlay rect {l,t,w,h,nw,nh}
    let clearTimer = 0, solveSeq = 0;

    /* ---------- panel ---------- */
    const panel = el('div', { class: 'pp-panel', role: 'group', 'aria-labelledby': id + '-t' }, container);
    const head = el('div', { class: 'pp-row' }, panel);
    el('span', { class: 'pp-title', id: id + '-t', text: 'Match points' }, head);
    el('label', { class: 'pp-vh', for: id + '-sel', text: 'Landmark' }, head);
    const selEl = el('select', { id: id + '-sel', class: 'pp-sel', title: 'Choose a model landmark, then click where it is in the photo' }, head);
    const btn = (t, title, extra) => el('button', Object.assign({ type: 'button', class: 'pp-btn', title }, extra || {}), head).appendChild(document.createTextNode(t)).parentNode;
    const bPlace = btn('Place', 'Click the photo where the chosen landmark is (Esc to stop)', { 'aria-pressed': 'false' });
    const bRemove = btn('Remove', 'Remove the chosen landmark\'s point (Delete)');
    const bClear = btn('Clear all', 'Remove every point on this photo');
    const bSolve = btn('Solve', 'Fit the camera to the points');
    const autoL = el('label', { class: 'pp-auto', title: 'Solve again after every placement or drag' }, head);
    const autoC = el('input', { type: 'checkbox' }, autoL); autoC.checked = true;
    autoL.appendChild(document.createTextNode(' Auto'));
    const showL = el('label', { class: 'pp-auto', title: 'Show or hide the points on the photo (placing shows them)' }, head);
    const showC = el('input', { type: 'checkbox' }, showL); showC.checked = true;
    showL.appendChild(document.createTextNode(' Show points'));
    showC.addEventListener('change', () => render());
    showL.style.display = 'none';   // the host page has a Placed points button (setShowPoints)
    const status = el('div', { class: 'pp-status', role: 'status', 'aria-live': 'polite' }, panel);
    const sCount = el('span', { class: 'pp-count' }, status);
    const sRms = el('span', { class: 'pp-rms' }, status);
    const sMsg = el('span', { class: 'pp-msg' }, status);

    // options, grouped
    const optEls = {};
    {
      const groups = new Map();
      for (const l of lms) {
        const g = l.group || 'Other';
        if (!groups.has(g)) groups.set(g, el('optgroup', { label: g }, selEl));
        optEls[l.id] = el('option', { value: l.id }, groups.get(g));
      }
    }

    /* ---------- overlay ---------- */
    const svg = el('svg:svg', { class: 'pp-ov', 'aria-label': 'Match points on the photo', role: 'group' });
    overlayParent.appendChild(svg);
    const gLines = el('svg:g', { class: 'pp-lines' }, svg);
    const gMarks = el('svg:g', { class: 'pp-marks' }, svg);
    const gProj = el('svg:g', { class: 'pp-projs' }, svg);   // projected dots above the rings
    const marks = {};           // lm_id -> {g, ring, dot, text, title}

    /* ---------- geometry ---------- */
    function measure() {
      const nw = img.naturalWidth, nh = img.naturalHeight;
      if (!nw || !nh || img.hidden) return null;
      const s = img.style, num = (v, d) => { const x = parseFloat(v); return isFinite(x) ? x : d; };
      const w = num(s.width, img.offsetWidth), h = num(s.height, img.offsetHeight);
      if (!w || !h) return null;
      return { l: num(s.left, img.offsetLeft), t: num(s.top, img.offsetTop), w, h, nw, nh };
    }
    const toScr = (u, v) => [u * rect.w / rect.nw, v * rect.h / rect.nh];
    function toPhoto(e) {
      const r = svg.getBoundingClientRect();
      return [(e.clientX - r.left) * rect.nw / r.width, (e.clientY - r.top) * rect.nh / r.height];
    }

    /* ---------- drawing ---------- */
    function residual(lid) { return solved && !stale && solved.residualsPx ? solved.residualsPx[lid] : undefined; }
    function markFor(lid) {
      if (marks[lid]) return marks[lid];
      const l = byId[lid];
      const g = el('svg:g', { class: 'pp-mk', tabindex: '0', role: 'button', 'data-id': lid }, gMarks);
      const title = el('svg:title', {}, g);
      el('svg:circle', { class: 'pp-hit', r: 11 }, g);
      el('svg:path', { class: 'pp-ring', d: 'M-5.5,-5.5L5.5,5.5M-5.5,5.5L5.5,-5.5' }, g);   // your click: a yellow ×
      const text = el('svg:text', { class: 'pp-lab', x: 9, y: -8 }, g);
      g.addEventListener('pointerdown', ev => onMarkDown(ev, lid));
      g.addEventListener('focus', () => select(lid, false));
      return (marks[lid] = { g, title, text, name: l ? l.name : lid });
    }
    function redraw() {
      rect = measure();
      svg.style.display = active && rect && (showC.checked || placing || (sel && points[sel])) ? '' : 'none';
      if (!rect) return;
      Object.assign(svg.style, { left: rect.l + 'px', top: rect.t + 'px', width: rect.w + 'px', height: rect.h + 'px' });
      svg.setAttribute('width', rect.w); svg.setAttribute('height', rect.h);
      for (const lid in marks) if (!points[lid]) { marks[lid].g.remove(); delete marks[lid]; }
      gLines.textContent = ''; gProj.textContent = '';
      for (const lid in points) {
        const m = markFor(lid), [x, y] = toScr(points[lid][0], points[lid][1]), r = residual(lid);
        const vis = showC.checked || lid === sel || lid === selEl.value;   // with Show points off, only the point being placed or selected shows
        m.g.style.display = vis ? '' : 'none';
        m.g.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)})`);
        m.g.setAttribute('class', 'pp-mk' + (lid === sel ? ' pp-selected' : ''));
        m.text.setAttribute('class', 'pp-lab' + (r !== undefined ? ' ' + errClass(r) : ''));
        const lab = short(m.name, o.labelChars) + (r !== undefined ? ' · ' + fmt(r) : '');
        m.text.textContent = lab;
        m.title.textContent = m.name + (r !== undefined ? ` — off by ${fmt(r)}` : '');
        m.g.setAttribute('aria-label', m.name + (r !== undefined ? `, off by ${fmt(r)}` : '') + '. Arrow keys move it, Delete removes it.');
        m.g.setAttribute('aria-pressed', lid === sel ? 'true' : 'false');
        const p = solved && !stale && solved.projected && solved.projected[lid];
        if (p && vis) {
          const [px, py] = toScr(p[0], p[1]), c = r !== undefined ? errClass(r) : '';
          el('svg:line', { class: 'pp-res ' + c, x1: x, y1: y, x2: px, y2: py }, gLines);
          el('svg:circle', { class: 'pp-proj', cx: px, cy: py, r: 5 }, gProj);   // model landmark after a solve: a cyan ○
        }
      }
      if (sel && marks[sel] && gMarks.lastChild !== marks[sel].g) {   // selected on top, without losing keyboard focus
        const g = marks[sel].g, had = document.activeElement === g;
        gMarks.appendChild(g); if (had) g.focus({ preventScroll: true });
      }
    }
    function updatePanel() {
      for (const l of lms) optEls[l.id].textContent = (points[l.id] ? '✓ ' : '\u2003 ') + l.name;
      const n = Object.keys(points).length, cur = selEl.value;
      bRemove.disabled = !points[sel || cur];
      bClear.disabled = n === 0;
      bSolve.disabled = n < o.minPoints;
      bPlace.setAttribute('aria-pressed', placing ? 'true' : 'false');
      svg.classList.toggle('pp-placing', placing);
      sCount.textContent = `${n} of ${o.minPoints}+ points`;
      if (solved && solved.ok && !stale && isFinite(solved.rmsPx)) {
        sRms.textContent = ''; sRms.className = 'pp-rms';   // the error is shown as RMSE in the Points section
      } else { sRms.textContent = solved && stale ? ' · moved since solve' : ''; sRms.className = 'pp-rms'; }
      let msg = '';
      if (placing) msg = `Click the photo where “${(byId[cur] || {}).name || cur}” is · Esc to stop`;
      else if (solved && !stale && solved.warning) msg = solved.warning;
      else if (solved && !solved.ok && !stale) msg = 'Solve failed';
      else if (n < o.minPoints) msg = `Place ${o.minPoints - n} more to solve`;
      sMsg.textContent = msg ? ' · ' + msg : '';
      sMsg.classList.toggle('pp-warn', !placing && !!(solved && !stale && (solved.warning || !solved.ok)));
      if (!active) { for (const c of [selEl, bPlace, bRemove, bClear, bSolve, autoC]) c.disabled = true; sMsg.textContent = ' · Load a photo to place points'; sMsg.classList.remove('pp-warn'); }
      else { selEl.disabled = bPlace.disabled = autoC.disabled = false; }
      panel.classList.toggle('pp-off', !active);
    }
    function render() { redraw(); updatePanel(); }

    /* ---------- actions ---------- */
    function select(lid, focusMark) {
      sel = lid && points[lid] ? lid : null;
      if (lid) selEl.value = lid;
      render();
      if (focusMark && sel && marks[sel]) marks[sel].g.focus({ preventScroll: true });
    }
    function setPlacing(on) {
      placing = !!on && active && !!measure();
      render();
    }
    function nextUnplaced(after) {
      const i = lms.findIndex(l => l.id === after);
      for (let k = 1; k <= lms.length; k++) { const l = lms[(i + k) % lms.length]; if (!points[l.id]) return l.id; }
      return null;
    }
    function changed() {
      stale = !!solved;
      try { o.onChange && o.onChange(copy()); } catch (e) { console.error(e); }
      if (autoC.checked && Object.keys(points).length >= o.minPoints) solve();
      else render();
    }
    function copy() { const r = {}; for (const k in points) r[k] = points[k].slice(); return r; }
    function remove(lid) {
      if (!lid || !points[lid]) return;
      delete points[lid];
      if (sel === lid) sel = null;
      if (solved && solved.projected) delete solved.projected[lid];
      changed();
    }
    function solve() {
      if (!o.onSolve || Object.keys(points).length < o.minPoints) return render();
      const seq = ++solveSeq;
      let res;
      try { res = o.onSolve(copy()); } catch (e) { res = { ok: false, warning: String(e.message || e) }; }
      Promise.resolve(res).then(r => {
        if (seq !== solveSeq) return;            // a newer solve superseded this one
        solved = r || { ok: false }; stale = false; render();
      }, e => { if (seq === solveSeq) { solved = { ok: false, warning: String(e.message || e) }; stale = false; render(); } });
      render();
    }

    /* ---------- events ---------- */
    const on = (t, ev, f, c) => { t.addEventListener(ev, f, c); offs.push(() => t.removeEventListener(ev, f, c)); };
    const offs = [];
    on(selEl, 'change', () => {
      const lid = selEl.value;
      if (points[lid]) { placing = false; select(lid, false); }
      else { sel = null; setPlacing(true); }      // choosing an unplaced landmark goes straight to placing it
    });
    on(bPlace, 'click', () => setPlacing(!placing));
    on(bRemove, 'click', () => remove(sel || selEl.value));
    on(bClear, 'click', () => {
      if (!clearTimer) {                         // two presses, so one stray click cannot wipe the work
        bClear.textContent = 'Confirm clear'; bClear.classList.add('pp-arm');
        clearTimer = setTimeout(disarm, 3000); return;
      }
      disarm(); points = {}; sel = null; solved = null; stale = false; placing = false; changed();
    });
    function disarm() { clearTimeout(clearTimer); clearTimer = 0; bClear.textContent = 'Clear all'; bClear.classList.remove('pp-arm'); }
    on(bSolve, 'click', solve);
    on(autoC, 'change', () => { if (autoC.checked && stale) solve(); });

    // placing: the overlay itself takes the click (pointer-events only in this mode)
    on(svg, 'pointerdown', ev => {
      if (!placing || ev.target.closest('.pp-mk') || ev.button !== 0) return;
      ev.stopPropagation(); ev.preventDefault();
      const lid = selEl.value; if (!rect || !byId[lid]) return;
      points[lid] = toPhoto(ev).map(x => Math.round(x * 10) / 10);
      const nx = nextUnplaced(lid);
      if (nx) selEl.value = nx; else placing = false;   // chain to the next unplaced landmark
      sel = lid;
      changed();
    });
    function onMarkDown(ev, lid) {
      if (ev.button !== 0) return;
      ev.stopPropagation(); ev.preventDefault();         // keep the 3D view's own pointer handlers out of it
      select(lid, true);
      const p0 = toPhoto(ev);
      drag = { lid, id: ev.pointerId, off: [points[lid][0] - p0[0], points[lid][1] - p0[1]], moved: false, g: marks[lid].g };
      drag.g.setPointerCapture(ev.pointerId);
      svg.classList.add('pp-dragging');
    }
    on(svg, 'pointermove', ev => {
      if (!drag || ev.pointerId !== drag.id) return;
      ev.stopPropagation();
      const p = toPhoto(ev);
      points[drag.lid] = [Math.round((p[0] + drag.off[0]) * 10) / 10, Math.round((p[1] + drag.off[1]) * 10) / 10];
      drag.moved = true; stale = !!solved; redraw();
    });
    const endDrag = ev => {
      if (!drag || ev.pointerId !== drag.id) return;
      ev.stopPropagation();
      try { drag.g.releasePointerCapture(drag.id); } catch (_) { }
      const moved = drag.moved; drag = null; svg.classList.remove('pp-dragging');
      if (moved) changed(); else render();
    };
    on(svg, 'pointerup', endDrag); on(svg, 'pointercancel', endDrag);

    on(document, 'keydown', ev => {
      if (!active) return;
      if (ev.key === 'Escape' && placing) { setPlacing(false); ev.preventDefault(); return; }
      const t = ev.target, typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
      const onMark = t && t.closest && t.closest('.pp-mk');
      if (!sel || typing) return;
      // Only when focus is on a marker, the panel's buttons, or nowhere in particular
      if (!(onMark || panel.contains(t) || t === document.body || t === overlayParent)) return;
      if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); const nx = sel; remove(nx); selEl.focus(); return; }
      if (onMark && /^Arrow/.test(ev.key)) {
        ev.preventDefault();
        const s = ev.shiftKey ? 10 : 1, d = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[ev.key];
        points[sel] = [points[sel][0] + d[0], points[sel][1] + d[1]];
        clearTimeout(keyTimer); stale = !!solved; redraw();
        keyTimer = setTimeout(changed, 350);       // one onChange/solve per burst of key presses
      }
    });
    let keyTimer = 0;
    on(img, 'load', () => render());
    // follow the photo when the host moves/resizes it (refresh() still works if this is not enough)
    const mo = new MutationObserver(() => { const r = measure(); if (!r || !rect || ['l', 't', 'w', 'h', 'nw', 'nh'].some(k => r[k] !== rect[k]) || svg.style.display === 'none') render(); });
    mo.observe(img, { attributes: true, attributeFilter: ['style', 'hidden', 'src'] });
    let ro = null;
    if (global.ResizeObserver) { ro = new ResizeObserver(() => redraw()); ro.observe(overlayParent); }

    /* ---------- public ---------- */
    function load(pts) {
      points = {}; for (const k in (pts || {})) if (byId[k] && Array.isArray(pts[k])) points[k] = [+pts[k][0], +pts[k][1]];
      solved = null; stale = false; sel = null; placing = false; drag = null; solveSeq++;
      const first = nextUnplaced(lms.length ? lms[lms.length - 1].id : null);
      selEl.value = first || (lms[0] && lms[0].id) || '';
      render();
    }
    function setPhotoActive(b) {
      active = !!b;   // the panel stays visible; its controls are disabled until a photo is loaded
      if (!active) { placing = false; drag = null; }
      render();
    }
    function destroy() {
      offs.forEach(f => f()); mo.disconnect(); ro && ro.disconnect();
      clearTimeout(clearTimer); clearTimeout(keyTimer);
      panel.remove(); svg.remove();
    }
    load(o.getPoints ? o.getPoints() : {});
    return { setPhotoActive, load, refresh: render, destroy, getPoints: copy, solve, setShowPoints: v => { showC.checked = !!v; if (!v) sel = null; render(); } };
  }

  global.PhotoPoints = { create };
})(typeof window !== 'undefined' ? window : this);

const KIT_DATA={"side":[[[270.14,51.73],[269.26,53.78],[267.65,55.39],[265.31,56.71],[260.63,58.02],[254.19,58.32],[254.04,61.39],[253.61,61.68],[253.02,61.39],[253.02,58.46],[252.73,58.17],[249.07,58.17],[245.12,57.73],[243.36,57.29],[240.73,56.12],[238.24,53.49],[236.19,47.63],[235.61,46.76],[235.31,45.29],[234.58,43.97],[234.29,42.66],[233.26,40.9],[232.53,38.85],[231.8,38.12],[231.8,37.24],[230.92,35.78],[230.78,35.05],[230.04,34.17],[229.46,32.71],[225.95,27.73],[223.17,24.8],[219.8,22.46],[216.14,20.85],[211.02,19.98],[202.09,19.98],[193.75,21.15],[193.17,21.73],[190.97,21.58],[190.39,21.73],[189.22,22.76],[188.19,22.76],[187.75,22.46],[185.56,22.76],[184.39,23.49],[183.22,23.34],[175.61,25.39],[173.56,25.68],[171.66,26.41],[170.34,26.56],[169.46,27.0],[161.7,28.76],[158.63,29.78],[152.63,31.1],[149.27,39.73],[148.83,40.32],[148.53,41.78],[146.05,48.22],[145.61,48.8],[144.88,48.95],[144.29,48.51],[144.29,47.78],[149.41,32.85],[149.27,31.98],[148.24,31.98],[147.22,32.41],[137.12,34.32],[129.66,35.34],[125.12,35.63],[124.1,36.51],[120.58,36.37],[112.24,36.95],[106.83,36.95],[99.36,37.39],[95.12,36.22],[92.49,34.9],[91.32,33.44],[90.29,31.24],[88.97,29.34],[88.83,28.61],[86.63,25.1],[79.02,24.95],[56.49,23.78],[42.29,22.61],[32.34,21.15],[21.51,18.22],[20.49,17.63],[20.19,3.0],[18.73,3.0],[18.15,2.56],[17.41,2.56],[16.98,3.15],[16.24,3.44],[16.68,6.8],[15.07,7.39],[13.17,7.39],[11.56,6.66],[11.56,6.07],[11.85,5.78],[11.85,3.88],[11.27,3.44],[6.44,3.44],[5.85,2.85],[5.71,1.39],[0.88,1.39],[0.0,0.66],[0.0,-0.51],[0.88,-1.39],[5.71,-1.54],[5.85,-3.0],[6.44,-3.44],[11.27,-3.44],[11.85,-4.61],[11.71,-6.95],[12.15,-7.24],[16.39,-7.1],[16.54,-3.88],[17.41,-2.71],[18.0,-2.71],[18.59,-3.29],[20.19,-3.29],[20.34,-15.15],[21.22,-16.46],[24.0,-18.95],[26.63,-20.12],[30.58,-21.29],[36.29,-22.46],[43.76,-23.34],[44.19,-24.07],[44.93,-24.37],[50.93,-24.51],[56.05,-24.22],[58.54,-24.61],[58.54,-25.03],[59.07,-26.06],[59.59,-26.59],[60.12,-26.95],[60.65,-27.21],[61.17,-27.39],[61.7,-27.52],[62.23,-27.59],[62.75,-27.61],[79.66,-29.38],[80.62,-29.37],[81.58,-29.35],[82.53,-29.31],[83.49,-29.23],[84.45,-29.12],[85.41,-28.97],[86.37,-28.78],[87.33,-28.54],[88.29,-28.25],[89.25,-27.91],[90.21,-27.51],[91.16,-27.05],[92.12,-26.54],[93.08,-25.96],[94.04,-25.32],[95.0,-24.61],[99.22,-24.8],[99.51,-25.1],[99.8,-36.07],[100.24,-36.37],[100.68,-36.07],[100.97,-25.24],[101.71,-24.66],[114.0,-24.51],[114.73,-25.1],[116.63,-25.1],[117.22,-24.51],[129.8,-23.93],[142.39,-22.9],[145.31,-22.9],[173.85,-19.98],[174.58,-19.68],[184.97,-18.51],[186.44,-18.07],[200.48,-16.02],[207.51,-14.56],[217.46,-12.95],[223.9,-11.49],[225.95,-11.34],[226.53,-11.78],[235.31,-11.78],[235.75,-11.49],[235.9,-9.44],[236.19,-9.15],[237.22,-9.15],[242.92,-7.83],[245.7,-7.54],[255.95,-5.49],[257.12,-5.49],[265.75,-7.54],[266.63,-6.66],[266.34,-5.63],[265.17,-4.46],[265.17,-3.88],[265.75,-2.71],[265.17,0.07],[266.34,0.66],[266.04,2.27],[273.65,7.54],[272.34,25.24],[271.75,28.9],[271.17,39.58],[270.43,45.29],[270.14,51.73]],[[86.49,24.29],[87.73,27.22],[90.29,31.98],[92.49,34.76],[95.41,36.51],[99.8,37.24],[111.51,36.95],[124.46,36.51],[124.68,21.73],[100.53,21.37],[88.83,22.1],[87.0,23.05],[86.49,24.29]]],"gear":[[[93.51,-24.95],[58.68,-24.95],[58.83,-25.68],[59.56,-26.85],[61.46,-27.0],[61.9,-27.58],[62.93,-28.02],[62.19,-33.15],[61.17,-36.66],[60.88,-38.71],[61.9,-38.71],[63.51,-37.97],[64.39,-37.97],[65.12,-38.27],[65.12,-38.85],[62.63,-40.61],[61.32,-42.22],[60.0,-45.0],[59.71,-46.76],[59.85,-49.97],[60.58,-52.02],[61.61,-53.93],[64.68,-56.56],[66.73,-57.58],[69.22,-58.02],[71.56,-57.88],[73.32,-57.44],[75.66,-56.27],[77.27,-54.66],[77.71,-54.51],[79.02,-52.46],[79.9,-49.97],[80.05,-47.05],[79.46,-44.41],[78.88,-43.24],[78.29,-42.51],[78.14,-41.93],[75.95,-39.73],[75.95,-39.15],[76.39,-38.27],[76.39,-37.1],[77.12,-35.93],[78.44,-32.71],[78.58,-31.54],[78.88,-31.1],[78.88,-29.78],[79.17,-29.49],[80.34,-29.34],[85.61,-29.49],[88.39,-28.46],[90.88,-27.15],[93.36,-25.39],[93.51,-24.95]],[[226.39,-11.63],[226.39,-12.37],[227.26,-13.54],[227.41,-14.12],[228.43,-15.29],[229.61,-15.59],[230.04,-16.76],[229.9,-19.1],[230.63,-20.71],[231.36,-21.44],[232.68,-22.17],[234.58,-22.32],[236.19,-21.58],[237.36,-20.27],[237.8,-19.1],[237.8,-17.63],[236.92,-15.88],[236.19,-15.15],[234.73,-14.41],[233.26,-14.41],[232.24,-14.71],[231.65,-15.15],[231.07,-15.15],[230.78,-14.71],[230.92,-13.98],[232.97,-13.39],[234.29,-13.39],[235.31,-13.1],[235.61,-11.63],[226.39,-11.63]]],"top":[],"top3":[[[86.48,12.314,-180.86],[76.43,12.257,-180.14],[71.05,12.059,-177.63],[69.97,11.918,-175.83],[69.26,10.449,-157.17],[67.1,8.275,-129.54],[66.03,5.931,-99.76],[64.23,4.321,-79.3],[63.52,2.626,-57.77],[62.8,2.514,-56.34],[59.21,2.429,-55.26],[56.34,2.288,-53.47],[53.83,1.892,-48.44],[54.19,1.61,-44.86],[55.62,1.384,-41.98],[62.08,1.073,-38.04],[61.72,0.791,-34.45],[59.93,0.678,-33.01],[60.29,0.396,-29.43],[61.36,0.254,-27.63],[61.36,0.028,-24.76],[58.85,0.0,-23.68],[49.88,0.0,-23.68],[47.73,0.0,-24.4],[44.14,0.0,-22.97],[34.81,0.0,-21.89],[25.48,0.0,-19.38],[24.4,0.0,-18.66],[24.04,0.0,-4.31],[21.53,0.0,-4.31],[20.1,0.0,-3.23],[17.22,0.0,-3.23],[15.79,0.0,-4.31],[7.18,0.0,-3.59],[5.38,0.0,-1.44],[1.08,0.0,-1.44],[0.0,0.0,-0.72],[0.36,0.0,1.08],[5.74,0.0,1.44],[6.1,0.0,2.87],[7.18,0.0,3.59],[15.79,0.0,4.31],[17.22,0.0,3.23],[19.02,0.0,3.23],[21.17,0.0,4.31],[24.04,0.0,4.31],[24.4,0.0,18.66],[27.63,0.0,20.45],[33.01,0.0,21.89],[43.06,0.0,22.97],[47.01,0.028,24.76],[49.52,0.0,24.04],[59.21,0.0,24.4],[61.0,0.085,25.48],[61.0,0.283,27.99],[59.93,0.396,29.43],[59.57,0.593,31.94],[59.93,0.706,33.37],[61.36,0.819,34.81],[61.36,1.102,38.4],[55.26,1.384,41.98],[53.47,1.61,44.86],[53.11,1.949,49.16],[55.26,2.26,53.11],[58.13,2.429,55.26],[62.08,2.542,56.7],[62.8,2.711,58.85],[64.23,5.563,95.09],[65.67,7.089,114.47],[65.31,7.654,121.65],[66.03,7.71,122.37],[66.74,9.743,148.2],[68.18,11.635,172.24],[66.74,11.72,173.32],[66.74,11.777,174.04],[68.54,11.861,175.11],[68.9,12.031,177.27],[72.13,12.229,179.78],[76.43,12.314,180.86],[82.89,12.342,181.22],[115.19,11.946,176.19],[116.62,11.834,174.76],[118.78,10.421,156.81],[120.57,9.772,148.56],[124.16,7.569,120.57],[126.67,6.468,106.58],[126.67,6.213,103.35],[134.57,2.231,52.75],[135.64,1.384,41.98],[137.44,0.678,33.01],[138.15,0.057,25.12],[139.23,0.0,22.97],[178.34,0.0,19.02],[226.79,16.98,10.77],[241.86,16.98,61.72],[245.09,16.98,64.59],[252.98,16.98,65.31],[254.06,16.98,64.59],[258.73,16.98,64.59],[264.11,16.98,63.52],[266.62,16.98,62.44],[273.08,16.98,14.35],[272.72,16.98,12.92],[260.52,16.98,6.46],[260.88,16.98,4.31],[268.41,16.98,2.51],[270.93,16.98,2.51],[272.0,16.98,1.79],[272.0,16.98,0.72],[266.26,16.98,-1.44],[263.39,16.98,-1.44],[259.44,16.98,-2.51],[259.8,16.98,-4.31],[273.08,16.98,-11.12],[267.34,16.98,-59.21],[265.9,16.98,-61.0],[258.73,16.98,-62.44],[250.11,16.98,-63.16],[245.09,16.98,-62.44],[243.29,16.98,-61.36],[226.79,16.98,-8.97],[192.7,0.0,-15.43],[178.7,0.0,-17.22],[174.4,0.0,-18.66],[143.18,0.0,-21.17],[139.59,0.0,-21.89],[138.51,0.0,-22.97],[131.69,4.123,-76.79],[127.03,6.439,-106.22],[122.72,9.207,-141.38],[122.01,9.348,-143.18],[122.72,9.715,-147.84],[121.29,10.393,-156.46],[120.21,10.506,-157.89],[119.14,10.958,-163.63],[118.06,11.834,-174.76],[116.98,11.889,-175.47],[105.5,12.059,-177.63],[88.63,12.229,-179.78],[86.48,12.314,-180.86]]],"lines3":[[[123.8,21.58,-9.69],[94.38,21.58,-10.05],[90.43,21.58,-8.97],[87.92,21.58,-6.46],[86.48,21.58,-2.87],[86.48,21.58,3.59],[87.92,21.58,7.18],[90.43,21.58,9.69],[94.38,21.58,10.77],[123.8,21.58,10.77]],[[100.17,21.58,10.41],[100.17,23.63,10.32],[100.17,25.64,10.05],[100.17,27.57,9.61],[100.17,29.41,9.01],[100.17,31.11,8.26],[100.17,32.65,7.36],[100.17,34.0,6.34],[100.17,35.14,5.2],[100.17,36.04,3.98],[100.17,36.7,2.69],[100.17,37.1,1.36],[100.17,37.23,0.0],[100.17,37.1,-1.36],[100.17,36.7,-2.69],[100.17,36.04,-3.98],[100.17,35.14,-5.2],[100.17,34.0,-6.34],[100.17,32.65,-7.36],[100.17,31.11,-8.26],[100.17,29.41,-9.01],[100.17,27.57,-9.61],[100.17,25.64,-10.05],[100.17,23.63,-10.32],[100.17,21.58,-10.41]],[[111.51,21.58,10.41],[111.51,23.59,10.32],[111.51,25.56,10.05],[111.51,27.47,9.61],[111.51,29.27,9.01],[111.51,30.94,8.26],[111.51,32.45,7.36],[111.51,33.78,6.34],[111.51,34.89,5.2],[111.51,35.78,3.98],[111.51,36.43,2.69],[111.51,36.82,1.36],[111.51,36.95,0.0],[111.51,36.82,-1.36],[111.51,36.43,-2.69],[111.51,35.78,-3.98],[111.51,34.89,-5.2],[111.51,33.78,-6.34],[111.51,32.45,-7.36],[111.51,30.94,-8.26],[111.51,29.27,-9.01],[111.51,27.47,-9.61],[111.51,25.56,-10.05],[111.51,23.59,-10.32],[111.51,21.58,-10.41]],[[124.1,21.58,10.41],[124.1,23.53,10.32],[124.1,25.45,10.05],[124.1,27.3,9.61],[124.1,29.05,9.01],[124.1,30.68,8.26],[124.1,32.15,7.36],[124.1,33.44,6.34],[124.1,34.52,5.2],[124.1,35.39,3.98],[124.1,36.01,2.69],[124.1,36.4,1.36],[124.1,36.52,0.0],[124.1,36.4,-1.36],[124.1,36.01,-2.69],[124.1,35.39,-3.98],[124.1,34.52,-5.2],[124.1,33.44,-6.34],[124.1,32.15,-7.36],[124.1,30.68,-8.26],[124.1,29.05,-9.01],[124.1,27.3,-9.61],[124.1,25.45,-10.05],[124.1,23.53,-10.32],[124.1,21.58,-10.41]],[[86.49,21.58,10.41],[87.27,23.3,10.32],[88.04,24.99,10.05],[88.78,26.63,9.61],[89.49,28.17,9.01],[90.14,29.6,8.26],[90.73,30.9,7.36],[91.25,32.03,6.34],[91.68,32.99,5.2],[92.03,33.75,3.98],[92.28,34.31,2.69],[92.43,34.64,1.36],[92.49,34.76,0.0],[92.43,34.64,-1.36],[92.28,34.31,-2.69],[92.03,33.75,-3.98],[91.68,32.99,-5.2],[91.25,32.03,-6.34],[90.73,30.9,-7.36],[90.14,29.6,-8.26],[89.49,28.17,-9.01],[88.78,26.63,-9.61],[88.04,24.99,-10.05],[87.27,23.3,-10.32],[86.49,21.58,-10.41]],[[92.49,34.76,0],[95.41,36.51,0],[99.8,37.24,0],[111.51,36.95,0],[124.46,36.51,0]],[[90.39,31.83,6.54],[92.16,31.83,6.54],[93.93,31.83,7.12],[95.71,31.83,7.59],[97.48,31.83,7.72],[99.26,31.83,7.84],[101.03,31.83,7.86],[102.81,31.83,7.84],[104.58,31.83,7.82],[106.35,31.83,7.81],[108.13,31.83,7.79],[109.9,31.83,7.77],[111.68,31.83,7.75],[113.45,31.83,7.73],[115.22,31.83,7.7],[117.0,31.83,7.68],[118.77,31.83,7.65],[120.55,31.83,7.63],[122.32,31.83,7.6],[124.1,31.83,7.57]],[[90.39,31.83,-6.54],[92.16,31.83,-6.54],[93.93,31.83,-7.12],[95.71,31.83,-7.59],[97.48,31.83,-7.72],[99.26,31.83,-7.84],[101.03,31.83,-7.86],[102.81,31.83,-7.84],[104.58,31.83,-7.82],[106.35,31.83,-7.81],[108.13,31.83,-7.79],[109.9,31.83,-7.77],[111.68,31.83,-7.75],[113.45,31.83,-7.73],[115.22,31.83,-7.7],[117.0,31.83,-7.68],[118.77,31.83,-7.65],[120.55,31.83,-7.63],[122.32,31.83,-7.6],[124.1,31.83,-7.57]],[[14.74,47.56,0.0],[14.74,46.76,-0.04],[14.74,46.32,-0.04],[14.74,45.88,0.11],[14.74,45.44,0.11],[14.74,45.0,0.26],[14.74,44.56,0.4],[14.74,44.12,0.4],[14.74,43.68,0.55],[14.74,43.24,0.55],[14.74,42.8,0.7],[14.74,42.37,0.7],[14.74,41.93,0.7],[14.74,41.49,0.7],[14.74,41.05,0.84],[14.74,40.61,0.84],[14.74,40.17,0.84],[14.74,39.73,0.84],[14.74,39.29,0.99],[14.74,38.85,0.99],[14.74,38.41,1.13],[14.74,37.97,1.13],[14.74,37.54,1.13],[14.74,37.1,1.13],[14.74,36.66,1.13],[14.74,36.22,1.28],[14.74,35.78,1.28],[14.74,35.34,1.28],[14.74,34.9,1.28],[14.74,34.46,1.28],[14.74,34.02,1.43],[14.74,33.58,1.43],[14.74,33.15,1.43],[14.74,32.71,1.43],[14.74,32.27,1.57],[14.74,31.83,1.57],[14.74,31.39,1.57],[14.74,30.95,1.57],[14.74,30.51,1.57],[14.74,30.07,1.57],[14.74,29.63,1.57],[14.74,29.19,1.57],[14.74,28.76,1.57],[14.74,28.32,1.57],[14.74,27.88,1.57],[14.74,27.44,1.57],[14.74,27.0,1.57],[14.74,26.56,1.57],[14.74,26.12,1.57],[14.74,25.68,1.57],[14.74,25.24,1.57],[14.74,24.8,1.57],[14.74,24.37,1.57],[14.74,23.93,1.57],[14.74,23.49,1.57],[14.74,23.05,1.57],[14.74,22.61,1.57],[14.74,22.17,1.57],[14.74,21.73,1.57],[14.74,21.29,1.72],[14.74,20.85,1.87],[14.74,20.41,2.01],[14.74,19.98,2.01],[14.74,19.54,2.01],[14.74,19.1,2.16],[14.74,18.66,2.16],[14.74,18.22,2.16],[14.74,17.78,2.3],[14.74,17.34,2.3],[14.74,16.9,2.45],[14.74,16.46,2.45],[14.74,16.02,2.45],[14.74,15.59,2.6],[14.74,15.15,2.6],[14.74,14.71,2.6],[14.74,14.27,2.6],[14.74,13.83,2.74],[14.74,13.39,2.74],[14.74,12.95,2.74],[14.74,12.51,2.74],[14.74,12.07,2.89],[14.74,11.63,2.89],[14.74,11.19,2.89],[14.74,10.76,2.89],[14.74,10.32,4.21],[14.74,9.88,2.89],[14.74,9.44,2.89],[14.74,9.0,2.89],[14.74,8.56,2.89],[14.74,8.12,2.74],[14.74,7.68,1.87],[14.74,7.68,-0.48],[14.74,8.12,-1.65],[14.74,8.56,-1.79],[14.74,9.0,-1.79],[14.74,9.44,-1.79],[14.74,9.88,-1.79],[14.74,10.32,-1.79],[14.74,10.76,-1.79],[14.74,11.19,-1.79],[14.74,11.63,-1.79],[14.74,12.07,-1.79],[14.74,12.51,-1.79],[14.74,12.95,-1.79],[14.74,13.39,-1.79],[14.74,13.83,-1.79],[14.74,14.27,-1.79],[14.74,14.71,-1.79],[14.74,15.15,-1.79],[14.74,15.59,-1.79],[14.74,16.02,-1.79],[14.74,16.46,-1.79],[14.74,16.9,-1.65],[14.74,17.34,-1.65],[14.74,17.78,-1.65],[14.74,18.22,-1.65],[14.74,18.66,-1.65],[14.74,19.1,-1.65],[14.74,19.54,-1.65],[14.74,19.98,-1.5],[14.74,20.41,-1.5],[14.74,20.85,-1.5],[14.74,21.29,-1.35],[14.74,21.73,-1.35],[14.74,22.17,-1.35],[14.74,22.61,-1.35],[14.74,23.05,-1.35],[14.74,23.49,-1.5],[14.74,23.93,-1.5],[14.74,24.37,-1.5],[14.74,24.8,-1.5],[14.74,25.24,-1.5],[14.74,25.68,-1.5],[14.74,26.12,-1.65],[14.74,26.56,-1.5],[14.74,27.0,-1.65],[14.74,27.44,-1.65],[14.74,27.88,-1.65],[14.74,28.32,-1.65],[14.74,28.76,-1.65],[14.74,29.19,-1.65],[14.74,29.63,-1.65],[14.74,30.07,-1.65],[14.74,30.51,-1.65],[14.74,30.95,-1.5],[14.74,31.39,-1.5],[14.74,31.83,-1.65],[14.74,32.27,-1.65],[14.74,32.71,-1.65],[14.74,33.15,-1.65],[14.74,33.58,-1.5],[14.74,34.02,-1.5],[14.74,34.46,-1.5],[14.74,34.9,-1.5],[14.74,35.34,-1.35],[14.74,35.78,-1.5],[14.74,36.22,-1.35],[14.74,36.66,-1.35],[14.74,37.1,-1.35],[14.74,37.54,-1.35],[14.74,37.97,-1.35],[14.74,38.41,-1.35],[14.74,38.85,-1.35],[14.74,39.29,-1.21],[14.74,39.73,-1.21],[14.74,40.17,-1.21],[14.74,40.61,-1.21],[14.74,41.05,-1.21],[14.74,41.49,-1.21],[14.74,41.93,-1.06],[14.74,42.37,-1.06],[14.74,42.8,-1.06],[14.74,43.24,-1.06],[14.74,43.68,-0.91],[14.74,44.12,-0.91],[14.74,44.56,-0.91],[14.74,45.0,-0.91],[14.74,45.44,-0.77],[14.74,45.88,-0.77],[14.74,46.32,-0.77],[14.74,46.76,-0.62],[14.74,47.56,0.0]],[[14.74,-23.78,-41.18],[14.74,-23.41,-40.47],[14.74,-23.19,-40.09],[14.74,-22.84,-39.79],[14.74,-22.62,-39.41],[14.74,-22.28,-39.1],[14.74,-21.93,-38.79],[14.74,-21.71,-38.41],[14.74,-21.37,-38.1],[14.74,-21.15,-37.72],[14.74,-20.8,-37.42],[14.74,-20.58,-37.04],[14.74,-20.36,-36.66],[14.74,-20.14,-36.28],[14.74,-19.8,-35.97],[14.74,-19.58,-35.59],[14.74,-19.36,-35.21],[14.74,-19.14,-34.83],[14.74,-18.79,-34.52],[14.74,-18.57,-34.14],[14.74,-18.22,-33.83],[14.74,-18.01,-33.45],[14.74,-17.79,-33.07],[14.74,-17.57,-32.69],[14.74,-17.35,-32.31],[14.74,-17.0,-32.01],[14.74,-16.78,-31.63],[14.74,-16.56,-31.25],[14.74,-16.34,-30.87],[14.74,-16.12,-30.49],[14.74,-15.78,-30.18],[14.74,-15.56,-29.8],[14.74,-15.34,-29.42],[14.74,-15.12,-29.04],[14.74,-14.77,-28.73],[14.74,-14.55,-28.35],[14.74,-14.33,-27.97],[14.74,-14.11,-27.59],[14.74,-13.89,-27.21],[14.74,-13.67,-26.83],[14.74,-13.45,-26.45],[14.74,-13.23,-26.07],[14.74,-13.02,-25.69],[14.74,-12.8,-25.31],[14.74,-12.58,-24.93],[14.74,-12.36,-24.55],[14.74,-12.14,-24.17],[14.74,-11.92,-23.79],[14.74,-11.7,-23.41],[14.74,-11.48,-23.03],[14.74,-11.26,-22.65],[14.74,-11.04,-22.27],[14.74,-10.82,-21.89],[14.74,-10.6,-21.51],[14.74,-10.38,-21.13],[14.74,-10.16,-20.75],[14.74,-9.94,-20.37],[14.74,-9.72,-19.99],[14.74,-9.5,-19.61],[14.74,-9.16,-19.3],[14.74,-8.81,-18.99],[14.74,-8.46,-18.69],[14.74,-8.25,-18.31],[14.74,-8.03,-17.92],[14.74,-7.68,-17.62],[14.74,-7.46,-17.24],[14.74,-7.24,-16.86],[14.74,-6.89,-16.55],[14.74,-6.67,-16.17],[14.74,-6.33,-15.86],[14.74,-6.11,-15.48],[14.74,-5.89,-15.1],[14.74,-5.54,-14.8],[14.74,-5.32,-14.42],[14.74,-5.1,-14.04],[14.74,-4.88,-13.66],[14.74,-4.54,-13.35],[14.74,-4.32,-12.97],[14.74,-4.1,-12.59],[14.74,-3.88,-12.21],[14.74,-3.53,-11.9],[14.74,-3.31,-11.52],[14.74,-3.09,-11.14],[14.74,-2.87,-10.76],[14.74,-1.51,-11.04],[14.74,-2.44,-10.0],[14.74,-2.22,-9.62],[14.74,-2.0,-9.24],[14.74,-1.78,-8.86],[14.74,-1.68,-8.41],[14.74,-2.23,-7.59],[14.74,-4.25,-6.42],[14.74,-5.49,-6.21],[14.74,-5.83,-6.52],[14.74,-6.05,-6.9],[14.74,-6.27,-7.28],[14.74,-6.49,-7.66],[14.74,-6.71,-8.04],[14.74,-6.93,-8.42],[14.74,-7.15,-8.8],[14.74,-7.37,-9.18],[14.74,-7.59,-9.56],[14.74,-7.81,-9.94],[14.74,-8.03,-10.32],[14.74,-8.25,-10.7],[14.74,-8.47,-11.08],[14.74,-8.69,-11.46],[14.74,-8.91,-11.84],[14.74,-9.13,-12.22],[14.74,-9.35,-12.6],[14.74,-9.56,-12.98],[14.74,-9.78,-13.36],[14.74,-9.88,-13.81],[14.74,-10.1,-14.19],[14.74,-10.32,-14.57],[14.74,-10.54,-14.96],[14.74,-10.75,-15.34],[14.74,-10.97,-15.72],[14.74,-11.19,-16.1],[14.74,-11.29,-16.55],[14.74,-11.51,-16.93],[14.74,-11.73,-17.31],[14.74,-11.82,-17.76],[14.74,-12.04,-18.14],[14.74,-12.26,-18.52],[14.74,-12.48,-18.9],[14.74,-12.7,-19.28],[14.74,-13.04,-19.59],[14.74,-13.26,-19.97],[14.74,-13.48,-20.35],[14.74,-13.7,-20.73],[14.74,-13.92,-21.11],[14.74,-14.14,-21.49],[14.74,-14.49,-21.8],[14.74,-14.58,-22.25],[14.74,-14.93,-22.56],[14.74,-15.15,-22.94],[14.74,-15.36,-23.32],[14.74,-15.58,-23.7],[14.74,-15.8,-24.08],[14.74,-16.02,-24.46],[14.74,-16.24,-24.84],[14.74,-16.46,-25.22],[14.74,-16.68,-25.6],[14.74,-16.77,-26.05],[14.74,-16.99,-26.43],[14.74,-17.34,-26.74],[14.74,-17.56,-27.12],[14.74,-17.78,-27.5],[14.74,-18.0,-27.88],[14.74,-18.09,-28.34],[14.74,-18.31,-28.72],[14.74,-18.53,-29.1],[14.74,-18.75,-29.48],[14.74,-18.84,-29.93],[14.74,-19.19,-30.24],[14.74,-19.28,-30.69],[14.74,-19.5,-31.07],[14.74,-19.72,-31.45],[14.74,-19.94,-31.83],[14.74,-20.16,-32.21],[14.74,-20.38,-32.59],[14.74,-20.6,-32.97],[14.74,-20.69,-33.42],[14.74,-20.91,-33.8],[14.74,-21.13,-34.18],[14.74,-21.35,-34.56],[14.74,-21.57,-34.95],[14.74,-21.79,-35.33],[14.74,-21.88,-35.78],[14.74,-22.1,-36.16],[14.74,-22.32,-36.54],[14.74,-22.54,-36.92],[14.74,-22.63,-37.37],[14.74,-22.85,-37.75],[14.74,-23.07,-38.13],[14.74,-23.29,-38.51],[14.74,-23.38,-38.97],[14.74,-23.6,-39.35],[14.74,-23.82,-39.73],[14.74,-23.92,-40.18],[14.74,-23.78,-41.18]],[[14.74,-23.78,41.18],[14.74,-23.35,40.51],[14.74,-23.13,40.13],[14.74,-23.03,39.68],[14.74,-22.81,39.3],[14.74,-22.72,38.84],[14.74,-22.63,38.39],[14.74,-22.41,38.01],[14.74,-22.32,37.56],[14.74,-22.1,37.18],[14.74,-22.0,36.72],[14.74,-21.78,36.34],[14.74,-21.57,35.96],[14.74,-21.35,35.58],[14.74,-21.25,35.13],[14.74,-21.03,34.75],[14.74,-20.81,34.37],[14.74,-20.59,33.99],[14.74,-20.5,33.53],[14.74,-20.28,33.15],[14.74,-20.19,32.7],[14.74,-19.97,32.32],[14.74,-19.75,31.94],[14.74,-19.53,31.56],[14.74,-19.31,31.18],[14.74,-19.22,30.73],[14.74,-19.0,30.35],[14.74,-18.78,29.97],[14.74,-18.56,29.59],[14.74,-18.34,29.21],[14.74,-18.25,28.75],[14.74,-18.03,28.37],[14.74,-17.81,27.99],[14.74,-17.59,27.61],[14.74,-17.5,27.16],[14.74,-17.28,26.78],[14.74,-17.06,26.4],[14.74,-16.84,26.02],[14.74,-16.62,25.64],[14.74,-16.4,25.26],[14.74,-16.18,24.88],[14.74,-15.96,24.5],[14.74,-15.74,24.12],[14.74,-15.52,23.74],[14.74,-15.3,23.36],[14.74,-15.08,22.98],[14.74,-14.86,22.6],[14.74,-14.64,22.22],[14.74,-14.42,21.84],[14.74,-14.2,21.46],[14.74,-13.98,21.07],[14.74,-13.76,20.69],[14.74,-13.55,20.31],[14.74,-13.33,19.93],[14.74,-13.11,19.55],[14.74,-12.89,19.17],[14.74,-12.67,18.79],[14.74,-12.45,18.41],[14.74,-12.23,18.03],[14.74,-12.14,17.58],[14.74,-12.04,17.13],[14.74,-11.95,16.67],[14.74,-11.73,16.29],[14.74,-11.51,15.91],[14.74,-11.42,15.46],[14.74,-11.2,15.08],[14.74,-10.98,14.7],[14.74,-10.89,14.25],[14.74,-10.67,13.87],[14.74,-10.57,13.41],[14.74,-10.35,13.03],[14.74,-10.13,12.65],[14.74,-10.04,12.2],[14.74,-9.82,11.82],[14.74,-9.6,11.44],[14.74,-9.38,11.06],[14.74,-9.29,10.6],[14.74,-9.07,10.22],[14.74,-8.85,9.84],[14.74,-8.63,9.46],[14.74,-8.54,9.01],[14.74,-8.32,8.63],[14.74,-8.1,8.25],[14.74,-7.88,7.87],[14.74,-8.8,6.83],[14.74,-7.44,7.11],[14.74,-7.22,6.73],[14.74,-7.0,6.35],[14.74,-6.78,5.97],[14.74,-6.44,5.66],[14.74,-5.46,5.72],[14.74,-3.43,6.89],[14.74,-2.64,7.86],[14.74,-2.73,8.31],[14.74,-2.95,8.69],[14.74,-3.17,9.07],[14.74,-3.39,9.45],[14.74,-3.61,9.83],[14.74,-3.83,10.21],[14.74,-4.04,10.59],[14.74,-4.26,10.97],[14.74,-4.48,11.35],[14.74,-4.7,11.73],[14.74,-4.92,12.11],[14.74,-5.14,12.49],[14.74,-5.36,12.87],[14.74,-5.58,13.25],[14.74,-5.8,13.63],[14.74,-6.02,14.01],[14.74,-6.24,14.39],[14.74,-6.46,14.77],[14.74,-6.68,15.15],[14.74,-7.03,15.46],[14.74,-7.24,15.84],[14.74,-7.46,16.22],[14.74,-7.68,16.6],[14.74,-7.9,16.98],[14.74,-8.12,17.36],[14.74,-8.34,17.74],[14.74,-8.69,18.05],[14.74,-8.91,18.43],[14.74,-9.13,18.81],[14.74,-9.47,19.12],[14.74,-9.69,19.5],[14.74,-9.91,19.88],[14.74,-10.13,20.26],[14.74,-10.35,20.64],[14.74,-10.44,21.09],[14.74,-10.66,21.47],[14.74,-10.88,21.85],[14.74,-11.1,22.23],[14.74,-11.32,22.61],[14.74,-11.54,22.99],[14.74,-11.63,23.45],[14.74,-11.98,23.75],[14.74,-12.07,24.21],[14.74,-12.29,24.59],[14.74,-12.51,24.97],[14.74,-12.73,25.35],[14.74,-12.95,25.73],[14.74,-13.17,26.11],[14.74,-13.39,26.49],[14.74,-13.61,26.87],[14.74,-13.83,27.25],[14.74,-14.18,27.55],[14.74,-14.4,27.93],[14.74,-14.49,28.39],[14.74,-14.71,28.77],[14.74,-14.93,29.15],[14.74,-15.15,29.53],[14.74,-15.49,29.84],[14.74,-15.71,30.22],[14.74,-15.93,30.6],[14.74,-16.15,30.98],[14.74,-16.5,31.28],[14.74,-16.59,31.74],[14.74,-16.94,32.04],[14.74,-17.16,32.42],[14.74,-17.38,32.8],[14.74,-17.6,33.18],[14.74,-17.82,33.56],[14.74,-18.03,33.94],[14.74,-18.25,34.32],[14.74,-18.6,34.63],[14.74,-18.82,35.01],[14.74,-19.04,35.39],[14.74,-19.26,35.77],[14.74,-19.48,36.15],[14.74,-19.7,36.53],[14.74,-20.04,36.84],[14.74,-20.26,37.22],[14.74,-20.48,37.6],[14.74,-20.7,37.98],[14.74,-21.05,38.29],[14.74,-21.27,38.67],[14.74,-21.49,39.05],[14.74,-21.71,39.43],[14.74,-22.05,39.73],[14.74,-22.27,40.11],[14.74,-22.49,40.5],[14.74,-22.84,40.8],[14.74,-23.78,41.18]],[[14.74,0.0,7.39],[14.74,1.28,7.28],[14.74,2.53,6.94],[14.74,3.7,6.4],[14.74,4.75,5.66],[14.74,5.66,4.75],[14.74,6.4,3.7],[14.74,6.94,2.53],[14.74,7.28,1.28],[14.74,7.39,0.0],[14.74,7.28,-1.28],[14.74,6.94,-2.53],[14.74,6.4,-3.7],[14.74,5.66,-4.75],[14.74,4.75,-5.66],[14.74,3.7,-6.4],[14.74,2.53,-6.94],[14.74,1.28,-7.28],[14.74,0.0,-7.39],[14.74,-1.28,-7.28],[14.74,-2.53,-6.94],[14.74,-3.7,-6.4],[14.74,-4.75,-5.66],[14.74,-5.66,-4.75],[14.74,-6.4,-3.7],[14.74,-6.94,-2.53],[14.74,-7.28,-1.28],[14.74,-7.39,-0.0],[14.74,-7.28,1.28],[14.74,-6.94,2.53],[14.74,-6.4,3.7],[14.74,-5.66,4.75],[14.74,-4.75,5.66],[14.74,-3.7,6.4],[14.74,-2.53,6.94],[14.74,-1.28,7.28],[14.74,-0.0,7.39]],[[21.07,0.88,17.05],[21.07,2.36,16.98],[21.07,3.84,16.79],[21.07,5.29,16.47],[21.07,6.71,16.02],[21.07,8.08,15.45],[21.07,9.4,14.76],[21.07,10.66,13.97],[21.07,11.84,13.06],[21.07,12.93,12.06],[21.07,13.94,10.96],[21.07,14.84,9.78],[21.07,15.64,8.52],[21.07,16.33,7.2],[21.07,16.9,5.83],[21.07,17.35,4.41],[21.07,17.67,2.96],[21.07,17.86,1.49],[21.07,17.93,0.0],[21.07,17.86,-1.49],[21.07,17.67,-2.96],[21.07,17.35,-4.41],[21.07,16.9,-5.83],[21.07,16.33,-7.2],[21.07,15.64,-8.52],[21.07,14.84,-9.78],[21.07,13.94,-10.96],[21.07,12.93,-12.06],[21.07,11.84,-13.06],[21.07,10.66,-13.97],[21.07,9.4,-14.76],[21.07,8.08,-15.45],[21.07,6.71,-16.02],[21.07,5.29,-16.47],[21.07,3.84,-16.79],[21.07,2.36,-16.98],[21.07,0.88,-17.05],[21.07,-0.61,-16.98],[21.07,-2.08,-16.79],[21.07,-3.53,-16.47],[21.07,-4.95,-16.02],[21.07,-6.33,-15.45],[21.07,-7.65,-14.76],[21.07,-8.9,-13.97],[21.07,-10.08,-13.06],[21.07,-11.18,-12.06],[21.07,-12.18,-10.96],[21.07,-13.09,-9.78],[21.07,-13.89,-8.52],[21.07,-14.57,-7.2],[21.07,-15.14,-5.83],[21.07,-15.59,-4.41],[21.07,-15.91,-2.96],[21.07,-16.11,-1.49],[21.07,-16.17,-0.0],[21.07,-16.11,1.49],[21.07,-15.91,2.96],[21.07,-15.59,4.41],[21.07,-15.14,5.83],[21.07,-14.57,7.2],[21.07,-13.89,8.52],[21.07,-13.09,9.78],[21.07,-12.18,10.96],[21.07,-11.18,12.06],[21.07,-10.08,13.06],[21.07,-8.9,13.97],[21.07,-7.65,14.76],[21.07,-6.33,15.45],[21.07,-4.95,16.02],[21.07,-3.53,16.47],[21.07,-2.08,16.79],[21.07,-0.61,16.98],[21.07,0.88,17.05]],[[48.88,-0.66,23.85],[48.88,1.42,23.76],[48.88,3.48,23.49],[48.88,5.52,23.04],[48.88,7.5,22.41],[48.88,9.42,21.62],[48.88,11.27,20.66],[48.88,13.02,19.54],[48.88,14.67,18.27],[48.88,16.21,16.87],[48.88,17.61,15.33],[48.88,18.88,13.68],[48.88,20.0,11.93],[48.88,20.96,10.08],[48.88,21.76,8.16],[48.88,22.38,6.17],[48.88,22.83,4.14],[48.88,23.1,2.08],[48.88,23.19,0.0],[48.88,23.1,-2.08],[48.88,22.83,-4.14],[48.88,22.38,-6.17],[48.88,21.76,-8.16],[48.88,20.96,-10.08],[48.88,20.0,-11.93],[48.88,18.88,-13.68],[48.88,17.61,-15.33],[48.88,16.21,-16.87],[48.88,14.67,-18.27],[48.88,13.02,-19.54],[48.88,11.27,-20.66],[48.88,9.42,-21.62],[48.88,7.5,-22.41],[48.88,5.52,-23.04],[48.88,3.48,-23.49],[48.88,1.42,-23.76],[48.88,-0.66,-23.85],[48.88,-2.74,-23.76],[48.88,-4.8,-23.49],[48.88,-6.83,-23.04],[48.88,-8.82,-22.41],[48.88,-10.74,-21.62],[48.88,-12.59,-20.66],[48.88,-14.34,-19.54],[48.88,-15.99,-18.27],[48.88,-17.53,-16.87],[48.88,-18.93,-15.33],[48.88,-20.2,-13.68],[48.88,-21.32,-11.93],[48.88,-22.28,-10.08],[48.88,-23.07,-8.16],[48.88,-23.7,-6.17],[48.88,-24.15,-4.14],[48.88,-24.42,-2.08],[48.88,-24.51,-0.0],[48.88,-24.42,2.08],[48.88,-24.15,4.14],[48.88,-23.7,6.17],[48.88,-23.07,8.16],[48.88,-22.28,10.08],[48.88,-21.32,11.93],[48.88,-20.2,13.68],[48.88,-18.93,15.33],[48.88,-17.53,16.87],[48.88,-15.99,18.27],[48.88,-14.34,19.54],[48.88,-12.59,20.66],[48.88,-10.74,21.62],[48.88,-8.82,22.41],[48.88,-6.83,23.04],[48.88,-4.8,23.49],[48.88,-2.74,23.76],[48.88,-0.66,23.85]]],"thin3":[[[252.73,58.17,0],[252.73,-6.22,0]],[[253.97,16.98,-63.88],[253.34,16.98,-63.88],[253.34,16.98,-3.59],[261.77,16.98,-3.59]],[[253.97,16.98,63.88],[253.34,16.98,63.88],[253.34,16.98,3.59],[261.77,16.98,3.59]],[[118.78,11.24,-167.22],[106.22,11.24,-167.22],[109.81,7.569,-120.57],[125.24,7.569,-120.57]],[[118.78,11.24,167.22],[106.22,11.24,167.22],[109.81,7.569,120.57],[125.24,7.569,120.57]],[[124.97,7.593,-120.88],[111.73,7.579,-120.7],[116.11,2.138,-51.56],[135.3,2.129,-51.45]],[[135.3,2.073,-50.74],[116.78,2.084,-50.88],[118.14,0.198,-26.92],[138.86,0.195,-26.88]],[[124.97,7.593,120.88],[111.73,7.579,120.7],[116.11,2.138,51.56],[135.3,2.129,51.45]],[[135.3,2.073,50.74],[116.78,2.084,50.88],[118.14,0.198,26.92],[138.86,0.195,26.88]]],"tail_up":16.98,"cowl":[[21.07,17.05,0.88],[48.88,23.85,-0.66]],"note":"Traced from the Trumpeter instruction sheet (page 20); 273.8 mm overall; hub tip on the centre line; lines3 = [mm aft of hub tip, mm above centre line, mm to the left]; the belly line follows the bottom of the fairing C36 (kit_fairing.py)","dihedral":{"deg":4.5,"root_mm":24.4}};
// Draws one gear geometry (GEAR, from docs/gear-data/) in the page's frame, the same way for every design. See shell.js for the frame.
// Edit here, in cad/viewer/, then run cad/build_animation.py to write docs/gear-viewer.js and docs/gear-viewer.css.
function drawGear(GEAR,life){
// everything this drawing starts outside its own elements ends with it, when another geometry takes its place (life.ends)
const abort=new AbortController(),until=o=>Object.assign({},typeof o==='object'?o:{capture:!!o},{signal:abort.signal});life.ends.push(()=>abort.abort());
const addEventListener=(t,f,o)=>window.addEventListener(t,f,until(o)),onDocument=(t,f,o)=>document.addEventListener(t,f,until(o));
const requestAnimationFrame=f=>window.requestAnimationFrame(t=>{if(!life.dead)f(t)});
const D=GEAR.data, LANDMARKS=GEAR.landmarks;   // the loaded geometry file (docs/gear-data/*.js); everything else here is the same for every design
const $=i=>document.getElementById(i);
const nice=s=>partName(s);
const nice0=s=>{const [side,n]=s.split('.');const L={R:'right ',L:'left ',F:'',S:''}[side];return L+(D.labels[n]||n.replace(/_/g,' '))};
const dec=(b,T)=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new T(u.buffer)};
// cad world (x right, y aft, z up) -> three (x, z, y)
const S=new THREE.Matrix4().set(1,0,0,0, 0,0,1,0, 0,1,0,0, 0,0,0,1);
const TILT=(()=>{const a=(D.tilt||0)*Math.PI/180,z=D.tilt_zc||0;   // raked swing plane: lean about the centre line (cad x axis through z = ZC), bottom forward
  return new THREE.Matrix4().makeTranslation(0,-(D.gear_aft||0),z).multiply(new THREE.Matrix4().makeRotationX(a)).multiply(new THREE.Matrix4().makeTranslation(0,0,-z))})();
const SHIFT=new THREE.Matrix4().makeTranslation(0,-(D.gear_aft||0),0);   // the backplane moves aft with the gear (no lean)
const KEYS=()=>({posG:0,posA:D.NL,posF:D.N});   // slider diamonds (yellow): on ground (fully loaded), touchdown / liftoff, in flight (gear fully retracted)
const MX=new THREE.Matrix4().makeScale(-1,1,1);
const renderer=new THREE.WebGLRenderer({canvas:$('cv'),antialias:true,alpha:true});
renderer.setClearColor(0x0b3a6f,0);   // blueprint: the canvas is transparent; the blue grid paper (CSS on #view) lies behind both the photo and the model
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
const scene=new THREE.Scene();
const ocam=new THREE.OrthographicCamera(-1,1,1,-1,-500,500);let cam=ocam;   // orthographic for the standard views; photo views switch to a perspective camera
const FIT_W=46, FIT_H=48, CY=-42;   // half-extents of the assembly to keep in view, and its centre height
const ctl=new THREE.OrbitControls(cam,renderer.domElement);ctl.enableDamping=true;ctl.target.set(0,CY,0);
scene.add(new THREE.HemisphereLight(0xffffff,0x707880,0.75));
const sun=new THREE.DirectionalLight(0xffffff,0.75);sun.position.set(30,60,80);scene.add(sun);
const sun2=new THREE.DirectionalLight(0xffffff,0.35);sun2.position.set(-40,-20,-60);scene.add(sun2);
// Blueprint style: translucent blue fills, white or cyan line work on every edge (EDGE), the crank in magenta
const COLORS={oleo:0xe6f2ff,oleorod:0xffffff,crank:0xff4fd8,white:0xdcecff,fuselage:0x6aa8ff,well:0x6aa8ff,chrome:0xcfe6ff,part:0x2f78d0,metal:0x9cc8ff,wheel:0x0f3360,plate:0x7fb2ff,fairing:0x4a90e8,styrene:0xffffff,brass:0xe3b341,lock:0xff4b3a,hinge:0x2ee6a8};
const OLEO={oleo_tube:'oleo',oleo_piston:'oleorod',pin_H:'hinge'};   // and hinge pin H its own colour;   // the oleo strut gets its own bright chrome look
const EDGE={oleo:0x00e5ff,oleorod:0x00e5ff,crank:0xffd1f6,fuselage:0x8fd0ff,well:0x8fd0ff,plate:0x8fd0ff,fairing:0xbfe3ff};   // others: white
const FILL_OPACITY={oleo:0.95,oleorod:1,part:0.55,crank:0.75,metal:0.7,chrome:0.6,white:0.5,wheel:0.85,fuselage:0.07,well:0.14,plate:0.14,fairing:0.3,styrene:0.88,brass:0.95,lock:1,hinge:1};
const mats={};
function mat(kind){if(!mats[kind]){const m=new THREE.MeshLambertMaterial({color:COLORS[kind],side:THREE.DoubleSide,transparent:true,opacity:FILL_OPACITY[kind]??0.55,depthWrite:!['fuselage','well','plate','fairing'].includes(kind)});if(kind==='oleo'||kind==='oleorod')m.emissive=new THREE.Color(kind==='oleo'?0x3a6a9a:0x6a9ac8);mats[kind]=m}return mats[kind]}
const HL=new THREE.MeshLambertMaterial({color:0xffa31a,side:THREE.DoubleSide,emissive:0x663300});   // closest pair: amber on the blueprint
function geo(p){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(dec(p.v,Float32Array),3));g.setIndex(new THREE.BufferAttribute(dec(p.t,Uint32Array),1));g.computeVertexNormals();return g}
const byName={}; const bodies=[]; const plates=[];
// tire: rounded profile revolved about the axle, cross-hatched tread
const hatch=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle='#0f3360';x.fillRect(0,0,64,64);
  x.strokeStyle='#5f9be0';x.lineWidth=5;for(const d of [1,-1]){x.beginPath();for(let i=-64;i<=128;i+=32){x.moveTo(i,d>0?0:64);x.lineTo(i+64,d>0?64:0)}x.stroke()}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(56,4);t.anisotropy=4;return t})();
const tireMat=new THREE.MeshLambertMaterial({map:hatch,side:THREE.DoubleSide});
const OUTLINE=new THREE.MeshBasicMaterial({color:0xffb000,side:THREE.BackSide});
const tireGeo=new THREE.LatheGeometry(D.wheel.profile.map(p=>new THREE.Vector2(p[0],p[1])),96);
const hubGeo=new THREE.CylinderGeometry(D.wheel.rim+0.05,D.wheel.rim+0.05,D.wheel.hub[1]-D.wheel.hub[0],48);hubGeo.translate(0,(D.wheel.hub[0]+D.wheel.hub[1])/2,0);
const hubMat=new THREE.MeshLambertMaterial({color:0xdcecff,side:THREE.DoubleSide,transparent:true,opacity:.6});   // wheel rim
function axisFrame(c,d){const X=new THREE.Vector3(0,1,0),Y=new THREE.Vector3(...d).normalize(),Z=new THREE.Vector3().crossVectors(X,Y);
  return new THREE.Matrix4().makeBasis(X,Y,Z).setPosition(c[0],c[1],c[2])}
const WLOC=axisFrame(D.wheel.c,D.wheel.d);
const tubeAdj=new THREE.Matrix4();
for(const side of ['R','L']){
  for(const [b,parts] of Object.entries(D.bodies)){
    for(const p of parts){const k=OLEO[p.name]||p.kind,m=new THREE.Mesh(geo(p),mat(k));m.matrixAutoUpdate=false;m.userData={side,body:b,base:mat(k),tube:p.name==='oleo_tube'};scene.add(m);bodies.push(m);byName[side+'.'+p.name]=m}
  }
  const t=new THREE.Mesh(tireGeo,tireMat);t.matrixAutoUpdate=false;t.userData={side,body:'bracket',base:tireMat,local:WLOC};scene.add(t);bodies.push(t);byName[side+'.wheel']=t;
  {const y0=Math.max(...D.wheel.profile.map(p=>p[1]))/2, o=new THREE.Mesh(tireGeo,OUTLINE);   // hover outline: a slightly larger back-face shell
   o.matrixAutoUpdate=false;o.matrix.makeTranslation(0,y0,0).multiply(new THREE.Matrix4().makeScale(1.07,1.16,1.07)).multiply(new THREE.Matrix4().makeTranslation(0,-y0,0));
   o.visible=false;o.renderOrder=2;o.raycast=()=>{};t.add(o);t.userData.outline=o}
  const h=new THREE.Mesh(hubGeo,hubMat);h.matrixAutoUpdate=false;h.userData={side,body:'bracket',base:hubMat,local:WLOC,key:side+'.rim',kind:'white'};scene.add(h);bodies.push(h);byName[side+'.rim']=h;
}
// parts shared by both legs that move with the gear, such as a keel slider and its drive: one set, not mirrored
for(const [b,parts] of Object.entries(D.shared||{}))for(const p of parts){const m=new THREE.Mesh(geo(p),mat(p.kind));m.matrixAutoUpdate=false;m.userData={side:'F',body:b,base:mat(p.kind)};scene.add(m);bodies.push(m);byName['S.'+p.name]=m}
// tail wheel: 0.300 in diameter, the main wheel's tire and rim scaled down, at the axle traced from the kit's tail-wheel contour (it does not retract)
{const tw=LANDMARKS.landmarks.find(l=>l.id==='tw_axle');
 if(tw){const R0=Math.max(...D.wheel.profile.map(p=>p[0])),y0=Math.max(...D.wheel.profile.map(p=>p[1]))/2,k=0.300*25.4/2/R0;
  const M=new THREE.Matrix4().makeTranslation(...tw.world).multiply(new THREE.Matrix4().makeRotationZ(Math.PI/2)).multiply(new THREE.Matrix4().makeScale(k,k,k)).multiply(new THREE.Matrix4().makeTranslation(0,-y0,0));   // lathe axis (y) turned to the airplane's lateral axis (x)
  for(const [g,m,key] of [[tireGeo,tireMat,'tail.wheel'],[hubGeo,hubMat,'tail.rim']]){const x=new THREE.Mesh(g,m);x.matrixAutoUpdate=false;x.matrix.copy(M);x.userData={tail:true,key,base:m};x.name=key;scene.add(x)}}}
// ground: where the fully loaded tires touch
const gz=D.ground_z;
const ground=new THREE.GridHelper(120,24,0xffffff,0xa8d0ff);ground.material.transparent=true;ground.material.opacity=.35;ground.position.set(0,gz,0);ground.raycast=()=>{};scene.add(ground);   // ground: a white grid
// Outline traced from the head-on photo of a parked F4F-3 (US Navy NH 97483), wings left out.
// Belly-relative model mm (x outboard, z up), measured on the 3840 px original at 0.1034 mm/px; both sides mirrored.
const PHOTO=(()=>{const BW=D.fus.ZC-D.fus.R, ZB=0;   // placed in the plane of the backplane below
  const segs=[], add=(pts,mirror=true)=>{for(const s of mirror?[1,-1]:[1])for(let i=0;i+1<pts.length;i++){segs.push(s*pts[i][0],pts[i][1]+BW,ZB,s*pts[i+1][0],pts[i+1][1]+BW,ZB)}};
  const arc=(cx,cz,r,a0,a1,n=48)=>Array.from({length:n+1},(_,i)=>{const a=(a0+(a1-a0)*i/n)*Math.PI/180;return[cx+r*Math.cos(a),cz+r*Math.sin(a)]});
  const tube=(p,q,w)=>{const dx=q[0]-p[0],dz=q[1]-p[1],L=Math.hypot(dx,dz),nx=-dz/L*w/2,nz=dx/L*w/2;add([[p[0]+nx,p[1]+nz],[q[0]+nx,q[1]+nz]]);add([[p[0]-nx,p[1]-nz],[q[0]-nx,q[1]-nz]])};
  add(arc(0,D.fus.R,25.2,-90,90),false);add(arc(0,D.fus.R,25.2,90,270),false);   // engine cowling (25.2 mm radius on the photo), centred on the round fuselage / backplane
  add(arc(0,-0.8,4.4,0,360),false);                                        // belly fairing at the keel
  tube([20.8,10.5],[23.2,-2.9],1.6);                                       // oleo, from under the wing root to J1
  tube([11.0,0.5],[23.2,-2.9],1.0); tube([11.7,-0.7],[28.2,-9.1],1.0);     // upper tube pair: belly to J1 and to J2
  tube([23.2,-2.9],[28.2,-9.1],1.0);                                       // J1-J2 link
  tube([28.2,-9.1],[29.1,-15.1],1.4); tube([29.1,-15.1],[29.1,-24.0],1.4); // knuckle down to the axle
  tube([7.4,-6.9],[29.1,-15.1],1.2);                                       // lower tube, keel to J3
  add([[3.5,-3.4],[13.2,-6.9],[10.5,-17.8],[3.5,-3.4]]);                   // lightened gusset plate at the keel
  const tx0=30.4,tx1=37.0,tz0=-30.6,tz1=-12.1,rr=2.2;                     // tire, front view
  add([...arc(tx1-rr,tz1-rr,rr,0,90,8),...arc(tx0+rr,tz1-rr,rr,90,180,8),...arc(tx0+rr,tz0+rr,rr,180,270,8),...arc(tx1-rr,tz0+rr,rr,270,360,8),[tx1,tz1-rr]]);
  add([[-60,tz0],[60,tz0]],false);                                         // ground under the tires
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(segs,3));
  const m=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xff9f43,transparent:true,opacity:.95}));
  scene.add(m);return m})();
const gline=new THREE.Mesh(new THREE.BoxGeometry(90,0.18,0.18),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true}));gline.position.set(0,gz,0);scene.add(gline);
// round fuselage and wheel wells (fixed meshes from cad/fus_mesh.py)
const wells=[];
// (filled in after the fixed meshes are created below)
$('wellnote').textContent=`Geometry fitted to the real airplane at rest (strut directions from US Navy photo NH 97483, track narrowed to match the F4F-4 photos): track ${(D.fus.track/25.4*32).toFixed(0)} in and belly ${(D.fus.belly/25.4*32).toFixed(0)} in off the ground, full scale. Oval fuselage, ${(2*D.fus.RX/25.4).toFixed(3)} in wide by ${(2*D.fus.RZ/25.4).toFixed(3)} in deep (${(2*D.fus.RX/25.4*32).toFixed(1)} × ${(2*D.fus.RZ/25.4*32).toFixed(1)} in full scale), centred on the centre line. Each wheel well is a ${(2*D.fus.RW/25.4).toFixed(3)} in cutout from ${(-D.fus.well[0]).toFixed(0)}° above to ${D.fus.well[1].toFixed(0)}° below horizontal, with 1/32 in around the tire; the stowed wheel stands ${Math.abs(D.fus.tilt).toFixed(1)}° from vertical. Below each well a ${(D.fus.slot[2]/25.4).toFixed(3)} in wide slot runs down to ${D.fus.slot[1]}° below horizontal for the struts.`;
const locks=[];   // removable lock pins: shown only where they go in, gear down and gear up
const spins=[];   // the two shaft gears: they turn with the cranks, in opposite directions, and keep both legs together
for(const [n,p] of Object.entries(D.fixed)){
  const sides=p.leg?['R','L']:['F'];
  for(const side of sides){const m=new THREE.Mesh(geo(p),mat(p.kind));m.matrixAutoUpdate=false;
    const M=new THREE.Matrix4().copy(S);if(side==='L')M.multiply(MX);if(p.leg||/^(keel|shaft|truss)/.test(n))M.multiply(TILT);else if(/^plate/.test(n))M.multiply(SHIFT);m.matrix.copy(M);m.userData={base:mat(p.kind)};if(p.spin){m.userData.spin=p.spin;spins.push(m)}if(p.vis){m.userData.vis=p.vis;locks.push(m)}scene.add(m);byName[side+'.'+n]=m;if(p.kind==='plate')plates.push(m)}
}
for(const n of ['fuselage','well_R','well_L','c36']){const m=byName['F.'+n];if(m)wells.push(m)}   // fuselage shell and wells, for the Fuselage button
{const bh=byName['F.plate_aft'];if(bh){bh.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(bh);PHOTO.position.z=bb.max.z+0.02}}   // photo outline lies on the front face of the round bulkhead, behind the wheel wells
// centre line: through the round backplane's centre, along the airplane's centre line, front and back (an arrowhead marks the front)
{const bh=byName['F.plate_aft'];if(bh){bh.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(bh);
  const z0=(bb.min.z+bb.max.z)/2,C=new THREE.Vector3(0,D.fus.ZC,z0),GA=D.gear_aft||0,LF=79.1+GA,LB=265.18-79.1-GA,col=0x00e5ff;window.BPC=C.clone();   // from the propeller hub tip (front-most point) to where the kit's side profile crosses the centre line at the tail, 265.18 mm aft of the hub tip
  const ln=new THREE.Line(new THREE.BufferGeometry().setFromPoints([C.clone().add(new THREE.Vector3(0,0,-LB)),C.clone().add(new THREE.Vector3(0,0,LF))]),new THREE.LineBasicMaterial({color:col}));
  const tip=new THREE.Mesh(new THREE.ConeGeometry(1.4,5,16),new THREE.MeshBasicMaterial({color:col}));tip.rotation.x=Math.PI/2;tip.position.copy(C).add(new THREE.Vector3(0,0,LF-2.5));
  const dot=new THREE.Mesh(new THREE.SphereGeometry(0.9,16,12),new THREE.MeshBasicMaterial({color:col}));dot.position.copy(C);
  scene.add(ln,tip,dot)}}
// thick line along the top half of the round backplane's rim, on its front face, to check it against the photos
{const bh=byName['F.plate_aft'];if(bh){bh.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(bh);
  const cx=(bb.min.x+bb.max.x)/2,cy=(bb.min.y+bb.max.y)/2,rx=(bb.max.x-bb.min.x)/2,ry=(bb.max.y-bb.min.y)/2,zf=bb.max.z+0.05,pts=[];
  for(let i=0;i<=64;i++){const a=Math.PI*i/64;pts.push(new THREE.Vector3(cx+rx*Math.cos(a),cy+ry*Math.sin(a),zf))}
  const rim=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),128,0.5,10,false),new THREE.MeshBasicMaterial({color:0xffe14d}));
  rim.name='plate_rim_top';scene.add(rim)}}
// the kit's side and top views (Trumpeter sheet, page 20), traced as thick green outlines: hub tip on the centre line,
// scaled to the 28 ft 9 in overall length; the side view stands in the plane of symmetry, the top view lies at the centre line's height
const KIT=KIT_DATA, kitGrp=new THREE.Group(), sideGrp=new THREE.Group(), gearGrp=new THREE.Group(); kitGrp.name='kit_outline'; sideGrp.name='kit_side'; gearGrp.name='kit_gear';
{const bh=byName['F.plate_aft'];if(bh){bh.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(bh),zt=(bb.min.z+bb.max.z)/2+79.1+(D.gear_aft||0),yc=D.fus.ZC;
  const mat=new THREE.MeshBasicMaterial({color:0xffe14d});
  const tube=(pts,r=0.5)=>{const cp=new THREE.CurvePath();for(let i=1;i<pts.length;i++)cp.add(new THREE.LineCurve3(pts[i-1],pts[i]));return new THREE.Mesh(new THREE.TubeGeometry(cp,Math.max(8,(pts.length-1)*2),r,6,false),mat)};
  for(const pl of KIT.side)sideGrp.add(tube(pl.map(([a,u])=>new THREE.Vector3(0,yc+u,zt-a))));kitGrp.add(sideGrp);   // side-view profile, its own toggle
  for(const pl of KIT.gear||[])(Math.min(...pl.map(p=>p[0]))>150?sideGrp:gearGrp).add(tube(pl.map(([a,u])=>new THREE.Vector3(0,yc+u,zt-a))));
  gearGrp.visible=false;kitGrp.add(gearGrp);   // main gear outline: its own toggle, off by default, saved per photo view; the tail wheel stays with the kit outline
  for(const pl of KIT.top)kitGrp.add(tube(pl.map(([a,l])=>new THREE.Vector3(l,yc,zt-a))));
  for(const pl of KIT.top3||[])kitGrp.add(tube(pl.map(([a,u,l])=>new THREE.Vector3(l,yc+u,zt-a))));   // top view; its tail raised to the stabilizer's height from the side view
  for(const pl of KIT.thin3||[])kitGrp.add(tube(pl.map(([a,u,l])=>new THREE.Vector3(l,yc+u,zt-a)),0.18));   // control surfaces: rudder, elevators, ailerons
  for(const pl of KIT.lines3||[])kitGrp.add(tube(pl.map(([a,u,l])=>new THREE.Vector3(l,yc+u,zt-a)),0.3));   // canopy sill, bows, rails and the three-blade propeller
  scene.add(kitGrp)}}
// a wheel-well rim (points x, fore-aft, height) without its lower part, where it opens into the slot that the lower struts pass through
function rimCut(pl){const F=D.fus;if(!F.slot)return pl;const [s0,s1,sy]=F.slot,t=(D.tilt||0)*Math.PI/180,ct=Math.cos(t),sn=Math.sin(t),zc=D.tilt_zc||F.ZC,aft=D.gear_aft||0,RIM=0.45;   // RIM: the drawn rim's own half-thickness, so its cut ends stay clear too
  const open=([x,y,z])=>{const v=y+aft,h=z-zc,Y=v*ct+h*sn,Z=zc-v*sn+h*ct,a=Math.atan2(F.ZC-Z,Math.abs(x))*180/Math.PI;return a>s0&&a<s1+1&&Math.abs(Y)<sy+RIM};
  const q=pl.slice(),a0=q[0],a1=q[q.length-1];if(Math.hypot(a0[0]-a1[0],a0[1]-a1[1],a0[2]-a1[2])<.01)q.pop();const n=q.length,i0=q.findIndex((p,i)=>open(p)&&!open(q[(i+1)%n]));if(i0<0)return pl;
  const edge=(a,b)=>{let lo=0,hi=1,m;const at=u=>a.map((v,i)=>v+(b[i]-v)*u);for(let i=0;i<20;i++){m=(lo+hi)/2;if(open(at(m)))lo=m;else hi=m}return at(hi)},out=[edge(q[i0],q[(i0+1)%n])];   // from an open point a to a closed one b
  let j=1;for(;j<n&&!open(q[(i0+j)%n]);j++)out.push(q[(i0+j)%n]);out.push(edge(q[(i0+j)%n],q[(i0+j-1)%n]));return out}
// the wheel-well openings' edges on the fuselage skin, as thick green lines (hidden with the fuselage)
{const mat=new THREE.MeshBasicMaterial({color:0xffe14d});
  for(const pl of (D.fus.well_edges||[])){const pts=rimCut(pl).map(([x,y,z])=>new THREE.Vector3(x,z,y)),cp=new THREE.CurvePath();
    for(let i=1;i<pts.length;i++)cp.add(new THREE.LineCurve3(pts[i-1],pts[i]));
    const m=new THREE.Mesh(new THREE.TubeGeometry(cp,(pts.length-1)*2,0.4,6,false),mat);m.userData.wellEdge=true;scene.add(m);wells.push(m)}}
// Blueprint line work: draw every sharp edge (over 28 deg) of each part, fuselage and well as lines on top of its fill
{const kindOf=m=>Object.keys(mats).find(k=>mats[k]===m.material);
  const lineMats={};const lm=c=>lineMats[c]||(lineMats[c]=new THREE.LineBasicMaterial({color:c,transparent:true,opacity:.95}));
  scene.traverse(o=>{if(!o.isMesh||o===ground||!o.material||!(o.material.isMeshLambertMaterial))return;
    const k=kindOf(o),c=EDGE[k]??0xffffff,e=new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry,28),lm(c));e.raycast=()=>{};o.add(e)})}
function bodyMatrix(o,ang,side){
  const c=Math.cos(ang),s=Math.sin(ang);
  const M=new THREE.Matrix4().set(c,0,-s,o[0], 0,1,0,0, s,0,c,o[1], 0,0,0,1); // R_y(-ang) then translate, cad coords
  const W=new THREE.Matrix4().copy(S); if(side==='L')W.multiply(MX); W.multiply(TILT).multiply(M); return W;  // cad verts -> body pose -> raked plane -> three axes
}
const FULL_MS=2000;   // gear up to fully loaded on the ground, at 100% (maximum) speed
let st={photo:false,well:false,speed:1,k:0,play:!matchMedia('(prefers-reduced-motion: reduce)').matches,hl:false,plates:false,keel:false,orbitPart:false,view:'front'};
const anyInter=D.sweep.some(r=>r.inter.length);
const BOD={crank_aft:'crank',crank_fore:'crank',oleo_cap:'oleo',oleo_foot:'oleo',oleo_tube:'oleo',bracket:'bracket',wheel:'bracket',y4_aft:'yoke4',y4_fore:'yoke4',y3_aft:'yoke3',y3_fore:'yoke3'};
const ADJ=new Set(['crank|oleo','bracket|oleo','bracket|yoke4','oleo|yoke4','bracket|yoke3']);
function sharesPin(a,b){const [sa,na]=a.split('.'),[sb,nb]=b.split('.');
  if(sa==='F'||sb==='F'){const o=BOD[sa==='F'?nb:na];return ['crank','yoke4','yoke3'].includes(o)}
  if(sa!==sb)return false;return ADJ.has([BOD[na],BOD[nb]].sort().join('|'))}
const PHOTOS=[   // camera matched by eye to each photo: az = degrees from the nose toward the airplane's left (+x), el = degrees above, ft = full-scale distance
 {n:'tvd.im wildcat_5: museum F4F, front left, close',u:'https://tvd.im/uploads/posts/2020/04/grumman-f4f-wildcat_5.jpg',az:40,el:8,ft:14,w:[0.575,0.872,0.152]},
 {n:'iModeler front-best: model, head-on, low',u:'https://imodeler.com/uploads/2012/12/front-best.jpg',az:12,el:2,ft:18,w:[0.723,0.702,0.125]},
 {n:'iModeler right-full-view: model, right side',u:'https://imodeler.com/uploads/2012/12/right-full-view.jpg',az:-85,el:3,ft:45,w:[0.759,0.689,0.072]},
 {n:'iModeler right-rear: model, rear right',u:'https://imodeler.com/uploads/2012/12/right-rear.jpg',az:-140,el:3,ft:60,w:[0.576,0.693,0.047]},
 {n:'Airfield Models 16866',u:'https://www.airfieldmodels.com/gallery_of_models/display/tamiya_f4f_4_wildcat/images/wallpaper/16866.jpg',az:45,el:10,ft:25,w:[0.579,0.884,0.136]},
 {n:'Jake Peterson AVOSHSC3526: parked, front left, low',u:'https://www.jakepeterson.org/wp-content/uploads/2015/03/AVOSHSC3526.jpg',az:35,el:3,ft:30,w:[0.583,0.897,0.132]},
 {n:'Jake Peterson AVRARUD2132: in flight, gear down, front right',u:'https://www.jakepeterson.org/wp-content/uploads/2015/03/AVRARUD2132.jpg',az:-35,el:5,ft:60,fly:true,w:[0.417,0.752,0.052]},
 {n:'Flying Plastic f4f-4_1: model, left side',u:'https://flyingplastic.net/photos/f4f-4_1.jpg',az:80,el:5,ft:40,w:[0.233,0.810,0.070]},
 {n:'Flying Plastic f4f-4_4: model, front left',u:'https://flyingplastic.net/photos/f4f-4_4.jpg',az:30,el:8,ft:30,w:[0.545,0.869,0.083]},
 {n:'Flying Plastic f4f-4_5: model, left side',u:'https://flyingplastic.net/photos/f4f-4_5.jpg',az:88,el:3,ft:45,w:[0.254,0.788,0.063]}];
const pcam=new THREE.PerspectiveCamera(30,1,1,5000);
// ---- photo behind the model: the photo's near wheel (or, for the gear-up photo, the fuselage) is scaled and placed onto the model's
let curPhoto=-1, bgOn=false, modelOn=true, pinOn=false; const bg=$('bgimg');   // pinOn: per photo, saved with its view
function pinShow(){const sv=curPhoto>=0&&VIEWS[PHOTOS[curPhoto].u];$('pinbp').textContent=sv&&sv.sim?'Photo placed by matched points':pinOn?'Photo pinned to backplane':'Photo pinned to wheel'}   // the label names the current mode
// ---- per-photo views: built-in estimates < docs/photo-views.js (loaded by a <script> tag, so it works from a local file) < unsaved edits in this browser
const VIEWS=(()=>{let l={};try{l=JSON.parse(localStorage.getItem('f4f-photo-views')||'{}')}catch(_){}return Object.assign(JSON.parse(JSON.stringify(window.PHOTO_VIEWS||{})),l)})();
function camOf(i){const p=PHOTOS[i],o=VIEWS[p.u]||{};return {az:o.az??p.az,el:o.el??p.el,ft:o.ft??p.ft,roll:o.roll??p.roll??0,pitch:o.pitch??p.pitch??0}}
function setRoll(deg,pitch=0){const C=new THREE.Vector3(0,D.fus.ZC,0);   // turn the whole model about the round fuselage's centre: roll about the centre line (z), then pitch it nose up (about x)
  scene.rotation.set(-pitch*Math.PI/180,0,deg*Math.PI/180,'XYZ');scene.position.copy(C).sub(C.clone().applyEuler(scene.rotation));scene.updateMatrixWorld(true)}
function nudgeOf(i){const o=VIEWS[PHOTOS[i].u];return o&&o.nudge?o.nudge:{dx:0,dy:0,k:1}}   // dx, dy as fractions of the photo's shown width
// undo / redo (Cmd+Z, Shift+Cmd+Z) for each photo's view: camera, photo placement and match points. Every editView call first saves the view as it was;
// quick runs of edits (a slider drag, Alt-drag) count as one step.
const UNDO={},REDO={},SAVED={};let undoAt=0,undoU='';   // SAVED[u]: undo depth at the last save
function snapView(u){return VIEWS[u]?JSON.stringify(VIEWS[u]):null}
function editView(i,fn){const p=PHOTOS[i],now=performance.now();
  if(!(p.u===undoU&&now-undoAt<500)){(UNDO[p.u]=UNDO[p.u]||[]).push(snapView(p.u));if(UNDO[p.u].length>100)UNDO[p.u].shift();REDO[p.u]=[]}
  undoU=p.u;undoAt=now;
  const v=VIEWS[p.u]||(VIEWS[p.u]={photo:p.n,...camOf(i),nudge:{...nudgeOf(i)}});fn(v);persist();if(autoOn&&!autoBusy)schedAuto(i)}
function updUndoUI(){const u=curPhoto>=0?PHOTOS[curPhoto].u:null,n=u?(UNDO[u]||[]).length:0;
  const same=!u||JSON.stringify(VIEWS[u]||null)===JSON.stringify(FILE[u]||null),m=same?0:Math.max(1,Math.abs(n-(SAVED[u]||0)));
  const bu=$('pc_undo'),bs=$('pc_save'),tu=n?`Undo (${n})`:'Undo',ts=m?`Save view (${m})`:'Save view';
  if(bu.textContent!==tu)bu.textContent=tu;if(bu.disabled!==!n)bu.disabled=!n;if(bs.textContent!==ts)bs.textContent=ts}
function undoView(redo){if(curPhoto<0){status('Undo works on a photo view: pick a photo first.');return}
  const u=PHOTOS[curPhoto].u,from=redo?REDO:UNDO,to=redo?UNDO:REDO,st_=from[u]||[];
  if(!st_.length){status(redo?'Nothing to redo.':'Nothing to undo.');return}
  (to[u]=to[u]||[]).push(snapView(u));const s=st_.pop();if(s===null)delete VIEWS[u];else VIEWS[u]=JSON.parse(s);undoAt=0;
  persist();const z=photoZ,pan=photoPan.slice();setPhotoView(curPhoto);
  status((redo?'Redid':'Undid')+` the last change · ${st_.length} more to ${redo?'redo':'undo'}.`)}
addEventListener('keydown',e=>{if(!(e.metaKey||e.ctrlKey)||e.key.toLowerCase()!=='z')return;const tg=e.target;if(tg&&(tg.tagName==='TEXTAREA'||(tg.tagName==='INPUT'&&tg.type==='text')))return;
  e.preventDefault();undoView(e.shiftKey)});
const FILE=JSON.parse(JSON.stringify(window.PHOTO_VIEWS||{}));   // what docs/photo-views.js holds (updated one view at a time by "Save view")
function persist(){try{localStorage.setItem('f4f-photo-views',JSON.stringify(VIEWS))}catch(_){}viewStatus()}
function dirty(i){const u=PHOTOS[i].u;return JSON.stringify(VIEWS[u]??null)!==JSON.stringify(FILE[u]??null)}
function viewStatus(i=curPhoto){if(i<0)return;status(dirty(i)?'This view has unsaved changes.':(FILE[PHOTOS[i].u]?'This view is saved in photo-views.js.':'This view uses the starting estimate.'))}
// saving to docs/photo-views.js: Chrome/Edge write the file you pick (and keep writing it after each change); other browsers download it
let lastW=1;
let idb=(op,val)=>new Promise(res=>{try{const r=indexedDB.open('f4f-gear',1);r.onupgradeneeded=()=>r.result.createObjectStore('h');r.onerror=()=>res(null);
  r.onsuccess=()=>{try{const tx=r.result.transaction('h',op==='get'?'readonly':'readwrite'),s=tx.objectStore('h'),q=op==='get'?s.get('docsdir'):s.put(val,'docsdir');q.onsuccess=()=>res(q.result);q.onerror=()=>res(null)}catch(_){res(null)}}}catch(_){res(null)}});
function status(t){$('pc_status').textContent=t}
function fileText(){return '// Camera views matched to the reference photos, keyed by photo URL (written by the page\'s "Save views" button).\n// The JSON follows "window.PHOTO_VIEWS =", so the pages can load it from a local file as well as from GitHub Pages.\nwindow.PHOTO_VIEWS = '+JSON.stringify(FILE,null,1)+';\n'}
function download(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([fileText()],{type:'text/javascript'}));a.download='photo-views.js';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  status('Downloaded photo-views.js: move it into the docs folder (next to this page), replacing the old one, to keep this view after a reload.')}
const PAGE=decodeURIComponent(location.pathname.split('/').pop()||'cad-animation.html');
async function isDocs(dir){   // the repo's docs folder: named docs, holding this page, cad-animation.html and photo-views.js
  if(dir.name!=='docs')return false;
  for(const n of new Set([PAGE,'cad-animation.html','photo-views.js'])){try{await dir.getFileHandle(n)}catch(_){return false}}
  return true}
async function docsDir(){   // Chrome lets a page write only inside a folder you pick, so the first save asks for the repo's docs folder once
  let dir=await idb('get');
  if(dir&&await dir.queryPermission({mode:'readwrite'})!=='granted'&&await dir.requestPermission({mode:'readwrite'})!=='granted')dir=null;
  if(!dir){dir=await showDirectoryPicker({id:'f4f-docs',mode:'readwrite'});
    if(!await isDocs(dir))throw new Error('"'+dir.name+'" is not the repo\'s docs folder. Click "Save view" again and pick workspace-wildcat/grumman-f4f-4-wildcat/docs (the folder holding this page and photo-views.js).');
    await idb('put',dir)}
  return dir}
// auto-save: a moment after the last change, write the view without asking (needs the docs folder granted once, by a click on Save view or Auto-save)
let autoOn=false,autoBusy=false,autoT=0;try{autoOn=localStorage.getItem('f4fAutoSave')==='1'}catch(_){}
function schedAuto(i){clearTimeout(autoT);autoT=setTimeout(()=>autoSave(i),1500)}
async function autoSave(i){if(!autoOn||i!==curPhoto||!window.showDirectoryPicker)return;
  let dir=null;try{dir=await idb('get')}catch(_){}
  if(!dir||await dir.queryPermission({mode:'readwrite'})!=='granted'){status('Auto-save is on but has no access to the docs folder yet: click Save view once.');return}
  autoBusy=true;try{await saveView(i,true)}finally{autoBusy=false}}
async function saveView(i,auto){   // copy this one view into the file's contents and write the file (other views stay as they are in the file)
  if(i===curPhoto)editView(i,v=>{v.gear=+(st.k/D.N).toFixed(4);v.showPhoto=bgOn;v.showModel=modelOn;v.gearProfile=gearGrp.visible;v.highlight=st.hl;   // gear position, show photo/model and pin mode are part of the view
    v.pin=pinOn&&pinState?{mode:'backplane',dx:+pinState.dx.toFixed(4),dy:+pinState.dy.toFixed(4),W:+pinState.W.toFixed(4)}:{mode:'wheel'}});
  const u=PHOTOS[i].u,before=FILE[u];if(VIEWS[u])FILE[u]=JSON.parse(JSON.stringify(VIEWS[u]));else delete FILE[u];
  try{
    if(!window.showDirectoryPicker){download();return}
    const dir=await docsDir();
    const fh=await dir.getFileHandle('photo-views.js');
    const w=await fh.createWritable();await w.write(fileText());await w.close();
    SAVED[u]=(UNDO[u]||[]).length;
    status((auto?'Auto-saved':'Saved')+' this view to docs/photo-views.js at '+new Date().toLocaleTimeString()+'.')}
  catch(e){if(before===undefined)delete FILE[u];else FILE[u]=before;if(e.name!=='AbortError')status('Not saved: '+e.message)}}
// Blueprint paper drawn by WebGL itself as the scene background (a grid at screen scale), so it shows whatever the
// browser does with canvas transparency; it steps aside only while a photo is actually showing behind the model
const paperTex=new THREE.CanvasTexture(document.createElement('canvas'));
function paper(w,h){const c=paperTex.image,r=Math.min(devicePixelRatio,2);c.width=Math.max(1,w*r);c.height=Math.max(1,h*r);const x=c.getContext('2d');
  x.fillStyle='#0b3a6f';x.fillRect(0,0,c.width,c.height);
  for(const [step,a] of [[20,.09],[100,.22]]){x.strokeStyle=`rgba(160,205,255,${a})`;x.lineWidth=r;x.beginPath();
    for(let i=0;i<=c.width;i+=step*r){x.moveTo(i+.5,0);x.lineTo(i+.5,c.height)}for(let j=0;j<=c.height;j+=step*r){x.moveTo(0,j+.5);x.lineTo(c.width,j+.5)}x.stroke()}
  paperTex.needsUpdate=true}
const paperOn=()=>{scene.background=bg.hidden?paperTex:null};paperOn();
new MutationObserver(paperOn).observe(bg,{attributes:true,attributeFilter:['hidden']});
let photoZ=1,photoPan=[0,0];   // photo mode zoom and pan (see fitPhoto)
function loadBg(){const p=PHOTOS[curPhoto],on=bgOn&&!!p;if(window.ppUI)ppUI.setPhotoActive(on&&bg.dataset.u===(p&&p.u)&&bg.complete&&bg.naturalWidth>0);
  if(!on){bg.hidden=true;return}   // hiding the photo keeps the zoom and pan, so showing it again lands it where it was
  if(bg.dataset.u!==p.u){bg.dataset.u=p.u;bg.hidden=true;bg.onload=()=>{bg.hidden=!(bgOn&&PHOTOS[curPhoto]&&bg.dataset.u===PHOTOS[curPhoto].u);if(window.ppUI)ppUI.setPhotoActive(!bg.hidden);requestAnimationFrame(()=>fitPhoto(true))};bg.onerror=()=>{bg.hidden=true;if(window.ppUI)ppUI.setPhotoActive(false);const m='This photo could not be loaded here (its site refused it, or this viewer blocks outside images); use "open photo" instead.';$('hovline').textContent=m;status(m)};bg.src=p.u}
  else{bg.hidden=false;requestAnimationFrame(()=>fitPhoto(true))}}
function scr(v){const r=canvas.getBoundingClientRect(),q=v.clone().project(cam);return [(q.x+1)/2*r.width,(1-q.y)/2*r.height]}
function wheelPlace(p){   // photo placement from its anchor: the near wheel (or, for the gear-up photo, the fuselage)
  let c,top;
  if(p.f){c=new THREE.Vector3(0,D.fus.ZC,0).applyMatrix4(scene.matrixWorld);top=c.clone().add(new THREE.Vector3(0,D.fus.R,0))}
  else{const t=byName[(p.az>=0?'R':'L')+'.wheel'];if(!t.geometry.boundingSphere)t.geometry.computeBoundingSphere();const bs=t.geometry.boundingSphere;   // the wheel measured in this photo (its near wheel), whatever side the camera is moved to
    c=bs.center.clone().applyMatrix4(t.matrix).applyMatrix4(scene.matrixWorld);top=c.clone().add(new THREE.Vector3(0,9.92,0))}
  const [cx,cy]=scr(c),[tx,ty]=scr(top),dpx=2*Math.hypot(tx-cx,ty-cy);   // model anchor on screen and its diameter in px
  const a=p.f||p.w,n=nudgeOf(curPhoto),W=dpx/a[2]*n.k,H=W*bg.naturalHeight/bg.naturalWidth;
  return {left:cx-a[0]*W+n.dx*W,top:cy-a[1]*H+n.dy*W,W}}
let pinState=null,pinS=1;   // pinned: the photo's place and size relative to the backplane centre's screen point, in units of 10 mm there
function bpScreen(){const P=BPC.clone().applyMatrix4(scene.matrixWorld),[px,py]=scr(P),[qx,qy]=scr(P.clone().add(new THREE.Vector3(0,10,0)));return [px,py,Math.hypot(qx-px,qy-py)]}
// photo mode: the model's projection and the photo are scaled together about the canvas centre so the whole photo fits
function fitPhoto(setH){if(curPhoto<0||bg.hidden||!bg.naturalWidth||cam!==pcam)return;
  if(setH===true){const v=$('view'),h=Math.round(Math.min(innerHeight*0.92,Math.max(380,v.clientWidth*bg.naturalHeight/bg.naturalWidth)));   // the view takes the photo's shape
    if(Math.abs(v.clientHeight-h)>2){v.style.height=h+'px';resize()}}
  const cw=canvas.clientWidth,ch=canvas.clientHeight,cx=canvas.offsetLeft+cw/2,cy=canvas.offsetTop+ch/2;
  const rect=()=>{alignBg();const L=parseFloat(bg.style.left),T=parseFloat(bg.style.top),W=parseFloat(bg.style.width),H=parseFloat(bg.style.height);return {L,T,W,H}};
  photoPan=[0,0];pcam.clearViewOffset();
  for(let it=0;it<3;it++){let r=rect();const f=0.985*Math.min(cw/r.W,ch/r.H);if(!isFinite(f)||f<=0)return;   // zoom so the photo just fits ...
    photoZ=Math.min(8,Math.max(0.1,photoZ*f));pcam.zoom=photoZ;pcam.updateProjectionMatrix();
    r=rect();photoPan=[photoPan[0]+r.L+r.W/2-cx,photoPan[1]+r.T+r.H/2-cy];pcam.setViewOffset(cw,ch,photoPan[0],photoPan[1],cw,ch)}   // ... and pan so it is centred (model and photo move together)
  alignBg()}
function alignBg(){const p=PHOTOS[curPhoto];if(!p||bg.hidden||!bg.naturalWidth)return;
  let pl;const sim=(VIEWS[p.u]||{}).sim;
  if(sim){const Hc=canvas.clientHeight,cx=canvas.offsetLeft+canvas.clientWidth/2,cy=canvas.offsetTop+Hc/2;   // matched points: photo pixel (u,v) sits at s*(u,v)/imgH + t in canvas-height units from the canvas centre
    pl={left:cx+sim.tx*Hc*photoZ-photoPan[0],top:cy+sim.ty*Hc*photoZ-photoPan[1],W:sim.s*Hc*photoZ*bg.naturalWidth/bg.naturalHeight}}
  else   if(pinOn&&typeof BPC!=='undefined'){const [px,py,s]=bpScreen();pinS=s;
    if(!pinState||pinState.i!==curPhoto){const w=wheelPlace(p);pinState={i:curPhoto,dx:(w.left-px)/s,dy:(w.top-py)/s,W:w.W/s}}   // capture where the photo is right now
    pl={left:px+pinState.dx*s,top:py+pinState.dy*s,W:pinState.W*s}}
  else{pinState=null;pl=wheelPlace(p)}
  const H=pl.W*bg.naturalHeight/bg.naturalWidth;lastW=pl.W;
  bg.style.width=pl.W+'px';bg.style.height=H+'px';bg.style.left=pl.left+'px';bg.style.top=pl.top+'px'}
function initBgEvents(){let nd=null;   // Alt-drag nudges the photo, Alt-scroll resizes it (remembered per photo in this browser)
 view.addEventListener('pointerdown',e=>{if(!e.altKey||bg.hidden)return;e.stopImmediatePropagation();e.preventDefault();nd=[e.clientX,e.clientY];view.setPointerCapture(e.pointerId)},{capture:true});
 view.addEventListener('pointermove',e=>{if(!nd)return;e.stopImmediatePropagation();const ex=e.clientX-nd[0],ey=e.clientY-nd[1];nd=[e.clientX,e.clientY];{const sv=VIEWS[PHOTOS[curPhoto].u];if(sv&&sv.sim){const Hc=canvas.clientHeight;editView(curPhoto,v=>{v.sim.tx+=ex/Hc/photoZ;v.sim.ty+=ey/Hc/photoZ});return}}if(pinOn&&pinState){pinState.dx+=ex/pinS;pinState.dy+=ey/pinS;return}const ddx=ex/lastW,ddy=ey/lastW;editView(curPhoto,v=>{v.nudge.dx+=ddx;v.nudge.dy+=ddy})},{capture:true});
 view.addEventListener('pointerup',e=>{if(!nd)return;e.stopImmediatePropagation();nd=null},{capture:true});
 view.addEventListener('wheel',e=>{if(!e.altKey||bg.hidden)return;e.stopImmediatePropagation();e.preventDefault();const f_=Math.exp(-e.deltaY*0.001);{const sv=VIEWS[PHOTOS[curPhoto].u];if(sv&&sv.sim){const r=canvas.getBoundingClientRect(),mx=(e.clientX-r.left-r.width/2+photoPan[0])/r.height/photoZ,my=(e.clientY-r.top-r.height/2+photoPan[1])/r.height/photoZ;editView(curPhoto,v=>{v.sim.s*=f_;v.sim.tx=mx+(v.sim.tx-mx)*f_;v.sim.ty=my+(v.sim.ty-my)*f_});return}}if(pinOn&&pinState){pinState.W*=f_;pinState.dx*=f_;pinState.dy*=f_;return}editView(curPhoto,v=>{v.nudge.k*=f_})},{capture:true,passive:false});
 $('photobg').addEventListener('click',()=>{bgOn=!bgOn;$('photobg').setAttribute('aria-pressed',bgOn);if(curPhoto>=0)editView(curPhoto,v=>{v.showPhoto=bgOn});loadBg();update()});
 pinShow();
 $('fitph').addEventListener('click',()=>fitPhoto(true));
 {const h=$('vresize'),v=$('view');let y0=null,h0=0;try{const s=+localStorage.getItem('f4fViewH');if(s>=300)v.style.height=s+'px'}catch(_){}   // drag the bar at the bottom of the view to resize it (remembered in this browser)
  h.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();y0=e.clientY;h0=v.clientHeight;h.setPointerCapture(e.pointerId)});
  h.addEventListener('pointermove',e=>{if(y0===null)return;e.stopPropagation();v.style.height=Math.round(Math.min(innerHeight*0.95,Math.max(300,h0+e.clientY-y0)))+'px'});
  h.addEventListener('pointerup',e=>{if(y0===null)return;y0=null;try{localStorage.setItem('f4fViewH',v.clientHeight)}catch(_){}});
  h.addEventListener('dblclick',e=>{e.stopPropagation();fitPhoto(true)})}
 $('pinbp').addEventListener('click',()=>{if(curPhoto>=0&&(VIEWS[PHOTOS[curPhoto].u]||{}).sim){editView(curPhoto,v=>{delete v.sim});pinState=null;pinShow();return}pinOn=!pinOn;pinState=null;pinShow();if(curPhoto>=0)editView(curPhoto,v=>{v.pin={mode:pinOn?'backplane':'wheel'}})});
 $('gearon').addEventListener('click',()=>{gearGrp.visible=!gearGrp.visible;$('gearon').setAttribute('aria-pressed',gearGrp.visible);if(curPhoto>=0)editView(curPhoto,v=>{v.gearProfile=gearGrp.visible})});
 {const vt=document.querySelector('.vtitle'),x=$('vtx'),set=on=>{vt.hidden=!on;x.textContent=on?'×':'T';x.title=x.ariaLabel=on?'Hide the title':'Show the title';try{localStorage.setItem('f4fTitle',on?'1':'0')}catch(e){}};
  let on=true;try{on=localStorage.getItem('f4fTitle')!=='0'}catch(e){}set(on);x.addEventListener('click',()=>set(vt.hidden))}   // title block: hide or show, remembered in this browser
 $('kiton').addEventListener('click',()=>{kitGrp.visible=!kitGrp.visible;$('kiton').setAttribute('aria-pressed',kitGrp.visible)});
 $('modelon').addEventListener('click',()=>{modelOn=!modelOn;$('modelon').setAttribute('aria-pressed',modelOn);if(curPhoto>=0)editView(curPhoto,v=>{v.showModel=modelOn});if(!modelOn){setHover(null);setSel(null)}});}
function applyPhotoCam(i){const c=camOf(i);
  const d=c.ft*12*25.4/32, az=c.az*Math.PI/180, el=c.el*Math.PI/180, T=new THREE.Vector3(0,CY,0);
  {const s=$('pc_ft');if(s&&+s.max!==maxFt(i))s.max=maxFt(i);const e=$('pc_el'),[lo,hi]=elRange(i,c.ft);if(e){e.min=Math.ceil(lo*2)/2;e.max=hi}}
  cam=pcam;ctl.object=cam;cam.fov=Math.min(95,Math.max(2,2*Math.atan(58/d)*180/Math.PI));   // the camera's distance sets the perspective; the lens frames the gear
  cam.position.set(T.x+d*Math.sin(az)*Math.cos(el),T.y+d*Math.sin(el),T.z+d*Math.cos(az)*Math.cos(el));cam.up.set(0,1,0);
  cam.near=Math.max(1,d-1500);cam.far=d+1500;   // clip planes follow the camera distance (an in-air camera can be 1000 ft = 9.5 m away at 1:32)
  const el_=$('view');cam.aspect=el_.clientWidth/el_.clientHeight;cam.zoom=photoZ;cam.updateProjectionMatrix();ctl.target.copy(T);ctl.update();
  setRoll(c.roll,c.pitch);
  for(const [k,u] of [['az','°'],['el','°'],['ft',' ft'],['roll','°'],['pitch','°']]){$('pc_'+k).value=c[k];$('pc_'+k+'v').textContent=(+c[k]).toFixed(k==='az'||k==='el'?0:1)+u}
  viewStatus(i)}
function setPhotoView(i){const p=PHOTOS[i];if(!p)return;
  applyPhotoCam(i);$('pcam').hidden=false;
  const sv=VIEWS[p.u]||{};st.play=false;st.k=sv.gear!=null?Math.max(0,Math.min(D.N,Math.round(sv.gear*D.N))):(p.fly?D.NL:(p.up?D.N:0));curPhoto=i;   // saved gear position, else the photo's own pose
  setFit(false);$('fitmodel').disabled=true;   // a photo's camera is matched to the photo
  bgOn=true;$('photobg').setAttribute('aria-pressed','true');   // picking a photo always shows it
  if(sv.showModel!=null){modelOn=!!sv.showModel;$('modelon').setAttribute('aria-pressed',modelOn)}
  st.hl=false;   // closest-pair highlight: off unless the view saved it on
  gearGrp.visible=!!sv.gearProfile;$('gearon').setAttribute('aria-pressed',gearGrp.visible);   // off unless the view saved it on
  pinOn=!!(sv.pin&&sv.pin.mode==='backplane');pinState=pinOn&&sv.pin.W?{i,dx:sv.pin.dx,dy:sv.pin.dy,W:sv.pin.W}:null;pinShow();loadBg();update();
  for(const b of document.querySelectorAll('[data-v]'))b.setAttribute('aria-pressed','false');
  if(window.ppUI)ppUI.load((VIEWS[p.u]||{}).points||{});pinShow();holdShow();requestAnimationFrame(()=>fitPhoto(true));
  const a=$('photolink');a.href=p.u;a.hidden=false;$('pc_name').textContent=p.n+' — '+p.u}
// ---- matched points: click where named model landmarks appear in the photo; the solver fits the photo camera and the photo's place and size
const LM=LANDMARKS.landmarks,LMI=Object.fromEntries(LM.map(l=>[l.id,l]));
// landmark renames: the axle points became the visible hub-face points; strut tops were dropped (can't be located in photos)
{const REN={'L.axle':'L.hub','R.axle':'R.hub'},DROP=['L.strut_top','R.strut_top'];
 for(const S of [VIEWS,FILE])for(const u in S){const pts=S[u]&&S[u].points;if(!pts)continue;for(const [a,b] of Object.entries(REN))if(pts[a]){if(!pts[b])pts[b]=pts[a];delete pts[a]}for(const d of DROP)delete pts[d]}}
function lmModel(id){const l=LMI[id];return l.worldK?l.worldK[Math.max(0,Math.min(l.worldK.length-1,Math.round(st.k)))]:l.world}   // st.k is fractional while the gear plays or is dragged   // model coordinates (before the roll/pitch turn) at this gear step
function solvePoints(points){
  if(curPhoto<0||!bg.naturalWidth)return {ok:false,warning:'Show the photo first.'};
  const ids=Object.keys(points).filter(id=>LMI[id]),imgW=bg.naturalWidth,imgH=bg.naturalHeight;
  PhotoSolve.bounds.ft[1]=maxFt(curPhoto);const air_=inAir(curPhoto);PhotoSolve.bounds.el[0]=air_?-89:-30;PhotoSolve.bounds.el[1]=air_?89:60;PhotoSolve.elMin=air_?null:elMinGround;   // height angle limits   // farthest camera the solver may use: 1000 ft in flight, 300 ft on the ground
  const init=camOf(curPhoto),hold=(VIEWS[PHOTOS[curPhoto].u]||{}).holdPitch,lock={};if(hold!=null){init.pitch=hold;lock.pitch=true}   // Hold pitch: solve the camera only
  const r=PhotoSolve.solve({pairs:ids.map(id=>({uv:points[id],P:lmModel(id)})),imgW,imgH,init,lock,opts:{ZC:D.fus.ZC,CY}});
  if(!r.ok)return {ok:false,rmsPx:r.rmsPx,warning:r.warning||'No fit.'};
  const q=r.params;editView(curPhoto,v=>{v.az=+q.az.toFixed(2);v.el=+q.el.toFixed(2);v.ft=+q.ft.toFixed(2);v.roll=+q.roll.toFixed(2);v.pitch=+q.pitch.toFixed(2);v.sim={s:+r.sim.s.toFixed(6),tx:+r.sim.tx.toFixed(6),ty:+r.sim.ty.toFixed(6)};v.points=points;v.gear=+(st.k/D.N).toFixed(4)});
  applyPhotoCam(curPhoto);pinShow();update();fitPhoto();status(`Solved with ${ids.length} points: RMSE ${r.rmsPx.toFixed(1)} px. Not saved yet.`);
  const sim=VIEWS[PHOTOS[curPhoto].u].sim,projected={},residualsPx={};
  ids.forEach((id,i)=>{const [x,y]=PhotoSolve.project(q,lmModel(id),{ZC:D.fus.ZC,CY});residualsPx[id]=r.residualsPx[i]});
  return {ok:true,rmsPx:r.rmsPx,warning:r.warning?r.warning.replace(/pair (\d+)/,(m,n)=>'"'+(LMI[ids[+n]]||{}).name+'"'):'',projected,residualsPx}}
// model points: every landmark drawn as a heavy yellow plus mark with its name, riding on the model (independent of any photo)
let lmSel=null;   // the model point last clicked: its name always shows
let lmOn=false;try{lmOn=localStorage.getItem('f4fModelPts')==='1'}catch(_){}
let plOn=true,slOn=true;try{slOn=localStorage.getItem('f4fSolvedPts')!=='0'}catch(_){}
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
function syncPtRows(){{const ok=curPhoto>=0&&bgOn&&!bg.hidden&&bg.naturalWidth>0;for(const [id,v_,en] of [['lmon',lmOn,modelOn],['plon',plOn,ok],['slon',slOn,ok&&modelOn]]){const b=$(id),p=String(en&&v_);if(b.disabled===en)b.disabled=!en;   // model and solved points ride on the model: off and locked while it is hidden
   if(b.getAttribute('aria-pressed')!==p)b.setAttribute('aria-pressed',p)}if(!ok)for(const [c,s] of [['plc',''],['slc',''],['rmse','—']])if($(c).textContent!==s)$(c).textContent=s;return ok}}   // placed and solved points: unticked and locked until a photo has loaded
function drawLM(){const sv=$('lmov');if(!sv)return;syncPtRows();sv.hidden=!modelOn;   // with the model hidden nothing is drawn, but the counts and RMSE below still update
  const ox=canvas.offsetLeft,oy=canvas.offsetTop,s=6;let h='';
  const at=id=>{const P=new THREE.Vector3(...lmModel(id)).applyMatrix4(scene.matrixWorld),q=P.clone().project(cam);if(q.z>1||q.z<-1)return null;const [x,y]=scr(P);return [x+ox,y+oy]};
  if(lmOn)for(const l of LM){const p=at(l.id);if(!p)continue;const [X,Y]=p,sl=l.id===lmSel?' class="sel"':'';
    h+=`<circle data-id="${l.id}"${sl} cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="9"/><path d="M${(X-s).toFixed(1)},${Y.toFixed(1)}H${(X+s).toFixed(1)}M${X.toFixed(1)},${(Y-s).toFixed(1)}V${(Y+s).toFixed(1)}"/><text${sl} x="${(X+11).toFixed(1)}" y="${(Y-8).toFixed(1)}">${esc(l.name)}</text>`}
  // solved points: each matched landmark projected with the current camera (so it rides on the model), a cyan ring, with its error line to your click
  const ph=PHOTOS[curPhoto],v=ph&&VIEWS[ph.u];
  let nP=v&&v.points?Object.keys(v.points).filter(id=>LMI[id]).length:0,nS=0,se=0;
  if(v&&v.sim&&v.points&&!bg.hidden&&bg.naturalWidth){const k=parseFloat(bg.style.width)/bg.naturalWidth,L=parseFloat(bg.style.left),T=parseFloat(bg.style.top);
    for(const id in v.points){if(!LMI[id])continue;const p=at(id);if(!p)continue;const [X,Y]=p,cx=L+v.points[id][0]*k,cy=T+v.points[id][1]*k,err=Math.hypot(X-cx,Y-cy)/k,c=err<3?'g':err<8?'f':'b',sl=('s:'+id)===lmSel?' sel':'';nS++;se+=err*err;if(!slOn)continue;
      h+=`<g class="slv ${c}${sl}"><line x1="${cx.toFixed(1)}" y1="${cy.toFixed(1)}" x2="${X.toFixed(1)}" y2="${Y.toFixed(1)}"/><circle data-sid="${id}" cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="5.5"/><text x="${(X+9).toFixed(1)}" y="${(Y+14).toFixed(1)}">${esc(LMI[id].name)} · ${err.toFixed(1)} px</text></g>`}}
  if(modelOn&&sv.dataset.h!==h){sv.innerHTML=h;sv.dataset.h=h}
  const put=(id,s)=>{const e=$(id);if(e&&e.textContent!==s)e.textContent=s};put('lmc',String(LM.length));if(!(curPhoto>=0&&bgOn&&!bg.hidden&&bg.naturalWidth>0))return;put('plc',String(nP));put('slc',String(v&&v.sim?nP:0));put('rmse',nS?Math.sqrt(se/nS).toFixed(1)+'px':'—')}
// Hold pitch: keep the model's nose-up angle fixed (default: its attitude sitting on its wheels) and fit only the camera, since
// camera height and nose pitch trade off against each other in a matched-points fit
function inAir(i){const p=PHOTOS[i];if(!p)return false;const v=VIEWS[p.u];return v&&v.air!=null?!!v.air:!!p.fly}   // per view; default from the photo list
function maxFt(i){return inAir(i)?1000:300}
// height angle limits: in the air anything from straight below to straight above; on the ground the camera stays at least 1 ft
// (full scale) above the ground, which the model's centre sits ~3.7 ft over, so the floor depends on the distance
const GROUND_Y=-77, FT_MM=12*25.4/32;
function elMinGround(ft){return Math.asin(Math.max(-1,Math.min(1,(GROUND_Y+FT_MM-CY)/(ft*FT_MM))))*180/Math.PI}
function elRange(i,ft){return inAir(i)?[-89,89]:[elMinGround(ft),60]}   // in-flight photos are often taken with long lenses
function groundPitch(){const L=LANDMARKS.landmarks.reduce((m,l)=>(m[l.id]=l,m),{}),tw=L.tw_bottom.world,a=L['R.tire'].worldK[0],b=L['L.tire'].worldK[0];
  return +(Math.atan2(tw[1]-(a[1]+b[1])/2,(a[2]+b[2])/2-tw[2])*180/Math.PI).toFixed(1)}
function holdShow(){const n=$('holdpv');if(!n)return;const v=curPhoto>=0?VIEWS[PHOTOS[curPhoto].u]:null;n.value=v&&v.holdPitch!=null?v.holdPitch:'';
  const b=$('holdgnd');if(b){const a=curPhoto>=0&&inAir(curPhoto);b.textContent=a?'in air':'on ground';b.setAttribute('aria-pressed',String(!a))}}
function holdSet(){if(curPhoto<0)return;const n=$('holdpv'),s=n.value.trim();let val=null;
  if(s!==''){val=parseFloat(s);if(!isFinite(val)){status('Hold pitch: type a number of degrees, or leave it blank to let the solver fit pitch.');holdShow();return}val=Math.max(-20,Math.min(30,val));n.value=val}
  editView(curPhoto,v=>{if(val==null)delete v.holdPitch;else{v.holdPitch=val;v.pitch=val}});if(val!=null)applyPhotoCam(curPhoto);
  status(val==null?'Pitch is free: the solver fits it.':`Pitch held at ${val}°: the solver fits only the camera.`);
  if(Object.keys(ppUI.getPoints()).length>=4)ppUI.solve()}
function initPoints(){
  onDocument('click',e=>{const b=e.target.closest&&e.target.closest('#pc_copyname,#pc_reset,#pc_save,#pc_undo,#fitph,.pp-btn');if(!b||b.disabled)return;b.classList.remove('btnflash');void b.offsetWidth;b.classList.add('btnflash')});
  onDocument('animationend',e=>{if(e.target.classList&&e.target.classList.contains('btnflash'))e.target.classList.remove('btnflash')});   // these buttons flash when clicked
  {const sv=$('lmov');sv.addEventListener('pointerdown',e=>{const sc=e.target.closest('circle[data-sid]');if(sc){e.stopPropagation();e.preventDefault();const id=sc.dataset.sid;lmSel=lmSel==='s:'+id?null:'s:'+id;$('hovline').innerHTML='';const b=document.createElement('b');b.textContent='Solved point: '+LMI[id].name;$('hovline').append(b,' · where the model puts it with this camera');sv.dataset.h='';return}
     const c=e.target.closest('circle[data-id]');if(!c)return;e.stopPropagation();e.preventDefault();
     lmSel=lmSel===c.dataset.id?null:c.dataset.id;const l=LMI[c.dataset.id];$('hovline').innerHTML='';const b=document.createElement('b');b.textContent='Model point: '+l.name;$('hovline').append(b);sv.dataset.h=''})}   // click a model point: its name shows (also with labels hidden); click again to let it go
  view.addEventListener('pointerdown',e=>{const m=e.target.closest&&e.target.closest('.pp-mk');if(!m||!LMI[m.dataset.id])return;$('hovline').innerHTML='';const b=document.createElement('b');b.textContent='Placed point: '+LMI[m.dataset.id].name;$('hovline').append(b,' · your click on the photo')},{capture:true});   // click a placed point: its name
  $('slon').addEventListener('click',()=>{slOn=!slOn;try{localStorage.setItem('f4fSolvedPts',slOn?'1':'0')}catch(_){}});
  {try{plOn=localStorage.getItem('f4fPlacedPts')!=='0'}catch(_){}const b=$('plon'),set=v=>{plOn=v;if(window.ppUI&&ppUI.setShowPoints)ppUI.setShowPoints(v);try{localStorage.setItem('f4fPlacedPts',v?'1':'0')}catch(_){}};requestAnimationFrame(()=>set(plOn));b.addEventListener('click',()=>set(!plOn))}
  {let off=false;try{off=localStorage.getItem('f4fNoLabels')==='1'}catch(_){}const b=$('lblon'),set=v=>{off=v;document.body.classList.toggle('nolabels',v);b.setAttribute('aria-pressed',!v);try{localStorage.setItem('f4fNoLabels',v?'1':'0')}catch(_){}};
   set(off);b.addEventListener('click',()=>set(!off))}   // one switch for every point label: model points, your clicks and their errors
  $('lmon').setAttribute('aria-pressed',lmOn);$('lmon').addEventListener('click',()=>{lmOn=!lmOn;$('lmon').setAttribute('aria-pressed',lmOn);try{localStorage.setItem('f4fModelPts',lmOn?'1':'0')}catch(_){}});

  window.ppUI=PhotoPoints.create({container:$('ppbox'),img:bg,overlayParent:view,landmarks:LM.map(l=>({id:l.id,name:l.name,group:l.group})),
    getPoints:()=>curPhoto>=0?((VIEWS[PHOTOS[curPhoto].u]||{}).points||{}):{},
    onChange:points=>{if(curPhoto<0)return;editView(curPhoto,v=>{v.points=points});   // clearing points keeps the photo where the last fit put it; the pin button goes back to the wheel/backplane anchors
   pinShow()},
    onSolve:solvePoints});
  {const panel=document.querySelector('#ppbox .pp-panel'),d=document.createElement('div');d.className='pp-hold';
   d.innerHTML='<label for="holdpv" title="Optional. Type a nose-up angle to keep it fixed and fit only the camera; leave blank and the solver fits pitch too. Camera height and nose pitch trade off in a matched-points fit, so for a parked airplane holding its ground attitude gives a truer pose.">Hold pitch</label> <input type="text" id="holdpv" inputmode="decimal" placeholder="free" aria-label="Held pitch in degrees; blank lets the solver fit it"> ° <button type="button" id="holdgnd" title="Where the airplane is in this photo. On ground: pitch held at the model\'s sitting attitude, camera up to 300 ft away. In air: pitch free, camera up to 1000 ft away (long lenses). Click to switch.">on ground</button> <button type="button" id="holdclr" title="Clear: let the solver fit pitch">×</button>';
   panel.appendChild(d);$('holdpv').addEventListener('change',holdSet);$('holdpv').addEventListener('keydown',e=>{if(e.key==='Enter')$('holdpv').blur()});
   $('holdgnd').addEventListener('click',()=>{if(curPhoto<0)return;const air=!inAir(curPhoto);editView(curPhoto,v=>{v.air=air;if(!air&&v.ft>300)v.ft=300});
     $('holdpv').value=air?'':groundPitch();holdSet();applyPhotoCam(curPhoto);holdShow();status(air?'In air: pitch free, camera up to 1000 ft.':'On ground: pitch held at '+groundPitch()+'°, camera up to 300 ft.')});$('holdclr').addEventListener('click',()=>{$('holdpv').value='';holdSet()});holdShow()}
  ppUI.setPhotoActive(false)}
function initPhotoCam(){
  for(const k of ['az','el','ft','roll','pitch'])$('pc_'+k).addEventListener('input',e=>{if(curPhoto<0)return;const val=+e.target.value,side=camOf(curPhoto).az>=0;editView(curPhoto,v=>{v[k]=val});applyPhotoCam(curPhoto)});
  $('pc_reset').addEventListener('click',()=>{if(curPhoto<0)return;const u=PHOTOS[curPhoto].u;   // undo unsaved changes: back to the view saved in photo-views.js, or to the starting estimate if none is saved
    (UNDO[u]=UNDO[u]||[]).push(snapView(u));REDO[u]=[];undoAt=0;   // Reset view can be undone
    if(FILE[u])VIEWS[u]=JSON.parse(JSON.stringify(FILE[u]));else delete VIEWS[u];persist();setPhotoView(curPhoto);status((FILE[u]?'View reset to the one saved in photo-views.js.':'View reset to the starting estimate.')+' ⌘Z undoes it.')});   // camera, gear position and pin mode
  $('pc_save').addEventListener('click',()=>{if(curPhoto>=0)saveView(curPhoto)});
  $('pc_undo').addEventListener('click',()=>undoView(false));
  {const b=$('pc_auto'),set=v=>{autoOn=v;b.setAttribute('aria-pressed',v);try{localStorage.setItem('f4fAutoSave',v?'1':'0')}catch(_){}};set(autoOn);
   b.addEventListener('click',()=>{set(!autoOn);if(autoOn&&curPhoto>=0){autoBusy=true;saveView(curPhoto,true).finally(()=>autoBusy=false)}else if(!autoOn){clearTimeout(autoT);status('Auto-save is off.')}})}   // turning it on saves now (this click can grant the docs folder)
  $('pc_copyname').addEventListener('click',async()=>{const t=$('pc_name').textContent;try{await navigator.clipboard.writeText(t);$('pc_copyname').textContent='Copied'}catch(_){const r=document.createRange();r.selectNodeContents($('pc_name'));const sel=getSelection();sel.removeAllRanges();sel.addRange(r);$('pc_copyname').textContent='Press ⌘C'}setTimeout(()=>$('pc_copyname').textContent='Copy',1500)});}
function setView(v){
  st.view=v;st.orbitPart=false;const d=120;curPhoto=-1;setRoll(0);$('pcam').hidden=true;loadBg();cam=ocam;ctl.object=cam;$('photosel').value='';$('photolink').hidden=true;
  const P={front:[0,CY,d],side:[d,CY,0.01],iso:[d/Math.sqrt(3),CY+d/Math.sqrt(3),d/Math.sqrt(3)],top:[0,CY+d,0.01]}[v];
  cam.position.set(...P);cam.up.set(0,1,0);cam.zoom=1;cam.updateProjectionMatrix();ctl.target.set(0,CY,0);ctl.update();
  for(const b of document.querySelectorAll('[data-v]'))b.setAttribute('aria-pressed',b.dataset.v===v);
  $('fitmodel').disabled=false;if(fitOn){fitPrev=camState();fitModel()}
}
// Fit model: keep the viewing direction, and zoom and centre the (orthographic) camera on everything that is shown. The gear
// counts at several positions, so it stays in view while it moves. Not for photo views, whose camera is matched to the photo.
let fitOn=false,fitPrev=null;
// ---- rods: a show/hide toggle for each kind, and a square at each rod's centre (halfway along it)
const capSq=/square/.test((D.labels||{}).oleo_cap||'');   // a square-ended knee: the oleo's square top is a part of its own
const RODS={crank:['crank'],oleo:['oleo_cap','oleo_tube','oleo_foot','oleo_piston'],upper:['y4_aft','y4_fore'],lower:['y3_aft','y3_fore']};
const sliderRod=bodies.filter(m=>m.userData.body==='rod'||m.userData.body==='darm'),sliderBar=byName['S.rod'];   // the arm and rod that work the keel slider
const rodOn={crank:true,oleo:true,upper:true,lower:true,slider:true};let rodCtr=true;
const rodMarks=(()=>{const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');x.fillStyle='#06203f';x.fillRect(0,0,32,32);x.fillStyle='#7dff5a';x.fillRect(5,5,22,22);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(24*3),3));
  const m=new THREE.Points(g,new THREE.PointsMaterial({map:new THREE.CanvasTexture(c),size:11,sizeAttenuation:false,depthTest:false,depthWrite:false,transparent:true}));
  m.frustumCulled=false;m.renderOrder=10;m.raycast=()=>{};scene.add(m);return m})();
const rodBox=n=>{const g=byName['R.'+n].geometry;if(!g.boundingBox)g.computeBoundingBox();return g.boundingBox};
const rodLen=Math.hypot(D.poses[0].crank[0]-D.poses[0].oleo[0],D.poses[0].crank[1]-D.poses[0].oleo[1])||0;   // drive rod: pivot A to its far end (parked, where it meets the oleo)
const rodY={crank:(b=>(b.min.y+b.max.y)/2)(rodBox('crank'))};
for(const n of RODS.upper){const b=rodBox(n),s=Math.sign(b.min.y+b.max.y);rodY[n]=s*(Math.min(Math.abs(b.min.y),Math.abs(b.max.y))+0.4)}   // the 0.8 mm plate's mid-plane, not counting its bearing boss
function rodCentres(P){                                      // [kind, side, three.js position] of every rod's centre at pose P
  const o=[],v=(M,x,y,z)=>new THREE.Vector3(x,y,z).applyMatrix4(M);
  for(const side of ['R','L']){const M=bodyMatrix([0,0],0,side),mid=(kind,a,b,y)=>o.push([kind,side,v(M,(P[a][0]+P[b][0])/2,y,(P[a][1]+P[b][1])/2)]);   // each body's frame starts at a pivot: crank A, oleo H, ofoot J1, yoke4 D4, bracket J2
    o.push(['crank',side,new THREE.Vector3(rodLen/2,rodY.crank,0).applyMatrix4(byName[side+'.crank'].matrix)]);mid('oleo','oleo','ofoot',0);
    for(const n of RODS.upper){mid('upper','yoke4','ofoot',rodY[n]);mid('upper','yoke4','bracket',rodY[n]);mid('upper','ofoot','bracket',rodY[n])}
    for(const n of RODS.lower)o.push(['lower',side,rodBox(n).getCenter(new THREE.Vector3()).applyMatrix4(byName[side+'.'+n].matrix)])}
  if(sliderBar){const g=sliderBar.geometry;if(!g.boundingBox)g.computeBoundingBox();o.push(['slider','S',g.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(sliderBar.matrix)])}
  return o}
function drawRods(P){
  for(const [r,ns] of Object.entries(RODS))for(const n of ns)for(const s of ['R','L'])byName[s+'.'+n].visible=rodOn[r];
  for(const n of ['flap','gusset_aft','gusset_fore','rung_1','rung_2'])for(const s of ['R','L'])if(byName[s+'.'+n])byName[s+'.'+n].visible=rodOn.lower;
  for(const m of sliderRod)m.visible=rodOn.slider;
  const a=rodMarks.geometry.attributes.position;let i=0;if(rodCtr)for(const [r,side,p] of rodCentres(P))if(rodOn[r]&&side!=='L')   // on the airplane's left leg only: CAD side 'R' (+x) is the airplane's left, on the right of the screen in Front view
    a.setXYZ(i++,p.x,p.y,p.z);
  rodMarks.geometry.setDrawRange(0,i);rodMarks.visible=i>0;a.needsUpdate=true}
for(const b of document.querySelectorAll('[data-rod]'))b.addEventListener('click',()=>{const r=b.dataset.rod;rodOn[r]=!rodOn[r];b.setAttribute('aria-pressed',rodOn[r]);update()});
document.querySelector('[data-rod=slider]').hidden=!sliderBar;
// ---- name labels: every rod and pivot, the wheel and its hub, in a column beside the right wheel. Labels and model parts work as pairs:
// point at either one and both light up; click either one and both are selected (orange), click again to unselect. Only one is selected at a time.
let rodNames=true;const nmOn=new Set(),nmBtn={};let nmSide='R';   // the selected part and the leg it was picked on: 'R' (CAD +x) is the model's left, the leg with the labels; one picked on the right leg ('L') takes its left twin and label with it
let nmLbl=null,nmRow=null,nmHov=null;const plRow={};   // nmRow: the parts-list row under the mouse; plRow: each part's row
const nmXY=[0,0];rodOn.knuckle=rodOn.wheel=true;   // always shown

const nmSvg=document.createElementNS('http://www.w3.org/2000/svg','svg');nmSvg.id='rodnames';nmSvg.setAttribute('style','position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:2');$('view').appendChild(nmSvg);
const nmMat=(c,o)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthTest:false,depthWrite:false,side:THREE.DoubleSide});
const selMat=nmMat(0xff8a00,.8),selHovMat=nmMat(0xffb347,.95),nmHovMat=nmMat(0xffc985,.65),boxG=new THREE.BoxGeometry(1,1,1),cylG=new THREE.CylinderGeometry(1,1,1,28);
const nmKey=(n,s)=>n.includes('.')?n:s+'.'+n,nmMesh=(n,s='R')=>byName[nmKey(n,s)];
const selMesh=g=>{const m=new THREE.Mesh(g,selMat);m.matrixAutoUpdate=false;m.visible=false;m.renderOrder=7;m.raycast=()=>{};scene.add(m);return m};
const bbOf=n=>{const g=nmMesh(n).geometry;if(!g.boundingBox)g.computeBoundingBox();return g.boundingBox},T3=(x,y,z)=>new THREE.Matrix4().makeTranslation(x,y,z),S3=(x,y,z)=>new THREE.Matrix4().makeScale(x,y,z);
const midOf=(n,s)=>bbOf(n).getCenter(new THREE.Vector3()).applyMatrix4(nmMesh(n,s).matrix);
const both=mk=>({R:mk('R'),L:mk('L')});
// highlights: the part's own shape; a bar between two pivots on the frame's front and back plates; a pin along the fore-and-aft direction
const shapeSel=ns=>both(s=>{const src=ns.map(n=>nmMesh(n,s)),ms=src.map(m=>selMesh(m.geometry));return{ms,put:()=>ms.forEach((m,i)=>{m.matrix.copy(src[i].matrix);if(!src[i].visible)m.visible=false})}});
const fixSel=ns=>both(s=>{const src=ns.map(n=>byName['F.'+n+(s==='R'?'_1':'_-1')]||(s==='R'?byName['F.'+n]:null)).filter(Boolean),ms=src.map(m=>selMesh(m.geometry));   // parts fixed in the fuselage: a left and right pair, or one in the middle
 return{ms,src,put:()=>ms.forEach((m,i)=>{m.matrix.copy(src[i].matrix);if(!src[i].visible)m.visible=false})}});
const barSel=(a,b)=>both(s=>{const ms=RODS.upper.map(()=>selMesh(boxG));return{ms,put:P=>{const p=P[a],q=P[b],dx=q[0]-p[0],dz=q[1]-p[1],B=bodyMatrix([(p[0]+q[0])/2,(p[1]+q[1])/2],Math.atan2(dz,dx),s);
  ms.forEach((m,i)=>m.matrix.copy(B).multiply(T3(0,rodY[RODS.upper[i]],0)).multiply(S3(Math.hypot(dx,dz)+1.6,1.0,1.9)))}}});
const pinSel=(ns,at,r=1.35)=>both(s=>{const ms=ns.map(()=>selMesh(cylG));return{ms,put:P=>{const f=at(P,s);ns.forEach((n,i)=>{const b=bbOf(n);ms[i].matrix.copy(f).multiply(T3(0,(b.min.y+b.max.y)/2,0)).multiply(S3(r,b.max.y-b.min.y+0.4,r))})}}});
const body0=b=>(P,s='R')=>bodyMatrix([P[b][0],P[b][1]],0,s),onPin=n=>(P,s='R')=>{const c=bbOf(n).getCenter(new THREE.Vector3());return nmMesh(n,s).matrix.clone().multiply(T3(c.x,0,c.z))};
const upC=i=>(P,c)=>c.filter(r=>r[0]==='upper')[i][2],D3P=byName['R.pin_D3_aft']?['pin_D3_aft','pin_D3_fore']:RODS.lower;
// id, label, shown while any of these is shown, is it a rod, where its line points, highlight
const NM=[['A','A: shaft pivot',['crank'],0,P=>new THREE.Vector3(0,rodY.crank,0).applyMatrix4(body0('crank')(P)),pinSel(['crank'],body0('crank'),1.7)],
 ['AH','Drive crank arm (A–H)',['crank'],1,(P,c)=>c.find(r=>r[0]==='crank')[2],shapeSel(['crank'])],
 ['H','H: hinge to oleo',['crank','oleo'],0,()=>midOf('pin_H'),pinSel(['pin_H'],onPin('pin_H'))],
 ...(capSq?[['OT','Oleo square top',['oleo'],0,()=>midOf('oleo_cap'),shapeSel(['oleo_cap'])]]:[]),
 ['OL','Oleo cylinder',['oleo'],1,(P,c)=>c.find(r=>r[0]==='oleo')[2],shapeSel(capSq?['oleo_tube']:['oleo_cap','oleo_tube'])],
 ['OP','Oleo piston (slides)',['oleo'],0,P=>{const b=bbOf('oleo_tube'),x=Math.abs(b.max.x)>Math.abs(b.min.x)?b.max.x:b.min.x;   // halfway along the part that shows, from the cylinder's end to J1
   return new THREE.Vector3(x,0,0).applyMatrix4(byName['R.oleo_tube'].matrix).add(new THREE.Vector3(0,0,0).applyMatrix4(body0('ofoot')(P))).multiplyScalar(.5)},shapeSel(['oleo_foot','oleo_piston'])],
 ['D4J1','Frame top tube (D4–J1)',['upper'],1,upC(0),barSel('yoke4','ofoot')],
 ['D4J2','Frame bottom tube (D4–J2)',['upper'],1,upC(1),barSel('yoke4','bracket')],
 ['J1J2','Frame end link (J1–J2)',['upper'],1,upC(2),barSel('ofoot','bracket')],
 ['D4','D4: upper keel pivot',['upper'],0,P=>new THREE.Vector3(0,rodY.y4_aft,0).applyMatrix4(body0('yoke4')(P)),pinSel(['pin_D4_aft','pin_D4_fore'],body0('yoke4'))],
 ['J1','J1: oleo joint',['oleo','upper'],0,()=>midOf('pin_P'),pinSel(['pin_P'],body0('ofoot'))],
 ['J2','J2: wheel knuckle joint',['upper','knuckle'],0,()=>midOf('pin_J2'),pinSel(['pin_J2'],body0('bracket'))],
 ['KN','Wheel knuckle (J2–J3)',['knuckle'],1,()=>midOf('pin_J2').add(midOf('pin_Q_aft').add(midOf('pin_Q_fore')).multiplyScalar(.5)).multiplyScalar(.5),shapeSel(['bracket'])],
 ['J3','J3: lower tube joint',['lower','knuckle'],0,()=>midOf('pin_Q_aft'),pinSel(['pin_Q_aft','pin_Q_fore'],onPin('pin_Q_aft'))],
 ['LT','Lower tube (D3–J3)',['lower'],1,(P,c)=>c.find(r=>r[0]==='lower')[2],shapeSel(RODS.lower)],
 ['D3','D3: lower keel pivot',['lower'],0,P=>new THREE.Vector3(0,(bbOf('y3_aft').min.y+bbOf('y3_aft').max.y)/2,0).applyMatrix4(body0('yoke3')(P)),pinSel(D3P,body0('yoke3'))],
 ['HB','Wheel hub',['wheel'],0,()=>midOf('rim'),shapeSel(['rim'])],
 ['WH','Wheel',['wheel'],0,()=>{const v=midOf('wheel');v.y-=8;return v},shapeSel(['wheel'])]];
if(byName['R.rung_1'])NM.splice(NM.findIndex(n=>n[0]==='D3'),0,['RG','Lower frame cross-pieces',['lower'],0,()=>midOf('rung_2'),shapeSel(['rung_1','rung_2'])],...(byName['R.flap']?[['FL','Belly flap',['lower'],0,()=>midOf('flap'),shapeSel(['flap'])]]:[]),['GS',byName['R.flap']?'Belly flap ribs':'Cover plates',['lower'],0,()=>midOf('gusset_fore'),shapeSel(['gusset_aft','gusset_fore'])]);
if(byName['S.rod'])NM.push(['SA','Slider drive arm',['slider'],1,()=>midOf('S.darm'),shapeSel(['S.darm'])],['SC','Slider arm-to-rod pivot',['slider'],0,()=>midOf('S.pin_Cp'),pinSel(['S.pin_Cp'],onPin('S.pin_Cp'))],
 ['SR','Slider rod',['slider'],1,()=>midOf('S.rod'),shapeSel(['S.rod'])],['SG','Slider centre pivot',['slider'],0,()=>midOf('S.pin_G'),pinSel(['S.pin_G'],onPin('S.pin_G'))]);
// the parts behind the backplane, whichever this design has
const NM_REAR=[['SH','Sheave shaft',['shaft_A']],['SP','Shaft plate',['plate_shaft']],['WS','Shaft washer',['shaft_washer']],['GR','Shaft gear',['gear']],['DR','Cord drum',['drum']],['CO','Drum cord',['shaft_cord']],
 ['LP','Lock pin',['shaft_lock_down','shaft_lock_up']],['LU','Lock-pin plate, gear up',['plate_lock_up']]];
const nmSpot=m=>{if(m.userData.spot)return m.userData.spot;const g=m.geometry,a=g.attributes.position,b=new THREE.Box3(),l=new THREE.Box3(),v=new THREE.Vector3();let mid=false;   // where its line points: its middle, or if that is a gap between two pieces, the left piece's
  for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i);b.expandByPoint(v);if(v.x>0)l.expandByPoint(v)}
  const ix=g.index;for(let i=0;i<ix.count&&!mid;i+=3){const x=[0,1,2].map(j=>a.getX(ix.getX(i+j)));mid=Math.min(...x)<=0&&Math.max(...x)>=0}
  return m.userData.spot=(!mid&&b.min.x<0&&b.max.x>0?l:b).getCenter(new THREE.Vector3())};
for(const [id,t,ns] of NM_REAR){const sel=fixSel(ns),src=sel.R.src;if(!src.length)continue;const seen=()=>src.find(m=>m.visible);
  NM.push([id,t,['wheel'],0,()=>{const m=seen()||src[0];return nmSpot(m).clone().applyMatrix4(m.matrix)},sel,seen])}
const nmVis=n=>n[2].some(k=>rodOn[k])&&(!n[6]||!!n[6]()),nmShown=id=>nmVis(NM.find(n=>n[0]===id));
// which rod or pivot a model part belongs to; on a rod, near a pivot (its eye) means the pivot
const NM_ENDS={crank:['A','H'],oleo_cap:['H','J1'],oleo_tube:['H','J1'],oleo_foot:['H','J1'],oleo_piston:['H','J1'],y4_aft:['D4','J1','J2'],y4_fore:['D4','J1','J2'],y3_aft:['D3','J3'],y3_fore:['D3','J3'],bracket:['J2','J3']},
 NM_ROD={A_H:'AH',H_J1:'OL',D4_J1:'D4J1',D4_J2:'D4J2',J1_J2:'J1J2',D3_J3:'LT',J2_J3:'KN'},NM_PIN={pin_H:'H',pin_A:'A',pin_P:'J1',pin_J2:'J2',pin_Q:'J3',pin_D4:'D4',pin_D3:'D3',shaft_D3:'D3',shaft_A:'SH',plate_shaft:'SP',shaft_washer:'WS',gear:'GR',drum:'DR',shaft_cord:'CO',shaft_lock_down:'LP',shaft_lock_up:'LP',plate_lock_up:'LU',wheel:'WH',rim:'HB',darm:'SA',rod:'SR',pin_Cp:'SC',pin_G:'SG',rung_1:'RG',rung_2:'RG',gusset:'GS',flap:'FL'};
function nmBase(o){const m=/^([RLFS])\.(.*)$/.exec((o&&o.userData.key)||'');if(!m)return null;const n=m[2].replace(/_(aft|fore)$/,'');let side=m[1],q=n;
  if(side==='F'||side==='S'){if(/_-1$|_L$/.test(n))side='L';else if(/_1$|_R$/.test(n))side='R';else side='R';q=n.replace(/_(-?1|L|R)$/,'')}
  if(NM_ENDS[m[2]])return{side,ends:NM_ENDS[m[2]],slides:/^oleo_(foot|piston)$/.test(m[2]),top:capSq&&m[2]==='oleo_cap'};if(NM_PIN[q]&&NM.some(x=>x[0]===NM_PIN[q]))return{side,id:NM_PIN[q]};return null}
function nmElem(o,x,y){const b=nmBase(o);if(!b)return null;
  const r=canvas.getBoundingClientRect();ndc.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);ray.setFromCamera(ndc,cam);const h=ray.intersectObject(o,false)[0];
  if(b.id==='SH'&&h){const y=h.point.clone().applyMatrix4(bodyMatrix([0,0],0,'R').invert()).y;if(Math.abs(y-rodY.crank)<1.3)return{id:'A',side:b.side}}   // the shaft's end inside the crank is pivot A
  if(b.id)return nmShown(b.id)?{id:b.id,side:b.side}:null;if(b.top)return nmShown('OT')?{id:'OT',side:b.side}:null;
  const P=D.poses[Math.round(st.k)],inv=bodyMatrix([0,0],0,b.side).invert(),xz=v=>{const q=v.clone().applyMatrix4(inv);return[q.x,q.z]};
  const at={A:()=>P.crank,D4:()=>P.yoke4,J1:()=>P.ofoot,J2:()=>P.bracket,D3:()=>P.yoke3,H:()=>xz(midOf('pin_H',b.side)),J3:()=>xz(midOf('pin_Q_aft',b.side))},E=b.ends.map(e=>[e,at[e]()]);
  if(h){const p=xz(h.point);let best=null,bd=1/0;for(const [e,c] of E){const d=Math.hypot(p[0]-c[0],p[1]-c[1]);if(d<1.25&&nmShown(e))return{id:e,side:b.side}}
    for(let i=0;i<E.length;i++)for(let j=i+1;j<E.length;j++){const [a,c]=[E[i][1],E[j][1]],dx=c[0]-a[0],dz=c[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz))),d=Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz);if(d<bd){bd=d;best=NM_ROD[E[i][0]+'_'+E[j][0]]}}
    return{id:b.slides?'OP':best,side:b.side}}
  return{id:b.slides?'OP':NM_ROD[E[0][0]+'_'+E[1][0]],side:b.side}}
function nmClear(){for(const id of nmOn)nmBtn[id].setAttribute('aria-pressed',false);nmOn.clear()}
function nmToggle(id,side='R'){const on=!(nmOn.has(id)&&(nmSide===side||nmSide==='L'));nmClear();if(on){nmOn.add(id);nmSide=side;if(sel&&!nmBase(sel))setSel(null)}nmBtn[id].setAttribute('aria-pressed',on)}   // one part at a time: selecting another replaces it
let dnXY=[0,0];addEventListener('pointerdown',e=>{dnXY=[e.clientX,e.clientY]},{capture:true});
addEventListener('click',e=>{const t=e.target;if(e.detail&&Math.hypot(e.clientX-dnXY[0],e.clientY-dnXY[1])>4)return;   // the end of a drag, such as selecting text to copy, is not a click
 if(t.closest&&!t.closest('#view,#partview,button,a,input,select,label,textarea,summary')){nmClear();setSel(null)}});   // a click on an empty part of the page
function nmClick(o,e){const h=nmElem(o,e.clientX,e.clientY);if(h)nmToggle(h.id,h.side);else nmClear()}   // any other part, or empty space: nothing labelled stays selected
$('view').addEventListener('pointermove',e=>{nmXY[0]=e.clientX;nmXY[1]=e.clientY},{capture:true});
for(const [id,t,,rod] of NM){const b=document.createElement('button');b.type='button';b.className='rodlbl'+(rod?' rod':'');b.textContent=t;b.title='Select or unselect this part';b.dataset.nm=id;b.setAttribute('aria-pressed','false');b.hidden=true;
  b.addEventListener('pointerdown',e=>{if(e.button===0)nmToggle(id)});b.addEventListener('click',e=>{if(e.detail===0)nmToggle(id)});   // on press, so a label can be caught while the gear is moving; click with detail 0 is the keyboard
  b.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')nmLbl=id});b.addEventListener('pointerleave',()=>{if(nmLbl===id)nmLbl=null});b.addEventListener('focus',()=>{if(b.matches(':focus-visible'))nmLbl=id});b.addEventListener('blur',()=>{if(nmLbl===id)nmLbl=null});
  $('view').appendChild(b);nmBtn[id]=b}
function drawNames(){requestAnimationFrame(drawNames);let h='';const P=D.poses[Math.round(st.k)],c=rodCentres(P).filter(r=>r[1]!=='L'),L=[];
  if(nmLbl&&nmBtn[nmLbl].hidden)nmLbl=null;
  nmHov=nmLbl||nmRow?{id:nmLbl||nmRow,side:'R'}:hov&&modelOn&&!drag?nmElem(hov,nmXY[0],nmXY[1]):null;
  const vw=$('view'),W=vw.clientWidth,H=vw.clientHeight,px=v=>{const q=v.clone().project(cam);return[(q.x+1)/2*W,(1-q.y)/2*H]};
  for(const n of NM){const [id,,,rod,pos,sel]=n,show=nmVis(n);
    for(const s of ['R','L']){const hv=!!nmHov&&nmHov.id===id&&(s==='R'||nmHov.side==='L'),on=nmOn.has(id)&&(s==='R'||nmSide==='L'),v=show&&(on||hv);   // a right-leg part ('L') lights up with its left twin; a left-leg part lights up alone
     for(const m of sel[s].ms){m.visible=v;m.material=on?(hv?selHovMat:selMat):nmHovMat}if(v)sel[s].put(P,s)}
    nmBtn[id].classList.toggle('hov',!!nmHov&&nmHov.id===id);if(plRow[id])plRow[id].classList.toggle('hov',!!nmHov&&nmHov.id===id);
    if(rodNames&&modelOn&&show){const v=pos(P,c),p=px(v);if(p[0]>-8&&p[0]<W+8&&p[1]>-8&&p[1]<H+8)L.push({id,rod,v,p})}}   // parts out of the window need no label
  const shown=new Set(L.map(l=>l.id));for(const id in nmBtn)if(nmBtn[id].hidden===shown.has(id))nmBtn[id].hidden=!shown.has(id);
  if(L.length){const GAP=Math.min(20,(H-40)/L.length);
    for(const l of L){const b=nmBtn[l.id];l.w=b._w||(b._w=b.offsetWidth)}
    L.sort((a,b)=>a.p[1]-b.p[1]);
    const wv=new THREE.Vector3(0,Math.max(...D.wheel.profile.map(p=>p[1]))/2,0).applyMatrix4(byName['R.wheel'].matrix),r=new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld,0).multiplyScalar(11);
    const wr=wv.clone();wr.x=-wr.x;const flip=px(wv)[0]<px(wr)[0]-20,X=[px(wv.clone().addScaledVector(r,flip?-1:1))[0],...L.map(l=>l.p[0])];   // seen from behind, the model's left leg is on the left of the screen, and so are its labels
    const x0=flip?Math.min(...X)-26:Math.max(...X)+26;for(const l of L)l.x=Math.round(Math.max(8,Math.min(flip?x0-l.w:x0,W-l.w-8)));   // beside the wheel; when zoomed in, against the window's right edge
    L.forEach((l,i)=>l.y=i?Math.max(l.p[1],L[i-1].y+GAP):l.p[1]);                          // spread down, then centre the column on the parts
    let s=L.reduce((a,l)=>a+l.y-l.p[1],0)/L.length;s=Math.max(s,L[L.length-1].y-(H-34));for(const l of L)l.y-=s;
    L.forEach((l,i)=>l.y=Math.max(l.y,14+i*GAP));for(let i=L.length-1,lim=H-14;i>=0;i--,lim-=GAP)L[i].y=Math.min(L[i].y,lim);   // keep every label inside the window
    for(const l of L){const hv=!!nmHov&&nmHov.id===l.id,on=nmOn.has(l.id),col=on||hv?'#ff9a1f':l.rod?'#7dff5a':'#ffffff',a=[l.p[0].toFixed(1),l.p[1].toFixed(1)],y=l.y.toFixed(1),x=l.x+(flip?l.w:0),bx=l.x,b=nmBtn[l.id],tf=`translate(${bx}px,${(l.y-9).toFixed(1)}px)`;
      if(b._t!==tf)b.style.transform=b._t=tf;
      h+=`<path d="M${a[0]} ${a[1]}L${x} ${y}" stroke="#06203f" stroke-width="${on||hv?4:3}" opacity=".6"/><path d="M${a[0]} ${a[1]}L${x} ${y}" stroke="${col}" stroke-width="${on||hv?2.2:1.2}"/>`+(l.rod?'':`<circle cx="${a[0]}" cy="${a[1]}" r="3.5" fill="#fff" stroke="#06203f" stroke-width="1.5"/>`)}}
  if(nmSvg.dataset.h!==h){nmSvg.innerHTML=h;nmSvg.dataset.h=h}}
$('rodnm').addEventListener('click',()=>{rodNames=!rodNames;$('rodnm').setAttribute('aria-pressed',rodNames)});
requestAnimationFrame(drawNames);
// ---- wheel-well edge: red where a rod or joint cuts into it now, dark red where one does somewhere in the swing (docs/well-hits.js, made by cad/well_hits.py)
const WH=(window.WELL_HITS||{})[GEAR.id];let hitOn=true;const hitNow=[],hitAll=[],hitCache={};
const hitTube=(run,r,col,side)=>{const n=WH.edge.length,pts=[];for(let i=run[0]-1;i<=run[1]+1;i++){const e=WH.edge[(i+n)%n];pts.push(new THREE.Vector3(side*e[0],e[2],e[1]))}
  const m=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),Math.max(8,pts.length*2),r,8,false),new THREE.MeshBasicMaterial({color:col,depthTest:false,transparent:true}));m.renderOrder=r>0.5?9:8;m.raycast=()=>{};scene.add(m);return m};
if(WH){const on=new Set();for(const [runs] of WH.hits)for(const [a,b] of runs)for(let i=a;i<=b;i++)on.add(i);
  const s=[...on].sort((a,b)=>a-b);let a=s[0];s.forEach((v,i)=>{if(s[i+1]!==v+1){for(const sd of [1,-1])hitAll.push(hitTube([a,v],0.45,0x9c1420,sd));a=s[i+1]}});
  if(!(D.fus.well_edges||[]).length){const g=new THREE.BufferGeometry().setFromPoints(rimCut([...WH.edge,WH.edge[0]]).map(e=>new THREE.Vector3(e[0],e[2],e[1])));   // this page has no outline of its own
    for(const sd of [1,-1]){const l=new THREE.Line(g,new THREE.LineBasicMaterial({color:0x8a6d00}));l.scale.x=sd;l.raycast=()=>{};scene.add(l);hitAll.push(l)}}}
function drawHits(k){if(!WH){$('wellhit').textContent=hitOn?'Wheel-well contact has not been worked out for this file (cad/well_hits.py does it)':'';return}for(const m of hitNow)m.visible=false;hitNow.length=0;const [runs,names]=WH.hits[k];
  if(hitOn){if(!hitCache[k])hitCache[k]=runs.flatMap(r=>[1,-1].map(sd=>hitTube(r,0.65,0xff1f2d,sd)));for(const m of hitCache[k]){m.visible=true;hitNow.push(m)}}
  for(const m of hitAll)m.visible=hitOn;
  const el=$('wellhit');el.textContent=!hitOn?'':names.length?'Touching the wheel-well edge now: '+names.join(', '):'Nothing is touching the wheel-well edge at this position';el.style.color=hitOn&&names.length?'#e5202e':''}
$('wellct').addEventListener('click',()=>{hitOn=!hitOn;$('wellct').setAttribute('aria-pressed',hitOn);update()});
$('rodctr').addEventListener('click',()=>{rodCtr=!rodCtr;$('rodctr').setAttribute('aria-pressed',rodCtr);update()});
const camState=()=>({p:cam.position.clone(),t:ctl.target.clone(),z:cam.zoom});
function setFit(on){fitOn=on;$('fitmodel').setAttribute('aria-pressed',on)}
function fitModel(){
  if(cam!==ocam)return;st.orbitPart=false;
  scene.updateMatrixWorld(true);cam.updateMatrixWorld(true);
  const R=new THREE.Vector3(),U=new THREE.Vector3(),F=new THREE.Vector3(),v=new THREE.Vector3(),M=new THREE.Matrix4();cam.matrixWorld.extractBasis(R,U,F);
  let x0=1/0,x1=-1/0,y0=1/0,y1=-1/0,d0=1/0,d1=-1/0;
  const add=(g,m)=>{const a=g.attributes.position;if(!a)return;for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(m);const x=v.dot(R),y=v.dot(U),d=v.dot(F);
    if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(d<d0)d0=d;if(d>d1)d1=d}};
  for(const k of [0,D.NL,Math.round((D.NL+D.N)/2),D.N])for(const m of bodies){const t=D.poses[k][m.userData.body];M.copy(scene.matrixWorld).multiply(bodyMatrix([t[0],t[1]],t[2],m.userData.side));if(m.userData.local)M.multiply(m.userData.local);add(m.geometry,M)}
  for(const m of Object.values(byName))if(m.visible&&!m.userData.body)add(m.geometry,m.matrixWorld);
  if(kitGrp.visible)kitGrp.traverseVisible(o=>{if(o.geometry)add(o.geometry,o.matrixWorld)});
  if(!(x1>x0&&y1>y0))return;
  const c=new THREE.Vector3().addScaledVector(R,(x0+x1)/2).addScaledVector(U,(y0+y1)/2).addScaledVector(F,(d0+d1)/2),off=cam.position.clone().sub(ctl.target),pad=1.06;
  ctl.target.copy(c);cam.position.copy(c).add(off);
  cam.zoom=Math.min((cam.right-cam.left)/((x1-x0)*pad),(cam.top-cam.bottom)/((y1-y0)*pad));cam.updateProjectionMatrix();ctl.update();
}
$('fitmodel').addEventListener('click',()=>{if(cam!==ocam)return;
  if(!fitOn){fitPrev=camState();setFit(true);fitModel()}
  else{setFit(false);if(fitPrev){const off=cam.position.clone().sub(ctl.target);ctl.target.copy(fitPrev.t);cam.position.copy(fitPrev.t).add(off);cam.zoom=fitPrev.z;cam.updateProjectionMatrix();ctl.update()}}});   // off: back to the zoom and centre from before, keeping the current angle
{let s0=null;const dir=()=>cam.position.clone().sub(ctl.target).normalize();
 ctl.addEventListener('start',()=>{s0=fitOn?{d:dir(),...camState()}:null});
 ctl.addEventListener('end',()=>{if(!s0||!fitOn)return;if(dir().distanceTo(s0.d)>1e-4)fitModel();else if(cam.zoom!==s0.z||ctl.target.distanceTo(s0.t)>1e-4)setFit(false);s0=null})}   // turned: fit again; zoomed or panned by hand: leave it as the person set it
for(const id of ['kiton','gearon','well','plates','keel'])$(id).addEventListener('click',()=>{if(fitOn)requestAnimationFrame(fitModel)});
// fit the whole assembly (both wheels, ground to backplane) whatever the panel's shape
function resize(){const el=$('view'),w=el.clientWidth,h=el.clientHeight;renderer.setSize(w,h,false);paper(w,h);const a=w/h,half=Math.max(FIT_H,FIT_W/a);pcam.aspect=a;pcam.updateProjectionMatrix();if(cam===pcam)requestAnimationFrame(()=>fitPhoto());
  ocam.left=-half*a;ocam.right=half*a;ocam.top=half;ocam.bottom=-half;ocam.updateProjectionMatrix();if(fitOn)fitModel()}
function update(){
  const k=Math.round(st.k),P=D.poses[k],r=D.sweep[k];
  for(const m of bodies){const t=P[m.userData.body];m.matrix.copy(bodyMatrix([t[0],t[1]],t[2],m.userData.side));if(m.userData.local)m.matrix.multiply(m.userData.local);m.material=m.userData.base}
  drawRods(P);drawHits(k);
  for(const m of spins){const [x,z,sg]=m.userData.spin,a=-sg*P.crank_deg*Math.PI/180;m.matrix.copy(S).multiply(TILT).multiply(new THREE.Matrix4().makeTranslation(x,0,z)).multiply(new THREE.Matrix4().makeRotationY(a))}
  for(const n in byName)if(!byName[n].userData.body)byName[n].material=byName[n].userData.base;
  if(st.hl){for(const n of [r.a,r.b]){if(byName[n]&&!n.startsWith('F.'))byName[n].material=HL}}   // plates stay translucent
  for(const p of plates)p.visible=p===byName['F.keel_e7']?st.keel:st.plates;
  for(const m of locks)m.visible=k>=m.userData.vis[0]&&k<=m.userData.vis[1];
  $('pos').value=k;
  for(const [id,kk] of Object.entries(KEYS()))if(id!=='posA')$(id).classList.toggle('at',k===kk);
  for(const d of update.hits||[])d.classList.toggle('at',k===d._k);
  {const d=$('posA');d.classList.toggle('at',k===D.NL);                       // lit while the gear sits at A
   if(update.pk!==undefined&&(update.pk-D.NL)*(k-D.NL)<0){d.classList.remove('flash');void d.offsetWidth;d.classList.add('flash')}   // flash when the gear passes A
   if(update.pk!==undefined&&k!==update.pk)update.dir=Math.sign(k-update.pk);  // +1 toward gear-up (takeoff), -1 toward the ground (landing)
   update.pk=k}
  const pct=Math.round(P.load*100);
  if(k===0)$('posv').textContent='the gear is fully extended, the gear carries the full weight, the oleo is fully compressed';
  else if(k<D.NL)$('posv').textContent=(update.dir<0?'oleo compressing as the gear takes on more weight':'oleo expanding as the gear takes on less weight')+` (${pct}% of the weight)`;
  else if(k===D.NL)$('posv').textContent=update.dir<0?'the gear is touching the ground, the oleo starts to compress':'the gear carries no weight, the oleo is fully extended';
  else{const pct=Math.round((k-D.NL)/(D.N-D.NL)*100);$('posv').textContent=pct===0?'the gear carries no weight, the oleo is fully extended':k===D.N?'the gear is fully retracted into the fuselage':(update.dir<0?'extending '+(100-pct):'retracting '+pct)+'%'}
  $('posv').textContent=(k===0?'on ground':k<=D.NL?'taking off/landing':'in flight')+': '+$('posv').textContent;   // phase prefix
  if(WH&&WH.hits[k][1].length){const w=document.createElement('b');w.className='poswarn';w.textContent=' ⚠ Warning: gear is intersecting the wheel well';w.title=WH.hits[k][1].join(', ');$('posv').append(w)}   // shown whether or not Well contact is on
  // Ground only while the tires touch it: from full weight (k = 0, oleo fully compressed) to touchdown / liftoff
  // (k = NL, oleo fully extended, tires just touching). It sits under the tires at every step in between.
  // and for 10% of the whole sequence beyond A (just after liftoff / just before touchdown), falling away and fading.
  const AIR=Math.round(0.1*D.N), kf=k, onG=kf<=D.NL+AIR+1e-6; ground.visible=onG&&!(bgOn&&curPhoto>=0);gline.visible=onG;   // the photo brings its own ground
  if(onG){const G=D.ground_k,n=G.length,gk=x=>{const i=Math.min(Math.floor(x),n-2),f=x-i;return G[i]+(G[i+1]-G[i])*f};   // interpolated; extrapolated past n-1 up to NL
    if(kf<=D.NL){ground.position.y=gline.position.y=gk(kf);ground.material.opacity=0.3;gline.material.opacity=1}
    else{const u=(kf-D.NL)/AIR;ground.position.y=gline.position.y=gk(D.NL)-5*u*u;ground.material.opacity=0.3*(1-0.7*u);gline.material.opacity=1-0.7*u}}
  for(const g of wells)g.visible=st.well||(hitOn&&!!g.userData.wellEdge);   // the outline also shows with Well contact
$('well').setAttribute('aria-pressed',st.well);
  PHOTO.visible=st.photo;$('photo').setAttribute('aria-pressed',st.photo);
  $('play').setAttribute('aria-pressed',st.play);$('pause').setAttribute('aria-pressed',!st.play);   // linked: exactly one is selected
  $('plates').setAttribute('aria-pressed',st.plates);$('keel').setAttribute('aria-pressed',st.keel);
}
function spdLabel(){$('spdv').textContent=`${Math.round(st.speed*100)}% · ${(FULL_MS/1000/st.speed).toFixed(1)} s`}
$('spd').addEventListener('input',e=>{st.speed=+e.target.value/100;spdLabel()});spdLabel();
// ---- drag a wheel (or any moving part) to move the gear; drag elsewhere orbits
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),view=$('view'),canvas=$('cv');
const wheels=['R.wheel','L.wheel'].map(n=>byName[n]);
const grabbable=bodies;   // every moving part can be grabbed
const wc=new THREE.Vector3(0,Math.max(...D.wheel.profile.map(p=>p[1]))/2,0).applyMatrix4(WLOC); // tire centre, bracket frame (cad coords)
function wheelScreen(k,side){const t=D.poses[Math.max(0,Math.min(D.N,k))].bracket;const p=wc.clone().applyMatrix4(bodyMatrix([t[0],t[1]],t[2],side)).project(cam);
  const r=canvas.getBoundingClientRect();return [(p.x+1)/2*r.width,(1-p.y)/2*r.height]}
// ---- Ctrl held: the mouse moves only the camera. Dragging orbits even over a part (with Shift: translates), scrolling zooms, and nothing is
// highlighted, selected, unselected or moved
let camOnly=false;
function setCamOnly(on){if(on===camOnly)return;camOnly=on;view.classList.toggle('camonly',on);if(on){hoverTire(null);setHover(null);nmLbl=null;downAt=null}}
addEventListener('keydown',e=>{if(e.key==='Control')setCamOnly(true)});addEventListener('keyup',e=>{if(e.key==='Control')setCamOnly(false)});addEventListener('blur',()=>setCamOnly(false));
for(const t of ['pointermove','pointerdown'])addEventListener(t,e=>{if(!drag&&!(t==='pointermove'&&e.buttons))setCamOnly(e.ctrlKey);
  if(t==='pointerdown'&&camOnly&&view.contains(e.target)){Object.defineProperty(e,'ctrlKey',{value:false});if(e.button===2)Object.defineProperty(e,'button',{value:0})}},{capture:true});   // the orbit controls take Ctrl + drag as translate, and some Mac browsers send Ctrl + click as the right button
view.addEventListener('contextmenu',e=>{if(e.ctrlKey||camOnly)e.preventDefault()});   // Ctrl + click on a Mac
function pick(e){if(!modelOn||camOnly)return null;const r=canvas.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ndc,cam);
  const h=ray.intersectObjects(grabbable.filter(o=>o.visible),false)[0];return h?h.object:null}
let drag=null, hovered=null;
function hoverTire(side){if(drag)return;if(side===hovered)return;hovered=side;for(const w of wheels)w.userData.outline.visible=(w.userData.side===side)}
view.addEventListener('pointerleave',()=>{if(!drag){hoverTire(null);setHover(null);view.style.cursor=''}});
// ---- hover any part: glow it, name it, and light up its entry in the colour key
for(const [k,m] of Object.entries(byName)){m.userData.key=k}
const KIND_OF=m=>m.userData.kind||(m.material===tireMat||m.userData.base===tireMat?'wheel':Object.keys(mats).find(k=>mats[k]===m.userData.base));
const LEG={part:'printed resin',crank:'driver rod',white:'wheel rims',metal:'aluminum tube',brass:'brass sheave',styrene:'styrene plates',lock:'lock pins',hinge:'hinge pin H',wheel:'tire',chrome:'sliding',fuselage:'round fuselage',well:'wheel well',plate:'backplane'};
const legSpans=[...document.querySelectorAll('.legend span')];
const legFor=kind=>{const t=LEG[kind];return t?legSpans.find(sp=>sp.textContent.startsWith(t)):null};
function frontBack(m){if(!m)return'';if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();   // body frames turn about cad y only, so the part's cad y says front or back at any pose
  const cy=m.geometry.boundingBox.getCenter(new THREE.Vector3()).y, fz=new THREE.Vector3(0,1,0).transformDirection(S).z;return cy*fz>=0?'front':'back'}
// the CAD's 'right' leg (+x) is the model's own left, so names swap sides: left and right are the model's, as if it were a person facing you
function partName(key,m){return cadName(key,m).replace(/\b(left|right)\b/g,s=>s==='left'?'right':'left')}
function cadName(key,m){if(!key)return'';const [side,n0]=key.split('.');const paired=/_(aft|fore)$/.test(n0);
  const n=n0;const L={R:'right ',L:'left ',F:'',S:''}[side]||'';
  let t=D.labels[n];
  if(!t){if(n==='rim')t='wheel rim';else if(n==='fuselage')t='round fuselage';else if(/^well_/.test(n))t=(n.endsWith('R')?'right':'left')+' wheel well';
    else if(/^shaft_A_/.test(n))t=(/-|_L$/.test(n)?'left':'right')+' sheave shaft A';
    else{const m=n.match(/^pin_([A-Za-z0-9]+?)(?:_(aft|fore|R|L))?$/);t=m?`pin ${m[1]}${m[2]&&!/aft|fore/.test(m[2])?' ('+({R:'right',L:'left'}[m[2]])+')':''}`:n.replace(/_/g,' ')}}
  if(paired){t=t.replace(/\s*\((aft|fore)\)/,'').replace(/\s*\((?:aft|fore)\)$/,'');t=t.replace(/ \((?:right|left)\)$/,m2=>m2);t+=` (${frontBack(m||byName[key])})`}
  return (/^(right|left) /.test(t)?'':L)+t}
const hovMats=new Map();
function hovMat(b){if(!hovMats.has(b)){const m=b.clone();if(m.emissive){m.emissive=new THREE.Color(0xffa000);m.emissiveIntensity=0.55}if(m.transparent)m.opacity=Math.min(1,m.opacity+0.35);hovMats.set(b,m)}return hovMats.get(b)}
let hov=null;
const SHELL=['F.fuselage','F.well_R','F.well_L'];
const THIN=o=>/pin|shaft|axle|piston|oleo_tube/.test(o.userData.key||'');
function firstHit(x,y){const r=canvas.getBoundingClientRect();ndc.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);ray.setFromCamera(ndc,cam);
  const all=[...new Set([...bodies,...Object.values(byName)])].filter(o=>o.visible);
  const hits=ray.intersectObjects(all,false).filter(h=>!SHELL.includes(h.object.userData.key));
  const solid=hits.find(h=>!h.object.material.transparent)||hits[0];   // click through the see-through plates and webs to what is behind
  return solid?solid.object:null}
function pickAny(e){if(!modelOn||camOnly)return null;                                                    // a part under the cursor; thin pins and shafts snap from 2.5 px over another part, 6 px over empty space
  const c=firstHit(e.clientX,e.clientY);if(c&&THIN(c))return c;
  for(const rr of (c?[2.5]:[3,6]))for(let i=0;i<8;i++){const a=i*Math.PI/4,o=firstHit(e.clientX+rr*Math.cos(a),e.clientY+rr*Math.sin(a));if(o&&THIN(o))return o}
  if(c)return c;
  const r=canvas.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ndc,cam);
  const h=ray.intersectObjects([...new Set([...bodies,...Object.values(byName)])].filter(o=>o.visible),false);return h.length?h[0].object:null}
function setHover(o){hov=o}                                   // hover only glows the part; its name shows after a click
let sel=null;
function setSel(o){sel=o;for(const sp of legSpans)sp.classList.remove('on');
  const el=$('hovline');if(!o){el.textContent='Click any part to see its name.';return}
  const sp=/oleo_tube/.test(o.userData.key)?legSpans.find(x=>x.textContent.startsWith('oleo:')):legFor(KIND_OF(o));if(sp)sp.classList.add('on');
  el.innerHTML='';const b=document.createElement('b');b.textContent=partName(o.userData.key,o);el.append(b);
  if(sp){el.append(' · ',sp.textContent)}}
view.addEventListener('pointerdown',e=>{if(e.target.closest&&e.target.closest('.pp-ov.pp-placing,.pp-mk,#lmov circle,.rodlbl'))return;   // placing or dragging a match point: the photo overlay has it
  const o=pick(e);if(!o)return;            // empty space: let the orbit controls have it
  e.stopPropagation();e.preventDefault();ctl.enabled=false;st.play=false;view.setPointerCapture(e.pointerId);
  drag={side:o.userData.side==='F'?'R':o.userData.side,x:e.clientX,y:e.clientY};for(const w of wheels)w.userData.outline.visible=(w.userData.side===drag.side);view.style.cursor='grabbing';update()},{capture:true});
view.addEventListener('pointermove',e=>{
  if(!drag){const o=pick(e);view.style.cursor=o?'grab':'';setHover(pickAny(e));hoverTire(o&&o===byName[o.userData.side+'.wheel']?o.userData.side:null);return}
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;
  const k=Math.round(st.k),gnd=k<D.NL+2;                   // on the ground the oleo first extends (wheel drops a little), so follow the retraction direction there
  const a=gnd?wheelScreen(0,drag.side):wheelScreen(k-1,drag.side),b=gnd?wheelScreen(D.NL+12,drag.side):wheelScreen(k+1,drag.side);
  let tx=(b[0]-a[0])/2,ty=(b[1]-a[1])/2;const L=Math.hypot(tx,ty);
  if(L<1e-6){tx=0;ty=-1}else{tx/=L;ty/=L}                  // unit tangent of the wheel's path on screen (straight up if it doesn't move)
  const step=gnd?6:Math.max(L,6);                                 // px of drag per pose step: at least 6 px, so the short oleo stroke on the ground is easy to drag through
  st.k=Math.max(0,Math.min(D.N,st.k+Math.max(-4,Math.min(4,(dx*tx+dy*ty)/step))))
  update()},{capture:true});
function endDrag(e){if(!drag)return;drag=null;hovered=null;for(const w of wheels)w.userData.outline.visible=false;ctl.enabled=true;view.style.cursor='';try{view.releasePointerCapture(e.pointerId)}catch(_){}}
let downAt=null;
view.addEventListener('pointerdown',e=>{downAt=camOnly?null:[e.clientX,e.clientY]},{capture:true});
view.addEventListener('pointerup',e=>{if(e.target.closest&&e.target.closest('#lmov circle,.pp-mk,.pp-ov.pp-placing,.rodlbl')){downAt=null;return}if(downAt&&Math.hypot(e.clientX-downAt[0],e.clientY-downAt[1])<5){const o=pickAny(e);setSel(o);nmClick(o,e)}downAt=null},{capture:true});   // a click (not a drag or orbit) names the part; empty space clears it
view.addEventListener('pointerup',endDrag,{capture:true});view.addEventListener('pointercancel',endDrag,{capture:true});
$('posA').addEventListener('click',e=>{e.preventDefault();st.play=false;st.k=D.NL;update()});   // diamond: jump to A
for(const id of ['posG','posF'])$(id).addEventListener('click',e=>{e.preventDefault();st.play=false;st.k=KEYS()[id];update()});   // the other yellow diamonds: on ground, in flight
// red: where the gear cuts into the wheel-well edge. Each stretch of the swing with contact gets a band and, at its worst position, a diamond to jump there
const hitDs=[];if(WH){const w=document.querySelector('.posw'),at=k=>`calc(9px + (100% - 18px) * ${k/D.N})`,size=k=>WH.hits[k][0].reduce((a,[i,j])=>a+j-i+1,0),pct=k=>k<=D.NL?'on the ground':'retracting '+Math.round((k-D.NL)/(D.N-D.NL)*100)+'%';let a=-1;
 for(let k=0;k<=D.N+1;k++){const on=k<=D.N&&size(k)>0;if(on&&a<0)a=k;if(!on&&a>=0){const b=k-1;let m=a;const who=new Set();for(let i=a;i<=b;i++){if(size(i)>size(m))m=i;WH.hits[i][1].forEach(n=>who.add(n))}
  const s=document.createElement('span');s.className='hitband';s.style.left=at(a);s.style.width=`calc((100% - 18px) * ${(b-a)/D.N})`;
  const d=document.createElement('button');d.type='button';d.className='diamond hit';d.style.left=at(m);d.title=d.ariaLabel='Jump to: the gear cuts into the wheel-well edge ('+(a===b?pct(a):pct(a)+' to '+pct(b).replace('retracting ',''))+'): '+[...who].join(', ');d._k=m;
  d.addEventListener('click',e=>{e.preventDefault();st.play=false;st.k=m;update()});w.append(s,d);hitDs.push(d);a=-1}}}
{const wrap=document.querySelector('.posw'),ds=[...['posG','posA','posF'].map($),...hitDs];   // a diamond lights up when the cursor comes within 16 px of it
 const near=e=>{for(const d of ds){const r=d.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;d.classList.toggle('near',Math.hypot(e.clientX-cx,(e.clientY-cy)*0.5)<16)}};
 wrap.addEventListener('pointermove',near);wrap.addEventListener('pointerleave',()=>ds.forEach(d=>d.classList.remove('near')))}
$('pos').addEventListener('input',e=>{st.play=false;let v=+e.target.value;for(const kk of Object.values(KEYS()))if(Math.abs(v-kk)<=Math.max(1,Math.round(D.N*0.025))){v=kk;break}st.k=v;update()});   // snaps to the diamonds
$('play').addEventListener('click',()=>{st.play=true;update()});$('pause').addEventListener('click',()=>{st.play=false;update()});
$('plates').addEventListener('click',()=>{st.plates=!st.plates;update()});
$('keel').addEventListener('click',()=>{st.keel=!st.keel;update()});

$('well').addEventListener('click',()=>{st.well=!st.well;update()});
$('photo').addEventListener('click',()=>{st.photo=!st.photo;update()});
for(const b of document.querySelectorAll('[data-v]'))b.addEventListener('click',()=>setView(b.dataset.v));
PHOTOS.forEach((p,i)=>{const o=document.createElement('option');o.value=i;o.textContent=p.n;$('photosel').append(o)});
$('photosel').addEventListener('change',e=>{if(e.target.value==='')setView('front');else setPhotoView(+e.target.value)});
initBgEvents();initPhotoCam();initPoints();
addEventListener('resize',resize);
{const ro=new ResizeObserver(resize);ro.observe($('view'));life.ends.push(()=>ro.disconnect())}
let dir=1,last=0,hold=0;
function loop(ts){const dt=Math.min(50,ts-(last||ts));last=ts;
  if(st.play){if(hold>0)hold-=dt;else{st.k+=dir*dt*(D.N/FULL_MS)*st.speed;if(st.k>=D.N){st.k=D.N;dir=-1;hold=900}if(st.k<=0){st.k=0;dir=1;hold=2200}}update()}
  ctl.update();
  const glow=[...new Set([nmLbl?null:hov,sel].filter(o=>o&&!nmBase(o)))],hm=glow.map(o=>o.material);glow.forEach(o=>o.material=hovMat(o.material));   // hover and selection glow, this frame only
  alignBg();scene.visible=modelOn;renderer.render(scene,cam);try{drawLM();updUndoUI()}catch(e){console.error(e)}glow.forEach((o,i)=>o.material=hm[i]);requestAnimationFrame(loop)}
for(const e of document.querySelectorAll('[data-needs]'))e.hidden=!Object.values(D.fixed).some(p=>p.kind===e.dataset.needs);
update.hits=hitDs;$('pos').max=D.N;
for(const [id,kk] of Object.entries(KEYS()))$(id).style.left=`calc(9px + (100% - 18px) * ${kk/D.N})`;   /* thumb ~18 px wide */
resize();setView('front');update();requestAnimationFrame(loop);

// ---- the selected part on its own, below the legend: in 3D, with its label, material and size. Empty when nothing is selected
{const cv=$('pvcv'),tag=$('pvtag'),info=$('pvinfo'),INFO=GEAR.parts||{};let R2=null,sc=null,c2=null,o2=null,grp=null,shownKey='',dirty=false,live=null,rad=1;
 const SW=S.clone(),in3=v=>v.toFixed(3),n2=v=>String(+v.toFixed(2)),mm=v=>n2(v)+' mm ('+in3(v/25.4)+' in)',mms=a=>a.map(n2).join(' × ')+' mm ('+a.map(v=>in3(v/25.4)).join(' × ')+' in)';
 const LONG={AH:'crank',D4J1:['yoke4','ofoot'],D4J2:['yoke4','bracket'],J1J2:['ofoot','bracket'],LT:1,KN:1,SR:0},ROUND=new Set(['H','D4','J1','J2','J3','D3','SH','WS','GR','DR','HB','WH','SC','SG','axleY']);
 const box=m=>{const g=m.geometry;if(!g.boundingBox)g.computeBoundingBox();return g.boundingBox.getSize(new THREE.Vector3())},gap=(P,a,b)=>Math.hypot(P[a][0]-P[b][0],P[a][1]-P[b][1]);
 const PIECES={A:['F.shaft_A_1','R.pin_A'],AH:['R.crank'],H:['R.pin_H'],OL:capSq?['R.oleo_tube']:['R.oleo_tube','R.oleo_cap'],OT:['R.oleo_cap'],OP:['R.oleo_piston','R.oleo_foot'],D4J1:['R.y4_aft','R.y4_fore'],D4J2:['R.y4_aft','R.y4_fore'],J1J2:['R.y4_aft','R.y4_fore'],D4:['R.pin_D4_aft','R.pin_D4_fore'],J1:['R.pin_P'],J2:['R.pin_J2'],KN:['R.bracket'],
  J3:['R.pin_Q_aft','R.pin_Q_fore'],LT:['R.y3_aft','R.y3_fore'],D3:byName['R.pin_D3_aft']?['R.pin_D3_aft','R.pin_D3_fore']:['S.shaft_D3_R'],HB:['R.rim'],WH:['R.wheel','R.rim'],SA:['S.darm'],SC:['S.pin_Cp'],SR:['S.rod'],SG:['S.pin_G'],RG:['R.rung_1','R.rung_2'],GS:['R.gusset_aft','R.gusset_fore'],FL:['R.flap']};
 function pieces(id){const n=NM.find(x=>x[0]===id);return n[6]?n[5].R.src.filter(m=>m.visible||id!=='LP').slice(0,1):PIECES[id].map(k=>byName[k]).filter(Boolean)}
 function sizes(id,ms){const P=D.poses,b=box(ms[0]),out=[];                       // [name, text] rows, measured from the model itself
  if(INFO[id]&&INFO[id].size)out.push(['Size',INFO[id].size]);
  else if(id==='A')out.push(['Shaft','Ø '+mm(b.x+.01)]);
  else if(id==='OL'){const g=P.map(p=>gap(p,'oleo','ofoot'));out.push(['Cylinder','Ø '+mms([b.z,b.x])],[(squareTop?'Square top':'H')+' to J1, extended',mm(Math.max(...g))],['With the airplane’s weight on it',mm(g[0])])}
  else if(id==='OP'){const g=P.map(p=>gap(p,'oleo','ofoot'));out.push(['Piston and core','Ø '+mms([b.z,b.x])],['Slides',mm(Math.max(...g)-g[0])])}
  else if(id==='OT')out.push(...(INFO.OT&&INFO.OT.dims||[]),['Overall',mms([b.x,b.z,b.y].sort((x,y)=>y-x))]);
  else if(id==='AH')out.push([squareTop?'A to its square end':'Pivot to pivot (A to H)',mm(rodLen)],['Overall',mms([b.x,b.z,b.y])]);
  else if(Array.isArray(LONG[id])){out.push(['Pivot to pivot',mm(gap(P[0],...LONG[id]))],['Whole frame, overall',mms([b.x,b.z,b.y])])}
  else if(id==='LT'||id==='KN'){const Q=ctrOf('pin_Q_aft'),a=P[0][id==='LT'?'yoke3':'bracket'];out.push(['Pivot to pivot',mm(Math.hypot(Q[0]-a[0],Q[1]-a[1]))],['Overall',mms([b.x,b.y,b.z].sort((x,y)=>y-x))])}
  else if(id==='CO')out.push(['Length between the drums',mm(Math.hypot(b.x,b.z))]);
  else if(id==='H'&&capSq)out.push(['Pin','Ø '+mm(.99)],['Length',mm(b.y)],['End collars','Ø '+mm(b.x)]);
  else if(ROUND.has(id)){const pin=/pin|shaft_(A|D3)/.test(ms[0].userData.key)?.01:0;out.push(['Diameter',mm(b.x+pin)],[id==='WH'||id==='HB'||id==='GR'||id==='WS'||id==='DR'?'Width':'Length',mm(b.y)])}   // wires are drawn 0.01 mm thin so they never count as touching their holes
  else out.push(['Overall',mms([b.x,b.y,b.z].sort((x,y)=>y-x))]);return out}
 const squareTop=Math.abs(rodLen-(()=>{const p=D.poses[0],m=byName['R.pin_H'].geometry;if(!m.boundingBox)m.computeBoundingBox();const c=m.boundingBox.getCenter(new THREE.Vector3());return Math.hypot(c.x,c.z)})())>.05;   // the hinge H is off the drive rod's end: a square-ended knee
 function ctrOf(n){const m=byName['R.'+n].geometry;if(!m.boundingBox)m.computeBoundingBox();const c=m.boundingBox.getCenter(new THREE.Vector3()),a=D.poses[0].bracket,cs=Math.cos(a[2]),s=Math.sin(a[2]);return[cs*c.x-s*c.z+a[0],s*c.x+cs*c.z+a[1]]}
 function start(){R2=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});R2.setClearColor(0,0);R2.setPixelRatio(Math.min(devicePixelRatio,2));sc=new THREE.Scene();sc.add(new THREE.HemisphereLight(0xffffff,0x56657a,.8));const l=new THREE.DirectionalLight(0xffffff,.8);l.position.set(3,6,8);sc.add(l);
  c2=new THREE.OrthographicCamera(-1,1,1,-1,-500,500);o2=new THREE.OrbitControls(c2,cv);o2.enableDamping=true;o2.minZoom=.4;o2.maxZoom=12;o2.addEventListener('change',()=>dirty=true);fit2();
  life.ends.push(()=>{o2.dispose();R2.dispose();R2.forceContextLoss()})}
 function fit2(){if(!R2)return;const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;R2.setSize(w,h,false);const a=w/h,k=rad*1.12/Math.min(1,a);c2.left=-k*a;c2.right=k*a;c2.top=k;c2.bottom=-k;c2.updateProjectionMatrix();dirty=true}
 {const ro=new ResizeObserver(fit2);ro.observe(cv);life.ends.push(()=>ro.disconnect())}
 const tone=(m,on)=>{const c=(m.userData.base&&m.userData.base.color||new THREE.Color(0x9cc8ff)).clone();return m.userData.key&&/\.wheel$/.test(m.userData.key)?new THREE.MeshLambertMaterial({color:0x2b5f9c,side:THREE.DoubleSide}):new THREE.MeshLambertMaterial({color:on?0xff8a00:c,side:THREE.DoubleSide,transparent:on===false,opacity:on===false?.45:1})};
 function place(){if(!live)return;const inv=live.src[0].matrix.clone().invert();live.src.forEach((m,i)=>live.out[i].matrix.copy(SW).multiply(inv).multiply(m.matrix))}   // laid out along the first piece's own axes, so it keeps still while the gear moves
 function show(id,ms,label,rows){if(!R2)start();if(grp)drop();grp=new THREE.Group();live={src:ms,out:[]};const bar=Array.isArray(LONG[id])?LONG[id]:null;
  for(const m of ms){const x=new THREE.Mesh(m.geometry,tone(m,bar?false:undefined));x.matrixAutoUpdate=false;const e=new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry,28),new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.7}));x.add(e);grp.add(x);live.out.push(x)}
  place();
  if(bar)NM.find(n=>n[0]===id)[5].R.ms.forEach(m=>{NM.find(n=>n[0]===id)[5].R.put(D.poses[Math.round(st.k)],'R');const x=new THREE.Mesh(m.geometry,new THREE.MeshLambertMaterial({color:0xff8a00}));x.matrixAutoUpdate=false;x.matrix.copy(SW).multiply(ms[0].matrix.clone().invert()).multiply(m.matrix);x.userData.own=true;grp.add(x)});
  sc.add(grp);grp.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(grp),c=bb.getCenter(new THREE.Vector3());rad=Math.max(.8,bb.getSize(new THREE.Vector3()).length()/2);
  o2.target.copy(c);c2.position.copy(c).add(new THREE.Vector3(.55,.5,1).multiplyScalar(100));c2.zoom=1;fit2();o2.update();dirty=true;
  tag.textContent=label;tag.hidden=false;info.textContent='';for(const [k,v] of rows){const a=document.createElement('dt'),b=document.createElement('dd');a.textContent=k;b.textContent=v;info.append(a,b)}}
 function drop(){sc.remove(grp);grp.traverse(o=>{if(o.material)o.material.dispose();if(o.isLineSegments)o.geometry.dispose()});grp=null;live=null}
 function empty(){if(grp)drop();tag.hidden=true;info.textContent='';dirty=true}
 const MAT={part:'Printed resin',crank:'Printed resin',metal:'Metal wire or tube',brass:'Brass',styrene:'Styrene sheet',lock:'Steel music wire',hinge:'Steel music wire',plate:'Plate',fairing:'Kit part',fuselage:'Kit fuselage',well:'Kit fuselage',wheel:'Kit part',white:'Kit part'};
 // ---- the parts list: every part of this design. A row selects its part, as clicking the part or its label does
 const OTHER={plate_aft:'Backplane',keel_e7:'Keel web',axle:'Wheel axle',c36:'Belly fairing (kit part C36)',truss:'Keel V-frame (fixed)'};
 const matOf=(k,m)=>(INFO[k]||{}).material||MAT[KIND_OF(m)]||'Not recorded',rowKey=k=>k.replace(/^~[RLFS]\./,'~');let rowNow=null;
 {const list=$('plist'),legs=NM.filter(n=>!n[6]),rear=NM.filter(n=>n[6]),fixed=[['F.plate_aft',1],['F.keel_e7',1],['F.truss',1],['R.axle',2],['F.c36',1]].filter(([k])=>byName[k]);
  const head=t=>{const h=document.createElement('div');h.className='plg';h.textContent=t;list.append(h)};
  const row=(key,name,mat,qty,pick)=>{const b=document.createElement('button');b.type='button';b.className='plrow';b.setAttribute('aria-pressed','false');for(const [t,x] of [['b',name],['span',mat],['i','× '+qty]]){const e=document.createElement(t);e.textContent=x;b.append(e)}b.addEventListener('click',pick);list.append(b);plRow[key]=b;return b};
  const add=n=>{const id=n[0],ms=n[6]?n[5].R.src:pieces(id),q=id==='LP'?2:n[6]?n[5].R.src.length+n[5].L.src.length:id==='A'||id==='OL'||id==='OP'||id==='WH'?2:ms.length*(id[0]==='S'?1:2),b=row(id,n[1],matOf(id,ms[0]),q,()=>nmToggle(id));
   b.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')nmRow=id});b.addEventListener('pointerleave',()=>{if(nmRow===id)nmRow=null})};
  head('Gear legs');legs.forEach(add);if(rear.length){head('Behind the backplate');rear.forEach(add)}
  head('Other parts');for(const [k,q] of fixed){const o=byName[k];row('~'+k.slice(2),OTHER[k.slice(2)],matOf(k.slice(2),o),q,()=>{const was=sel;nmClear();setSel(was===o?null:o)})}}
 // ---- Center in 3D view: turn and slide the main camera so the part is in the middle, seen from its clearest side, and make its centre the
 // point the view orbits around (st.orbitPart). When nothing is selected any more, that point goes back to the default
 function partCentre(){const id=[...nmOn][0],bb=new THREE.Box3(),add=m=>{if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();bb.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrix))};
  if(id){const h=NM.find(n=>n[0]===id)[5],s=h[nmSide].ms.length?nmSide:'R';h[s].put(D.poses[Math.round(st.k)],s);h[s].ms.forEach(add)}   // on the leg it was picked on
  else if(sel&&sel.geometry)add(sel);return bb.isEmpty()?null:bb.getCenter(new THREE.Vector3())}
 let glide=0;ctl.addEventListener('start',()=>glide++);          // taking hold of the camera stops the slide
 function clearestDir(c,now){                                  // of 37 directions: the part unhidden, seen broadside, and not far from the current angle
  const id=[...nmOn][0],pts=[],v=new THREE.Vector3(),names=id&&!NM.find(n=>n[0]===id)[6]?PIECES[id].flatMap(n=>nmSide==='L'?[n,n.replace(/^R\./,'L.').replace(/_1$/,'_-1').replace(/_R$/,'_L')]:[n]):[];
  const n=id&&NM.find(x=>x[0]===id),side=n&&n[5][nmSide].ms.length?nmSide:'R',ms=n?n[5][side].ms:[sel],own=new Set([sel,...names.map(k=>byName[k]),...(n&&n[6]?[...n[5].R.src,...n[5].L.src]:[])]);
  for(const m of ms){const a=m.geometry.attributes.position,q=Math.max(1,Math.floor(a.count/Math.ceil(10/ms.length)));for(let i=0;i<a.count;i+=q)pts.push(v.fromBufferAttribute(a,i).clone().applyMatrix4(m.matrix))}
  const others=[...new Set([...bodies,...Object.values(byName)])].filter(o=>o.visible&&!own.has(o)&&!SHELL.includes(o.userData.key)),rc=new THREE.Raycaster(),all=pts.reduce((a,q)=>a+q.distanceToSquared(c),0)||1,dirs=[now.clone()];
  for(const e of [-15,15,40])for(let a=0;a<360;a+=30){const r=e*Math.PI/180,t=a*Math.PI/180;dirs.push(new THREE.Vector3(Math.cos(r)*Math.sin(t),Math.sin(r),Math.cos(r)*Math.cos(t)))}
  let best=now,bs=-1/0;for(const d of dirs){let seen=0,wide=0;for(const q of pts){rc.set(q.clone().addScaledVector(d,.03),d);if(!rc.intersectObjects(others,false).length)seen++;const o=q.clone().sub(c),along=o.dot(d);wide+=o.lengthSq()-along*along}
   const score=1.5*seen/pts.length+.6*wide/all+.4*d.dot(now);if(score>bs+1e-6){bs=score;best=d}}
  return best}
 function glideTo(c,dir){                                      // move the orbit point to c, turning the camera to look from dir (or keeping its angle)
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,t0=ctl.target.clone(),a=new THREE.Spherical().setFromVector3(cam.position.clone().sub(t0)),b=dir?new THREE.Spherical().setFromVector3(dir.clone().multiplyScalar(a.radius)):a.clone(),n=++glide,T=calm?0:dir?600:350;let t1=null;
  const turn=((b.theta-a.theta+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
  const step=ts=>{if(n!==glide)return;if(t1===null)t1=ts;const u=T?Math.min(1,(ts-t1)/T):1,e=u*u*(3-2*u);ctl.target.lerpVectors(t0,c,e);cam.position.setFromSphericalCoords(a.radius,a.phi+(b.phi-a.phi)*e,a.theta+turn*e).add(ctl.target);if(u<1)requestAnimationFrame(step)};requestAnimationFrame(step)}
 $('pvcenter').addEventListener('click',()=>{const c=partCentre();if(!c)return;
  if(cam!==ocam){const d=cam.position.clone().sub(ctl.target).normalize();$('photosel').value='';setView('front');cam.position.copy(ctl.target).addScaledVector(d,120);ctl.update()}   // a matched photo fixes the camera, so leave it, starting from about the same angle
  if(fitOn)setFit(false);for(const b of document.querySelectorAll('[data-v]'))b.setAttribute('aria-pressed','false');
  scene.updateMatrixWorld(true);glideTo(c,clearestDir(c,cam.position.clone().sub(ctl.target).normalize()));st.orbitPart=true;
  $('view').scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})});
 function orbitHome(){if(!st.orbitPart)return;st.orbitPart=false;if(cam===ocam&&!fitOn)glideTo(new THREE.Vector3(0,CY,0))}
 function markRow(key){const b=plRow[rowKey(key)]||null;if(b===rowNow)return;if(rowNow)rowNow.setAttribute('aria-pressed','false');rowNow=b;if(!b)return;b.setAttribute('aria-pressed','true');
  const l=$('plist'),t=b.offsetTop-l.offsetTop;if(t<l.scrollTop+30)l.scrollTop=t-34;else if(t+b.offsetHeight>l.scrollTop+l.clientHeight)l.scrollTop=t+b.offsetHeight-l.clientHeight+6}   // scrolls only the list, never the page
 let lastK=-1;shownKey=null;
 function tick(){requestAnimationFrame(tick);const id=[...nmOn][0]||null,o=!id&&sel&&sel.geometry?sel:null,key=id||(o?'~'+(o.userData.key||o.name):'');
  if(key!==shownKey){shownKey=key;markRow(key);$('pvcenter').disabled=!key;if(!key)orbitHome();
   if(!key)empty();
   else{const ms=id?pieces(id):[o],k=id||(o.userData.key||'').replace(/^[RLFS]\./,''),i=INFO[k]||{},kd=KIND_OF(ms[0]),lab=id?NM.find(n=>n[0]===id)[1]:OTHER[k]||partName(o.userData.key,o)||'Part';
    if(!ms.length)empty();else show(id,ms,lab[0].toUpperCase()+lab.slice(1),[['Material',i.material||MAT[kd]||'Not recorded'],...(id?sizes(id,ms):i.size?[['Size',i.size]]:[['Overall',mms(box(o).toArray().sort((x,y)=>y-x))]]),...(i.note?[['Note',i.note]]:[])])}}
  const kk=Math.round(st.k);if(live&&live.src.length>1&&kk!==lastK){place();grp.updateMatrixWorld(true);dirty=true}lastK=kk;
  if(R2){o2.update();if(dirty){dirty=false;R2.render(sc,c2)}}}
 requestAnimationFrame(tick)}
// ---- viewer state: remembered in this browser between runs, and carried over when another gear geometry is loaded.
// localStorage 'f4fViewer' holds one readable JSON object:
//   {version, gear, gearPosition: 0 (on the ground) .. 1 (retracted), playing, speed, selected, selectedLeg: the model's left|right, photo,
//    camera: {view, position, target, up, zoom, fit, orbitPart: orbiting around the selected part}, buttons: {<button id>: true|false}}
const STATE0=viewerState();
function stateButtons(){return[...document.querySelectorAll('[data-rod]:not([hidden]),#rodctr,#rodnm,#wellct,#modelon,#well,#plates,#keel,#kiton,#gearon,#photo')]}
function stateKey(b){return b.id||'rod-'+b.dataset.rod}
function viewerState(old){const on=b=>b.getAttribute('aria-pressed')==='true',r=a=>a.map(v=>+v.toFixed(3)),v=document.querySelector('[data-v][aria-pressed=true]');
  return{version:1,gear:GEAR.id,gearPosition:+(st.k/D.N).toFixed(4),playing:st.play,speed:st.speed,selected:[...nmOn][0]||null,selectedLeg:nmOn.size?(nmSide==='R'?'left':'right'):null,photo:curPhoto>=0?PHOTOS[curPhoto].u:null,
   camera:cam===ocam?{view:v?v.dataset.v:null,position:r(cam.position.toArray()),target:r(ctl.target.toArray()),up:r(cam.up.toArray()),zoom:+cam.zoom.toFixed(4),fit:fitOn,orbitPart:!!st.orbitPart}:old&&old.camera||null,
   buttons:Object.assign({},old&&old.buttons,Object.fromEntries(stateButtons().map(b=>[stateKey(b),on(b)])))}}
function applyState(s){
  const ph=s.photo?PHOTOS.findIndex(p=>p.u===s.photo):-1;if(ph>=0){$('photosel').value=String(ph);$('photosel').dispatchEvent(new Event('change'))}
  for(const b of stateButtons()){const k=stateKey(b);if(ph>=0&&(k==='modelon'||k==='gearon'))continue;   // these belong to the photo's saved view
    if(k in(s.buttons||{})&&(b.getAttribute('aria-pressed')==='true')!==s.buttons[k])b.click()}
  const c=s.camera;if(ph<0&&c){if(c.view)setView(c.view);if(fitOn)setFit(false);cam.up.fromArray(c.up);cam.position.fromArray(c.position);ctl.target.fromArray(c.target);cam.zoom=c.zoom;cam.updateProjectionMatrix();ctl.update();
    if(!c.view)for(const b of document.querySelectorAll('[data-v]'))b.setAttribute('aria-pressed','false');if(c.fit)$('fitmodel').click();st.orbitPart=!!c.orbitPart}
  nmClear();if(s.selected&&nmBtn[s.selected])nmToggle(s.selected,s.selectedLeg==='right'?'L':'R');
  if(s.speed>=.1&&s.speed<=1){st.speed=s.speed;$('spd').value=Math.round(s.speed*100);spdLabel()}
  st.k=Math.max(0,Math.min(1,s.gearPosition||0))*D.N;st.play=!!s.playing&&!matchMedia('(prefers-reduced-motion: reduce)').matches;update()}
let stateLast=readState();
function saveState(){writeState(stateLast=viewerState(stateLast))}
if(stateLast)try{applyState(stateLast)}catch(e){console.warn('saved viewer state ignored',e);stateLast=null;applyState(STATE0)}
{const n=setInterval(saveState,1000);life.ends.unshift(()=>{clearInterval(n);saveState()})}
addEventListener('pagehide',()=>saveState());onDocument('visibilitychange',()=>{if(document.hidden)saveState()});
$('vreset').addEventListener('click',()=>{if(curPhoto>=0){$('photosel').value='';$('photosel').dispatchEvent(new Event('change'))}stateLast=null;applyState(STATE0);saveState()});
life.ends.push(()=>{if(window.ppUI&&ppUI.destroy)ppUI.destroy();window.ppUI=null;ctl.dispose();renderer.dispose();renderer.forceContextLoss()});
/*TEST*/}

// The page's frame: title, 3D view, panel and gear dropdown. It appears at once and stays up, whether or not a gear geometry is loaded.
// Loading another geometry keeps the current one on screen until the new one is ready, then swaps them between two screen updates.
// startViewer() is called by the page once the 3D library is there; drawGear() (viewer.js) draws one geometry in the frame.
// Dark theme when the system asks for it, and also when Chrome's "auto dark mode" would repaint the page: that flattens the
// selected buttons, so the page switches to its own dark colours and opts out ("only" in color-scheme).
(()=>{const h=document.documentElement,q=matchMedia('(prefers-color-scheme: dark)'),t=document.createElement('div');
 t.style.cssText='display:none;background-color:canvas;color-scheme:light';h.appendChild(t);const forced=getComputedStyle(t).backgroundColor!=='rgb(255, 255, 255)';t.remove();
 const set=()=>h.classList.toggle('dark',q.matches||forced);set();q.addEventListener('change',set)})();
const MARKUP="<main>\n  <h1 class=\"big\">CAD model of Grumman F4F-4<span>{{subtitle}}<\/span><\/h1>\n  <h2 class=\"kicker\">{{title}}<\/h2>\n  <p class=\"sub\">{{intro}}<\/p>\n  <p class=\"sub docs-link\"><a href=\"https://github.com/sbecker11/grumman-f4f-4-wildcat#3d-model-and-photo-matching\" target=\"_blank\" rel=\"noopener\">How this page works: 3D model and photo matching (project README) ↗<\/a><\/p>\n  <div class=\"grid\">\n    <div>\n      <div class=\"card\" id=\"view\"><img id=\"bgimg\" alt=\"\" hidden><div id=\"vstatus\" role=\"status\" hidden><\/div><canvas id=\"cv\" aria-label=\"3D view of both landing-gear legs\"><\/canvas><button type=\"button\" id=\"vtx\" title=\"Hide the title\" aria-label=\"Hide the title\">×<\/button><div class=\"vtitle\" aria-hidden=\"true\">CAD model of Grumman F4F-4<span>{{subtitle}}<\/span><\/div><svg id=\"lmov\" aria-hidden=\"true\"><\/svg><div id=\"vresize\" title=\"Drag to resize the view · double-click to fit it to the photo\" aria-hidden=\"true\"><\/div><div class=\"hint\">Drag a wheel to move the gear · drag elsewhere to orbit · shift + drag to translate · scroll or pinch to zoom · hold Ctrl: camera only<\/div><\/div>\n      <div class=\"ctl posrow\">\n        <span class=\"seg\" role=\"group\" aria-label=\"Animation\"><button type=\"button\" id=\"play\" aria-pressed=\"true\">Play<\/button><button type=\"button\" id=\"pause\" aria-pressed=\"false\">Pause<\/button><\/span>\n        <label class=\"slide\" for=\"pos\"><span>Gear position <span id=\"posv\" class=\"k\"><\/span><\/span><span class=\"posw\"><input id=\"pos\" type=\"range\" min=\"0\" max=\"230\" value=\"0\"><button type=\"button\" id=\"posG\" class=\"diamond\" title=\"Jump to: on ground (oleo fully loaded)\" aria-label=\"Jump to on ground\"><\/button><button type=\"button\" id=\"posA\" class=\"diamond\" title=\"Jump to A: touchdown / liftoff\" aria-label=\"Jump to touchdown / liftoff\"><\/button><button type=\"button\" id=\"posF\" class=\"diamond\" title=\"Jump to: in flight (gear fully retracted)\" aria-label=\"Jump to in flight\"><\/button><\/span><\/label>\n      <\/div>\n      <div class=\"ctl cgrp\" role=\"group\" aria-label=\"Camera\"><span class=\"glab\">Camera<\/span><button type=\"button\" data-v=\"front\" aria-pressed=\"true\">Front<\/button><button type=\"button\" data-v=\"side\" aria-pressed=\"false\">Side<\/button><button type=\"button\" data-v=\"iso\" aria-pressed=\"false\">Isometric<\/button><button type=\"button\" data-v=\"top\" aria-pressed=\"false\">Top<\/button><button type=\"button\" id=\"fitmodel\" aria-pressed=\"false\" title=\"Zoom and centre the camera so the whole model fits in the view, and keep it fitted while you turn it. Zooming or panning by hand switches it off.\">Fit model<\/button><\/div>\n      <div class=\"hovline\" id=\"hovline\" aria-live=\"polite\">Click any part to see its name.<\/div>\n      <div class=\"legend\"><span><i class=\"sw\" style=\"background:#2f78d0\"><\/i>printed resin<\/span><span><i class=\"sw\" style=\"background:#ff4fd8\"><\/i>driver rod (crank), shown in magenta<\/span><span><i class=\"sw\" style=\"background:#dcecff;border:1px solid #aab\"><\/i>wheel rims<\/span><span><i class=\"sw\" style=\"background:#9cc8ff\"><\/i>aluminum tube, wire pins<\/span><span><i class=\"sw\" style=\"background:#2ee6a8\"><\/i>hinge pin H<\/span><span><i class=\"sw\" style=\"background:#e3b341\"><\/i>brass sheave shafts, gears and drums<\/span><span><i class=\"sw\" style=\"background:#ffffff;border:1px solid #aab\"><\/i>styrene plates, washers and cords<\/span><span data-needs=\"lock\"><i class=\"sw\" style=\"background:#ff4b3a\"><\/i>lock pins (gear down and gear up only)<\/span><span><i class=\"sw\" style=\"background:#0f3360\"><\/i>tire, 25 in × 0.2 in on the model<\/span><span><i class=\"sw\" style=\"background:#e6f2ff;border:1px solid #00e5ff\"><\/i>oleo: 3/32 in cylinder, spring inside<\/span><span><i class=\"sw\" style=\"background:#ffffff;border:1px solid #00e5ff\"><\/i>sliding 1/16 in tube<\/span><span><i class=\"sw\" style=\"background:#6aa8ff\"><\/i>oval fuselage<\/span><span><i class=\"sw\" style=\"background:#8fd0ff\"><\/i>wheel well, 1/8 in deep<\/span><span><i class=\"sw\" style=\"background:#ffffff;border:1px solid #aab\"><\/i>ground grid<\/span><span><i class=\"sw\" style=\"background:#ff9f43\"><\/i>outline traced from the photo (NH 97483)<\/span><span><i class=\"sw\" style=\"background:#7fb2ff\"><\/i>backplane and keel web<\/span><span><i class=\"sw\" style=\"background:#ffa31a\"><\/i>closest pair<\/span><span><i class=\"sw\" style=\"background:#ffe14d\"><\/i>kit outline<\/span><span><svg class=\"lgi\" viewBox=\"-8 -8 16 16\" aria-hidden=\"true\"><circle r=\"6\" fill=\"rgba(11,58,111,.35)\" stroke=\"#ffe14d\" stroke-width=\"1.6\"/><path d=\"M-4,0H4M0,-4V4\" stroke=\"#ffe14d\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><\/svg>model point (part of the model; click one for its name)<\/span><span><svg class=\"lgi\" viewBox=\"-8 -8 16 16\" aria-hidden=\"true\"><path d=\"M-4.5,-4.5L4.5,4.5M-4.5,4.5L4.5,-4.5\" stroke=\"#e6b800\" stroke-width=\"2.4\" stroke-linecap=\"round\"/><\/svg>placed point (your click on the photo; photo only)<\/span><span><svg class=\"lgi\" viewBox=\"-8 -8 16 16\" aria-hidden=\"true\"><circle r=\"5\" fill=\"none\" stroke=\"#00b8cc\" stroke-width=\"2\"/><\/svg>solved point (a matched model point seen with the current camera; part of the model, dashed line to your click)<\/span><span><i class=\"sw\" style=\"background:#00e5ff\"><\/i>centre line<\/span><\/div>\n      <section class=\"partview\" id=\"partview\" aria-label=\"Selected part\"><h2>Selected part<\/h2><div class=\"pvbox\"><div class=\"pvstage\"><canvas id=\"pvcv\" aria-label=\"3D view of the selected part. Drag to turn it, scroll to zoom\"><\/canvas><span class=\"pvtag\" id=\"pvtag\" hidden><\/span><\/div><div class=\"pvside\"><dl id=\"pvinfo\" aria-live=\"polite\"><\/dl><button type=\"button\" id=\"pvcenter\" disabled title=\"Turn and move the main 3D view's camera so this part is in the middle, and orbit around it until nothing is selected\">Center in 3D view<\/button><\/div><\/div><h2 class=\"plh\">Parts list<\/h2><div class=\"plist\" id=\"plist\" role=\"group\" aria-label=\"Parts list\"><\/div><\/section>\n    <\/div>\n    <div style=\"display:grid;gap:14px;align-content:start\">\n      <div class=\"card rcol\">\n      <div class=\"gearpick\" role=\"group\" aria-label=\"Gear geometry\"><label for=\"gearsel\">Gear geometry<\/label><select id=\"gearsel\" title=\"Load another gear design into the viewer\"><\/select><span class=\"k\" id=\"gearfile\"><\/span><input type=\"file\" id=\"gearload\" accept=\".js,.json\" hidden><\/div>\n        <h2>Photo<\/h2>\n      <div class=\"ctl cgrp rphoto\" role=\"group\" aria-label=\"Photo\"><span class=\"glab\">Photo<\/span><label class=\"photov\"><span class=\"vh\">Match a photo<\/span><select id=\"photosel\" aria-label=\"Match the camera to a photo\"><option value=\"\">Match a photo…<\/option><\/select><\/label><button type=\"button\" id=\"photobg\" aria-pressed=\"false\" title=\"Show the selected photo behind the model (Alt-drag to nudge it, Alt-scroll to resize)\">Show photo<\/button><button type=\"button\" id=\"fitph\" title=\"Shape the view to the photo and zoom so the whole photo fits (the model zooms with it, so the match is kept)\">Fit photo<\/button><a id=\"photolink\" target=\"_blank\" rel=\"noopener\" hidden>open photo<\/a><\/div>\n      <div class=\"pcname\"><span id=\"pc_name\"><\/span> <button type=\"button\" id=\"pc_copyname\" title=\"Copy the photo's name and address\">Copy<\/button><\/div>\n      <div id=\"ppbox\"><\/div>\n      <div class=\"ptsec\" role=\"group\" aria-label=\"Points\"><span class=\"glab\">Points<\/span>\n        <div class=\"ptrow pthd\" aria-hidden=\"true\"><span class=\"ptk\"><\/span><span class=\"ptn\">Point<\/span><span class=\"ptd\">Description<\/span><span class=\"ptc\">Count<\/span><span class=\"pti\">Sym<\/span><\/div>\n        <button type=\"button\" class=\"ptrow\" id=\"lmon\" aria-pressed=\"false\" title=\"Show the model's landmark points (the points you can match in a photo) as yellow plus marks\"><span class=\"ptk\"><\/span><span class=\"ptn\">Model<\/span><span class=\"ptd\">on the model<\/span><span class=\"ptc\" id=\"lmc\"><\/span><svg class=\"pti\" viewBox=\"-8 -8 16 16\" aria-hidden=\"true\"><circle r=\"6\" fill=\"rgba(11,58,111,.35)\" stroke=\"#ffe14d\" stroke-width=\"1.6\"/><path d=\"M-4,0H4M0,-4V4\" stroke=\"#ffe14d\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><\/svg><\/button>\n        <button type=\"button\" class=\"ptrow\" id=\"plon\" aria-pressed=\"true\" title=\"Show your clicked points on the photo (photo only)\"><span class=\"ptk\"><\/span><span class=\"ptn\">Placed<\/span><span class=\"ptd\">clicks on photo<\/span><span class=\"ptc\" id=\"plc\"><\/span><svg class=\"pti\" viewBox=\"-8 -8 16 16\" aria-hidden=\"true\"><path d=\"M-4.5,-4.5L4.5,4.5M-4.5,4.5L4.5,-4.5\" stroke=\"#ffe14d\" stroke-width=\"2.4\" stroke-linecap=\"round\"/><\/svg><\/button>\n        <button type=\"button\" class=\"ptrow\" id=\"slon\" aria-pressed=\"true\" title=\"Show where each matched model point lands with the current camera (cyan ○, moves with the model) and its error line to your click\"><span class=\"ptk\"><\/span><span class=\"ptn\">Solved<\/span><span class=\"ptd\">via solved camera<\/span><span class=\"ptc\" id=\"slc\"><\/span><svg class=\"pti\" viewBox=\"-8 -8 16 16\" aria-hidden=\"true\"><circle r=\"5\" fill=\"none\" stroke=\"#00e5ff\" stroke-width=\"2.2\"/><\/svg><\/button>\n        <div class=\"ptrow ptro\" title=\"Root-mean-square distance between your clicks and the solved points, in photo pixels, with the current camera\"><span class=\"ptk\"><\/span><span class=\"ptn\">RMSE<\/span><span class=\"ptd\">placed vs solved<\/span><span class=\"ptc\" id=\"rmse\">—<\/span><span class=\"pti\"><\/span><\/div>\n        <button type=\"button\" class=\"ptrow\" id=\"lblon\" aria-pressed=\"true\" title=\"Show or hide the names on model points, placed points and solved points\"><span class=\"ptk\"><\/span><span class=\"ptn\">Labels<\/span><span class=\"ptd\">point names<\/span><span class=\"ptc\"><\/span><svg class=\"pti\" viewBox=\"0 0 16 16\" aria-hidden=\"true\"><text x=\"8\" y=\"12\" text-anchor=\"middle\" font-size=\"10\" font-weight=\"700\" fill=\"#ffe14d\" stroke=\"#0b3a6f\" stroke-width=\"2\" paint-order=\"stroke\">Aa<\/text><\/svg><\/button>\n      <\/div>\n      <div class=\"ctl cgrp\" role=\"group\" aria-label=\"Model\"><span class=\"glab\">Model<\/span><button type=\"button\" id=\"modelon\" aria-pressed=\"true\" title=\"Show or hide the 3D model\">Show model<\/button><button type=\"button\" id=\"well\" aria-pressed=\"false\">Fuselage<\/button><button type=\"button\" id=\"plates\" aria-pressed=\"false\" title=\"Show or hide the backplane\">Backplane<\/button><button type=\"button\" id=\"keel\" aria-pressed=\"false\" title=\"Show or hide the keel: the keel web and its ears, which carry the lower pivots D3 and D4\">Keel<\/button><\/div>\n      <div class=\"ctl cgrp\" role=\"group\" aria-label=\"Rods\"><span class=\"glab\">Rods<\/span><button type=\"button\" data-rod=\"crank\" aria-pressed=\"true\" title=\"Show or hide the drive rods (A to H)\">Drive rod<\/button><button type=\"button\" data-rod=\"oleo\" aria-pressed=\"true\" title=\"Show or hide the oleos (H to J1)\">Oleo<\/button><button type=\"button\" data-rod=\"upper\" aria-pressed=\"true\" title=\"Show or hide the upper frames (three rods each: D4 to J1, D4 to J2, J1 to J2)\">Upper frame<\/button><button type=\"button\" data-rod=\"lower\" aria-pressed=\"true\" title=\"Show or hide the lower tubes (D3 to J3)\">Lower tube<\/button><button type=\"button\" data-rod=\"slider\" aria-pressed=\"true\" hidden title=\"Show or hide the arm and rod that raise and lower the keel slider\">Slider rod<\/button><button type=\"button\" id=\"rodctr\" aria-pressed=\"true\" title=\"Mark the centre of each rod shown with a green square (airplane's left leg)\">Centers ■<\/button><button type=\"button\" id=\"rodnm\" aria-pressed=\"true\" title=\"Name every rod and pivot, the wheel and its hub, and the parts behind the backplane. Point at a name or a part to light up both; click to select or unselect\">Rod names<\/button><button type=\"button\" id=\"wellct\" aria-pressed=\"true\" title=\"Mark the wheel-well edge in red where a rod or joint cuts into the fuselage: bright red at this gear position, dark red anywhere in the swing\">Well contact<\/button><span id=\"wellhit\" style=\"flex:1 1 100%;font-size:13px\"><\/span><\/div>\n      <div class=\"ctl cgrp\" role=\"group\" aria-label=\"Outlines\"><span class=\"glab\">Outlines<\/span><button type=\"button\" id=\"kiton\" aria-pressed=\"true\" title=\"Show the kit's traced side and top views (fuselage, tail, canopy, tail wheel, propeller, control surfaces)\">Kit outline<\/button><button type=\"button\" id=\"gearon\" aria-pressed=\"false\" title=\"Show the main landing gear from the kit's side-view drawing (the tail wheel stays with the kit outline)\">Gear outline<\/button><button type=\"button\" id=\"photo\" aria-pressed=\"false\" title=\"Head-on outline traced from Navy photo NH 97483 of a parked F4F-3, which has the wider 84.6 in track. For the F4F-4, use Match a photo → iModeler front-best\">F4F-3 outline<\/button><\/div>\n      <div class=\"ctl cgrp\" role=\"group\" aria-label=\"Animation speed\"><label class=\"slide\" for=\"spd\"><span><span class=\"glab\">Animation speed<\/span> <span id=\"spdv\" class=\"k\"><\/span><\/span><input id=\"spd\" type=\"range\" min=\"10\" max=\"100\" step=\"5\" value=\"100\"><\/label><\/div>\n      <div class=\"ctl cgrp\" role=\"group\" aria-label=\"Viewer state\"><button type=\"button\" id=\"vreset\" title=\"The camera, gear position and buttons are remembered in this browser. This puts them back to the starting view; the gear design stays\">Reset viewer<\/button><\/div>\n      <div class=\"ctl pcam\" id=\"pcam\" role=\"group\" aria-label=\"Photo camera\" hidden>\n        <button type=\"button\" id=\"pinbp\" title=\"Click to switch: the photo follows the near wheel, or stays fixed to the round backplane while the gear moves\">Photo pinned to wheel<\/button>\n        <label class=\"slide\"><span>Angle from the nose <span id=\"pc_azv\" class=\"k\"><\/span><\/span><input id=\"pc_az\" type=\"range\" min=\"-180\" max=\"180\" step=\"1\"><\/label>\n        <label class=\"slide\"><span>Height angle <span id=\"pc_elv\" class=\"k\"><\/span><\/span><input id=\"pc_el\" type=\"range\" min=\"-30\" max=\"60\" step=\"0.5\"><\/label>\n        <label class=\"slide\"><span>Distance (perspective) <span id=\"pc_ftv\" class=\"k\"><\/span><\/span><input id=\"pc_ft\" type=\"range\" min=\"6\" max=\"300\" step=\"0.5\"><\/label>\n        <label class=\"slide\"><span>Roll about the centre line <span id=\"pc_rollv\" class=\"k\"><\/span><\/span><input id=\"pc_roll\" type=\"range\" min=\"-45\" max=\"45\" step=\"0.5\"><\/label>\n        <label class=\"slide\"><span>Centre line pitch (nose up) <span id=\"pc_pitchv\" class=\"k\"><\/span><\/span><input id=\"pc_pitch\" type=\"range\" min=\"-20\" max=\"30\" step=\"0.5\"><\/label>\n        <button type=\"button\" id=\"pc_reset\" title=\"Undo unsaved changes: go back to this photo's saved view (or the starting estimate if none is saved)\">Reset view<\/button><button type=\"button\" id=\"pc_undo\" title=\"Undo the last change to this photo's view (⌘Z; ⇧⌘Z redoes)\" disabled>Undo<\/button><button type=\"button\" id=\"pc_save\" title=\"Save this photo's view to docs/photo-views.js, which the page loads on every reload\">Save view<\/button><button type=\"button\" id=\"pc_auto\" aria-pressed=\"false\" title=\"Save this photo's view to docs/photo-views.js automatically a moment after each change\">Auto-save<\/button><span id=\"pc_status\" class=\"pcstat\" aria-live=\"polite\"><\/span>\n      <\/div>\n      <\/div>\n    <\/div>\n  <\/div>\n  <p class=\"note\">Dimensions in mm, from the patent drawing scaled to a 25 in wheel at 1:32. Both legs are drawn; the numbers include left-to-right checks. Pins and the wheel axle are modelled 0.01 mm under the drilled hole size so they never count as overlap. Parts that bear on each other by design (link bosses on the keel web, the yoke 3 links on the bracket boss, the oleo tube on its end fittings) are not counted as the closest pair.<\/p>\n  <p class=\"note\" id=\"wellnote\"><\/p>\n<\/main>\n",VIEWER_KEY='f4fViewer',FILE_KEY='f4fGeometry';
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);return true}catch(_){return null}};
let gearNow=null,life=null,loadNo=0,stateMem=null,fileGear=null;
const gearFiles=window.GEAR_FILES||[],gearCache={};
function readState(){if(stateMem)return stateMem;try{const s=JSON.parse(store(VIEWER_KEY));return s&&s.version===1?s:null}catch(_){return null}}
function writeState(s){stateMem=s;store(VIEWER_KEY,JSON.stringify(s))}
const el=i=>document.getElementById(i);
function setStatus(t,bad){const s=el('vstatus');s.textContent=t||'';s.hidden=!t;s.classList.toggle('bad',!!bad)}
function setFrame(g){                                        // a fresh frame for geometry g, or an empty one
  const plain=s=>String(s||'').replace(/<[^>]*>/g,'').replace(/[<>&]/g,''),none={title:'F4F landing gear',subtitle:'with fully articulated landing gear',intro:'Pick a gear geometry in the panel to load it.'},d=g||none;
  const t=document.createElement('template');t.innerHTML=MARKUP.replace(/{{(\w+)}}/g,(_,k)=>d.fromFile?plain(d[k]):d[k]);
  const m=t.content.querySelector('main'),old=document.querySelector('main'),y=scrollY,top=old?el('view').getBoundingClientRect().top:null,hadFocus=document.activeElement&&document.activeElement.id==='gearsel';
  if(old)old.replaceWith(m);else document.body.prepend(m);
  const h=+store('f4fViewH');if(h>=300)el('view').style.height=h+'px';
  m.classList.toggle('nomodel',!g);if(!g)for(const e of m.querySelectorAll('.ctl,.pp,#ppbox,#photosel'))e.inert=true;
  document.title=g?g.title+' · F4F gear':'F4F gear';fillGears(g?g.id:'');scrollTo(0,y);if(top!==null)scrollBy(0,el('view').getBoundingClientRect().top-top);   // a longer or shorter summary does not move the 3D view on screen
  if(hadFocus)el('gearsel').focus({preventScroll:true})}
function fillGears(id){const sel=el('gearsel');sel.textContent='';const opt=(v,t,off)=>{const o=document.createElement('option');o.value=v;o.textContent=t;o.disabled=!!off;sel.append(o)};
  if(!id)opt('','Choose a geometry…',true);for(const g of gearFiles)opt(g.id,g.name);if(fileGear)opt('file',(fileGear.name||'Geometry')+' (from '+fileGear.fromFile+')');opt('load','Load a geometry file…');sel.value=id;
  el('gearfile').textContent=!id?'':id==='file'?fileGear.fromFile+', loaded from your computer':'docs/gear-data/'+id+'.js'}
function getGear(id){                                        // the geometry with this id, as a promise
  if(id==='file')return fileGear?Promise.resolve(fileGear):Promise.reject(Error('it is no longer kept in this browser'));
  if(gearCache[id])return Promise.resolve(gearCache[id]);
  return new Promise((ok,no)=>{const s=document.createElement('script');s.src='gear-data/'+id+'.js';s.onload=()=>{s.remove();const g=window.GEAR;window.GEAR=undefined;g&&g.id===id?ok(gearCache[id]=g):no(Error('gear-data/'+id+'.js holds no geometry called "'+id+'"'))};
    s.onerror=()=>{s.remove();no(Error('gear-data/'+id+'.js could not be read'))};document.head.append(s)})}
async function loadGear(id){const n=++loadNo,f=gearFiles.find(g=>g.id===id),name=f?f.name:fileGear&&id==='file'?fileGear.name||fileGear.fromFile:id;
  setStatus('Loading '+name+'…');
  try{const g=await getGear(id);await new Promise(r=>setTimeout(r,30));if(n!==loadNo)return;showGear(g)}   // the pause lets the message appear
  catch(e){if(n!==loadNo)return;console.error(e);if(id==='file'&&(!gearNow||gearNow.id!=='file')){fileGear=null;store(FILE_KEY,null)}fillGears(gearNow?gearNow.id:'');setStatus('Could not load '+name+': '+e.message,true)}}
function showGear(g){                                        // all in one go, so the screen goes straight from the old model to the new one
  if(!window.THREE||!THREE.OrbitControls)throw Error('the 3D library is missing. Check the internet connection, then reload the page');
  const was=gearNow,draw=x=>{setFrame(x);life={dead:false,ends:[]};drawGear(x,life);gearNow=x};
  endGear();
  try{draw(g)}catch(e){endGear();gearNow=null;if(was)draw(was);else setFrame(null);throw Error('this viewer cannot draw it ('+e.message+')')}
  try{const u=new URL(location.href);if(u.searchParams.get('gear')!==g.id){u.searchParams.set('gear',g.id);history.replaceState(null,'',u.href)}}catch(_){}}
function endGear(){if(!life)return;const l=life;life=null;l.dead=true;for(const f of l.ends)try{f()}catch(e){console.error(e)}}
document.addEventListener('change',async e=>{const t=e.target;
  if(t.id==='gearsel'){if(t.value==='load'){t.value=gearNow?gearNow.id:'';el('gearload').value='';el('gearload').click()}else loadGear(t.value)}
  if(t.id==='gearload'&&t.files[0]){const f=t.files[0];
    try{const s=await f.text(),g=JSON.parse(s.slice(s.indexOf('{',Math.max(0,s.indexOf('GEAR=')))).trim().replace(/;$/,''));   // read as data, never run as a script
      for(const k of ['bodies','fixed','poses','wheel','fus','labels','ground_k'])if(!g.data||!g.data[k])throw Error('it has no "'+k+'"');if(!g.landmarks)throw Error('it has no "landmarks"');
      g.fromFile=f.name;g.id='file';const old=fileGear;fileGear=g;await loadGear('file');
      if(gearNow===g){if(!store(FILE_KEY,JSON.stringify(g)))store(FILE_KEY,null)}else{fileGear=old&&old!==g?old:null;const m=el('vstatus').textContent;fillGears(gearNow?gearNow.id:'');setStatus(m,true)}}
    catch(x){setStatus('Could not load '+f.name+': '+(x instanceof SyntaxError?'it is not a gear geometry file':x.message),true)}}});
function startViewer(){let want=new URLSearchParams(location.search).get('gear')||(readState()||{}).gear;
  if(want!=='file'&&!gearFiles.some(g=>g.id===want))want=gearFiles.length?gearFiles[0].id:'';
  if(want)loadGear(want);else setStatus('No gear geometry files were found in docs/gear-data.',true)}
try{fileGear=JSON.parse(store(FILE_KEY))}catch(_){}
setFrame(null);setStatus('Loading…');
