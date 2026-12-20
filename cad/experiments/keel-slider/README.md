# Experiment: keel slider

An experiment, not the main design (that one is in `cad/`, page `docs/cad-animation.html`).
Page: `docs/cad-animation-keel-slider.html`.

## The idea

Both legs' lower-tube pivots D3 sit on one **keel slider** that moves straight up and down.
With the gear down the slider hangs below the belly, where the photo shows the lower tubes meeting the keel.
As the gear retracts it rises, pulling the lower tubes and their covers up with it.

- **Slider:** two plates, one fore and one aft (layer |y| 6.13–6.93 mm), joined by the two D3 shafts.
  That is one shaft per leg, so a single pair; each passes through both of that leg's lower tubes.
  Each plate also carries two side guide pins and the centre pin G.
- **Slotted guide:** two fixed plates (|y| 7.08–7.88), fore and aft, hang from the keel web.
  Each has three vertical slots (centre and ±3.2 mm) that the slider's pins run in.
  The keel web is shortened fore and aft so that the drive rod passes in front of it.
  Its ears still carry the fixed upper-frame pivots D4.
- **Drive (slider-crank):** a drive arm on the right sheave shaft A, radius RC ≈ 3.5 mm.
  Its pin sits close to the shaft centre, so a small throw gives the small lift.
  It swings symmetrically about horizontal over the 119° crank travel, which makes the slider start and stop gently.
  A rigid rod (|y| 8.03–8.83, fore side only) runs from the arm's pin Cp down to the slider's centre pin G.
- **Lift:** 6.0 mm on the model (0.24 in), 7.6 in at full size.
  The lower pivots go from 4.2 mm below the belly to 1.8 mm above it.

Like the main design, each leg has a single driver rod (crank) on the front side of its oleo, painted white like the wheel rims.

## How it was fitted

`fit5.py` (on `fit_photo_mk.py` in slider mode) re-fitted the hidden pivots with the visible stance locked to the photo, the same way as the main design.
During the fit, D3 rose linearly by a set lift over the retraction, capped at 6 mm.
The real slider-crank motion differs from linear by at most 0.4 mm; the CAD sweep checks the real motion.
Rules relaxed compared with the main design:
- the covers are not required to shut;
- the sheave shaft A and the D4 pivot may come to 1.8 mm from the centre line (their eyes clear the 1 mm webs by 0.15 mm or more).

`make_geom5.py` turns a fit into `geom.py`, sizing the drive arm and rod for the lift.
`sweep_chunk.py`/`sweep_merge.py` run the overlap and clearance sweep (116 poses), the slider and drive included.

## Status

Sweep: no overlaps in 116 poses; closest approach 0.137 mm (crank boss to upper frame, fully stowed), just under the 0.15 mm layer gap.
Open questions: whether the drive arm should go on a separate jackshaft rather than the sheave shaft, and whether hinged covers are needed so that they shut.
