import { useEffect, useRef } from 'react';
import { drawPetCharacter } from '../engine/renderer';
import type { CharacterStyle } from '../engine/types';

interface StyleThumbnailProps {
  style: CharacterStyle;
  size?: number;
}

export function StyleThumbnail({ style, size = 84 }: StyleThumbnailProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    drawPetCharacter(ctx, { ...style, scale: 1 }, {
      x: size * 0.5,
      y: size * 0.72,
      facing: 1,
      pose: 'idle',
      time: 0.4,
      scaleMultiplier: (size / 84) * 0.86,
      showBones: false,
      showHotspot: false,
    });
  }, [style, size]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      className="block mx-auto pointer-events-none"
      style={{ width: size, height: size }}
      aria-hidden="true"
    />
  );
}
