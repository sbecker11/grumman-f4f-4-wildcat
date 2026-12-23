# Printed parts for the photo-fitted gear, 1:32

The gear is designed to match the real airplane at rest. The reference is US Navy photo **NH 97483**, a head-on shot of a parked F4F-3 (public domain, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Grumman_F4F-3_Wildcat_front_view,_in_1942-1943_(NH_97483).jpg)). The patent's proportions are no longer used. Units in all files are **mm**. The wheel is a 25 in tire at 1:32 (0.781 in), 0.2 in wide.

## What the photo gives

**Track narrowed (Dec 20):** the F4F-4 photos (e.g. imodeler front-best.jpg, scaled by the 25 in tire) show about 76 in, so the model now uses 78 in. The visible leg moved inward 2.62 mm as a rigid piece (strut directions unchanged) and the hidden pivots were refitted (`fit2.py` with `TRACK=78`).

**Stowed attitude from photos (Dec 21):** refit so the retracted wheel matches the LIFE right-side photo: axle 20° below horizontal and tire top tangent to the wing's lower surface (`fit2w.py`, `TILT_T=-20 TILTW=5 TOPW=20 WING_DZ=1.5 ANG=3 D3XMIN=1.75`, result `fit2_stow20.json`). Strut directions stay within 3° of the photo.

**Stance lowered 2.5 in (Dec 21):** in the kit's side-view drawing (instruction sheet p. 20, scaled to the official 28 ft 9 in overall length) the centre line (propeller axis) is 73.3 in above the tire bottoms with the gear drawn extended, so about 67.3 in loaded (the oleo compresses 6.0 in). The model had 69.8 in. The visible leg moved 1.99 mm up toward the belly as a rigid piece and the hidden pivots were refitted with the same stowed targets (`LEGDZ=1.99 BELLY_IN=36.69`, result `fit2_stance67.json`).

**Raked 6° forward (Dec 21):** the whole gear (both legs, the keel web E7 and the sheave shafts A) leans 6° forward, bottom forward, about the fuselage centre line, as the real oleo does in side view. Every link still swings in one plane, now tilted, so all the joints work as before; the round bulkhead stays exactly vertical, with its shaft-A holes drilled at 6°. The wells are cut around the leaned stowed wheel. The lean lowers the centre line 0.3 in (67.0 in above the ground). Code: `TILT_DEG` and `tilt()` in `assy2.py`; the sweep checks the leaned parts, and the page leans them with the same rotation.

**Kit outlines (Dec 22):** thick green outlines of the kit's side view (with the propeller, main gear, tail wheel and canopy) and top view (with the canopy), traced from the Trumpeter instruction sheet, page 20 (`kit_outline.json`, merged by `build_animation.py`). Both are scaled to the 28 ft 9 in overall length (273.8 mm), with the propeller hub tip on the centre line, 79.1 mm ahead of the backplane. The side view stands in the plane of symmetry; the top view lies flat at the centre line's height. The Kit outlines button hides them. Added since: the canopy as a wire frame (its bottom edge from the top view at the sill height of the side view, 21.6 mm above the centre line; the windscreen frame, two bows, the rear frame, the roof line and the side rails); a three-blade propeller in place of the drawing's two blades, each blade shaped like the side view's upper blade (47.0 mm radius, a 9.9 ft disc; the real one is 9 ft 9 in); and the top view's horizontal tail raised to the stabilizer's height in the side view (17.0 mm, 21.4 in above the centre line). Also two circles for the engine cowling: its front lip, 21.1 mm aft of the hub tip and 34.1 mm across (43 in), and its back at the cowl flaps' trailing edge, 48.9 mm aft and 47.7 mm across (60 in). Control surfaces as thin green lines: the rudder hinge (side view) and the elevator and aileron hinges with their end edges (top view; the elevators at the stabilizer's height). Also the split flaps from the bottom view: the outer and inner flap panels on each wing, with their hinge lines and end edges. Script: `kit_trace.py`. In the side view the drawing's main wheel lands on the model's wheel.

