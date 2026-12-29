# The standard design: straight knee, shafts on the kit's sprockets

This is the design to build (standard since Dec 27, 2026). The 3D page opens with it. It replaces the design whose parts were ordered on Dec 22, called "the Dec 22 design" below, whose files are in `cad/`.

- **Printed parts for the next order:** [`cad/print/standard/`](../print/standard/README.md), made by `export_print.py`
- **Bench sheet:** `cad/print/bench-sheet-standard.pdf`, made by `bench_sheet.py`
- **How the ordered gears link the shafts:** `gear_link.py`, explained in [`cad/experiments/gear-slider/`](../experiments/gear-slider/README.md)

## Sources

- **Cutaway drawing:** [ww2aircraft.net, media 21968](https://ww2aircraft.net/forum/media/grumman_f4f_wildcat.21968/). Its camera was solved from 8 airframe points (7 px RMS on an airplane about 1,000 px long). Read back into the model: J1, J2 and J3 at -49.2, -55.8 and -61.9 mm (photo-fitted model: -49.1, -55.4, -61.4), sheave at -19 mm, leg raked 5 to 7 degrees.
- **Reconstructed FM-2 landing gear assembly:** [curbsideclassic.com, FM2_071](https://www.curbsideclassic.com/wp-content/uploads/2019/03/FM2_071.jpg) and [FM2_069-1](https://www.curbsideclassic.com/wp-content/uploads/2019/03/FM2_069-1.jpg). Sheaves about 16.6 mm either side of the centre line at 1:32; a two-part strut with its hinge on the outboard side, nearly straight when down.
- **Head-on, parked:** US Navy photo NH 97483.

The drawing puts the wheel about 4 mm further forward than the model. The matched photos do not (median of 12 readings: the model's own position), so the fore-aft position was kept.

**Sheave shafts on the kit's own sprockets (Dec 26):** the shafts now pass through the kit backplate's outer sprockets. The sprockets' centres are 15.56 mm off centre and 25.62 mm above the backplate's bottom edge (average of the two sides, which differ by 0.3 mm in the photo). The shafts are at 16.00 and 26.08 mm: 0.64 mm up and out, still inside the molded hubs (about 1.6 mm radius). Exactly on centre, joint J2 comes so close to the shaft with the gear up that the oleo travel falls to 3.1 mm; the nudge brings it back to 4.7 mm. The rest of the linkage was searched again inside the measured fuselage (46.66 mm wide, 1.12 mm wall; see `cad/README.md`). Track, parked height and rake are unchanged. Rules added to the search: links and joints stay clear of the sheave shafts and the drive rod's hub; the knuckle and the lower tube stay at least 10 degrees out of line (they come closest at full extension, and in line the wheel could jam or flop); the belly slot's end is taken at 83 degrees, as built.

**Gear position slider:** `up_stop` in `design.json` sets where the slider ends, as a fraction of the fitted travel. At 0.9975 (now) the stowed tire, rounded shoulders included, is flush at the top (0.07 mm inside the skin) and bottom (0.13 mm outside). Its front and back are 1.8 mm inside, because the skin curves and the tire is flat. At 0.985 the front and back are nearly flush (0.2 mm inside) and the top and bottom stand 1.1 and 1.9 mm outside.

## Compared with the Dec 22 design

| | Dec 22 | Standard |
|---|---|---|
| Rods and joints on the wheel-well edge | 8 of 116 positions | none |
| Oleo travel | 3.55 mm | 4.66 mm |
| Sideways lever on the crank, parked | 12.7 mm | 0 |
| Peak lever while cranking (wheel rise per radian) | 23.4 mm | 26.1 mm |
| Crank travel | 118 deg | 165 deg |
| Stowed tire's outer rim edges, proud of the skin (top / bottom) | -0.18 / 1.08 mm | 0.00 / 0.05 mm |
| Track, parked height, 6 deg rake | | unchanged |
| Strut lean, parked (photos: about 9 deg) | 10.8 deg | 4.9 deg |

## Geometry (mm, gear plane; x outboard, z up)

A (16.000, -20.350), D4 (2.363, -45.259), D3 (3.594, -50.185). Drive rod 13.37, oleo 21.46 extended / 16.80 parked, D4-J1 17.00, D4-J2 26.50, D3-J3 26.31, J2-J3 4.22.

## Added struts (`struts.py`, `assy2.py`)

- Two cross-pieces per leg between the fore and aft lower tubes.
- **Belly flaps.** One per leg: a 0.35 mm panel shaped to the outside of the fuselage skin with the gear retracted, 9.7 mm fore and aft, closing the strut slot from near the keel to the tire's well (`flap_solid()` in `assy2.py`). Its outer edge is hollowed round the well, as on the real airplane. It has no hinge of its own: two lightened triangular ribs, in one piece with the lower tubes, carry it, so it turns with them about D3.
- A fixed V-frame ahead of the tires, from the keel web up to the front ends of the sheave shafts.
- **Keel web shape (Dec 27).** Its bottom edge runs parallel to the belly fairing's (kit part C36), 1.0 mm inside it: up the front cap, along the top of the strip, and into the hood. The front edge is stepped: the V-frame's post slides onto the straight part and stands over a toe that reaches into the cap (`keel_web()` in `assy2.py`). The post is 2.4 mm across and 4.5 mm tall, with a 1.1 mm slot for the 1.0 mm web; a 1/32 in wire cross-pin goes through both. C36 needs sockets for the web and for the post's foot.

The real lower and upper links also spread apart fore and aft toward the keel. Here they stay parallel, so they fit the belly slot.

## Oleo square top and hinge pin H (resized Dec 26)

- Ring of material round the hinge hole: 0.84 mm (was 0.44). The drive rod's middle ear matches.
- The bigger ears turn in round notches, 0.10 mm clear, cut into the square block and the rod's end. The faces still meet across the strut's centre line, from its inboard edge to 0.45 mm outboard of the middle.
- Plug into the cylinder: 1.5 mm (was 0.4). The piston tube is 1.1 mm shorter, 7.62 mm; the tubes still overlap 2.8 mm with the oleo fully extended. The spring is unchanged.
- Pin H is 3.5 mm of 0.039 in wire with a 1.8 mm collar glued on each end.

## Checks

116 positions, every pair of solids: no overlaps, closest approach 0.15 mm (designed). The shaft gears and the slider between them are included: they stay 0.7 mm or more from the shaft plate and clear of everything else. The belly flap stays 0.32 mm or more from the upper frame and 0.20 mm from the keel web's ears and 0.9 mm from the tire. No moving part touches the skin, the wells or the belly slot; the slot runs to 83 degrees here (80 in the Dec 22 design). The keel web's ears and pins D3 cross the model's belly skin. The kit's fuselage has its own wells and slots, so whether they clear the ears is checked by trying the finished gear in the two halves before they are joined.

## Weak points

- **New parts:** upper frames, lower tubes, knuckles, keel web, drive rods and oleo tops. Only the oleo feet carry over from the Dec 22 set.
- **Knuckle:** J2 to J3 is 4.2 mm (6.1 in the Dec 22 design), so it is short of the real one.
- **Spring:** has to be cut to 7.3 mm. That makes it stiffer: about 1.8 N (180 g) per leg for full travel. A softer spring is needed for a light model.
- **Cranking:** the peak lever is about 12 percent higher than the Dec 22 design's.
- Strength was not analysed.

## Rebuild

`g++ -O3 -march=native -ffast-math linkage_search2.cpp -o s && ./s stage=2 gen=800 np=120 shift=3.2 keel=.3 d3x=7 dp=3 well=.25 seed=95 tq=0.05 ax1=15.1 ax2=16 az1=-21.2 az2=-20.35 lean=5 tog=.25 st=1 sg=.1` gives the numbers in `geom.py`. Then `sweep_chunk.py`, `fus_mesh.py`, `sweep_merge.py`, `patch_fus.py`, `landmarks_here.py`, `build_animation.py`.
