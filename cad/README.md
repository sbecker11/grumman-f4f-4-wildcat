# CAD for the 1:32 retractable gear

**The standard design is in [`standard/`](standard/README.md).** Its printed parts, for the next order, are in [`print/standard/`](print/standard/README.md), and its bench sheet is `print/bench-sheet-standard.pdf`. The files directly in this folder, and everything below, belong to the **earlier design whose parts were ordered on Dec 22, 2026**. It is kept as "Ordered parts (Dec 22)" on the 3D page.

# The parts ordered Dec 22

The gear is designed to match the real airplane at rest. The reference is US Navy photo **NH 97483**, a head-on shot of a parked F4F-3 (public domain, [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Grumman_F4F-3_Wildcat_front_view,_in_1942-1943_(NH_97483).jpg)). The patent's proportions are no longer used. Units in all files are **mm**. The wheel is a 25 in tire at 1:32 (0.781 in), 0.2 in wide.

**Ordered set (Dec 22, 2026):** 8 parts, 17 pieces, in Tough Resin (SLA) through Craftcloud, due Dec 29 to Jan 1. They are the files in `print/`. The sections from **The linkage** to **Hardware** describe that set, with every size taken from the CAD (`geom.py`, `parts2.py`, `assy2.py`). The dated entries just below are a history: where an older entry gives a different number, the later sections win.

**Linked legs and sprung oleo (Dec 25):** nothing used to connect the two legs, and nothing stopped the oleo from pulling apart. Now the two sheave shafts carry a pair of equal gears behind the bulkhead, so moving one wheel moves the other, and a spring inside each oleo is glued at both ends. To suit stock gears the shafts moved 0.40 mm outboard each (3.20 to 4.00 mm apart) and the crank angles were re-solved: the gear-down and gear-up wheel positions are unchanged, and mid-swing the wheel shifts by at most 0.2 mm. **None of the ordered parts changed.**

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

**Fuselage width and wall measured on the kit (Dec 26):** calipers give the backplate 44.42 x 45.79 mm and the fuselage wall 1.12 mm, and the backplate fits flush inside the fuselage. So the shell is now 46.66 mm wide (58.8 in at full scale; it was 44.65 mm) with a 1.12 mm wall (it was 0.35 mm), in all designs (`RX`, `SKIN` in `fus_mesh.py`). The depth is still the side view's 49.21 mm. That leaves about 1.2 mm above the backplate, although the part itself fits flush, so the shell may be up to 1.2 mm too deep: check it at the dry fit. The backplate now rests on the inside of the belly skin, 0.25 mm higher than before, so heights measured from its bottom edge are 0.25 mm less. The older figures in the next paragraph and above are from before this.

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

- **Oleo** (one per side): from a hidden **crank** (sheave) near the top of the fuselage down to J1. 23.66 mm extended, 20.11 mm loaded (15% stroke, 3.55 mm).
- **Upper frame**: a rigid triangle pivoting on the keel inside the fuselage at **D4**, with eyes at J1 and J2. This is the photo's two upper tubes plus the short J1–J2 member. D4 to J1 is 20.02 mm, D4 to J2 is 27.07 mm.
- **Axle knuckle**: hinges on the upper frame at J2. J2 to J3 is 6.07 mm. The axle sits below and outboard of J3, as on the real airplane.
- **Lower tubes**: J3 to **D3**, 27.27 mm. D3 sits about 1 mm below the oval belly, 1.75 mm either side of the centre line. It is carried by the **keel web E7** (below).
- **Crank**: 17.87 mm, on sheave shafts 2.00 mm either side of the centre line. It turns **118.1°** from gear down to gear up (97% of the fitted travel).

The hidden pivots (crank A, D4, D3) and the strut lengths were fitted by `fit2.py` (on top of `fit_photo.py`) so the gear folds into the round fuselage. The fit enforces these rules:
- every part clears the tires and the other leg;
- nothing crosses the skin except at a wheel well or the strut slot;
- the pivots sit on the plates;
- the stowed tire lies flush in the fuselage side.

`show3.py` prints the pivots and poses.

**Stowed**, the wheel sits in a side well just below the wing root, 21.9° from vertical (axle 21.9° below horizontal, outboard end down), close to the 20° in the right-side photo of a Wildcat in flight (LIFE) and the kit's cut-out, whose top edge is tangent to the wing-root fairing. Each well is a 0.844 in cutout, the tire plus 1/32 in all round, from 12° to 64° below horizontal; the well's cylinder is coaxial with the stowed axle. Below it, a strut slot 0.206 in wide (fore and aft) runs from 50° to 80° below horizontal. The well and slot angles date from the round fuselage (Dec 21); before cutting the kit, take them from the current model (`fus_mesh.py`).

