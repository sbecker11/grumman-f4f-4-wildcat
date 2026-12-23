// node test.js [cases]
'use strict';
const PS = require('./solve.js');
const N = +process.argv[2] || 200;
const PRIOR = process.argv[3] != null ? +process.argv[3] : undefined;
let seed = 12345; const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
const U = (a, b) => a + (b - a) * rnd();
const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
let fails = 0; const check = (c, msg) => { if (!c) { fails++; console.log('FAIL:', msg); } };

// ---- 1. project() vs three.js ----
(function () {
  const THREE = require('/home/claude/view/package/build/three.min.js');
  const ZC = -24.0903125, CY = -42;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1.6, 0.1, 1e5);
  let maxErr = 0;
  for (let t = 0; t < 20; t++) {
    const c = { az: U(-180, 180), el: U(-30, 45), ft: Math.exp(U(Math.log(6), Math.log(300))), roll: U(-45, 45), pitch: U(-20, 30) };
    const C = new THREE.Vector3(0, ZC, 0);
    scene.rotation.set(-c.pitch * Math.PI / 180, 0, c.roll * Math.PI / 180, 'XYZ');
    scene.position.copy(C).sub(C.clone().applyEuler(scene.rotation)); scene.updateMatrixWorld(true);
    const d = c.ft * 12 * 25.4 / 32, az = c.az * Math.PI / 180, el = c.el * Math.PI / 180, T = new THREE.Vector3(0, CY, 0);
    cam.fov = Math.min(95, Math.max(2, 2 * Math.atan(58 / d) * 180 / Math.PI));
    cam.position.set(T.x + d * Math.sin(az) * Math.cos(el), T.y + d * Math.sin(el), T.z + d * Math.cos(az) * Math.cos(el));
    cam.up.set(0, 1, 0); cam.lookAt(T); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    for (let k = 0; k < 5; k++) {
      const P = [U(-150, 150), U(-80, 20), U(-150, 250)];
      const v = new THREE.Vector3(...P).applyMatrix4(scene.matrixWorld).project(cam);
      const ref = [v.x * cam.aspect / 2, -v.y / 2], got = PS.project(c, P);
      maxErr = Math.max(maxErr, Math.abs(ref[0] - got[0]), Math.abs(ref[1] - got[1]));
    }
  }
  console.log(`project vs three.js r${THREE.REVISION}: max |err| = ${maxErr.toExponential(2)}`);
  check(maxErr < 1e-9, 'project mismatch');
})();

// ---- synthetic case generator ----
function randCam() {
  return { az: U(-180, 180), el: U(-30, 45), ft: Math.exp(U(Math.log(6), Math.log(300))), roll: U(-45, 45), pitch: U(-20, 30) };
}
function makeCase(nPts, noise, cam) {
  cam = cam || randCam();
  const imgW = 1600, imgH = 1200;
  const s = U(0.6, 1.4), tx = U(-0.2, 0.2), ty = U(-0.2, 0.2);
  const pairs = [];
  for (let i = 0, tries = 0; i < nPts; i++) {
    let P, q;
    do { // landmarks must be visible: in front of camera and inside the frame
      P = [U(-150, 150), U(-80, 20), U(-150, 250)]; q = PS.project(cam, P);
      if (++tries > 5000) return makeCase(nPts, noise);
    } while (!(PS.depth(cam, P) > 20 && Math.abs(q[1]) < 0.5 && Math.abs(q[0]) < 0.8));
    // screen = s*uv/imgH + t  =>  uv = (q - t)*imgH/s
    const uv = [(q[0] - tx) * imgH / s + noise * gauss(), (q[1] - ty) * imgH / s + noise * gauss()];
    pairs.push({ uv, P });
  }
  const init = { az: cam.az + U(-25, 25), el: cam.el + U(-8, 8), ft: cam.ft * U(0.6, 1.6), roll: cam.roll + U(-5, 5), pitch: cam.pitch + U(-5, 5) };
  return { cam, pairs, imgW, imgH, init, sim: { s, tx, ty } };
}
// view equivalence: held-out box points land on the same photo pixels (max error, px)
function viewErr(r, k) {
  let mx = 0; const H = k.imgH;
  for (let i = 0; i < 100; i++) {
    const P = [U(-150, 150), U(-80, 20), U(-150, 250)];
    if (!(PS.depth(k.cam, P) > 20)) continue;
    const a = PS.project(k.cam, P), b = PS.project(r.params, P);
    if (Math.abs(a[1]) > 0.5 || Math.abs(a[0]) > 0.8) continue;
    const ua = [(a[0] - k.sim.tx) * H / k.sim.s, (a[1] - k.sim.ty) * H / k.sim.s];
    const ub = [(b[0] - r.sim.tx) * H / r.sim.s, (b[1] - r.sim.ty) * H / r.sim.s];
    mx = Math.max(mx, Math.hypot(ua[0] - ub[0], ua[1] - ub[1]));
  }
  return mx;
}
const angErr = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
function recovered(p, c, tolDeg = 1, tolFt = 0.03) {
  return angErr(p.az, c.az) < tolDeg && Math.abs(p.el - c.el) < tolDeg && Math.abs(p.roll - c.roll) < tolDeg &&
    Math.abs(p.pitch - c.pitch) < tolDeg && Math.abs(p.ft / c.ft - 1) < tolFt;
}

