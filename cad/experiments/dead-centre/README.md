# Experiment: dead-centre drive rods

An experiment (Dec 25, 2026), not the main design (that one is in `cad/`, page `docs/cad-animation.html`).
Page: `docs/cad-animation-dead-centre.html`.

## The idea

In the main design the drive rod sticks out sideways from its shaft when the airplane is parked, so each leg's weight bends the rod and twists the shaft, and something has to hold the shaft.
Here the rod is **in line with the oleo** when parked. The weight pushes straight into pivot A: no twist on the shaft, and nothing for the drive to hold.

That needs pivot A on the line of the strut. The kit's backplate already has a molded sprocket there, the outer end of each lower chain: A is about 0.6 mm from its centre as measured on a photo (which is only good to about half a millimetre).

## Compared with the main design

| | Main | Dead centre |
|---|---|---|
| Pivot A, either side of the centre line | 2.00 mm | 15.12 mm |
| Shaft hole above the backplate's bottom edge, front / back | 27.3 / 27.2 mm | 26.2 / 26.1 mm |
| Drive rod, A to H | 17.87 mm | **13.50 mm** |
| Oleo, H to J1, no load / parked | 23.66 / 20.11 mm | 17.15 / 15.65 mm |
| Oleo travel | 3.55 mm | 1.5 mm |
| Sideways lever on the rod, parked | 12.7 mm | **0** |
| Crank travel | 118° | 176° |

The parked and gear-up positions of the wheels are identical. With no weight on them the wheels hang about 2.9 mm less, because of the shorter travel.
Seven of the eight ordered parts are used unchanged; only `drive_rod_crank` is not.

## What changes

- **Drive rods** sit behind all the links (4.98 to 5.78 mm behind the leg's centre plane), so the shafts do not pass through the links. Pin H grows to 7.9 mm, with a 4.09 mm length of 3/32" tube as a spacer between the cap and the rod.
- **Oleo:** cylinder 12.15 mm (seated 1.30 mm from pin H), piston 3.23 mm, core 3.5 mm, and the 9.53 mm Lee spring uncut. The piston is only about 1.5 mm inside the cylinder with no load.
- **Shaft plates:** one 8 x 8 mm styrene plate per shaft. The shafts are 30.2 mm apart, so their spacing no longer has to be exact.
- **Linking the legs:** the module 0.2 gears cannot reach. Two 6 mm drums carry two crossed cords, each tied to both drums, 1.2 mm apart where they cross. The shafts turn in opposite directions, as the legs need. (The kit's layout suggests the alternative: the gear pair in the middle and a chain out to each side.)
- **Stop:** a 1/32" wire arm through each shaft meets a 0.039" peg 2° past in line. Slightly past centre the weight holds the arm against the peg, which is what locks the gear down.

## Checks

- 116 positions, every pair of solids: no overlaps. Closest approach 0.15 mm (designed); closest pair not hinged together 0.24 mm, as in the main design.
- Drums and stop arms, through the full turn: no overlaps.
- Fuselage skin: the oleo and drive rod never touch it. In the main design the drive rod and the oleo cap graze it mid-swing. The links graze the edges of the openings the same way in both.

## Weak points

- **The rod is not free of bending.** It sits 5.4 mm behind the strut, so the load still bends it fore and aft: about 22 MPa at 1.06 N per leg. That is easy for 0.8 mm brass (0.05 mm of bend) but would bend a resin rod by over 2 mm. **Brass only**, or thicker.
- **The lock depends on the stop.** A few degrees of slack the wrong way brings the twist back.
- **Gear up is close to a second dead centre:** the oleo and upper frame are about 18° from in line, so the last part of the swing has little leverage.
- **Not checked:** the kit backplate's raised detail. The side arms and chains stand next to the new pivots; there is about 4 mm between pin A and the backplate's flat face.
- Cord tension, and how the drive reaches one of the shafts, are not designed.

## Files

`solve_dc.py ../../geom.py` finds the pivot and lengths that are in `geom.py`. Rebuild with `sweep_chunk.py`, `fus_mesh.py`, `sweep_merge.py`, `patch_fus.py`, `build_animation.py`, in that order.
`landmarks.json` is the main design's model points, re-timed to this motion.
