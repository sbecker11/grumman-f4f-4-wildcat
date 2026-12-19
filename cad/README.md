# Printed parts for the patent gear, 1:32

Everything here comes from the patent drawing (US 1,859,624, Fig. 1 and 2), scaled so the wheel is a 25 in tire at 1:32 (0.781 in). Units in all files are **mm**.

Regenerate from the scripts in this folder (CadQuery):

```sh
cd ~/workspace-wildcat/grumman-f4f-4-wildcat/cad && pip install cadquery shapely trimesh && python3 export.py && python3 sweep2.py && python3 patch_data.py && python3 build_animation.py
```

## How it goes together

Every pivot is a **0.039" (1 mm) music-wire** pin running fore and aft. The links sit in thin fore/aft **layers**, so they can't hit each other however far the gear folds. Distances are measured from the leg's centre plane:

| Layer | Distance from centre | What's in it |
|---|---|---|
| Centre | 0 to 1.98 mm | Oleo strut 5 (1/16 cylinder over a sliding 0.020 in rod, on printed end fittings); axle block of bracket 2 |
| 1 | 2.13 to 2.93 mm | Crank 6 links (A to hinge 16); side plates of bracket 2 (P to Q) |
| 2 | 3.08 to 3.88 mm | Yoke 4 links (D4 to P); the bracket's bosses at Q |
| 3 | 4.03 to 4.83 mm | Yoke 3 links (D3 to Q) |
| Plate | 4.98 to 5.98 mm | Pivot plates for bulkheads 8 and 9, which carry A, D4 and D3 for both legs |

There are no loose spacers. The crank and yoke 4 links have a bearing boss that runs on the pivot plate, and the bracket has bosses at Q that the yoke 3 links bear on. Each yoke and crank is a **pair** of identical links: the fore one is the aft one flipped over. The two crank links are glued to the sheave shaft at A, and the shaft turns in the plates.

The wheel axle sits exactly on the patent line through the heel Q. The heel pin is therefore split into two stub pins, one glued into each side of the bracket.

**Tire:** 0.2 in wide, with rounded shoulders and a dished hub. Its inner face is where the patent wheel's was, and the extra width grows outward, away from the fuselage.

**Oleo:** a working slide. A 2.8 mm piece of 1/16" tube (the cylinder) is glued onto the cap. The piston is 0.020" music wire glued 1 mm deep into a socket in the foot. It slides loosely in the cylinder's 0.88 mm bore and is kept in line by the linkage. The end fittings are 1/16" in diameter to match. Between 1.8 and 3.4 mm of rod shows below the cylinder. It travels 1.52 mm, from 10.15 mm extended to 8.63 mm fully loaded (15%), where the wheels stand vertical. At full load 0.23 mm is left at the top. At full extension 0.65 mm of rod is still inside the cylinder, so it relies on the linkage to stay in line (or glue it at the loaded length for a static model). The cap's plug is 0.4 mm long. There's no spring yet, so the model sits at full load under its own weight.

## Overlap check

`sweep2.py` moves both legs from fully loaded on the ground, through liftoff, to gear up (231 steps). At every step it tests every pair of solids for overlap and measures the closest approach. `build_animation.py` writes the result into `docs/cad-animation.html`.

## Printed parts (`print/`, STEP and STL)

| File | Qty |
|---|---|
| crank_6_link (with bearing boss) | 4 |
| yoke_4_link (with bearing boss) | 4 |
| yoke_3_link | 4 |
| oleo_cap (carries the 1/16 cylinder) | 2 |
| oleo_foot (socket for the 0.020 rod) | 2 |
| axle_bracket_2 | 2 |
| pivot_plate_8_9 (straight sides, top and bottom bowed 3.5 mm to suggest the round fuselage; notched where the wheels pass) | 2 |

Order in a high-detail resin (SLA). Holes are printed at **1.0 mm**, which is the service minimum. Drill each one to **#60 (0.040")** with a pin vise for a free fit on the 0.039" wire.

## Hardware

| Item | Stock | Qty | Length |
|---|---|---|---|
| Pin H (hinge 16) | 0.039" music wire | 2 | 5.87 mm (0.231") |
| Pin P (axle top) | 0.039" music wire | 2 | 7.77 mm (0.306") |
| Stub pin Q (axle heel), glued in bracket | 0.039" music wire | 4 | 3.79 mm (0.149") |
| Stub pin D4, glued in plate | 0.039" music wire | 4 | 2.90 mm (0.114") |
| Stub pin D3, glued in plate | 0.039" music wire | 4 | 1.95 mm (0.077") |
| Shaft A (sheave 7), plate to plate, plus whatever the drive needs | 0.039" music wire | 2 | 11.97 mm (0.471") + drive |
| Wheel axle | 0.039" music wire | 2 | about 7 mm (0.28") |
| Oleo cylinder 5 | 1/16" tube | 2 | 2.80 mm (0.110") |
| Oleo piston rod 5 | 0.020" music wire | 2 | 5.00 mm (0.197"), 1.0 mm of it in the foot |

## Not done yet

- The drive (a sheave or crank arm on shaft A) and the up-stop at 132.5°.
- Fuselage width: each side is flush with the outer face of the stowed 0.2 in tire, 0.130 in outboard of the patent's flush line (0.259 in wider overall). The wheel wells are a 0.844 in cutout, 0.231 in deep.
