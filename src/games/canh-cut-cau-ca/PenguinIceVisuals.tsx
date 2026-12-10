import { useId } from 'react';
import {
  PENGUIN_BOARD_VIEWBOX,
  SGK_PENGUIN_FISH_ITEMS,
  SGK_PENGUIN_PATH_CELLS,
  getPenguinCell,
  getPenguinCellValue,
} from './penguinBoardData';
import type {
  CatchFlightEffect,
  PenguinDiceMotion,
  PenguinFishItem,
  PenguinPlayerSide,
} from './types';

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
 * XÚC XẮC 3D MÀU TRẮNG, CÁC CHẤM MÀU XANH ĐẬM ĐÚNG CHUẨN SGK CÁNH CỤT CÂU CÁ.
 * Đồng bộ hoàn toàn 4 trạng thái gieo chậm: idle -> rolling (3s) -> decelerating (1s) -> holding (3s+).
 */
export function WhitePipDice3D({
  value,
  motion = 'idle',
  justLanded = false,
  className = 'w-16 h-16',
}: {
  value: number;
  motion?: PenguinDiceMotion;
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
      <svg viewBox="0 0 112 112" className={`w-full h-full overflow-visible ${animClass}`}>
        <defs>
          <linearGradient id={`whiteDiceFace-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="65%" stopColor="#F8FAFC" />
            <stop offset="100%" stopColor="#E2E8F0" />
          </linearGradient>
          <linearGradient id={`whiteDiceRim-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#CBD5E1" />
            <stop offset="100%" stopColor="#94A3B8" />
          </linearGradient>
          <filter id={`whiteDiceShadow-${uid}`} x="-20%" y="-20%" width="145%" height="145%">
            <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#0F172A" floodOpacity="0.22" />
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
            stroke="#0284C7"
            strokeWidth="4.5"
            opacity="0.72"
          />
        )}

        {/* Khối 3D cạnh bên & cạnh dưới tạo độ dày xúc xắc */}
        <g filter={`url(#whiteDiceShadow-${uid})`}>
          <rect
            x="14"
            y="16"
            width="86"
            height="86"
            rx="21"
            fill={`url(#whiteDiceRim-${uid})`}
            stroke="#64748B"
            strokeWidth="2.4"
          />
          {/* Mặt chính màu trắng sáng */}
          <rect
            x="10"
            y="10"
            width="86"
            height="86"
            rx="20"
            fill={`url(#whiteDiceFace-${uid})`}
            stroke="#94A3B8"
            strokeWidth="2.4"
          />
          {/* Vệt sáng bóng cạnh trên */}
          <path
            d="M24 17 H78"
            stroke="#FFFFFF"
            strokeWidth="3.2"
            strokeLinecap="round"
            opacity="0.95"
          />
        </g>

        {/* Các chấm màu xanh đậm sắc nét, dễ đếm từ xa */}
        {pips.map(([px, py], i) => {
          const cx = 10 + (px / 100) * 86;
          const cy = 10 + (py / 100) * 86;
          return (
            <g key={i}>
              <circle cx={cx} cy={cy + 0.8} r="8.2" fill="#020617" opacity="0.18" />
              <circle cx={cx} cy={cy} r="7.8" fill="#0F172A" />
              <circle cx={cx - 2.1} cy={cy - 2.1} r="2" fill="#FFFFFF" opacity="0.28" />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/**
 * HAI CHÚ CHIM CÁNH CỤT HOẠT HÌNH KHÁC MÀU RÕ RỆT TOÀN THÂN:
 * - left (Bé / Đội Gà Con): Thân đỏ cam (#EA580C / #F97316) + bụng trắng + khăn quàng vàng (#FACC15).
 * - right (TOBI / Đội Thỏ Trắng): Thân xanh dương (#0284C7 / #2563EB) + bụng trắng + khăn quàng xanh đậm (#1E3A8A).
 */
export function ExplorerPenguinSvg({
  side,
  active = false,
  hopping = false,
  dancing = false,
  className = 'w-14 h-14',
}: {
  side: PenguinPlayerSide;
  active?: boolean;
  hopping?: boolean;
  dancing?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const isLeft = side === 'left';

  const bodyTop = isLeft ? '#FB923C' : '#38BDF8';
  const bodyBottom = isLeft ? '#C2410C' : '#1D4ED8';
  const strokeColor = isLeft ? '#7C2D12' : '#1E3A8A';
  const flipperColor = isLeft ? '#EA580C' : '#0284C7';
  const scarfColor = isLeft ? '#FACC15' : '#1E3A8A';
  const scarfTrim = isLeft ? '#CA8A04' : '#0F172A';

  const animClass = dancing
    ? 'animate-penguin-dance'
    : hopping
      ? 'animate-penguin-hop'
      : '';

  return (
    <svg
      viewBox="0 0 100 108"
      className={`overflow-visible ${animClass} ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`penguinBody-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={bodyTop} />
          <stop offset="100%" stopColor={bodyBottom} />
        </linearGradient>
      </defs>

      {/* Vòng sáng nổi bật khi đến lượt */}
      {active && (
        <ellipse cx="50" cy="94" rx="34" ry="10" fill={isLeft ? '#FDBA74' : '#7DD3FC'} opacity="0.65" />
      )}
      <ellipse cx="50" cy="95" rx="26" ry="7" fill="#0F172A" opacity="0.18" />

      {/* Hai bàn chân màu cam ấm */}
      <ellipse cx="36" cy="91" rx="11" ry="6" fill="#F59E0B" stroke="#92400E" strokeWidth="2.2" />
      <ellipse cx="64" cy="91" rx="11" ry="6" fill="#F59E0B" stroke="#92400E" strokeWidth="2.2" />

      {/* Cánh trái & phải */}
      <path
        d="M22 49 C10 56 10 73 22 78 C28 73 29 58 26 49 Z"
        fill={flipperColor}
        stroke={strokeColor}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M78 49 C90 56 90 73 78 78 C72 73 71 58 74 49 Z"
        fill={flipperColor}
        stroke={strokeColor}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />

      {/* Thân & đầu chim cánh cụt */}
      <path
        d="M50 12 C68 12 80 26 80 46 C82 69 75 90 50 90 C25 90 18 69 20 46 C20 26 32 12 50 12 Z"
        fill={`url(#penguinBody-${uid})`}
        stroke={strokeColor}
        strokeWidth="2.8"
      />

      {/* Bụng trắng kết hợp mảng má trắng dễ thương */}
      <path
        d="M50 38 C65 38 71 53 70 70 C69 82 61 86 50 86 C39 86 31 82 30 70 C29 53 35 38 50 38 Z"
        fill="#FFFFFF"
      />
      <circle cx="40" cy="34" r="10.5" fill="#FFFFFF" />
      <circle cx="60" cy="34" r="10.5" fill="#FFFFFF" />

      {/* Mắt tròn sáng vui nhộn */}
      <circle cx="40" cy="33" r="4.6" fill="#0F172A" />
      <circle cx="60" cy="33" r="4.6" fill="#0F172A" />
      <circle cx="38.5" cy="31.3" r="1.7" fill="#FFFFFF" />
      <circle cx="58.5" cy="31.3" r="1.7" fill="#FFFFFF" />

      {/* Má hồng nhẹ */}
      <ellipse cx="32" cy="40" rx="4.2" ry="2.5" fill="#FDA4AF" opacity="0.7" />
      <ellipse cx="68" cy="40" rx="4.2" ry="2.5" fill="#FDA4AF" opacity="0.7" />

      {/* Mỏ vàng cam */}
      <path
        d="M43 38 Q50 35 57 38 L50 47 Z"
        fill="#FBBF24"
        stroke="#B45309"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Khăn quàng cổ nhận diện riêng */}
      <path
        d="M27 46 Q50 56 73 46 L71 54 Q50 63 29 54 Z"
        fill={scarfColor}
        stroke={scarfTrim}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M56 52 L65 67 L55 69 L51 54 Z"
        fill={scarfColor}
        stroke={scarfTrim}
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * GIỎ ĐỰNG CÁ RIÊNG CỦA TỪNG NGƯỜI CHƠI / ĐỘI:
 * - Viền đỏ cam cho Bé / Đội Gà Con; viền xanh dương cho TOBI / Đội Thỏ Trắng.
 * - Hiển thị số lượng chú cá thu nhỏ tương ứng đã câu được bên trong giỏ.
 */
export function FishBasketSvg({
  side,
  caughtFish,
  bouncing = false,
  className = 'w-20 h-16',
}: {
  side: PenguinPlayerSide;
  caughtFish: readonly PenguinFishItem[];
  bouncing?: boolean;
  className?: string;
}) {
  const isLeft = side === 'left';
  const rimStroke = isLeft ? '#EA580C' : '#2563EB';
  const rimFill = isLeft ? '#FFEDD5' : '#DBEAFE';
  const bodyFill = isLeft ? '#FDBA74' : '#93C5FD';
  const weaveStroke = isLeft ? '#C2410C' : '#1D4ED8';

  const visibleFish = caughtFish.slice(0, 5);

  return (
    <svg
      viewBox="0 0 130 96"
      className={`overflow-visible ${bouncing ? 'animate-basket-bounce' : ''} ${className}`}
      aria-hidden="true"
    >
      {/* Đáy bóng mềm */}
      <ellipse cx="65" cy="88" rx="46" ry="6.5" fill="#0F172A" opacity="0.14" />

      {/* Quai giỏ */}
      <path
        d="M26 42 C26 10 104 10 104 42"
        fill="none"
        stroke={rimStroke}
        strokeWidth="6"
        strokeLinecap="round"
      />

      {/* Lòng giỏ tối nhẹ để nổi bật cá thu nhỏ */}
      <ellipse cx="65" cy="43" rx="46" ry="12" fill={weaveStroke} opacity="0.32" />

      {/* Các chú cá thu nhỏ nhô lên từ miệng giỏ tương ứng số cá đã câu */}
      {visibleFish.map((fish, idx) => {
        const xOffset = 31 + idx * 17;
        const yOffset = idx % 2 === 0 ? 33 : 37;
        const tilt = (idx - 2) * 10;
        return (
          <g key={fish.id} transform={`translate(${xOffset}, ${yOffset}) rotate(${tilt})`}>
            <polygon points="8,0 16,-7 16,7" fill="#EA580C" stroke="#9A3412" strokeWidth="1.4" />
            <ellipse cx="0" cy="0" rx="11" ry="8" fill="#FACC15" stroke="#9A3412" strokeWidth="1.6" />
            <circle cx="-4.5" cy="-1.5" r="2.2" fill="#FFFFFF" />
            <circle cx="-5" cy="-1.5" r="1.2" fill="#0F172A" />
          </g>
        );
      })}

      {/* Thân giỏ đan nan màu nhận diện */}
      <path
        d="M17 44 H113 L100 84 Q65 91 30 84 Z"
        fill={bodyFill}
        stroke={rimStroke}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />

      {/* Nan đan gọn sạch */}
      <g stroke={weaveStroke} strokeWidth="2.2" opacity="0.48" strokeLinecap="round">
        <path d="M26 57 H104" />
        <path d="M30 70 H100" />
        <path d="M44 46 L48 84" />
        <path d="M65 46 V86" />
        <path d="M86 46 L82 84" />
      </g>

      {/* Vành miệng giỏ nổi bật */}
      <rect
        x="12"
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
 * CON CÁ HOẠT HÌNH LỚN MÀU CAM VÀNG TƯƠI SÁNG TRÊN HỒ BĂNG:
 * - Thân cá rộng, chữ tiếng Việt to đậm rõ ràng không bị vây/mắt/họa tiết che khuất.
 * - Tuyệt đối không hiển thị số hay tô màu gợi ý đáp án đúng.
 */
function CartoonFishGraphic({
  fish,
  uid,
  isShaking,
  isInteractive,
}: {
  fish: PenguinFishItem;
  uid: string;
  isShaking: boolean;
  isInteractive: boolean;
}) {
  const isFacingLeft = fish.facing === 'left';
  const dir = isFacingLeft ? 1 : -1; // dir=1: đầu bên trái (-), đuôi bên phải (+)
  const isEquation = fish.label.includes('+');
  const fontSize = isEquation ? 37.5 : fish.label.length >= 12 ? 25 : 30;
  const textCenterX = isFacingLeft ? 10 : -10;

  return (
    <g className={isShaking ? 'animate-soft-shake' : ''}>
      {/* Vùng chạm bao trùm toàn thân cá để bé nhấn dễ dàng */}
      <ellipse cx={10 * dir} cy="0" rx="112" ry="48" fill="transparent" />

      {/* Bóng nước nhẹ dưới thân cá */}
      <ellipse cx="0" cy="48" rx="92" ry="13" fill="#0369A1" opacity="0.22" />

      {/* Vây lưng & vây bụng (nằm hẳn ngoài vùng chữ) */}
      <path
        d={`M ${-22 * dir} -36 Q ${4 * dir} -68 ${38 * dir} -38 Q ${12 * dir} -32 ${-22 * dir} -36 Z`}
        fill="#EA580C"
        stroke="#9A3412"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <path
        d={`M ${-14 * dir} 35 Q ${8 * dir} 64 ${32 * dir} 35 Z`}
        fill="#EA580C"
        stroke="#9A3412"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />

      {/* Đuôi cá xòe to cân đối (nằm hẳn bên ngoài từ x = ±76 trở ra) */}
      <path
        d={`M ${76 * dir} 0 L ${118 * dir} -34 Q ${108 * dir} 0 ${118 * dir} 34 Z`}
        fill={`url(#fishFinGrad-${uid})`}
        stroke="#9A3412"
        strokeWidth="3"
        strokeLinejoin="round"
      />

      {/* Thân cá bầu dục rộng lớn màu cam vàng tươi sáng */}
      <path
        d={`M ${-98 * dir} 4 C ${-94 * dir} -34 ${-44 * dir} -46 ${12 * dir} -44 C ${56 * dir} -42 ${86 * dir} -22 ${86 * dir} 0 C ${86 * dir} 22 ${56 * dir} 42 ${12 * dir} 44 C ${-44 * dir} 46 ${-94 * dir} 34 ${-98 * dir} 4 Z`}
        fill={`url(#fishBodyGrad-${uid})`}
        stroke={isInteractive ? '#7C2D12' : '#9A3412'}
        strokeWidth={isInteractive ? '3.4' : '3'}
      />

      {/* Vùng thân sáng ở giữa giúp chữ tiếng Việt tương phản cao, cực rõ từ xa */}
      <ellipse
        cx={textCenterX}
        cy="1"
        rx="68"
        ry="31"
        fill="#FEF9C3"
        opacity="0.76"
      />

      {/* Mắt tròn & miệng cười ở phần đầu cá (nằm tách biệt ở vùng |x| >= 68) */}
      <circle
        cx={-72 * dir}
        cy="-9"
        r="9.2"
        fill="#FFFFFF"
        stroke="#7C2D12"
        strokeWidth="2.2"
      />
      <circle cx={-73.5 * dir} cy="-9" r="4.8" fill="#0F172A" />
      <circle cx={-75 * dir} cy="-11" r="1.8" fill="#FFFFFF" />

      <path
        d={`M ${-95 * dir} 9 Q ${-82 * dir} 16 ${-72 * dir} 10`}
        fill="none"
        stroke="#7C2D12"
        strokeWidth="2.6"
        strokeLinecap="round"
      />

      {/* Vây nhỏ bên mép đuôi không chạm chữ */}
      <path
        d={`M ${64 * dir} 8 Q ${78 * dir} 14 ${73 * dir} 25 Q ${60 * dir} 18 ${64 * dir} 8 Z`}
        fill="#FB923C"
        stroke="#9A3412"
        strokeWidth="1.8"
        opacity="0.88"
      />

      {/* NỘI DUNG TRÊN THÂN CÁ (CHỮ ĐỌC SỐ HOẶC PHÉP TÍNH) TO, ĐẬM, RÕ RÀNG */}
      <text
        x={textCenterX}
        y="2"
        textAnchor="middle"
        dominantBaseline="central"
        fill="#0F172A"
        fontSize={fontSize}
        fontWeight="900"
        letterSpacing={isEquation ? '-0.5' : '-0.45'}
        style={isEquation ? { fontVariantNumeric: 'tabular-nums' } : undefined}
        fontFamily="Nunito, system-ui, sans-serif"
      >
        {fish.label}
      </text>
    </g>
  );
}

/**
 * BÀN CHƠI THẾ GIỚI BĂNG TUYẾT – CÁNH CỤT CÂU CÁ (SVG 980 x 720):
 * - 16 ô tròn bố trí hình chữ nhật khép kín 5x5 ở viền ngoài (1 ô XUẤT PHÁT + 15 ô số đúng chuẩn SGK).
 * - Mũi tên đỏ hướng lên trên chỉ chiều di chuyển từ ô XUẤT PHÁT (0) -> ô 76 (1).
 * - 5 con cá lớn ở chính giữa hồ băng, tương tác nhấn chọn trực tiếp, không che khuất nhau hay che số.
 * - Hai chú chim cánh cụt khác màu rõ rệt đứng ở mép ngoài ô đang đứng.
 * - Hiệu ứng dây câu & cá bay cong khi câu đúng.
 */
export function PenguinFishingPondBoardSvg({
  leftPos,
  rightPos,
  activeTurn,
  highlightedCellIndex,
  movingSide,
  fishItems = SGK_PENGUIN_FISH_ITEMS,
  caughtFishIds,
  canSelectFish,
  lastWrongFishId,
  catchEffect,
  onSelectFish,
}: {
  leftPos: number;
  rightPos: number;
  activeTurn: PenguinPlayerSide;
  highlightedCellIndex: number | null;
  movingSide: PenguinPlayerSide | null;
  fishItems?: readonly PenguinFishItem[];
  caughtFishIds: readonly string[];
  canSelectFish: boolean;
  lastWrongFishId: string | null;
  catchEffect: CatchFlightEffect | null;
  onSelectFish: (fish: PenguinFishItem) => void;
}) {
  const uid = useId().replace(/:/g, '');
  const caughtSet = new Set(caughtFishIds);

  const leftCell = getPenguinCell(leftPos);
  const rightCell = getPenguinCell(rightPos);
  const sameCell = leftCell.index === rightCell.index;

  const getPenguinCoord = (cell: typeof leftCell, side: PenguinPlayerSide) => {
    const baseX = cell.x + cell.pawnAnchor.dx;
    const baseY = cell.y + cell.pawnAnchor.dy;
    if (!sameCell) return { x: baseX, y: baseY };

    // Khi 2 chim cánh cụt đứng cùng 1 ô, tách sang hai bên để không che nhau & không che số
    const isCorner = Math.abs(cell.pawnAnchor.dx) > 20 && Math.abs(cell.pawnAnchor.dy) > 20;
    if (isCorner) {
      const signX = cell.pawnAnchor.dx > 0 ? 1 : -1;
      const signY = cell.pawnAnchor.dy > 0 ? 1 : -1;
      return side === 'left'
        ? { x: cell.x + signX * 52, y: cell.y + signY * 4 }
        : { x: cell.x + signX * 4, y: cell.y + signY * 52 };
    }
    const isPureVerticalCol = Math.abs(cell.pawnAnchor.dx) > 48 && Math.abs(cell.pawnAnchor.dy) < 20;
    if (isPureVerticalCol) {
      return { x: baseX, y: baseY + (side === 'left' ? -22 : 22) };
    }
    return { x: baseX + (side === 'left' ? -22 : 22), y: baseY };
  };

  const leftCoord = getPenguinCoord(leftCell, 'left');
  const rightCoord = getPenguinCoord(rightCell, 'right');

  // Tọa độ đích bay về giỏ tương ứng ở mép trái / mép phải
  const catchDx =
    catchEffect !== null
      ? (catchEffect.targetSide === 'left' ? 28 : 952) - catchEffect.fromX
      : 0;
  const catchDy = catchEffect !== null ? 240 - catchEffect.fromY : 0;

  return (
    <svg
      viewBox={`0 0 ${PENGUIN_BOARD_VIEWBOX.width} ${PENGUIN_BOARD_VIEWBOX.height}`}
      className="w-full h-full max-w-full max-h-full select-none"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="Bàn chơi Cánh cụt câu cá 16 ô và 5 con cá"
    >
      <defs>
        <linearGradient id={`iceFrame-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#EFF6FF" />
          <stop offset="50%" stopColor="#E0F2FE" />
          <stop offset="100%" stopColor="#DBEAFE" />
        </linearGradient>

        <radialGradient id={`pondWater-${uid}`} cx="50%" cy="46%" r="58%">
          <stop offset="0%" stopColor="#7DD3FC" />
          <stop offset="55%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </radialGradient>

        <linearGradient id={`fishBodyGrad-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FDBA74" />
          <stop offset="45%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#F97316" />
        </linearGradient>

        <linearGradient id={`fishFinGrad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FB923C" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
      </defs>

      {/* 1. NỀN TUYẾT TRẮNG & BỜ BĂNG BAO QUANH */}
      <rect
        x="4"
        y="4"
        width={PENGUIN_BOARD_VIEWBOX.width - 8}
        height={PENGUIN_BOARD_VIEWBOX.height - 8}
        rx="34"
        fill={`url(#iceFrame-${uid})`}
        stroke="#7DD3FC"
        strokeWidth="4"
      />

      {/* Các tảng băng tuyết mềm mại ở vùng viền ngoài, không che ô */}
      <g fill="#FFFFFF" opacity="0.72">
        <ellipse cx="205" cy="108" rx="46" ry="20" />
        <ellipse cx="775" cy="108" rx="46" ry="20" />
        <ellipse cx="205" cy="612" rx="46" ry="20" />
        <ellipse cx="775" cy="612" rx="46" ry="20" />
      </g>

      {/* 2. HỒ BĂNG ĐẠI DƯƠNG XANH TRONG Ở CHÍNH GIỮA ĐỂ CÂU 5 CON CÁ */}
      <rect
        x="166"
        y="164"
        width="648"
        height="392"
        rx="46"
        fill="#FFFFFF"
        stroke="#7DD3FC"
        strokeWidth="4"
      />
      <rect
        x="178"
        y="174"
        width="624"
        height="372"
        rx="38"
        fill={`url(#pondWater-${uid})`}
        stroke="#0EA5E9"
        strokeWidth="2.5"
      />

      {/* Vài gợn sóng nhẹ trong hồ băng (không đè lên chữ cá) */}
      <g fill="none" stroke="#E0F2FE" strokeWidth="2.8" strokeLinecap="round" opacity="0.45">
        <path d="M446 218 Q468 208 490 218 Q512 228 534 218" />
        <path d="M446 318 Q468 308 490 318 Q512 328 534 318" />
        <path d="M222 478 Q242 468 262 478 Q282 488 302 478" />
        <path d="M684 484 Q704 474 724 484 Q744 494 764 484" />
      </g>

      {/* 3. ĐƯỜNG ĐI KHÉP KÍN HÌNH CHỮ NHẬT 16 Ô */}
      <rect
        x="110"
        y="108"
        width="760"
        height="504"
        rx="28"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="14"
        opacity="0.88"
      />
      <rect
        x="110"
        y="108"
        width="760"
        height="504"
        rx="28"
        fill="none"
        stroke="#F472B6"
        strokeWidth="4.5"
        strokeDasharray="10 8"
        opacity="0.65"
      />

      {/* MŨI TÊN ĐỎ HƯỚNG LÊN TRÊN TỪ Ô XUẤT PHÁT (0) -> Ô 76 (1) */}
      <g transform="translate(870, 549)" aria-label="Hướng di chuyển đi lên trên">
        <rect x="-14" y="-21" width="28" height="42" rx="12" fill="#FFFFFF" opacity="0.92" />
        <path
          d="M0 15 V-9"
          stroke="#DC2626"
          strokeWidth="6.5"
          strokeLinecap="round"
        />
        <polygon points="0,-19 -12,-3 12,-3" fill="#DC2626" />
      </g>

      {/* 4. VẼ 16 Ô TRÒN LỚN ĐỒNG ĐỀU, NỀN SÁNG TƯƠNG PHẢN CAO */}
      {SGK_PENGUIN_PATH_CELLS.map((cell) => {
        const isHighlighted = highlightedCellIndex === cell.index;

        if (cell.kind === 'start') {
          return (
            <g key={cell.id} transform={`translate(${cell.x}, ${cell.y})`}>
              {isHighlighted && (
                <circle r="56" fill="#86EFAC" fillOpacity="0.6" />
              )}
              <circle
                r="47"
                fill={isHighlighted ? '#DCFCE7' : '#FCE7F3'}
                stroke={isHighlighted ? '#16A34A' : '#DB2777'}
                strokeWidth={isHighlighted ? '4.8' : '3.8'}
              />
              <circle r="41" fill="none" stroke="#FFFFFF" strokeWidth="2.2" />
              <text
                x="0"
                y="-6"
                textAnchor="middle"
                fill="#991B1B"
                fontSize="18"
                fontWeight="900"
                fontFamily="Nunito, system-ui, sans-serif"
              >
                XUẤT
              </text>
              <text
                x="0"
                y="16"
                textAnchor="middle"
                fill="#991B1B"
                fontSize="18"
                fontWeight="900"
                fontFamily="Nunito, system-ui, sans-serif"
              >
                PHÁT
              </text>
            </g>
          );
        }

        const numVal = getPenguinCellValue(cell.id);
        return (
          <g key={cell.id} transform={`translate(${cell.x}, ${cell.y})`}>
            {isHighlighted && (
              <>
                <circle r="56" fill="#FDE047" fillOpacity="0.72" />
                <circle r="51" fill="none" stroke="#EA580C" strokeWidth="3.2" strokeDasharray="7 4" />
              </>
            )}
            <circle
              r="46"
              fill={isHighlighted ? '#FEF08A' : '#FCE7F3'}
              stroke={isHighlighted ? '#EA580C' : '#EC4899'}
              strokeWidth={isHighlighted ? '5' : '3.8'}
            />
            <circle r="40" fill="#FFFFFF" fillOpacity="0.46" />
            <text
              x="0"
              y="2"
              textAnchor="middle"
              dominantBaseline="central"
              fill={isHighlighted ? '#7C2D12' : '#0F172A'}
              fontSize="48"
              fontWeight="900"
              fontFamily="Nunito, system-ui, sans-serif"
            >
              {numVal}
            </text>
          </g>
        );
      })}

      {/* 5. NĂM CON CÁ LỚN Ở CHÍNH GIỮA BÀN CHƠI (TƯƠNG TÁC TRỰC TIẾP) */}
      {fishItems.map((fish) => {
        const isAlreadyCaught = caughtSet.has(fish.id);
        const isFlyingCatch = catchEffect?.fishId === fish.id;

        if (isAlreadyCaught && !isFlyingCatch) {
          return null;
        }

        if (isFlyingCatch && catchEffect) {
          return (
            <g key={fish.id} transform={`translate(${fish.x}, ${fish.y}) scale(1.06)`}>
              {/* Hiệu ứng sóng nước & giọt nước bắn tung khi kéo cần câu */}
              <ellipse cx="0" cy="4" rx="56" ry="20" fill="none" stroke="#FFFFFF" strokeWidth="3.5" opacity="0.88" />
              <ellipse cx="0" cy="4" rx="76" ry="28" fill="none" stroke="#BAE6FD" strokeWidth="2.5" opacity="0.7" />
              <circle cx="-54" cy="-18" r="5" fill="#E0F2FE" />
              <circle cx="58" cy="-16" r="4.5" fill="#FFFFFF" />
              <circle cx="-36" cy="24" r="4" fill="#BAE6FD" />
              <circle cx="42" cy="22" r="5" fill="#E0F2FE" />
              <g
                className="animate-fish-catch-arc"
                style={
                  {
                    '--catch-dx': `${catchDx.toFixed(1)}px`,
                    '--catch-dy': `${catchDy.toFixed(1)}px`,
                  } as React.CSSProperties
                }
              >
                <CartoonFishGraphic
                  fish={fish}
                  uid={uid}
                  isShaking={false}
                  isInteractive={false}
                />
              </g>
            </g>
          );
        }

        const isWrongShake = lastWrongFishId === fish.id;

        return (
          <g
            key={fish.id}
            transform={`translate(${fish.x}, ${fish.y}) scale(1.06)`}
            role={canSelectFish ? 'button' : undefined}
            tabIndex={canSelectFish ? 0 : undefined}
            aria-label={`Con cá ghi ${fish.label}`}
            onClick={() => {
              if (canSelectFish) onSelectFish(fish);
            }}
            onKeyDown={(e) => {
              if (canSelectFish && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                onSelectFish(fish);
              }
            }}
            className={
              canSelectFish
                ? 'cursor-pointer transition-transform duration-150 hover:scale-[1.04] active:scale-95 focus:outline-none'
                : 'cursor-default'
            }
          >
            <g
              className="animate-fish-sway"
              style={{ animationDelay: `${fish.swayPhaseSec}s` }}
            >
              <CartoonFishGraphic
                fish={fish}
                uid={uid}
                isShaking={isWrongShake}
                isInteractive={canSelectFish}
              />
            </g>
          </g>
        );
      })}

      {/* 6. CẦN CÂU & DÂY CÂU KÉO CÁ KHI TRẢ LỜI ĐÚNG */}
      {catchEffect && (
        <g pointerEvents="none">
          <line
            x1={catchEffect.penguinX}
            y1={catchEffect.penguinY - 12}
            x2={(catchEffect.penguinX + catchEffect.fromX) * 0.5}
            y2={Math.min(catchEffect.penguinY, catchEffect.fromY) - 64}
            stroke="#78350F"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <line
            x1={(catchEffect.penguinX + catchEffect.fromX) * 0.5}
            y1={Math.min(catchEffect.penguinY, catchEffect.fromY) - 64}
            x2={catchEffect.fromX}
            y2={catchEffect.fromY - 10}
            stroke="#FFFFFF"
            strokeWidth="2.6"
            strokeDasharray="6 4"
            strokeLinecap="round"
          />
        </g>
      )}

      {/* 7. HAI CHÚ CHIM CÁNH CỤT KHÁC MÀU RÕ RỆT Ở MÉP NGOÀI Ô SỐ */}
      {activeTurn === 'left' ? (
        <>
          <g
            style={{
              transform: `translate(${(rightCoord.x - 32).toFixed(1)}px, ${(rightCoord.y - 36).toFixed(1)}px)`,
              transition: 'transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <svg width="64" height="68" viewBox="0 0 100 108" className="overflow-visible">
              <ExplorerPenguinSvg
                side="right"
                active={false}
                hopping={movingSide === 'right'}
                className="w-full h-full"
              />
            </svg>
          </g>
          <g
            style={{
              transform: `translate(${(leftCoord.x - 35).toFixed(1)}px, ${(leftCoord.y - 38).toFixed(1)}px)`,
              transition: 'transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <svg width="70" height="74" viewBox="0 0 100 108" className="overflow-visible">
              <ExplorerPenguinSvg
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
              transform: `translate(${(leftCoord.x - 32).toFixed(1)}px, ${(leftCoord.y - 36).toFixed(1)}px)`,
              transition: 'transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <svg width="64" height="68" viewBox="0 0 100 108" className="overflow-visible">
              <ExplorerPenguinSvg
                side="left"
                active={false}
                hopping={movingSide === 'left'}
                className="w-full h-full"
              />
            </svg>
          </g>
          <g
            style={{
              transform: `translate(${(rightCoord.x - 35).toFixed(1)}px, ${(rightCoord.y - 38).toFixed(1)}px)`,
              transition: 'transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <svg width="70" height="74" viewBox="0 0 100 108" className="overflow-visible">
              <ExplorerPenguinSvg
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
