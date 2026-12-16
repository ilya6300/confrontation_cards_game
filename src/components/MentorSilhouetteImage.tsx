import React, { useEffect, useState } from 'react';
import { CardSide } from '../types/game';

interface MentorSilhouetteImageProps {
  src: string;
  alt: string;
  side: CardSide;
  className?: string;
}

const cutoutCache = new Map<string, string>();

/**
 * Flood-fills connected near-black studio background pixels from the image border
 * so the character renders as a genuine standalone silhouette without any rectangular card frame.
 */
async function extractBlackBackgroundCutout(src: string): Promise<string> {
  const cached = cutoutCache.get(src);
  if (cached) return cached;

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const maxDim = 760;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }

        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;
        const total = w * h;
        const visited = new Uint8Array(total);
        const queue = new Int32Array(total);
        let head = 0;
        let tail = 0;

        const isDarkBg = (idx: number) => {
          const p = idx * 4;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          return Math.max(r, g, b) <= 34;
        };

        const enqueue = (idx: number) => {
          if (visited[idx]) return;
          if (!isDarkBg(idx)) return;
          visited[idx] = 1;
          queue[tail++] = idx;
        };

        // Seed flood fill from all 4 image edges
        for (let x = 0; x < w; x++) {
          enqueue(x);
          enqueue((h - 1) * w + x);
        }
        for (let y = 0; y < h; y++) {
          enqueue(y * w);
          enqueue(y * w + (w - 1));
        }

        while (head < tail) {
          const curr = queue[head++];
          const cx = curr % w;
          const cy = (curr - cx) / w;

          if (cx > 0) enqueue(curr - 1);
          if (cx < w - 1) enqueue(curr + 1);
          if (cy > 0) enqueue(curr - w);
          if (cy < h - 1) enqueue(curr + w);
        }

        // Clear visited background pixels and smoothly feather immediate boundary pixels
        for (let i = 0; i < total; i++) {
          if (visited[i]) {
            data[i * 4 + 3] = 0;
          }
        }

        // 1-pass soft edge feathering on non-visited pixels bordering transparent background
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const idx = y * w + x;
            if (visited[idx]) continue;
            const bordersBg =
              visited[idx - 1] ||
              visited[idx + 1] ||
              visited[idx - w] ||
              visited[idx + w];
            if (bordersBg) {
              const p = idx * 4;
              const lum = Math.max(data[p], data[p + 1], data[p + 2]);
              if (lum < 58) {
                data[p + 3] = Math.round((lum / 58) * 210);
              }
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);
        const resultUrl = canvas.toDataURL('image/png');
        cutoutCache.set(src, resultUrl);
        resolve(resultUrl);
      } catch {
        resolve(src);
      }
    };
    img.onerror = () => reject(new Error('Failed to load mentor silhouette'));
    img.src = src;
  });
}

export const MentorSilhouetteImage: React.FC<MentorSilhouetteImageProps> = ({
  src,
  alt,
  side,
  className = '',
}) => {
  const [cutoutSrc, setCutoutSrc] = useState<string>(() => cutoutCache.get(src) ?? src);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let active = true;
    setHasError(false);
    const cached = cutoutCache.get(src);
    if (cached) {
      setCutoutSrc(cached);
      return;
    }
    extractBlackBackgroundCutout(src)
      .then((url) => {
        if (active) setCutoutSrc(url);
      })
      .catch(() => {
        if (active) setCutoutSrc(src);
      });
    return () => {
      active = false;
    };
  }, [src]);

  const silhouetteGlowClass =
    side === 'resistance'
      ? 'drop-shadow-[0_0_24px_rgba(103,194,222,0.52)] drop-shadow-[0_14px_26px_rgba(0,0,0,0.95)]'
      : side === 'cyber_aliens'
      ? 'drop-shadow-[0_0_24px_rgba(52,211,153,0.52)] drop-shadow-[0_14px_26px_rgba(0,0,0,0.95)]'
      : 'drop-shadow-[0_0_24px_rgba(217,74,90,0.56)] drop-shadow-[0_14px_26px_rgba(0,0,0,0.95)]';

  if (hasError) {
    return null;
  }

  return (
    <img
      src={cutoutSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      draggable={false}
      onError={() => setHasError(true)}
      className={`select-none pointer-events-none object-contain object-bottom ${silhouetteGlowClass} ${className}`}
    />
  );
};
