# Grumman F4F-4 Wildcat: working retractable main gear

**[▶ Try the interactive model](https://sbecker11.github.io/grumman-f4f-4-wildcat/cad-animation.html)**

[![The landing gear folds up in a blueprint-style 3D view, the linked shafts turn, single parts light up with their names, and the view pulls back to the whole airplane with its wheels up](media/hero-showcase.webp)](https://sbecker11.github.io/grumman-f4f-4-wildcat/cad-animation.html)

Video: [full size, 1080×1080 (12.5 MB)](https://sbecker11.github.io/grumman-f4f-4-wildcat/showcase.html) · [half size, 540×540 (4.5 MB)](https://sbecker11.github.io/grumman-f4f-4-wildcat/showcase.html?size=540)

A 1:32 plastic kit turned into a working retractable landing gear: the linkage comes from Leroy Grumman's 1930 patent, the parts are modeled in CadQuery, every step of the retraction is checked for collisions, and the model is matched to real photos by **estimating camera pose from approximated model structure**: the 3D landmarks come from the CAD model and the traced kit drawings, not from a survey of the real airplane, and a few clicks on a photo are enough to recover where its camera was.

| | |
|---|---|
| **Retraction, checked** | 116 poses · 0 collisions · closest gap 0.24 mm |
| **Camera pose from approximated model structure** | 23 landmarks · pose solve in under 10 ms · live RMSE in pixels |
| **From reference data** | 4.5° wing dihedral · 6° gear rake · 0.300 in tail wheel |
| **Status** | 8 printed parts in Tough Resin SLA, ordered December 2026 |

---

A hobby project to make the main landing gear of the **Trumpeter 1/32 F4F-4 Wildcat** (kit 02223) actually retract. The linkage is built from Grumman's patent drawing alone: its topology and proportions, scaled so its wheel is a 25 in tire at 1:32 (0.781 in; the kit wheel measures 0.7840 in), in a 26 in wheel well (0.8125 in, a 0.5 in radial gap at full scale). The kit's own gear parts are not used for the design. The plan is to use hobby aluminum tubing for the struts and 3D-printed joints for the pivots.

![Trumpeter 1:32 Grumman F4F-4 Wildcat, item 02223, box art](kit-reference/s-l1600.png)

The linkage follows Leroy Grumman's retractable gear, **US patent 1,859,624** (filed 1930, granted 1932): [Google Patents page](https://patents.google.com/patent/US1859624A/en) · [original PDF](https://patentimages.storage.googleapis.com/3e/55/c1/e47111220b6789/US1859624.pdf) · [read it in the browser](https://sbecker11.github.io/grumman-f4f-4-wildcat/#patent) (page viewer on the project site; PDF copies are in `patent/` and `docs/`). The Wildcat inherited that gear from the FF-1 and F3F.

The newest design, **Cutaway-matched**, is the one the 3D page opens with. Its pivot positions follow an [F4F Wildcat cutaway drawing](https://ww2aircraft.net/forum/media/grumman_f4f_wildcat.21968/) (ww2aircraft.net) and a photo of a real FM-2 with its gear uncovered. How it was matched: [`cad/experiments/cutaway-knee/README.md`](cad/experiments/cutaway-knee/README.md).

## What's here

| Folder | Contents |
|---|---|
| `docs/index.html` | Self-contained animated linkage (Fig. 1 front view + Fig. 2 side view), traced over the patent drawings. Open it in a browser, or serve `docs/` with GitHub Pages. |
| `docs/US1859624.pdf`, `docs/patent-pages/` | The patent PDF and its five pages as images. The page's **Read the original patent** link opens the images in an in-page viewer, and the PDF is offered as a download. |
| `docs/SESSION_NOTES.md` | Everything worked out so far: how the mechanism works, the fitted geometry, the up-stop, oleo behavior on the ground, and the open questions. |
| `patent/` | The patent PDF, its drawing sheet at 300 dpi, and crops of Fig. 1 and Fig. 2. |
| `kit-reference/` | Scans of the relevant instruction steps (6, 10, 13, 21) and photos of the gear parts, the box, and the calipers. |
| `measurements/patent-build-lengths.csv` | Every link length from the patent drawing, as a ratio to the shock strut and in mm and inches, scaled so the wheel is a 25 in tire at 1:32 (0.781 in). |
| `docs/cad-animation.html` | The 3D model page: parts in motion, kit outlines, and camera-pose matching against reference photos (see **3D model and photo matching** below). Its **Gear geometry** dropdown switches between gear designs. |
| `docs/gear-data/` | One geometry file per gear design (parts, motion, description). |
| `docs/gear-viewer.js`, `.css` | The 3D viewer, shared by every design. Edit it in `cad/viewer/`, then run `cad/build_animation.py`. |
| `docs/photo-views.js` | The saved view for each reference photo: matched points, solved camera, photo placement, pitch hold and on ground / in air. Written by the page's **Save view** / **Auto-save**. |
| `cad/` | Printed parts as ordered (STEP + STL, mm) for the 1:32 gear, the hardware list with drill sizes and wire lengths, and the CadQuery scripts that build and collision-check them. See `cad/README.md`. (`cad/assembly/` still shows the earlier patent-based gear.) |
| `cad/photo_points/` | Photo matching: `landmarks.json` (21 named model points; gear points have a position for every gear step), `solve.js` (the camera-pose solver, tested by `node test.js`), `points.js` / `points.css` (the Match points panel). |
| `scripts/deployment-status` | Reports which commit GitHub Pages has deployed, when it was committed and deployed, and whether it matches your local HEAD. `--watch` re-checks every 15 s until it does. |
| `media/` | `hero-showcase.webp`, the animation at the top of this README; `F4F-Wildcat-gear-showcase.mp4` (1080×1080, 24.5 s) and its half-size copy, the clips it comes from; and earlier clips and stills, including the previous `hero.gif`. |
| `analysis/` | The Python scripts that fitted the linkage to the patent drawing, plus the animation template and its build script. |

## The mechanism and its history

**Where it came from.** Leroy Grumman patented this gear in 1930 (US 1,859,624, granted 1932) and first used it on the Grumman FF-1 two-seat biplane, delivered in 1931 and one of the first military aircraft with retracting gear. It carried over to the F2F and F3F biplanes, and the XF4F-2 kept the F3F's fuselage-mounted, hand-cranked gear when it became the F4F Wildcat monoplane. The F6F Hellcat finally dropped it: its hydraulic main gear is set wide apart and retracts backward into the wings, not into the fuselage.

**What makes the linkage unusual:**

- **Two 4-bars in series.** In the drive 4-bar, the sheave and upper strut (the crank) push the oleo strut, which swings yoke 4. In the guide 4-bar, yoke 4, the axle bracket and yoke 3 then steer the wheel. One crank input moves the wheel along a fixed, curved path up and into the side of the fuselage, keeping it nearly upright the whole way. The patent calls this a "pantograph motion".
- **A toggle down-lock with no separate lock.** Gear down, the upper strut and oleo line up in one straight column. Their hinge is offset so it can fold inward but not outward, so landing loads push the column straight instead of collapsing it.
- **No gear doors.** The tire itself closes the wheel well. Retracted, the tires sit flush with the fuselage sides and stay visible, the Wildcat's signature look.
- **Braced fore and aft.** In side view, the upper strut is a wide Y-yoke and the yokes are V-shaped, each pivoting on two bulkheads, so the leg is stiff even though it folds in a single plane.
- **Hand-cranked.** The pilot turned a crank about 30 times, driving a bicycle-style roller chain to the sheaves (the patent's FF-1 used cables). It was slow, could porpoise the airplane on climb-out, and a slipped grip could spin the crank back and injure a wrist.
- **The trade-off.** Retracting into the fuselage kept the wings free to fold, but it left the Wildcat with a famously narrow track and a tricky airplane to handle on a pitching deck or a rough strip.

## Photo references

**Cutaway drawing:** [Grumman F4F Wildcat, in ww2aircraft.net's Aircraft Cutaways album](https://ww2aircraft.net/forum/media/grumman_f4f_wildcat.21968/). The cutaway-matched design is keyed to it. The page names no artist, so it is linked here and not copied.

Image searches for the real aircraft. These are links only; the photos belong to their photographers and aren't copied into this repo.

- [F4F-4 Wildcat](https://www.google.com/search?udm=2&q=f4f-4+wildcat): general photos
- [F4F Wildcat landing gear](https://www.google.com/search?udm=2&q=F4F+Wildcat+landing+gear)
- [F4F Wildcat wheel well](https://www.google.com/search?udm=2&q=F4F+Wildcat+wheel+well)
- [F4F Wildcat gear retracted](https://www.google.com/search?udm=2&q=F4F+Wildcat+gear+retracted)

Watch out for the F6F Hellcat in results. It was the Wildcat's successor, and its main gear retracts into the wings rather than into the fuselage.

## Patent linkage animation

**Live site:** https://sbecker11.github.io/grumman-f4f-4-wildcat/ (GitHub Pages, served from `docs/` on `main`)


Open `docs/index.html`. Drag the **Gear position** slider or press **Play** to run the full cycle:

1. On the ground (oleo compressed 15%, wheel vertical).
2. Taking off (oleo extends, wheel leans out 7°).
3. Gear down and locked.
4. Retracting.
5. Gear up at the up-stop (tire flush with the fuselage side).

Use **Fig. 1 pose** to match the patent drawing, **Patent drawing** to toggle the underlay.

A 14-second square clip of the full cycle, made for sharing, is in [`media/F4F-Wildcat-gear-linkage.mp4`](media/F4F-Wildcat-gear-linkage.mp4).

Or open `docs/index.html` locally; it has no outside dependencies except a Google Font.

To check what's live after a push:

```sh
cd ~/workspace-wildcat/grumman-f4f-4-wildcat && scripts/deployment-status --watch
```

To rebuild the page after editing the template:

```sh
cd ~/workspace-wildcat/grumman-f4f-4-wildcat && python3 analysis/build_animation.py
```

## 3D model and photo matching

**Live:** https://sbecker11.github.io/grumman-f4f-4-wildcat/cad-animation.html

The printed parts run through all 116 steps of the gear's travel, from on the ground (oleo loaded) through touchdown to fully retracted, drawn in a blueprint style over the fuselage and the outlines traced from the kit's drawings (with the F4F-4's 4.5° wing dihedral). The right-hand panel holds everything to do with photos:

- **Photo:** pick one of 10 reference photos (picking one shows it); **Fit photo** shapes and zooms the view to the photo; drag the bar under the view to resize it.
- **Match points:** choose a landmark and click where it is in the photo (drag to adjust, Delete removes, Esc stops). With 4 or more points (6 or more, spread out, is better) the page solves for the camera that took the photo: its angle, height angle, distance and roll, plus the airplane's pitch and the photo's place and size. This is **estimating camera pose from approximated model structure**: the 3D points come from the CAD model and the traced kit drawings, not from a survey of the real airplane.
- **Hold pitch / on ground ↔ in air:** camera height and nose pitch trade off in such a fit, so parked photos hold pitch at the model's sitting attitude (10.7°, which agrees with side-view photos at 10.2° ± 1°) and keep the camera above the ground and within 300 ft. In-air photos leave pitch free, allow height angles of −89° to +89° and distances up to 1000 ft (long lenses).
- **Points table:** show or hide model points (⊕, attached to the model), placed points (×, your clicks) and solved points (○, where the model puts each point with the solved camera, with a dashed error line), plus point labels; the live **RMSE** is in photo pixels. Click any point for its name.
- **Undo (⌘Z, ⇧⌘Z redoes), Reset view, Save view, Auto-save:** each photo keeps its own undo history; Save view (and Auto-save) writes `docs/photo-views.js`, which the page loads on every reload. Unsaved work lives only in the browser, so save before reloading.

To rebuild the page after editing the template or the photo-matching files:

```sh
cd ~/workspace-wildcat/grumman-f4f-4-wildcat/cad && python3 build_animation.py
```

## Status

- [x] Identify the mechanism: two 4-bars in series (drive + guide), per the patent
- [x] Fit link lengths to patent Fig. 1 (agree within about 3% between the left and right legs)
- [x] Animate front and side views, with the up-stop and the oleo under load
- [x] Patent-only design: build lengths scaled from a 25 in wheel (0.781 in) with a 26 in wheel well
- [x] Printed parts + hardware list, STEP + STL export, full-sweep collision check (`cad/`)
- [x] Fit the gear to the kit's oval fuselage: 6° rake and 7.2 mm aft shift, wheel wells cut to the skin, retraction stopping at 97% so the tires sit flush
- [x] 3D page: blueprint-style animation with kit outlines (side and top views, canopy, propeller, control surfaces, 4.5° wing dihedral, tail wheel)
- [x] Camera pose estimated from matched points for all 10 reference photos (parked photos at the model's 10.7° ground attitude)
- [x] 8 parts (17 pieces, both legs) ordered in Tough Resin SLA (Craftcloud, Dec 22, 2026); drill sizes, wire lengths and backplate drilling positions in `cad/README.md`
- [x] Both legs linked by a pair of gears on the sheave shafts, and sprung oleos (CAD, full-sweep collision check, 3D page, bench sheet)
- [ ] Make the shaft plate; fit the gears and springs
- [ ] Test-fit the printed parts; tune the 0.15 mm gaps
- [ ] Knob, crank or motor on the long sheave shaft, and the up-stop
