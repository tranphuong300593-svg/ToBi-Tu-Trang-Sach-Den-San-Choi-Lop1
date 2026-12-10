import { useId } from 'react';
import { POND_VIEWBOX, SGK_POND_FISH } from './cauCaData';
import type {
  CauCaDiceMotion,
  CauCaPlayerSide,
  FlyingPondFishState,
  PondFishSpec,
} from './types';

/**
 * XÚC XẮC GHI SỐ 3D CHO TRÒ CHƠI CÂU CÁ:
 * - variant='A': Màu xanh dương (#0EA5E9 / #0284C7), các mặt 0–5, nhãn A rõ ràng.
 * - variant='B': Màu xanh lá cây (#84CC16 / #65A30D), các mặt 5–10, nhãn B rõ ràng.
 * - Hai xúc xắc có kích thước bằng nhau, chữ số thật to đậm để học sinh cuối lớp đọc rõ.
 */
export function NumberCubeDice3D({
  variant,
  value,
  motion = 'idle',
  justLanded = false,
  className = 'w-20 h-20',
}: {
  variant: 'A' | 'B';
  value: number;
  motion?: CauCaDiceMotion;
  justLanded?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const isA = variant === 'A';
  const isTwoDigit = value >= 10;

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

  const faceTop = isA ? '#7DD3FC' : '#D9F99D';
  const faceMid = isA ? '#38BDF8' : '#A3E635';
  const faceBottom = isA ? '#0284C7' : '#65A30D';
  const sideColor = isA ? '#0369A1' : '#4D7C0F';
  const strokeColor = isA ? '#075985' : '#365314';
  const ringColor = isA ? '#0284C7' : '#16A34A';
  const badgeBg = isA ? '#075985' : '#15803D';

  return (
    <div
      className={`relative shrink-0 select-none ${className}`}
      role="img"
      aria-label={`Xúc xắc ${variant} đang hiển thị số ${value}`}
    >
      <svg viewBox="0 0 120 120" className={`w-full h-full overflow-visible ${animClass}`}>
        <defs>
          <linearGradient id={`numDieFace-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={faceTop} />
            <stop offset="55%" stopColor={faceMid} />
            <stop offset="100%" stopColor={faceBottom} />
          </linearGradient>
          <filter id={`numDieShadow-${uid}`} x="-20%" y="-20%" width="145%" height="145%">
            <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#0F172A" floodOpacity="0.22" />
          </filter>
        </defs>

        {motion === 'holding' && (
          <rect
            x="4"
            y="4"
            width="112"
            height="112"
            rx="28"
            fill="none"
            stroke={ringColor}
            strokeWidth="5"
            opacity="0.78"
          />
        )}

        <g filter={`url(#numDieShadow-${uid})`}>
          {/* Cạnh khối 3D phía dưới & bên phải */}
          <rect
            x="16"
            y="18"
            width="92"
            height="92"
            rx="22"
            fill={sideColor}
            stroke={strokeColor}
            strokeWidth="2.6"
          />
          {/* Mặt chính khối lập phương */}
          <rect
            x="10"
            y="10"
            width="92"
            height="92"
            rx="21"
            fill={`url(#numDieFace-${uid})`}
            stroke={strokeColor}
            strokeWidth="2.6"
          />
          {/* Đĩa sáng ở chính giữa mặt xúc xắc giúp chữ số sắc nét tối đa */}
          <circle
            cx="56"
            cy="58"
            r="33"
            fill="#FFFFFF"
            fillOpacity="0.92"
            stroke={strokeColor}
            strokeWidth="1.8"
            strokeOpacity="0.25"
          />
          {/* Ánh bóng nhẹ trên đỉnh mặt xúc xắc */}
          <path
            d="M24 18 H84"
            stroke="#FFFFFF"
            strokeWidth="3.2"
            strokeLinecap="round"
            opacity="0.72"
          />
        </g>

        {/* Nhãn kí hiệu A hoặc B rõ ràng ở góc trên trái */}
        <g>
          <rect
            x="14"
            y="12"
            width="28"
            height="24"
            rx="9"
            fill={badgeBg}
            stroke="#FFFFFF"
            strokeWidth="2.2"
          />
          <text
            x="28"
            y="29"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="Nunito, sans-serif"
            fontWeight="900"
            fontSize="16"
          >
            {variant}
          </text>
        </g>

        {/* Chữ số thật to, đậm ở chính giữa mặt xúc xắc */}
        <text
          x="56"
          y={isTwoDigit ? '73' : '74'}
          textAnchor="middle"
          fill="#0F172A"
          fontFamily="Nunito, sans-serif"
          fontWeight="900"
          fontSize={isTwoDigit ? '44' : '50'}
          letterSpacing="-1"
        >
          {value}
        </text>
      </svg>
    </div>
  );
}

/**
 * GIỎ ĐỰNG CÁ RIÊNG CỦA HAI NGƯỜI CHƠI:
 * - left (Bé / Đội Gà Con): Đỏ cam (#EA580C).
 * - right (TOBI / Đội Thỏ Trắng): Xanh dương (#0284C7).
 * - Hiển thị tối đa 5 con cá thu nhỏ đúng màu cá đã câu được.
 */
export function PondFishBasketSvg({
  side,
  caughtFish,
  bouncing = false,
  winnerGlow = false,
  className = 'w-20 h-16',
}: {
  side: CauCaPlayerSide;
  caughtFish: readonly PondFishSpec[];
  bouncing?: boolean;
  winnerGlow?: boolean;
  className?: string;
}) {
  const isLeft = side === 'left';
  const rimStroke = isLeft ? '#EA580C' : '#0284C7';
  const rimFill = isLeft ? '#FFEDD5' : '#DBEAFE';
  const bodyFill = isLeft ? '#FDBA74' : '#93C5FD';
  const weaveStroke = isLeft ? '#C2410C' : '#1D4ED8';
  const visibleFish = caughtFish.slice(0, 5);

  return (
    <svg
      viewBox="0 0 132 98"
      className={`overflow-visible ${bouncing ? 'animate-basket-bounce' : ''} ${className}`}
      aria-hidden="true"
    >
      {winnerGlow && (
        <ellipse
          cx="66"
          cy="58"
          rx="60"
          ry="38"
          fill="#FACC15"
          opacity="0.34"
        />
      )}

      {/* Bóng giỏ */}
      <ellipse cx="66" cy="89" rx="46" ry="6.5" fill="#0F172A" opacity="0.14" />

      {/* Quai giỏ */}
      <path
        d="M27 42 C27 10 105 10 105 42"
        fill="none"
        stroke={rimStroke}
        strokeWidth="6"
        strokeLinecap="round"
      />

      {/* Lòng giỏ */}
      <ellipse cx="66" cy="43" rx="46" ry="12" fill={weaveStroke} opacity="0.3" />

      {/* Các chú cá thu nhỏ đã câu nhô lên trong giỏ theo đúng màu cá thật */}
      {visibleFish.map((fish, idx) => {
        const xOffset = 31 + idx * 17.5;
        const yOffset = idx % 2 === 0 ? 32 : 36;
        const tilt = (idx - 2) * 9;
        return (
          <g key={fish.id} transform={`translate(${xOffset}, ${yOffset}) rotate(${tilt})`}>
            <polygon
              points="8,0 16,-7 16,7"
              fill={fish.finColor}
              stroke={fish.strokeColor}
              strokeWidth="1.4"
            />
            <ellipse
              cx="0"
              cy="0"
              rx="11"
              ry="8"
              fill={fish.bodyMain}
              stroke={fish.strokeColor}
              strokeWidth="1.6"
            />
            <circle cx="-4.5" cy="-1.5" r="2.2" fill="#FFFFFF" />
            <circle cx="-5" cy="-1.5" r="1.2" fill="#0F172A" />
          </g>
        );
      })}

      {/* Thân giỏ đan nan */}
      <path
        d="M18 44 H114 L101 84 Q66 91 31 84 Z"
        fill={bodyFill}
        stroke={rimStroke}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />

      {/* Nan đan */}
      <g stroke={weaveStroke} strokeWidth="2.2" opacity="0.48" strokeLinecap="round">
        <path d="M27 57 H105" />
        <path d="M31 70 H101" />
        <path d="M45 46 L49 84" />
        <path d="M66 46 V86" />
        <path d="M87 46 L83 84" />
      </g>

      {/* Vành miệng giỏ */}
      <rect
        x="13"
        y="37"
        width="106"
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
 * Vẽ từng chú cá hoạt hình 3D đáng yêu khớp chính xác hình dáng, màu sắc và chữ số trong SGK.
 * Toàn bộ thân cá không để vây, đuôi hoặc mắt che khuất chữ số.
 */
export function CartoonPondFishArtwork({
  fish,
  uid,
  isInteractive = false,
  isShaking = false,
  isCatchGlowing = false,
  showShadow = true,
}: {
  fish: PondFishSpec;
  uid: string;
  isInteractive?: boolean;
  isShaking?: boolean;
  isCatchGlowing?: boolean;
  showShadow?: boolean;
}) {
  const isFacingLeft = fish.facing === 'left';
  // dir = 1: đầu ở bên trái (-), đuôi ở bên phải (+)
  // dir = -1: đầu ở bên phải (+), đuôi ở bên trái (-)
  const dir = isFacingLeft ? 1 : -1;
  const hasExpression = Boolean(fish.expression);
  const displayLabel = fish.expression ?? String(fish.value);
  const isTwoDigit = !hasExpression && fish.value >= 10;

  // Khi hiển thị phép tính (Mức Nâng cao), phóng rộng thân cá cân đối & dùng khung viên thuốc trắng rộng rãi
  const badgeX = hasExpression ? 8 * dir : fish.shape === 'disc' ? -2 * dir : 4 * dir;
  const badgeR = fish.shape === 'disc' ? 32 : 30;
  const capsuleWidth = hasExpression ? (displayLabel.length >= 6 ? 118 : 112) : 0;
  const capsuleHeight = fish.shape === 'disc' ? 56 : 52;
  const fontSize = hasExpression
    ? displayLabel.length >= 6
      ? 31
      : 33
    : isTwoDigit
      ? 39
      : 46;

  const eyeX = hasExpression ? -73 * dir : -63 * dir;
  const pupilX = hasExpression ? -75 * dir : -65 * dir;
  const sparkleX = hasExpression ? -77 * dir : -67 * dir;
  const cheekX = hasExpression ? -66 * dir : -56 * dir;

  return (
    <g className={isShaking ? 'animate-soft-shake' : ''}>
      {/* Vùng chạm rộng rãi bao trùm toàn thân cá */}
      <ellipse
        cx={6 * dir}
        cy="0"
        rx={hasExpression ? 132 : 124}
        ry={hasExpression ? 68 : 62}
        fill="transparent"
      />

      {/* Hào quang phát sáng khi câu trúng cá */}
      {isCatchGlowing && (
        <ellipse
          cx={4 * dir}
          cy="0"
          rx={hasExpression ? 130 : 122}
          ry={hasExpression ? 70 : 64}
          fill="#FEF08A"
          opacity="0.72"
        />
      )}

      {/* Bóng nước nhẹ dưới thân cá */}
      {showShadow && (
        <ellipse
          cx="0"
          cy={hasExpression ? 60 : 56}
          rx={hasExpression ? 96 : 88}
          ry="11"
          fill="#0369A1"
          opacity="0.2"
        />
      )}

      {fish.shape === 'disc' &&
        (hasExpression ? (
          <>
            {/* Cá đĩa mở rộng cân đối cho Mức Nâng cao */}
            <path
              d={`M ${-30 * dir} -46 Q ${18 * dir} -84 ${64 * dir} -32 Q ${26 * dir} -38 ${-30 * dir} -46 Z`}
              fill={fish.finColor}
              stroke={fish.strokeColor}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d={`M ${-22 * dir} 46 Q ${20 * dir} 82 ${62 * dir} 32 Q ${26 * dir} 38 ${-22 * dir} 46 Z`}
              fill={fish.finColor}
              stroke={fish.strokeColor}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d={`M ${76 * dir} 0 L ${122 * dir} -32 Q ${110 * dir} 0 ${122 * dir} 32 Z`}
              fill={fish.finColor}
              stroke={fish.strokeColor}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d={`M ${-100 * dir} 4 C ${-94 * dir} -48 ${-38 * dir} -60 ${14 * dir} -56 C ${56 * dir} -52 ${84 * dir} -26 ${84 * dir} 0 C ${84 * dir} 26 ${56 * dir} 52 ${14 * dir} 56 C ${-38 * dir} 60 ${-94 * dir} 48 ${-100 * dir} 4 Z`}
              fill={`url(#fishGrad-${uid}-${fish.id})`}
              stroke={fish.strokeColor}
              strokeWidth={isInteractive ? '3.6' : '3.2'}
            />
          </>
        ) : (
          <>
            {/* Vây lưng & vây bụng bo tròn lớn kiểu cá đĩa SGK (số 1, 0, 10, 3) */}
            <path
              d={`M ${-26 * dir} -42 Q ${18 * dir} -78 ${58 * dir} -30 Q ${24 * dir} -36 ${-26 * dir} -42 Z`}
              fill={fish.finColor}
              stroke={fish.strokeColor}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d={`M ${-20 * dir} 42 Q ${20 * dir} 76 ${56 * dir} 30 Q ${24 * dir} 36 ${-20 * dir} 42 Z`}
              fill={fish.finColor}
              stroke={fish.strokeColor}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            {/* Đuôi cá xòe (luôn từ ±68 trở ra, tách hẳn thân giữa) */}
            <path
              d={`M ${68 * dir} 0 L ${112 * dir} -30 Q ${100 * dir} 0 ${112 * dir} 30 Z`}
              fill={fish.finColor}
              stroke={fish.strokeColor}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            {/* Thân cá đĩa tròn mũm mĩm */}
            <path
              d={`M ${-88 * dir} 4 C ${-82 * dir} -44 ${-34 * dir} -56 ${12 * dir} -52 C ${50 * dir} -48 ${76 * dir} -24 ${76 * dir} 0 C ${76 * dir} 24 ${50 * dir} 48 ${12 * dir} 52 C ${-34 * dir} 56 ${-82 * dir} 44 ${-88 * dir} 4 Z`}
              fill={`url(#fishGrad-${uid}-${fish.id})`}
              stroke={fish.strokeColor}
              strokeWidth={isInteractive ? '3.6' : '3.2'}
            />
          </>
        ))}

      {fish.shape === 'tropical' &&
        (hasExpression ? (
          <>
            {/* Cá nhiệt đới mở rộng cân đối cho Mức Nâng cao */}
            <path
              d={`M ${-36 * dir} -38 Q ${14 * dir} -80 ${62 * dir} -38 Q ${24 * dir} -32 ${-36 * dir} -38 Z`}
              fill={fish.finColor}
              stroke={fish.strokeColor}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d={`M ${18 * dir} 36 Q ${42 * dir} 70 ${64 * dir} 31 Z`}
              fill={fish.finColor}
              stroke={fish.strokeColor}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path
              d={`M ${84 * dir} 0 L ${128 * dir} -36 Q ${116 * dir} 0 ${128 * dir} 36 Z`}
              fill={fish.finColor}
              stroke={fish.strokeColor}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d={`M ${-108 * dir} 5 C ${-102 * dir} -36 ${-48 * dir} -50 ${14 * dir} -48 C ${60 * dir} -46 ${92 * dir} -22 ${92 * dir} 0 C ${92 * dir} 22 ${60 * dir} 46 ${14 * dir} 48 C ${-48 * dir} 50 ${-102 * dir} 36 ${-108 * dir} 5 Z`}
              fill={`url(#fishGrad-${uid}-${fish.id})`}
              stroke={fish.strokeColor}
              strokeWidth={isInteractive ? '3.6' : '3.2'}
            />
          </>
        ) : (
          <>
            {/* Vây lưng dài & vây bụng kiểu cá nhiệt đới SGK (số 5, 4, 7, 6, 9) */}
            <path
              d={`M ${-34 * dir} -34 Q ${12 * dir} -74 ${54 * dir} -36 Q ${22 * dir} -30 ${-34 * dir} -34 Z`}
              fill={fish.finColor}
              stroke={fish.strokeColor}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d={`M ${14 * dir} 32 Q ${36 * dir} 64 ${56 * dir} 28 Z`}
              fill={fish.finColor}
              stroke={fish.strokeColor}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            {/* Đuôi cá mềm mại (từ ±76 trở ra) */}
            <path
              d={`M ${76 * dir} 0 L ${120 * dir} -34 Q ${108 * dir} 0 ${120 * dir} 34 Z`}
              fill={fish.finColor}
              stroke={fish.strokeColor}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            {/* Thân cá thuôn dài cân đối */}
            <path
              d={`M ${-98 * dir} 5 C ${-92 * dir} -32 ${-44 * dir} -45 ${12 * dir} -43 C ${54 * dir} -41 ${84 * dir} -20 ${84 * dir} 0 C ${84 * dir} 20 ${54 * dir} 41 ${12 * dir} 43 C ${-44 * dir} 45 ${-92 * dir} 32 ${-98 * dir} 5 Z`}
              fill={`url(#fishGrad-${uid}-${fish.id})`}
              stroke={fish.strokeColor}
              strokeWidth={isInteractive ? '3.6' : '3.2'}
            />
          </>
        ))}

      {fish.shape === 'oval' &&
        (hasExpression ? (
          <>
            {/* Cá xanh lá mở rộng cân đối cho Mức Nâng cao */}
            <path
              d={`M ${-22 * dir} -38 Q ${20 * dir} -74 ${56 * dir} -31 Z`}
              fill={fish.finColor}
              stroke={fish.strokeColor}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path
              d={`M ${24 * dir} 37 Q ${44 * dir} 64 ${60 * dir} 30 Z`}
              fill={fish.finColor}
              stroke={fish.strokeColor}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path
              d={`M ${82 * dir} 0 L ${128 * dir} -34 L ${110 * dir} 0 L ${128 * dir} 34 Z`}
              fill={fish.finColor}
              stroke={fish.strokeColor}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d={`M ${-106 * dir} 4 C ${-98 * dir} -38 ${-46 * dir} -50 ${14 * dir} -48 C ${58 * dir} -46 ${90 * dir} -23 ${90 * dir} 0 C ${90 * dir} 23 ${58 * dir} 46 ${14 * dir} 48 C ${-46 * dir} 50 ${-98 * dir} 38 ${-106 * dir} 4 Z`}
              fill={`url(#fishGrad-${uid}-${fish.id})`}
              stroke={fish.strokeColor}
              strokeWidth={isInteractive ? '3.6' : '3.2'}
            />
          </>
        ) : (
          <>
            {/* Vây lưng nhọn nhẹ & đuôi chẻ đôi kiểu cá xanh lá SGK (số 8, 2) */}
            <path
              d={`M ${-18 * dir} -34 Q ${18 * dir} -68 ${48 * dir} -28 Z`}
              fill={fish.finColor}
              stroke={fish.strokeColor}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path
              d={`M ${20 * dir} 33 Q ${38 * dir} 58 ${52 * dir} 27 Z`}
              fill={fish.finColor}
              stroke={fish.strokeColor}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path
              d={`M ${74 * dir} 0 L ${118 * dir} -32 L ${102 * dir} 0 L ${118 * dir} 32 Z`}
              fill={fish.finColor}
              stroke={fish.strokeColor}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d={`M ${-94 * dir} 4 C ${-88 * dir} -34 ${-40 * dir} -46 ${12 * dir} -44 C ${52 * dir} -42 ${82 * dir} -21 ${82 * dir} 0 C ${82 * dir} 21 ${52 * dir} 42 ${12 * dir} 44 C ${-40 * dir} 46 ${-88 * dir} 34 ${-94 * dir} 4 Z`}
              fill={`url(#fishGrad-${uid}-${fish.id})`}
              stroke={fish.strokeColor}
              strokeWidth={isInteractive ? '3.6' : '3.2'}
            />
          </>
        ))}

      {/* Ánh sáng bóng 3D phần trên lưng cá */}
      <ellipse
        cx={0}
        cy={hasExpression ? -29 : -24}
        rx={hasExpression ? 50 : 44}
        ry="11"
        fill="#FFFFFF"
        opacity="0.26"
      />

      {/* Mắt tròn sáng & miệng cười dễ thương ở sát phần đầu cá (cách xa khung giữa) */}
      <g>
        <circle
          cx={eyeX}
          cy="-9"
          r={hasExpression ? 10 : 10.5}
          fill="#FFFFFF"
          stroke={fish.strokeColor}
          strokeWidth="2.2"
        />
        <circle cx={pupilX} cy="-9" r="5.3" fill="#0F172A" />
        <circle cx={sparkleX} cy="-11" r="2.1" fill="#FFFFFF" />
        <ellipse cx={cheekX} cy="6" rx="5.5" ry="3.2" fill="#FDA4AF" opacity="0.68" />
        <path
          d={
            hasExpression
              ? `M ${-95 * dir} 11 Q ${-84 * dir} 19 ${-74 * dir} 14`
              : `M ${-84 * dir} 11 Q ${-74 * dir} 19 ${-65 * dir} 14`
          }
          fill="none"
          stroke={fish.strokeColor}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </g>

      {/* Vây mang nhỏ ở phía dưới đầu (không chạm khung số/phép tính) */}
      <path
        d={
          hasExpression
            ? `M ${-54 * dir} 26 Q ${-42 * dir} 41 ${-30 * dir} 30 Q ${-42 * dir} 21 ${-54 * dir} 26 Z`
            : `M ${-36 * dir} 18 Q ${-22 * dir} 34 ${-10 * dir} 22 Q ${-22 * dir} 14 ${-36 * dir} 18 Z`
        }
        fill={fish.finColor}
        fillOpacity="0.88"
        stroke={fish.strokeColor}
        strokeWidth="2"
      />

      {/* Nền trắng sáng chính giữa thân cá chứa số hoặc phép tính thật lớn & sắc nét */}
      {hasExpression ? (
        <rect
          x={badgeX - capsuleWidth / 2}
          y={1 - capsuleHeight / 2}
          width={capsuleWidth}
          height={capsuleHeight}
          rx={capsuleHeight / 2}
          fill="#FFFFFF"
          fillOpacity="0.96"
          stroke={fish.strokeColor}
          strokeWidth="2.6"
          strokeOpacity="0.52"
        />
      ) : (
        <circle
          cx={badgeX}
          cy="1"
          r={badgeR}
          fill="#FFFFFF"
          stroke={fish.strokeColor}
          strokeWidth="2.5"
          strokeOpacity="0.45"
        />
      )}

      <text
        x={badgeX}
        y="1"
        textAnchor="middle"
        dominantBaseline="central"
        fill="#0F172A"
        fontFamily="Nunito, sans-serif"
        fontWeight="900"
        fontSize={fontSize}
        letterSpacing={hasExpression ? '-0.6' : '-1'}
      >
        {displayLabel}
      </text>
    </g>
  );
}

/**
 * HỒ CÁ KÌ DIỆU (Bàn chơi chính rộng 65–75% màn hình):
 * - Nền nước xanh trong mát mắt, tia nắng nhẹ, gợn sóng, rong biển góc dưới & bong bóng nước.
 * - Chính xác 11 con cá (0 đến 10) giữ cố định vị trí; cá đã câu biến mất khỏi hồ.
 * - Hiệu ứng lưỡi câu thả xuống kéo cá lên khi học sinh hoặc TOBI câu đúng.
 */
export function WonderPondBoardSvg({
  fishes = SGK_POND_FISH,
  caughtIds,
  canSelectFish,
  wrongFishId,
  catchingFish,
  registerFishRef,
  onSelectFish,
}: {
  fishes?: readonly PondFishSpec[];
  caughtIds: readonly string[];
  canSelectFish: boolean;
  wrongFishId: string | null;
  catchingFish: PondFishSpec | null;
  registerFishRef: (id: string, el: SVGGElement | null) => void;
  onSelectFish: (fish: PondFishSpec) => void;
}) {
  const uid = useId().replace(/:/g, '');
  const caughtSet = new Set(caughtIds);
  const isExpressionPond = fishes.some((f) => Boolean(f.expression));

  return (
    <svg
      viewBox={`0 0 ${POND_VIEWBOX.width} ${POND_VIEWBOX.height}`}
      preserveAspectRatio="xMidYMid meet"
      className="w-full h-full max-w-full max-h-full select-none block"
      role="img"
      aria-label={
        isExpressionPond
          ? 'Hồ cá kì diệu với 11 chú cá ghi các phép tính cộng trừ trong phạm vi 10'
          : 'Hồ cá kì diệu với 11 chú cá ghi các số từ 0 đến 10'
      }
    >
      <defs>
        <linearGradient id={`pondWaterGrad-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#E0F7FA" />
          <stop offset="32%" stopColor="#BAE6FD" />
          <stop offset="72%" stopColor="#7DD3FC" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>

        <radialGradient id={`pondSunGlow-${uid}`} cx="50%" cy="14%" r="72%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
          <stop offset="55%" stopColor="#E0F2FE" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#0284C7" stopOpacity="0" />
        </radialGradient>

        {fishes.map((fish) => (
          <linearGradient
            key={fish.id}
            id={`fishGrad-${uid}-${fish.id}`}
            x1="0%"
            y1="0%"
            x2="0%"
            y2="100%"
          >
            <stop offset="0%" stopColor={fish.bodyLight} />
            <stop offset="48%" stopColor={fish.bodyMain} />
            <stop offset="100%" stopColor={fish.bodyDark} />
          </linearGradient>
        ))}
      </defs>

      {/* Nền nước hồ xanh trong */}
      <rect
        x="4"
        y="4"
        width="992"
        height="652"
        rx="30"
        fill={`url(#pondWaterGrad-${uid})`}
        stroke="#0284C7"
        strokeOpacity="0.35"
        strokeWidth="4"
      />
      <rect
        x="4"
        y="4"
        width="992"
        height="652"
        rx="30"
        fill={`url(#pondSunGlow-${uid})`}
      />

      {/* Ánh sáng gợn sóng nhẹ nhàng dưới mặt nước */}
      <g opacity="0.28" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round">
        <path d="M90 54 Q170 40 250 54 T410 54" />
        <path d="M590 48 Q670 34 750 48 T910 48" />
        <path d="M290 198 Q360 186 430 198" />
        <path d="M580 352 Q660 340 740 352" />
        <path d="M120 538 Q190 526 260 538" />
      </g>

      {/* Đáy cát mềm mại dưới cùng hồ */}
      <path
        d="M8 618 Q260 595 500 618 Q750 640 992 612 L992 648 Q992 652 986 652 L14 652 Q8 652 8 648 Z"
        fill="#BAE6FD"
        opacity="0.45"
      />

      {/* Rong biển trang trí nhẹ ở hai góc dưới cùng (giữ cách xa toàn bộ 11 con cá) */}
      <g opacity="0.65">
        {/* Góc dưới trái */}
        <path
          d="M36 652 Q24 606 42 564 Q54 604 48 652 Z"
          fill="#10B981"
          stroke="#047857"
          strokeWidth="2"
        />
        <path
          d="M58 652 Q72 612 60 578 Q48 614 52 652 Z"
          fill="#34D399"
          stroke="#059669"
          strokeWidth="2"
        />
        <ellipse cx="48" cy="648" rx="22" ry="7" fill="#64748B" opacity="0.45" />

        {/* Góc dưới phải */}
        <path
          d="M948 652 Q934 608 950 568 Q964 608 958 652 Z"
          fill="#10B981"
          stroke="#047857"
          strokeWidth="2"
        />
        <path
          d="M926 652 Q914 618 926 588 Q938 618 934 652 Z"
          fill="#34D399"
          stroke="#059669"
          strokeWidth="2"
        />
        <ellipse cx="944" cy="648" rx="22" ry="7" fill="#64748B" opacity="0.45" />
      </g>

      {/* Bong bóng nước nhỏ trong suốt ở các khoảng nước trống */}
      <g className="animate-pond-bubble" fill="#FFFFFF" fillOpacity="0.48" stroke="#FFFFFF" strokeWidth="1.5">
        <circle cx="64" cy="186" r="7" />
        <circle cx="52" cy="154" r="4.5" />
        <circle cx="348" cy="176" r="6" />
        <circle cx="654" cy="178" r="7.5" />
        <circle cx="668" cy="152" r="4.5" />
        <circle cx="944" cy="348" r="6.5" />
        <circle cx="956" cy="316" r="4" />
        <circle cx="344" cy="348" r="5.5" />
        <circle cx="658" cy="492" r="6" />
      </g>

      {/* 11 CHÚ CÁ CHÍNH XÁC THEO SGK / NÂNG CAO (giữ nguyên vị trí cố định; cá đã câu ẩn khỏi hồ) */}
      {fishes.map((fish, idx) => {
        if (caughtSet.has(fish.id)) return null;
        const isCatchingThis = catchingFish?.id === fish.id;
        const isWrongThis = wrongFishId === fish.id;

        return (
          <g
            key={fish.id}
            ref={(el) => registerFishRef(fish.id, el)}
            transform={`translate(${fish.x}, ${fish.y})`}
            role="button"
            tabIndex={canSelectFish ? 0 : -1}
            aria-label={
              fish.expression
                ? `${fish.colorName} mang phép tính ${fish.expression}`
                : `${fish.colorName} mang số ${fish.value}`
            }
            aria-disabled={!canSelectFish}
            onClick={() => {
              if (canSelectFish) onSelectFish(fish);
            }}
            onKeyDown={(e) => {
              if (canSelectFish && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                onSelectFish(fish);
              }
            }}
            className={`outline-none focus-visible:opacity-90 ${
              canSelectFish
                ? 'cursor-pointer transition-transform duration-150 hover:scale-[1.06] active:scale-[0.97]'
                : 'cursor-default'
            }`}
          >
            <g
              className="animate-fish-sway"
              style={{ animationDelay: `${(idx % 4) * 0.45}s` }}
            >
              <CartoonPondFishArtwork
                fish={fish}
                uid={uid}
                isInteractive={canSelectFish}
                isShaking={isWrongThis}
                isCatchGlowing={isCatchingThis}
              />
            </g>
          </g>
        );
      })}

      {/* Dây câu & lưỡi câu thả xuống kéo cá lên khi câu đúng */}
      {catchingFish && (
        <g className="pointer-events-none animate-hook-drop-catch">
          {/* Dây câu thả từ mép trên hồ xuống chính giữa chú cá */}
          <line
            x1={catchingFish.x}
            y1="0"
            x2={catchingFish.x}
            y2={Math.max(44, catchingFish.y - 38)}
            stroke="#0F172A"
            strokeWidth="3"
            strokeDasharray="6 3"
          />
          <circle
            cx={catchingFish.x}
            cy={Math.max(38, catchingFish.y - 42)}
            r="6"
            fill="#FACC15"
            stroke="#B45309"
            strokeWidth="2"
          />
          {/* Lưỡi câu vàng ánh kim */}
          <path
            d={`M ${catchingFish.x} ${catchingFish.y - 38} V ${catchingFish.y - 16} C ${catchingFish.x} ${catchingFish.y - 2} ${catchingFish.x + 16} ${catchingFish.y - 2} ${catchingFish.x + 16} ${catchingFish.y - 16}`}
            fill="none"
            stroke="#F59E0B"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
        </g>
      )}
    </svg>
  );
}

/**
 * HIỆU ỨNG CON CÁ BAY MƯỢT MÀ TỪ HỒ VÀO ĐÚNG GIỎ CỦA NGƯỜI CHƠI
 */
export function FlyingPondFishOverlay({ flyingFish }: { flyingFish: FlyingPondFishState }) {
  const uid = useId().replace(/:/g, '');
  const { fish } = flyingFish;

  return (
    <div
      className="pointer-events-none fixed z-[70] animate-toy-fly-to-basket"
      style={
        {
          left: `${flyingFish.fromX}px`,
          top: `${flyingFish.fromY}px`,
          width: `${Math.max(76, flyingFish.fromWidth)}px`,
          height: `${Math.max(52, flyingFish.fromHeight)}px`,
          '--fly-dx': `${flyingFish.deltaX}px`,
          '--fly-dy': `${flyingFish.deltaY}px`,
        } as React.CSSProperties
      }
      aria-hidden="true"
    >
      <svg viewBox="-138 -84 276 168" className="w-full h-full overflow-visible drop-shadow-lg">
        <defs>
          <linearGradient
            id={`fishGrad-${uid}-${fish.id}`}
            x1="0%"
            y1="0%"
            x2="0%"
            y2="100%"
          >
            <stop offset="0%" stopColor={fish.bodyLight} />
            <stop offset="48%" stopColor={fish.bodyMain} />
            <stop offset="100%" stopColor={fish.bodyDark} />
          </linearGradient>
        </defs>
        <CartoonPondFishArtwork
          fish={fish}
          uid={uid}
          isCatchGlowing
          showShadow={false}
        />
      </svg>
    </div>
  );
}
