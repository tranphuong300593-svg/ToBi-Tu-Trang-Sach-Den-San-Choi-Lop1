import { useId, useMemo } from 'react';
import { AnalogClockFaceGroup } from './AnalogClockSvg';
import {
  BEE_BOARD_VIEWBOX,
  buildGardenPathD,
  getBoardCell,
  SGK_BEE_BOARD_CELLS,
} from './beeBoardData';
import type { BeeDiceMotion, BeePlayerSide } from './types';

const PIP_COORDS: Record<number, Array<[number, number]>> = {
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
 * Xúc xắc 3D truyền thống 6 mặt (1 đến 6 chấm tròn đậm) bám sát hình ảnh SGK.
 * Hỗ trợ đầy đủ 4 trạng thái chuyển động chậm rãi: idle -> rolling (3s) -> decelerating (1s) -> holding (3s+).
 */
export function ClassicPipDice3D({
  value,
  motion = 'idle',
  justLanded = false,
  className = 'w-16 h-16',
}: {
  value: number;
  motion?: BeeDiceMotion;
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
      aria-label={`Xúc xắc hiển thị ${safeVal} chấm`}
    >
      {motion === 'holding' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-1.5 rounded-2xl bg-amber-300/45 blur-sm"
        />
      )}
      <svg
        viewBox="0 0 112 112"
        preserveAspectRatio="xMidYMid meet"
        className={`relative w-full h-full drop-shadow-md will-change-transform ${animClass}`}
      >
        <defs>
          <linearGradient id={`whiteDieTop-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="65%" stopColor="#F8FAFC" />
            <stop offset="100%" stopColor="#E2E8F0" />
          </linearGradient>
          <linearGradient id={`whiteDieSide-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#CBD5E1" />
            <stop offset="100%" stopColor="#94A3B8" />
          </linearGradient>
        </defs>

        {/* Đế nổi 3D */}
        <rect
          x="8"
          y="14"
          width="96"
          height="92"
          rx="22"
          fill={`url(#whiteDieSide-${uid})`}
          stroke="#64748B"
          strokeWidth="2.5"
        />
        {/* Mặt trên xúc xắc trắng ngà sáng rõ */}
        <rect
          x="8"
          y="6"
          width="96"
          height="92"
          rx="22"
          fill={`url(#whiteDieTop-${uid})`}
          stroke={motion === 'holding' ? '#F59E0B' : '#94A3B8'}
          strokeWidth={motion === 'holding' ? '4.2' : '3'}
        />
        {/* Vệt sáng đỉnh */}
        <rect
          x="18"
          y="11"
          width="76"
          height="16"
          rx="8"
          fill="#FFFFFF"
          fillOpacity="0.85"
        />

        {/* Các chấm tròn đậm rõ nét để học sinh lớp 1 đếm dễ dàng */}
        {pips.map(([cx, cy], idx) => (
          <g key={idx}>
            <circle cx={cx + 6} cy={cy + 3.4} r="10.2" fill="#0F172A" />
            <circle cx={cx + 3.6} cy={cy + 0.8} r="2.5" fill="#475569" fillOpacity="0.7" />
          </g>
        ))}
      </svg>
    </div>
  );
}

/**
 * Nhóm phần tử SVG thuần của chú ong hoạt hình (tọa độ 0..88 x 0..76).
 * - Mức cơ bản (palette = 'basic'): giữ nguyên hoàn toàn thiết kế ban đầu.
 * - Mức nâng cao (palette = 'advanced'):
 *   + variant === 'left' (ONG VÀNG CAM): toàn thân vàng cam tươi, sọc nâu đậm, viền nhận diện cam + nhãn nhỏ.
 *   + variant === 'right' (ONG XANH DƯƠNG): toàn thân xanh dương tươi, sọc xanh dương đậm, viền nhận diện xanh dương + nhãn nhỏ.
 */
export function BeePawnGroup({
  variant,
  happy = false,
  flying = false,
  palette = 'basic',
  badgeLabel,
  uidPrefix,
}: {
  variant: BeePlayerSide;
  happy?: boolean;
  flying?: boolean;
  palette?: 'basic' | 'advanced';
  badgeLabel?: string;
  uidPrefix?: string;
}) {
  const autoUid = useId().replace(/:/g, '');
  const uid = uidPrefix ?? autoUid;
  const isOrange = variant === 'left';
  const isFullBlue = palette === 'advanced' && !isOrange;
  const isAdvancedOrange = palette === 'advanced' && isOrange;

  const bodyStop0 = isFullBlue ? '#BAE6FD' : isOrange ? '#FDE047' : '#FEF08A';
  const bodyStop1 = isFullBlue ? '#38BDF8' : isOrange ? '#FB923C' : '#FACC15';
  const bodyStop2 = isFullBlue ? '#0284C7' : isOrange ? '#EA580C' : '#EAB308';
  const bodyStroke = isFullBlue ? '#0369A1' : isOrange ? '#C2410C' : '#854D0E';
  const stripeColor = isFullBlue ? '#1E3A8A' : isOrange ? '#7C2D12' : '#1E3A8A';
  const headFill = isFullBlue ? '#7DD3FC' : isOrange ? '#FDBA74' : '#FEF08A';
  const headStroke = isFullBlue ? '#0369A1' : isOrange ? '#C2410C' : '#854D0E';
  const outlineAccent = isFullBlue ? '#0284C7' : '#EA580C';

  return (
    <g>
      <defs>
        <linearGradient id={`beeBody-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={bodyStop0} />
          <stop offset="55%" stopColor={bodyStop1} />
          <stop offset="100%" stopColor={bodyStop2} />
        </linearGradient>
        <linearGradient id={`beeWing-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
          <stop offset="100%" stopColor="#E0F2FE" stopOpacity="0.9" />
        </linearGradient>
      </defs>

      {/* Viền vòng tròn nhận diện sắc nét riêng cho Mức Nâng cao (cam vs xanh dương) */}
      {(isAdvancedOrange || isFullBlue) && (
        <ellipse
          cx="46"
          cy="43"
          rx="39"
          ry="31"
          fill={isFullBlue ? '#EFF6FF' : '#FFF7ED'}
          fillOpacity="0.82"
          stroke={outlineAccent}
          strokeWidth="3.4"
        />
      )}

      {/* Cánh sau vỗ nhẹ chỉ khi đang bay hoặc ăn mừng */}
      <g
        className={happy ? 'animate-bee-wing-fast' : flying ? 'animate-bee-wing' : undefined}
        style={{ transformOrigin: '42px 30px' }}
      >
        <ellipse
          cx="34"
          cy="18"
          rx="14"
          ry="9.5"
          transform="rotate(-24 34 18)"
          fill={`url(#beeWing-${uid})`}
          stroke={isFullBlue ? '#0369A1' : '#0284C7'}
          strokeWidth="1.6"
        />
      </g>

      {/* Ngòi đuôi nhỏ */}
      <path d="M13 44 L5 46 L14 49 Z" fill={isFullBlue ? '#1E3A8A' : '#78350F'} />

      {/* Thân ong bo tròn */}
      <ellipse
        cx="40"
        cy="45"
        rx="25"
        ry="18.5"
        fill={`url(#beeBody-${uid})`}
        stroke={bodyStroke}
        strokeWidth="2.6"
      />

      {/* Sọc ngang thân ong đậm rõ nét */}
      <path
        d="M27 29 C23 39, 23 51, 27 61"
        stroke={stripeColor}
        strokeWidth="5.6"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M39 27 C36 39, 36 52, 39 63"
        stroke={stripeColor}
        strokeWidth="5.8"
        strokeLinecap="round"
        fill="none"
      />

      {/* Cánh trước vỗ nhẹ chỉ khi đang bay hoặc ăn mừng */}
      <g
        className={happy ? 'animate-bee-wing-fast' : flying ? 'animate-bee-wing' : undefined}
        style={{ transformOrigin: '44px 32px' }}
      >
        <ellipse
          cx="48"
          cy="21"
          rx="13.5"
          ry="9"
          transform="rotate(14 48 21)"
          fill={`url(#beeWing-${uid})`}
          stroke={isFullBlue ? '#0369A1' : '#0284C7'}
          strokeWidth="1.7"
        />
      </g>

      {/* Phụ kiện khăn/vòng cổ xanh dương cho chú ong đội phải ở mức cơ bản */}
      {!isOrange && !isFullBlue && (
        <g>
          <path
            d="M52 33 C50 42, 50 51, 52 59"
            stroke="#0284C7"
            strokeWidth="5.5"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="53" cy="56" r="4.2" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.4" />
        </g>
      )}

      {/* Đầu ong dễ thương đồng bộ toàn thân */}
      <circle
        cx="63"
        cy="42"
        r="14.5"
        fill={headFill}
        stroke={headStroke}
        strokeWidth="2.4"
      />

      {/* Băng đô xanh dương cho ong đội phải */}
      {!isOrange && (
        <path
          d="M51 34 C56 26, 70 26, 75 34 C70 31, 56 31, 51 34 Z"
          fill={isFullBlue ? '#1D4ED8' : '#0284C7'}
          stroke={isFullBlue ? '#1E3A8A' : '#0369A1'}
          strokeWidth="1.2"
        />
      )}

      {/* Hai râu cong đáng yêu */}
      <path
        d="M62 28 C61 20, 56 17, 53 19"
        stroke={isFullBlue ? '#1E3A8A' : '#78350F'}
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="53" cy="19" r="2.4" fill={isFullBlue ? '#2563EB' : isOrange ? '#EA580C' : '#0284C7'} />
      <path
        d="M68 29 C71 20, 76 18, 79 21"
        stroke={isFullBlue ? '#1E3A8A' : '#78350F'}
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="79" cy="21" r="2.4" fill={isFullBlue ? '#2563EB' : isOrange ? '#EA580C' : '#0284C7'} />

      {/* Mắt to sáng & má hồng */}
      <circle cx="61" cy="40" r="3.4" fill="#0F172A" />
      <circle cx="62" cy="39" r="1.2" fill="#FFFFFF" />
      <circle cx="71" cy="40" r="3.2" fill="#0F172A" />
      <circle cx="72" cy="39" r="1.1" fill="#FFFFFF" />
      <ellipse cx="56.5" cy="45.5" rx="3" ry="1.8" fill="#FB7185" fillOpacity="0.68" />
      <ellipse cx="73.5" cy="45.5" rx="2.6" ry="1.6" fill="#FB7185" fillOpacity="0.68" />
      {/* Nụ cười tươi */}
      <path
        d="M62 47 Q66 51 70 47"
        stroke={isFullBlue ? '#1E3A8A' : '#78350F'}
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />

      {/* Nhãn nhận diện nhỏ sắc nét cho Mức Nâng cao (giúp phân biệt tức thì trên cả điện thoại) */}
      {badgeLabel && (
        <g transform="translate(46, 73)">
          <rect
            x="-22"
            y="-9"
            width="44"
            height="17"
            rx="8.5"
            fill={isFullBlue ? '#1D4ED8' : '#EA580C'}
            stroke="#FFFFFF"
            strokeWidth="1.8"
          />
          <text
            x="0"
            y="0"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#FFFFFF"
            fontSize="10"
            fontWeight="900"
            fontFamily="Nunito, ui-rounded, system-ui, sans-serif"
          >
            {badgeLabel}
          </text>
        </g>
      )}
    </g>
  );
}

/**
 * Chú ong hoạt hình đáng yêu dùng làm biểu tượng đại diện ở thanh trái/phải.
 */
export function BeePawnSvg({
  variant,
  happy = false,
  flying = false,
  palette = 'basic',
  badgeLabel,
  className = 'w-12 h-12',
}: {
  variant: BeePlayerSide;
  happy?: boolean;
  flying?: boolean;
  palette?: 'basic' | 'advanced';
  badgeLabel?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 88 84"
      preserveAspectRatio="xMidYMid meet"
      className={`select-none overflow-visible ${className}`}
      aria-hidden="true"
    >
      <BeePawnGroup
        variant={variant}
        happy={happy}
        flying={flying}
        palette={palette}
        badgeLabel={badgeLabel}
      />
    </svg>
  );
}

/** Tính vị trí SVG (x, y) cho từng quân ong để KHÔNG BAO GIỜ che kim hay chữ số đồng hồ */
function getBeePawnPosition(
  cellIndex: number,
  side: BeePlayerSide,
  sameCell: boolean
): { x: number; y: number } {
  const cell = getBoardCell(cellIndex);

  if (cell.kind === 'start') {
    return side === 'left'
      ? { x: cell.x - 56, y: cell.y - 10 }
      : { x: cell.x - 16, y: cell.y - 42 };
  }

  if (cell.kind === 'finish') {
    return side === 'left'
      ? { x: cell.x + 18, y: cell.y + 18 }
      : { x: cell.x - 14, y: cell.y + 22 };
  }

  const baseX = cell.x + cell.pawnAnchor.dx;
  const baseY = cell.y + cell.pawnAnchor.dy;

  if (!sameCell) {
    return { x: baseX, y: baseY };
  }

  // Khi hai chú ong đứng cùng một ô: bố trí lệch hai bên viền ngoài để nhìn rõ cả hai mà vẫn tránh mặt đồng hồ
  const offset = side === 'left' ? -24 : 24;
  return { x: baseX + offset, y: baseY + (side === 'left' ? -2 : 4) };
}

interface BeeGardenBoardSvgProps {
  leftPos: number;
  rightPos: number;
  activeTurn: BeePlayerSide;
  highlightedCellIndex: number | null;
  maskedCellIndex?: number | null;
  luckyBurstCellIndex: number | null;
  leftHappy: boolean;
  rightHappy: boolean;
  movingSide: BeePlayerSide | null;
  luckyFlyingSide: BeePlayerSide | null;
  beePalette?: 'basic' | 'advanced';
  leftBadgeLabel?: string;
  rightBadgeLabel?: string;
}

/**
 * Bàn chơi SVG toàn cảnh "KHU VƯỜN ONG MẬT KÌ DIỆU" (viewBox 960 x 600):
 * - Tự co giãn chuẩn tỉ lệ trên máy tính, máy tính bảng và điện thoại (không méo đồng hồ).
 * - Đủ 16 vị trí đúng thứ tự SGK: Xuất phát -> 12 ô đồng hồ SVG chuẩn xác -> 2 ô may mắn -> Tổ ong Đích.
 * - Cây cối & hoa trang trí bố trí hoàn toàn ở vùng cỏ trống, không bao giờ che mặt đồng hồ.
 */
export function BeeGardenBoardSvg({
  leftPos,
  rightPos,
  activeTurn,
  highlightedCellIndex,
  maskedCellIndex = null,
  luckyBurstCellIndex,
  leftHappy,
  rightHappy,
  movingSide,
  luckyFlyingSide,
  beePalette = 'basic',
  leftBadgeLabel,
  rightBadgeLabel,
}: BeeGardenBoardSvgProps) {
  const uid = useId().replace(/:/g, '');
  const pathD = useMemo(() => buildGardenPathD(SGK_BEE_BOARD_CELLS), []);

  const sameCell = leftPos === rightPos;
  const leftCoord = getBeePawnPosition(leftPos, 'left', sameCell);
  const rightCoord = getBeePawnPosition(rightPos, 'right', sameCell);

  // Tính các mũi tên chỉ hướng di chuyển ở giữa từng đoạn đường
  const directionArrows = useMemo(() => {
    const arrows: Array<{ x: number; y: number; angle: number; key: string }> = [];
    for (let i = 0; i < SGK_BEE_BOARD_CELLS.length - 1; i++) {
      const a = SGK_BEE_BOARD_CELLS[i];
      const b = SGK_BEE_BOARD_CELLS[i + 1];
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      arrows.push({ x: mx, y: my, angle, key: `arr-${i}` });
    }
    return arrows;
  }, []);

  return (
    <svg
      viewBox={`0 0 ${BEE_BOARD_VIEWBOX.width} ${BEE_BOARD_VIEWBOX.height}`}
      preserveAspectRatio="xMidYMid meet"
      className="w-full h-full select-none block"
      role="img"
      aria-label="Bàn chơi Khu vườn ong mật kì diệu gồm 16 vị trí từ Xuất phát đến Đích Tổ ong"
    >
      <defs>
        <linearGradient id={`meadowBg-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ECFCCB" />
          <stop offset="35%" stopColor="#DCFCE7" />
          <stop offset="100%" stopColor="#BBF7D0" />
        </linearGradient>
        <radialGradient id={`sunGlow-${uid}`} cx="88%" cy="8%" r="40%">
          <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#FEF08A" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`hiveGrad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="55%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id={`luckyBg-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ECFDF5" />
          <stop offset="100%" stopColor="#A7F3D0" />
        </linearGradient>
      </defs>

      {/* 1. NỀN BÃI CỎ XANH TƯƠI MÁT */}
      <rect x="0" y="0" width="960" height="600" rx="28" fill={`url(#meadowBg-${uid})`} />
      <rect x="0" y="0" width="960" height="600" rx="28" fill={`url(#sunGlow-${uid})`} />

      {/* Những đồi cỏ mềm mại phía xa */}
      <path
        d="M0 495 Q240 448 480 486 T960 470 L960 600 L0 600 Z"
        fill="#86EFAC"
        fillOpacity="0.48"
      />
      <path
        d="M0 545 Q300 508 620 550 T960 532 L960 600 L0 600 Z"
        fill="#4ADE80"
        fillOpacity="0.28"
      />

      {/* Bụi cỏ nhỏ và những bông hoa xinh xắn ở góc trống (tuyệt đối không chạm đồng hồ) */}
      <g opacity="0.92" aria-hidden="true">
        {/* Bụi cây góc dưới trái */}
        <ellipse cx="48" cy="566" rx="54" ry="26" fill="#4ADE80" fillOpacity="0.55" />
        <ellipse cx="96" cy="578" rx="44" ry="20" fill="#22C55E" fillOpacity="0.4" />
        {/* Bụi cây góc dưới phải */}
        <ellipse cx="914" cy="566" rx="56" ry="26" fill="#4ADE80" fillOpacity="0.55" />
        {/* Bụi lá nhẹ góc trên phải */}
        <circle cx="932" cy="36" r="30" fill="#86EFAC" fillOpacity="0.55" />
        <circle cx="904" cy="20" r="22" fill="#4ADE80" fillOpacity="0.45" />

        {/* Hoa nhiều màu ở vùng trống */}
        {[
          { x: 64, y: 526, petal: '#FB7185', core: '#FDE047', s: 1.0 },
          { x: 112, y: 552, petal: '#38BDF8', core: '#FEF08A', s: 0.85 },
          { x: 186, y: 558, petal: '#C084FC', core: '#FDE047', s: 0.9 },
          { x: 422, y: 556, petal: '#F472B6', core: '#FEF08A', s: 0.85 },
          { x: 904, y: 536, petal: '#FB923C', core: '#FEF08A', s: 0.95 },
          { x: 46, y: 318, petal: '#FACC15', core: '#EA580C', s: 0.8 },
          { x: 256, y: 184, petal: '#F472B6', core: '#FEF08A', s: 0.8 },
          { x: 294, y: 66, petal: '#38BDF8', core: '#FEF08A', s: 0.78 },
          { x: 932, y: 326, petal: '#C084FC', core: '#FDE047', s: 0.82 },
        ].map((fl, idx) => (
          <g key={`flower-${idx}`} transform={`translate(${fl.x}, ${fl.y}) scale(${fl.s})`}>
            <path d="M0 2 L0 16" stroke="#16A34A" strokeWidth="2.4" strokeLinecap="round" />
            <ellipse cx="-4" cy="11" rx="4" ry="2" transform="rotate(-28 -4 11)" fill="#22C55E" />
            {[0, 72, 144, 216, 288].map((deg) => (
              <circle
                key={deg}
                cx={6.5 * Math.cos((deg * Math.PI) / 180)}
                cy={6.5 * Math.sin((deg * Math.PI) / 180)}
                r="4.2"
                fill={fl.petal}
              />
            ))}
            <circle cx="0" cy="0" r="3.6" fill={fl.core} />
          </g>
        ))}

        {/* Khóm cỏ mềm */}
        {[
          { x: 224, y: 368 },
          { x: 424, y: 336 },
          { x: 616, y: 344 },
          { x: 526, y: 158 },
          { x: 742, y: 168 },
        ].map((gPt, idx) => (
          <g key={`tuft-${idx}`} transform={`translate(${gPt.x}, ${gPt.y})`} opacity="0.65">
            <path d="M-7 4 Q-8 -6 -12 -8" stroke="#16A34A" strokeWidth="2.2" strokeLinecap="round" fill="none" />
            <path d="M0 4 Q0 -8 1 -11" stroke="#15803D" strokeWidth="2.2" strokeLinecap="round" fill="none" />
            <path d="M7 4 Q9 -5 13 -7" stroke="#16A34A" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          </g>
        ))}
      </g>

      {/* 2. ĐƯỜNG ĐI UỐN LƯỢN RÕ RÀNG NỐI CHÍNH XÁC 16 VỊ TRÍ (0 -> 15) */}
      <g>
        {/* Viền ngoài nâu mật ấm tạo độ nổi trên bãi cỏ */}
        <path
          d={pathD}
          fill="none"
          stroke="#F59E0B"
          strokeOpacity="0.45"
          strokeWidth="16"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Lòng đường sáng màu kem mật ong */}
        <path
          d={pathD}
          fill="none"
          stroke="#FEF9C3"
          strokeWidth="10"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Nét đứt dẫn hướng cam mật */}
        <path
          d={pathD}
          fill="none"
          stroke="#EA580C"
          strokeOpacity="0.62"
          strokeWidth="2.8"
          strokeDasharray="7 8"
          strokeLinecap="round"
        />

        {/* Mũi tên nhỏ chỉ hướng di chuyển rõ ràng giữa các ô */}
        {directionArrows.map((arr) => (
          <g
            key={arr.key}
            transform={`translate(${arr.x}, ${arr.y}) rotate(${arr.angle})`}
          >
            <circle cx="0" cy="0" r="8" fill="#FFFBEB" stroke="#F59E0B" strokeWidth="1.6" />
            <path
              d="M-2.8 -3.6 L3.2 0 L-2.8 3.6"
              fill="none"
              stroke="#D97706"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        ))}
      </g>

      {/* 3. CÀNH CÂY XANH & TỔ ONG (Ô ĐÍCH – INDEX 15) */}
      <g>
        {/* Cành cây vươn từ góc trên trái */}
        <path
          d="M14 96 Q128 66 254 34"
          stroke="#854D0E"
          strokeWidth="13"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M14 96 Q128 66 254 34"
          stroke="#A16207"
          strokeWidth="7"
          strokeLinecap="round"
          fill="none"
        />
        {/* Nhánh phụ */}
        <path d="M98 74 Q86 46 66 36" stroke="#854D0E" strokeWidth="5.5" strokeLinecap="round" fill="none" />
        <path d="M188 52 Q216 66 244 64" stroke="#854D0E" strokeWidth="5" strokeLinecap="round" fill="none" />

        {/* Lá xanh tươi trên cành cây */}
        {[
          { x: 64, y: 34, r: -48 },
          { x: 98, y: 40, r: -18 },
          { x: 146, y: 36, r: -35 },
          { x: 204, y: 26, r: -20 },
          { x: 258, y: 32, r: 8 },
          { x: 238, y: 66, r: 22 },
          { x: 210, y: 74, r: 42 },
        ].map((leaf, idx) => (
          <g key={`leaf-${idx}`} transform={`translate(${leaf.x}, ${leaf.y}) rotate(${leaf.r})`}>
            <ellipse cx="0" cy="0" rx="18" ry="8.5" fill="#4ADE80" stroke="#15803D" strokeWidth="1.8" />
            <path d="M-13 0 L13 0" stroke="#15803D" strokeWidth="1.2" strokeLinecap="round" />
          </g>
        ))}

        {/* Dây treo tổ ong */}
        <path d="M148 64 L148 80 M160 62 L160 80" stroke="#B45309" strokeWidth="4" strokeLinecap="round" />

        {/* Tổ ong vàng mật ấm áp (vị trí ĐÍCH: 154, 120) */}
        <g transform="translate(154, 126)">
          {/* Vầng sáng đích */}
          <circle
            cx="0"
            cy="2"
            r="56"
            fill="#FDE047"
            fillOpacity={highlightedCellIndex === 15 ? 0.52 : 0.2}
          />
          {/* Các tầng tổ ong tròn đều */}
          <ellipse cx="0" cy="-35" rx="22" ry="11" fill={`url(#hiveGrad-${uid})`} stroke="#92400E" strokeWidth="2.2" />
          <ellipse cx="0" cy="-21" rx="34" ry="13" fill={`url(#hiveGrad-${uid})`} stroke="#92400E" strokeWidth="2.2" />
          <ellipse cx="0" cy="-5" rx="42" ry="15" fill={`url(#hiveGrad-${uid})`} stroke="#92400E" strokeWidth="2.2" />
          <ellipse cx="0" cy="13" rx="44" ry="16" fill={`url(#hiveGrad-${uid})`} stroke="#92400E" strokeWidth="2.2" />
          <ellipse cx="0" cy="30" rx="38" ry="14" fill={`url(#hiveGrad-${uid})`} stroke="#92400E" strokeWidth="2.2" />
          {/* Cửa tổ ong */}
          <path
            d="M-2 2 C-2 -10, 18 -10, 18 2 L18 28 L-2 28 Z"
            fill="#9A3412"
            stroke="#7C2D12"
            strokeWidth="2"
          />
          <circle cx="3" cy="15" r="2.2" fill="#FDE047" />
        </g>

        {/* Biển chữ ĐÍCH nổi bật giống SGK */}
        <g transform="translate(56, 134)">
          <rect
            x="-39"
            y="-21"
            width="78"
            height="42"
            rx="12"
            fill="#FEF08A"
            stroke="#EA580C"
            strokeWidth="2.8"
          />
          <text
            x="0"
            y="1"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#DC2626"
            fontSize="21"
            fontWeight="900"
            fontFamily="Nunito, ui-rounded, system-ui, sans-serif"
          >
            ĐÍCH
          </text>
        </g>
      </g>

      {/* 4. Ô XUẤT PHÁT (INDEX 0) */}
      <g transform={`translate(${SGK_BEE_BOARD_CELLS[0].x}, ${SGK_BEE_BOARD_CELLS[0].y})`}>
        <ellipse cx="0" cy="12" rx="68" ry="21" fill="#86EFAC" fillOpacity="0.65" />
        <rect
          x="-58"
          y="-23"
          width="116"
          height="48"
          rx="14"
          fill="#FEF08A"
          stroke="#EA580C"
          strokeWidth="3"
        />
        <text
          x="0"
          y="-5"
          textAnchor="middle"
          dominantBaseline="central"
          fill="#DC2626"
          fontSize="19"
          fontWeight="900"
          fontFamily="Nunito, ui-rounded, system-ui, sans-serif"
        >
          XUẤT PHÁT
        </text>
        <text
          x="0"
          y="13"
          textAnchor="middle"
          dominantBaseline="central"
          fill="#92400E"
          fontSize="9.5"
          fontWeight="800"
          fontFamily="Be Vietnam Pro, system-ui, sans-serif"
        >
          Cùng bay về tổ!
        </text>
      </g>

      {/* 5. 12 Ô ĐỒNG HỒ (SVG CHUẨN XÁC TUYỆT ĐỐI) & 2 Ô MAY MẮN */}
      {SGK_BEE_BOARD_CELLS.map((cell) => {
        if (cell.kind === 'clock' && typeof cell.hour === 'number') {
          const isHighlighted = highlightedCellIndex === cell.index;
          const isMasked = maskedCellIndex === cell.index;
          // Mỗi mặt đồng hồ trên bàn chơi: scale 0.90 -> đường kính ~99.4 đơn vị SVG (rất lớn & sắc nét, vẫn dư >31 đơn vị trống giữa 2 đồng hồ gần nhất)
          const scale = isHighlighted ? 0.95 : 0.9;
          return (
            <g
              key={cell.id}
              transform={`translate(${cell.x}, ${cell.y}) scale(${scale}) translate(-60, -60)`}
            >
              {isMasked ? (
                <g>
                  <circle cx="60" cy="60" r="59" fill="#FDE047" fillOpacity="0.45" stroke="#F59E0B" strokeWidth="2.6" />
                  <circle cx="60" cy="62" r="55" fill="#14532D" fillOpacity="0.18" />
                  <circle cx="60" cy="60" r="55.2" fill="#F59E0B" stroke="#FEF08A" strokeWidth="2.4" />
                  <circle cx="60" cy="60" r="48.5" fill="#FFFBEB" stroke="#FDBA74" strokeWidth="2" />
                  <text
                    x="60"
                    y="61"
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="#D97706"
                    fontSize="50"
                    fontWeight="900"
                    fontFamily="Nunito, ui-rounded, system-ui, sans-serif"
                  >
                    ?
                  </text>
                </g>
              ) : (
                <AnalogClockFaceGroup
                  hour={cell.hour}
                  highlighted={isHighlighted}
                  uidPrefix={`board-${cell.index}`}
                />
              )}
            </g>
          );
        }

        if (cell.kind === 'lucky') {
          const isBurst = luckyBurstCellIndex === cell.index || highlightedCellIndex === cell.index;
          return (
            <g key={cell.id} transform={`translate(${cell.x}, ${cell.y})`}>
              {isBurst && (
                <circle
                  cx="0"
                  cy="0"
                  r="52"
                  fill="#FDE047"
                  fillOpacity="0.5"
                  stroke="#F59E0B"
                  strokeWidth="3"
                />
              )}
              {/* Bóng nhẹ */}
              <circle cx="0" cy="3" r="41" fill="#14532D" fillOpacity="0.18" />
              {/* Vòng xanh lá nổi bật giống ô may mắn trong SGK */}
              <circle
                cx="0"
                cy="0"
                r="41"
                fill="#16A34A"
                stroke="#FEF08A"
                strokeWidth={isBurst ? '3.5' : '2.2'}
              />
              <circle
                cx="0"
                cy="0"
                r="35.5"
                fill={`url(#luckyBg-${uid})`}
                stroke="#4ADE80"
                strokeWidth="1.6"
              />
              {/* Tia sao may mắn lấp lánh nhỏ ở góc */}
              <circle cx="-22" cy="-19" r="2.8" fill="#F59E0B" />
              <circle cx="24" cy="-16" r="2.2" fill="#FBBF24" />
              <circle cx="20" cy="22" r="2.4" fill="#10B981" />

              {/* Biểu tượng chú ong may mắn chính giữa ô */}
              <g transform="translate(-26, -24) scale(0.6)">
                <ellipse cx="34" cy="18" rx="14" ry="9" transform="rotate(-24 34 18)" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2" />
                <ellipse cx="47" cy="20" rx="13" ry="8.5" transform="rotate(14 47 20)" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2" />
                <ellipse cx="40" cy="45" rx="23" ry="17" fill="#FACC15" stroke="#854D0E" strokeWidth="2.6" />
                <path d="M27 30 C23 40, 23 50, 27 60" stroke="#713F12" strokeWidth="5.4" strokeLinecap="round" fill="none" />
                <path d="M39 28 C36 40, 36 51, 39 62" stroke="#713F12" strokeWidth="5.4" strokeLinecap="round" fill="none" />
                <circle cx="62" cy="42" r="13.5" fill="#FEF08A" stroke="#854D0E" strokeWidth="2.4" />
                <circle cx="60" cy="40" r="3" fill="#0F172A" />
                <circle cx="69" cy="40" r="3" fill="#0F172A" />
                <path d="M61 46 Q65 50 69 46" stroke="#713F12" strokeWidth="2.2" strokeLinecap="round" fill="none" />
              </g>

              {/* Nhãn nhỏ gọn MAY MẮN phía đáy vòng xanh */}
              <rect x="-35" y="24" width="70" height="17" rx="8.5" fill="#15803D" />
              <text
                x="0"
                y="33"
                textAnchor="middle"
                dominantBaseline="central"
                fill="#FEF9C3"
                fontSize="10"
                fontWeight="900"
                fontFamily="Nunito, ui-rounded, system-ui, sans-serif"
              >
                MAY MẮN
              </text>
            </g>
          );
        }

        return null;
      })}

      {/* 6. HAI QUÂN ONG HOẠT HÌNH BAY MƯỢT QUA TỪNG Ô (SVG THUẦN, KHÔNG CHE MẶT ĐỒNG HỒ) */}
      {/* Quân ong 2 (TOBI / Đội Thỏ Trắng — vàng + phụ kiện xanh dương) */}
      <g
        style={{
          transform: `translate(${rightCoord.x}px, ${rightCoord.y}px)`,
          transition:
            luckyFlyingSide === 'right'
              ? 'transform 1.15s cubic-bezier(0.22, 1, 0.36, 1)'
              : 'transform 0.42s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <g
          transform={
            movingSide === 'right' || luckyFlyingSide === 'right'
              ? 'translate(-28, -26) scale(0.64)'
              : 'translate(-25, -23) scale(0.57)'
          }
        >
          {activeTurn === 'right' && (
            <ellipse cx="44" cy="68" rx="34" ry="11" fill="#38BDF8" fillOpacity="0.48" />
          )}
          <BeePawnGroup
            variant="right"
            happy={rightHappy}
            flying={movingSide === 'right' || luckyFlyingSide === 'right'}
            palette={beePalette}
            badgeLabel={rightBadgeLabel}
            uidPrefix={`board-bee-right-${uid}`}
          />
        </g>
      </g>

      {/* Quân ong 1 (Học sinh / Đội Gà Con — ong vàng cam) */}
      <g
        style={{
          transform: `translate(${leftCoord.x}px, ${leftCoord.y}px)`,
          transition:
            luckyFlyingSide === 'left'
              ? 'transform 1.15s cubic-bezier(0.22, 1, 0.36, 1)'
              : 'transform 0.42s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <g
          transform={
            movingSide === 'left' || luckyFlyingSide === 'left'
              ? 'translate(-28, -26) scale(0.64)'
              : 'translate(-25, -23) scale(0.57)'
          }
        >
          {activeTurn === 'left' && (
            <ellipse cx="44" cy="68" rx="34" ry="11" fill="#F97316" fillOpacity="0.46" />
          )}
          <BeePawnGroup
            variant="left"
            happy={leftHappy}
            flying={movingSide === 'left' || luckyFlyingSide === 'left'}
            palette={beePalette}
            badgeLabel={leftBadgeLabel}
            uidPrefix={`board-bee-left-${uid}`}
          />
        </g>
      </g>
    </svg>
  );
}
