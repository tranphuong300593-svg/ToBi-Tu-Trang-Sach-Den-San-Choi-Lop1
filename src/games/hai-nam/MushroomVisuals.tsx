import { useId } from 'react';
import { Heart, Sparkles, Star } from 'lucide-react';
import type { FeedbackMood } from '../../types/game';
import { PlayerTurnBadge, getPlayerCardFrameClasses } from '../../components/game-kit';
import { TobiMascot } from '../../components/TobiMascot';
import { BunnyTeamSvg, ChickTeamSvg, StudentAvatarSvg } from '../nhat-trung/EggVisuals';
import { TARGET_MUSHROOMS_TO_WIN } from './mushroomData';
import type {
  DiceMotionStage,
  FlyingMushroomState,
  HaiNamGameMode,
  HaiNamPlayerSide,
  MushroomColor,
  MushroomItem,
} from './types';

const MUSHROOM_PALETTES: Record<
  MushroomColor,
  {
    capLight: string;
    capMid: string;
    capDark: string;
    capStroke: string;
    plaqueStroke: string;
    spotColor: string;
  }
> = {
  deep_pink: {
    capLight: '#F472B6',
    capMid: '#EC4899',
    capDark: '#BE185D',
    capStroke: '#9D174D',
    plaqueStroke: '#DB2777',
    spotColor: '#FCE7F3',
  },
  green: {
    capLight: '#86EFAC',
    capMid: '#22C55E',
    capDark: '#15803D',
    capStroke: '#166534',
    plaqueStroke: '#16A34A',
    spotColor: '#DCFCE7',
  },
  orange: {
    capLight: '#FDBA74',
    capMid: '#F97316',
    capDark: '#C2410C',
    capStroke: '#9A3412',
    plaqueStroke: '#EA580C',
    spotColor: '#FFEDD5',
  },
  blue: {
    capLight: '#7DD3FC',
    capMid: '#38BDF8',
    capDark: '#0284C7',
    capStroke: '#0369A1',
    plaqueStroke: '#0284C7',
    spotColor: '#E0F2FE',
  },
  light_pink: {
    capLight: '#FDE2EC',
    capMid: '#F9A8D4',
    capDark: '#EC4899',
    capStroke: '#BE185D',
    plaqueStroke: '#EC4899',
    spotColor: '#FFF1F2',
  },
  yellow: {
    capLight: '#FEF9C3',
    capMid: '#FACC15',
    capDark: '#CA8A04',
    capStroke: '#A16207',
    plaqueStroke: '#CA8A04',
    spotColor: '#FEFCE8',
  },
};

/**
 * Xúc xắc 3D đặc biệt màu vàng nhạt, chữ số màu đỏ cam rõ nét theo SGK:
 * Chỉ hiển thị 6 số: 6, 12, 34, 35, 50, 67 (KHÔNG dùng chấm tròn).
 */
