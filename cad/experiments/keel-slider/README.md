# Experiment: keel slider

An experiment, not the main design (that one is in `cad/`, page `docs/cad-animation.html`).
Page: `docs/cad-animation.html?gear=keel-slider` (geometry file `docs/gear-data/keel-slider.js`).

## The idea

Both legs' lower-tube pivots D3 sit on one **keel slider** that moves straight up and down.
With the gear down the slider hangs below the belly, where the photo shows the lower tubes meeting the keel.
As the gear retracts it rises 11.3 mm. With the gear up the slider, its guides and the keel web are all **inside the fuselage**: nothing hangs below the belly, matching the flying photographs.

- **Slider (a drawer):** two plates, one front and one back (layer |y| 6.13–6.93 mm), joined by the two D3 shafts at their bottom corners (one shaft per leg, through both of that leg's lower tubes).
  Along the top of each plate are three pins: the centre pin G (which also takes the drive rod) and two side guide pins at ±3.2 mm.
  Gear down, the plates stick out of the belly; gear up, their lowest point is 2.4 mm above the belly skin.
- **Slotted guide:** two fixed plates (|y| 7.08–7.88), front and back, entirely inside the fuselage (bottom edge 0.6 mm above the belly), each with three vertical slots for the slider's top pins.
  They hang from the keel web, which carries the fixed upper-frame pivots D4 in its ears.
  The web is notched in the slider plates' layer and bridged above the risen slider, so the web and both guides stay one piece.
- **Drive (slider-crank):** a 7.4 mm drive arm on the right sheave shaft A swings symmetrically about horizontal over the 100° crank travel, so the slider starts and stops gently.
  A 21.7 mm rigid rod (|y| 8.03–8.83, front side only) runs from the arm's pin Cp down to the slider's top centre pin G.
- **Lift:** 11.3 mm on the model (14.2 in at full size).
  The lower pivots go from 7.5 mm below the belly to 3.8 mm above it.
- Each leg has a single driver rod (crank) right behind its oleo, painted violet; pin H (5 mm) runs from it through the oleo cap, and shaft A runs aft from it to the round bulkhead.

**Track narrowed to 78 in (Dec 20)** to match the F4F-4 photos: refit with `fit9.py` (`TRACK=78 ANG=3 ANGH_MAX=0`, result `fit9_17.json`). At 78 in the slider design only closes if the upper tube may lean 3° off the photo direction (the oleo and lower tube stay on it).

**Stowed attitude from photos (Dec 21):** the right-side photo of a retracted Wildcat (LIFE) shows the axle about 20° below horizontal with the tire's top at the wing's lower surface. The main design matches that; this slider design cannot: every fit leaves its stowed tire 1.6–4 mm above the wing line (it would run into the wing), or brings the linkage close to dead centre. The page shows the best compromise (`fit9.py`, `TRACK=78 TILT_T=-20 TILTW=1 TOPW=5 ANG=12`, result `fit9_36.json`): axle 21° down, tire top 2.3 mm above the wing line, upper tube 8° and lower tube 5° off the photo directions.

## How it was fitted

`fit5.py` (on `fit_photo_mk.py` in slider mode) re-fitted the hidden pivots with the visible stance locked to the photo, the same way as the main design.
During the fit, D3 rose linearly by a set lift over the retraction (up to 18 mm), with the slider required to end up inside the skin; the fit (`fit9.py`, seeded from the 6 mm solution `fit5_77.json`) settled on 9.3 mm.
The real slider-crank motion differs from linear by well under 1 mm; the CAD sweep checks the real motion.
Rules relaxed compared with the main design:
- the sheave shaft A and the D4 pivot may come to 1.8 mm from the centre line (their eyes clear the 1 mm webs by 0.15 mm or more).

`make_geom5.py` turns a fit into `geom.py`, sizing the drive arm and rod for the lift.
`sweep_chunk.py`/`sweep_merge.py` run the overlap and clearance sweep (116 poses), the slider and drive included.

## Status

See the page's chart for the sweep result.
No triangular covers (dropped Dec 20) and no spine web: the sheave shafts A run in the round bulkhead. Sweep: no overlaps in 116 poses; closest approach 0.15 mm, the designed layer gap.

Tried and rejected: putting each leg's slider shaft D3 directly below its upper-frame pivot D4. Upper frame and lower tube then form a near-parallelogram with a ~5 mm base, which can't turn the wheel far enough to stow it (fits `fit10`–`fit12`: pen 700–4000 vs 3 for the current design; with the strut directions freed by 5° the best fit barely retracts). Open: whether the drive arm should go on a separate jackshaft rather than the sheave shaft.

## In the common airplane

This gear was designed upright, in an older round fuselage. `to_airplane.py` puts the same links into the airplane the other designs use (oval fuselage, 6° lean, 7.2 mm further aft) for the shared page. It was not refitted to that fuselage, so it touches the wheel-well edge over more of the swing than the others, and its overlap sweep was run upright. The belly fairing C36 is left out because the slider comes down through it.
