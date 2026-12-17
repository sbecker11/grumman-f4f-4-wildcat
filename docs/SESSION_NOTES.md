# Session notes: F4F-4 Wildcat retractable main gear

Working notes from the design session on 2026-12-16. They cover the goal, what was learned, and what's next.

## Goal

Make the main gear of the **Trumpeter 1/32 F4F-4 Wildcat** (kit 02223) retract like the real one:

- **Struts:** hobby aluminum tube (K&S telescoping sizes, in 1/32" steps) wherever possible.
- **Joints:** 3D-printed, especially the joints of the 4-bar linkage.
- **Geometry:** taken from the actual kit parts, measured with iGaging OriginCal 0–6" digital calipers (0.001" resolution).
- **Deliverables:** an interactive animation (done), then a STEP assembly and printable joint STLs.

## Kit parts involved

From instruction step 13 (main undercarriage assembly) and the labeled parts photo:

| Part | What it is |
|---|---|
| **C28** | The whole gear truss in **one piece**: both legs (D-shaped top pin, oleo, cranked knee, L-shaped axle end with stub), the cross-member, two diagonal rods per side, two triangular gussets, and a center block where the rods meet. Molded rigid in the gear-down pose. |
| **C35** | Slotted bar with lightening holes, a fork at one end and thin rods. Attaches behind the knees. |
| **E25** | V-shaped pair of braces joined at a center block (fore-aft drag braces). |
| **E7** | Center fitting / bracket. |
| **C29, C30, C33 + tire** | Wheel (two hub halves, hub core, tire). Stays kit plastic. |
| **E26** | Gear-bay floor (step 6) with the **retraction chain and sprockets molded in**. |
| **E10** | Vertical frame with two posts rising from E26. |
| **E12** | Arms with round collars at both ends. Probably the crank (unconfirmed). |
| **E20, E13, E16, E17** | Engine-mount ring and truss on the front of the bay. Not part of the gear. |

Step 21 shows the finished gear going in belly-up, with C28's top pins pushed into holes behind the engine. The kit never shows anything moving.