**Retraction stops 3% short (Dec 22):** the crank's travel is cut to 97% of the fitted travel, so the slider's fully retracted end is the old 97% position. The stowed tire's outer face now has its centre 0.71 mm inside the skin and its rim edges 0.87 mm (top) and 1.56 mm (bottom) proud, like the real airplane's exposed tires; the axle is 21.9° below horizontal. Clearance check: no overlaps in all 116 positions, closest gap 0.24 mm. The wells are re-cut around the new stowed wheel.

**Heavier sheave shafts and drive rods (Dec 22):** the two sheave shafts A, which carry the retraction torque, are now 1/16 in music wire (was 0.039 in), running in #52 drill holes in the bulkhead and in the drive rods. The drive rods (cranks) are wider: a 2.4 mm bar (was 1.6 mm), a 1.45 mm eye radius at A (the two shafts are only 3.2 mm apart, which caps it) and 1.30 mm at H; still 0.8 mm thick, so pin H stays short. Clearance check: no overlaps in all 116 positions; the two rods' shaft ends clear each other by 0.30 mm, and the rods clear the oleos by 1.18 mm.

**Wheel-well walls (Dec 22):** each well wall now runs out to the fuselage skin, its outer edge following the opening's outline (the green line), and is 1/8 in deep along the axle. It is still trimmed wherever the struts pass during the swing.

**Stowed wheel refitted to the oval fuselage (Dec 22):** with the gear up, both rim edges of the tire's outer face (top and bottom) now sit on the oval skin, 0.15 mm inside it; the face's centre is 1.95 mm in because the skin curves. The stowed axle is now 24.6° below horizontal (was 20°, from the LIFE photo with the round fuselage), and the wheel stows 1.6 mm further out and 1.3 mm higher, so the tire's top now reaches about 1.8 in above the wing's lower surface line used before. The gear-down position, track and stance are unchanged. Linkage refit: `fit_photo.py` with `OVAL=1 FL2W=20` (no tilt or wing-line target), warm-started from the previous design. Clearance check: no overlaps in all 116 positions, closest gap 0.15 mm. The keel pivot D3 rose 1.3 mm, so C36's strip and hood follow the keel web up (hood now 4.9 mm below the belly) and still nest with no overlaps.

**Kit part C36, the belly fairing (Dec 22):** added as a fixed part (`c36.py`). It has a front cap, a 2.95 mm strip on the centre line, and a teardrop hood that tapers to a point aft; it is 36.5 mm long with a 16.9 mm gap between the cap and the hood (measured from the part). Its tail is 95.0 mm aft of the propeller hub tip, where the kit's side view shows the belly bulge ending. It nests with the keel web E7: the web's two ears, which carry the lower-tube pivots D3 and D4, sit in the gap; the strip runs under the web's bottom edge at the same 6° slope; and the web's ends fit into sockets in the cap and the hood. The hood's front face is flush with the strip, 6.2 mm below the belly (the side view suggests about 5.3). Swept against every gear part through the full swing: no overlaps. The part's measured height, 0.492 in, isn't used: the side view shows much less depth below the belly, so part of that height probably sits inside the kit fuselage.

**Gear moved aft to match the kit profile (Dec 22):** leaning the gear about the centre line had swung the wheel 9 in ahead of the wheel in the kit's side view. The whole gear assembly, backplane included, now sits 7.2 mm (9.1 in at full scale) further aft, which amounts to leaning it about the axle. With the gear fully extended, as the drawing shows it, the wheel now lands on the drawing's wheel. Part-to-part clearances are unchanged because everything moved together; the wells are re-cut. The propeller hub tip is now 86.3 mm ahead of the backplane; the centre line and the kit outlines stay put. Code: `GEAR_AFT`, `to_air()` and `to_gear()` in `assy2.py`.

