# Experiment round 2 (parked): keel rocker mechanism

**Status:** tried 20 Dec 2026, stopped. The fixed keel (E7) remains the adopted design.

## What was tried

Each leg's lower-tube pivot D3 rides on a **rocker** K–D3, with K on the keel web inside the fuselage. A **drive link** from a **drive arm** on the sheave shaft swings the rocker, so with one input D3 hangs below the belly when the gear is down (as in the photo) and is drawn inside when it is up. The photo-shaped triangular **covers** are fixed to the lower tubes and must end up shut, flush with the skin, when stowed.

Layers outside the keel-web ears: rockers |y| 6.13–6.93 mm, drive arms 7.08–7.88 mm, drive links 8.03–8.83 mm.

## Result

| Stage | Outcome |
|---|---|
| Fit with the original rules (`fit4_41.json`) | Closed to under 0.1 mm, with an 11.8 mm oleo (vs 23.6 mm fixed keel). |
| CAD check of that fit (loaded, half-way, stowed) | **Real collisions the fit didn't model:** the D3 pin through the upper frame (fixable: use stubs); left and right covers meeting at the centre line; the upper frame across sheave shaft A when stowed; the lower tube over D4's pin and boss. |
| Refit with those rules added (`fit4_61.json`) | Does not close. Every seed lands at the same best design with penalty 77: the covers can't shut, shaft A and D4 can't be cleared, and the upper-frame pivot D4 is crowded to 1.0 mm from the centre line. |

## Why it fights

As the gear retracts, the rocker brings D3 inboard and up beside D4 and under the crank shaft A, in the same small region the upper frame and lower tubes sweep through. In the fixed-keel design D3 stays put, away from D4, so the shaft and boss crossings never come into play.

## Ways it might still work (untried)

- **Split shaft A**: stub shafts and a separate coupling, so the shaft doesn't cross every layer at A.
- **Hinged covers** instead of rigid ones (they then needn't follow the lower tube's rotation).
- **A rocker pivot K higher and further outboard**, or a slider instead of a rocker.

## Files

`fit4.py` with `fit_photo_mk.py` (the mechanism-aware fitter core); `diag4.py`; `make_geom4.py` (writes `geom.py` from a fit); the CAD changes for the rocker build (`parts2.py`, `assy2.py`, `sweep2_lib.py`, `sweep_chunk.py`, `fus_mesh.py`).