// ---- 2. batch: noise 0 and noisy ----
function batch(noise) {
  let ves = [], ok = 0, prm = 0, veOk = 0, times = [], rmsArr = [], bad = [];
  for (let t = 0; t < N; t++) {
    const k = makeCase(6 + Math.floor(rnd() * 7), noise);
    const t0 = process.hrtime.bigint();
    const r = PS.solve({ pairs: k.pairs, imgW: k.imgW, imgH: k.imgH, init: k.init, pitchPriorDeg: PRIOR });
    times.push(Number(process.hrtime.bigint() - t0) / 1e6);
    rmsArr.push(r.rmsPx);
    const ve = viewErr(r, k); ves.push(ve);
    const L = { az: 1, el: 1, ft: 1, roll: 1, pitch: 1 };
    const rTrue = PS.solve({ pairs: k.pairs, imgW: k.imgW, imgH: k.imgH, init: k.cam, lock: L, robust: false }).rmsPx;
    if (noise === 0 && recovered(r.params, k.cam)) prm++;
    if (ve < (noise === 0 ? 0.5 : 6)) veOk++;
    const good = noise === 0 ? (recovered(r.params, k.cam) || ve < 0.5) : r.rmsPx <= rTrue + 0.05;
    if (good) ok++; else bad.push({ cam: k.cam, got: r.params, rms: r.rmsPx, rmsTrue: rTrue, n: k.pairs.length });
  }
  times.sort((a, b) => a - b); rmsArr.sort((a, b) => a - b);
  console.log(`noise ${noise}px: success ${ok}/${N} (${(100 * ok / N).toFixed(1)}%), time median ${times[N >> 1].toFixed(1)} ms, p95 ${times[Math.floor(N * .95)].toFixed(1)} ms, max ${times[N - 1].toFixed(1)} ms; rms median ${rmsArr[N >> 1].toFixed(3)} px; ${noise ? "found global min (rms <= rms at true camera + 0.05)" : `params within 1deg/3%: ${prm}, same image (held-out pts <0.5px): ${veOk}`}`);
  if (noise) console.log('   view err (px) percentiles 50/90/99:', [.5,.9,.99].map(q => ves.sort((a,b)=>a-b)[Math.floor(q*N)].toFixed(2)).join(' '));
  bad.slice(0, 4).forEach(b => console.log('   miss', JSON.stringify(b, (k, v) => typeof v === 'number' ? +v.toFixed(3) : v)));
  return { ok, times };
}
const b0 = batch(0);
check(b0.ok >= 0.97 * N, 'noise-free recovery rate < 97%');
const b1 = batch(1.5);
check(b1.ok >= 0.95 * N, 'noisy fit rate < 95%');

// 8-pair timing
(function () {
  let mx = 0, tot = 0;
  for (let t = 0; t < 30; t++) {
    const k = makeCase(8, 1);
    const t0 = process.hrtime.bigint(); PS.solve({ pairs: k.pairs, imgW: k.imgW, imgH: k.imgH, init: k.init });
    const ms = Number(process.hrtime.bigint() - t0) / 1e6; mx = Math.max(mx, ms); tot += ms;
  }
  console.log(`8 pairs: mean ${(tot / 30).toFixed(1)} ms, max ${mx.toFixed(1)} ms`);
  check(mx < 100, '8-pair solve > 100 ms');
})();

// ---- 3. one bad click ----
(function () {
  let flagged = 0, M = 30;
  for (let t = 0; t < M; t++) {
    const k = makeCase(9, 0.5), bi = Math.floor(rnd() * 9);
    k.pairs[bi].uv[0] += 60; k.pairs[bi].uv[1] -= 40;
    const r = PS.solve({ pairs: k.pairs, imgW: k.imgW, imgH: k.imgH, init: k.init });
    const worst = r.residualsPx.indexOf(Math.max(...r.residualsPx));
    const others = r.residualsPx.filter((_, i) => i !== bi), oMax = Math.max(...others);
    if (worst === bi && r.residualsPx[bi] > 2 * oMax) flagged++;
    if (t === 0) console.log(`bad click #${bi}: residuals ${r.residualsPx.map(x => x.toFixed(1)).join(' ')} | warning: ${r.warning || '-'}`);
  }
  console.log(`bad click stands out (largest and >2x next): ${flagged}/${M}`);
  check(flagged >= 0.8 * M, 'bad click not detected often enough');
})();

// ---- 4. few points / auto-lock / user lock ----
(function () {
  for (const n of [2, 3, 4, 5]) {
    let ok = 0, M = 20, warn = '';
    for (let t = 0; t < M; t++) {
      const k = makeCase(n, 0);
      // locked params are taken from init; make init exact for those that would be locked
      k.init.roll = k.cam.roll; k.init.pitch = k.cam.pitch; if (n === 2) { k.init.ft = k.cam.ft; k.init.el = k.cam.el; }
      const r = PS.solve({ pairs: k.pairs, imgW: k.imgW, imgH: k.imgH, init: k.init });
      warn = r.warning || '-';
      if (r.ok && r.rmsPx < 1e-3) ok++;
    }
    console.log(`${n} pairs: zero-residual fit ${ok}/${M}; warning: ${warn}`);
  }
  const k = makeCase(1, 0); const r = PS.solve({ pairs: k.pairs, imgW: k.imgW, imgH: k.imgH, init: k.init });
  check(!r.ok, '1 pair should fail'); console.log(`1 pair: ok=${r.ok} warning: ${r.warning}`);
  // explicit lock keeps value
  const k2 = makeCase(8, 0); k2.init.roll = k2.cam.roll;
  const r2 = PS.solve({ pairs: k2.pairs, imgW: k2.imgW, imgH: k2.imgH, init: k2.init, lock: { roll: true } });
  check(Math.abs(r2.params.roll - k2.cam.roll) < 1e-12 && recovered(r2.params, k2.cam), 'lock roll');
  console.log(`lock roll: roll kept, recovered=${recovered(r2.params, k2.cam)}`);
})();

console.log(fails ? `${fails} FAILURE(S)` : 'ALL CHECKS PASSED');
process.exit(fails ? 1 : 0);
