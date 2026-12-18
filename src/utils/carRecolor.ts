import { CAR_COLORS, type CarColorId } from '../types';

const cache = new Map<CarColorId, HTMLCanvasElement>();
let baseImage: HTMLImageElement | null = null;
let loadPromise: Promise<HTMLImageElement> | null = null;

export function loadDusterImage(): Promise<HTMLImageElement> {
  if (baseImage && baseImage.complete && baseImage.naturalWidth > 0) {
    return Promise.resolve(baseImage);
  }
  if (!loadPromise) {
    loadPromise = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        baseImage = img;
        resolve(img);
      };
      img.onerror = (err) => reject(err);
      img.src = '/assets/duster-car.png';
    });
  }
  return loadPromise;
}

export function getRecoloredDusterCanvas(
  img: HTMLImageElement,
  colorId: CarColorId,
): HTMLCanvasElement | HTMLImageElement {
  if (colorId === 'silver') return img;
  const cached = cache.get(colorId);
  if (cached) return cached;

  const preset = CAR_COLORS.find((c) => c.id === colorId);
  if (!preset) return img;

  const w = img.naturalWidth || 444;
  const h = img.naturalHeight || 385;
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const ctx = off.getContext('2d');
  if (!ctx) return img;

  ctx.drawImage(img, 0, 0, w, h);
  const frame = ctx.getImageData(0, 0, w, h);
  const d = frame.data;
  const [tr, tg, tb] = preset.rgb;

  for (let y = 0; y < h; y++) {
    const ny = y / h;
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const a = d[idx + 3];
      if (a < 20) continue;

      const r = d[idx];
      const g = d[idx + 1];
      const b = d[idx + 2];

      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const sat = max - min;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      // Preserve red taillights & bumper reflectors
      if (r - g > 24 && r - b > 24) continue;
      // Preserve dark tires, black bumper trim, and dark seals
      if (lum < 78) continue;

      const nx = x / w;
      // Preserve rear windshield glass region (upper center)
      if (ny > 0.05 && ny < 0.36 && nx > 0.14 && nx < 0.86 && lum < 185) continue;
      // Preserve central black DUSTER emblem strip and license plate frame
      if (ny > 0.40 && ny < 0.63 && nx > 0.26 && nx < 0.74) continue;
      // Preserve bottom silver skid plate & tow hitch
      if (ny > 0.76 && nx > 0.13 && nx < 0.87) continue;

      // Preserve very neutral silver/metallic bodywork only
      if (sat > 38) continue;

      // Normalize brightness around metallic midpoint (~200) and apply paint color
      const shade = Math.min(1.22, Math.max(0.28, (lum / 205) ** preset.contrastBoost));
      const spec = lum > 225 ? (lum - 225) * 0.55 : 0;

      d[idx] = Math.min(255, Math.round(tr * shade + spec));
      d[idx + 1] = Math.min(255, Math.round(tg * shade + spec));
      d[idx + 2] = Math.min(255, Math.round(tb * shade + spec));
    }
  }

  ctx.putImageData(frame, 0, 0);
  cache.set(colorId, off);
  return off;
}
