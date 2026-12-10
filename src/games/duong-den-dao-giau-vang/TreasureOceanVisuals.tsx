import { useId, useMemo } from 'react';
import {
  buildArrowPathGeometry,
  getTreasureCell,
  getTreasureCellExpression,
  getTreasureCellValue,
  SGK_TREASURE_PATH_CELLS,
  SGK_TRIANGLE_ARROWS,
  TREASURE_BOARD_VIEWBOX,
} from './treasureBoardData';
import type { TreasureDiceMotion, TreasurePlayerSide } from './types';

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
 * Xúc xắc 3D màu xanh dương, các chấm màu trắng đúng như hình ảnh SGK Toán 1 – Tập 2.
 * Đồng bộ hoàn toàn với 4 trạng thái gieo chậm: idle -> rolling (3s) -> decelerating (1s) -> holding (3s+).
 */
export function BluePipDice3D({
  value,
  motion = 'idle',
  justLanded = false,
  className = 'w-16 h-16',
}: {
  value: number;
  motion?: TreasureDiceMotion;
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
      aria-label={`Xúc xắc xanh dương hiển thị ${safeVal} chấm trắng`}
    >
      {motion === 'holding' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-1.5 rounded-2xl bg-sky-300/55 blur-sm"
        />
      )}
      <svg
        viewBox="0 0 112 112"
        preserveAspectRatio="xMidYMid meet"
        className={`relative w-full h-full drop-shadow-md will-change-transform ${animClass}`}
      >
        <defs>
          <linearGradient id={`blueDieFace-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="55%" stopColor="#0EA5E9" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>
          <linearGradient id={`blueDieBase-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#0369A1" />
            <stop offset="100%" stopColor="#0C4A6E" />
          </linearGradient>
        </defs>

        {/* Đế nổi 3D xanh đậm */}
        <rect
          x="8"
          y="14"
          width="96"
          height="92"
          rx="22"
          fill={`url(#blueDieBase-${uid})`}
          stroke="#075985"
          strokeWidth="2.5"
        />
        {/* Mặt trên xanh dương tươi sáng như SGK */}
        <rect
          x="8"
          y="6"
          width="96"
          height="92"
          rx="22"
          fill={`url(#blueDieFace-${uid})`}
          stroke="#E0F2FE"
          strokeWidth="2.5"
        />
        {/* Ánh bóng mềm phía trên mặt xúc xắc */}
        <path
          d="M24 14 H88 C94 14 98 18 98 24 V30 C82 23 36 22 14 31 V24 C14 18 18 14 24 14 Z"
          fill="#FFFFFF"
          fillOpacity="0.22"
        />

        {/* Các chấm tròn màu trắng nổi bật, dễ đếm cho học sinh lớp 1 */}
        {pips.map(([cx, cy], idx) => (
          <g key={`pip-${safeVal}-${idx}`}>
            <circle cx={cx + 6} cy={cy + 3.5} r="8.6" fill="#075985" fillOpacity="0.32" />
            <circle cx={cx + 6} cy={cy + 2} r="8.4" fill="#FFFFFF" />
          </g>
        ))}
      </svg>
    </div>
  );
}

/**
 * Nhóm SVG vẽ 2 chiếc tàu thám hiểm khác màu hoàn toàn trên toàn thân:
 * - left (Học sinh / Đội Gà Con): TÀU ĐỎ CAM (thân đỏ cam, buồm vàng cam, cờ đỏ).
 * - right (TOBI / Đội Thỏ Trắng): TÀU XANH DƯƠNG (thân xanh dương, buồm xanh da trời, cờ xanh đậm).
 */