Rough sizes read off the C28 photo (about ±0.05", to check against caliper readings): top pin to top pin about 1.38"; outer axle stub to stub about 2.25"; leg from top-pin tip to knee about 2.17".

## How the real gear works (US 1,859,624)

The Wildcat's gear is Leroy Grumman's FF-1 design, carried through the F3F. The patent text and the 300-dpi drawing sheet give the mechanism:

- **Jointed strut:** upper part **6** and lower part **5**, joined by **hinge 16**. Part 5 may contain a hydraulic shock absorber; it is the **oleo strut**. Gear down, 5 and 6 form one straight column. The hinge is offset from the column line, so it can fold inward but not outward past straight. **That toggle is the down-lock.**
- **Sheave 7** is rigidly attached to the top of 6 and pivots on the airframe. Turning it swings 6 inward. Hinge 16 moves down, then up, through an arc of more than 90°. Part 5 lifts the axle nearly vertically and is never inverted.
- **Yokes 3 and 4** pivot on the **body bulkheads 8 and 9** (fore and aft) and on the **short angular axle 2**: yoke 4 at the axle's upper end, where it meets strut 5, and yoke 3 at the axle's lower heel. The patent calls their action a "pantograph motion". They guide the wheel along a fixed path into **recess 15** in the fuselage wall (**14**), and the wheel itself closes the opening.
- **Drive:** two **cables 11** wrap the sheave in opposite directions, run over **pulley 12** (the two disks at top center in Fig. 1) to a winch or drum. Pull one cable to retract and the other to extend. The **F4F used a bicycle-style roller chain and sprocket instead**, from about 30 turns of the pilot's hand crank. That chain is molded on E26.
- **Partition 13** is interior structure that the retraction doesn't disturb. Grumman's point is that the gear only needs the space along the sides.
- **Fig. 2** is the side view between bulkheads 8 and 9. Strut 6 is a wide **Y-yoke** pivoted on both bulkheads, and yokes 3 and 4 are **V-shaped**, so every joint is braced fore and aft. For the build: **use two-sided clevis joints**, not single-sided pins.

### Kinematic structure: two 4-bars in series

| Linkage | Ground | Input | Coupler | Output |
|---|---|---|---|---|
| **Drive 4-bar** | airframe (sheave pivot to yoke 4 pivot) | crank = 6 + sheave 7 | oleo strut 5 | rocker = yoke 4 |
| **Guide 4-bar** | airframe (yoke 4 pivot to yoke 3 pivot) | yoke 4 | axle bracket 2 (carries the wheel) | yoke 3 |

Joint names: **7 sheave**, **16 hinge** (6 to 5), **axle top** (5, 4 and 2 meet), **axle heel** (3 to 2), and **4 pivot / 3 pivot** (yokes to airframe, on bulkheads 8 and 9; the patent gives these points no numbers).

### Kit mapping (to confirm)

| Patent | Kit |
|---|---|
| 6 + sheave 7 (crank) | **E12** arm (guess: check whether a C28 top pin fits E12's collars) |
| 16 hinge | C28 top pin |
| 5 oleo strut | C28 leg (the silver oleo section) |
| 2 axle bracket | C28 L-shaped knee; the axle stub carries the wheel |
| yokes 4 and 3 | C28's two diagonal rods per side; the two molded pins at each knee are axle top and axle heel |
| 4 pivot / 3 pivot | C28 center block. The patent has **two separate pivots**; check whether C28's block has one or two |
| 13, bulkheads 8/9 | E26 / E10 bay structure |

## Fitted geometry (from patent Fig. 1, in drawing pixels)

Coordinates are in the 300-dpi Fig. 1 crop, x measured from the centerline, y downward. Lengths in the last column are scaled so that strut 5 = 1.000.

| Item | Value | Scaled |
|---|---|---|
| Sheave pivot A | (217.5, 485) | |
| Yoke 4 pivot D4 | (141.5, 784.5) | |
| Yoke 3 pivot D3 | (225, 827.5) | |
| Crank 6 | 186.0 | 0.993 |
| Oleo strut 5 (extended) | 187.27 | 1.000 |
| Oleo strut 5 (on the ground, 15% compressed) | 159.2 | 0.850 |
| Yoke 4 | 238.31 | 1.273 |
| Yoke 3 | 188.0 (0.5% longer than measured, so upright and flush coincide) | 1.004 |
| Axle bracket 2 (axle top to heel) | 93.77 | 0.501 |
| Wheel hub, relative to the axle bracket | 112 along the bracket from axle top, 60 outboard | |
| Wheel | radius 183, half-thickness 33 | |

The extended right leg and the retracted left leg give the same link lengths to within about 3%. Run from fixed lengths, the linkage folds to within a few pixels of the patent's retracted leg.

### Motion facts

- **Crank travel:** 132.5° of sheave rotation from down-and-locked to up (animation scale: 30 hand-crank turns, to match the F4F).
- **Up-stop is required.** Nothing in the linkage ends the fold: past 132.5° the wheel keeps rotating and its bottom edge tips inward past flush. Ways to stop it, best first:
  1. **A stop tab on the crank/sheave hub** against a fixed block on the bay frame. It stops the input, takes no load through the linkage, and can be filed to tune flush.
  2. A collar limiting the drive screw's or chain's travel.
  3. A pad in the wheel well. Avoid relying on this alone, since it pushes against the linkage at its most leveraged point.
- **No down-stop needed:** the 6–5 column locks itself when straight.
- **Oleo under load** (crank locked down, strut 5 shortened):

  | Oleo compression | Wheel tilt (+ = top out) | Yoke 4 angle | Yoke 3 angle |
  |---|---|---|---|
  | 0% (airborne) | +7.1° | −9.2° | −27.8° |
  | 15% (on the ground) | 0.0°, vertical | −1.1° | −16.0° |

  Yoke angles are from horizontal, positive when the outer end is higher. The in-flight outward lean becomes vertical under weight. If the model sits on its wheels, cut strut 5 to the compressed length and re-check the up-stop.
- **Strut 6 does not telescope into strut 5.** They're hinged at 16, and the knee fold provides the shortening. The oleo's own piston telescopes inside strut 5, under landing load only. In the build, strut 5 can be one solid tube.
- **Axle heel vs. wheel hub:** never the same point. The hub sits about 63 units outboard of the heel on the axle stub. In the side view their heights match on the ground, at about 16% of the fold, and at gear up; in between they differ by up to about 9 units.

## Next steps

1. Fill in `measurements/kit-measurements.csv` (or the live Claude sheet). Start with the link lengths: C28 top pin to knee pins, both diagonal rods, E12 pivot to collar, and the two ground distances in the bay.
2. Confirm whether a C28 top pin fits E12's collars, and whether C28's center block has one pivot or two.
3. Re-solve both 4-bars at the kit's dimensions and re-check the fold, the up-stop and the on-ground stance.
4. Design the printed clevis joints and the up-stop tab; pick K&S tube sizes (from the oleo and rod diameters); export STEP + STL.

## Sources

- US 1,859,624, L. R. Grumman, *Retractable Landing Gear for Airplanes*, filed Feb. 25, 1930, granted May 24, 1932 (`patent/`).
- Trumpeter 1/32 F4F-4 Wildcat instructions, steps 6, 10, 13 and 21 (`kit-reference/instructions/`).
- Wikipedia, *Grumman F4F Wildcat* and *Grumman F3F*: the XF4F-2 kept the F3F's fuselage-mounted, hand-cranked gear, which goes back to the FF-1.
- Curbside Classic, F4F restoration article: gear raised by a bicycle-style chain.
- HistoryNet and migflug.com: about 30 turns of the hand crank; wheels retract into the fuselage sides.
