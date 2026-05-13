import { useEffect, useState } from 'react';

function spacingVarToPx(varName: string): number {
  const root = document.documentElement;
  const raw = getComputedStyle(root).getPropertyValue(varName).trim();
  if (!raw) return 0;
  if (raw.endsWith('px')) return Number.parseFloat(raw);

  const rootFontPx = Number.parseFloat(getComputedStyle(root).fontSize) || 16;
  if (raw.endsWith('rem')) return Number.parseFloat(raw) * rootFontPx;

  const n = Number.parseFloat(raw);
  return Number.isFinite(n) ? n : 0;
}

/** Matches breakpoints in App.css for `.app-main`. */
export function computeMainPaddingTop(
  innerWidth: number,
  hasActivityHeader: boolean
): number {
  if (hasActivityHeader) return innerWidth <= 480 ? 16 : 64;

  if (innerWidth <= 480)
    return spacingVarToPx('--spacing-1600');
  if (innerWidth <= 640)
    return spacingVarToPx('--spacing-2400');
  return 184;
}

export function useResponsiveMainPaddingTop(hasActivityHeader: boolean): number {
  const [paddingTop, setPaddingTop] = useState<number>(() =>
    typeof window !== 'undefined'
      ? computeMainPaddingTop(window.innerWidth, hasActivityHeader)
      : hasActivityHeader
        ? 64
        : 184
  );

  useEffect(() => {
    const update = () => {
      setPaddingTop(
        computeMainPaddingTop(window.innerWidth, hasActivityHeader)
      );
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [hasActivityHeader]);

  return paddingTop;
}
