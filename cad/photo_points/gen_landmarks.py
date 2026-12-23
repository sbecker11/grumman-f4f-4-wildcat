#!/usr/bin/env python3
"""Generate landmarks.json (model points a person can click in a photo) from the built page,
and render verify_side/front/top.png with every landmark marked (k=0 green-ish, k=D.N orange).

Coordinates are in the scene's local frame (before scene.matrixWorld, i.e. with setRoll(0,0)):
three x = +left of the airplane, y = up, z = forward (nose +z); mm at 1:32.
NOTE: the page's meshes named 'R.*' sit at +x, which is the AIRPLANE'S LEFT in this frame
(the CAD's 'right leg' is mirrored by S; PHOTOS/KIT both use +x = left). Landmark ids/names
here use the true airplane side; each moving landmark records its source mesh in "mesh".

usage: python3 gen_landmarks.py [page.html]   (default /home/claude/lm/page_snapshot.html)
"""
import asyncio, json, os, sys
from playwright.async_api import async_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
PAGE = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lm/page_snapshot.html'
V = '/home/claude/view/package/'

JS_GEN = r"""() => {
  st.play = false; setRoll(0, 0);
  const r2 = v => v.map(x => Math.round(x * 100) / 100);
  // kit outline frame, exactly as the page builds kitGrp: (a aft of hub tip, u above centre line, l to the left) -> (l, yc+u, zt-a)
  const bh = byName['F.plate_aft']; bh.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(bh), zt = (bb.min.z + bb.max.z) / 2 + 79.1 + (D.gear_aft || 0), yc = D.fus.ZC;
  const K = (a, u, l) => r2([l, yc + u, zt - a]);
  const side = KIT.side[0], top = KIT.top3[0];
  const argBy = (arr, f) => arr.reduce((b, p) => f(p) > f(b) ? p : b);
  // tail wheel: least-squares circle through the tire arc of the kit's tail-wheel contour
  const tw = KIT.gear.find(pl => Math.min(...pl.map(p => p[0])) > 150);
  const arc = tw.filter(p => p[1] < -14.3);
  let Sx=0,Sy=0,Sxx=0,Syy=0,Sxy=0,Sxz=0,Syz=0,Sz=0,n=arc.length;
  for (const [x,y] of arc){const z=x*x+y*y;Sx+=x;Sy+=y;Sxx+=x*x;Syy+=y*y;Sxy+=x*y;Sxz+=x*z;Syz+=y*z;Sz+=z}
  // solve [Sxx Sxy Sx; Sxy Syy Sy; Sx Sy n] [A B C]^T = [Sxz Syz Sz]  (x^2+y^2 = A x + B y + C)
  const M=[[Sxx,Sxy,Sx,Sxz],[Sxy,Syy,Sy,Syz],[Sx,Sy,n,Sz]];
  for(let i=0;i<3;i++){for(let j=i+1;j<3;j++){const f=M[j][i]/M[i][i];for(let c=i;c<4;c++)M[j][c]-=f*M[i][c]}}
  const sol=[0,0,0];for(let i=2;i>=0;i--){let s=M[i][3];for(let c=i+1;c<3;c++)s-=M[i][c]*sol[c];sol[i]=s/M[i][i]}
  const twa=sol[0]/2, twu=sol[1]/2, twr=Math.sqrt(sol[2]+twa*twa+twu*twu);
  const tailTop = top.filter(p => p[0] > 220);
  const wingL = argBy(top, p => p[2]), wingR = argBy(top, p => -p[2]);
  const tailL = argBy(tailTop, p => p[2]), tailR = argBy(tailTop, p => -p[2]);
  // wing root leading edge: forward-most top-view point next to the fuselage (|l| 24..27), aft of the cowl (a > 55)
  const rootL = argBy(top.filter(p => p[2] > 24 && p[2] < 27 && p[0] > 55), p => -p[0]);
  const rootR = argBy(top.filter(p => p[2] < -24 && p[2] > -27 && p[0] > 55), p => -p[0]);
  const finTop = argBy(side.filter(p => p[0] > 240 && p[1] < 59), p => p[1]);   // fin/rudder top (skips the small mast spike above 59)
  const rudAft = argBy(side.filter(p => p[0] > 260), p => p[0]);               // aft-most point: rudder trailing edge, lower corner
  const cowl = KIT.lines3.find(pl => pl[0][0] > 20 && pl[0][0] < 22);           // cowl front lip ring
  const cowlTop = argBy(cowl, p => p[1]), cowlBot = argBy(cowl, p => -p[1]);
  const W = (id, name, group, world, how) => ({id, name, group, world, how});
  const st_ = [
    W('hub_tip', 'Propeller spinner tip', 'Airframe', K(0, 0, 0), 'kit side outline: hub tip on the centre line'),
    W('cowl_top', 'Cowling front lip, top', 'Airframe', K(...cowlTop), 'kit cowl lip ring (lines3, 21 mm aft of hub tip): highest point'),
    W('cowl_bot', 'Cowling front lip, bottom', 'Airframe', K(...cowlBot), 'kit cowl lip ring: lowest point'),
    W('ws_base', 'Windscreen front base', 'Airframe', K(86.63, 25.1, 0), 'kit side outline: where the cowl top line meets the windscreen'),
    W('canopy_aft', 'Canopy rear end (top)', 'Airframe', K(124.46, 36.51, 0), 'kit side outline: canopy glazing aft top corner'),
    W('fin_top', 'Fin / rudder top', 'Tail', K(finTop[0], finTop[1], 0), 'kit side outline: top of the fin at the rudder hinge'),
    W('rudder_te', 'Rudder trailing edge, lower corner', 'Tail', K(rudAft[0], rudAft[1], 0), 'kit side outline: aft-most point'),
    W('tw_axle', 'Tail wheel axle', 'Tail', K(twa, twu, 0), 'circle fitted to the kit tail-wheel contour (r=' + twr.toFixed(2) + ' mm)'),
    W('tw_bottom', 'Tail wheel bottom (ground contact)', 'Tail', K(twa, twu - twr, 0), 'tail-wheel circle centre minus its radius'),
    W('htail_L', 'Left horizontal tail tip', 'Tail', K(...tailL), 'kit top view (raised to the stabilizer height): left-most tail point'),
    W('htail_R', 'Right horizontal tail tip', 'Tail', K(...tailR), 'kit top view: right-most tail point'),
    W('wingtip_L', 'Left wingtip', 'Wings', K(...wingL), 'kit top view: left-most wing point'),
    W('wingtip_R', 'Right wingtip', 'Wings', K(...wingR), 'kit top view: right-most wing point'),
    W('wroot_L', 'Left wing root leading edge', 'Wings', K(...rootL), 'kit top view: leading edge where the wing meets the fuselage'),
    W('wroot_R', 'Right wing root leading edge', 'Wings', K(...rootR), 'kit top view: leading edge where the wing meets the fuselage'),
  ];
  // moving gear landmarks. +x = airplane's left -> page mesh prefix 'R'; -x = airplane's right -> 'L'
  const R_T = D.wheel.profile.reduce((m, p) => Math.max(m, p[0]), 0);
  const sides = [['L', 'Left', 'R'], ['R', 'Right', 'L']];
  const wc = new THREE.Vector3(0, Math.max(...D.wheel.profile.map(p => p[1])) / 2, 0);
  const tracks = {};
  for (const [s] of sides) for (const t of ['axle', 'tire', 'strut_top', 'strut_bot']) tracks[s + '.' + t] = [];
  // strut top: the point of the oleo outer tube's axis that lies on the round fuselage's skin with the gear fully loaded (k=0),
  // carried rigidly with the tube at every step
  const tubeLocal = {};
  st.k = 0; update();
  for (const [s, , m] of sides) {
    const cap = byName[m + '.oleo_cap'], foot = byName[m + '.oleo_foot'], tube = byName[m + '.oleo_tube'];
    for (const o of [cap, foot]) if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    const A = cap.geometry.boundingSphere.center.clone().applyMatrix4(cap.matrix), B = foot.geometry.boundingSphere.center.clone().applyMatrix4(foot.matrix);
    const C = new THREE.Vector2(0, D.fus.ZC); let lo = 0, hi = 1;
    const dist = t => new THREE.Vector2(A.x + (B.x - A.x) * t, A.y + (B.y - A.y) * t).distanceTo(C) - D.fus.R;
    for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (dist(mid) < 0) lo = mid; else hi = mid }
    const P = A.clone().lerp(B, lo);
    tubeLocal[s] = P.applyMatrix4(tube.matrix.clone().invert());
  }
  for (let k = 0; k <= D.N; k++) {
    st.k = k; update();
    for (const [s, , m] of sides) {
      const w = byName[m + '.wheel'];
      const c = wc.clone().applyMatrix4(w.matrix);
      const ax = new THREE.Vector3(0, 1, 0).transformDirection(w.matrix);
      const dn = new THREE.Vector3(0, -1, 0), d = dn.clone().sub(ax.clone().multiplyScalar(dn.dot(ax))).normalize();
      tracks[s + '.axle'].push(r2(c.toArray()));
      tracks[s + '.tire'].push(r2(c.clone().add(d.multiplyScalar(R_T)).toArray()));
      tracks[s + '.strut_top'].push(r2(tubeLocal[s].clone().applyMatrix4(byName[m + '.oleo_tube'].matrix).toArray()));
      const f = byName[m + '.oleo_foot'];
      tracks[s + '.strut_bot'].push(r2(f.geometry.boundingSphere.center.clone().applyMatrix4(f.matrix).toArray()));
    }
  }
  const mv = [];
  for (const [s, S, m] of sides) {
    const g = S + ' gear';
    mv.push({id: s + '.axle', name: S + ' wheel axle (hub centre)', group: g, mesh: m + '.wheel', worldK: tracks[s + '.axle'], how: 'tire centre (lathe axis midpoint) through the wheel mesh matrix'});
    mv.push({id: s + '.tire', name: S + ' tire bottom (ground contact)', group: g, mesh: m + '.wheel', worldK: tracks[s + '.tire'], how: 'hub centre + tire radius ' + R_T.toFixed(2) + ' mm along "down" projected into the wheel plane'});
    mv.push({id: s + '.strut_top', name: S + ' strut top (enters fuselage)', group: g, mesh: m + '.oleo_tube', worldK: tracks[s + '.strut_top'], how: 'oleo axis point on the round fuselage skin at k=0, carried with the oleo tube'});
    mv.push({id: s + '.strut_bot', name: S + ' strut lower end (at wheel fork)', group: g, mesh: m + '.oleo_foot', worldK: tracks[s + '.strut_bot'], how: 'oleo foot centre'});
  }
  st.k = 0; update();
  return {landmarks: st_.concat(mv), N: D.N, NL: D.NL, zt, yc};
}"""