**Oval fuselage (Dec 21):** the fuselage shell is now an oval centred on the centre line: 62.0 in deep (the kit's side view) by 56.2 in wide, just wide enough to clear the kit backplate (55.3 in) inside the skin. The real fuselage is 55 in wide. The gear and the backplate are unchanged; only the shell, the wheel-well cut-outs and the belly slots were rebuilt (`RX`, `RZ` in `fus_mesh.py`). The top of the shell now reaches the fuselage top in the side and rear photos; the backplate's top stays about 4 in lower, as the kit's bulkhead does. The stowed tire sidewall stands at most 0.4 in proud of the narrower skin.

**Fuselage size check:** the official F4F-4 fuselage diameter is 4 ft 7 in (55 in). The kit's backplate measures 55.3 in wide by 57.8 in tall at full scale (56.1 × 58.7 in to the outside of the skin), so its width matches. The kit's side view shows the fuselage 61.9 in deep at the backplane station (it is taller than wide). The model's round fuselage, 60.7 in across, sits between the two: about right for depth and the centre line, 5.7 in wider than the real airplane.

Measured on the 3840 px original at 0.1034 mm per pixel on the model. The scale is the average of the tire diameter and the 38 ft span, which agree within about 8%.

| Full scale | From the photo | Model |
|---|---|---|
| Track, tire centre to centre | 84.6 in (narrowed to 78 in, see below) | 62.2 mm (78.3 in) |
| Belly to ground, loaded | 39.2 in (lowered to 37.0 in, see below) | 29.3 mm (37.0 in) |
| Centre line to ground, loaded | 69.8 in (lowered to 67.3 in, see below) | 53.4 mm (67.3 in) |
| Fuselage width at the gear | 60.7 in | round, 48.18 mm (1.897 in) diameter |

The visible joints are fixed to the photo in the loaded (on-the-ground) pose: oleo bottom **J1**, top of the knuckle **J2**, knuckle/lower-tube joint **J3**, the wheel, and the directions of the oleo, both upper tubes and the lower tube. The page shows an outline traced from the photo under the animated parts (front view, **Photo outline** button).

## The linkage (as seen in the photo)

- **Oleo** (one per side): from a hidden **crank** (sheave) near the top of the fuselage down to J1. 24.93 mm extended, 21.19 mm loaded (15% stroke).
- **Upper frame**: a rigid triangle pivoting on the keel inside the fuselage at **D4**, with eyes at J1 and J2. This is the photo's two upper tubes plus the short J1–J2 member. D4 to J1 is 19.50 mm.
- **Axle knuckle**: hinges on the upper frame at J2. J2 to J3 is 6.07 mm. The axle sits below and outboard of J3, as on the real airplane.
- **Lower tubes**: J3 to **D3**, 25.80 mm. D3 sits 2.95 mm below the belly, 2.77 mm either side of the centre line, where the photo's lower tubes point. It is carried by the **keel web E7** (below).
- **Crank**: 16.84 mm. It turns **130°** from gear down to gear up.

The hidden pivots (crank A, D4, D3) and the strut lengths were fitted by `fit2.py` (on top of `fit_photo.py`) so the gear folds into the round fuselage. The fit enforces these rules:
- every part clears the tires and the other leg;
- nothing crosses the skin except at a wheel well or the strut slot;
- the pivots sit on the plates;
- the stowed tire lies flush in the fuselage side.

`show3.py` prints the pivots and poses.

**Stowed**, the wheel sits in a side well just below the wing root, 20.0° from vertical (axle 20° below horizontal, outboard end down) with the top of the tire at the wing's lower surface, as in the right-side photo of a Wildcat in flight (LIFE) and the kit's cut-out, whose top edge is tangent to the wing-root fairing. Each well is a 0.844 in cutout, the tire plus 1/32 in all round, from 12° to 64° below horizontal; the well's cylinder is coaxial with the stowed axle. Below it, a strut slot 0.206 in wide (fore and aft) runs from 50° to 80° below horizontal.

## Regenerate

```sh
cd ~/workspace-wildcat/grumman-f4f-4-wildcat/cad && pip install cadquery shapely scipy numba && python3 fit2.py 2 120 && python3 export.py && python3 fus_mesh.py && for a in $(seq 0 4 115); do python3 sweep_chunk.py $a $((a+4)); done && python3 sweep_merge.py && python3 patch_fus.py && python3 build_animation.py
```

`fit2.py` writes `fit2_<seed>.json`. `geom.py` holds the chosen fit (seed 2) as literals. `sweep_chunk.py` runs the overlap/clearance sweep in chunks so it can run in parallel; `sweep_merge.py` collects them into `anim_data2.json`.

## How it goes together

Every pivot is a **0.039" (1 mm) music-wire** pin running fore and aft. The links sit in thin fore/aft **layers**, so they can't hit each other however far the gear folds. Distances are measured from the leg's centre plane:

| Layer | Distance from centre | What's in it |
|---|---|---|
| Centre | 0 to 1.98 mm | Oleo (1/16 cylinder over a sliding 0.020 in rod, on printed end fittings); knuckle web and axle boss |
| 1 | 2.13 to 2.93 mm | Knuckle side plates (J2 to J3); crank (driver rod, A to H), back side only |
| 2 | 3.08 to 3.88 mm | Upper frame (D4, J1, J2) |
| 3 | 4.03 to 4.83 mm | Lower tube links (D3 to J3) |
| Ears | 4.98 to 5.98 mm | Ears of the keel web E7 (carrying D3 and D4), fore and aft of the links |

The upper frames have a bearing boss that runs on the web ears. The knuckle has bosses at J3 that the lower-tube links bear on. Each member is a fore/aft **pair**, except the crank: every photo of the real airplane shows a **single driver rod** per side, so there is one crank per leg, **right behind the oleo**, glued to the sheave shaft at A; the shaft runs aft from it and turns in the round bulkhead. Pin H runs from the crank through the oleo cap (5 mm, so it stays stiff). The crank is painted violet so it stands out. The wheel rims are painted white.

**Oleo:** a working slide. The 1/16" tube cylinder (15.50 mm) is glued onto the cap. The 0.020" music-wire piston is glued 1 mm deep into the foot and shows 15.45 mm. It travels 3.55 mm from extended to fully loaded. There's no spring yet, so the model sits at full load under its own weight.

## Bulkhead and keel web E7

There is no spine web (removed Dec 20): the sheave shafts A turn in the round bulkhead alone.

- **Round bulkhead**: one disc just inside the skin, **aft of the wheel wells**, its front face 11.0 mm aft of the gear's centre plane. It needs no wheel notches. The sheave shafts A pass through it, so the drive can sit behind it.
- **Keel web E7**: like the kit's part E7, a vertical web on the centre line, **0.882 in (22.4 mm) long**, 1.0 mm thick, running forward from the bottom of the bulkhead at right angles to it. It reaches 4.9 mm below the belly. Its two ears, in the planes fore and aft of the links, carry both legs' lower-tube pivots D3 and upper-frame pivots D4.

The webs' size and position are otherwise free, since everything here is fabricated. The kit's own E7 can stand in for the keel web if its holes are redrilled. The lightened triangular fins in the photo belong to the lower frames (kit part C35), not to the keel.

## Printed parts (`print/`, STEP and STL; run `export.py`)

| Part | Qty |
|---|---|
| crank / driver rod, 16.84 mm pin to pin | 2 |
| upper frame, triangle D4–J1–J2, D4 to J1 19.50 mm, with a clearance notch in the D4–J2 bar for the knuckle's J3 boss at gear-up (2 with the boss aft, 2 with it fore) | 4 |
| lower tube link, 25.80 mm pin to pin | 4 |
| oleo cap (carries the 1/16 cylinder) | 2 |
| oleo foot (socket for the 0.020 rod) | 2 |
| axle knuckle | 2 |
| round bulkhead, just inside the skin, aft of the wheel wells (hole for each sheave shaft) | 1 |
| keel web E7 (see below) | 1 |

Order in a high-detail resin (SLA). Holes are printed at **1.0 mm**, which is the service minimum. Drill each one to **#60 (0.040")** with a pin vise for a free fit on the 0.039" wire.

## Hardware

| Item | Stock | Qty | Length |
|---|---|---|---|
| Pin H (crank to oleo) | 0.039" music wire | 2 | 5.06 mm |
| Pin J1 (oleo foot, upper frame) | 0.039" music wire | 2 | 7.77 mm |
| Pin J2 (knuckle hinge) | 0.039" music wire | 2 | 7.77 mm |
| Stub pin J3, glued in the knuckle | 0.039" music wire | 4 | 3.54 mm |
| Stub pin D4, glued in E7's ears | 0.039" music wire | 4 | 2.90 mm |
| Stub pin D3, glued in E7's ears | 0.039" music wire | 4 | 1.95 mm |
| Shaft A (sheave), from the front of the crank through the bulkhead, plus whatever the drive needs | 0.039" music wire | 2 | 10.89 mm + drive |
| Wheel axle | 0.039" music wire | 2 | about 7.3 mm |
| Oleo cylinder | 1/16" tube | 2 | 15.50 mm |
| Oleo piston rod | 0.020" music wire | 2 | 16.45 mm (1.0 mm of it in the foot) |

## Tweaks to revisit after test-fitting in the kit

More adjustments are expected once the built gear is fitted into the Trumpeter fuselage. Noted so far:

- **Stowed tire should sit slightly proud.** When fully retracted, both outer rim edges of each tire should be flush with the fuselage skin, or up to 1/32 in (0.79 mm) outside it. Now the upper edge is 1.47 mm inside and the lower edge 0.30 mm outside (tilt 20.8 deg). Stopping the crank early can't fix it, because the edges stay about 1.8 mm apart. The stowed tilt is about 5 deg off the skin's slope there. Fix: refit the hidden pivots with a stowed target of both rim edges at the skin + 0.79 mm, keeping the photo-matched down pose, then rerun the sweep (about 1 hour). Stopping the crank early does **not** meet this goal: it only moves the wheel along its path, and the edges stay 1.8 to 2.8 mm apart (at about 98.5% of the travel they are about 1 mm inside and 1.2 mm outside). Only the refit makes both edges equally proud.
- **Kit backplate geometry.** The bulkhead now matches the kit's backplate size (1.7265 x 1.8055 in). The kit puts each leg's chain-driven sheave about 15.5 mm off centre and about 5 mm above the middle, but the fitted crank pivot A is 2.5 mm off centre. This is kept deliberately for now; revisit if the drive has to use the kit's chain layout.

## Not done yet

- Possible future extension, parked: a keel fitting that retracts with the gear, so the lower pivots and the photo's triangular covers fold up inside the fuselage in flight. See `experiments/moving-keel/README.md` (prescribed motion: promising) and `experiments/keel-rocker/README.md` (a real rocker mechanism: blocked by collisions around the crank shaft and D4).

- The drive (a sheave or crank arm on shaft A) and the up-stop at 130°.
- Cutting the wheel wells and strut slots into the kit fuselage at the positions shown in the animation (`fus_mesh.py` builds the shell, wells and slots).
- Re-running `export.py` for the new printed parts (`print/` still holds the old patent-based parts).

## Matching a photo by points (Dec 23)
Pick a photo, turn on Show photo, then use **Match points** under the photo camera sliders: choose a landmark, click where it is in the photo (drag to adjust, Delete removes, Esc stops placing). With 4+ points (6+ recommended, spread out) the solver fits the camera angle, height, distance, roll and pitch plus the photo's place and size; lines show each point's error. The points, the fitted camera and the photo placement (`sim`) are saved with the view in docs/photo-views.js. Click "Photo placed by matched points" to go back to the wheel/backplane anchors.
Files in cad/photo_points/: landmarks.json (23 named points; gear points have a position per gear step) from gen_landmarks.py (reads the built page headless), solve.js (LM solver, `node test.js`), points.js/points.css (the panel); build_animation.py inlines them. Height and nose pitch trade off against each other in near head-on/tail-on photos; the solver keeps the fit nearest the starting view.
- Elevator hinge lines (kit_outline.json thin3[1], thin3[2]) are trimmed to the stabilizer outline by `python3 elev_clip.py` (rerun it after kit_trace.py).
- Wing dihedral: `python3 wing_dihedral.py` tilts the traced wing outline, flap/aileron lines and wingtip landmarks up 4.5° about the wing root (24.4 mm out). Runs once; rerun after kit_trace.py + elev_clip.py.
