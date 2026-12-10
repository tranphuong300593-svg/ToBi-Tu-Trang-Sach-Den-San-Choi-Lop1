/**
 * Bộ đồ họa SVG cho trò chơi 01 – NHẶT TRỨNG (Nông trại trứng sắc màu).
 * - Trứng nhiều màu sắc và họa tiết dễ thương (tuyệt đối không ghi số và không gợi ý đáp án bằng màu).
 * - Giỏ mây đựng trứng hiển thị trực quan số quả trứng đã nhặt (0/6 -> 6/6).
 * - Xúc xắc 3D (1 xúc xắc ở mức Cơ bản; 2 xúc xắc xanh dương & cam có dấu + ở mức Nâng cao).
 * - Biểu tượng học sinh, Đội Gà Con và Đội Thỏ Trắng bằng SVG sạch đẹp, không dùng emoji.
 */

export const EGG_PALETTES = [
  { base: '#F472B6', light: '#FBCFE8', accent: '#FFFFFF', stroke: '#DB2777', pattern: 'dots' },
  { base: '#38BDF8', light: '#BAE6FD', accent: '#FEF08A', stroke: '#0284C7', pattern: 'zigzag' },
  { base: '#FBBF24', light: '#FEF08A', accent: '#FFFFFF', stroke: '#D97706', pattern: 'stripes' },
  { base: '#A78BFA', light: '#DDD6FE', accent: '#FEF9C3', stroke: '#7C3AED', pattern: 'dots' },
  { base: '#34D399', light: '#A7F3D0', accent: '#FFFFFF', stroke: '#059669', pattern: 'zigzag' },
  { base: '#FB923C', light: '#FED7AA', accent: '#FFFBEB', stroke: '#EA580C', pattern: 'stripes' },
] as const;

export function EggSvgGlyph({
  patternIndex = 0,
  x = 0,
  y = 0,
  scale = 1,
}: {
  patternIndex?: number;
  x?: number;
  y?: number;
  scale?: number;
}) {
  const palette = EGG_PALETTES[Math.abs(patternIndex) % EGG_PALETTES.length];
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* Bóng mềm dưới trứng */}
      <ellipse cx="0" cy="18" rx="13" ry="4" fill="#0F172A" fillOpacity="0.14" />
      {/* Thân quả trứng */}
      <path
        d="M0 -19 C11 -19, 16 -4, 15 7 C14 15, 8 19, 0 19 C-8 19, -14 15, -15 7 C-16 -4, -11 -19, 0 -19 Z"
        fill={palette.base}
        stroke={palette.stroke}
        strokeWidth="2.2"
      />
      {/* Họa tiết trang trí (không gợi ý đáp án) */}
      {palette.pattern === 'dots' && (
        <>
          <circle cx="-6" cy="-4" r="3" fill={palette.accent} fillOpacity="0.9" />
          <circle cx="6" cy="0" r="3.2" fill={palette.accent} fillOpacity="0.9" />
          <circle cx="-3" cy="9" r="2.8" fill={palette.light} />
          <circle cx="5" cy="-10" r="2.2" fill={palette.light} />
        </>
      )}
      {palette.pattern === 'zigzag' && (
        <path
          d="M-12 2 L-6 -4 L0 2 L6 -4 L12 2"
          stroke={palette.accent}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      )}
      {palette.pattern === 'stripes' && (
        <>
          <path d="M-12 -3 Q0 -7 12 -3" stroke={palette.accent} strokeWidth="3" strokeLinecap="round" fill="none" />
          <path d="M-13 6 Q0 2 13 6" stroke={palette.light} strokeWidth="3.2" strokeLinecap="round" fill="none" />
        </>
      )}
      {/* Ánh sáng bóng nhẹ */}
      <ellipse
        cx="-5.5"
        cy="-9"
        rx="2.6"
        ry="5.2"
        transform="rotate(-18 -5.5 -9)"
        fill="#FFFFFF"
        fillOpacity="0.55"
      />
    </g>
  );
}

/**
 * Giỏ mây đựng trứng hiển thị trực quan từ 0 đến 6 quả trứng đã nhặt.
 */
