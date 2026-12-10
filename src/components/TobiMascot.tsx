import { useState } from 'react';
import { getMediaAsset } from '../config/mediaAssets';
import type { FeedbackMood } from '../types/game';

interface TobiMascotProps {
  mood?: FeedbackMood;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  floating?: boolean;
  className?: string;
  /** Khi cần hiển thị phiên bản SVG đồng nhất bên trong khung tranh minh họa */
  forceVector?: boolean;
}

const SIZE_CLASS_MAP = {
  xs: 'w-9 h-9',
  sm: 'w-14 h-14',
  md: 'w-20 h-20',
  lg: 'w-28 h-28',
  xl: 'w-36 h-36 sm:w-44 sm:h-44',
} as const;

/**
 * Nhân vật đồng hành thống nhất TOBI:
 * Rô-bốt hoạt hình 3D thân màu trắng kết hợp xanh dương và vàng,
 * đầu tròn, khuôn mặt biểu cảm, mắt phát sáng, ăng-ten tròn màu vàng và tên TOBI trên ngực.
 * Tự động dùng ảnh `tobi.png` ngay khi giáo viên cung cấp.
 */
export function TobiMascot({
  mood = 'welcome',
  size = 'md',
  floating = false,
  className = '',
  forceVector = false,
}: TobiMascotProps) {
  const tobiAsset = getMediaAsset('tobi');
  const [imgFailed, setImgFailed] = useState(false);

  const showRealImage = !forceVector && Boolean(tobiAsset.src) && !imgFailed;

  if (showRealImage && tobiAsset.src) {
    return (
      <div
        className={`relative shrink-0 select-none ${SIZE_CLASS_MAP[size]} ${
          floating ? 'animate-tobi-float' : ''
        } ${className}`}
      >
        <img
          src={tobiAsset.src}
          alt="Nhân vật đồng hành rô-bốt TOBI"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative shrink-0 select-none ${SIZE_CLASS_MAP[size]} ${
        floating ? 'animate-tobi-float' : ''
      } ${className}`}
      role="img"
      aria-label="Nhân vật đồng hành rô-bốt TOBI"
    >
      <TobiVectorSvg mood={mood} />
    </div>
  );
}

export function TobiVectorSvg({ mood = 'welcome' }: { mood?: FeedbackMood }) {
  const isCelebrating = mood === 'correct' || mood === 'complete';
  const isThinking = mood === 'retry';

  return (
    <svg
      viewBox="0 0 200 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-full drop-shadow-[0_8px_14px_rgba(2,132,199,0.16)]"
    >
      <defs>
        <linearGradient id="tobiBodyGrad" x1="40" y1="30" x2="165" y2="200" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="68%" stopColor="#F0F8FF" />
          <stop offset="100%" stopColor="#D6ECFA" />
        </linearGradient>
        <linearGradient id="tobiBlueGrad" x1="35" y1="60" x2="170" y2="185" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="55%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#0369A1" />
        </linearGradient>
        <linearGradient id="tobiYellowGrad" x1="85" y1="6" x2="120" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id="tobiVisorGrad" x1="56" y1="58" x2="144" y2="108" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#1E3A5F" />
        </linearGradient>
        <radialGradient id="tobiEyeGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#E0F2FE" />
          <stop offset="55%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </radialGradient>
      </defs>

      {/* Bóng mềm dưới chân */}
      <ellipse cx="100" cy="208" rx="44" ry="8" fill="#0284C7" fillOpacity="0.14" />

      {/* Ăng-ten tròn màu vàng */}
      <line x1="100" y1="24" x2="100" y2="42" stroke="#0284C7" strokeWidth="6" strokeLinecap="round" />
      <circle cx="100" cy="18" r="11" fill="url(#tobiYellowGrad)" stroke="#D97706" strokeWidth="2" />
      <circle cx="96" cy="14" r="3.5" fill="#FEF9C3" fillOpacity="0.9" />

      {/* Tai tròn hai bên đầu màu xanh dương & vàng */}
      <rect x="28" y="66" width="16" height="32" rx="8" fill="url(#tobiBlueGrad)" />
      <rect x="25" y="74" width="6" height="16" rx="3" fill="url(#tobiYellowGrad)" />
      <rect x="156" y="66" width="16" height="32" rx="8" fill="url(#tobiBlueGrad)" />
      <rect x="169" y="74" width="6" height="16" rx="3" fill="url(#tobiYellowGrad)" />

      {/* Đầu tròn 3D màu trắng */}
      <rect
        x="38"
        y="38"
        width="124"
        height="84"
        rx="40"
        fill="url(#tobiBodyGrad)"
        stroke="#BAE6FD"
        strokeWidth="3"
      />
      {/* Ánh sáng đỉnh đầu */}
      <ellipse cx="82" cy="50" rx="26" ry="7" fill="#FFFFFF" fillOpacity="0.85" />

      {/* Mặt kính hiển thị biểu cảm */}
      <rect
        x="52"
        y="54"
        width="96"
        height="54"
        rx="24"
        fill="url(#tobiVisorGrad)"
        stroke="#0284C7"
        strokeWidth="2.5"
      />

      {/* Mắt phát sáng biểu cảm */}
      {isCelebrating ? (
        <>
          <path
            d="M70 80 C74 70, 86 70, 90 80"
            stroke="#67E8F9"
            strokeWidth="5.5"
            strokeLinecap="round"
          />
          <path
            d="M110 80 C114 70, 126 70, 130 80"
            stroke="#67E8F9"
            strokeWidth="5.5"
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          <circle cx="80" cy="77" r="10.5" fill="url(#tobiEyeGlow)" />
          <circle cx="83" cy="73" r="3.5" fill="#FFFFFF" />
          <circle cx="120" cy="77" r="10.5" fill="url(#tobiEyeGlow)" />
          <circle cx="123" cy="73" r="3.5" fill="#FFFFFF" />
        </>
      )}

      {/* Má hồng dịu nhẹ */}
      <ellipse cx="64" cy="91" rx="6" ry="3.2" fill="#38BDF8" fillOpacity="0.35" />
      <ellipse cx="136" cy="91" rx="6" ry="3.2" fill="#38BDF8" fillOpacity="0.35" />

      {/* Miệng biểu cảm thân thiện */}
      {isThinking ? (
        <path
          d="M91 95 Q100 91 109 95"
          stroke="#FDE047"
          strokeWidth="3.8"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M88 91 Q100 102 112 91"
          stroke="#FDE047"
          strokeWidth="4"
          strokeLinecap="round"
        />
      )}

      {/* Cổ xanh dương */}
      <rect x="84" y="119" width="32" height="10" rx="5" fill="#0284C7" />

      {/* Tay trái & tay phải */}
      <path
        d={isCelebrating ? 'M50 144 C30 132, 24 114, 30 100' : 'M52 142 C34 150, 30 164, 36 172'}
        stroke="url(#tobiBlueGrad)"
        strokeWidth="14"
        strokeLinecap="round"
      />
      <circle
        cx={isCelebrating ? 30 : 36}
        cy={isCelebrating ? 98 : 173}
        r="9"
        fill="url(#tobiYellowGrad)"
      />

      <path
        d={isCelebrating ? 'M150 144 C170 132, 176 114, 170 100' : 'M148 142 C166 140, 172 126, 168 114'}
        stroke="url(#tobiBlueGrad)"
        strokeWidth="14"
        strokeLinecap="round"
      />
      <circle
        cx={isCelebrating ? 170 : 168}
        cy={isCelebrating ? 98 : 112}
        r="9"
        fill="url(#tobiYellowGrad)"
      />

      {/* Thân rô-bốt trắng + viền xanh dương */}
      <rect
        x="52"
        y="126"
        width="96"
        height="64"
        rx="28"
        fill="url(#tobiBodyGrad)"
        stroke="#0284C7"
        strokeWidth="3"
      />

      {/* Viền đai vàng dưới bụng */}
      <path d="M62 174 H138" stroke="url(#tobiYellowGrad)" strokeWidth="6" strokeLinecap="round" />

      {/* Bảng tên TOBI trên ngực */}
      <rect x="66" y="139" width="68" height="26" rx="11" fill="url(#tobiBlueGrad)" />
      <text
        x="100"
        y="157"
        textAnchor="middle"
        fill="#FFFFFF"
        fontFamily="Nunito, sans-serif"
        fontWeight="900"
        fontSize="15"
        letterSpacing="1.4"
      >
        TOBI
      </text>

      {/* Hai chân tròn đáng yêu */}
      <rect x="68" y="186" width="22" height="16" rx="8" fill="url(#tobiBlueGrad)" />
      <rect x="110" y="186" width="22" height="16" rx="8" fill="url(#tobiBlueGrad)" />
      <rect x="70" y="196" width="18" height="6" rx="3" fill="url(#tobiYellowGrad)" />
      <rect x="112" y="196" width="18" height="6" rx="3" fill="url(#tobiYellowGrad)" />
    </svg>
  );
}
