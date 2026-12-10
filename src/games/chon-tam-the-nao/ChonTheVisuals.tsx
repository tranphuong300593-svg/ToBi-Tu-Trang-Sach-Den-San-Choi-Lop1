import { useId } from 'react';
import { Check, Star } from 'lucide-react';
import { TobiVectorSvg } from '../../components/TobiMascot';
import { BunnyTeamSvg, ChickTeamSvg, StudentAvatarSvg } from '../nhat-trung/EggVisuals';
import type {
  ChonTheDiceMotion,
  ChonTheGameMode,
  ChonThePlayerSide,
  MagicCardSpec,
} from './types';

const PIP_COORDS: Record<number, ReadonlyArray<readonly [number, number]>> = {
  1: [[56, 56]],
  2: [
    [35, 35],
    [77, 77],
  ],
  3: [
    [35, 35],
    [56, 56],
    [77, 77],
  ],
  4: [
    [35, 35],
    [77, 35],
    [35, 77],
    [77, 77],
  ],
  5: [
    [35, 35],
    [77, 35],
    [56, 56],
    [35, 77],
    [77, 77],
  ],
  6: [
    [35, 31],
    [77, 31],
    [35, 56],
    [77, 56],
    [35, 81],
    [77, 81],
  ],
};

/**
 * XÚC XẮC MÀU HỒNG 3D (6 mặt 1–6 chấm tròn theo hình ảnh SGK):
 * - Khối lập phương 3D màu hồng tươi sáng, các chấm tròn màu tím đậm tương phản cực cao.
 * - Tuyệt đối không dùng chữ số thay thế cho các chấm trên mặt xúc xắc.
 */
