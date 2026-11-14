import { displayImage, fromDisplay, isRotation, rotateBy, rotateView, toDisplay, ROTATIONS } from './rotation';

const map = { url: '', width: 1000, height: 500 };

describe('map rotation', () => {
  it('turns in quarter turns both ways', () => {
    expect(rotateBy(0, 1)).toBe(90);
    expect(rotateBy(270, 1)).toBe(0);
    expect(rotateBy(0, -1)).toBe(270);
    expect(rotateBy(90, -1)).toBe(0);
  });

  it('only accepts quarter turns', () => {
    expect(isRotation(180)).toBe(true);
    expect(isRotation(45)).toBe(false);
    expect(isRotation('90')).toBe(false);
  });

  it('swaps width and height for a quarter turn', () => {
    expect(displayImage(map, 90)).toEqual({ url: '', width: 500, height: 1000 });
    expect(displayImage(map, 180)).toBe(map);
  });

  it('moves corners where a clockwise turn puts them', () => {
    // The top-left corner of the image ends up top-right after a clockwise quarter turn.
    expect(toDisplay(map, 90, { x: 0, y: 0 })).toEqual({ x: 500, y: 0 });
    expect(toDisplay(map, 180, { x: 0, y: 0 })).toEqual({ x: 1000, y: 500 });
    expect(toDisplay(map, 270, { x: 0, y: 0 })).toEqual({ x: 0, y: 1000 });
  });

  it('turns points back to where they were', () => {
    const point = { x: 123, y: 45 };
    for (const rotation of ROTATIONS) {
      expect(fromDisplay(map, rotation, toDisplay(map, rotation, point))).toEqual(point);
    }
  });

  it('keeps the middle of the view in the middle', () => {
    // Centred on the image point (800, 100); after a clockwise turn that point sits at (400, 800).
    expect(rotateView(map, { zoom: 3, cx: 800, cy: 100 }, 0, 90)).toEqual({ zoom: 3, cx: 400, cy: 800 });
    expect(rotateView(map, { zoom: 3, cx: 400, cy: 800 }, 90, 0)).toEqual({ zoom: 3, cx: 800, cy: 100 });
  });
});