function ExplorerShipGroup({
  side,
  active = false,
  bobbing = false,
  badgeLabel,
}: {
  side: TreasurePlayerSide;
  active?: boolean;
  bobbing?: boolean;
  badgeLabel?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const isOrangeRed = side === 'left';

  const hullTop = isOrangeRed ? '#FB923C' : '#3B82F6';
  const hullMid = isOrangeRed ? '#EA580C' : '#2563EB';
  const hullBot = isOrangeRed ? '#C2410C' : '#1D4ED8';
  const hullStroke = isOrangeRed ? '#7C2D12' : '#1E3A8A';
  const railColor = isOrangeRed ? '#FED7AA' : '#BFDBFE';
  const sailLight = isOrangeRed ? '#FEF08A' : '#E0F2FE';
  const sailMain = isOrangeRed ? '#F59E0B' : '#38BDF8';
  const sailStroke = isOrangeRed ? '#B45309' : '#0369A1';
  const flagFill = isOrangeRed ? '#DC2626' : '#1E3A8A';
  const haloColor = isOrangeRed ? '#FFEDD5' : '#DBEAFE';

  return (
    <g className={bobbing ? 'animate-ship-bob' : undefined}>
      <defs>
        <linearGradient id={`hullGrad-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={hullTop} />
          <stop offset="52%" stopColor={hullMid} />
          <stop offset="100%" stopColor={hullBot} />
        </linearGradient>
        <linearGradient id={`sailGrad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={sailLight} />
          <stop offset="100%" stopColor={sailMain} />
        </linearGradient>
      </defs>

      {/* Vòng sáng nhận diện tàu đang đến lượt */}
      {active && (
        <ellipse
          cx="44"
          cy="66"
          rx="34"
          ry="10"
          fill={haloColor}
          fillOpacity="0.88"
          stroke={hullMid}
          strokeWidth="2.2"
        />
      )}

      {/* Gợn sóng trắng nhẹ dưới đáy tàu */}
      <path
        d="M12 66 Q26 62 44 66 Q62 70 76 65"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="3.2"
        strokeLinecap="round"
        opacity="0.92"
      />

      {/* Cột buồm chính */}
      <rect
        x="40"
        y="12"
        width="5"
        height="42"
        rx="2.5"
        fill="#78350F"
        stroke="#451A03"
        strokeWidth="1.2"
      />

      {/* Cờ nhận diện đỉnh cột buồm */}
      <path
        d="M44 12 L68 18.5 L44 25 Z"
        fill={flagFill}
        stroke="#FFFFFF"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />

      {/* Cánh buồm sau (trái) */}
      <path
        d="M40 20 C24 24 18 38 22 49 L40 49 Z"
        fill={`url(#sailGrad-${uid})`}
        stroke={sailStroke}
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Cánh buồm chính (phải) căng gió */}
      <path
        d="M45 18 C64 23 70 37 64 49 L45 49 Z"
        fill={`url(#sailGrad-${uid})`}
        stroke={sailStroke}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Đường trang trí nổi bật trên cánh buồm chính */}
      <path
        d="M46 35 Q56 34 65 37"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.72"
      />

      {/* Thân tàu hoạt hình bầu bĩnh toàn màu đồng bộ */}
      <path
        d="M11 49 H77 C74 61 63 66 44 66 C25 66 14 61 11 49 Z"
        fill={`url(#hullGrad-${uid})`}
        stroke={hullStroke}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      {/* Viền boong tàu sáng rõ */}
      <rect
        x="10"
        y="46.5"
        width="68"
        height="5.5"
        rx="2.75"
        fill={railColor}
        stroke={hullStroke}
        strokeWidth="1.8"
      />

      {/* 3 ô cửa tròn đáng yêu trên thân tàu */}
      <circle cx="28" cy="57.5" r="3.4" fill="#FFFFFF" stroke={hullStroke} strokeWidth="1.5" />
      <circle cx="44" cy="57.5" r="3.4" fill="#FFFFFF" stroke={hullStroke} strokeWidth="1.5" />
      <circle cx="60" cy="57.5" r="3.4" fill="#FFFFFF" stroke={hullStroke} strokeWidth="1.5" />

      {/* Nhãn tên ngắn gọn tùy chọn phía dưới đáy tàu */}
      {badgeLabel && (
        <g transform="translate(44, 75)">
          <rect
            x="-20"
            y="-8"
            width="40"
            height="15"
            rx="7.5"
            fill={hullMid}
            stroke="#FFFFFF"
            strokeWidth="1.6"
          />
          <text
            x="0"
            y="2.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="9.5"
            fontWeight="900"
            fontFamily="Nunito, system-ui, sans-serif"
          >
            {badgeLabel}
          </text>
        </g>
      )}
    </g>
  );
}

/** Biểu tượng tàu thám hiểm độc lập dùng ở thẻ người chơi trái/phải và màn hình chiến thắng */
export function ExplorerShipSvg({
  side,
  active = false,
  bobbing = false,
  badgeLabel,
  className = 'w-12 h-11',
}: {
  side: TreasurePlayerSide;
  active?: boolean;
  bobbing?: boolean;
  badgeLabel?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 88 86"
      preserveAspectRatio="xMidYMid meet"
      className={`select-none overflow-visible ${className}`}
      aria-hidden="true"
    >
      <ExplorerShipGroup side={side} active={active} bobbing={bobbing} badgeLabel={badgeLabel} />
    </svg>
  );
}

