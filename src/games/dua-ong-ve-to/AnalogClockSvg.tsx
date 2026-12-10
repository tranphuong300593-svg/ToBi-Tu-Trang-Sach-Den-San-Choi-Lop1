import { useId } from 'react';

export interface AnalogClockMathSpec {
  cx: number;
  cy: number;
  dialRadius: number;
  numberRadius: number;
  hourHandLength: number;
  minuteHandLength: number;
  hourAngleDeg: number;
  minuteAngleDeg: number;
  hourTipX: number;
  hourTipY: number;
  minuteTipX: number;
  minuteTipY: number;
}

/**
 * Thông số hình học chuẩn xác tuyệt đối trong khung 120 × 120:
 * - Tâm đồng hồ: (60, 60)
 * - Bán kính mặt đồng hồ R = 49
 * - Tâm 12 chữ số nằm tại 78.5% R = 38.47 (chữ số 12 có cạnh đáy cao nhất ~y = 26.1)
 * - Kim phút dài 55% R = 26.95, góc luôn = 0° (chỉ thẳng lên số 12)
 *   -> đầu mút tròn thực tế dừng tại y = 60 - 26.95 - 1.4 = 31.65
 *   -> khoảng trống an toàn tới cạnh đáy số 12 >= 5.5 đơn vị SVG (KHÔNG BAO GIỜ chạm hay đè số 12!)
 * - Kim giờ dài 38% R = 18.62, đậm hơn rõ rệt
 *   -> góc = (hour % 12) * 30° theo chiều kim đồng hồ từ vị trí 12 giờ
 *   -> không bao giờ chạm hay che bất kỳ chữ số nào.
 */
export const CLOCK_CENTER = 60;
export const CLOCK_DIAL_RADIUS = 49;
export const CLOCK_NUMBER_RADIUS = CLOCK_DIAL_RADIUS * 0.785; // 38.465
export const CLOCK_HOUR_HAND_LENGTH = CLOCK_DIAL_RADIUS * 0.38; // 18.62
export const CLOCK_MINUTE_HAND_LENGTH = CLOCK_DIAL_RADIUS * 0.55; // 26.95

export function computeAnalogClockSpec(hour: number): AnalogClockMathSpec {
  const normalizedHour = ((Math.round(hour) - 1 + 12) % 12) + 1;
  const hourAngleDeg = (normalizedHour % 12) * 30;
  const minuteAngleDeg = 0;

  const hourRad = ((hourAngleDeg - 90) * Math.PI) / 180;
  const minuteRad = ((minuteAngleDeg - 90) * Math.PI) / 180;

  return {
    cx: CLOCK_CENTER,
    cy: CLOCK_CENTER,
    dialRadius: CLOCK_DIAL_RADIUS,
    numberRadius: CLOCK_NUMBER_RADIUS,
    hourHandLength: CLOCK_HOUR_HAND_LENGTH,
    minuteHandLength: CLOCK_MINUTE_HAND_LENGTH,
    hourAngleDeg,
    minuteAngleDeg,
    hourTipX: CLOCK_CENTER + CLOCK_HOUR_HAND_LENGTH * Math.cos(hourRad),
    hourTipY: CLOCK_CENTER + CLOCK_HOUR_HAND_LENGTH * Math.sin(hourRad),
    minuteTipX: CLOCK_CENTER + CLOCK_MINUTE_HAND_LENGTH * Math.cos(minuteRad),
    minuteTipY: CLOCK_CENTER + CLOCK_MINUTE_HAND_LENGTH * Math.sin(minuteRad),
  };
}

const CLOCK_NUMBERS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const;

interface AnalogClockFaceGroupProps {
  hour: number;
  highlighted?: boolean;
  uidPrefix?: string;
}

/**
 * Nhóm phần tử SVG cốt lõi của mặt đồng hồ (tọa độ 0..120, tâm 60,60).
 * Được dùng chung duy nhất cho CẢ đồng hồ trên bàn chơi VÀ đồng hồ phóng to trong khung câu hỏi
 * để bảo đảm 100% đồng nhất về góc kim, tỉ lệ chiều dài kim và vị trí 12 chữ số.
 */