export function WickerEggBasket({
  collectedPatterns,
  accentColor = '#D97706',
  className = 'w-24 h-14 sm:w-28 sm:h-16 shrink-0',
}: {
  collectedPatterns: number[];
  accentColor?: string;
  className?: string;
}) {
  const eggCoords = [
    { x: 34, y: 36 },
    { x: 54, y: 34 },
    { x: 74, y: 35 },
    { x: 94, y: 36 },
    { x: 45, y: 26 },
    { x: 82, y: 26 },
  ];

  return (
    <svg
      viewBox="0 0 128 74"
      preserveAspectRatio="xMidYMid meet"
      className={className}
      aria-label={`Giỏ đựng ${collectedPatterns.length} quả trứng`}
    >
      {/* Quai giỏ mây */}
      <path
        d="M24 38 C28 6, 100 6, 104 38"
        stroke="#B45309"
        strokeWidth="5.5"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M24 38 C28 10, 100 10, 104 38"
        stroke="#F59E0B"
        strokeWidth="2.2"
        strokeDasharray="6 4"
        fill="none"
      />

      {/* Lòng giỏ */}
      <ellipse cx="64" cy="40" rx="44" ry="11" fill="#78350F" />

      {/* Các quả trứng đã nhặt nằm gọn trong giỏ */}
      {collectedPatterns.slice(0, 6).map((pat, idx) => {
        const pos = eggCoords[idx];
        return (
          <EggSvgGlyph
            key={idx}
            patternIndex={pat}
            x={pos.x}
            y={pos.y}
            scale={0.56}
          />
        );
      })}

      {/* Thân giỏ mây đan */}
      <path
        d="M18 39 H110 L98 66 C96 70, 92 71, 87 71 H41 C36 71, 32 70, 30 66 Z"
        fill="#E59A38"
        stroke="#92400E"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Nan mây ngang & chéo */}
      <path d="M23 50 H105 M28 60 H100" stroke="#B45309" strokeWidth="2.4" />
      <path
        d="M42 40 L46 70 M64 40 V70 M86 40 L82 70"
        stroke="#B45309"
        strokeWidth="2.2"
      />
      {/* Vành giỏ màu điểm nhấn */}
      <rect x="14" y="34" width="100" height="9" rx="4.5" fill={accentColor} stroke="#92400E" strokeWidth="2.2" />
    </svg>
  );
}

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
 * Xúc xắc 3D sắc nét, không ghi chữ số bên cạnh để học sinh lớp 1 tự đếm chấm.
 */
export function DiceFace3D({
  value,
  variant = 'classic',
  rolling = false,
  landed = false,
  motionStage = 'idle',
  className = 'w-16 h-16 sm:w-20 sm:h-20',
}: {
  value: number;
  variant?: 'classic' | 'blue' | 'orange';
  rolling?: boolean;
  landed?: boolean;
  motionStage?: 'idle' | 'rolling_slow' | 'decelerating_slow' | 'holding';
  className?: string;
}) {
  const styles =
    variant === 'blue'
      ? {
          outer: '#0369A1',
          face: '#BAE6FD',
          border: '#0284C7',
          pip: '#0C4A6E',
          accentPip: '#0C4A6E',
        }
      : variant === 'orange'
        ? {
            outer: '#D97706',
            face: '#FEF3C7',
            border: '#EA580C',
            pip: '#9A3412',
            accentPip: '#9A3412',
          }
        : {
            outer: '#CBD5E1',
            face: '#FFFFFF',
            border: '#0284C7',
            pip: '#0F172A',
            accentPip: '#DC2626',
          };

  const pips = DIE_PIPS[value] ?? DIE_PIPS[1];

  const animClass =
    motionStage === 'rolling_slow'
      ? 'animate-dice-roll-slow'
      : motionStage === 'decelerating_slow'
        ? 'animate-dice-decelerate-1s'
        : motionStage === 'holding'
          ? 'animate-dice-hold-highlight'
          : rolling
            ? 'animate-dice-tumble'
            : landed
              ? 'animate-dice-land'
              : '';

  return (
    <div
      className={`relative shrink-0 select-none ${className}`}
      role="img"
      aria-label={`Mặt xúc xắc có ${value} chấm`}
    >
      <svg
        viewBox="0 0 112 112"
        preserveAspectRatio="xMidYMid meet"
        className={`w-full h-full drop-shadow-md will-change-transform ${animClass}`}
      >
        {motionStage === 'holding' && (
          <rect
            x="2"
            y="1"
            width="108"
            height="110"
            rx="26"
            fill="none"
            stroke="#EA580C"
            strokeWidth="4.4"
            opacity="0.72"
          />
        )}
        {/* Cạnh nổi 3D phía dưới */}
        <rect x="8" y="14" width="96" height="94" rx="22" fill={styles.outer} />
        {/* Mặt trên xúc xắc */}
        <rect
          x="8"
          y="6"
          width="96"
          height="94"
          rx="22"
          fill={styles.face}
          stroke={styles.border}
          strokeWidth="4.8"
        />
        {/* Ánh sáng mép trên */}
        <path d="M26 14 H86" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeOpacity="0.85" />
        {/* Các chấm tròn lớn, rõ nét */}
        {pips.map(([cx, cy], idx) => (
          <circle
            key={idx}
            cx={cx + 6}
            cy={cy + 3}
            r="9.8"
            fill={value === 1 || value === 4 ? styles.accentPip : styles.pip}
          />
        ))}
      </svg>
    </div>
  );
}