export function PinkDice3D({
  value,
  motion = 'idle',
  justLanded = false,
  className = 'w-24 h-24',
}: {
  value: number;
  motion?: ChonTheDiceMotion;
  justLanded?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const safeFace = Math.min(6, Math.max(1, Math.round(value)));
  const pips = PIP_COORDS[safeFace] ?? PIP_COORDS[1];

  const animClass =
    motion === 'rolling'
      ? 'animate-dice-roll-slow'
      : motion === 'decelerating'
        ? 'animate-dice-decelerate-1s'
        : motion === 'holding'
          ? 'animate-dice-hold-highlight'
          : justLanded
            ? 'animate-dice-land'
            : '';

  return (
    <div
      className={`relative shrink-0 select-none ${className}`}
      role="img"
      aria-label={`Xúc xắc màu hồng đang hiển thị ${safeFace} chấm`}
    >
      <svg viewBox="0 0 120 120" className={`w-full h-full overflow-visible ${animClass}`}>
        <defs>
          <linearGradient id={`pinkDieFace-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FDF2F8" />
            <stop offset="48%" stopColor="#FBCFE8" />
            <stop offset="100%" stopColor="#F472B6" />
          </linearGradient>
          <filter id={`pinkDieShadow-${uid}`} x="-20%" y="-20%" width="145%" height="145%">
            <feDropShadow dx="0" dy="6" stdDeviation="4.5" floodColor="#831843" floodOpacity="0.24" />
          </filter>
        </defs>

        {motion === 'holding' && (
          <rect
            x="3"
            y="3"
            width="114"
            height="114"
            rx="28"
            fill="none"
            stroke="#EC4899"
            strokeWidth="5"
            opacity="0.82"
          />
        )}

        <g filter={`url(#pinkDieShadow-${uid})`}>
          {/* Cạnh khối lập phương 3D phía dưới & phải */}
          <rect
            x="16"
            y="18"
            width="92"
            height="92"
            rx="22"
            fill="#DB2777"
            stroke="#9D174D"
            strokeWidth="2.8"
          />
          {/* Mặt chính màu hồng tươi */}
          <rect
            x="10"
            y="10"
            width="92"
            height="92"
            rx="22"
            fill={`url(#pinkDieFace-${uid})`}
            stroke="#9D174D"
            strokeWidth="2.8"
          />
          {/* Khung bo nhẹ bên trong giúp mặt xúc xắc sáng sạch, các chấm tách bạch tuyệt đối */}
          <rect
            x="18"
            y="18"
            width="76"
            height="76"
            rx="16"
            fill="#FFF1F7"
            fillOpacity="0.88"
            stroke="#F472B6"
            strokeWidth="1.6"
            strokeOpacity="0.55"
          />
          {/* Vệt ánh sáng bóng 3D ở cạnh trên */}
          <path
            d="M24 16 H84"
            stroke="#FFFFFF"
            strokeWidth="3.2"
            strokeLinecap="round"
            opacity="0.8"
          />
        </g>

        {/* Các chấm tròn thật to màu tím đậm trên mặt xúc xắc */}
        {pips.map(([cx, cy], idx) => (
          <g key={idx}>
            <circle cx={cx} cy={cy} r="10.2" fill="#2E1065" />
            <circle cx={cx - 2.6} cy={cy - 2.6} r="2.4" fill="#FFFFFF" opacity="0.32" />
          </g>
        ))}
      </svg>
    </div>
  );
}

/**
 * TẤM THẺ PHÉP TÍNH KÌ DIỆU (2 MẶT LẬT 3D):
 * - Mặt trước: Thẻ phép cộng màu vàng kem; thẻ phép trừ màu xanh da trời nhạt; phép tính cực lớn 1 dòng.
 * - Mặt sau (khi úp thành công): Màu đỏ cam (Bé / Đội Gà Con) hoặc xanh dương (TOBI / Đội Thỏ Trắng) + biểu tượng & ngôi sao; ẩn phép tính.
 * - Giữ nguyên vị trí cố định trên bàn chơi suốt ván, không biến mất, không dồn thẻ.
 */
export function MagicExpressionCard({
  card,
  owner,
  isCorrectPending,
  isWrongShaking,
  canSelect,
  mode,
  compact = false,
  onSelect,
}: {
  card: MagicCardSpec;
  owner: ChonThePlayerSide | null;
  isCorrectPending: boolean;
  isWrongShaking: boolean;
  canSelect: boolean;
  mode: ChonTheGameMode;
  compact?: boolean;
  onSelect: (card: MagicCardSpec) => void;
}) {
  const isFlipped = owner !== null;
  const isAddition = card.color === 'yellow';
  const isInteractive = canSelect && !isFlipped && !isCorrectPending;
  const hasBlankSlot = Boolean(card.blankSlot && typeof card.resultValue === 'number');
  const opChar = card.op === '+' ? '+' : '−';

  const renderEquationSlot = (slot: 'left' | 'right', numVal: number) => {
    if (card.blankSlot !== slot) {
      return <span>{numVal}</span>;
    }

    if (isCorrectPending) {
      return (
        <span className="inline-flex items-center justify-center min-w-[1.28em] h-[1.22em] px-1 rounded-lg border-[2.5px] sm:border-[3px] border-emerald-600 bg-emerald-100 text-emerald-700 font-black shadow-xs animate-star-pop">
          {card.value}
        </span>
      );
    }

    return (
      <span
        aria-hidden="true"
        className="inline-flex items-center justify-center min-w-[1.28em] h-[1.22em] rounded-lg border-[2.5px] sm:border-[3px] border-slate-800/85 bg-white/95 shadow-inner"
      />
    );
  };

  const ownerShortLabel =
    owner === 'left'
      ? mode === 'two_teams'
        ? 'ĐỘI GÀ CON'
        : 'BÉ'
      : mode === 'two_teams'
        ? 'ĐỘI THỎ TRẮNG'
        : 'TOBI';

  return (
    <div
      className={`chon-the-card-scene relative w-full h-full min-h-0 select-none ${
        isWrongShaking ? 'animate-soft-shake' : ''
      }`}
    >
      <button
        type="button"
        disabled={!isInteractive}
        onClick={() => {
          if (isInteractive) onSelect(card);
        }}
        aria-label={
          isFlipped
            ? `Thẻ số ${card.slotNumber} đã được ${ownerShortLabel} úp lại`
            : hasBlankSlot
              ? `Tấm thẻ phép tính có ô trống ${card.expression}`
              : `Tấm thẻ phép tính ${card.expression}`
        }
        className={`w-full h-full rounded-2xl lg:rounded-3xl focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-amber-500 transition-transform duration-150 ${
          isInteractive
            ? 'cursor-pointer hover:-translate-y-1 hover:scale-[1.02] active:scale-[0.97]'
            : 'cursor-default'
        } ${isCorrectPending ? 'scale-[1.03]' : ''}`}
      >
        <div className={`chon-the-card-inner ${isFlipped ? 'is-flipped-back' : ''}`}>
          {/* ==============================================================
              MẶT TRƯỚC THẺ (Hiển thị phép tính 1 dòng thật to, đậm, tương phản cao)
             ============================================================== */}
          <div
            className={`chon-the-card-face rounded-2xl lg:rounded-3xl border-[3px] flex flex-col items-center justify-center px-1.5 py-2 overflow-hidden transition-shadow ${
              isCorrectPending
                ? 'bg-emerald-50 border-emerald-500 ring-4 ring-emerald-300/90 shadow-xl'
                : isWrongShaking
                  ? 'bg-rose-50 border-rose-400 ring-2 ring-rose-200 shadow-md'
                  : isAddition
                    ? 'bg-gradient-to-b from-[#FEFCE8] via-[#FEF9C3] to-[#FEF08A] border-[#EAB308] shadow-md hover:shadow-lg'
                    : 'bg-gradient-to-b from-[#F0F9FF] via-[#E0F2FE] to-[#BAE6FD] border-[#38BDF8] shadow-md hover:shadow-lg'
            }`}
          >
            {/* Viền trang trí mảnh bên trong tạo hình dáng tấm thẻ học tập cứng cáp */}
            <div
              className={`w-full h-full rounded-xl lg:rounded-2xl border-2 flex items-center justify-center relative px-1.5 ${
                isCorrectPending
                  ? 'border-emerald-300/80 bg-white/45'
                  : isAddition
                    ? 'border-amber-300/75 bg-white/35'
                    : 'border-sky-300/75 bg-white/40'
              }`}
            >
              {/* Ngôi sao góc nhẹ nhàng tạo nét sinh động, không làm rối chữ số */}
              <Star
                aria-hidden="true"
                className={`absolute top-1.5 left-1.5 ${
                  compact ? 'w-3 h-3' : 'w-3.5 h-3.5 lg:w-4 lg:h-4'
                } ${
                  isAddition
                    ? 'text-amber-400/70 fill-amber-300/60'
                    : 'text-sky-400/70 fill-sky-300/60'
                } pointer-events-none`}
              />

              {hasBlankSlot ? (
                <span
                  className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 font-display font-black tabular-nums leading-none whitespace-nowrap tracking-tight text-[#0F172A] ${
                    compact
                      ? 'text-[clamp(1.05rem,4.3vw,1.5rem)]'
                      : 'text-[clamp(1.15rem,2.55vw,2.75rem)] [@media(max-height:560px)]:text-[clamp(0.95rem,1.9vw,1.5rem)]'
                  }`}
                >
                  {renderEquationSlot('left', card.left)}
                  <span>{opChar}</span>
                  {renderEquationSlot('right', card.right)}
                  <span>=</span>
                  <span>{card.resultValue}</span>
                </span>
              ) : (
                <span
                  className={`font-display font-black tabular-nums leading-none whitespace-nowrap tracking-tight text-[#0F172A] ${
                    compact
                      ? 'text-[clamp(1.25rem,5.2vw,1.9rem)]'
                      : 'text-[clamp(1.3rem,2.75vw,3.15rem)] [@media(max-height:560px)]:text-[clamp(1.1rem,2.1vw,1.75rem)]'
                  }`}
                >
                  {card.expression}
                </span>
              )}

              {/* Dấu tích xanh lớn khi học sinh / TOBI chọn đúng tấm thẻ */}
              {isCorrectPending && (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 right-1.5 w-7 h-7 sm:w-8 sm:h-8 lg:w-9 lg:h-9 rounded-full bg-emerald-500 text-white shadow-md flex items-center justify-center animate-star-pop"
                >
                  <Check className="w-4 h-4 sm:w-5 sm:h-5 stroke-[3.2]" />
                </span>
              )}
            </div>
          </div>

          {/* ==============================================================
              MẶT SAU THẺ (Màu nhận diện người chơi + biểu tượng + ngôi sao, ẩn phép tính)
             ============================================================== */}
          <div
            className={`chon-the-card-face chon-the-card-back rounded-2xl lg:rounded-3xl border-[3px] p-1.5 sm:p-2 shadow-md flex items-center justify-center overflow-hidden ${
              owner === 'left'
                ? 'bg-gradient-to-br from-[#FB923C] via-[#F97316] to-[#EA580C] border-[#C2410C]'
                : 'bg-gradient-to-br from-[#60A5FA] via-[#38BDF8] to-[#0284C7] border-[#0369A1]'
            }`}
          >
            <div className="w-full h-full rounded-xl lg:rounded-2xl border-2 border-dashed border-white/80 bg-white/14 flex flex-col items-center justify-center gap-1 sm:gap-1.5 px-1 text-center">
              <div className="relative flex items-center justify-center">
                {owner === 'left' ? (
                  mode === 'two_teams' ? (
                    <ChickTeamSvg
                      className={
                        compact
                          ? 'w-9 h-9'
                          : 'w-11 h-11 sm:w-12 sm:h-12 lg:w-14 lg:h-14 [@media(max-height:560px)]:w-8 [@media(max-height:560px)]:h-8'
                      }
                    />
                  ) : (
                    <StudentAvatarSvg
                      className={
                        compact
                          ? 'w-9 h-9'
                          : 'w-11 h-11 sm:w-12 sm:h-12 lg:w-14 lg:h-14 [@media(max-height:560px)]:w-8 [@media(max-height:560px)]:h-8'
                      }
                    />
                  )
                ) : mode === 'two_teams' ? (
                  <BunnyTeamSvg
                    className={
                      compact
                        ? 'w-9 h-9'
                        : 'w-11 h-11 sm:w-12 sm:h-12 lg:w-14 lg:h-14 [@media(max-height:560px)]:w-8 [@media(max-height:560px)]:h-8'
                    }
                  />
                ) : (
                  <div
                    className={
                      compact
                        ? 'w-9 h-9'
                        : 'w-11 h-11 sm:w-12 sm:h-12 lg:w-14 lg:h-14 [@media(max-height:560px)]:w-8 [@media(max-height:560px)]:h-8'
                    }
                  >
                    <TobiVectorSvg mood="correct" />
                  </div>
                )}

                <span className="absolute -top-1 -right-2 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-amber-300 border-2 border-white text-amber-700 flex items-center justify-center shadow-xs">
                  <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current" />
                </span>
              </div>

              <span className="font-display font-black text-[10px] sm:text-xs lg:text-sm text-white tracking-wide leading-tight drop-shadow-2xs truncate max-w-full">
                {ownerShortLabel}
              </span>
            </div>
          </div>
        </div>
      </button>
    </div>
  );
}

/**
 * Thanh 6 ngôi sao thắp sáng dần theo số tấm thẻ đã úp (0/6 -> 6/6).
 */
export function CardStarMeter({
  count,
  total = 6,
  side,
}: {
  count: number;
  total?: number;
  side: ChonThePlayerSide;
}) {
  const filledClass =
    side === 'left'
      ? 'text-amber-500 fill-amber-400 scale-110'
      : 'text-amber-500 fill-amber-400 scale-110';
  const emptyClass =
    side === 'left' ? 'text-orange-200 fill-orange-100/60' : 'text-sky-200 fill-sky-100/60';

  return (
    <div
      className="flex items-center gap-0.5 sm:gap-1"
      aria-label={`Đã thắp sáng ${count} trên ${total} ngôi sao`}
    >
      {Array.from({ length: total }, (_, idx) => {
        const lit = idx < count;
        return (
          <Star
            key={idx}
            className={`w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-200 ${
              lit ? `${filledClass} animate-star-pop` : emptyClass
            }`}
          />
        );
      })}
    </div>
  );
}