export function YellowNumberDice3D({
  value,
  rolling = false,
  landed = false,
  motionStage = 'idle',
  className = 'w-12 h-12 sm:w-14 sm:h-14',
}: {
  value: number;
  rolling?: boolean;
  landed?: boolean;
  motionStage?: DiceMotionStage;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const isSingleDigit = value < 10;

  const animClass =
    motionStage === 'rolling_slow'
      ? 'animate-dice-roll-slow'
      : motionStage === 'decelerating_slow'
        ? 'animate-dice-decelerate-1s'
        : motionStage === 'decelerating'
          ? 'animate-dice-decelerate'
          : motionStage === 'holding'
            ? 'animate-dice-hold-highlight'
            : rolling || motionStage === 'rolling_fast'
              ? 'animate-dice-tumble'
              : landed
                ? 'animate-dice-land'
                : '';

  return (
    <div
      className={`relative shrink-0 select-none ${
        motionStage === 'holding'
          ? 'rounded-2xl ring-4 ring-orange-400/90 shadow-lg shadow-amber-400/55'
          : ''
      } ${className}`}
      role="img"
      aria-label={`Mặt xúc xắc ghi số ${value}`}
    >
      <svg
        viewBox="0 0 112 112"
        preserveAspectRatio="xMidYMid meet"
        className={`w-full h-full drop-shadow-md will-change-transform ${animClass}`}
      >
        <defs>
          <linearGradient id={`yellowDieFace-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FEF9C3" />
            <stop offset="52%" stopColor="#FDE047" />
            <stop offset="100%" stopColor="#FACC15" />
          </linearGradient>
          <linearGradient id={`yellowDieShine-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Đế nổi 3D vàng cam đậm phía dưới */}
        <rect x="8" y="14" width="96" height="94" rx="22" fill="#CA8A04" />
        {/* Mặt xúc xắc màu vàng nhạt tươi sáng */}
        <rect
          x="8"
          y="6"
          width="96"
          height="94"
          rx="22"
          fill={`url(#yellowDieFace-${uid})`}
          stroke="#B45309"
          strokeWidth="4"
        />
        {/* Ánh sáng bóng 3D phần trên */}
        <rect
          x="16"
          y="11"
          width="80"
          height="24"
          rx="12"
          fill={`url(#yellowDieShine-${uid})`}
        />
        {/* Viền trang trí mảnh bên trong */}
        <rect
          x="15"
          y="13"
          width="82"
          height="80"
          rx="16"
          fill="none"
          stroke="#FEF08A"
          strokeWidth="2"
          strokeOpacity="0.9"
        />
        {/* Bóng nhẹ cho chữ số đỏ cam */}
        <text
          x="56"
          y={isSingleDigit ? '73' : '71'}
          textAnchor="middle"
          fill="#9A3412"
          fillOpacity="0.22"
          fontFamily="Nunito, sans-serif"
          fontWeight="900"
          fontSize={isSingleDigit ? '58' : '50'}
          letterSpacing="-1"
        >
          {value}
        </text>
        {/* Chữ số màu đỏ cam lớn đậm nổi bật */}
        <text
          x="56"
          y={isSingleDigit ? '70.5' : '68.5'}
          textAnchor="middle"
          fill="#EA580C"
          stroke="#FFFBEB"
          strokeWidth="1.2"
          paintOrder="stroke"
          fontFamily="Nunito, sans-serif"
          fontWeight="900"
          fontSize={isSingleDigit ? '58' : '50'}
          letterSpacing="-1"
        >
          {value}
        </text>
      </svg>
    </div>
  );
}

/**
 * Cây nấm hoạt hình 3D dễ thương có khuôn mặt vui vẻ và phép trừ ghi trực tiếp trên mũ nấm.
 */
export function MushroomSvg({
  mushroom,
  happy = false,
  compact = false,
  className = 'w-full h-full',
}: {
  mushroom: MushroomItem;
  happy?: boolean;
  compact?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const palette = MUSHROOM_PALETTES[mushroom.color];

  return (
    <svg
      viewBox="0 0 180 156"
      preserveAspectRatio="xMidYMid meet"
      className={`select-none ${className}`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`capGrad-${uid}`} cx="38%" cy="24%" r="74%">
          <stop offset="0%" stopColor={palette.capLight} />
          <stop offset="56%" stopColor={palette.capMid} />
          <stop offset="100%" stopColor={palette.capDark} />
        </radialGradient>
        <linearGradient id={`stemGrad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFDF7" />
          <stop offset="55%" stopColor="#FEF3C7" />
          <stop offset="100%" stopColor="#FDE68A" />
        </linearGradient>
      </defs>

      {/* Bóng mềm trên bãi cỏ */}
      <ellipse cx="90" cy="144" rx="52" ry="9" fill="#14532D" fillOpacity="0.18" />

      {/* Thân nấm bầu bĩnh màu kem ấm 3D */}
      <path
        d="M58 84 C54 106, 52 128, 60 137 C68 144, 112 144, 120 137 C128 128, 126 106, 122 84 Z"
        fill={`url(#stemGrad-${uid})`}
        stroke="#B45309"
        strokeWidth="3"
        strokeLinejoin="round"
      />

      {/* Phần gầm mũ nấm tạo chiều sâu 3D */}
      <ellipse cx="90" cy="85" rx="64" ry="15" fill="#FEF3C7" stroke={palette.capStroke} strokeWidth="2.4" />
      <ellipse cx="90" cy="87" rx="44" ry="8" fill="#FDE68A" fillOpacity="0.8" />

      {/* Mũ nấm tròn 3D tươi sáng */}
      <path
        d="M16 83 C18 28, 52 8, 90 8 C128 8, 162 28, 164 83 C164 91, 134 96, 90 96 C46 96, 16 91, 16 83 Z"
        fill={`url(#capGrad-${uid})`}
        stroke={palette.capStroke}
        strokeWidth="3.4"
        strokeLinejoin="round"
      />

      {/* Ánh sáng bóng phía đỉnh mũ nấm */}
      <ellipse cx="66" cy="24" rx="22" ry="8" transform="rotate(-14 66 24)" fill="#FFFFFF" fillOpacity="0.34" />

      {/* Các chấm tròn dễ thương đặt ở hai bên rìa trên để không che khuất phép tính */}
      <circle cx="42" cy="27" r="7" fill={palette.spotColor} fillOpacity="0.88" />
      <circle cx="138" cy="27" r="7" fill={palette.spotColor} fillOpacity="0.88" />
      <circle cx="90" cy="18" r="5.5" fill={palette.spotColor} fillOpacity="0.84" />
      <circle cx="24" cy="70" r="4.5" fill={palette.spotColor} fillOpacity="0.72" />
      <circle cx="156" cy="70" r="4.5" fill={palette.spotColor} fillOpacity="0.72" />

      {/* Khung nền trắng sáng trực tiếp trên mũ nấm để phép tính lớn, đậm, rõ nét tuyệt đối */}
      <rect
        x="24"
        y="33"
        width="132"
        height="48"
        rx="18"
        fill="#FFFFFF"
        fillOpacity="0.97"
        stroke={palette.plaqueStroke}
        strokeWidth="3"
      />
      <text
        x="90"
        y="67"
        textAnchor="middle"
        fill="#0F172A"
        fontFamily="Nunito, sans-serif"
        fontWeight="900"
        fontSize={compact ? '35.5' : '35.5'}
        letterSpacing="-0.5"
      >
        {mushroom.expression}
      </text>

      {/* Khuôn mặt đáng yêu trên thân nấm */}
      {happy ? (
        <>
          <path d="M68 111 Q74 104 80 111" fill="none" stroke="#0F172A" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M100 111 Q106 104 112 111" fill="none" stroke="#0F172A" strokeWidth="3.2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="74" cy="110" r="5" fill="#0F172A" />
          <circle cx="75.8" cy="108.2" r="1.8" fill="#FFFFFF" />
          <circle cx="106" cy="110" r="5" fill="#0F172A" />
          <circle cx="107.8" cy="108.2" r="1.8" fill="#FFFFFF" />
        </>
      )}
      <ellipse cx="64" cy="119" rx="5.5" ry="3.2" fill="#FB7185" fillOpacity="0.65" />
      <ellipse cx="116" cy="119" rx="5.5" ry="3.2" fill="#FB7185" fillOpacity="0.65" />
      <path
        d={happy ? 'M81 121 Q90 132 99 121' : 'M82 121 Q90 128 98 121'}
        fill={happy ? '#FB7185' : 'none'}
        fillOpacity={happy ? '0.35' : '0'}
        stroke="#78350F"
        strokeWidth="2.8"
        strokeLinecap="round"
      />

      {/* Ngọn cỏ nhỏ xinh dưới chân nấm */}
      {!compact && (
        <g stroke="#15803D" strokeWidth="2.2" strokeLinecap="round" fill="none">
          <path d="M52 141 Q47 132 42 135" />
          <path d="M57 142 Q55 133 52 130" />
          <path d="M124 142 Q128 133 134 134" />
          <path d="M129 141 Q135 135 139 138" />
        </g>
      )}
    </svg>
  );
}

/** Bối cảnh thảm cỏ xanh mướt, hoa nhỏ nhiều màu, cây xanh và bướm nhỏ bay nhẹ */
export function ForestClearingBackdrop() {
  return (
    <svg
      viewBox="0 0 800 460"
      preserveAspectRatio="none"
      className="absolute inset-0 w-full h-full pointer-events-none select-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="forestSkyGlow" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#E0F7FA" />
          <stop offset="32%" stopColor="#ECFCCB" />
          <stop offset="100%" stopColor="#BBF7D0" />
        </linearGradient>
        <linearGradient id="meadowBackHill" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#A7F3D0" />
          <stop offset="100%" stopColor="#6EE7B7" />
        </linearGradient>
        <linearGradient id="meadowMain" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#86EFAC" />
          <stop offset="55%" stopColor="#4ADE80" />
          <stop offset="100%" stopColor="#22C55E" />
        </linearGradient>
      </defs>

      {/* Nền trời nắng dịu nhẹ */}
      <rect x="0" y="0" width="800" height="460" fill="url(#forestSkyGlow)" />

      {/* Tia nắng nhẹ dịu góc trên */}
      <circle cx="400" cy="-20" r="190" fill="#FEF08A" fillOpacity="0.32" />

      {/* Bóng tán cây xa phía sau */}
      <g fill="#34D399" fillOpacity="0.38">
        <circle cx="52" cy="86" r="56" />
        <circle cx="116" cy="96" r="46" />
        <circle cx="696" cy="92" r="54" />
        <circle cx="758" cy="80" r="58" />
        <circle cx="385" cy="70" r="44" />
      </g>

      {/* Đồi cỏ xanh phía sau */}
      <path d="M0 112 Q180 68 410 104 T800 94 L800 460 L0 460 Z" fill="url(#meadowBackHill)" />

      {/* Thảm cỏ chính xanh mướt */}
      <path d="M0 150 Q230 118 460 144 T800 132 L800 460 L0 460 Z" fill="url(#meadowMain)" />

      {/* Đốm cỏ sáng tạo chiều sâu mềm mại */}
      <ellipse cx="165" cy="240" rx="95" ry="26" fill="#BBF7D0" fillOpacity="0.36" />
      <ellipse cx="520" cy="210" rx="110" ry="28" fill="#BBF7D0" fillOpacity="0.32" />
      <ellipse cx="380" cy="360" rx="135" ry="34" fill="#86EFAC" fillOpacity="0.38" />

      {/* Bụi cỏ xanh dịu nhẹ ở các góc (không cản tầm nhìn nấm) */}
      <g fill="#16A34A" fillOpacity="0.35">
        <path d="M18 442 Q26 410 38 442 Q48 414 58 442 Z" />
        <path d="M732 444 Q744 412 756 444 Q768 416 780 444 Z" />
        <path d="M726 170 Q736 146 746 170 Q756 150 764 170 Z" />
      </g>

      {/* Hoa nhỏ nhiều màu sắc rải nhẹ ở rìa bãi cỏ */}
      {[
        { cx: 52, cy: 196, petal: '#F472B6' },
        { cx: 748, cy: 158, petal: '#FBBF24' },
        { cx: 66, cy: 416, petal: '#FFFFFF' },
        { cx: 318, cy: 422, petal: '#FB7185' },
        { cx: 742, cy: 406, petal: '#38BDF8' },
        { cx: 690, cy: 332, petal: '#FEF08A' },
        { cx: 318, cy: 148, petal: '#FDE047' },
      ].map((f, idx) => (
        <g key={idx} transform={`translate(${f.cx}, ${f.cy})`}>
          <circle cx="0" cy="-6" r="4.2" fill={f.petal} />
          <circle cx="6" cy="0" r="4.2" fill={f.petal} />
          <circle cx="0" cy="6" r="4.2" fill={f.petal} />
          <circle cx="-6" cy="0" r="4.2" fill={f.petal} />
          <circle cx="0" cy="0" r="3.4" fill="#F59E0B" />
        </g>
      ))}

      {/* Hai chú bướm nhỏ bay nhẹ ở góc trên bãi cỏ (không che nấm hay phép tính) */}
      <g className="animate-butterfly-drift" transform="translate(86, 48)">
        <ellipse cx="-6" cy="-3" rx="6.5" ry="4.5" transform="rotate(-24 -6 -3)" fill="#F9A8D4" stroke="#DB2777" strokeWidth="1" />
        <ellipse cx="6" cy="-3" rx="6.5" ry="4.5" transform="rotate(24 6 -3)" fill="#F9A8D4" stroke="#DB2777" strokeWidth="1" />
        <ellipse cx="-4.5" cy="3.5" rx="4.5" ry="3" fill="#FDE047" />
        <ellipse cx="4.5" cy="3.5" rx="4.5" ry="3" fill="#FDE047" />
        <rect x="-1.2" y="-5" width="2.4" height="10" rx="1.2" fill="#78350F" />
      </g>
      <g className="animate-butterfly-drift-slow" transform="translate(718, 54)">
        <ellipse cx="-6" cy="-3" rx="6.5" ry="4.5" transform="rotate(-24 -6 -3)" fill="#7DD3FC" stroke="#0284C7" strokeWidth="1" />
        <ellipse cx="6" cy="-3" rx="6.5" ry="4.5" transform="rotate(24 6 -3)" fill="#7DD3FC" stroke="#0284C7" strokeWidth="1" />
        <ellipse cx="-4.5" cy="3.5" rx="4.5" ry="3" fill="#FEF08A" />
        <ellipse cx="4.5" cy="3.5" rx="4.5" ry="3" fill="#FEF08A" />
        <rect x="-1.2" y="-5" width="2.4" height="10" rx="1.2" fill="#0F172A" />
      </g>
    </svg>
  );
}

interface MushroomForestSlotProps {
  mushroom: MushroomItem;
  isPicked: boolean;
  isFlyingOut: boolean;
  isCelebrating: boolean;
  isWrong: boolean;
  canClick: boolean;
  registerRef: (id: string, el: HTMLButtonElement | null) => void;
  onSelect: (mushroom: MushroomItem) => void;
}

/**
 * Một vị trí cố định của cây nấm trong khu rừng.
 * Khi hái xong, giữ nguyên hốc cỏ trống tại vị trí cũ, không dịch chuyển các cây nấm còn lại.
 */
export function MushroomForestSlot({
  mushroom,
  isPicked,
  isFlyingOut,
  isCelebrating,
  isWrong,
  canClick,
  registerRef,
  onSelect,
}: MushroomForestSlotProps) {
  const label = `${mushroom.colorLabel} phép tính ${mushroom.expression}`;

  return (
    <div
      className="absolute -translate-x-1/2 -translate-y-1/2 w-[31%] h-[36%] flex items-center justify-center"
      style={{
        left: `${mushroom.xPercent}%`,
        top: `${mushroom.yPercent}%`,
      }}
    >
      {isPicked || isFlyingOut ? (
        <div
          className="w-[74%] h-[42%] mt-auto mb-1 rounded-full border-2 border-dashed border-emerald-700/35 bg-emerald-900/12 flex items-center justify-center"
          aria-label={`Vị trí trống (${label} đã được hái)`}
        >
          <span className="w-8 h-1.5 rounded-full bg-emerald-800/20" aria-hidden="true" />
        </div>
      ) : (
        <button
          ref={(el) => registerRef(mushroom.id, el)}
          type="button"
          disabled={!canClick}
          onClick={() => onSelect(mushroom)}
          aria-label={label}
          style={
            !isCelebrating && !isWrong
              ? { animationDelay: `${mushroom.swayDelaySec}s` }
              : undefined
          }
          className={`group relative w-full h-full rounded-2xl flex items-center justify-center p-0.5 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
            isCelebrating
              ? 'ring-4 ring-emerald-400 bg-emerald-100/80 shadow-lg shadow-emerald-400/50 animate-toy-pop z-20'
              : isWrong
                ? 'ring-3 ring-rose-400 bg-rose-100/65 animate-soft-shake z-10'
                : canClick
                  ? 'animate-mushroom-sway hover:scale-105 active:scale-95 cursor-pointer drop-shadow-md'
                  : 'animate-mushroom-sway cursor-default drop-shadow-sm'
          }`}
        >
          <MushroomSvg mushroom={mushroom} happy={isCelebrating} className="w-full h-full" />

          {/* Hiệu ứng ngôi sao & trái tim lấp lánh khi hái đúng */}
          {isCelebrating && (
            <div className="pointer-events-none absolute inset-0 overflow-visible" aria-hidden="true">
              <Star className="w-5 h-5 sm:w-6 sm:h-6 text-amber-400 fill-amber-300 absolute -top-2 -left-1 animate-star-pop drop-shadow-sm" />
              <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-500 absolute -top-2 -right-1 animate-star-pop drop-shadow-sm" />
              <Heart className="w-4 h-4 sm:w-5 sm:h-5 text-pink-500 fill-pink-400 absolute -bottom-1 right-1 animate-star-pop drop-shadow-sm" />
              <Star className="w-4 h-4 text-sky-400 fill-sky-300 absolute -bottom-1 left-1 animate-star-pop drop-shadow-sm" />
            </div>
          )}
        </button>
      )}
    </div>
  );
}

interface WovenMushroomBasketPanelProps {
  side: HaiNamPlayerSide;
  mode: HaiNamGameMode;
  name: string;
  collectedMushrooms: MushroomItem[];
  isActiveTurn: boolean;
  isWinner: boolean;
  bouncing: boolean;
  tobiMood?: FeedbackMood;
  isTobiThinking?: boolean;
  basketRef: (el: HTMLDivElement | null) => void;
  compact?: boolean;
}

/**
 * Giỏ mây đan màu nâu vàng hoạt hình 3D cho từng người chơi / đội chơi (20% trái & 20% phải).
 * Hiển thị hình đại diện, tên, bộ đếm 0/4..4/4 và lưới 2×2 các cây nấm đã hái rõ màu sắc và phép tính.
 */
export function WovenMushroomBasketPanel({
  side,
  mode,
  name,
  collectedMushrooms,
  isActiveTurn,
  isWinner,
  bouncing,
  tobiMood = 'welcome',
  isTobiThinking = false,
  basketRef,
  compact = false,
}: WovenMushroomBasketPanelProps) {
  const isLeft = side === 'left';
  const count = collectedMushrooms.length;

  const panelBorder = getPlayerCardFrameClasses(side, isActiveTurn, isWinner);

  const slots = Array.from(
    { length: TARGET_MUSHROOMS_TO_WIN },
    (_, idx) => collectedMushrooms[idx] ?? null
  );

  return (
    <aside
      aria-label={`Giỏ nấm của ${name}, đã hái ${count} trên ${TARGET_MUSHROOMS_TO_WIN} cây nấm`}
      className={`h-full min-h-0 rounded-2xl border-2 flex flex-col gap-1.5 transition-all duration-200 ${
        compact ? 'p-1.5' : 'p-2 lg:p-2.5'
      } ${panelBorder}`}
    >
      {/* Hàng thông tin đại diện + tên + bộ đếm */}
      {compact ? (
        <div className="flex items-center justify-between gap-1.5 shrink-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <div className="relative flex items-center justify-center shrink-0">
              {mode === 'vs_tobi' ? (
                isLeft ? (
                  <StudentAvatarSvg className="w-8 h-8" />
                ) : (
                  <TobiMascot
                    mood={isTobiThinking ? 'retry' : tobiMood}
                    size="xs"
                    forceVector
                    className="w-8 h-8"
                  />
                )
              ) : isLeft ? (
                <ChickTeamSvg className="w-8 h-8" />
              ) : (
                <BunnyTeamSvg className="w-8 h-8" />
              )}
              {isTobiThinking && (
                <span className="absolute -top-1 -right-1.5 px-1 rounded bg-amber-300 text-amber-950 font-display font-black text-[9px]">
                  ...
                </span>
              )}
            </div>
            <p
              className={`font-display font-black text-xs truncate leading-tight ${
                isLeft ? 'text-orange-950' : 'text-sky-950'
              }`}
            >
              {name}
            </p>
          </div>
          <span
            key={`${side}-mush-count-${count}`}
            className={`shrink-0 rounded-lg border px-1.5 py-0.5 font-display font-black text-xs tabular-nums leading-none ${
              bouncing ? 'animate-score-pop' : ''
            } ${
              isLeft
                ? 'bg-orange-100/90 border-orange-300 text-orange-950'
                : 'bg-sky-100/90 border-sky-300 text-sky-950'
            }`}
          >
            {count}/{TARGET_MUSHROOMS_TO_WIN}
          </span>
        </div>
      ) : (
        <div className="flex flex-col items-center text-center gap-1 shrink-0">
          <div className="relative flex items-center justify-center">
            {mode === 'vs_tobi' ? (
              isLeft ? (
                <StudentAvatarSvg className="w-10 h-10 lg:w-12 lg:h-12" />
              ) : (
                <TobiMascot
                  mood={isTobiThinking ? 'retry' : tobiMood}
                  size="sm"
                  forceVector
                  className="w-10 h-10 lg:w-12 lg:h-12"
                />
              )
            ) : isLeft ? (
              <ChickTeamSvg className="w-10 h-10 lg:w-12 lg:h-12" />
            ) : (
              <BunnyTeamSvg className="w-10 h-10 lg:w-12 lg:h-12" />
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
            <PlayerTurnBadge
              side={side}
              isActive={isActiveTurn}
              finished={isWinner}
              isThinking={isTobiThinking}
              mode={mode}
            />
          </div>

          {/* Bộ đếm 0/4 -> 4/4 sinh động */}
          <div
            key={`${side}-mush-count-${count}`}
            className={`w-full rounded-xl border px-2.5 py-1 flex items-center justify-between gap-1 font-display font-black tabular-nums ${
              bouncing ? 'animate-score-pop' : ''
            } ${
              isLeft
                ? 'bg-orange-100/90 border-orange-300 text-orange-950'
                : 'bg-sky-100/90 border-sky-300 text-sky-950'
            }`}
          >
            <span className="text-xs lg:text-sm font-extrabold">Giỏ nấm</span>
            <span className="text-base lg:text-xl leading-none">
              {count}/{TARGET_MUSHROOMS_TO_WIN}
            </span>
          </div>
        </div>
      )}

      {/* Giỏ mây đan màu nâu vàng 3D (lưới 2×2 rõ màu sắc và phép tính của từng cây nấm) */}
      <div
        ref={basketRef}
        className={`flex-1 min-h-0 flex flex-col ${bouncing ? 'animate-basket-bounce' : ''}`}
      >
        {/* Quai giỏ mây cong nhẹ xinh xắn */}
        {!compact && (
          <div className="h-3.5 flex items-end justify-center shrink-0 -mb-0.5" aria-hidden="true">
            <div className="w-16 h-3.5 rounded-t-full border-[3.5px] border-b-0 border-[#B45309] bg-transparent shadow-2xs" />
          </div>
        )}

        {/* Vành giỏ mây bện màu nâu vàng */}
        <div
          className="h-3.5 lg:h-4 rounded-t-xl border-2 border-b-0 border-[#92400E] bg-gradient-to-r from-[#D97706] via-[#F59E0B] to-[#D97706] flex items-center justify-around px-2 shrink-0 shadow-2xs"
          aria-hidden="true"
        >
          <span className="w-3 h-1 rounded-full bg-[#FEF3C7]/85" />
          <span className="w-4 h-1 rounded-full bg-[#FEF3C7]/85" />
          <span className="w-4 h-1 rounded-full bg-[#FEF3C7]/85" />
          <span className="w-3 h-1 rounded-full bg-[#FEF3C7]/85" />
        </div>

        {/* Thân giỏ mây đan chứa 4 ô (2×2) không chồng đè */}
        <div
          className="relative flex-1 min-h-0 rounded-b-2xl border-2 border-[#B45309] p-1.5 grid grid-cols-2 grid-rows-2 gap-1.5 overflow-hidden"
          style={{
            background:
              'repeating-linear-gradient(45deg, #FEF3C7 0px, #FEF3C7 8px, #FDE68A 8px, #FDE68A 16px)',
          }}
        >
          {slots.map((mushroom, idx) => (
            <div
              key={mushroom ? mushroom.id : `${side}-basket-slot-${idx}`}
              className={`min-h-0 rounded-xl border flex items-center justify-center p-0.5 transition-all ${
                mushroom
                  ? 'bg-white/95 border-amber-500/80 shadow-xs animate-star-pop'
                  : 'bg-[#FFFBEB]/65 border-dashed border-[#B45309]/40'
              }`}
            >
              {mushroom ? (
                <MushroomSvg mushroom={mushroom} happy compact className="w-full h-full max-h-full" />
              ) : (
                <span className="text-xs font-display font-extrabold text-[#B45309]/40 select-none">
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

/** Hiệu ứng cây nấm bật lên khỏi mặt đất và bay trực tiếp về đúng giỏ người chơi */
export function FlyingMushroomOverlay({ flying }: { flying: FlyingMushroomState }) {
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
        <MushroomSvg mushroom={flying.mushroom} happy className="w-full h-full drop-shadow-xl" />
        <Sparkles className="w-6 h-6 text-amber-400 absolute -top-2 -right-2 drop-shadow" />
        <Star className="w-5 h-5 text-emerald-400 fill-emerald-300 absolute -bottom-1 -left-2 drop-shadow" />
      </div>
    </div>
  );
}
