import { useEffect, useState } from 'react';

export interface ViewportLayout {
  width: number;
  height: number;
  isPortrait: boolean;
  isPhonePortrait: boolean;
  isTabletPortrait: boolean;
  isLandscape: boolean;
  isCompactLandscape: boolean;
}

function measureViewport(): ViewportLayout {
  if (typeof window === 'undefined') {
    return {
      width: 1280,
      height: 720,
      isPortrait: false,
      isPhonePortrait: false,
      isTabletPortrait: false,
      isLandscape: true,
      isCompactLandscape: false,
    };
  }

  const width = window.innerWidth || document.documentElement.clientWidth || 1280;
  const height = window.innerHeight || document.documentElement.clientHeight || 720;
  const mediaPortrait =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(orientation: portrait)').matches
      : false;
  const isPortrait = height > width || (height === width && mediaPortrait);
  const isPhonePortrait = isPortrait && width < 768;
  const isTabletPortrait = isPortrait && width >= 768;
  const isLandscape = !isPortrait;
  const isCompactLandscape = isLandscape && height <= 560;

  return {
    width,
    height,
    isPortrait,
    isPhonePortrait,
    isTabletPortrait,
    isLandscape,
    isCompactLandscape,
  };
}

/**
 * Hook theo dõi kích thước & hướng màn hình cho toàn bộ 12 trò chơi Toán 1.
 * - Nhận diện chính xác cả điện thoại dọc (<768px) lẫn iPad/tablet dọc (>=768px) qua `isPortrait`.
 * - Nhận diện màn hình điện thoại xoay ngang chiều cao thấp qua `isCompactLandscape`.
 * - Không bao giờ làm reset hay remount component trò chơi khi xoay máy / đổi kích thước cửa sổ.
 */
export function useViewportLayout(): ViewportLayout {
  const [layout, setLayout] = useState<ViewportLayout>(() => measureViewport());

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let settleTimer: number | null = null;
    const sync = () => {
      const next = measureViewport();
      setLayout((prev) =>
        prev.width === next.width &&
        prev.height === next.height &&
        prev.isPortrait === next.isPortrait &&
        prev.isCompactLandscape === next.isCompactLandscape
          ? prev
          : next
      );
    };

    const handleOrientation = () => {
      sync();
      if (settleTimer !== null) {
        window.clearTimeout(settleTimer);
      }
      settleTimer = window.setTimeout(sync, 160);
    };

    sync();
    window.addEventListener('resize', sync, { passive: true });
    window.addEventListener('orientationchange', handleOrientation, { passive: true });

    const mql =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(orientation: portrait)')
        : null;
    if (mql) {
      if (typeof mql.addEventListener === 'function') {
        mql.addEventListener('change', handleOrientation);
      } else if (typeof mql.addListener === 'function') {
        mql.addListener(handleOrientation);
      }
    }

    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', handleOrientation);
      if (settleTimer !== null) {
        window.clearTimeout(settleTimer);
      }
      if (mql) {
        if (typeof mql.removeEventListener === 'function') {
          mql.removeEventListener('change', handleOrientation);
        } else if (typeof mql.removeListener === 'function') {
          mql.removeListener(handleOrientation);
        }
      }
    };
  }, []);

  return layout;
}
