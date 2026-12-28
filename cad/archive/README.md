# Archive

Experiments set aside for later use. Nothing here is part of the standard design, and `cad/build_animation.py` does not read this folder.

| Folder | What it is | Archived |
|---|---|---|
| [`dead-centre/`](dead-centre/README.md) | Square-ended knee, locked straight when parked, plus the linkage search (`linkage_search.cpp` and its results) | Dec 27, 2026 |

**To look at the square-ended knee:** open the 3D page and use the **Gear geometry** dropdown's option to load a file from disk, then pick `dead-centre/square-knee.js`. The red wheel-well contact marks are not shown for it.

**To bring it back:** move `dead-centre/` to `cad/experiments/`, move its `square-knee.js` to `docs/gear-data/`, and run `python3 cad/build_animation.py`. That returns it to the dropdown and recalculates its contact marks. `square-knee.js` is the only copy of its motion data, so keep it. The scripts' relative paths work in either place.
