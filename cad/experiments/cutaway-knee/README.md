# Experiment: straight knee, matched to the real mechanism

Dec 26, 2026. Not the main design. Page: `docs/cad-animation.html?gear=cutaway-knee`.

## Sources

- **Cutaway drawing:** [ww2aircraft.net, media 21968](https://ww2aircraft.net/forum/media/grumman_f4f_wildcat.21968/). Its camera was solved from 8 airframe points (7 px RMS on an airplane about 1,000 px long). Read back into the model: J1, J2 and J3 at -49.2, -55.8 and -61.9 mm (photo-fitted model: -49.1, -55.4, -61.4), sheave at -19 mm, leg raked 5 to 7 degrees.
- **Bare FM-2 gear:** [curbsideclassic.com, FM2_071](https://www.curbsideclassic.com/wp-content/uploads/2019/03/FM2_071.jpg) and [FM2_069-1](https://www.curbsideclassic.com/wp-content/uploads/2019/03/FM2_069-1.jpg). Sheaves about 16.6 mm either side of the centre line at 1:32; a two-part strut with its hinge on the outboard side, nearly straight when down.
- **Head-on, parked:** US Navy photo NH 97483.

The drawing puts the wheel about 4 mm further forward than the model. The matched photos do not (median of 12 readings: the model's own position), so the fore-aft position was kept.

## Compared with the main design

| | Main | This |
|---|---|---|
| Rods and joints on the wheel-well edge | 7 of 116 positions | none |
| Oleo travel | 3.55 mm | 4.49 mm |
| Sideways lever on the crank, parked | 12.7 mm | 0 |
| Peak lever while cranking (wheel rise per radian) | 23.4 mm | 30.6 mm |
| Crank travel | 118 deg | 157 deg |
| Stowed tire's outer rim edges, proud of the skin (top / bottom) | 0.84 / 1.46 mm | 0.00 / 0.00 mm |
| Track, parked height, 6 deg rake | | unchanged |
| Strut lean, parked (photos: about 9 deg) | 10.8 deg | 5.2 deg |

## Geometry (mm, gear plane; x outboard, z up)

A (17.886, -18.905), D4 (3.073, -44.250), D3 (5.130, -48.467). Drive rod 15.51, oleo 20.78 extended / 16.29 parked, D4-J1 18.79, D4-J2 26.10, D3-J3 25.37, J2-J3 4.00.

## Added struts (`struts.py`, `assy2.py`)

- Two cross-pieces per leg between the fore and aft lower tubes.
- **Belly flaps.** One per leg: a 0.35 mm panel cut from the fuselage skin itself with the gear retracted, 9.7 mm fore and aft, closing the strut slot from near the keel to the tire's well (`flap_solid()` in `assy2.py`). Its outer edge is hollowed round the well, as on the real airplane. It has no hinge of its own: two lightened triangular ribs, in one piece with the lower tubes, carry it, so it turns with them about D3.
- A fixed V-frame ahead of the tires, from the keel web up to the front ends of the sheave shafts.

The real lower and upper links also spread apart fore and aft toward the keel. Here they stay parallel, so they fit the belly slot.

## Oleo square top and hinge pin H (resized Dec 26)

- Ring of material round the hinge hole: 0.84 mm (was 0.44). The drive rod's middle ear matches.
- The bigger ears turn in round notches, 0.10 mm clear, cut into the square block and the rod's end. The faces still meet across the strut's centre line, from its inboard edge to 0.45 mm outboard of the middle.
- Plug into the cylinder: 1.5 mm (was 0.4). The piston tube is 1.1 mm shorter, 7.19 mm; the tubes still overlap 2.5 mm with the oleo fully extended. The spring is unchanged.
- Pin H is 3.5 mm of 0.039 in wire with a 1.8 mm collar glued on each end.

## Checks

116 positions, every pair of solids: no overlaps, closest approach 0.15 mm (designed). The belly flap stays 0.30 mm or more from the upper frame and the keel web's ears (measured at 19 positions) and 0.9 mm from the tire. No moving part touches the skin, the wells or the belly slot; the slot runs to 83 degrees here (80 in the main design). The keel web's ears and pins D3 still cross the belly skin, as in the main design, and need a notch.

## Weak points

- **New parts:** upper frames, lower tubes, knuckles, keel web, drive rods and oleo tops. Only the oleo feet carry over from the ordered set.
- **Knuckle:** J2 to J3 is 4.0 mm (6.1 in the main design), so it is short of the real one, and its eyes nearly touch.
- **Spring:** has to be cut to 7.1 mm. That makes it stiffer: about 1.8 N (180 g) per leg for full travel. A softer spring is needed for a light model.
- **Cranking:** the peak lever is about 30 percent higher than the main design's.
- Strength was not analysed.

## Rebuild

`g++ -O3 -march=native -ffast-math linkage_search2.cpp -o s && ./s stage=2 gen=800 np=120 shift=2.2 keel=.15 d3x=7 dp=3 well=.25 seed=42 tq=0.1 ax1=14 ax2=19 az1=-23 az2=-13 lean=4 tog=.25` gives the numbers in `geom.py`. Then `sweep_chunk.py`, `fus_mesh.py`, `sweep_merge.py`, `patch_fus.py`, `landmarks_here.py`, `build_animation.py`.