JS_MARK = r"""(L) => {
  const g = new THREE.Group(); g.name = 'lm_verify'; scene.add(g);
  const col = {Airframe: 0xff2020, Tail: 0xff00ff, Wings: 0x00c0ff, 'Left gear': 0x00ff40, 'Right gear': 0xffa000};
  for (const l of L) {
    const pts = l.world ? [[l.world, 1]] : [[l.worldK[0], 1], [l.worldK[l.worldK.length - 1], 0.55]];
    for (const [p, s] of pts) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(1.6 * s, 12, 8), new THREE.MeshBasicMaterial({color: col[l.group], depthTest: false}));
      m.renderOrder = 999; m.position.set(...p); g.add(m);
    }
  }
  kitGrp.visible = true; for (const c of kitGrp.children) c.visible = true;
  return true;
}"""

JS_VIEW = r"""([v, L, k, close]) => {
  st.play = false; st.k = k; setView(v); update();
  for (const e of document.querySelectorAll('.vtitle,.hint,#vtx')) e.style.display = 'none';
  const tz = close ? 0 : -75, zoom = close ? 1.0 : (v === 'front' ? 0.25 : 0.33);
  const cy = close ? -45 : CY, P = {front: [0, cy, 300], side: [300, cy, tz], top: [0, cy + 300, tz]}[v];
  ocam.near = -1000; ocam.far = 1000;
  cam.position.set(...P); cam.up.set(...(v === 'top' ? [0, 0, -1] : [0, 1, 0])); cam.zoom = zoom; cam.updateProjectionMatrix();
  ctl.target.set(0, close ? -45 : CY, v === 'front' ? 0 : tz); ctl.update(); cam.lookAt(ctl.target);
  for (const d of document.querySelectorAll('.lmlab')) d.remove();
  const cv = document.getElementById('cv'), R = cv.getBoundingClientRect();
  for (const l of L) {
    const p = l.world || l.worldK[k];
    const s = new THREE.Vector3(...p).project(cam);
    const d = document.createElement('div'); d.className = 'lmlab'; d.textContent = l.id;
    d.style.cssText = `position:fixed;left:${R.left + (s.x + 1) / 2 * R.width + 4}px;top:${R.top + (1 - s.y) / 2 * R.height - 14}px;font:11px monospace;color:#fff;background:rgba(0,0,0,.55);padding:0 2px;z-index:99;pointer-events:none`;
    document.body.append(d);
  }
  return [R.left, R.top, R.width, R.height];
}"""


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        try:
            pg = await b.new_page(viewport={'width': 1900, 'height': 1300})

            async def route(r):
                f = V + ('build/three.min.js' if 'three.min.js' in r.request.url else 'examples/js/controls/OrbitControls.js')
                await r.fulfill(path=f, content_type='application/javascript')
            await pg.route('**/three.min.js', route); await pg.route('**/OrbitControls.js', route)
            await pg.route(lambda u: not u.startswith('file:') and 'three.min.js' not in u and 'OrbitControls.js' not in u, lambda r: r.abort())
            errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto('file://' + PAGE); await pg.wait_for_timeout(1500)
            res = await pg.evaluate(JS_GEN)
            L = res['landmarks']
            out = {'frame': 'scene-local (before scene.matrixWorld): x = airplane left, y = up, z = forward (nose); mm at 1:32',
                   'N': res['N'], 'NL': res['NL'], 'landmarks': L}
            with open(os.path.join(HERE, 'landmarks.json'), 'w') as f:
                json.dump(out, f, separators=(',', ':'))
            await pg.evaluate(JS_MARK, L)
            for k in (0, res['N']):
                for v, close in (('side', 0), ('front', 0), ('top', 0), ('front', 1), ('side', 1)):
                    x, y, w, h = await pg.evaluate(JS_VIEW, [v, L, k, close])
                    await pg.wait_for_timeout(400)
                    await pg.screenshot(path=os.path.join(HERE, f'verify_{v}{"_gear" if close else ""}_k{k}.png'), clip={'x': x, 'y': y, 'width': w, 'height': h})
            print('landmarks', len(L), 'errors', errs, 'zt', res['zt'], 'yc', res['yc'])
        finally:
            await b.close()

asyncio.run(main())
