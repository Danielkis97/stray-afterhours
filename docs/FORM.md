# The contract between pictures and light (29.12.)

Every opaque pixel of a body sprite can carry which way it faces and whether it is shiny, hidden in the lowest bits of its colour.
Nothing is drawn twice, every draw path of the game (mirrored, tinted, squashed, sliced) stays as it is, and whoever carries nothing is lit as before.

**Direction** in screen space: x to the right, y DOWN, z towards the viewer. 32 directions, code d:
- 0: (0, 0, 1)
- 1..6: 28 degrees off the axis, azimuth (d-1) * 360/6
- 7..17: 54 degrees, azimuth (d-7) * 360/11
- 18..31: 80 degrees, azimuth (d-18) * 360/14
with x = sin(polar) * cos(az), y = sin(polar) * sin(az), z = cos(polar).
**Shiny** s: 1 for metal, glass, lacquer, wet skin; 0 for fur, cloth, wood, stone.
v = d | s << 5 (six bits).

**Where the bits lie** (8-bit RGB, only pixels with alpha 255):
- R bits 0-1 = v bits 0-1, G bits 0-1 = v bits 2-3, B bits 2-3 = v bits 4-5
- B bits 0-1 = column mark: (x mod 3), x counted inside the sprite canvas from its left edge. 3 = "carries nothing".
Each channel takes the value nearest to the old one that has these low bits (0..255).

**How the shader reads it** (gfx/gpu.ts, PREP): it compares the column mark with the neighbours at x-2..x+2. Rising to the right: as painted. Falling: the sprite is
mirrored, x of the direction is turned round. Neither: carries nothing (a tint, a see-through copy, an effect), the old silhouette light is used. So the marks must run through whole rows of
a sprite without a jump, outline pixels included (they get the direction of the nearest inner pixel).

**Baked sun.** The Blender sheets were rendered with a key light from the upper left front, a blue rim from the right back and a thin warm rim from the left (art/figures/fig.py setup()).
The shader takes it out again by direction (a table of 32 factors), so the colour pictures stay as they are for the interface and for machines without WebGL2.
