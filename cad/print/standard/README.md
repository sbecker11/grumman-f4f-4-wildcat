# Printed parts for the next order: the standard design

One complete set for both legs, **19 pieces** from 11 files. Each file is here as STL (to print) and STEP; `F4F-4_standard_gear_print_files.zip` holds the STLs with their quantities in the names. Units are mm. Made by `cad/standard/export_print.py`.

![The parts](parts.png)

| File | Part | Qty | Size (mm) | Thinnest spot | Material | After printing |
|---|---|---|---|---|---|---|
| `upper_frame_aft` | Upper frame, aft | 2 | 28.2 × 7.1 × 1.9 | bars 0.8 mm | Resin | Drill 3 × #60 |
| `upper_frame_fore` | Upper frame, fore | 2 | 28.2 × 7.1 × 1.9 | bars 0.8 mm | Resin | Drill 3 × #60 |
| `lower_strut_aft` | Lower strut with belly flap rib, aft | 2 | 28.5 × 7.5 × 0.8 | rib 0.5 mm | Resin | Drill 2 × #60 |
| `lower_strut_fore` | Lower strut with belly flap rib, fore | 2 | 28.5 × 6.9 × 0.8 | rib 0.5 mm | Resin | Drill 2 × #60 |
| `wheel_knuckle` | Wheel knuckle | 2 | 12.3 × 8.1 × 4.9 | plates 0.8 mm | Resin | Drill 3 × #60 |
| `keel_web` | Keel web | 1 | 24.2 × 11.2 × 8.9 | web 1.0 mm | Resin | Drill 8 × #60, 1 × 1/32 in |
| `oleo_foot` | Oleo piston foot | 2 | 3.1 × 2.2 × 1.9 | about 0.6 mm round the holes | Resin | Drill 1 × #60 |
| `drive_crank_arm` | Drive crank arm | 2 | 16.3 × 4.9 × 2.4 | ear 0.9 mm | Resin to test the fit, metal to use | Drill A #52, H #60 |
| `oleo_square_top` | Oleo square top | 2 | 5.9 × 4.1 × 2.4 | ears 0.64 mm | Resin to test the fit, metal to use | Drill H #60 |
| `keel_v_frame` | Keel V-frame | 1 | 35.0 × 31.5 × 2.3 | rods 1.2 mm; post walls 0.65 mm | Resin to test the fit, metal to use | Drill 2 × #52, 1 × 1/32 in |
| `gear_link_slider` | Gear link slider | 1 | 28.4 × 10.6 × 2.0 | teeth 0.3 mm | Resin, finest detail offered | Nothing |

- **Resin to test, metal to use:** resin would bend too much in the drive crank arm and the oleo square top, which carry the retraction force. Order them in resin with this set to prove the fit, then in metal. The keel V-frame is one piece here so nothing needs soldering. Strength has not been calculated for any part.
- **Oleo piston feet** are the same as in the Dec 22 order. Leave them out if you will take them from that set.
- **Gear link slider** links the two shafts through the ordered brass gears (`cad/experiments/gear-slider/`). Its teeth are near the limit of resin printing, so try it against a gear first. Files made before 8:30 pm on Dec 27 had slots that were too short.
- **Holes** print at 1.0 mm for the 0.039 in wire and 1.61 mm for the 1/16 in shaft. Drill them by hand: #60 for wire, #52 for the 1/16 in shaft.
- **Both legs use the same files.** Each leg takes one aft and one fore upper frame and lower strut; turn the parts over for the other leg.
- **Not printed:** belly flaps (0.35 mm sheet), pins, tubes, springs, shaft plates and washers. See the bench sheet, `cad/print/bench-sheet-standard.pdf`.

## Before ordering

Wait for the dry fit of the Dec 22 parts (`cad/print/fit-test-checklist.pdf`). It uses the same resin, the same 0.15 mm gaps and the same 1.0 mm holes, so it shows whether those need to change here. Ask the print service about any spot in the table thinner than its minimum.
