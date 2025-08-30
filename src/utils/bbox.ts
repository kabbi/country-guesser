export type Bbox = [number, number, number, number];

export const extendedBbox = (a: Bbox, b: Bbox): Bbox => {
  const [ax1, ay1, ax2, ay2] = a;
  const [bx1, by1, bx2, by2] = b;
  return [Math.min(ax1, bx1), Math.min(ay1, by1), Math.max(ax2, bx2), Math.max(ay2, by2)];
};