export function AnalogClockFaceGroup({
  hour,
  highlighted = false,
  uidPrefix,
}: AnalogClockFaceGroupProps) {
  const autoUid = useId().replace(/:/g, '');
  const uid = uidPrefix ?? autoUid;
  const spec = computeAnalogClockSpec(hour);

  return (
    <g>
      <defs>
        <linearGradient id={`clockRim-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={highlighted ? '#F59E0B' : '#FB7185'} />
          <stop offset="50%" stopColor={highlighted ? '#EA580C' : '#EA580C'} />
          <stop offset="100%" stopColor={highlighted ? '#D97706' : '#C2410C'} />
        </linearGradient>
        <radialGradient id={`clockDial-${uid}`} cx="42%" cy="34%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="78%" stopColor="#FFFDF2" />
          <stop offset="100%" stopColor="#FEF3C7" />
        </radialGradient>
      </defs>

      {/* Vòng sáng nổi bật khi chú ong đang dừng tại ô đồng hồ này */}
      {highlighted && (
        <circle
          cx={spec.cx}
          cy={spec.cy}
          r="59"
          fill="#FDE047"
          fillOpacity="0.42"
          stroke="#F59E0B"
          strokeWidth="2.5"
        />
      )}

      {/* Bóng mềm bên dưới mặt đồng hồ */}
      <circle cx={spec.cx} cy={spec.cy + 2.4} r="55" fill="#14532D" fillOpacity="0.18" />

      {/* Viền ngoài cam san hô nổi bật giống SGK */}
      <circle
        cx={spec.cx}
        cy={spec.cy}
        r="55.2"
        fill={`url(#clockRim-${uid})`}
        stroke={highlighted ? '#FEF08A' : '#9A3412'}
        strokeWidth={highlighted ? '2.2' : '1.4'}
      />

      {/* Mặt đồng hồ tròn sáng, tương phản cao */}
      <circle
        cx={spec.cx}
        cy={spec.cy}
        r={spec.dialRadius}
        fill={`url(#clockDial-${uid})`}
        stroke="#FDBA74"
        strokeWidth="1.2"
      />

      {/* 12 chấm chia nhỏ sát mép ngoài (r = 46.8, hoàn toàn phía ngoài vòng số) */}
      {CLOCK_NUMBERS.map((num) => {
        const angleRad = (((num % 12) * 30 - 90) * Math.PI) / 180;
        const tx = spec.cx + 46.6 * Math.cos(angleRad);
        const ty = spec.cy + 46.6 * Math.sin(angleRad);
        const isQuarter = num % 3 === 0;
        return (
          <circle
            key={`tick-${num}`}
            cx={tx}
            cy={ty}
            r={isQuarter ? 1.25 : 0.75}
            fill={isQuarter ? '#EA580C' : '#CBD5E1'}
          />
        );
      })}

      {/* 12 chữ số từ 1 đến 12 đặt chính xác tại bán kính 78.5% R */}
      {CLOCK_NUMBERS.map((num) => {
        const angleRad = (((num % 12) * 30 - 90) * Math.PI) / 180;
        const nx = spec.cx + spec.numberRadius * Math.cos(angleRad);
        const ny = spec.cy + spec.numberRadius * Math.sin(angleRad);
        return (
          <text
            key={`num-${num}`}
            x={nx}
            y={ny}
            textAnchor="middle"
            dominantBaseline="central"
            fill="#0F172A"
            fontSize="13.8"
            fontWeight="900"
            fontFamily="Nunito, ui-rounded, system-ui, sans-serif"
          >
            {num}
          </text>
        );
      })}

      {/* KIM PHÚT: dài (55% R = 26.95), mảnh (2.8), luôn hướng chính xác về số 12, dừng hẳn trước số 12 */}
      <line
        x1={spec.cx}
        y1={spec.cy}
        x2={spec.minuteTipX}
        y2={spec.minuteTipY}
        stroke="#1E293B"
        strokeWidth="2.8"
        strokeLinecap="round"
      />

      {/* KIM GIỜ: ngắn hơn rõ rệt (38% R = 18.62), đậm hơn (5.0), vẽ trên kim phút để dễ phân biệt cả lúc 12 giờ */}
      <line
        x1={spec.cx}
        y1={spec.cy}
        x2={spec.hourTipX}
        y2={spec.hourTipY}
        stroke="#FFFFFF"
        strokeWidth="6.4"
        strokeLinecap="round"
        strokeOpacity={hour === 12 ? 0.55 : 0}
      />
      <line
        x1={spec.cx}
        y1={spec.cy}
        x2={spec.hourTipX}
        y2={spec.hourTipY}
        stroke="#DC2626"
        strokeWidth="5.0"
        strokeLinecap="round"
      />

      {/* Chốt tâm đồng hồ nơi hai kim cùng xuất phát */}
      <circle cx={spec.cx} cy={spec.cy} r="3.5" fill="#1E293B" />
      <circle cx={spec.cx} cy={spec.cy} r="1.5" fill="#FDE047" />
    </g>
  );
}

/**
 * Component SVG đồng hồ độc lập, giữ đúng tỉ lệ 1:1 trên mọi kích thước màn hình.
 * Không bao giờ hiển thị đáp án giờ bên dưới mặt đồng hồ.
 */
export function AnalogClockSvg({
  hour,
  highlighted = false,
  className = 'w-28 h-28',
  ariaLabel,
}: {
  hour: number;
  highlighted?: boolean;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <svg
      viewBox="0 0 120 120"
      preserveAspectRatio="xMidYMid meet"
      className={`select-none shrink-0 ${className}`}
      role="img"
      aria-label={ariaLabel ?? 'Mặt đồng hồ chỉ giờ đúng'}
    >
      <AnalogClockFaceGroup hour={hour} highlighted={highlighted} />
    </svg>
  );
}
