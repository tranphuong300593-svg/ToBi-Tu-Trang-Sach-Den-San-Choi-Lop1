import { useId } from 'react';
import type { DifficultyLevel } from '../../types/game';
import {
  BAT_GA_GRID,
  BAT_GA_VIEWBOX,
  SGK_BAT_GA_PATH_CELLS,
  getBatGaCell,
  getBatGaChickens,
  getCellRect,
} from './batGaData';
import type {
  BatGaChicken,
  BatGaDiceMotion,
  BatGaPathCell,
  BatGaPlayerSide,
  ChickenFlightEffect,
} from './types';

const PIP_COORDS: Record<number, ReadonlyArray<readonly [number, number]>> = {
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
 * XÚC XẮC 3D MÀU TRẮNG – CÁC CHẤM MÀU ĐEN (6 MẶT 1–6 CHẤM):
 * - Bố trí các chấm chuẩn xác theo xúc xắc thông thường, cực to rõ nét.
 * - Tuyệt đối không dùng chữ số thay thế cho các chấm.
 */
export function WhiteBlackDice3D({
  value,
  motion = 'idle',
  justLanded = false,
  className = 'w-20 h-20',
}: {
  value: number;
  motion?: BatGaDiceMotion;
  justLanded?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const safeVal = Math.min(6, Math.max(1, Math.round(value)));
  const pips = PIP_COORDS[safeVal] ?? PIP_COORDS[1];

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
      aria-label={`Xúc xắc trắng đang hiển thị ${safeVal} chấm đen`}
    >
      <svg viewBox="0 0 112 112" className={`w-full h-full overflow-visible ${animClass}`}>
        <defs>
          <linearGradient id={`bgDiceFace-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="70%" stopColor="#F8FAFC" />
            <stop offset="100%" stopColor="#E2E8F0" />
          </linearGradient>
          <linearGradient id={`bgDiceRim-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#CBD5E1" />
            <stop offset="100%" stopColor="#94A3B8" />
          </linearGradient>
          <filter id={`bgDiceShadow-${uid}`} x="-20%" y="-20%" width="145%" height="145%">
            <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#0F172A" floodOpacity="0.24" />
          </filter>
        </defs>

        {motion === 'holding' && (
          <rect
            x="4"
            y="4"
            width="104"
            height="104"
            rx="28"
            fill="none"
            stroke="#EA580C"
            strokeWidth="4.8"
            opacity="0.78"
          />
        )}

        <g filter={`url(#bgDiceShadow-${uid})`}>
          <rect
            x="14"
            y="16"
            width="86"
            height="86"
            rx="21"
            fill={`url(#bgDiceRim-${uid})`}
            stroke="#475569"
            strokeWidth="2.5"
          />
          <rect
            x="10"
            y="10"
            width="86"
            height="86"
            rx="20"
            fill={`url(#bgDiceFace-${uid})`}
            stroke="#64748B"
            strokeWidth="2.5"
          />
          <path
            d="M24 17 H78"
            stroke="#FFFFFF"
            strokeWidth="3.2"
            strokeLinecap="round"
            opacity="0.96"
          />
        </g>

        {pips.map(([px, py], i) => {
          const cx = 10 + (px / 100) * 86;
          const cy = 10 + (py / 100) * 86;
          return (
            <g key={i}>
              <circle cx={cx} cy={cy + 0.8} r="8.6" fill="#000000" opacity="0.16" />
              <circle cx={cx} cy={cy} r="8.2" fill="#090D16" />
              <circle cx={cx - 2.2} cy={cy - 2.2} r="2" fill="#FFFFFF" opacity="0.26" />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/**
 * QUÂN CỜ NGƯỜI NÔNG DÂN NHỎ TUỔI ĐÁNG YÊU (KHÁC BIỆT RÕ RÀNG):
 * - left (Bé / Đội Gà Con): Trang phục yếm đỏ cam + mũ rơm viền đỏ cam.
 * - right (TOBI / Đội Thỏ Trắng): Trang phục yếm xanh dương + mũ rơm viền xanh dương.
 */
export function FarmerPawnSvg({
  side,
  active = false,
  hopping = false,
  dancing = false,
  className = 'w-12 h-14',
}: {
  side: BatGaPlayerSide;
  active?: boolean;
  hopping?: boolean;
  dancing?: boolean;
  className?: string;
}) {
  const isLeft = side === 'left';
  const primary = isLeft ? '#EA580C' : '#0284C7';
  const primaryLight = isLeft ? '#FB923C' : '#38BDF8';
  const stroke = isLeft ? '#7C2D12' : '#1E3A8A';
  const hatBand = isLeft ? '#DC2626' : '#1D4ED8';
  const shirt = isLeft ? '#FEF3C7' : '#E0F2FE';
  const halo = isLeft ? '#FDBA74' : '#7DD3FC';

  const animClass = dancing
    ? 'animate-penguin-dance'
    : hopping
      ? 'animate-penguin-hop'
      : '';

  return (
    <svg
      viewBox="0 0 100 112"
      className={`overflow-visible ${animClass} ${className}`}
      aria-hidden="true"
    >
      {active && <ellipse cx="50" cy="99" rx="33" ry="10" fill={halo} opacity="0.72" />}
      <ellipse cx="50" cy="100" rx="24" ry="6.5" fill="#0F172A" opacity="0.22" />

      {/* Đôi ủng nhỏ gọn */}
      <ellipse cx="38" cy="94" rx="10" ry="6" fill="#78350F" stroke="#451A03" strokeWidth="2.2" />
      <ellipse cx="62" cy="94" rx="10" ry="6" fill="#78350F" stroke="#451A03" strokeWidth="2.2" />

      {/* Tay áo & bàn tay */}
      <path
        d="M28 58 Q14 66 19 76 Q25 78 32 69 Z"
        fill={shirt}
        stroke={stroke}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M72 58 Q86 66 81 76 Q75 78 68 69 Z"
        fill={shirt}
        stroke={stroke}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <circle cx="19" cy="76" r="5.5" fill="#FDE68A" stroke="#92400E" strokeWidth="2" />
      <circle cx="81" cy="76" r="5.5" fill="#FDE68A" stroke="#92400E" strokeWidth="2" />

      {/* Thân quần yếm màu nhận diện rõ rệt */}
      <rect
        x="29"
        y="56"
        width="42"
        height="34"
        rx="14"
        fill={shirt}
        stroke={stroke}
        strokeWidth="2.6"
      />
      <path
        d="M31 66 H69 V83 Q69 92 50 92 Q31 92 31 83 Z"
        fill={primary}
        stroke={stroke}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      {/* Quai yếm & túi trước */}
      <rect x="35" y="56" width="7" height="14" rx="3" fill={primaryLight} stroke={stroke} strokeWidth="2" />
      <rect x="58" y="56" width="7" height="14" rx="3" fill={primaryLight} stroke={stroke} strokeWidth="2" />
      <rect x="40" y="72" width="20" height="12" rx="4" fill={primaryLight} stroke={stroke} strokeWidth="2" />

      {/* Khuôn mặt tròn tươi tắn */}
      <circle cx="50" cy="40" r="19" fill="#FDE68A" stroke="#92400E" strokeWidth="2.6" />
      <circle cx="43" cy="39" r="3" fill="#0F172A" />
      <circle cx="57" cy="39" r="3" fill="#0F172A" />
      <circle cx="42" cy="38" r="1" fill="#FFFFFF" />
      <circle cx="56" cy="38" r="1" fill="#FFFFFF" />
      <ellipse cx="37" cy="44" rx="3.4" ry="2" fill="#FDA4AF" opacity="0.75" />
      <ellipse cx="63" cy="44" rx="3.4" ry="2" fill="#FDA4AF" opacity="0.75" />
      <path
        d="M44 46 Q50 51 56 46"
        fill="none"
        stroke="#92400E"
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      {/* Mũ rơm nông dân với dải ruy-băng nổi bật */}
      <path
        d="M28 28 C28 14 72 14 72 28 Z"
        fill="#FACC15"
        stroke="#A16207"
        strokeWidth="2.4"
      />
      <rect x="27" y="23" width="46" height="6" rx="3" fill={hatBand} />
      <ellipse cx="50" cy="28" rx="31" ry="6.5" fill="#FDE047" stroke="#A16207" strokeWidth="2.4" />
    </svg>
  );
}

/**
 * GIỎ ĐỰNG GÀ CỦA TỪNG NGƯỜI CHƠI / ĐỘI (5 VỊ TRÍ CHỨA GÀ):
 * - Viền đỏ cam cho Bé / Đội Gà Con; viền xanh dương cho TOBI / Đội Thỏ Trắng.
 * - Hiển thị đúng hình thu nhỏ từng con gà đã bắt kèm số (Cơ bản) hoặc phép tính (Nâng cao).
 */
export function ChickenBasketSvg({
  side,
  caughtChickens,
  bouncing = false,
  className = 'w-24 h-16',
}: {
  side: BatGaPlayerSide;
  caughtChickens: readonly BatGaChicken[];
  bouncing?: boolean;
  className?: string;
}) {
  const isLeft = side === 'left';
  const rimStroke = isLeft ? '#EA580C' : '#0284C7';
  const rimFill = isLeft ? '#FFEDD5' : '#DBEAFE';
  const bodyFill = isLeft ? '#FDBA74' : '#93C5FD';
  const weaveStroke = isLeft ? '#C2410C' : '#1D4ED8';

  const slots = caughtChickens.slice(0, 5);
  const hasExpressions = slots.some((ch) => ch.isExpression);

  return (
    <svg
      viewBox="0 0 184 106"
      className={`overflow-visible ${bouncing ? 'animate-basket-bounce' : ''} ${className}`}
      aria-hidden="true"
    >
      <ellipse cx="92" cy="98" rx="64" ry="6.5" fill="#0F172A" opacity="0.14" />

      {/* Quai giỏ */}
      <path
        d="M36 48 C36 10 148 10 148 48"
        fill="none"
        stroke={rimStroke}
        strokeWidth="6.5"
        strokeLinecap="round"
      />

      {/* Lòng giỏ */}
      <ellipse cx="92" cy="49" rx="65" ry="12" fill={weaveStroke} opacity="0.3" />

      {/* Tối đa 5 chú gà thu nhỏ giữ nguyên số hoặc phép tính trên thân */}
      {slots.map((chicken, idx) => {
        const fillBody =
          chicken.kind === 'rooster'
            ? '#F59E0B'
            : chicken.kind === 'hen'
              ? '#D97706'
              : '#FDE047';

        if (hasExpressions || chicken.isExpression) {
          const cx = 38 + idx * 27;
          const cy = idx % 2 === 0 ? 23 : 38;
          return (
            <g key={chicken.id} transform={`translate(${cx}, ${cy})`}>
              {chicken.kind === 'rooster' && (
                <path
                  d="M-6 -12 Q-2 -18 2 -12 Q6 -17 8 -11 Z"
                  fill="#DC2626"
                  stroke="#7F1D1D"
                  strokeWidth="1.2"
                />
              )}
              <ellipse cx="0" cy="0" rx="20" ry="11.5" fill={fillBody} stroke="#92400E" strokeWidth="1.8" />
              <rect
                x="-19"
                y="-9"
                width="38"
                height="18"
                rx="7.5"
                fill="#FFFDF5"
                stroke="#92400E"
                strokeWidth="1.4"
              />
              <text
                x="0"
                y="0.5"
                textAnchor="middle"
                dominantBaseline="central"
                fill="#0F172A"
                fontSize={chicken.displayLabel.length >= 6 ? '10.5' : '11.5'}
                fontWeight="900"
                style={{ fontVariantNumeric: 'tabular-nums' }}
                fontFamily="Nunito, system-ui, sans-serif"
              >
                {chicken.displayLabel}
              </text>
            </g>
          );
        }

        const cx = 40 + idx * 26;
        const cy = idx % 2 === 0 ? 36 : 40;
        return (
          <g key={chicken.id} transform={`translate(${cx}, ${cy})`}>
            {chicken.kind === 'rooster' && (
              <path
                d="M-5 -13 Q-2 -19 2 -13 Q5 -18 7 -12 Z"
                fill="#DC2626"
                stroke="#7F1D1D"
                strokeWidth="1.2"
              />
            )}
            <circle cx="0" cy="0" r="13.5" fill={fillBody} stroke="#92400E" strokeWidth="1.8" />
            <circle cx="0" cy="1" r="9" fill="#FFFFFF" />
            <text
              x="0"
              y="1.5"
              textAnchor="middle"
              dominantBaseline="central"
              fill="#0F172A"
              fontSize="13"
              fontWeight="900"
              fontFamily="Nunito, system-ui, sans-serif"
            >
              {chicken.displayLabel}
            </text>
          </g>
        );
      })}

      {/* Thân giỏ đan nan */}
      <path
        d="M22 50 H162 L144 93 Q92 100 40 93 Z"
        fill={bodyFill}
        stroke={rimStroke}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />

      <g stroke={weaveStroke} strokeWidth="2.2" opacity="0.45" strokeLinecap="round">
        <path d="M33 64 H151" />
        <path d="M39 78 H145" />
        <path d="M60 52 L65 93" />
        <path d="M92 52 V95" />
        <path d="M124 52 L119 93" />
      </g>

      <rect
        x="14"
        y="43"
        width="156"
        height="13"
        rx="6.5"
        fill={rimFill}
        stroke={rimStroke}
        strokeWidth="3.4"
      />
    </svg>
  );
}

/**
 * HÌNH VẼ 10 CON GÀ ĐÁNG YÊU Ở GIỮA BÀN CHƠI:
 * - G5: Gà trống oai vệ có mào đỏ, tích đỏ, đuôi nhiều màu rực rỡ.
 * - G2: Gà mái màu vàng nâu ấm áp, hiền hòa.
 * - G0, G1, G3, G4, G6, G7, G8, G9: Các chú gà con màu vàng tươi rạng rỡ.
 * - Mức Cơ bản: huy hiệu tròn lớn hiển thị số 0..9.
 * - Mức Nâng cao: thân gà lớn hơn kèm bảng trắng kem rộng hiển thị phép tính to đậm trên 1 dòng.
 */
function FarmChickenIllustration({
  chicken,
  isShaking,
  isCorrectPending,
  isInteractive,
}: {
  chicken: BatGaChicken;
  isShaking: boolean;
  isCorrectPending: boolean;
  isInteractive: boolean;
}) {
  const dir = chicken.facing === 'right' ? 1 : -1;
  const isRooster = chicken.kind === 'rooster';
  const isHen = chicken.kind === 'hen';
  const isExpr = chicken.isExpression;

  const bodyFill = isRooster ? '#F59E0B' : isHen ? '#D97706' : '#FDE047';
  const bodyStroke = isRooster ? '#92400E' : isHen ? '#78350F' : '#B45309';
  const wingFill = isRooster ? '#D97706' : isHen ? '#B45309' : '#FACC15';

  const bodyRx = isExpr ? (isRooster || isHen ? 50 : 48) : isRooster || isHen ? 41 : 38;
  const bodyRy = isExpr ? (isRooster || isHen ? 38 : 36) : isRooster || isHen ? 35 : 33;
  const headCy = isExpr ? -30 : -24;
  const headCx = (isExpr ? 15 : 14) * dir;
  const footTopY = isExpr ? 42 : 38;
  const footBottomY = isExpr ? 54 : 50;

  return (
    <g className={isShaking ? 'animate-soft-shake' : ''}>
      {/* Vùng chạm rộng rãi bao toàn bộ con gà */}
      <circle cx="0" cy="0" r={isExpr ? 66 : 62} fill="transparent" />

      {/* Vòng hào quang khi chọn đúng */}
      {isCorrectPending && (
        <circle
          cx="0"
          cy="4"
          r={isExpr ? 64 : 60}
          fill="#86EFAC"
          fillOpacity="0.65"
          stroke="#16A34A"
          strokeWidth="4"
        />
      )}

      {/* Bóng cỏ dưới chân */}
      <ellipse cx="0" cy={footBottomY + 2} rx={isExpr ? 46 : 40} ry="9.5" fill="#14532D" opacity="0.2" />

      {/* Hai chân gà cam gọn phía dưới thân, không chạm bảng phép tính */}
      <g stroke="#C2410C" strokeWidth="3.5" strokeLinecap="round" fill="none">
        <path d={`M-13 ${footTopY} V${footBottomY} M-13 ${footBottomY} L-20 ${footBottomY + 3} M-13 ${footBottomY} L-7 ${footBottomY + 3}`} />
        <path d={`M13 ${footTopY} V${footBottomY} M13 ${footBottomY} L7 ${footBottomY + 3} M13 ${footBottomY} L20 ${footBottomY + 3}`} />
      </g>

      {/* Đuôi nhiều màu cho gà trống G5 / đuôi gọn cho gà mái & gà con */}
      {isRooster ? (
        <g>
          <path
            d={`M ${-32 * dir} 8 Q ${-70 * dir} -14 ${-62 * dir} -36 Q ${-44 * dir} -24 ${-28 * dir} -4 Z`}
            fill="#DC2626"
            stroke="#7F1D1D"
            strokeWidth="2.2"
          />
          <path
            d={`M ${-34 * dir} 14 Q ${-74 * dir} 6 ${-68 * dir} -16 Q ${-48 * dir} -8 ${-28 * dir} 4 Z`}
            fill="#0D9488"
            stroke="#134E4A"
            strokeWidth="2.2"
          />
          <path
            d={`M ${-32 * dir} 19 Q ${-66 * dir} 24 ${-60 * dir} 6 Q ${-44 * dir} 10 ${-27 * dir} 12 Z`}
            fill="#2563EB"
            stroke="#1E3A8A"
            strokeWidth="2.2"
          />
        </g>
      ) : (
        <path
          d={`M ${-32 * dir} 8 Q ${-58 * dir} -6 ${-50 * dir} -20 Q ${-38 * dir} -12 ${-26 * dir} 0 Z`}
          fill={wingFill}
          stroke={bodyStroke}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      )}

      {/* Thân gà bầu bĩnh */}
      <ellipse
        cx="0"
        cy="12"
        rx={bodyRx}
        ry={bodyRy}
        fill={bodyFill}
        stroke={isInteractive ? '#78350F' : bodyStroke}
        strokeWidth={isInteractive ? '3.4' : '2.8'}
      />

      {/* Đầu gà nhô rõ bên phía mặt */}
      <circle
        cx={headCx}
        cy={headCy}
        r={isRooster ? 22 : isHen ? 21 : 22}
        fill={bodyFill}
        stroke={bodyStroke}
        strokeWidth="2.8"
      />

      {/* Mào đỏ cho gà trống G5 / mào nhẹ cho gà mái G2 / chỏm lông cho gà con */}
      {isRooster ? (
        <path
          d={`M ${(isExpr ? 4 : 3) * dir} ${headCy - 19} C ${(isExpr ? 5 : 4) * dir} ${headCy - 34}, ${(isExpr ? 14 : 13) * dir} ${headCy - 32}, ${(isExpr ? 15 : 14) * dir} ${headCy - 21} C ${(isExpr ? 19 : 18) * dir} ${headCy - 34}, ${(isExpr ? 28 : 27) * dir} ${headCy - 31}, ${(isExpr ? 25 : 24) * dir} ${headCy - 19} C ${(isExpr ? 32 : 31) * dir} ${headCy - 26}, ${(isExpr ? 35 : 34) * dir} ${headCy - 17}, ${(isExpr ? 26 : 25) * dir} ${headCy - 12} Z`}
          fill="#DC2626"
          stroke="#7F1D1D"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      ) : isHen ? (
        <path
          d={`M ${(isExpr ? 9 : 8) * dir} ${headCy - 18} C ${(isExpr ? 11 : 10) * dir} ${headCy - 28}, ${(isExpr ? 19 : 18) * dir} ${headCy - 27}, ${(isExpr ? 19 : 18) * dir} ${headCy - 18} C ${(isExpr ? 24 : 23) * dir} ${headCy - 25}, ${(isExpr ? 28 : 27) * dir} ${headCy - 19}, ${(isExpr ? 23 : 22) * dir} ${headCy - 15} Z`}
          fill="#EF4444"
          stroke="#991B1B"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d={`M ${(isExpr ? 11 : 10) * dir} ${headCy - 20} Q ${(isExpr ? 15 : 14) * dir} ${headCy - 31} ${(isExpr ? 20 : 19) * dir} ${headCy - 20} Q ${(isExpr ? 24 : 23) * dir} ${headCy - 27} ${(isExpr ? 25 : 24) * dir} ${headCy - 17}`}
          fill="none"
          stroke={bodyStroke}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      )}

      {/* Mỏ cam nhọn & tích đỏ nếu là gà trống */}
      <polygon
        points={`${(isExpr ? 33 : 32) * dir},${headCy - 3} ${(isExpr ? 48 : 47) * dir},${headCy + 2} ${(isExpr ? 33 : 32) * dir},${headCy + 7}`}
        fill="#F97316"
        stroke="#9A3412"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {isRooster && (
        <ellipse
          cx={(isExpr ? 32 : 31) * dir}
          cy={headCy + 12}
          rx="4.5"
          ry="6"
          fill="#DC2626"
          stroke="#7F1D1D"
          strokeWidth="1.6"
        />
      )}

      {/* Mắt tròn to biết chớp mắt tự nhiên */}
      <g className="animate-chicken-blink" style={{ animationDelay: `${chicken.flapDelaySec}s` }}>
        <circle
          cx={(isExpr ? 24 : 23) * dir}
          cy={headCy - 3}
          r="5.6"
          fill="#FFFFFF"
          stroke="#0F172A"
          strokeWidth="1.8"
        />
        <circle cx={(isExpr ? 25.5 : 24.5) * dir} cy={headCy - 3} r="3" fill="#0F172A" />
        <circle cx={(isExpr ? 24.5 : 23.5) * dir} cy={headCy - 4.5} r="1.1" fill="#FFFFFF" />
      </g>

      {/* Cánh nhỏ ở mép lưng (nằm hoàn toàn phía sau và ngoài bảng hiển thị) */}
      <g className="animate-chicken-wing" style={{ animationDelay: `${chicken.flapDelaySec}s` }}>
        <ellipse
          cx={(isExpr ? -39 : -26) * dir}
          cy="14"
          rx="12"
          ry="8.5"
          transform={`rotate(${-15 * dir} ${(isExpr ? -39 : -26) * dir} 14)`}
          fill={wingFill}
          stroke={bodyStroke}
          strokeWidth="2.2"
        />
      </g>

      {/* HUY HIỆU / BẢNG NỀN TRẮNG KEM RÕ NÉT, KHÔNG BỊ CHE */}
      {isExpr ? (
        <>
          <rect
            x="-46"
            y="-2"
            width="92"
            height="39"
            rx="14"
            fill="#FFFDF5"
            stroke={isCorrectPending ? '#16A34A' : bodyStroke}
            strokeWidth="3.4"
          />
          <text
            x="0"
            y="18.5"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#0F172A"
            fontSize={chicken.displayLabel.length >= 6 ? '24.5' : '27.5'}
            fontWeight="900"
            style={{ fontVariantNumeric: 'tabular-nums' }}
            fontFamily="Nunito, system-ui, sans-serif"
          >
            {chicken.displayLabel}
          </text>
        </>
      ) : (
        <>
          <circle
            cx="2"
            cy="16"
            r="24"
            fill="#FFFBEB"
            stroke={isCorrectPending ? '#16A34A' : bodyStroke}
            strokeWidth="3.2"
          />
          <text
            x="2"
            y="17"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#0F172A"
            fontSize="36"
            fontWeight="900"
            fontFamily="Nunito, system-ui, sans-serif"
          >
            {chicken.displayLabel}
          </text>
        </>
      )}

      {/* Dấu tích xanh lớn khi bắt đúng */}
      {isCorrectPending && (
        <g transform="translate(38, -36)">
          <circle r="15" fill="#16A34A" stroke="#FFFFFF" strokeWidth="3" />
          <path
            d="M-6 0 L-1.5 5 L7 -5"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}
    </g>
  );
}

/**
 * Tính tọa độ neo quân cờ nằm hẳn ở mép ngoài / góc ngoài của ô,
 * TUYỆT ĐỐI KHÔNG che khuất phép tính bên trong ô.
 */
function getFarmerAnchorCoord(
  cell: BatGaPathCell,
  side: BatGaPlayerSide,
  sameCell: boolean
): { x: number; y: number } {
  const rect = getCellRect(cell.row, cell.col);
  const spread = 22;

  switch (cell.pawnOuterSide) {
    case 'right': {
      const x = rect.x + rect.w + 18;
      const y = sameCell ? rect.cy + (side === 'left' ? -spread : spread) : rect.cy;
      return { x, y };
    }
    case 'left': {
      const x = rect.x - 18;
      const y = sameCell ? rect.cy + (side === 'left' ? -spread : spread) : rect.cy;
      return { x, y };
    }
    case 'top': {
      const x = sameCell ? rect.cx + (side === 'left' ? -spread : spread) : rect.cx;
      const y = rect.y - 16;
      return { x, y };
    }
    case 'bottom': {
      const x = sameCell ? rect.cx + (side === 'left' ? -spread : spread) : rect.cx;
      const y = rect.y + rect.h + 15;
      return { x, y };
    }
    case 'top-left': {
      if (!sameCell) return { x: rect.x - 10, y: rect.y - 10 };
      return side === 'left'
        ? { x: rect.x - 18, y: rect.y + 8 }
        : { x: rect.x + 14, y: rect.y - 16 };
    }
    case 'top-right': {
      if (!sameCell) return { x: rect.x + rect.w + 10, y: rect.y - 10 };
      return side === 'left'
        ? { x: rect.x + rect.w - 14, y: rect.y - 16 }
        : { x: rect.x + rect.w + 18, y: rect.y + 8 };
    }
    case 'bottom-left': {
      if (!sameCell) return { x: rect.x - 10, y: rect.y + rect.h + 8 };
      return side === 'left'
        ? { x: rect.x - 18, y: rect.y + rect.h - 10 }
        : { x: rect.x + 14, y: rect.y + rect.h + 16 };
    }
    case 'bottom-right': {
      if (!sameCell) return { x: rect.x + rect.w + 10, y: rect.y + rect.h + 8 };
      return side === 'left'
        ? { x: rect.x + rect.w - 16, y: rect.y + rect.h + 15 }
        : { x: rect.x + rect.w + 18, y: rect.y + rect.h - 10 };
    }
  }
}

/**
 * BÀN CHƠI TRANG TRẠI GÀ VUI NHỘN (7 HÀNG x 6 CỘT – 22 Ô ĐƯỜNG ĐI & 10 CON GÀ G0..G9):
 * - Chính xác 21 ô phép tính + 1 ô XUẤT PHÁT ở góc dưới bên phải kèm mũi tên đỏ hướng lên trên.
 * - Tuyệt đối không hiển thị đáp án trong ô phép tính.
 * - Khu vực nuôi gà rộng lớn ở giữa với hàng rào gỗ, cỏ xanh, chuồng gà nhỏ và 10 chú gà rõ số.
 * - Quân cờ nông dân đứng ở mép ngoài ô, không bao giờ che khuất phép tính.
 */
export function BatGaFarmBoardSvg({
  level = 'basic',
  leftPos,
  rightPos,
  activeTurn,
  highlightedCellId,
  movingSide,
  caughtChickenIds,
  canSelectChicken,
  pendingCorrectChickenId,
  lastWrongChickenId,
  flightEffect,
  onSelectChicken,
}: {
  level?: DifficultyLevel;
  leftPos: number;
  rightPos: number;
  activeTurn: BatGaPlayerSide;
  highlightedCellId: number | null;
  movingSide: BatGaPlayerSide | null;
  caughtChickenIds: readonly string[];
  canSelectChicken: boolean;
  pendingCorrectChickenId: string | null;
  lastWrongChickenId: string | null;
  flightEffect: ChickenFlightEffect | null;
  onSelectChicken: (chicken: BatGaChicken) => void;
}) {
  const uid = useId().replace(/:/g, '');
  const caughtSet = new Set(caughtChickenIds);
  const chickens = getBatGaChickens(level);

  const farmX = BAT_GA_GRID.startX + (BAT_GA_GRID.cellW + BAT_GA_GRID.gap);
  const farmY = BAT_GA_GRID.startY + (BAT_GA_GRID.cellH + BAT_GA_GRID.gap);
  const farmW = 4 * BAT_GA_GRID.cellW + 3 * BAT_GA_GRID.gap;
  const farmH = 5 * BAT_GA_GRID.cellH + 4 * BAT_GA_GRID.gap;

  const leftCell = getBatGaCell(leftPos);
  const rightCell = getBatGaCell(rightPos);
  const sameCell = leftCell.id === rightCell.id;
  const leftCoord = getFarmerAnchorCoord(leftCell, 'left', sameCell);
  const rightCoord = getFarmerAnchorCoord(rightCell, 'right', sameCell);

  const startRect = getCellRect(6, 5);

  const flightDx =
    flightEffect !== null
      ? (flightEffect.targetSide === 'left' ? 18 : BAT_GA_VIEWBOX.width - 18) -
        flightEffect.chicken.x
      : 0;
  const flightDy = flightEffect !== null ? 210 - flightEffect.chicken.y : 0;

  return (
    <svg
      viewBox={`0 0 ${BAT_GA_VIEWBOX.width} ${BAT_GA_VIEWBOX.height}`}
      className="w-full h-full max-w-full max-h-full select-none"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="Bàn chơi Bắt gà gồm 22 ô phép tính và 10 con gà"
    >
      <defs>
        <linearGradient id={`meadowOuter-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ECFCCB" />
          <stop offset="50%" stopColor="#FEF9C3" />
          <stop offset="100%" stopColor="#DCFCE7" />
        </linearGradient>

        <radialGradient id={`farmLawn-${uid}`} cx="50%" cy="48%" r="58%">
          <stop offset="0%" stopColor="#D9F99D" />
          <stop offset="65%" stopColor="#BEF264" />
          <stop offset="100%" stopColor="#86EFAC" />
        </radialGradient>

        <linearGradient id={`tileYellow-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="100%" stopColor="#FEF08A" />
        </linearGradient>

        <linearGradient id={`tileMint-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E0F2FE" />
        </linearGradient>
      </defs>

      {/* 1. NỀN ĐỒNG CỎ TƯƠI SÁNG BAO QUANH */}
      <rect
        x="4"
        y="4"
        width={BAT_GA_VIEWBOX.width - 8}
        height={BAT_GA_VIEWBOX.height - 8}
        rx="34"
        fill={`url(#meadowOuter-${uid})`}
        stroke="#84CC16"
        strokeWidth="4"
      />

      {/* 2. KHU VỰC NUÔI GÀ RỘNG LỚN Ở CHÍNH GIỮA (4 CỘT x 5 HÀNG) */}
      <rect
        x={farmX + 4}
        y={farmY + 4}
        width={farmW - 8}
        height={farmH - 8}
        rx="28"
        fill={`url(#farmLawn-${uid})`}
        stroke="#A16207"
        strokeWidth="5"
      />

      {/* Hàng rào gỗ trang trí gọn dọc mép trên & dưới sân nuôi gà (không che gà) */}
      <g stroke="#92400E" strokeWidth="2.2" fill="#D97706" opacity="0.72">
        <rect x={farmX + 22} y={farmY + 10} width={farmW - 44} height="6" rx="3" />
        <rect x={farmX + 22} y={farmY + farmH - 16} width={farmW - 44} height="6" rx="3" />
        {[0.14, 0.32, 0.5, 0.68, 0.86].map((ratio, idx) => {
          const px = farmX + farmW * ratio;
          return (
            <g key={idx}>
              <rect x={px - 4} y={farmY + 6} width="8" height="16" rx="2" />
              <rect x={px - 4} y={farmY + farmH - 22} width="8" height="16" rx="2" />
            </g>
          );
        })}
      </g>

      {/* Chuồng gà nhỏ xinh ở khoảng trống góc trên chính giữa, không chạm con gà nào */}
      <g transform={`translate(${farmX + farmW / 2}, ${farmY + 42}) scale(0.88)`} opacity="0.86">
        <rect x="-24" y="-8" width="48" height="24" rx="4" fill="#FDE68A" stroke="#92400E" strokeWidth="2" />
        <polygon points="-30,-8 0,-26 30,-8" fill="#DC2626" stroke="#7F1D1D" strokeWidth="2" strokeLinejoin="round" />
        <path d="M-7 16 V4 Q0 -1 7 4 V16 Z" fill="#78350F" />
      </g>

      {/* Cỏ hoa điểm xuyết nhẹ nhàng ở khoảng trống sân cỏ */}
      <g opacity="0.75">
        <circle cx={farmX + 62} cy={farmY + 228} r="4.5" fill="#F472B6" />
        <circle cx={farmX + 62} cy={farmY + 228} r="2" fill="#FEF08A" />
        <circle cx={farmX + farmW - 62} cy={farmY + 228} r="4.5" fill="#FFFFFF" />
        <circle cx={farmX + farmW - 62} cy={farmY + 228} r="2" fill="#FACC15" />
        <circle cx={farmX + farmW / 2 - 96} cy={farmY + farmH - 42} r="4.5" fill="#FBBF24" />
        <circle cx={farmX + farmW / 2 + 96} cy={farmY + farmH - 42} r="4.5" fill="#F472B6" />
      </g>

      {/* 3. ĐƯỜNG NỐI VÒNG KHÉP KÍN DƯỚI 22 Ô ĐƯỜNG ĐI */}
      <rect
        x={BAT_GA_GRID.startX + BAT_GA_GRID.cellW / 2}
        y={BAT_GA_GRID.startY + BAT_GA_GRID.cellH / 2}
        width={5 * (BAT_GA_GRID.cellW + BAT_GA_GRID.gap)}
        height={6 * (BAT_GA_GRID.cellH + BAT_GA_GRID.gap)}
        rx="24"
        fill="none"
        stroke="#F59E0B"
        strokeWidth="6"
        strokeDasharray="10 8"
        opacity="0.45"
      />

      {/* 4. VẼ CHÍNH XÁC 22 Ô ĐƯỜNG ĐI (21 Ô PHÉP TÍNH + 1 Ô XUẤT PHÁT) */}
      {SGK_BAT_GA_PATH_CELLS.map((cell) => {
        const r = getCellRect(cell.row, cell.col);
        const isHighlighted = highlightedCellId === cell.id;

        if (cell.kind === 'start') {
          return (
            <g key={cell.id}>
              {isHighlighted && (
                <rect
                  x={r.x - 5}
                  y={r.y - 5}
                  width={r.w + 10}
                  height={r.h + 10}
                  rx="20"
                  fill="#86EFAC"
                  opacity="0.65"
                />
              )}
              <rect
                x={r.x}
                y={r.y}
                width={r.w}
                height={r.h}
                rx="16"
                fill={isHighlighted ? '#DCFCE7' : '#FEE2E2'}
                stroke={isHighlighted ? '#16A34A' : '#DC2626'}
                strokeWidth={isHighlighted ? '4.5' : '3.5'}
              />
              <text
                x={r.cx}
                y={r.cy - 10}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#991B1B"
                fontSize="21"
                fontWeight="900"
                fontFamily="Nunito, system-ui, sans-serif"
              >
                XUẤT
              </text>
              <text
                x={r.cx}
                y={r.cy + 14}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#991B1B"
                fontSize="21"
                fontWeight="900"
                fontFamily="Nunito, system-ui, sans-serif"
              >
                PHÁT
              </text>
            </g>
          );
        }

        const isAlternate = cell.id % 2 === 1;
        return (
          <g key={cell.id}>
            {isHighlighted && (
              <rect
                x={r.x - 5}
                y={r.y - 5}
                width={r.w + 10}
                height={r.h + 10}
                rx="20"
                fill="#FDE047"
                stroke="#EA580C"
                strokeWidth="3.5"
                opacity="0.92"
              />
            )}
            <rect
              x={r.x}
              y={r.y}
              width={r.w}
              height={r.h}
              rx="16"
              fill={
                isHighlighted
                  ? '#FEF08A'
                  : isAlternate
                    ? `url(#tileYellow-${uid})`
                    : `url(#tileMint-${uid})`
              }
              stroke={isHighlighted ? '#EA580C' : isAlternate ? '#EAB308' : '#38BDF8'}
              strokeWidth={isHighlighted ? '4.2' : '3'}
            />
            <rect
              x={r.x + 5}
              y={r.y + 5}
              width={r.w - 10}
              height={r.h - 10}
              rx="12"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="1.6"
              opacity="0.7"
            />
            <text
              x={r.cx}
              y={r.cy + 1}
              textAnchor="middle"
              dominantBaseline="central"
              fill={isHighlighted ? '#7C2D12' : '#0F172A'}
              fontSize={cell.label.length >= 6 ? '32' : '37'}
              fontWeight="900"
              style={{ fontVariantNumeric: 'tabular-nums' }}
              fontFamily="Nunito, system-ui, sans-serif"
            >
              {cell.label}
            </text>
          </g>
        );
      })}

      {/* MŨI TÊN ĐỎ RÕ NÉT TẠI Ô XUẤT PHÁT CHỈ LÊN TRÊN (SANG Ô 5 − 2) */}
      <g
        transform={`translate(${startRect.cx + 42}, ${startRect.y - 2})`}
        aria-label="Mũi tên đỏ chỉ hướng đi lên"
      >
        <rect x="-13" y="-20" width="26" height="36" rx="10" fill="#FFFFFF" opacity="0.94" />
        <path d="M0 11 V-7" stroke="#DC2626" strokeWidth="6" strokeLinecap="round" />
        <polygon points="0,-17 -11,-3 11,-3" fill="#DC2626" />
      </g>

      {/* 5. MƯỜI CHÚ GÀ G0..G9 Ở GIỮA KHU VỰC NUÔI GÀ (KHÔNG CHỒNG LẤP, KHÔNG CHẠY LUNG TUNG) */}
      {chickens.map((chicken) => {
        const isCaught = caughtSet.has(chicken.id);
        const isFlying = flightEffect?.chicken.id === chicken.id;

        if (isCaught && !isFlying) {
          return null;
        }

        if (isFlying && flightEffect) {
          return (
            <g key={chicken.id} transform={`translate(${chicken.x}, ${chicken.y})`}>
              {/* Vòng sáng & ngôi sao bật lên khi gà vỗ cánh bay vào giỏ */}
              <circle cx="0" cy="0" r="46" fill="none" stroke="#FACC15" strokeWidth="4" opacity="0.85" />
              <g
                className="animate-fish-catch-arc"
                style={
                  {
                    '--catch-dx': `${flightDx.toFixed(1)}px`,
                    '--catch-dy': `${flightDy.toFixed(1)}px`,
                  } as React.CSSProperties
                }
              >
                <FarmChickenIllustration
                  chicken={chicken}
                  isShaking={false}
                  isCorrectPending
                  isInteractive={false}
                />
              </g>
            </g>
          );
        }

        const isCorrectPending = pendingCorrectChickenId === chicken.id;
        const isWrongShake = lastWrongChickenId === chicken.id;

        return (
          <g
            key={chicken.id}
            transform={`translate(${chicken.x}, ${chicken.y})`}
            role={canSelectChicken ? 'button' : undefined}
            tabIndex={canSelectChicken ? 0 : undefined}
            aria-label={chicken.speciesLabel}
            onClick={() => {
              if (canSelectChicken) onSelectChicken(chicken);
            }}
            onKeyDown={(e) => {
              if (canSelectChicken && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                onSelectChicken(chicken);
              }
            }}
            className={
              canSelectChicken
                ? 'cursor-pointer transition-transform duration-150 hover:scale-[1.06] active:scale-95 focus:outline-none'
                : 'cursor-default'
            }
          >
            <FarmChickenIllustration
              chicken={chicken}
              isShaking={isWrongShake}
              isCorrectPending={isCorrectPending}
              isInteractive={canSelectChicken}
            />
          </g>
        );
      })}

      {/* 6. HAI QUÂN CỜ NÔNG DÂN ĐỨNG Ở MÉP NGOÀI Ô (TUYỆT ĐỐI KHÔNG CHE PHÉP TÍNH) */}
      {activeTurn === 'left' ? (
        <>
          <g
            style={{
              transform: `translate(${(rightCoord.x - 28).toFixed(1)}px, ${(rightCoord.y - 34).toFixed(1)}px)`,
              transition: 'transform 0.48s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <svg width="56" height="64" viewBox="0 0 100 112" className="overflow-visible">
              <FarmerPawnSvg
                side="right"
                active={false}
                hopping={movingSide === 'right'}
                className="w-full h-full"
              />
            </svg>
          </g>
          <g
            style={{
              transform: `translate(${(leftCoord.x - 31).toFixed(1)}px, ${(leftCoord.y - 37).toFixed(1)}px)`,
              transition: 'transform 0.48s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <svg width="62" height="70" viewBox="0 0 100 112" className="overflow-visible">
              <FarmerPawnSvg
                side="left"
                active
                hopping={movingSide === 'left'}
                className="w-full h-full"
              />
            </svg>
          </g>
        </>
      ) : (
        <>
          <g
            style={{
              transform: `translate(${(leftCoord.x - 28).toFixed(1)}px, ${(leftCoord.y - 34).toFixed(1)}px)`,
              transition: 'transform 0.48s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <svg width="56" height="64" viewBox="0 0 100 112" className="overflow-visible">
              <FarmerPawnSvg
                side="left"
                active={false}
                hopping={movingSide === 'left'}
                className="w-full h-full"
              />
            </svg>
          </g>
          <g
            style={{
              transform: `translate(${(rightCoord.x - 31).toFixed(1)}px, ${(rightCoord.y - 37).toFixed(1)}px)`,
              transition: 'transform 0.48s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <svg width="62" height="70" viewBox="0 0 100 112" className="overflow-visible">
              <FarmerPawnSvg
                side="right"
                active
                hopping={movingSide === 'right'}
                className="w-full h-full"
              />
            </svg>
          </g>
        </>
      )}
    </svg>
  );
}
