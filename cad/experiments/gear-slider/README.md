# Linking the shafts with the two ordered gears

**Question (Dec 27, 2026):** the ordered gears (module 0.2, 20 teeth, 4.0 mm pitch diameter) meshed with each other when the shafts were 4 mm apart. In the standard design the shafts are 32 mm apart. Can the gears still link the legs, perhaps with a home-made toothed belt?

**Answer:** yes, but with a flat toothed slider and not a belt. It is part of the standard design since Dec 27, in place of the crossed cords.

![The slider at both ends of its travel](slider.png)

## Why not a belt

- **Direction.** The legs mirror each other, so the shafts must turn in opposite directions. A plain toothed belt turns both the same way. It would have to cross over itself with a half twist in each run, about 77 mm of it (about 123 teeth), and rub where it crosses.
- **Pitch.** Rolling a gear along a flat strip leaves teeth 0.63 to 0.69 mm apart. Bent round the gear, the strip's back has further to go than its teeth, so it would need about 0.75 mm (for a back about 0.4 mm thick). Over the 10 or 11 teeth in contact the error adds up to about a whole tooth, and the belt would ride up and skip.
- **Need.** Each shaft turns less than half a turn (165 degrees), so nothing has to go round and round.

## The slider

A flat plate between the gears, with teeth on both side edges, sliding up and down on two guide rods. Moving up, it turns the two inner sides of the gears up, so the shafts turn in opposite directions. Rolling a gear along a flat edge gives exactly the right tooth spacing here, because the edge stays flat.

| | |
|---|---|
| Size | 28.4 x 10.6 x 2.0 mm |
| Travel | 5.8 mm, gear down (bottom) to gear up (top), and 0.16 mm lower when parked: the weight turns the drive crank arms 4.6 degrees past gear down |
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

## How it is mounted

One plate of styrene (38 x 6 mm, three layers of 0.030 in) is glued across the back of the kit's backplate. It carries both shafts and both guide rods, so it sets their spacing, and the kit's backplate needs no holes beyond the two for the shafts. A washer in front of the slider and one glued on the end of each rod keep it in place. The CAD is in `cad/standard/gear_link.py` and `assy2.py`.

## Making one

1. **Print it:** `gear_link_slider.stl` is in the next order.
2. **Or roll it:** cut styrene about 28.1 mm wide, warm the edge, and roll a gear along it on its shaft. 10 teeth should measure 6.28 mm. If they come out longer, the gear is not pressed deep enough.

## Still to check on the real parts

It reaches from 8.2 mm below the shafts to 8.2 mm above them, behind the backplate. Check that space against the kit's cockpit parts, and that the back of the backplate is flat where the styrene plate goes.
