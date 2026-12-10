import { useId } from 'react';
import type { DifficultyLevel } from '../../types/game';
import {
  BOARD_COLS,
  BOARD_ROWS,
  CELL_H,
  CELL_W,
  getCellOrigin,
  getPieceAnchor,
  SVG_HEIGHT,
  SVG_PADDING_X,
  SVG_PADDING_Y,
  SVG_WIDTH,
  TAP2_ADVANCED_BOARD_CELL_BY_INDEX,
  TAP2_BOARD_CELLS_GRID,
  TAP2_LADDER_GEOMETRIES,
  TAP2_SLIDE_GEOMETRIES,
  type LadderGeometry,
  type SlideGeometry,
} from './boardData';
import type { Point2D, Tap2DiceMotion, Tap2PlayerSide, Tap2SpecialLinkId } from './types';

export interface Tap2PieceMotionOverride {
  side: Tap2PlayerSide;
  x: number;
  y: number;
  scale?: number;
  tiltDeg?: number;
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
    [28, 24],
    [72, 24],
    [28, 50],
    [72, 50],
    [28, 76],
    [72, 76],
  ],
};

/**
 * Xúc xắc 3D màu trắng với chấm tròn xanh đậm / đen rõ nét theo SGK Tập hai.
 * Không ghi số cạnh xúc xắc để học sinh tự quan sát và đếm số chấm.
 */
