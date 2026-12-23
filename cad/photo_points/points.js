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
    const key = el('div', { class: 'pp-key' }, panel);
    key.innerHTML = '<span><i class="pp-k-click"></i>your clicks (×)</span><span><i class="pp-k-model"></i>model landmarks after a solve (○)</span>';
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
        sRms.textContent = ` · rms ${fmt(solved.rmsPx)}`; sRms.className = 'pp-rms ' + errClass(solved.rmsPx);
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
