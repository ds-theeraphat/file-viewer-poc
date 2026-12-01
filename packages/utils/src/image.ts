export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
// Above this, don't even try to decode/compress client-side — reject outright rather than let
// the browser choke on cropping a 40 MB RAW-derived photo. Below it and above MAX_UPLOAD_BYTES,
// compressImageUnderLimit still applies.
export const MAX_SOURCE_BYTES = 25 * 1024 * 1024;
const AVATAR_OUTPUT_SIZE = 512;

const MAX_COMPRESS_DIMENSION = 2048;
const MIN_COMPRESS_DIMENSION = 512;
const JPEG_QUALITY_STEPS = [0.85, 0.7, 0.55, 0.4] as const;

export interface Area {
  x: number;
  y: number;
  width: number;
  height: number;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not decode image"));
    img.src = src;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Canvas encode failed"))), type, quality);
  });
}

/**
 * Re-encodes the image under `maxBytes` if it's over the limit, walking a JPEG quality
 * ladder before falling back to shrinking dimensions. Never rejects outright — returns the
 * best-effort blob even if the floor dimension is reached and it's still over the limit,
 * since the final crop export is always AVATAR_OUTPUT_SIZE regardless of this working copy.
 */
export async function compressImageUnderLimit(
  file: Blob,
  maxBytes = MAX_UPLOAD_BYTES,
): Promise<{ blob: Blob; wasCompressed: boolean }> {
  if (file.size <= maxBytes) return { blob: file, wasCompressed: false };

  const url = URL.createObjectURL(file);
  try {
    const image = await loadImage(url);
    let width = Math.min(image.naturalWidth, MAX_COMPRESS_DIMENSION);
    let height = Math.round((width / image.naturalWidth) * image.naturalHeight);
    let best: Blob | null = null;

    while (width >= MIN_COMPRESS_DIMENSION) {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      canvas.getContext("2d")!.drawImage(image, 0, 0, width, height);

      for (const quality of JPEG_QUALITY_STEPS) {
        const blob = await canvasToBlob(canvas, "image/jpeg", quality);
        best = blob;
        if (blob.size <= maxBytes) return { blob, wasCompressed: true };
      }

      width = Math.round(width * 0.8);
      height = Math.round(height * 0.8);
    }

    return { blob: best ?? file, wasCompressed: true };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Extracts `croppedAreaPixels` (in unrotated source-image pixel coordinates, react-easy-crop's
 * contract) from `imageSrc` after applying `rotation`, scaled to `outputSize`x`outputSize`.
 *
 * Rotation is applied by drawing the source into a scratch canvas sized to its rotated bounding
 * box, transformed in this exact order: translate to the canvas center, rotate, translate back
 * by the image's own half-dimensions, then draw at the origin. Rotating before the first
 * translate would pivot around the canvas's top-left corner instead of its center.
 */
export async function getCroppedImage(
  imageSrc: string,
  croppedAreaPixels: Area,
  rotation: number,
  outputSize = AVATAR_OUTPUT_SIZE,
): Promise<Blob> {
  const image = await loadImage(imageSrc);

  const rotRad = (rotation * Math.PI) / 180;
  const boundingWidth =
    Math.abs(Math.cos(rotRad) * image.naturalWidth) + Math.abs(Math.sin(rotRad) * image.naturalHeight);
  const boundingHeight =
    Math.abs(Math.sin(rotRad) * image.naturalWidth) + Math.abs(Math.cos(rotRad) * image.naturalHeight);

  const scratch = document.createElement("canvas");
  scratch.width = boundingWidth;
  scratch.height = boundingHeight;
  const scratchCtx = scratch.getContext("2d")!;
  scratchCtx.translate(boundingWidth / 2, boundingHeight / 2);
  scratchCtx.rotate(rotRad);
  scratchCtx.translate(-image.naturalWidth / 2, -image.naturalHeight / 2);
  scratchCtx.drawImage(image, 0, 0);

  const output = document.createElement("canvas");
  output.width = outputSize;
  output.height = outputSize;
  output
    .getContext("2d")!
    .drawImage(
      scratch,
      croppedAreaPixels.x + (boundingWidth - image.naturalWidth) / 2,
      croppedAreaPixels.y + (boundingHeight - image.naturalHeight) / 2,
      croppedAreaPixels.width,
      croppedAreaPixels.height,
      0,
      0,
      outputSize,
      outputSize,
    );

  // Always WebP regardless of the source format — smaller and consistent, and it's what the
  // backend stores anyway (`avatars/{userId}.webp`). Safari <16 has no canvas WebP encoder;
  // `canvasToBlob` rejects there (`toBlob` calls back with `null`), so fall back to JPEG.
  try {
    return await canvasToBlob(output, "image/webp", 0.9);
  } catch {
    return canvasToBlob(output, "image/jpeg", 0.9);
  }
}
