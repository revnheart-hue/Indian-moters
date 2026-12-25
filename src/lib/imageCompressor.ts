import type { CompressedImageResult } from '../types';

const MAX_DIMENSION = 1200;
const TARGET_MAX_BYTES = 200 * 1024; // 200 KB

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read the selected image file.'));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

/**
 * Compresses a product image in the browser before upload:
 * - Resizes longest edge to at most 1200px
 * - Encodes as WebP (or JPEG fallback)
 * - Steps quality down iteratively to stay under 200 KB
 */
export async function compressProductImage(file: File): Promise<CompressedImageResult> {
  const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
  if (!validTypes.includes(file.type)) {
    throw new Error('Please upload a JPEG, PNG, WebP, or AVIF image.');
  }

  const img = await loadImage(file);
  const originalBytes = file.size;

  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;

  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    if (width >= height) {
      height = Math.round((height * MAX_DIMENSION) / width);
      width = MAX_DIMENSION;
    } else {
      width = Math.round((width * MAX_DIMENSION) / height);
      height = MAX_DIMENSION;
    }
  }

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser canvas is unavailable for image compression.');
  }

  const draw = (w: number, h: number) => {
    canvas.width = w;
    canvas.height = h;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
  };

  draw(width, height);

  // Detect WebP support in canvas.toBlob
  let mimeType = 'image/webp';
  let ext = 'webp';
  let probe = await canvasToBlob(canvas, mimeType, 0.82);
  if (!probe || probe.type !== 'image/webp') {
    mimeType = 'image/jpeg';
    ext = 'jpg';
    probe = await canvasToBlob(canvas, mimeType, 0.82);
  }

  if (!probe) {
    throw new Error('Failed to encode compressed image.');
  }

  let bestBlob = probe;
  let quality = 0.8;

  // Step down quality to aim for < 200 KB
  while (bestBlob.size > TARGET_MAX_BYTES && quality >= 0.42) {
    const attempt = await canvasToBlob(canvas, mimeType, quality);
    if (attempt) {
      bestBlob = attempt;
    }
    quality -= 0.08;
  }

  // If still slightly above 200 KB, gently scale down dimensions
  let scale = 0.86;
  while (bestBlob.size > TARGET_MAX_BYTES && width > 560 && height > 560 && scale > 0.5) {
    width = Math.round(width * scale);
    height = Math.round(height * scale);
    draw(width, height);
    const attempt = await canvasToBlob(canvas, mimeType, 0.72);
    if (attempt) {
      bestBlob = attempt;
    }
    scale -= 0.12;
  }

  const baseName = file.name.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]+/g, '-').toLowerCase() || 'product';
  const compressedFile = new File([bestBlob], `${baseName}-${Date.now()}.${ext}`, {
    type: mimeType,
    lastModified: Date.now(),
  });

  const savedPercent =
    originalBytes > 0
      ? Math.max(0, Math.round(((originalBytes - compressedFile.size) / originalBytes) * 100))
      : 0;

  return {
    file: compressedFile,
    originalBytes,
    compressedBytes: compressedFile.size,
    width,
    height,
    format: ext.toUpperCase(),
    savedPercent,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