export function WhitePipDice3D({
  value,
  motion = 'idle',
  justLanded = false,
  className = 'w-16 h-16 sm:w-20 sm:h-20',
}: {
  value: number;
  motion?: Tap2DiceMotion;
  justLanded?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const pips = DIE_PIPS[value] ?? DIE_PIPS[1];

  const motionClass =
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
      aria-label={`Mặt xúc xắc trắng có ${value} chấm`}
    >
      <svg
        viewBox="0 0 116 116"
        preserveAspectRatio="xMidYMid meet"
        className={`w-full h-full drop-shadow-md will-change-transform ${motionClass}`}
      >
        <defs>
          <linearGradient id={`tap2WhiteDieFace_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="65%" stopColor="#F8FAFC" />
            <stop offset="100%" stopColor="#E2E8F0" />
          </linearGradient>
        </defs>
        {/* Vòng sáng nhẹ khi đang giữ kết quả cho bé đếm chấm */}
        {motion === 'holding' && (
          <rect
            x="3"
            y="2"
            width="110"
            height="110"
            rx="26"
            fill="none"
            stroke="#F59E0B"
            strokeWidth="4"
            strokeOpacity="0.88"
          />
        )}
        {/* Cạnh nổi 3D xám xanh phía dưới và bên phải */}
        <rect x="10" y="14" width="96" height="94" rx="22" fill="#94A3B8" />
        {/* Mặt trên màu trắng sáng */}
        <rect
          x="10"
          y="7"
          width="96"
          height="94"
          rx="22"
          fill={`url(#tap2WhiteDieFace_${uid})`}
          stroke="#475569"
          strokeWidth="3.6"
        />
        <path
          d="M28 15 H86"
          stroke="#FFFFFF"
          strokeWidth="4"
          strokeLinecap="round"
          strokeOpacity="0.85"
        />
        {/* Các chấm tròn đậm nổi bật trên nền trắng */}
        {pips.map(([cx, cy], idx) => (
          <g key={idx}>
            <circle cx={cx + 8} cy={cy + 4.5} r="9.4" fill="#0F172A" fillOpacity="0.16" />
            <circle cx={cx + 8} cy={cy + 3.5} r="9.2" fill="#1E293B" />
          </g>
        ))}
      </svg>
    </div>
  );
}

/** Biểu tượng quân cờ trên thẻ thông tin người chơi / đội chơi */
export function Tap2PawnBadge({
  side,
  className = 'w-7 h-7',
}: {
  side: Tap2PlayerSide;
  className?: string;
}) {
  const isRedOrange = side === 'left';
  return (
    <svg viewBox="0 0 40 44" className={className} aria-hidden="true">
      <ellipse cx="20" cy="40" rx="12" ry="3.5" fill="#0F172A" fillOpacity="0.18" />
      <path
        d="M9 38 C9 29, 13 24, 20 24 C27 24, 31 29, 31 38 Z"
        fill={isRedOrange ? '#EA580C' : '#0284C7'}
        stroke="#FFFFFF"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle
        cx="20"
        cy="15"
        r="10.5"
        fill={isRedOrange ? '#FB923C' : '#38BDF8'}
        stroke="#FFFFFF"
        strokeWidth="2.6"
      />
      <circle cx="16.5" cy="14" r="1.7" fill="#0F172A" />
      <circle cx="23.5" cy="14" r="1.7" fill="#0F172A" />
      <path
        d="M16.5 18.2 Q20 21 23.5 18.2"
        stroke="#0F172A"
        strokeWidth="1.7"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

/** Vẽ 1 cầu trượt uốn cong màu xanh lá cây giống phong cách SGK */
function SvgGreenSlide({
  geom,
  highlighted,
}: {
  geom: SlideGeometry;
  highlighted: boolean;
}) {
  const d = `M ${geom.p0.x} ${geom.p0.y} C ${geom.cp1.x} ${geom.cp1.y}, ${geom.cp2.x} ${geom.cp2.y}, ${geom.p3.x} ${geom.p3.y}`;

  return (
    <g aria-label={`Cầu trượt ${geom.id === 'slide-1' ? '1' : '2'}`}>
      <path
        d={d}
        fill="none"
        stroke="#1E293B"
        strokeOpacity="0.12"
        strokeWidth={geom.width + 6}
        strokeLinecap="round"
        transform="translate(2, 4)"
      />
      <path
        d={d}
        fill="none"
        stroke={highlighted ? '#15803D' : '#4D7C0F'}
        strokeWidth={geom.width + 4}
        strokeLinecap="round"
      />
      <path
        d={d}
        fill="none"
        stroke={highlighted ? '#4ADE80' : '#84CC16'}
        strokeWidth={geom.width - 2}
        strokeLinecap="round"
      />
      <path
        d={d}
        fill="none"
        stroke="#BEF264"
        strokeWidth={geom.width - 12}
        strokeLinecap="round"
      />
      <path
        d={d}
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.48"
        strokeWidth={3}
        strokeLinecap="round"
        strokeDasharray="16 14"
      />
    </g>
  );
}

/** Vẽ 1 cầu thang màu vàng có 2 thanh dọc và các bậc ngang rõ nét */
function SvgYellowLadder({
  geom,
  highlighted,
}: {
  geom: LadderGeometry;
  highlighted: boolean;
}) {
  const dx = geom.end.x - geom.start.x;
  const dy = geom.end.y - geom.start.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * (geom.width / 2);
  const ny = (dx / len) * (geom.width / 2);

  const leftStart: Point2D = { x: geom.start.x + nx, y: geom.start.y + ny };
  const leftEnd: Point2D = { x: geom.end.x + nx, y: geom.end.y + ny };
  const rightStart: Point2D = { x: geom.start.x - nx, y: geom.start.y - ny };
  const rightEnd: Point2D = { x: geom.end.x - nx, y: geom.end.y - ny };

  const rungs: Array<{ a: Point2D; b: Point2D }> = [];
  for (let i = 1; i <= geom.rungs; i++) {
    const t = i / (geom.rungs + 1);
    const cx = geom.start.x + dx * t;
    const cy = geom.start.y + dy * t;
    rungs.push({
      a: { x: cx + nx, y: cy + ny },
      b: { x: cx - nx, y: cy - ny },
    });
  }

  return (
    <g aria-label={`Cầu thang ${geom.id.replace('ladder-', '')}`}>
      <g transform="translate(2, 3)" opacity="0.13">
        <line
          x1={leftStart.x}
          y1={leftStart.y}
          x2={leftEnd.x}
          y2={leftEnd.y}
          stroke="#0F172A"
          strokeWidth="7.5"
          strokeLinecap="round"
        />
        <line
          x1={rightStart.x}
          y1={rightStart.y}
          x2={rightEnd.x}
          y2={rightEnd.y}
          stroke="#0F172A"
          strokeWidth="7.5"
          strokeLinecap="round"
        />
      </g>

      {rungs.map((r, idx) => (
        <g key={idx}>
          <line
            x1={r.a.x}
            y1={r.a.y}
            x2={r.b.x}
            y2={r.b.y}
            stroke={highlighted ? '#B45309' : '#A16207'}
            strokeWidth="7"
            strokeLinecap="round"
          />
          <line
            x1={r.a.x}
            y1={r.a.y}
            x2={r.b.x}
            y2={r.b.y}
            stroke={highlighted ? '#FEF08A' : '#FDE047'}
            strokeWidth="4.2"
            strokeLinecap="round"
          />
        </g>
      ))}

      {[
        { s: leftStart, e: leftEnd },
        { s: rightStart, e: rightEnd },
      ].map((rail, idx) => (
        <g key={idx}>
          <line
            x1={rail.s.x}
            y1={rail.s.y}
            x2={rail.e.x}
            y2={rail.e.y}
            stroke={highlighted ? '#B45309' : '#A16207'}
            strokeWidth="8"
            strokeLinecap="round"
          />
          <line
            x1={rail.s.x}
            y1={rail.s.y}
            x2={rail.e.x}
            y2={rail.e.y}
            stroke={highlighted ? '#FDE047' : '#FACC15'}
            strokeWidth="4.8"
            strokeLinecap="round"
          />
          <line
            x1={rail.s.x}
            y1={rail.s.y}
            x2={rail.e.x}
            y2={rail.e.y}
            stroke="#FEF9C3"
            strokeOpacity="0.65"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </g>
      ))}
    </g>
  );
}

/** Quân cờ trên bàn chơi SVG: Đỏ cam (Bé / Đội Gà Con) & Xanh dương (TOBI / Đội Thỏ Trắng) */
function SvgBoardPiece({
  side,
  x,
  y,
  active,
  scale = 1,
  tiltDeg = 0,
  label,
}: {
  side: Tap2PlayerSide;
  x: number;
  y: number;
  active: boolean;
  scale?: number;
  tiltDeg?: number;
  label: string;
}) {
  const isRedOrange = side === 'left';
  const mainFill = isRedOrange ? '#EA580C' : '#0284C7';
  const headFill = isRedOrange ? '#FB923C' : '#38BDF8';
  const haloStroke = isRedOrange ? '#F97316' : '#0EA5E9';

  return (
    <g
      transform={`translate(${x}, ${y}) rotate(${tiltDeg}) scale(${scale * 1.1})`}
      aria-label={`Quân cờ ${label}`}
    >
      {active && (
        <circle
          cx="0"
          cy="-2"
          r="19"
          fill={haloStroke}
          fillOpacity="0.2"
          stroke={haloStroke}
          strokeWidth="2.4"
          strokeDasharray="5 3"
        />
      )}
      <ellipse cx="0" cy="12" rx="11" ry="3.6" fill="#0F172A" fillOpacity="0.22" />
      <path
        d="M-10 10 C-10 2, -6 -2, 0 -2 C6 -2, 10 2, 10 10 Z"
        fill={mainFill}
        stroke="#FFFFFF"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle
        cx="0"
        cy="-9"
        r="10"
        fill={headFill}
        stroke="#FFFFFF"
        strokeWidth="2.5"
      />
      <circle cx="-3.3" cy="-10" r="1.6" fill="#0F172A" />
      <circle cx="3.3" cy="-10" r="1.6" fill="#0F172A" />
      <path
        d="M-3.2 -6 Q0 -3.4 3.2 -6"
        stroke="#0F172A"
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
      />
    </g>
  );
}

interface CauThangTap2BoardProps {
  level?: DifficultyLevel;
  leftIndex: number;
  rightIndex: number;
  activeTurn: Tap2PlayerSide;
  highlightedCellIndex: number | null;
  activeSpecialLinkId: Tap2SpecialLinkId | null;
  motionOverride: Tap2PieceMotionOverride | null;
  sparkleCellIndex: number | null;
  leftLabel: string;
  rightLabel: string;
}

/**
 * BÀN CHƠI SVG TƯƠNG TÁC CẦU THANG – CẦU TRƯỢT (TOÁN 1 – TẬP HAI)
 * Chính xác 100% theo SGK: 6 hàng × 5 cột = 30 ô zích zắc,
 * 3 cầu thang vàng (3→14, 17→26, 8→19) và 2 cầu trượt xanh lá (27→16, 18→9).
 * - Mức Cơ bản: 28 cặp số đặt chéo dưới-trái & trên-phải.
 * - Mức Nâng cao: 28 cặp phép tính cộng/trừ không nhớ phạm vi 100 xếp 2 dòng lớn, đậm, rõ nét.
 */
export function CauThangTap2Board({
  level = 'basic',
  leftIndex,
  rightIndex,
  activeTurn,
  highlightedCellIndex,
  activeSpecialLinkId,
  motionOverride,
  sparkleCellIndex,
  leftLabel,
  rightLabel,
}: CauThangTap2BoardProps) {
  const uid = useId().replace(/:/g, '');
  const sharedCell = leftIndex === rightIndex && motionOverride === null;

  const defaultLeftPos = getPieceAnchor(leftIndex, 'left', sharedCell, level);
  const defaultRightPos = getPieceAnchor(rightIndex, 'right', sharedCell, level);
  const restScale = level === 'advanced' ? 0.94 : 1;

  const leftPos =
    motionOverride?.side === 'left'
      ? {
          x: motionOverride.x,
          y: motionOverride.y,
          scale: motionOverride.scale ?? 1,
          tiltDeg: motionOverride.tiltDeg ?? 0,
        }
      : { x: defaultLeftPos.x, y: defaultLeftPos.y, scale: restScale, tiltDeg: 0 };

  const rightPos =
    motionOverride?.side === 'right'
      ? {
          x: motionOverride.x,
          y: motionOverride.y,
          scale: motionOverride.scale ?? 1,
          tiltDeg: motionOverride.tiltDeg ?? 0,
        }
      : { x: defaultRightPos.x, y: defaultRightPos.y, scale: restScale, tiltDeg: 0 };

  const boardRight = SVG_PADDING_X + CELL_W * BOARD_COLS;
  const boardBottom = SVG_PADDING_Y + CELL_H * BOARD_ROWS;

  // Tường ngăn cách hàng đậm + cửa mở zích zắc nét đứt theo SGK
  const rowBoundaries: Array<{ y: number; openCol: 1 | 5 }> = [
    { y: SVG_PADDING_Y + 1 * CELL_H, openCol: 1 },
    { y: SVG_PADDING_Y + 2 * CELL_H, openCol: 5 },
    { y: SVG_PADDING_Y + 3 * CELL_H, openCol: 1 },
    { y: SVG_PADDING_Y + 4 * CELL_H, openCol: 5 },
    { y: SVG_PADDING_Y + 5 * CELL_H, openCol: 1 },
  ];

  const startCellOrigin = getCellOrigin(6, 5);

  return (
    <svg
      viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
      preserveAspectRatio="xMidYMid meet"
      className="w-full h-full max-w-full max-h-full select-none drop-shadow-sm"
      role="img"
      aria-label="Bàn chơi Cầu thang – Cầu trượt Toán 1 Tập hai gồm 6 hàng 5 cột, 3 cầu thang và 2 cầu trượt"
    >
      <defs>
        <clipPath id={`tap2BoardClip_${uid}`}>
          <rect
            x={SVG_PADDING_X}
            y={SVG_PADDING_Y}
            width={CELL_W * BOARD_COLS}
            height={CELL_H * BOARD_ROWS}
            rx="18"
          />
        </clipPath>
      </defs>

      {/* Nền tổng thể bàn chơi trắng sạch */}
      <rect
        x={SVG_PADDING_X}
        y={SVG_PADDING_Y}
        width={CELL_W * BOARD_COLS}
        height={CELL_H * BOARD_ROWS}
        rx="18"
        fill="#FFFFFF"
      />

      {/* LỚP 1: Nền ô, khung nổi bật ô dừng, lưới cột nét đứt và tường zích zắc */}
      <g clipPath={`url(#tap2BoardClip_${uid})`}>
        {TAP2_BOARD_CELLS_GRID.map((cell) => {
          const origin = getCellOrigin(cell.row, cell.col);
          const isHighlighted = highlightedCellIndex === cell.index;
          const baseFill =
            cell.kind === 'finish'
              ? '#FEF9C3'
              : cell.kind === 'start'
                ? '#F0FDF4'
                : (cell.row + cell.col) % 2 === 0
                  ? '#FFFFFF'
                  : '#F8FCFF';

          return (
            <g key={`bg-${cell.index}`}>
              <rect
                x={origin.x}
                y={origin.y}
                width={CELL_W}
                height={CELL_H}
                fill={isHighlighted ? '#E0F2FE' : baseFill}
              />
              {isHighlighted && (
                <rect
                  x={origin.x + 3}
                  y={origin.y + 3}
                  width={CELL_W - 6}
                  height={CELL_H - 6}
                  rx="11"
                  fill="none"
                  stroke="#0284C7"
                  strokeWidth="3.4"
                />
              )}
            </g>
          );
        })}

        {/* Đường chia cột nét đứt */}
        {Array.from({ length: BOARD_COLS - 1 }, (_, i) => {
          const x = SVG_PADDING_X + (i + 1) * CELL_W;
          return (
            <line
              key={`vdiv-${i}`}
              x1={x}
              y1={SVG_PADDING_Y}
              x2={x}
              y2={boardBottom}
              stroke="#7DD3FC"
              strokeWidth="1.9"
              strokeDasharray="6 4"
            />
          );
        })}

        {/* Đường ngăn hàng: tường xanh đậm + cửa mở zích zắc */}
        {rowBoundaries.map((b, idx) => {
          const openStartX = SVG_PADDING_X + (b.openCol - 1) * CELL_W;
          const openEndX = openStartX + CELL_W;
          const solidStartX = b.openCol === 1 ? openEndX : SVG_PADDING_X;
          const solidEndX = b.openCol === 1 ? boardRight : openStartX;

          return (
            <g key={`hdiv-${idx}`}>
              <line
                x1={openStartX}
                y1={b.y}
                x2={openEndX}
                y2={b.y}
                stroke="#7DD3FC"
                strokeWidth="1.9"
                strokeDasharray="6 4"
              />
              <line
                x1={solidStartX}
                y1={b.y}
                x2={solidEndX}
                y2={b.y}
                stroke="#0369A1"
                strokeWidth="3.4"
              />
            </g>
          );
        })}
      </g>

      {/* Viền ngoài bàn chơi bo tròn xanh dương đậm giống SGK */}
      <rect
        x={SVG_PADDING_X}
        y={SVG_PADDING_Y}
        width={CELL_W * BOARD_COLS}
        height={CELL_H * BOARD_ROWS}
        rx="18"
        fill="none"
        stroke="#0284C7"
        strokeWidth="3.8"
      />

      {/* Ô XUẤT PHÁT + Mũi tên đỏ sang trái theo đúng SGK */}
      <g>
        <text
          x={startCellOrigin.x + 86}
          y={startCellOrigin.y + 42}
          textAnchor="middle"
          fill="#DC2626"
          fontSize="18"
          fontWeight="900"
          className="font-display"
        >
          XUẤT
        </text>
        <text
          x={startCellOrigin.x + 86}
          y={startCellOrigin.y + 62}
          textAnchor="middle"
          fill="#DC2626"
          fontSize="18"
          fontWeight="900"
          className="font-display"
        >
          PHÁT
        </text>
        <g aria-label="Hướng mũi tên xuất phát sang trái">
          <path
            d={`M ${startCellOrigin.x + 36} ${startCellOrigin.y + 47} H ${startCellOrigin.x + 12}`}
            stroke="#DC2626"
            strokeWidth="4.6"
            strokeLinecap="round"
          />
          <polygon
            points={`${startCellOrigin.x + 2},${startCellOrigin.y + 47} ${startCellOrigin.x + 17},${startCellOrigin.y + 39} ${startCellOrigin.x + 14},${startCellOrigin.y + 47} ${startCellOrigin.x + 17},${startCellOrigin.y + 55}`}
            fill="#DC2626"
          />
        </g>
      </g>

      {/* LỚP 2: 2 CẦU TRƯỢT XANH LÁ CÂY (Nằm dưới cầu thang và dưới các ô số) */}
      <SvgGreenSlide
        geom={TAP2_SLIDE_GEOMETRIES['slide-1']}
        highlighted={activeSpecialLinkId === 'slide-1'}
      />
      <SvgGreenSlide
        geom={TAP2_SLIDE_GEOMETRIES['slide-2']}
        highlighted={activeSpecialLinkId === 'slide-2'}
      />

      {/* LỚP 3: 3 CẦU THANG VÀNG (Nằm trên cầu trượt, dưới các ô số) */}
      <SvgYellowLadder
        geom={TAP2_LADDER_GEOMETRIES['ladder-1']}
        highlighted={activeSpecialLinkId === 'ladder-1'}
      />
      <SvgYellowLadder
        geom={TAP2_LADDER_GEOMETRIES['ladder-2']}
        highlighted={activeSpecialLinkId === 'ladder-2'}
      />
      <SvgYellowLadder
        geom={TAP2_LADDER_GEOMETRIES['ladder-3']}
        highlighted={activeSpecialLinkId === 'ladder-3'}
      />

      {/* LỚP 4: CÁC THẺ SỐ CHÉO (DƯỚI-TRÁI & TRÊN-PHẢI) + CHỮ ĐÍCH LUÔN NẰM TRÊN CÙNG ĐỂ ĐỌC RÕ */}
      {TAP2_BOARD_CELLS_GRID.map((cell) => {
        const origin = getCellOrigin(cell.row, cell.col);
        const isHighlighted = highlightedCellIndex === cell.index;

        if (cell.kind === 'start') return null;

        if (cell.kind === 'finish') {
          return (
            <g key={`txt-${cell.index}`}>
              <text
                x={origin.x + CELL_W / 2}
                y={origin.y + 52}
                textAnchor="middle"
                fill="#DC2626"
                fontSize="26"
                fontWeight="900"
                className="font-display"
              >
                ĐÍCH
              </text>
            </g>
          );
        }

        if (level === 'advanced') {
          const advCell = TAP2_ADVANCED_BOARD_CELL_BY_INDEX[cell.index];
          const [exprTop, exprBottom] = advCell?.expressions ?? [];
          if (!exprTop || !exprBottom) return null;

          const barX = origin.x + 8;
          const barW = CELL_W - 16; // 132px rộng rãi cho cả phép tính 7 ký tự như "60 + 30"
          const barH = 27;
          const topY = origin.y + 30;
          const bottomY = origin.y + 60;

          return (
            <g key={`expr-${cell.index}`}>
              {/* Phép tính thứ nhất */}
              <rect
                x={barX}
                y={topY}
                width={barW}
                height={barH}
                rx="8"
                fill={isHighlighted ? '#FEF08A' : '#FFFDF5'}
                stroke={isHighlighted ? '#EA580C' : '#FBBF24'}
                strokeWidth={isHighlighted ? '2.6' : '1.9'}
              />
              <text
                x={barX + barW / 2}
                y={topY + barH / 2 + 0.5}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#0F172A"
                fontSize="21.5"
                fontWeight="900"
                className="font-display tabular-nums"
              >
                {exprTop.display}
              </text>

              {/* Phép tính thứ hai */}
              <rect
                x={barX}
                y={bottomY}
                width={barW}
                height={barH}
                rx="8"
                fill={isHighlighted ? '#FEF08A' : '#FFFDF5'}
                stroke={isHighlighted ? '#EA580C' : '#FBBF24'}
                strokeWidth={isHighlighted ? '2.6' : '1.9'}
              />
              <text
                x={barX + barW / 2}
                y={bottomY + barH / 2 + 0.5}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#0F172A"
                fontSize="21.5"
                fontWeight="900"
                className="font-display tabular-nums"
              >
                {exprBottom.display}
              </text>
            </g>
          );
        }

        const [bottomLeftNum, topRightNum] = cell.pair ?? [0, 0];
        const tileW = 56;
        const tileH = 38;
        const blX = origin.x + 8;
        const blY = origin.y + CELL_H - tileH - 6;
        const trX = origin.x + CELL_W - tileW - 8;
        const trY = origin.y + 6;

        return (
          <g key={`pair-${cell.index}`}>
            {/* Số thứ nhất ở góc dưới bên trái */}
            <rect
              x={blX}
              y={blY}
              width={tileW}
              height={tileH}
              rx="10"
              fill={isHighlighted ? '#FEF08A' : '#FFFDF2'}
              stroke={isHighlighted ? '#EA580C' : '#FBBF24'}
              strokeWidth={isHighlighted ? '2.8' : '2.1'}
            />
            <text
              x={blX + tileW / 2}
              y={blY + tileH / 2 + 9}
              textAnchor="middle"
              fill="#0369A1"
              fontSize="28"
              fontWeight="900"
              className="font-display tabular-nums"
            >
              {bottomLeftNum}
            </text>

            {/* Số thứ hai ở góc trên bên phải */}
            <rect
              x={trX}
              y={trY}
              width={tileW}
              height={tileH}
              rx="10"
              fill={isHighlighted ? '#FEF08A' : '#FFFDF2'}
              stroke={isHighlighted ? '#EA580C' : '#FBBF24'}
              strokeWidth={isHighlighted ? '2.8' : '2.1'}
            />
            <text
              x={trX + tileW / 2}
              y={trY + tileH / 2 + 9}
              textAnchor="middle"
              fill="#0369A1"
              fontSize="28"
              fontWeight="900"
              className="font-display tabular-nums"
            >
              {topRightNum}
            </text>
          </g>
        );
      })}

      {/* LỚP 5: Hiệu ứng sao lấp lánh trên ô khi trả lời đúng */}
      {sparkleCellIndex !== null && (() => {
        const target = TAP2_BOARD_CELLS_GRID.find((c) => c.index === sparkleCellIndex);
        if (!target) return null;
        const origin = getCellOrigin(target.row, target.col);
        const cx = origin.x + CELL_W / 2;
        const cy = origin.y + CELL_H / 2;
        return (
          <g pointerEvents="none">
            {[
              { dx: -46, dy: -22, r: 7, fill: '#FACC15' },
              { dx: 48, dy: -20, r: 6, fill: '#38BDF8' },
              { dx: -48, dy: 24, r: 5.5, fill: '#34D399' },
              { dx: 48, dy: 24, r: 7, fill: '#FB923C' },
            ].map((s, idx) => (
              <circle
                key={idx}
                cx={cx + s.dx}
                cy={cy + s.dy}
                r={s.r}
                fill={s.fill}
                stroke="#FFFFFF"
                strokeWidth="1.6"
              />
            ))}
          </g>
        );
      })()}

      {/* LỚP 6: Hai quân cờ (quân đang đi hoặc đến lượt nằm trên cùng) */}
      {activeTurn === 'left' ? (
        <>
          <SvgBoardPiece
            side="right"
            x={rightPos.x}
            y={rightPos.y}
            active={false}
            scale={rightPos.scale}
            tiltDeg={rightPos.tiltDeg}
            label={rightLabel}
          />
          <SvgBoardPiece
            side="left"
            x={leftPos.x}
            y={leftPos.y}
            active
            scale={leftPos.scale}
            tiltDeg={leftPos.tiltDeg}
            label={leftLabel}
          />
        </>
      ) : (
        <>
          <SvgBoardPiece
            side="left"
            x={leftPos.x}
            y={leftPos.y}
            active={false}
            scale={leftPos.scale}
            tiltDeg={leftPos.tiltDeg}
            label={leftLabel}
          />
          <SvgBoardPiece
            side="right"
            x={rightPos.x}
            y={rightPos.y}
            active
            scale={rightPos.scale}
            tiltDeg={rightPos.tiltDeg}
            label={rightLabel}
          />
        </>
      )}
    </svg>
  );
}