## Regenerate

`geom.py` is the source of the geometry: it holds the final Dec 22 fit as literals. `fit2.py` and the `fit2_*.json` files are earlier steps toward it. The last refit's script and result (`fit2w.py`, `ov1.json`) are not in the repo, so that fit can't be rerun from here.

Printed parts (writes STEP, STL and `parts.json` to `out/print/`, and leaves the ordered files in `print/` alone):

```sh
cd ~/workspace-wildcat/grumman-f4f-4-wildcat/cad && pip install cadquery shapely && python3 export_print.py
```

Clearance sweep and the 3D page:

```sh
cd ~/workspace-wildcat/grumman-f4f-4-wildcat/cad && pip install cadquery shapely scipy numba && python3 fus_mesh.py && for a in $(seq 0 4 115); do python3 sweep_chunk.py $a $((a+4)); done && python3 sweep_merge.py && python3 patch_fus.py && python3 build_animation.py
```

`sweep_chunk.py` runs the overlap/clearance sweep in chunks so it can run in parallel; `sweep_merge.py` collects them into `anim_data2.json`. The older `export.py` no longer runs: it still asks for part names from before the upper frame became a triangle.

**One viewer, one geometry file per design:** `build_animation.py` writes the shared viewer (`docs/gear-viewer.js` and `.css`, from `viewer/`), the page `docs/cad-animation.html`, and one file per gear design in `docs/gear-data/`. The page's dropdown lists every file in that folder, and `cad-animation.html?gear=<id>` opens one directly. The dropdown can also load a geometry file from disk. The viewer remembers its state between runs in the browser's `localStorage`, key `f4fViewer`: one readable JSON object with the gear design, gear position, camera, selected part and every button (described near the end of `viewer/viewer.js`). `viewer/shell.js` is the page frame, which stays up while geometries load. To add a design, give its folder in `experiments/` a `design.json`, `landmarks.json` and `anim_data2.json`, then run the build. All designs sit in the same airplane; for the keel slider, `experiments/keel-slider/to_airplane.py` does that.

**Wheel-well contact marks:** `build_animation.py` finishes by running `well_hits.py`, which works out where rods or joints cut the wheel-well edge and writes `docs/well-hits.js`. It needs `numpy`, `trimesh`, `rtree` and `manifold3d`. After changing the gear geometry any other way, run `python3 cad/well_hits.py` yourself.

**Keel housing contact (Dec 28):** the same script checks the moving gear against the kit's belly fairing (C36) and the belly skin within 8 mm of the centre line. No design touches the fairing. In the Dec 22 design the aft lower struts cut into the belly skin beside the keel at every position, and the fore ones from about 59% retracted (at most 2 and 1.6 mm³ each). The standard design touches neither. It also checks the rest of the fuselage skin, leaving out contact within 2 mm of the wheel-well edge, which the well's own check covers. In the Dec 22 design the drive crank arm, oleo top and hinge pin H cut the upper side skin from about 31% retracted; in the keel slider design from about 40%; the standard design is clear. The model's belly slots only approximate the kit's, so check this spot on the real parts. A design without the fairing in its own geometry gets the kit's, on the 3D page and in this check.

## How it goes together

Every pivot is a **0.039" (1 mm) music-wire** pin running fore and aft, except the two sheave shafts A, which are **1/16" (1.59 mm)** brass rod (so pin A can be drilled through them). The links sit in thin fore/aft **layers**, so they can't hit each other however far the gear folds. Distances are measured from the leg's centre plane:

| Layer | Distance from centre | What's in it |
|---|---|---|
| Centre | 0 to 1.98 mm | Oleo (3/32 cylinder over a sliding 1/16 piston, on printed end fittings); knuckle web and axle boss |
| 1 | 2.13 to 2.93 mm | Knuckle side plates (J2 to J3); crank (driver rod, A to H), back side only |
| 2 | 3.08 to 3.88 mm | Upper frame (D4, J1, J2) |
| 3 | 4.03 to 4.83 mm | Lower tube links (D3 to J3) |
| Ears | 4.98 to 5.98 mm | Ears of the keel web E7 (carrying D3 and D4), fore and aft of the links |