/** Biểu tượng học sinh lớp 1 thân thiện (SVG) */
export function StudentAvatarSvg({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="30" fill="#E0F2FE" stroke="#38BDF8" strokeWidth="2.5" />
      <path d="M16 54 C18 42, 46 42, 48 54" fill="#0284C7" />
      <circle cx="32" cy="27" r="13" fill="#FDE6C4" />
      <path d="M19 25 C20 13, 44 13, 45 25 C41 20, 23 20, 19 25 Z" fill="#1E293B" />
      <circle cx="27" cy="27" r="2" fill="#0F172A" />
      <circle cx="37" cy="27" r="2" fill="#0F172A" />
      <path d="M28 33 Q32 37 36 33" stroke="#EA580C" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      <circle cx="23" cy="30.5" r="2.2" fill="#FB7185" fillOpacity="0.4" />
      <circle cx="41" cy="30.5" r="2.2" fill="#FB7185" fillOpacity="0.4" />
    </svg>
  );
}

/** Biểu tượng Đội Gà Con (màu vàng cam, SVG) */
export function ChickTeamSvg({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="30" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2.5" />
      <path d="M29 13 C30 9, 34 9, 35 13 C37 10, 40 12, 37 16 H27 C24 12, 27 10, 29 13 Z" fill="#EF4444" />
      <circle cx="32" cy="35" r="16" fill="#FACC15" stroke="#CA8A04" strokeWidth="2" />
      <ellipse cx="17" cy="37" rx="5" ry="7" fill="#F59E0B" transform="rotate(-18 17 37)" />
      <ellipse cx="47" cy="37" rx="5" ry="7" fill="#F59E0B" transform="rotate(18 47 37)" />
      <circle cx="26.5" cy="32" r="2.4" fill="#0F172A" />
      <circle cx="37.5" cy="32" r="2.4" fill="#0F172A" />
      <polygon points="29,37 35,37 32,42" fill="#EA580C" />
    </svg>
  );
}

/** Biểu tượng Đội Thỏ Trắng (màu xanh dương, SVG) */
export function BunnyTeamSvg({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="30" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2.5" />
      <ellipse cx="24" cy="18" rx="5" ry="12" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2" />
      <ellipse cx="24" cy="18" rx="2.3" ry="7.5" fill="#FBCFE8" />
      <ellipse cx="40" cy="18" rx="5" ry="12" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2" />
      <ellipse cx="40" cy="18" rx="2.3" ry="7.5" fill="#FBCFE8" />
      <circle cx="32" cy="38" r="15" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2" />
      <circle cx="26.5" cy="36" r="2.3" fill="#0F172A" />
      <circle cx="37.5" cy="36" r="2.3" fill="#0F172A" />
      <ellipse cx="32" cy="40.5" rx="2.6" ry="1.8" fill="#F472B6" />
      <path d="M29 44 Q32 46.5 35 44" stroke="#0369A1" strokeWidth="1.8" strokeLinecap="round" fill="none" />
    </svg>
  );
}
