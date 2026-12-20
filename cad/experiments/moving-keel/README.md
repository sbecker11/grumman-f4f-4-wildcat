# Experiment (parked): retracting keel fitting with fixed cover plates

**Status:** tried 19 Dec 2026, not adopted. Kept for a possible future extension.

## Idea

On the parked airplane (photo NH 97483) the keel fittings and the lightened triangular plates hang below the belly. In flight, with the gear up, nothing should hang below it. So the fitting that carries the lower-tube pivots D3 may **move with the retraction**: it would be down when the gear is down and drawn up inside the fuselage when the gear is up. It would be driven by the crank, not by the aircraft's weight, since the oleo takes the weight. The triangular covers, fixed to the lower tubes as in kit part C35, would then fold up and end up shut inside the skin.

## Result of the fit (`fit3.py`, seed 5, `fit3_5.json`)

Visible down pose and strut directions locked to the photo, as in the adopted design. D3's motion was prescribed as linear in crank angle; the drive link was not designed.

| | Adopted fixed keel | Moving keel fitting |
|---|---|---|
| D3, gear down (belly-relative) | (3.76, -2.91) mm | (9.00, -5.43) mm |
| D3, gear up | same place | (2.39, 5.83) mm: travel 13 mm, up 11.3 and inboard 6.6 |
| Below the belly in flight | E7 keel web sticks out 4.9 mm | nothing |
| Triangular covers (full photo shape) | not fitted; a rigid one would hang 4 mm out when stowed | shut inside the skin when stowed |
| Oleo / upper / lower / crank | 23.6 / 22.5 / 28.1 / 19.9 mm | 21.0 / 22.2 / 22.3 / 11.3 mm |
| Crank travel, stowed tilt | 123 deg, 20.8 deg | 136 deg, 24.9 deg |
| Rules | all pass | all pass except two tiny misses: stowed tire 0.1 mm off flush, plus a trace transmission-angle penalty |

## To make it real

1. Design the drive for the D3 carriage: a short link from the crank or the upper frame, or a cam. Refit with it as a true mechanism.
2. Rebuild the parts: keel web with a diagonal guide slot, a carriage per leg, and lower-tube links with the covers (`parts2.lower_link` sketch, FIN_PHOTO corners).
3. Extend the sweep to the carriage and covers, including the covers against the fuselage skin.
4. Animate the carriage and covers.

## Files

- `fit3.py`: the fit (imports `../fit2.py` and `fit_photo.py`).
- `fit_photo.py`: the fitter's core, extended with the keel travel (HL, HX) and the cover-shut check. It is backward compatible with `fit2.py`.
- `fit3_5.json`: the design vector. `z[9]` = HL (lift), `z[10]` = HX (sideways).

Run: `cd cad && PYTHONPATH=experiments/moving-keel:. python3 experiments/moving-keel/fit3.py 5 140`
