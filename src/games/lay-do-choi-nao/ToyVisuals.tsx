import { useId } from 'react';
import { Heart, Sparkles, Star } from 'lucide-react';
import type { FeedbackMood } from '../../types/game';
import { PlayerTurnBadge, getPlayerCardFrameClasses } from '../../components/game-kit';
import { TobiMascot } from '../../components/TobiMascot';
import { BunnyTeamSvg, ChickTeamSvg, StudentAvatarSvg } from '../nhat-trung/EggVisuals';
import { TARGET_TOYS_TO_WIN } from './toyData';
import type { FlyingToyState, ToyDiceMotion, ToyItem, ToyPlayerSide } from './types';

const DIE_PIPS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 25],
    [72, 25],
    [28, 50],
    [72, 50],
    [28, 75],
    [72, 75],
  ],
};

/**
 * Xúc xắc 3D màu xanh dương, chấm trắng lớn rõ nét theo SGK.
 * Không ghi chữ số lên xúc xắc để học sinh lớp 1 tự đếm số chấm.
 */
export function BlueDice3D({
  value,
  motion,
  rolling = false,
  landed = false,
  className = 'w-14 h-14 sm:w-16 sm:h-16',
}: {
  value: number;
  motion?: ToyDiceMotion;
  rolling?: boolean;
  landed?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const pips = DIE_PIPS[value] ?? DIE_PIPS[1];

  const resolvedMotion: ToyDiceMotion =
    motion ?? (rolling ? 'rolling' : landed ? 'holding' : 'idle');

  const motionClass =
    resolvedMotion === 'rolling'
      ? 'animate-dice-roll-slow'
      : resolvedMotion === 'decelerating'
        ? 'animate-dice-decelerate-1s'
        : resolvedMotion === 'holding'
          ? 'animate-dice-hold-highlight'
          : '';

  return (
    <div
      className={`relative shrink-0 select-none rounded-2xl transition-all duration-300 ${
        resolvedMotion === 'holding'
          ? 'ring-4 ring-amber-400/90 shadow-[0_0_20px_rgba(251,191,36,0.45)]'
          : ''
      } ${className}`}
      role="img"
      aria-label={`Mặt xúc xắc có ${value} chấm`}
    >
      <svg
        viewBox="0 0 112 112"
        preserveAspectRatio="xMidYMid meet"
        className={`w-full h-full drop-shadow-md will-change-transform ${motionClass}`}
      >
        <defs>
          <linearGradient id={`blueDieFace-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#60A5FA" />
            <stop offset="50%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#1D4ED8" />
          </linearGradient>
          <linearGradient id={`blueDieShine-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* Cạnh nổi 3D xanh đậm phía dưới */}
        <rect x="8" y="14" width="96" height="94" rx="22" fill="#1E3A8A" />
        {/* Mặt trên xúc xắc màu xanh dương tươi */}
        <rect
          x="8"
          y="6"
          width="96"
          height="94"
          rx="22"
          fill={`url(#blueDieFace-${uid})`}
          stroke="#1E40AF"
          strokeWidth="4"
        />
        {/* Ánh sáng bóng 3D phần đỉnh */}
        <rect
          x="16"
          y="11"
          width="80"
          height="24"
          rx="12"
          fill={`url(#blueDieShine-${uid})`}
        />
        {/* Các chấm trắng nổi rõ nét */}
        {pips.map(([cx, cy], idx) => (
          <g key={idx}>
            <circle cx={cx + 6} cy={cy + 4.8} r="10.2" fill="#172554" fillOpacity="0.32" />
            <circle cx={cx + 6} cy={cy + 3} r="10" fill="#FFFFFF" />
            <circle cx={cx + 3.4} cy={cy + 0.5} r="2.6" fill="#DBEAFE" fillOpacity="0.85" />
          </g>
        ))}
      </svg>
    </div>
  );
}

/**
 * Ô tô đồ chơi hoạt hình 3D màu vàng, cửa kính xanh dương, bánh xe rõ ràng,
 * chữ số lớn đậm ghi trực tiếp trên thân ô tô.
 */
export function ToyCarSvg({
  value,
  expression,
  compact = false,
  className = 'w-full h-full',
}: {
  value: number;
  expression?: string;
  compact?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const isExpression = Boolean(expression);

  return (
    <svg
      viewBox="0 0 180 124"
      preserveAspectRatio="xMidYMid meet"
      className={`select-none ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`carBody-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="42%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#EAB308" />
        </linearGradient>
        <linearGradient id={`carRoof-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="100%" stopColor="#FACC15" />
        </linearGradient>
        <linearGradient id={`carWindow-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#BAE6FD" />
          <stop offset="55%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
        <radialGradient id={`carWheel-${uid}`} cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="100%" stopColor="#0F172A" />
        </radialGradient>
      </defs>

      {/* Bóng mềm đặt trên kệ */}
      <ellipse cx="90" cy="112" rx="70" ry="8" fill="#78350F" fillOpacity="0.16" />

      {/* Nóc xe bo tròn 3D */}
      <path
        d="M44 54 C52 22, 68 14, 92 14 C118 14, 132 23, 140 54 Z"
        fill={`url(#carRoof-${uid})`}
        stroke="#B45309"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />

      {/* Cửa kính xanh dương trước & sau */}
      <path
        d="M53 50 C59 29, 71 23, 88 23 L88 50 Z"
        fill={`url(#carWindow-${uid})`}
        stroke="#0369A1"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M95 23 C112 23, 123 30, 129 50 L95 50 Z"
        fill={`url(#carWindow-${uid})`}
        stroke="#0369A1"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* Ánh sáng phản chiếu trên cửa kính */}
      <path d="M62 44 L73 28" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeOpacity="0.7" />
      <path d="M103 44 L114 28" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeOpacity="0.7" />

      {/* Thân ô tô màu vàng bo tròn 3D */}
      <path
        d="M22 56 C22 50, 29 48, 42 48 L142 48 C158 48, 166 56, 166 72 L166 88 C166 95, 160 99, 152 99 L28 99 C20 99, 16 94, 16 86 L16 67 C16 61, 18 57, 22 56 Z"
        fill={`url(#carBody-${uid})`}
        stroke="#B45309"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />

      {/* Vệt sáng bóng trên nắp ca-pô & thân xe */}
      <path
        d="M32 54 H148"
        stroke="#FFFFFF"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeOpacity="0.6"
      />

      {/* Đèn pha trước & đèn hậu sau */}
      <ellipse cx="161" cy="70" rx="5" ry="7.5" fill="#FFFBEB" stroke="#D97706" strokeWidth="2" />
      <rect x="17" y="66" width="7" height="13" rx="3" fill="#FB7185" stroke="#BE123C" strokeWidth="1.8" />

      {/* Cản trước và sau */}
      <rect x="12" y="85" width="14" height="9" rx="4.5" fill="#FDE68A" stroke="#B45309" strokeWidth="2" />
      <rect x="155" y="85" width="15" height="9" rx="4.5" fill="#FDE68A" stroke="#B45309" strokeWidth="2" />

      {/* Hai bánh xe to rõ ràng có la-zăng sáng */}
      <g>
        <circle cx="48" cy="96" r="18.5" fill={`url(#carWheel-${uid})`} stroke="#0F172A" strokeWidth="2.4" />
        <circle cx="48" cy="96" r="9.5" fill="#E0F2FE" stroke="#64748B" strokeWidth="2" />
        <circle cx="48" cy="96" r="3.6" fill="#0284C7" />
      </g>
      <g>
        <circle cx="132" cy="96" r="18.5" fill={`url(#carWheel-${uid})`} stroke="#0F172A" strokeWidth="2.4" />
        <circle cx="132" cy="96" r="9.5" fill="#E0F2FE" stroke="#64748B" strokeWidth="2" />
        <circle cx="132" cy="96" r="3.6" fill="#0284C7" />
      </g>

      {/* Ô trắng sáng tích hợp trên thân xe để chữ số (cơ bản) hoặc phép tính (nâng cao) nổi bật tuyệt đối */}
      {isExpression ? (
        <g>
          <rect
            x="24"
            y="47"
            width="132"
            height="35"
            rx="12"
            fill="#FFFDF7"
            fillOpacity="0.96"
            stroke="#D97706"
            strokeWidth="2.5"
          />
          <text
            x="90"
            y="73.5"
            textAnchor="middle"
            fill="#0F172A"
            fontFamily="Nunito, sans-serif"
            fontWeight="900"
            fontSize={compact ? '29' : '29'}
            letterSpacing="-0.5"
          >
            {expression}
          </text>
        </g>
      ) : (
        <g>
          <rect
            x="56"
            y="53"
            width="68"
            height="40"
            rx="12"
            fill="#FFFDF5"
            fillOpacity="0.94"
            stroke="#D97706"
            strokeWidth="2.4"
          />
          <text
            x="90"
            y="84"
            textAnchor="middle"
            fill="#0F172A"
            fontFamily="Nunito, sans-serif"
            fontWeight="900"
            fontSize={compact ? '39' : '39'}
            letterSpacing="-0.6"
          >
            {value}
          </text>
        </g>
      )}
    </svg>
  );
}

/**
 * Chú gấu bông hoạt hình 3D dễ thương màu xanh lá nhạt, có nơ đỏ,
 * chữ số lớn đậm ghi trực tiếp trên bụng gấu.
 */
export function ToyBearSvg({
  value,
  expression,
  compact = false,
  className = 'w-full h-full',
}: {
  value: number;
  expression?: string;
  compact?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const isExpression = Boolean(expression);

  return (
    <svg
      viewBox="0 0 160 132"
      preserveAspectRatio="xMidYMid meet"
      className={`select-none ${className}`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`bearFur-${uid}`} cx="38%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#D9F99D" />
          <stop offset="55%" stopColor="#A7F3D0" />
          <stop offset="100%" stopColor="#6EE7B7" />
        </radialGradient>
        <radialGradient id={`bearHead-${uid}`} cx="36%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#ECFCCB" />
          <stop offset="52%" stopColor="#A7F3D0" />
          <stop offset="100%" stopColor="#6EE7B7" />
        </radialGradient>
        <linearGradient id={`bearBow-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="55%" stopColor="#EF4444" />
          <stop offset="100%" stopColor="#DC2626" />
        </linearGradient>
      </defs>

      {/* Bóng mềm đặt trên kệ */}
      <ellipse cx="80" cy="122" rx="46" ry="7" fill="#065F46" fillOpacity="0.14" />

      {/* Hai tai tròn xinh xắn */}
      <circle cx="48" cy="24" r="15" fill={`url(#bearHead-${uid})`} stroke="#059669" strokeWidth="2.8" />
      <circle cx="48" cy="24" r="8.2" fill="#ECFDF5" />
      <circle cx="112" cy="24" r="15" fill={`url(#bearHead-${uid})`} stroke="#059669" strokeWidth="2.8" />
      <circle cx="112" cy="24" r="8.2" fill="#ECFDF5" />

      {/* Tay trái & tay phải bầu bĩnh */}
      <ellipse
        cx="38"
        cy="80"
        rx="14"
        ry="11"
        transform="rotate(-24 38 80)"
        fill={`url(#bearFur-${uid})`}
        stroke="#059669"
        strokeWidth="2.8"
      />
      <ellipse
        cx="122"
        cy="80"
        rx="14"
        ry="11"
        transform="rotate(24 122 80)"
        fill={`url(#bearFur-${uid})`}
        stroke="#059669"
        strokeWidth="2.8"
      />

      {/* Thân gấu mũm mĩm */}
      <ellipse
        cx="80"
        cy="90"
        rx="40"
        ry="33"
        fill={`url(#bearFur-${uid})`}
        stroke="#059669"
        strokeWidth="3"
      />

      {/* Hai chân tròn đáng yêu */}
      <ellipse cx="52" cy="114" rx="14.5" ry="10.5" fill={`url(#bearFur-${uid})`} stroke="#059669" strokeWidth="2.8" />
      <ellipse cx="52" cy="115" rx="7.5" ry="5" fill="#ECFDF5" />
      <ellipse cx="108" cy="114" rx="14.5" ry="10.5" fill={`url(#bearFur-${uid})`} stroke="#059669" strokeWidth="2.8" />
      <ellipse cx="108" cy="115" rx="7.5" ry="5" fill="#ECFDF5" />

      {/* Bụng sáng để ghi chữ số (cơ bản) hoặc phép tính (nâng cao) lớn rõ ràng */}
      {isExpression ? (
        <g>
          <rect
            x="27"
            y="75"
            width="106"
            height="36"
            rx="16"
            fill="#FFFFFF"
            fillOpacity="0.96"
            stroke="#10B981"
            strokeWidth="2.5"
          />
          <text
            x="80"
            y="101.5"
            textAnchor="middle"
            fill="#0F172A"
            fontFamily="Nunito, sans-serif"
            fontWeight="900"
            fontSize={compact ? '28.5' : '28.5'}
            letterSpacing="-0.5"
          >
            {expression}
          </text>
        </g>
      ) : (
        <g>
          <ellipse
            cx="80"
            cy="94"
            rx="30"
            ry="23"
            fill="#FFFFFF"
            fillOpacity="0.95"
            stroke="#34D399"
            strokeWidth="2.4"
          />
          <text
            x="80"
            y="105"
            textAnchor="middle"
            fill="#0F172A"
            fontFamily="Nunito, sans-serif"
            fontWeight="900"
            fontSize={compact ? '39' : '39'}
            letterSpacing="-0.6"
          >
            {value}
          </text>
        </g>
      )}

      {/* Đầu gấu tròn 3D dễ thương */}
      <ellipse
        cx="80"
        cy="42"
        rx="34"
        ry="27"
        fill={`url(#bearHead-${uid})`}
        stroke="#059669"
        strokeWidth="3"
      />

      {/* Vùng mõm sáng + mũi + nụ cười tươi */}
      <ellipse cx="80" cy="49" rx="14" ry="10.5" fill="#F7FEE7" />
      <ellipse cx="80" cy="45" rx="5.2" ry="3.7" fill="#78350F" />
      <path
        d="M73.5 51.5 Q80 57 86.5 51.5"
        fill="none"
        stroke="#78350F"
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      {/* Mắt tròn long lanh + má hồng */}
      <circle cx="66" cy="39" r="4.6" fill="#0F172A" />
      <circle cx="67.6" cy="37.2" r="1.6" fill="#FFFFFF" />
      <circle cx="94" cy="39" r="4.6" fill="#0F172A" />
      <circle cx="95.6" cy="37.2" r="1.6" fill="#FFFFFF" />
      <ellipse cx="56" cy="46" rx="5" ry="3" fill="#FDA4AF" fillOpacity="0.65" />
      <ellipse cx="104" cy="46" rx="5" ry="3" fill="#FDA4AF" fillOpacity="0.65" />

      {/* Nơ đỏ nổi bật ngay cổ chú gấu */}
      <g>
        <path
          d="M80 68 L63 60 C60 64, 60 72, 63 76 Z"
          fill={`url(#bearBow-${uid})`}
          stroke="#991B1B"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M80 68 L97 60 C100 64, 100 72, 97 76 Z"
          fill={`url(#bearBow-${uid})`}
          stroke="#991B1B"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <circle cx="80" cy="68" r="5.2" fill="#EF4444" stroke="#991B1B" strokeWidth="2" />
        <circle cx="78.8" cy="66.6" r="1.6" fill="#FECDD3" />
      </g>
    </svg>
  );
}

/** Hiển thị đúng hình ảnh đồ chơi (ô tô vàng hoặc gấu bông xanh nơ đỏ) */
export function ToyArtwork({
  toy,
  compact = false,
  className = 'w-full h-full',
}: {
  toy: ToyItem;
  compact?: boolean;
  className?: string;
}) {
  if (toy.kind === 'car') {
    return (
      <ToyCarSvg
        value={toy.value}
        expression={toy.expression}
        compact={compact}
        className={className}
      />
    );
  }
  return (
    <ToyBearSvg
      value={toy.value}
      expression={toy.expression}
      compact={compact}
      className={className}
    />
  );
}

interface ToyShelfSlotProps {
  toy: ToyItem;
  isCollected: boolean;
  isFlyingOut: boolean;
  isCelebrating: boolean;
  isWrong: boolean;
  canClick: boolean;
  registerRef: (id: string, el: HTMLButtonElement | null) => void;
  onSelect: (toy: ToyItem) => void;
}

/**
 * Một ô cố định trên kệ "CỬA HÀNG ĐỒ CHƠI CỦA TOBI".
 * Khi món đồ chơi đã được đưa về giỏ, ô giữ nguyên vị trí trống trên kệ, không dồn hàng.
 */
export function ToyShelfSlot({
  toy,
  isCollected,
  isFlyingOut,
  isCelebrating,
  isWrong,
  canClick,
  registerRef,
  onSelect,
}: ToyShelfSlotProps) {
  const kindLabel = toy.kind === 'car' ? 'Ô tô' : 'Gấu bông';
  const toyLabel = toy.expression
    ? `${kindLabel} phép tính ${toy.expression}`
    : `${kindLabel} số ${toy.value}`;

  if (isCollected || isFlyingOut) {
    return (
      <div
        className="relative w-full h-full min-h-0 flex flex-col items-center justify-end px-1 pb-1"
        aria-label={`Vị trí trống (${toyLabel} đã được lấy)`}
      >
        <div className="w-full h-full rounded-xl border-2 border-dashed border-amber-300/65 bg-amber-50/40 flex items-center justify-center">
          <div className="w-8 h-1.5 rounded-full bg-amber-300/45" aria-hidden="true" />
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full min-h-0 flex items-center justify-center p-0.5">
      <button
        ref={(el) => registerRef(toy.id, el)}
        type="button"
        disabled={!canClick}
        onClick={() => onSelect(toy)}
        aria-label={toyLabel}
        className={`group relative w-full h-full min-h-0 rounded-xl sm:rounded-2xl border-2 flex items-center justify-center p-1 sm:p-1.5 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
          isCelebrating
            ? 'bg-emerald-50 border-emerald-500 ring-4 ring-emerald-300/80 shadow-lg shadow-emerald-300/60 animate-toy-pop z-20'
            : isWrong
              ? 'bg-rose-50/90 border-rose-400 ring-2 ring-rose-200 animate-soft-shake z-10'
              : canClick
                ? 'bg-white/95 hover:bg-sky-50/95 border-amber-200/90 hover:border-sky-400 hover:-translate-y-0.5 hover:shadow-md active:scale-95 cursor-pointer shadow-2xs'
                : 'bg-white/85 border-amber-200/75 cursor-default shadow-2xs'
        }`}
      >
        <ToyArtwork toy={toy} className="w-full h-full max-h-full" />

        {/* Hiệu ứng ngôi sao, trái tim & lấp lánh khi chọn đúng */}
        {isCelebrating && (
          <div className="pointer-events-none absolute inset-0 overflow-visible" aria-hidden="true">
            <Star className="w-5 h-5 sm:w-6 sm:h-6 text-amber-400 fill-amber-300 absolute -top-2 -left-1.5 animate-star-pop drop-shadow-sm" />
            <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-500 absolute -top-2 -right-1.5 animate-star-pop drop-shadow-sm" />
            <Heart className="w-4 h-4 sm:w-5 sm:h-5 text-pink-500 fill-pink-400 absolute -bottom-1.5 right-1 animate-star-pop drop-shadow-sm" />
            <Star className="w-4 h-4 text-sky-400 fill-sky-300 absolute -bottom-1.5 left-1 animate-star-pop drop-shadow-sm" />
          </div>
        )}
      </button>
    </div>
  );
}

interface ToyBasketPanelProps {
  side: ToyPlayerSide;
  mode: 'vs_tobi' | 'two_teams';
  name: string;
  collectedToys: ToyItem[];
  isActiveTurn: boolean;
  isWinner: boolean;
  bouncing: boolean;
  tobiMood?: FeedbackMood;
  isTobiThinking?: boolean;
  basketRef: (el: HTMLDivElement | null) => void;
  compact?: boolean;
}

/**
 * Khu vực giỏ đựng đồ chơi riêng cho từng người chơi / đội chơi (20% trái & 20% phải).
 * Hiển thị hình đại diện, tên, bộ đếm 0/6..6/6 và lưới 2×3 đồ chơi rõ số, không chồng đè.
 */
export function ToyBasketPanel({
  side,
  mode,
  name,
  collectedToys,
  isActiveTurn,
  isWinner,
  bouncing,
  tobiMood = 'welcome',
  isTobiThinking = false,
  basketRef,
  compact = false,
}: ToyBasketPanelProps) {
  const isLeft = side === 'left';
  const count = collectedToys.length;

  const panelBorder = getPlayerCardFrameClasses(side, isActiveTurn, isWinner);

  const basketRimClass = isLeft
    ? 'bg-gradient-to-r from-amber-300 via-orange-200 to-amber-300 border-orange-400 text-orange-950'
    : 'bg-gradient-to-r from-sky-300 via-blue-200 to-sky-300 border-sky-400 text-sky-950';

  const basketBodyClass = isLeft
    ? 'bg-gradient-to-b from-orange-50/90 to-amber-50/85 border-orange-300'
    : 'bg-gradient-to-b from-sky-50/90 to-blue-50/85 border-sky-300';

  const slots = Array.from({ length: TARGET_TOYS_TO_WIN }, (_, idx) => collectedToys[idx] ?? null);

  return (
    <aside
      aria-label={`Giỏ đồ chơi của ${name}, đã có ${count} trên ${TARGET_TOYS_TO_WIN} món`}
      className={`h-full min-h-0 rounded-2xl border-2 flex flex-col gap-1.5 transition-all duration-200 ${
        compact ? 'p-1.5' : 'p-2 lg:p-2.5'
      } ${panelBorder}`}
    >
      {/* Hàng thông tin đại diện + tên + bộ đếm */}
      <div className="flex flex-col items-center text-center gap-1 shrink-0">
        <div className="relative flex items-center justify-center">
          {mode === 'vs_tobi' ? (
            isLeft ? (
              <StudentAvatarSvg className={compact ? 'w-9 h-9' : 'w-10 h-10 lg:w-12 lg:h-12'} />
            ) : (
              <TobiMascot
                mood={isTobiThinking ? 'retry' : tobiMood}
                size={compact ? 'xs' : 'sm'}
                forceVector
                className={compact ? 'w-9 h-9' : 'w-10 h-10 lg:w-12 lg:h-12'}
              />
            )
          ) : isLeft ? (
            <ChickTeamSvg className={compact ? 'w-9 h-9' : 'w-10 h-10 lg:w-12 lg:h-12'} />
          ) : (
            <BunnyTeamSvg className={compact ? 'w-9 h-9' : 'w-10 h-10 lg:w-12 lg:h-12'} />
          )}

          {isTobiThinking && (
            <span className="absolute -top-1 -right-2 px-1.5 py-0.5 rounded-lg bg-amber-300 text-amber-950 font-display font-black text-[10px] shadow-xs">
              ...
            </span>
          )}
        </div>

        <div className="w-full min-w-0 space-y-1">
          <p
            className={`font-display font-black text-xs sm:text-sm lg:text-base truncate leading-tight ${
              isLeft ? 'text-orange-950' : 'text-sky-950'
            }`}
          >
            {name}
          </p>
          {!compact && (
            <PlayerTurnBadge
              side={side}
              isActive={isActiveTurn}
              finished={isWinner}
              isThinking={isTobiThinking}
              mode={mode}
            />
          )}
        </div>

        {/* Bộ đếm 0/6 -> 6/6 sinh động */}
        <div
          key={`${side}-count-${count}`}
          className={`w-full rounded-xl border px-2.5 py-1 flex items-center justify-between gap-1 font-display font-black tabular-nums ${
            bouncing ? 'animate-score-pop' : ''
          } ${
            isLeft
              ? 'bg-orange-100/90 border-orange-300 text-orange-950'
              : 'bg-sky-100/90 border-sky-300 text-sky-950'
          }`}
        >
          <span className="text-xs lg:text-sm font-extrabold">Đồ chơi</span>
          <span className="text-base lg:text-xl leading-none">
            {count}/{TARGET_TOYS_TO_WIN}
          </span>
        </div>
      </div>

      {/* Giỏ đựng đồ chơi hoạt hình (lưới 2×3 không chồng đè, rõ số trên mỗi món) */}
      <div
        ref={basketRef}
        className={`flex-1 min-h-0 flex flex-col ${bouncing ? 'animate-basket-bounce' : ''}`}
      >
        {/* Vành giỏ hoạt hình */}
        <div
          className={`h-3.5 lg:h-4 rounded-t-xl border-2 border-b-0 flex items-center justify-center gap-1 shrink-0 ${basketRimClass}`}
          aria-hidden="true"
        >
          <span className="w-4 h-1 rounded-full bg-white/70" />
          <span className="w-6 h-1 rounded-full bg-white/85" />
          <span className="w-4 h-1 rounded-full bg-white/70" />
        </div>

        {/* Lòng giỏ chứa 6 ô gọn gàng */}
        <div
          className={`flex-1 min-h-0 rounded-b-2xl border-2 p-1.5 grid grid-cols-2 grid-rows-3 gap-1 ${basketBodyClass}`}
        >
          {slots.map((toy, idx) => (
            <div
              key={toy ? toy.id : `${side}-slot-${idx}`}
              className={`min-h-0 rounded-lg border flex items-center justify-center p-0.5 transition-all ${
                toy
                  ? 'bg-white border-emerald-300/90 shadow-2xs animate-star-pop'
                  : 'bg-white/45 border-dashed border-slate-300/75'
              }`}
            >
              {toy ? (
                <ToyArtwork toy={toy} compact className="w-full h-full max-h-full" />
              ) : (
                <span className="text-[10px] font-display font-bold text-slate-300 select-none">
                  {idx + 1}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}

/**
 * Hiệu ứng món đồ chơi bay trực tiếp từ ô trên kệ về đúng giỏ của người chơi.
 */
export function FlyingToyOverlay({ flying }: { flying: FlyingToyState }) {
  return (
    <div
      className="fixed z-[70] pointer-events-none"
      style={{
        left: `${flying.fromX}px`,
        top: `${flying.fromY}px`,
        width: `${flying.fromWidth}px`,
        height: `${flying.fromHeight}px`,
        ['--fly-dx' as string]: `${flying.deltaX}px`,
        ['--fly-dy' as string]: `${flying.deltaY}px`,
      }}
      aria-hidden="true"
    >
      <div className="w-full h-full relative animate-toy-fly-to-basket will-change-transform">
        <ToyArtwork toy={flying.toy} className="w-full h-full drop-shadow-xl" />
        <Sparkles className="w-6 h-6 text-amber-400 absolute -top-2 -right-2 drop-shadow" />
        <Star className="w-5 h-5 text-emerald-400 fill-emerald-300 absolute -bottom-1 -left-2 drop-shadow" />
      </div>
    </div>
  );
}
