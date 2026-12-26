# The 8GN1 icon

A small robot that reads as an 8: an outlined head and a solid body. It holds a brush upright: the handle and the arm are in the robot's own colour, and the tip is a dot in the system's accent colour. The dot is also the "first" in Eight-Gen-First.

Everything here is made from the SVG files. The PNG files, and the copies the catalogue uses, are written by `node scripts/brand.mjs`. Change an SVG, run the script, commit both.

## The files

| File | Use it for |
|---|---|
| `mark.svg` | The icon alone, on a light ground |
| `mark-on-dark.svg` | The icon alone, on a dark ground |
| `tile.svg` | The icon on its dark tile: an app icon, a large picture |
| `tile-small.svg` | The tile at 16 to 32 pixels. Heavier lines, a thicker brush and a larger dot, so it survives a browser tab |
| `avatar.svg` | A square to the edge, drawn smaller, for places that crop to a circle |
| `png/tile-512.png`, `png/tile-180.png` | The tile as a picture |
| `png/avatar-512.png` | The avatar for an organisation or a profile |
| `png/social-preview.png` | 1280 by 640, the picture shown when a link to the repository is shared |

## Colours

| | Light ground | Dark ground |
|---|---|---|
| Ink | `#1D1F20` | `#F4F4F5` |
| Dot | `#6E4FD4` | `#A590F0` |
| Tile | `#17181A`, white ink, dot `#8E73EA` | the same |

## Using it

- Keep clear space around it of at least the width of the dot.
- Do not recolour the ink, stretch it, or put the light version on a dark ground.
- Below 32 pixels, use `tile-small.svg`.
- The name beside it is set as text, "8GN1", in a bold sans-serif. There is no drawn wordmark.

The icon is for 8GN1 itself and for saying that something is built with 8GN1. It comes under the same licence as the rest of the repository.
