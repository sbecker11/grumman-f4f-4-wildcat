# Linking the shafts with the two ordered gears

**Question (Dec 27, 2026):** the ordered gears (module 0.2, 20 teeth, 4.0 mm pitch diameter) meshed with each other when the shafts were 4 mm apart. In the standard design the shafts are 32 mm apart. Can the gears still link the legs, perhaps with a home-made toothed belt?

**Answer:** yes, but with a flat toothed slider and not a belt.

![The slider at both ends of its travel](slider.png)

## Why not a belt

- **Direction.** The legs mirror each other, so the shafts must turn in opposite directions. A plain toothed belt turns both the same way. It would have to cross over itself with a half twist in each run, about 77 mm of it (about 123 teeth), and rub where it crosses.
- **Pitch.** Rolling a gear along a flat strip leaves teeth 0.63 to 0.69 mm apart. Bent round the gear, the strip's back has further to go than its teeth, so it would need about 0.75 mm (for a back about 0.4 mm thick). Over the 10 or 11 teeth in contact the error adds up to about a whole tooth, and the belt would ride up and skip.
- **Need.** Each shaft turns less than half a turn (165 degrees), so nothing has to go round and round.

## The slider

A flat plate between the gears, with teeth on both side edges, sliding up and down on two guide rods. Moving up, it turns the two inner sides of the gears up, so the shafts turn in opposite directions. Rolling a gear along a flat edge gives exactly the right tooth spacing here, because the edge stays flat.

| | |
|---|---|
| Size | 28.4 x 9.0 x 2.0 mm |
| Travel | 5.8 mm, gear down (bottom) to gear up (top) |
| Slots | 1.69 mm wide, for two 1/16 in rods, 7.0 mm either side of the centre |
| Teeth | module 0.2, 20 degree pressure angle, 0.04 mm play |

`gear_slider.py` turns the tooth outlines through the whole travel (401 positions):

| Each shaft's distance from its designed place | Result |
|---|---|
| 0.10 mm too close | teeth jam |
| 0.05 mm too close to exact | free, 0.4 to 1.4 degrees of play |
| 0.10 mm too far | free, 3.6 degrees |
| 0.30 mm too far | still engaged, 8 degrees |

So err on the wide side when drilling, or use the slider and gears as the drilling guide.

It could also hold the gear up: a pin or catch on the slider would lock both legs, which this design still lacks. And it can be the handle that works the gear.

## Making one

1. **Print it:** `gear_link_slider.stl` is in the next order as a trial.
2. **Or roll it:** cut styrene about 28.1 mm wide, warm the edge, and roll a gear along it on its shaft. 10 teeth should measure 6.28 mm. If they come out longer, the gear is not pressed deep enough.

## Not checked

The slider is not in the 3D model yet. It sits behind the backplate where the cords run now, reaching from 7.4 mm below the shafts to 7.4 mm above them, so check that space against the kit's cockpit parts. The guide rods need two more holes in the kit's backplate, or a small bracket.