The upper frames have a bearing boss that runs on the web ears. The knuckle has bosses at J3 that the lower-tube links bear on. Each member is a fore/aft **pair**, except the crank: every photo of the real airplane shows a **single driver rod** per side, so there is one crank per leg, **right behind the oleo**, pinned and glued to the sheave shaft at A; the shaft runs aft from it and turns in the kit's round backplate. Pin H runs from the crank through the oleo cap (5 mm, so it stays stiff). The crank is painted violet so it stands out. The wheel rims are painted white.

**Oleo:** a sprung slide made of tubes that nest. Measured with the oleo at rest, pin H to pin J1 is 23.66 mm.

- **Cylinder:** 3/32" tube, 16.56 mm. It slips 0.85 mm over the printed cap's barrel and is glued there.
- **Piston:** 1/16" tube, 9.74 mm, sliding in the cylinder. It butts on the printed foot and is held by a 1/32" wire core, 7 mm long: 1 mm in the foot's socket, the rest glued inside the piston.
- **Spring:** Lee Spring [CI 007A 05 S316](https://www.leespring.com/product/compression-spring-ci007a05s316-stainless-steel-type-316), 316 stainless: 1.45 mm outside (0.057"), 9.53 mm long (0.375"), 0.18 mm wire (0.007"), 0.298 N/mm (1.7 lb/in). It sits inside the cylinder. One end is glued to the cap's plug, the other to the top of the piston, so it carries the weight and also pulls the oleo back together. Keep glue off the coils between.
- **Travel:** 3.55 mm to the full-load pose, where the cylinder stops 0.4 mm short of the foot's shoulder. That takes 1.06 N (108 g) per leg and leaves the spring about 6.0 mm long, well clear of its 3.02 mm solid length. A lighter model settles less, about 1 mm for every 30 g on a leg. If it sits too high, the softer CI 006A 05 is the same size, at 0.19 N/mm in music wire and about 0.16 in stainless.

## Bulkhead and keel web E7

There is no spine web (removed Dec 20): the sheave shafts A turn in the round bulkhead alone.

- **Round bulkhead: the kit's own backplate**, not a printed part. It stands exactly vertical, **aft of the wheel wells**, its front face 11.0 mm aft of the gear's centre plane, and needs no wheel notches. The sheave shafts A pass through it, so the drive can sit behind it.
- **Keel web E7**: printed. Like the kit's part E7, a vertical web on the centre line, **0.882 in (22.4 mm) long**, 1.0 mm thick, running forward from the bottom of the bulkhead. It leans 6° with the rest of the gear, parallel to the sheave shafts. At its lowest it reaches 4.1 mm below the oval belly. Its two ears, in the planes fore and aft of the links, carry both legs' lower-tube pivots D3 and upper-frame pivots D4. It nests in kit part C36: the CAD gives C36's cap and hood a socket each for the web's ends, which have to be cut in the kit part.

**Shaft gears:** two brass spur gears, **module 0.2, 20 teeth** (4.0 mm pitch diameter, 4.4 mm outside), one on each sheave shaft behind the bulkhead. The legs mirror each other, so their shafts turn in opposite directions, as meshing gears do. The CAD uses the gear picked on eBay (item 166893526439, option 0.2MX20TXOD4.4XA1.48XH2.5): 2.5 mm wide, with a 1.48 mm hole to open to 1/16" (1.59 mm). Turning either shaft drives both legs, so one shaft can be left long as the drive.

**Pin A, drive rod to shaft (Dec 25):** glue alone would have to hold about 13 N·mm on only 0.8 mm of contact, so each drive rod is also pinned to its shaft. A 1/32" steel wire goes through the shaft 1.25 mm from its front end, runs along the drive rod's back face and is bent forward through a 1/32" hole 4.0 mm from A. The shafts are 1/16" **brass rod**, because music wire is too hard to drill. Nothing is soldered: the gears are fixed with slow epoxy, where the glue is under about a third of that stress. In the CAD the pin clears every other part by at least 1.2 mm in all 116 positions. Drill guide, patterns and steps: `print/drive-rod-template.pdf`.

**Kit backplate photo (Dec 26):** the 3D page can lay a photo of the kit's own backplate over the front of the modelled one (**Kit backplate photo** button), at the size of the real part: 44.42 mm wide (calipers, just below the side stubs) x 45.79 mm tall. The modelled plate has the same size. Green rings mark where the design's sheave shafts pass through. The kit's outer sprockets (yellow dots) are about 15.6 mm off centre and 25.7 mm above the bottom edge; the standard design puts its shafts through them, 0.64 mm up and out of centre. Made by `cad/plate_photo.py`.

**Lock pins (Dec 25):** the parked weight pushes both drive rods up, the way they fold, and the gears do not resist that because both legs move together. So each leg has a removable pin, a 0.039" wire pushed in from behind, parallel to the shafts, through the backplate and a #60 hole in the drive rod **15.0 mm from A**. A second pair of backplate holes takes the same two pins with the gear up, and serves as the up-stop.

| Lock hole in the backplate | Either side of the centre line | Above the bottom edge, front / back face |
|---|---|---|
| Gear down | 14.43 mm | 18.7 / 18.5 mm |
| Gear up | 3.55 mm | 42.0 / 41.9 mm |

With the pins in, the shafts and gears carry no twist from the weight, and the drive rod's peak bending is about 84% lower. Each pin takes about 0.9 N and bends about 0.02 mm. A pad (three layers of 0.030" styrene, 13.1 x 5.3 mm, shared by both pins) lengthens the two gear-up holes so the pins cannot tilt. The gear-down holes have no pads since Dec 26, so there the pins are guided only by the backplate and the drive rods. Mark the backplate holes through the drive rods in the dry fit instead of by measurement, so they match the gear as built. Checked in the CAD: with the gear down the pins clear everything else by 1.6 mm; gear up, 0.7 mm (oleo cylinder). They must be reachable from behind the backplate after the fuselage is closed.

**Brass drive rods (optional, for the final build):** same outline as the printed `drive_rod_crank`, cut from 1/32" brass strip. They are about 50 times stiffer sideways and do not creep under the parked load. Dry-fit with the printed ones first.

**Shaft plate:** a small printed wedge (`print/shaft_plate`, 16.0 x 9.2 mm, 1.5 to 2.5 mm thick) glued to the back of the backplate. It holds the shafts 4.00 mm apart and leaning 6°, gives the gears a face square to the shafts, and is the drill guide for the backplate. It was **not** in the Dec 22 order.

| Position on the kit backplate | |
|---|---|
| Plate, side to side | centred on the vertical centre line |
| Plate's bottom edge above the backplate's bottom edge | 22.2 mm, TOP edge up |
| Shaft plate's centre above the backplate's centre | 3.95 mm (3.36 mm above the blue dot on the 3D page, which marks the fuselage centre line, 0.59 mm above the backplate's centre) |
| Shaft holes, either side of the centre line | 2.00 mm (4.00 mm between hole centres) |
| Shaft holes above the backplate's bottom edge | 27.1 mm on the front face, 26.9 mm on the back |
| Drill | **#52** (0.0635 in, 1.61 mm), 6° off square, sloping down toward the tail |

Drill from the **back**, through the shaft plate's holes, with the front pressed against scrap wood. The holes come out through raised detail around the kit's upper chain. The two molded sprockets 7 mm lower are also 4 mm apart, but they are not the drill points. The bench sheet shows the back face.

The heights assume the backplate (45.79 mm tall) rests on the inside of the belly skin. They are 0.25 mm less than on the printed bench sheet and in `print/shaft-plate-template.pdf`, which were made before the kit was measured. Settle the height at the dry fit, before drilling.

**Shaft plate from sheet styrene (the plan, Dec 25):** three layers of 0.030" styrene glued together (2.29 mm) replace the printed wedge. The plate is flat, so the 6° lean comes from drilling it tilted. `print/shaft-plate-template.pdf` has three full-size drilling templates and the steps. Each gear needs a washer cut from the same sheet (0.76 mm), so the short sheave shaft is 15.7 mm instead of 15.2 mm. Checked in the CAD: the shafts pass through cleanly, the gears clear the plate by at least 0.7 mm, and 0.5 mm of shaft is left behind them. The 3D page shows this plate in white, and the brass shafts and gears in gold. The printed wedge (`shaft_plate()`) is only the alternative.

**Shaft bearings without any plate:** drill the two holes oversize, 1/8", and use two 5 mm lengths of 3/32" tube as bearings (a 1/16" shaft runs in it). Put the shafts, bearings and both gears in place with the legs pinned to the keel web, press the gears together with a strip of thin paper between the teeth, then epoxy the bearings into the holes. The gears themselves set the spacing. Keep epoxy off the shafts, and pull the paper out afterwards.

The lightened triangular fins in the photo belong to the lower frames (kit part C35), not to the keel.

## Printed parts (`print/`, STEP and STL; made by `export_print.py`)

These are the files that were ordered, except the last one. Sizes are the bounding box.

**At the bench:** `print/bench-sheet.pdf` is a one-page printout of the drill sizes, wire lengths, pin order, backplate drilling drawing (full size) and assembly steps. Print it at 100%.

**Steps in 3D:** both bench sheets link each assembly step to its 3D view, on screen and by a QR code. The steps and their views are in `build_steps.json`; `step_links.py` adds them to the sheets and to the main README's table.

**When the parts arrive:** `print/fit-test-checklist.pdf` (2 pages, from `fit_test_checklist.py`) covers checking, measuring and dry-fitting one leg first, with a full-size template for swinging it on a test block.

That sheet is for the parts ordered on Dec 22 only. The standard design has its own, `print/bench-sheet-standard.pdf` (2 pages), made from the CAD by `standard/bench_sheet.py`: run it again after any change to that design.

| File | Part | Qty | Size (mm) | After printing |
|---|---|---|---|---|
| `drive_rod_crank` | Drive rod (crank) A–H, 17.87 mm pin to pin | 2 | 20.6 × 2.9 × 0.8 | Large hole (A) **#52**; small hole (H) #60 |
| `upper_frame_aft` | Upper frame, triangle D4–J1–J2 with a bearing boss at D4; clearance notch in the D4–J2 bar for the knuckle's J3 boss at gear-up | 2 | 28.9 × 6.5 × 1.9 | Three holes #60 |
| `upper_frame_fore` | Mirror image: the same, with the boss on the other face | 2 | 28.9 × 6.5 × 1.9 | Three holes #60 |
| `lower_link` | Lower tube link D3–J3, 27.27 mm pin to pin | 4 | 29.5 × 2.2 × 0.8 | Two holes #60 |
| `axle_bracket` | Axle knuckle J2–J3 with the axle boss | 2 | 14.9 × 8.1 × 2.8 | Pin holes and axle bore #60 |
| `oleo_cap` | Oleo cap, carries the 3/32" cylinder on its barrel | 2 | 3.5 × 2.2 × 1.9 | Cross hole #60 |
| `oleo_foot` | Oleo foot, 1.0 mm deep socket for the 1/32" core | 2 | 3.1 × 2.2 × 1.9 | Cross hole #60; test-fit the 1/32" wire in the socket |
| `keel_web_e7` | Keel web with pivot ears | 1 | 22.4 × 11.1 × 7.5 | Ear holes #60 |
| | **Total ordered** | **17** | | |
| `shaft_plate` | Shaft plate, still to be made | 1 | 16.0 × 9.2 × 2.5 | Two holes #52 |

Left and right legs use the same parts. Each leg takes one `upper_frame_aft` and one `upper_frame_fore`. Don't go by the file names, which are CAD labels: place each frame so its **boss faces outward, against the keel web's ear**, and its J2 corner points to that leg's wheel. Only one of the two fits each position. The left leg's drive rod is the right one flipped over.

Pin holes are printed at **1.0 mm**, the service minimum; open them to **#60 (0.040")** with a pin vise for a free fit on the 0.039" wire. The sheave-shaft holes are printed at 1.61 mm; clean them out with **#52 (0.0635")**. The links run 0.15 mm apart: where layers bind, sand the flat faces rather than the holes.

## Hardware

| Item | Stock | Qty | Length |
|---|---|---|---|
| Pin H (crank to oleo cap) | 0.039" music wire | 2 | 5.07 mm |
| Pin J1 (oleo foot, upper frame) | 0.039" music wire | 2 | 7.77 mm |
| Pin J2 (knuckle hinge) | 0.039" music wire | 2 | 7.77 mm |
| Stub pin J3, glued in the knuckle | 0.039" music wire | 4 | 3.54 mm |
| Stub pin D4, glued in E7's ears | 0.039" music wire | 4 | 2.90 mm |
| Stub pin D3, glued in E7's ears | 0.039" music wire | 4 | 1.95 mm |
| Wheel axle | 0.039" music wire | 2 | 7.3 mm |
| Sheave shaft A, from the front of the crank to 1 mm behind the gears | 1/16" brass rod | 2 | 15.7 mm with the styrene plate (15.2 mm with the printed one); leave one long as the drive |
| Oleo cylinder | 3/32" tube, 0.014" wall | 2 | 16.56 mm |
| Oleo piston | 1/16" tube, 0.014" wall | 2 | 9.74 mm |
| Pin A (crank to sheave shaft) | 1/32" music wire | 2 | about 7 mm with one end bent 90°; cut longer and trim |
| Lock pin | 0.039" music wire | 2 | 20 mm plus a bent handle; the same two pins serve gear down and gear up |
| Piston core | 1/32" music wire | 2 | 7.0 mm (1.0 mm of it in the foot) |
| Oleo spring | Lee Spring CI 007A 05 S316, 1.45 mm outside, 0.18 mm wire | 2 | 9.53 mm, used as supplied |
| Shaft gear | brass, module 0.2, 20 teeth | 2 | 2.5 mm wide; 1.48 mm hole opened to 1/16" |
| Washer between the knuckle and the tire | 0.4 mm thick, for a 1 mm axle | 2 | |

The 0.039" pins and axles add up to about 90 mm of wire for both legs, before saw cuts and spares.

From the kit: the wheels, the round backplate and the belly fairing C36.

Tools: #60, #52, 1/16" and 1/32" drill bits, a pin vise, 400–600 grit sandpaper on a flat surface.

## Tweaks to revisit after test-fitting in the kit

More adjustments are expected once the built gear is fitted into the Trumpeter fuselage. Noted so far:

- **Stowed tire should sit slightly proud.** The goal is both rim edges of the tire's outer face flush with the fuselage skin, or up to 1/32 in (0.79 mm) outside it. With the fuselage as measured on Dec 26, the ordered set's top edge is 0.2 mm inside and its bottom edge 1.1 mm outside, with the face's centre 1.5 mm inside. Moving the crank's stop can't make both edges equal, because it only moves the wheel along its path; that takes a refit of the hidden pivots, keeping the photo-matched down pose, and a new sweep. Measure the real parts in the kit first.
- **Kit backplate geometry.** The bulkhead now matches the kit's backplate size (44.42 x 45.79 mm). The kit puts each leg's chain-driven sheave about 15.5 mm off centre and about 5 mm above the middle, but the fitted crank pivot A is 2.00 mm off centre and 4.4 mm above the middle. This is kept deliberately for now; revisit if the drive has to use the kit's chain layout.

## Not done yet

- Possible future extension, parked: a keel fitting that retracts with the gear, so the lower pivots and the photo's triangular covers fold up inside the fuselage in flight. See `experiments/moving-keel/README.md` (prescribed motion: promising) and `experiments/keel-rocker/README.md` (a real rocker mechanism: blocked by collisions around the crank shaft and D4).

- Making the shaft plate from styrene, and fitting the gears and springs.
- A knob, crank or motor on the long sheave shaft, (the lock pins now hold the gear down and up).
- Fitting the finished gear into the kit. The kit's fuselage already has its wheel wells and slots, so nothing is cut; the model's wells and slots (`fus_mesh.py`) are an approximation of them. The fit is tried in the two fuselage halves before they are joined.
- New assembly files: the STEP files in `assembly/` are from Dec 19 and show the old patent-based gear, not the ordered parts. The current motion is on the 3D page.

## Matching a photo by points (Dec 23)
Pick a photo, turn on Show photo, then use **Match points** under the photo camera sliders: choose a landmark, click where it is in the photo (drag to adjust, Delete removes, Esc stops placing). With 4+ points (6+ recommended, spread out) the solver fits the camera angle, height, distance, roll and pitch plus the photo's place and size; lines show each point's error. The points, the fitted camera and the photo placement (`sim`) are saved with the view in docs/photo-views.js. Click "Photo placed by matched points" to go back to the wheel/backplane anchors.
Files in cad/photo_points/: landmarks.json (23 named points; gear points have a position per gear step) from gen_landmarks.py (reads the built page headless), solve.js (LM solver, `node test.js`), points.js/points.css (the panel); build_animation.py inlines them. Height and nose pitch trade off against each other in near head-on/tail-on photos; the solver keeps the fit nearest the starting view.
- Elevator hinge lines (kit_outline.json thin3[1], thin3[2]) are trimmed to the stabilizer outline by `python3 elev_clip.py` (rerun it after kit_trace.py).
- Wing dihedral: `python3 wing_dihedral.py` tilts the traced wing outline, flap/aileron lines and wingtip landmarks up 4.5° about the wing root (24.4 mm out). Runs once; rerun after kit_trace.py + elev_clip.py.
- Belly fairing: `python3 kit_fairing.py` makes the side view's belly line follow the bottom edge of kit part C36 (58.5 to 95.0 mm aft of the hub tip), from the same dimensions as `c36.py`. Safe to run again; run it after the scripts above.
