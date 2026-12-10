import { useEffect, useState, type ReactNode } from 'react';
import { getMediaAsset } from '../config/mediaAssets';

interface MediaImageProps {
  assetKey: string;
  alt: string;
  aspectRatio?: '16:9' | '4:3' | '1:1' | 'auto';
  priority?: boolean;
  fallback: ReactNode;
  className?: string;
}

const ASPECT_CLASS_MAP = {
  '16:9': 'aspect-video',
  '4:3': 'aspect-[4/3]',
  '1:1': 'aspect-square',
  auto: '',
} as const;

/**
 * Hiển thị ảnh nguyên vẹn theo đúng tỉ lệ quy định (16:9, 4:3, 1:1 hoặc giữ nguyên tỉ lệ thực tế auto).
 * - Không cắt xén (dùng object-contain hoặc w-full h-auto), không kéo giãn.
 * - Không chèn chữ hay nút bấm đè lên ảnh thật.
 * - Ưu tiên tải sớm khi priority = true, dùng lazy loading cho ảnh phía dưới.
 */
export function MediaImage({
  assetKey,
  alt,
  aspectRatio = '4:3',
  priority = false,
  fallback,
  className = '',
}: MediaImageProps) {
  const asset = getMediaAsset(assetKey);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [assetKey, asset.src]);

  const showImage = Boolean(asset.src) && !hasError;
  const isNaturalAspect = aspectRatio === 'auto';

  return (
    <div
      className={`relative w-full overflow-hidden bg-white ${ASPECT_CLASS_MAP[aspectRatio]} ${className}`}
    >
      {showImage && asset.src ? (
        <img
          key={asset.src}
          src={asset.src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          fetchPriority={priority ? 'high' : 'auto'}
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
          className={
            isNaturalAspect
              ? 'w-full h-auto block object-contain'
              : 'w-full h-full block object-contain'
          }
        />
      ) : (
        <div className="w-full h-full">{fallback}</div>
      )}
    </div>
  );
}
