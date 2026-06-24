function parseExifOrientation(exif: unknown): number | null {
  if (!exif) return null;

  if (typeof exif === 'string') {
    try {
      return parseExifOrientation(JSON.parse(exif));
    } catch {
      const numeric = Number.parseInt(exif, 10);
      return Number.isFinite(numeric) ? numeric : null;
    }
  }

  if (typeof exif !== 'object') return null;

  const record = exif as Record<string, unknown>;
  const keys = ['Orientation', 'orientation', 'Image Orientation', 'imageOrientation'];
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string') {
      const numeric = Number.parseInt(value, 10);
      if (Number.isFinite(numeric)) return numeric;
    }
  }

  return null;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image.'));
    img.src = src;
  });
}

function getMimeType(dataUrl: string): string {
  const match = /^data:([^;,]+)[;,]/i.exec(dataUrl);
  return match?.[1] ?? 'image/jpeg';
}

function applyOrientationTransform(
  ctx: CanvasRenderingContext2D,
  orientation: number,
  width: number,
  height: number
) {
  switch (orientation) {
    case 2:
      ctx.transform(-1, 0, 0, 1, width, 0);
      break;
    case 3:
      ctx.transform(-1, 0, 0, -1, width, height);
      break;
    case 4:
      ctx.transform(1, 0, 0, -1, 0, height);
      break;
    case 5:
      ctx.transform(0, 1, 1, 0, 0, 0);
      break;
    case 6:
      ctx.transform(0, 1, -1, 0, height, 0);
      break;
    case 7:
      ctx.transform(0, -1, -1, 0, height, width);
      break;
    case 8:
      ctx.transform(0, -1, 1, 0, 0, width);
      break;
    default:
      break;
  }
}

export async function normalizeImageOrientation(dataUrl: string, exif: unknown): Promise<string> {
  const orientation = parseExifOrientation(exif);
  if (!orientation || orientation === 1) return dataUrl;

  const img = await loadImage(dataUrl);
  const width = img.naturalWidth;
  const height = img.naturalHeight;
  const canvas = document.createElement('canvas');
  const swapSides = [5, 6, 7, 8].includes(orientation);

  canvas.width = swapSides ? height : width;
  canvas.height = swapSides ? width : height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to initialize canvas.');
  }

  applyOrientationTransform(ctx, orientation, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL(getMimeType(dataUrl), 0.92);
}

export async function toDataUrl(src: string): Promise<string> {
  if (src.startsWith('data:')) return src;

  const response = await fetch(src);
  if (!response.ok) {
    throw new Error(`Failed to fetch image (${response.status}).`);
  }

  const blob = await response.blob();
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Failed to convert image to data URL.'));
    };
    reader.onerror = () => reject(new Error('Failed to read image blob.'));
    reader.readAsDataURL(blob);
  });
}
