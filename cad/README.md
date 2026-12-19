# Printed parts for the patent gear, 1:32

Everything here comes from the patent drawing (US 1,859,624, Fig. 1 and 2), scaled so the wheel is a 25 in tire at 1:32 (0.781 in). Units in all files are **mm**.

Regenerate from the scripts in this folder:

```sh
cd ~/workspace-wildcat/grumman-f4f-4-wildcat/cad && pip install cadquery shapely trimesh && python3 export.py && python3 check2.py 50
```

## How it goes together

Every pivot is a 1/16" pin running fore and aft. The links sit in thin fore/aft **layers** so they can never hit each other however far the gear folds. Distances are measured from the leg's centre plane:

| Layer | Distance from centre | What's in it |
|---|---|---|
| Centre | 0 to 1.98 mm | Oleo strut 5 (5/32 tube with a printed end at each pin); axle block of bracket 2 |
| 1 | 2.13 to 2.93 mm | Crank 6 links (A to hinge 16); side plates of bracket 2 (P to Q) |
| 2 | 3.08 to 3.88 mm | Yoke 4 links (D4 to P); spacer at Q |
| 3 | 4.03 to 4.83 mm | Yoke 3 links (D3 to Q) |
| Plate | 4.98 to 5.98 mm | Pivot plates for bulkheads 8 and 9, which carry A, D4 and D3 for both legs |

Each yoke and crank is a **pair** of flat links, one fore and one aft, like the Y and V yokes in Fig. 2. The two crank links are glued to the sheave shaft at A, and the shaft turns in the plates.

The wheel axle sits exactly on the patent line through the heel Q. The heel pin is therefore split into two stub pins, one glued into each side of the bracket, so it never crosses the axle bore.

Checked in `check2.py`: both legs swept through the whole retraction in 41 steps, and no two parts touch at any step. The plates are notched where the wheel passes.

## 3D animation with clearance check

`docs/cad-animation.html` (live at https://sbecker11.github.io/grumman-f4f-4-wildcat/cad-animation.html) moves these exact parts through the retraction. `sweep.py` tests every pair of solids for overlap at 201 steps and measures the closest approach; `build_animation.py` writes the page from its output.

Result: **no overlap at any step**. The closest gaps are the designed 0.15 mm side clearances between layers; the closest the two legs come to each other is 0.52 mm (the crank links, near gear up).

## Printed parts (`print/`, STEP and STL)

| File | Qty | Size (mm) |
|---|---|---|
| crank_6_link | 4 | 13.0 × 0.8 × 2.9 |
| yoke_4_link | 4 | 15.8 × 0.8 × 2.9 |
| yoke_3_link | 4 | 13.1 × 0.8 × 2.9 |
| oleo_end (cap and foot are the same part) | 4 | 5.9 × 4.0 × 4.0 |
| axle_bracket_2 | 2 | 8.6 × 5.9 × 4.1 |
| pivot_plate_8_9 | 2 | 30.0 × 1.0 × 24.2 |

Order in a high-detail resin (SLA). Every hole is printed at **1.3 mm**, undersize. Drill each one to final size with a **#52 (0.0635")** bit in a pin vise. The three flat links can also be made from 3/32 tube, flattened to 0.8 mm and drilled, if you'd rather they were aluminum.

The pivot plates are a simple outline. Trim them to fit inside the fuselage, keeping the 6 holes and the wheel notch.

## Hardware

| Item | Stock | Qty | Length |
|---|---|---|---|
| Pin H (hinge 16) | 1/16" wire | 2 | 5.87 mm (0.231") |
| Pin P (axle top) | 1/16" wire | 2 | 7.77 mm (0.306") |
| Stub pin Q (axle heel), glued in bracket | 1/16" wire | 4 | 3.24 mm (0.128") |
| Stub pin D4, glued in plate | 1/16" wire | 4 | 2.90 mm (0.114") |
| Stub pin D3, glued in plate | 1/16" wire | 4 | 1.95 mm (0.077") |
| Shaft A (sheave 7), plate to plate, plus whatever the drive needs | 1/16" wire | 2 | 11.97 mm (0.471") + drive |
| Wheel axle | 1/16" wire | 2 | about 7 mm (0.28") |
| Spacer at A | 3/32 tube | 4 | 2.05 mm (0.081") |
| Spacer at D4 | 3/32 tube | 4 | 1.10 mm (0.043") |
| Spacer at Q | 3/32 tube | 4 | 1.10 mm (0.043") |
| Oleo cylinder 5 | 5/32 tube | 2 | 6.15 mm (0.242") |

The 4/32 tube isn't used. The 6/32 tube is spare, for example as a bearing for the drive.

## Not done yet

- The drive: a sheave or crank arm on shaft A (outside the fore plate), and the up-stop at 132.5° of shaft rotation.
- The oleo is fixed at its extended length. A sliding oleo doesn't fit in 0.40": the end fittings use up most of the length.
- The wheel sits 0.4 mm out on its axle (a washer) to clear the yoke 3 links.
- The kit wheel's hub bore hasn't been checked against the 1/16" axle.
