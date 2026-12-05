export type LoupeView = { id: string; zoom: number; x: number; y: number };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
export const photoPoint = (value: number) => Math.round(clamp(value, 0, 100));

export function initialView(id: string): LoupeView {
  return { id, zoom: 1, x: 50, y: 50 };
}

export function loupeHash(view: LoupeView) {
  return `#detale/${encodeURIComponent(view.id)}/${view.zoom}/${photoPoint(view.x)}/${photoPoint(view.y)}`;
}

export function parseLoupeHash(hash: string): LoupeView | null {
  const match = /^#detale\/([^/]+)\/([123])\/(\d{1,3})\/(\d{1,3})$/.exec(hash);
  if (!match) return null;
  try {
    return { id: decodeURIComponent(match[1]), zoom: Number(match[2]), x: photoPoint(Number(match[3])), y: photoPoint(Number(match[4])) };
  } catch {
    return null;
  }
}

export function photoGeometry(frameWidth: number, frameHeight: number, ratio: number, view: LoupeView) {
  const width = Math.min(frameWidth, frameHeight * ratio) * view.zoom;
  const height = width / ratio;
  const offset = (frame: number, photo: number, point: number) =>
    photo <= frame ? (frame - photo) / 2 : clamp(frame / 2 - photo * point / 100, frame - photo, 0);
  return { width, height, left: offset(frameWidth, width, view.x), top: offset(frameHeight, height, view.y) };
}
