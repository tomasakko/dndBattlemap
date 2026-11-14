import type { MapImage, Point, Rotation, View } from './model';

/**
 * Turning a battlemap in quarter turns. Areas stay in the image's own coordinates ("map space"), so turning
 * never touches them; views are in "display space": the image as it appears once turned. The viewport maths
 * works on display space unchanged, given `displayImage`.
 */

export const ROTATIONS: readonly Rotation[] = [0, 90, 180, 270];

export function isRotation(value: unknown): value is Rotation {
  return ROTATIONS.includes(value as Rotation);
}

/** A quarter turn clockwise (1) or anticlockwise (-1) from `rotation`. */
export function rotateBy(rotation: Rotation, direction: 1 | -1): Rotation {
  return ((((rotation + direction * 90) % 360) + 360) % 360) as Rotation;
}

/** The image as it appears once turned: width and height swap for a quarter turn. */
export function displayImage(map: MapImage, rotation: Rotation): MapImage {
  return rotation === 90 || rotation === 270 ? { ...map, width: map.height, height: map.width } : map;
}

/** Where a point on the image ends up on the turned map. */
export function toDisplay(map: MapImage, rotation: Rotation, p: Point): Point {
  switch (rotation) {
    case 90:
      return { x: map.height - p.y, y: p.x };
    case 180:
      return { x: map.width - p.x, y: map.height - p.y };
    case 270:
      return { x: p.y, y: map.width - p.x };
    default:
      return { x: p.x, y: p.y };
  }
}

/** The point on the image shown at a spot of the turned map. */
export function fromDisplay(map: MapImage, rotation: Rotation, p: Point): Point {
  switch (rotation) {
    case 90:
      return { x: p.y, y: map.height - p.x };
    case 180:
      return { x: map.width - p.x, y: map.height - p.y };
    case 270:
      return { x: map.width - p.y, y: p.x };
    default:
      return { x: p.x, y: p.y };
  }
}

/** SVG transform that draws the image (and anything in map space) turned, in display space. */
export function rotationTransform(map: MapImage, rotation: Rotation): string {
  switch (rotation) {
    case 90:
      return `translate(${map.height} 0) rotate(90)`;
    case 180:
      return `translate(${map.width} ${map.height}) rotate(180)`;
    case 270:
      return `translate(0 ${map.width}) rotate(270)`;
    default:
      return '';
  }
}

/** The same view after turning the map: what was in the middle of the screen stays there, at the same zoom. */
export function rotateView(map: MapImage, view: View, from: Rotation, to: Rotation): View {
  const centre = toDisplay(map, to, fromDisplay(map, from, { x: view.cx, y: view.cy }));
  return { zoom: view.zoom, cx: centre.x, cy: centre.y };
}
