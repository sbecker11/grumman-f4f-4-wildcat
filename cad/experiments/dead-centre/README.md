# Experiment: square-ended knee, locked straight when parked

An experiment (Dec 25, 2026), not the main design (that one is in `cad/`, page `docs/cad-animation.html`).
Page: `docs/cad-animation-dead-centre.html`.

## The idea

In the main design the drive rod sticks out sideways from its shaft when the airplane is parked, so each leg's weight bends the rod and twists the shaft, and something has to hold the shaft.
Here the drive rod and the top of the oleo are cut **square** and butt face to face in **one straight line** when parked. The weight passes from face to face into pivot A, with no twist on the shaft.

The hinge H sits **outside both rods, on the outboard side**, 1.9 mm from their centre line:

- The knee folds **inward** as the gear comes up. The faces stop it bending outward. (Folding outward would carry the knee 8 mm outside the fuselage skin.)
- The weight presses the faces together, so the joint holds itself shut and needs no separate stop. To unlock, the shafts have to push the hinge 1.9 mm through the line, which lengthens the leg by about 0.2 mm first.

## Compared with the main design

| | Main | This |
|---|---|---|
| Pivot A, either side of the centre line | 2.00 mm | 16.01 mm |
| Shaft hole above the backplate's bottom edge, front / back | 27.3 / 27.2 mm | 28.9 / 28.8 mm |
| Drive rod, A to its end | 17.87 mm (to pin H) | 14.10 mm (to the square face) |
| Oleo, J1 to its top, no load / parked | 23.66 / 20.11 mm (to pin H) | 19.07 / 17.57 mm (to the square face) |
| Oleo travel | 3.55 mm | 1.5 mm |
| Sideways lever on the rod, parked | 12.7 mm | **0** |
| Crank travel | 118° | 166° |

The wheels are in exactly the same place parked and gear up. With no weight on them they hang about 2.9 mm less, because of the shorter travel.
Pivot A is about 3 mm above the kit backplate's outer sprockets, and the strut leans 2.5° differently from the main design, inside the 3° photo tolerance. Both were needed to keep the folded knee inside the skin and clear of the other leg.

## Parts

- **Reused, unchanged:** upper frames, lower links, oleo feet, axle brackets, keel web.
- **New drive rod** (2): bar 1.7 mm wide, 2.4 mm thick, with a 3.2 mm eye for the 1/16" shaft and one hinge ear in the middle.
- **New oleo top** (2, replaces `oleo_cap`): square block 1.7 mm wide and 3 mm long, two hinge ears, and a 0.4 mm plug for the 3/32" tube.
- **Pin H:** 0.039" wire, 2.4 mm. **Pin A:** 1/32" wire straight through the rod's eye and the shaft.
- **Oleo:** cylinder 12.37 mm, piston 4.14 mm, core 4.0 mm, and the 9.53 mm Lee spring uncut. The piston is 2.4 mm inside the cylinder with no load.
- **Shafts:** 19.9 mm of 1/16" brass, 32.0 mm apart, each in its own 8 x 8 mm styrene plate. The gears cannot reach, so two crossed cords on 6 mm drums link the legs.

## Checks

- 116 positions, every pair of solids: no overlaps. Closest approach 0.15 mm (designed); closest pair not hinged together 0.24 mm, as in the main design.
- The square faces stay shut (0.00 mm) from fully loaded until the wheels hang free, then open.
- The two knees pass 0.5 mm apart at the closest, about two-thirds of the way up.
- Drums, through the full turn: no overlaps.
- Fuselage skin: the drive rod and oleo never touch it. The links graze the edges of the openings much as in the main design.

## Weak points

- **Small clearances at the knee:** 0.5 mm between the two legs, so play in the shafts matters.
- **Hinge ears are 1.9 mm across with a 1.0 mm hole,** leaving about 0.45 mm of material round the pin. They carry almost nothing when parked, but do the lifting and lowering.
- **Not checked:** the kit backplate's raised detail (side arms, chains) near the new pivots.
- Cord tension, how the drive reaches a shaft, and an up-stop are not designed.

## Files

`solve_dc.py ../../geom.py` prints the pivot and lengths used in `geom.py`. Rebuild with `sweep_chunk.py`, `fus_mesh.py`, `sweep_merge.py`, `patch_fus.py`, `landmarks_retime.py`, `build_animation.py`, in that order.
`landmarks.json` is the main design's model points, re-timed to this motion.