/**
 * Rương kho báu hoạt hình: đóng nắp trong quá trình chơi, từ từ mở nắp bung đồng tiền vàng lấp lánh khi thắng!
 */
export function TreasureChestSvg({
  opened = false,
  className = 'w-16 h-16',
}: {
  opened?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      viewBox="0 0 100 92"
      preserveAspectRatio="xMidYMid meet"
      className={`select-none overflow-visible ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`chestWood-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
        <linearGradient id={`chestGold-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#CA8A04" />
        </linearGradient>
      </defs>

      {/* Hào quang kho báu khi rương mở */}
      {opened && (
        <ellipse cx="50" cy="44" rx="44" ry="30" fill="#FEF08A" fillOpacity="0.6" />
      )}

      {/* Nắp rương (ngả mở ra phía sau khi opened=true) */}
      <g
        style={{
          transformOrigin: '50px 44px',
          transform: opened ? 'translateY(-14px) rotate(-18deg) scaleY(0.84)' : 'none',
          transition: 'transform 0.7s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <path
          d="M16 44 C16 24 30 18 50 18 C70 18 84 24 84 44 Z"
          fill={`url(#chestWood-${uid})`}
          stroke="#78350F"
          strokeWidth="3"
        />
        <rect x="26" y="19" width="8" height="25" fill={`url(#chestGold-${uid})`} stroke="#92400E" strokeWidth="1.4" />
        <rect x="66" y="19" width="8" height="25" fill={`url(#chestGold-${uid})`} stroke="#92400E" strokeWidth="1.4" />
      </g>

      {/* Núi đồng tiền vàng & ngọc lấp lánh bật lên khi mở rương */}
      {opened && (
        <g>
          <circle cx="34" cy="43" r="6.5" fill={`url(#chestGold-${uid})`} stroke="#A16207" strokeWidth="1.5" />
          <circle cx="46" cy="40" r="7.5" fill={`url(#chestGold-${uid})`} stroke="#A16207" strokeWidth="1.5" />
          <circle cx="58" cy="41" r="7" fill={`url(#chestGold-${uid})`} stroke="#A16207" strokeWidth="1.5" />
          <circle cx="67" cy="44" r="6" fill={`url(#chestGold-${uid})`} stroke="#A16207" strokeWidth="1.5" />
          <circle cx="40" cy="34" r="5.5" fill="#FDE047" stroke="#A16207" strokeWidth="1.4" className="animate-coin-float" />
          <circle cx="53" cy="31" r="6" fill="#FEF08A" stroke="#A16207" strokeWidth="1.4" className="animate-coin-float" />
          <circle cx="64" cy="35" r="5" fill="#FACC15" stroke="#A16207" strokeWidth="1.4" className="animate-coin-float" />
          {/* Tia sao lấp lánh */}
          <path d="M24 20 L26 26 L32 28 L26 30 L24 36 L22 30 L16 28 L22 26 Z" fill="#FDE047" />
          <path d="M78 16 L80 22 L86 24 L80 26 L78 32 L76 26 L70 24 L76 22 Z" fill="#FACC15" />
          <path d="M51 8 L52.5 13 L57.5 14.5 L52.5 16 L51 21 L49.5 16 L44.5 14.5 L49.5 13 Z" fill="#FFFFFF" />
        </g>
      )}

      {/* Thân rương kho báu */}
      <rect
        x="16"
        y="44"
        width="68"
        height="36"
        rx="7"
        fill={`url(#chestWood-${uid})`}
        stroke="#78350F"
        strokeWidth="3"
      />
      {/* Viền đai vàng */}
      <rect x="26" y="44" width="8" height="36" fill={`url(#chestGold-${uid})`} stroke="#92400E" strokeWidth="1.4" />
      <rect x="66" y="44" width="8" height="36" fill={`url(#chestGold-${uid})`} stroke="#92400E" strokeWidth="1.4" />
      <rect x="16" y="42" width="68" height="7" rx="3" fill={`url(#chestGold-${uid})`} stroke="#92400E" strokeWidth="1.6" />
      {/* Ổ khóa vàng ở chính giữa */}
      <rect x="43" y="47" width="14" height="14" rx="4" fill="#FDE047" stroke="#92400E" strokeWidth="2" />
      <circle cx="50" cy="54" r="2.5" fill="#78350F" />
    </svg>
  );
}

/** Tính vị trí SVG (x, y) đặt mỗi chiếc tàu để KHÔNG BAO GIỜ che khuất chữ số hay mũi tên */
function getShipPawnCoord(
  cellIndex: number,
  side: TreasurePlayerSide,
  sameCell: boolean
): { x: number; y: number } {
  const cell = getTreasureCell(cellIndex);

  if (cell.kind === 'start') {
    return side === 'left'
      ? { x: cell.x - 36, y: cell.y - 52 }
      : { x: cell.x + 28, y: cell.y - 58 };
  }

  if (cell.kind === 'finish') {
    return side === 'left'
      ? { x: cell.x - 48, y: cell.y - 30 }
      : { x: cell.x + 48, y: cell.y - 30 };
  }

  const baseX = cell.x + cell.pawnAnchor.dx;
  const baseY = cell.y + cell.pawnAnchor.dy;

  if (!sameCell) {
    return { x: baseX, y: baseY };
  }

  // Hai tàu cùng 1 ô: tách lệch rõ sang 2 bên
  const offsetX = side === 'left' ? -24 : 24;
  return { x: baseX + offsetX, y: baseY + (side === 'left' ? -2 : 4) };
}

interface TreasureOceanBoardSvgProps {
  level?: 'basic' | 'advanced';
  leftPos: number;
  rightPos: number;
  activeTurn: TreasurePlayerSide;
  highlightedCellIndex: number | null;
  activeArrowId: string | null;
  movingSide: TreasurePlayerSide | null;
  chestOpened: boolean;
  leftBadgeLabel: string;
  rightBadgeLabel: string;
}

/**
 * Bàn chơi đại dương SVG toàn cảnh "HÀNH TRÌNH KHÁM PHÁ ĐẢO GIẤU VÀNG" (viewBox 940 x 720):
 * - Bám sát 100% 40 ô, thứ tự số/phép tính, 4 ô tam giác xanh, 4 mũi tên cong và hình minh họa SGK.
 * - Phóng to tối đa các ô số (r = 32.5, chữ số 34px) hoặc ô phép tính nâng cao (82x54 bo góc, 1 dòng rõ nét).
 * - Tự co giãn chuẩn tỉ lệ bằng SVG viewBox + preserveAspectRatio (không bao giờ cắt xén hay biến dạng).
 */
export function TreasureOceanBoardSvg({
  level = 'basic',
  leftPos,
  rightPos,
  activeTurn,
  highlightedCellIndex,
  activeArrowId,
  movingSide,
  chestOpened,
  leftBadgeLabel,
  rightBadgeLabel,
}: TreasureOceanBoardSvgProps) {
  const uid = useId().replace(/:/g, '');

  const sameCell = leftPos === rightPos;
  const leftCoord = getShipPawnCoord(leftPos, 'left', sameCell);
  const rightCoord = getShipPawnCoord(rightPos, 'right', sameCell);

  // Đường biển nối tuần tự 40 ô theo đúng cấu trúc chữ S trong SGK
  const seaRoutePoints = useMemo(
    () => SGK_TREASURE_PATH_CELLS.map((c) => `${c.x},${c.y}`).join(' '),
    []
  );

  const arrowGeometries = useMemo(
    () =>
      SGK_TRIANGLE_ARROWS.map((arrow) => ({
        arrow,
        geo: buildArrowPathGeometry(arrow),
      })),
    []
  );

  return (
    <svg
      viewBox={`0 0 ${TREASURE_BOARD_VIEWBOX.width} ${TREASURE_BOARD_VIEWBOX.height}`}
      preserveAspectRatio="xMidYMid meet"
      className="w-full h-full select-none block"
      role="img"
      aria-label="Bản đồ đại dương Đường đến Đảo giấu vàng gồm 40 ô theo sách giáo khoa Toán 1"
    >
      <defs>
        <linearGradient id={`oceanBg-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#E0F7FA" />
          <stop offset="45%" stopColor="#BAE6FD" />
          <stop offset="100%" stopColor="#7DD3FC" />
        </linearGradient>
        <radialGradient id={`sunShimmer-${uid}`} cx="85%" cy="12%" r="48%">
          <stop offset="0%" stopColor="#FEF9C3" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#FEF9C3" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`islandSand-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id={`startIsland-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#BBF7D0" />
          <stop offset="100%" stopColor="#4ADE80" />
        </linearGradient>

        {/* Đầu mũi tên phóng to sắc nét cho 4 mũi tên ô tam giác xanh */}
        <marker
          id={`arrowHeadDefault-${uid}`}
          viewBox="0 0 12 12"
          refX="9"
          refY="6"
          markerWidth="8.5"
          markerHeight="8.5"
          orient="auto"
        >
          <path d="M1 1 L11 6 L1 11 L3.4 6 Z" fill="#0F766E" />
        </marker>
        <marker
          id={`arrowHeadForwardActive-${uid}`}
          viewBox="0 0 12 12"
          refX="9"
          refY="6"
          markerWidth="10"
          markerHeight="10"
          orient="auto"
        >
          <path d="M1 1 L11 6 L1 11 L3.4 6 Z" fill="#15803D" />
        </marker>
        <marker
          id={`arrowHeadBackActive-${uid}`}
          viewBox="0 0 12 12"
          refX="9"
          refY="6"
          markerWidth="10"
          markerHeight="10"
          orient="auto"
        >
          <path d="M1 1 L11 6 L1 11 L3.4 6 Z" fill="#EA580C" />
        </marker>
      </defs>

      {/* 1. NỀN ĐẠI DƯƠNG XANH TRONG TƯƠI SÁNG */}
      <rect
        x="0"
        y="0"
        width={TREASURE_BOARD_VIEWBOX.width}
        height={TREASURE_BOARD_VIEWBOX.height}
        rx="24"
        fill={`url(#oceanBg-${uid})`}
      />
      <rect
        x="0"
        y="0"
        width={TREASURE_BOARD_VIEWBOX.width}
        height={TREASURE_BOARD_VIEWBOX.height}
        rx="24"
        fill={`url(#sunShimmer-${uid})`}
      />

      {/* Các gợn sóng nhẹ nhàng ở vùng nước trống */}
      <g fill="none" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" opacity="0.45">
        <path d="M34 114 Q52 104 70 114 Q88 124 106 114" />
        <path d="M848 340 Q866 330 884 340 Q902 350 920 340" />
        <path d="M826 656 Q846 646 866 656 Q886 666 906 656" />
        <path d="M244 686 Q264 676 284 686 Q304 696 324 686" />
        <path d="M446 686 Q466 676 486 686 Q506 696 526 686" />
      </g>

      {/* 2. CÁC CHI TIẾT MINH HỌA SGK THU GỌN NHẸ NHÀNG TRONG LÒNG VÒNG CUNG (ƯU TIÊN TỐI ĐA Ô SỐ) */}

      {/* 2a. Hòn đảo cây dừa & 2 vây cá nhỏ giữa vòng trên phải */}
      <g transform="translate(716, 170) scale(0.76)" opacity="0.95">
        <ellipse cx="0" cy="22" rx="70" ry="21" fill="#38BDF8" fillOpacity="0.3" />
        <ellipse cx="0" cy="18" rx="44" ry="15" fill={`url(#islandSand-${uid})`} stroke="#D97706" strokeWidth="2" />
        <path d="M-54 20 Q-47 8 -38 19 Z" fill="#0284C7" />
        <path d="M38 12 Q46 0 54 12 Z" fill="#0284C7" />
        <path d="M0 14 Q-6 -14 4 -40" fill="none" stroke="#92400E" strokeWidth="8.5" strokeLinecap="round" />
        <path d="M4 -40 Q-24 -52 -42 -32 Q-18 -34 4 -40 Z" fill="#16A34A" />
        <path d="M4 -40 Q32 -52 46 -28 Q22 -32 4 -40 Z" fill="#22C55E" />
        <path d="M4 -40 Q-12 -68 8 -64 Q12 -50 4 -40 Z" fill="#4ADE80" />
        <path d="M4 -40 Q24 -62 36 -50 Q18 -44 4 -40 Z" fill="#15803D" />
        <path d="M4 -40 Q-26 -34 -34 -18 Q-14 -24 4 -40 Z" fill="#15803D" />
        <circle cx="-2" cy="-34" r="4" fill="#78350F" />
        <circle cx="7" cy="-33" r="4" fill="#78350F" />
      </g>

      {/* 2b. Chú bạch tuộc hồng hoạt hình giữa vòng giữa trái */}
      <g transform="translate(274, 358) scale(0.76)" opacity="0.95">
        <ellipse cx="0" cy="26" rx="64" ry="16" fill="#38BDF8" fillOpacity="0.3" />
        <g fill="none" stroke="#EC4899" strokeWidth="6.8" strokeLinecap="round">
          <path d="M-16 14 Q-40 18 -52 4" />
          <path d="M-14 20 Q-32 30 -46 25" />
          <path d="M-6 22 Q-12 35 -20 35" />
          <path d="M8 22 Q18 35 28 31" />
          <path d="M16 18 Q36 25 50 14" />
          <path d="M16 10 Q36 4 44 -10" />
        </g>
        <ellipse cx="0" cy="2" rx="23" ry="21" fill="#F472B6" stroke="#DB2777" strokeWidth="2.4" />
        <path d="M-12 -18 Q0 -29 12 -18 Z" fill="#0284C7" stroke="#075985" strokeWidth="1.8" />
        <circle cx="-8" cy="2" r="4.4" fill="#FFFFFF" />
        <circle cx="8" cy="2" r="4.4" fill="#FFFFFF" />
        <circle cx="-7" cy="2.5" r="2.3" fill="#1E293B" />
        <circle cx="9" cy="2.5" r="2.3" fill="#1E293B" />
        <path d="M-6 11 Q0 16 6 11" fill="none" stroke="#831843" strokeWidth="2.2" strokeLinecap="round" />
      </g>

      {/* 2c. Con tàu cướp biển hoạt hình vui nhộn giữa vòng dưới phải */}
      <g transform="translate(668, 514) scale(0.78)" opacity="0.95">
        <ellipse cx="0" cy="25" rx="64" ry="14" fill="#38BDF8" fillOpacity="0.32" />
        <rect x="-3" y="-34" width="5" height="42" fill="#78350F" />
        <rect x="20" y="-25" width="4" height="33" fill="#78350F" />
        <rect x="-24" y="-23" width="4" height="31" fill="#78350F" />
        <path d="M-16 -23 Q0 -27 16 -23 L14 2 Q0 -2 -14 2 Z" fill="#475569" stroke="#1E293B" strokeWidth="1.8" />
        <path d="M18 -17 Q28 -19 38 -15 L36 0 Q27 -2 18 0 Z" fill="#64748B" stroke="#1E293B" strokeWidth="1.6" />
        <path d="M-36 -15 Q-26 -18 -18 -15 L-18 0 Q-27 -2 -34 0 Z" fill="#64748B" stroke="#1E293B" strokeWidth="1.6" />
        <path d="M0 -17 L2.5 -11 L9 -10.5 L4 -6.5 L5.5 0 L0 -3.5 L-5.5 0 L-4 -6.5 L-9 -10.5 L-2.5 -11 Z" fill="#F8FAFC" />
        <path d="M0 -34 L16 -30 L0 -26 Z" fill="#1E293B" />
        <path d="M-42 2 H44 C38 20 24 25 0 25 C-24 25 -38 20 -42 2 Z" fill="#B45309" stroke="#78350F" strokeWidth="2.4" />
        <circle cx="-18" cy="13" r="3" fill="#FEF08A" />
        <circle cx="0" cy="13" r="3" fill="#FEF08A" />
        <circle cx="18" cy="13" r="3" fill="#FEF08A" />
      </g>

      {/* 3. ĐƯỜNG NỐI TUẦN TỰ 40 Ô */}
      <polyline
        points={seaRoutePoints}
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="12"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.7"
      />
      <polyline
        points={seaRoutePoints}
        fill="none"
        stroke="#F59E0B"
        strokeWidth="4.6"
        strokeDasharray="9 8"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.78"
      />

      {/* 4. BỐN MŨI TÊN CONG PHÓNG TO RÕ NÉT CỦA 4 Ô TAM GIÁC XANH */}
      <g>
        {arrowGeometries.map(({ arrow, geo }) => {
          const isActive = activeArrowId === arrow.id;
          const isForward = arrow.direction === 'forward';
          const activeStroke = isForward ? '#15803D' : '#EA580C';
          const activeGlow = isForward ? '#86EFAC' : '#FDBA74';

          return (
            <g key={arrow.id}>
              {/* Viền sáng nền giúp mũi tên tách nổi bật trên mặt nước */}
              <path
                d={geo.d}
                fill="none"
                stroke={isActive ? activeGlow : '#FFFFFF'}
                strokeWidth={isActive ? 14 : 8.5}
                strokeLinecap="round"
                opacity={isActive ? 0.9 : 0.65}
              />
              <path
                d={geo.d}
                fill="none"
                stroke={isActive ? activeStroke : '#0F766E'}
                strokeWidth={isActive ? 6.4 : 4.6}
                strokeDasharray={isActive ? '12 7' : undefined}
                strokeLinecap="round"
                markerEnd={
                  isActive
                    ? isForward
                      ? `url(#arrowHeadForwardActive-${uid})`
                      : `url(#arrowHeadBackActive-${uid})`
                    : `url(#arrowHeadDefault-${uid})`
                }
              />
            </g>
          );
        })}
      </g>

      {/* 5. VẼ TOÀN BỘ 40 Ô CHƠI PHÓNG TO RÕ NÉT (XUẤT PHÁT · 34 Ô SỐ r=32.5 · 4 Ô TAM GIÁC XANH · ĐẢO GIẤU VÀNG) */}
      {SGK_TREASURE_PATH_CELLS.map((cell) => {
        const isHighlighted = highlightedCellIndex === cell.index;

        if (cell.kind === 'start') {
          return (
            <g key={cell.id} transform={`translate(${cell.x}, ${cell.y})`}>
              <circle
                r="45"
                fill={`url(#startIsland-${uid})`}
                stroke="#15803D"
                strokeWidth="3.8"
              />
              <circle r="39" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeDasharray="5 4" opacity="0.88" />
              <text
                x="0"
                y="-5"
                textAnchor="middle"
                fill="#052E16"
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
                fill="#052E16"
                fontSize="18"
                fontWeight="900"
                fontFamily="Nunito, system-ui, sans-serif"
              >
                PHÁT
              </text>
            </g>
          );
        }

        if (cell.kind === 'finish') {
          return (
            <g key={cell.id} transform={`translate(${cell.x}, ${cell.y})`}>
              <ellipse
                cx="0"
                cy="12"
                rx="66"
                ry="46"
                fill="#FEF08A"
                stroke="#D97706"
                strokeWidth="4"
              />
              <ellipse
                cx="0"
                cy="10"
                rx="58"
                ry="38"
                fill={`url(#islandSand-${uid})`}
                opacity="0.32"
              />
              <g transform="translate(-32, -52)">
                <svg width="64" height="60" viewBox="0 0 100 92" className="overflow-visible">
                  <TreasureChestSvg opened={chestOpened} className="w-full h-full" />
                </svg>
              </g>
              <text
                x="0"
                y="18"
                textAnchor="middle"
                fill="#991B1B"
                fontSize="17"
                fontWeight="900"
                fontFamily="Nunito, system-ui, sans-serif"
              >
                ĐẢO GIẤU
              </text>
              <text
                x="0"
                y="38"
                textAnchor="middle"
                fill="#991B1B"
                fontSize="17"
                fontWeight="900"
                fontFamily="Nunito, system-ui, sans-serif"
              >
                VÀNG
              </text>
            </g>
          );
        }

        if (cell.kind === 'triangle') {
          const isActiveTri =
            isHighlighted || (activeArrowId !== null && cell.arrowId === activeArrowId);
          return (
            <g key={cell.id} transform={`translate(${cell.x}, ${cell.y})`}>
              {isActiveTri && (
                <circle r="43" fill="#4ADE80" fillOpacity="0.52" />
              )}
              <circle
                r="34.5"
                fill={isActiveTri ? '#DCFCE7' : '#FFFFFF'}
                stroke={isActiveTri ? '#16A34A' : '#F59E0B'}
                strokeWidth={isActiveTri ? 4.8 : 3.6}
              />
              {/* Hình tam giác xanh lá phóng to rõ nét */}
              <polygon
                points="0,-19.5 19.5,14.5 -19.5,14.5"
                fill="#22C55E"
                stroke="#15803D"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
            </g>
          );
        }

        // Ô SỐ (Mức Cơ bản) hoặc Ô PHÉP TÍNH (Mức Nâng cao)
        const numVal = getTreasureCellValue(cell.id);
        const exprItem = level === 'advanced' ? getTreasureCellExpression(cell.id) : null;

        if (level === 'advanced' && exprItem) {
          const exprText = exprItem.expression;
          const exprFontSize = exprText.length >= 7 ? 24 : 26.5;
          return (
            <g key={cell.id} transform={`translate(${cell.x}, ${cell.y})`}>
              {isHighlighted && (
                <>
                  <rect
                    x="-48.5"
                    y="-34"
                    width="97"
                    height="68"
                    rx="26"
                    fill="#FDE047"
                    fillOpacity="0.68"
                  />
                  <rect
                    x="-44.5"
                    y="-30"
                    width="89"
                    height="60"
                    rx="24"
                    fill="none"
                    stroke="#F97316"
                    strokeWidth="2.8"
                    strokeDasharray="6 4"
                  />
                </>
              )}
              <rect
                x="-41"
                y="-27"
                width="82"
                height="54"
                rx="22"
                fill={isHighlighted ? '#FEF08A' : '#FFFFFF'}
                stroke={isHighlighted ? '#EA580C' : '#F59E0B'}
                strokeWidth={isHighlighted ? 4.6 : 3.5}
              />
              <text
                x="0"
                y="1"
                textAnchor="middle"
                dominantBaseline="central"
                fill={isHighlighted ? '#7C2D12' : '#0F172A'}
                fontSize={exprFontSize}
                fontWeight="900"
                letterSpacing="-0.5"
                fontFamily="Nunito, system-ui, sans-serif"
              >
                {exprText}
              </text>
            </g>
          );
        }

        return (
          <g key={cell.id} transform={`translate(${cell.x}, ${cell.y})`}>
            {isHighlighted && (
              <>
                <circle r="44" fill="#FDE047" fillOpacity="0.68" />
                <circle r="39" fill="none" stroke="#F97316" strokeWidth="2.8" strokeDasharray="6 4" />
              </>
            )}
            <circle
              r="34.5"
              fill={isHighlighted ? '#FEF08A' : '#FFFFFF'}
              stroke={isHighlighted ? '#EA580C' : '#F59E0B'}
              strokeWidth={isHighlighted ? 4.8 : 3.6}
            />
            <text
              x="0"
              y="1"
              textAnchor="middle"
              dominantBaseline="central"
              fill={isHighlighted ? '#7C2D12' : '#0F172A'}
              fontSize="42"
              fontWeight="900"
              fontFamily="Nunito, system-ui, sans-serif"
            >
              {numVal}
            </text>
          </g>
        );
      })}

      {/* 6. HAI QUÂN TÀU THÁM HIỂM (TÀU ĐỎ CAM & TÀU XANH DƯƠNG) DI CHUYỂN MƯỢT MÀ KHÔNG CHE SỐ */}
      {activeTurn === 'left' ? (
        <>
          <g
            style={{
              transform: `translate(${(rightCoord.x - 27).toFixed(1)}px, ${(rightCoord.y - 27).toFixed(1)}px) scale(0.62)`,
              transition: 'transform 0.52s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <ExplorerShipGroup
              side="right"
              active={false}
              bobbing={movingSide === 'right'}
              badgeLabel={rightBadgeLabel}
            />
          </g>
          <g
            style={{
              transform: `translate(${(leftCoord.x - 29).toFixed(1)}px, ${(leftCoord.y - 29).toFixed(1)}px) scale(0.67)`,
              transition: 'transform 0.52s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <ExplorerShipGroup
              side="left"
              active
              bobbing={movingSide === 'left'}
              badgeLabel={leftBadgeLabel}
            />
          </g>
        </>
      ) : (
        <>
          <g
            style={{
              transform: `translate(${(leftCoord.x - 27).toFixed(1)}px, ${(leftCoord.y - 27).toFixed(1)}px) scale(0.62)`,
              transition: 'transform 0.52s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <ExplorerShipGroup
              side="left"
              active={false}
              bobbing={movingSide === 'left'}
              badgeLabel={leftBadgeLabel}
            />
          </g>
          <g
            style={{
              transform: `translate(${(rightCoord.x - 29).toFixed(1)}px, ${(rightCoord.y - 29).toFixed(1)}px) scale(0.67)`,
              transition: 'transform 0.52s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <ExplorerShipGroup
              side="right"
              active
              bobbing={movingSide === 'right'}
              badgeLabel={rightBadgeLabel}
            />
          </g>
        </>
      )}
    </svg>
  );
}
