import { drawPetCharacter } from './renderer';
import type { CharacterStyle, PetPose } from './types';

/**
 * Renders the currently styled pet onto a crisp 512x512 transparent PNG sticker
 * with white die-cut sticker border and subtle drop shadow.
 */
export async function exportPetStickerPng(
  style: CharacterStyle,
  pose: PetPose = 'wave',
  size = 512,
): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, size, size);

  drawPetCharacter(
    ctx,
    {
      ...style,
      scale: 1,
      showOutline: true,
      showShadow: true,
    },
    {
      x: size * 0.5,
      y: size * 0.72,
      facing: 1,
      pivotFacing: 1,
      pose,
      time: 0.45,
      poseElapsed: 0.45,
      scaleMultiplier: (size / 512) * 3.85,
      blink: 0,
      pupilX: 0.15,
      pupilY: -0.05,
      headLookX: 0.1,
      headLookY: -0.04,
      tailChain: [0.06, 0.12, 0.16, 0.1],
      accessorySway: 0.08,
      accessoryLift: 0.4,
      showHotspot: false,
      showBones: false,
    },
  );

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png', 1.0);
  });
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
