import type { DifficultyLevel } from '../../types/game';
import {
  ADVANCED_BOARD_CELL_BY_INDEX,
  BOARD_CELLS_GRID,
  BOARD_COLS,
  BOARD_ROWS,
  CELL_H,
  CELL_W,
  getCellOrigin,
  getPieceAnchor,
  LADDER_GEOMETRIES,
  SLIDE_GEOMETRIES,
  SVG_HEIGHT,
  SVG_PADDING_X,
  SVG_PADDING_Y,
  SVG_WIDTH,
  type LadderGeometry,
  type SlideGeometry,
} from './boardData';
import type { PlayerSide, Point2D } from './types';

export interface PieceMotionOverride {
  side: PlayerSide;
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
    [28, 25],
    [72, 25],
    [28, 50],
    [72, 50],
    [28, 75],
    [72, 75],
  ],
};

/**
 * Xúc xắc 6 mặt màu xanh lá cây với các chấm trắng lớn giống hình ảnh SGK.
 * Tuyệt đối không ghi số cạnh xúc xắc để học sinh lớp 1 tự đếm số chấm.
 */
export function GreenDice3D({
  value,
  rolling = false,
  landed = false,
  motionStage = 'idle',
  className = 'w-16 h-16 sm:w-20 sm:h-20',
}: {
  value: number;
  rolling?: boolean;
  landed?: boolean;
  motionStage?: 'idle' | 'rolling_slow' | 'decelerating_slow' | 'holding';
  className?: string;
}) {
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
        <defs>
          <linearGradient id="ctctGreenDieFace" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#9CE14F" />
            <stop offset="55%" stopColor="#75C131" />
            <stop offset="100%" stopColor="#5AA322" />
          </linearGradient>
        </defs>
        {motionStage === 'holding' && (
          <rect
            x="2"
            y="2"
            width="108"
            height="108"
            rx="26"
            fill="none"
            stroke="#16A34A"
            strokeWidth="4.5"
            opacity="0.78"
          />
        )}
        {/* Cạnh nổi 3D xanh đậm phía dưới */}
        <rect x="8" y="14" width="96" height="94" rx="22" fill="#427B16" />
        {/* Mặt trên xúc xắc màu xanh lá cây tươi */}
        <rect
          x="8"
          y="6"
          width="96"
          height="94"
          rx="22"
          fill="url(#ctctGreenDieFace)"
          stroke="#3E7614"
          strokeWidth="4.2"
        />
        {/* Ánh sáng mép trên tạo cảm giác bo tròn 3D */}
        <path
          d="M28 14 H84"
          stroke="#FFFFFF"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeOpacity="0.55"
        />
        {/* Các chấm trắng lớn, rõ nét */}
        {pips.map(([cx, cy], idx) => (
          <g key={idx}>
            <circle cx={cx + 6} cy={cy + 4.5} r="10.2" fill="#3B6E14" fillOpacity="0.28" />
            <circle cx={cx + 6} cy={cy + 3} r="10" fill="#FFFFFF" />
          </g>
        ))}
      </svg>
    </div>
  );
}

/** Biểu tượng quân cờ nhỏ dùng trên thẻ người chơi & bàn chơi */
export function PlayerPawnBadge({
  side,
  className = 'w-7 h-7',
}: {
  side: PlayerSide;
  className?: string;
}) {
  const isLeftOrange = side === 'blue';
  return (
    <svg viewBox="0 0 40 44" className={className} aria-hidden="true">
      <ellipse cx="20" cy="40" rx="12" ry="3.5" fill="#0F172A" fillOpacity="0.18" />
      <path
        d="M9 38 C9 29, 13 24, 20 24 C27 24, 31 29, 31 38 Z"
        fill={isLeftOrange ? '#EA580C' : '#0284C7'}
        stroke="#FFFFFF"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle
        cx="20"
        cy="15"
        r="10.5"
        fill={isLeftOrange ? '#FB923C' : '#38BDF8'}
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
    <g
      aria-label={`Cầu trượt ${geom.id === 'slide-1' ? '1' : '2'}`}
      className={highlighted ? 'transition-opacity duration-200' : ''}
    >
      {/* Bóng mềm bên dưới máng trượt */}
      <path
        d={d}
        fill="none"
        stroke="#1E293B"
        strokeOpacity="0.12"
        strokeWidth={geom.width + 6}
        strokeLinecap="round"
        transform="translate(2, 4)"
      />
      {/* Viền ngoài máng trượt xanh lá đậm */}
      <path
        d={d}
        fill="none"
        stroke={highlighted ? '#15803D' : '#4D7C0F'}
        strokeWidth={geom.width + 4}
        strokeLinecap="round"
      />
      {/* Thân máng trượt màu xanh lá cây tươi giống SGK */}
      <path
        d={d}
        fill="none"
        stroke={highlighted ? '#4ADE80' : '#84CC16'}
        strokeWidth={geom.width - 2}
        strokeLinecap="round"
      />
      {/* Lòng trượt sáng màu tạo chiều sâu */}
      <path
        d={d}
        fill="none"
        stroke="#BEF264"
        strokeWidth={geom.width - 12}
        strokeLinecap="round"
      />
      {/* Vệt ánh sáng bóng dọc thân cầu trượt */}
      <path
        d={d}
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.5"
        strokeWidth={3.2}
        strokeLinecap="round"
        strokeDasharray="18 14"
      />
    </g>
  );
}

/** Vẽ 1 cầu thang màu vàng có hai thanh dọc và các bậc ngang rõ ràng giống SGK */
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
  // Vector pháp tuyến đơn vị vuông góc với trục cầu thang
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
    <g aria-label={`Cầu thang ${geom.id === 'ladder-1' ? '1' : '2'}`}>
      {/* Bóng đổ nhẹ */}
      <g transform="translate(2, 3)" opacity="0.14">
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

      {/* Các bậc thang nằm ngang */}
      {rungs.map((r, idx) => (
        <g key={idx}>
          <line
            x1={r.a.x}
            y1={r.a.y}
            x2={r.b.x}
            y2={r.b.y}
            stroke={highlighted ? '#B45309' : '#A16207'}
            strokeWidth="7.2"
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

      {/* Hai thanh dọc cầu thang màu vàng nổi bật */}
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
            strokeWidth="8.2"
            strokeLinecap="round"
          />
          <line
            x1={rail.s.x}
            y1={rail.s.y}
            x2={rail.e.x}
            y2={rail.e.y}
            stroke={highlighted ? '#FDE047' : '#FACC15'}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <line
            x1={rail.s.x}
            y1={rail.s.y}
            x2={rail.e.x}
            y2={rail.e.y}
            stroke="#FEF9C3"
            strokeOpacity="0.65"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </g>
      ))}
    </g>
  );
}

/** Quân cờ trên bàn chơi SVG (đỏ cam cho Bé/Đội Gà Con, xanh dương cho TOBI/Đội Thỏ Trắng) */
function SvgBoardPiece({
  side,
  x,
  y,
  active,
  scale = 1,
  tiltDeg = 0,
  label,
}: {
  side: PlayerSide;
  x: number;
  y: number;
  active: boolean;
  scale?: number;
  tiltDeg?: number;
  label: string;
}) {
  const isLeftOrange = side === 'blue';
  const mainFill = isLeftOrange ? '#EA580C' : '#0284C7';
  const headFill = isLeftOrange ? '#FB923C' : '#38BDF8';
  const haloStroke = isLeftOrange ? '#F97316' : '#0EA5E9';

  return (
    <g
      transform={`translate(${x}, ${y}) rotate(${tiltDeg}) scale(${scale * 1.08})`}
      aria-label={`Quân cờ ${label}`}
    >
      {/* Vòng hào quang sáng quanh quân cờ đang đến lượt */}
      {active && (
        <circle
          cx="0"
          cy="-2"
          r="19"
          fill={haloStroke}
          fillOpacity="0.18"
          stroke={haloStroke}
          strokeWidth="2.2"
          strokeDasharray="5 3"
        />
      )}
      {/* Bóng mềm */}
      <ellipse cx="0" cy="12" rx="11" ry="3.6" fill="#0F172A" fillOpacity="0.22" />
      {/* Thân quân cờ */}
      <path
        d="M-10 10 C-10 2, -6 -2, 0 -2 C6 -2, 10 2, 10 10 Z"
        fill={mainFill}
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* Đầu quân cờ dễ thương */}
      <circle
        cx="0"
        cy="-9"
        r="10"
        fill={headFill}
        stroke="#FFFFFF"
        strokeWidth="2.5"
      />
      {/* Mắt & nụ cười */}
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

interface CauThangBoardProps {
  level?: DifficultyLevel;
  blueIndex: number;
  orangeIndex: number;
  activeTurn: PlayerSide;
  highlightedCellIndex: number | null;
  activeSpecialLinkId: 'ladder-1' | 'ladder-2' | 'slide-1' | 'slide-2' | null;
  motionOverride: PieceMotionOverride | null;
  sparkleCellIndex: number | null;
  blueLabel: string;
  orangeLabel: string;
}

/**
 * BÀN CHƠI SVG TƯƠNG TÁC CẦU THANG – CẦU TRƯỢT (TOÁN 1 – TẬP MỘT)
 * Chính xác 100% theo SGK: 6 hàng × 5 cột, giữ nguyên tuyệt đối 2 cầu thang vàng,
 * 2 cầu trượt xanh lá, ô XUẤT PHÁT (H6, C5), ô ĐÍCH (H1, C5) và đường zích zắc.
 * - Mức Cơ bản: 28 cặp số SGK.
 * - Mức Nâng cao: 28 cặp phép tính cộng/trừ phạm vi 10 xếp gọn 2 dòng rõ nét, không hiển thị kết quả.
 */
export function CauThangBoard({
  level = 'basic',
  blueIndex,
  orangeIndex,
  activeTurn,
  highlightedCellIndex,
  activeSpecialLinkId,
  motionOverride,
  sparkleCellIndex,
  blueLabel,
  orangeLabel,
}: CauThangBoardProps) {
  const sharedCell = blueIndex === orangeIndex && motionOverride === null;

  const defaultBluePos = getPieceAnchor(blueIndex, 'blue', sharedCell);
  const defaultOrangePos = getPieceAnchor(orangeIndex, 'orange', sharedCell);

  const bluePos =
    motionOverride?.side === 'blue'
      ? {
          x: motionOverride.x,
          y: motionOverride.y,
          scale: motionOverride.scale ?? 1,
          tiltDeg: motionOverride.tiltDeg ?? 0,
        }
      : { x: defaultBluePos.x, y: defaultBluePos.y, scale: 1, tiltDeg: 0 };

  const orangePos =
    motionOverride?.side === 'orange'
      ? {
          x: motionOverride.x,
          y: motionOverride.y,
          scale: motionOverride.scale ?? 1,
          tiltDeg: motionOverride.tiltDeg ?? 0,
        }
      : { x: defaultOrangePos.x, y: defaultOrangePos.y, scale: 1, tiltDeg: 0 };

  const boardRight = SVG_PADDING_X + CELL_W * BOARD_COLS;
  const boardBottom = SVG_PADDING_Y + CELL_H * BOARD_ROWS;

  // Đường tường ngăn hàng theo đúng SGK: tường đậm chặn ngang + nét đứt mở lối rẽ zích zắc
  // boundaryRow = 1..5 nằm giữa Hàng boundaryRow và Hàng (boundaryRow + 1)
  const rowBoundaries: Array<{ y: number; openCol: 1 | 5 }> = [
    { y: SVG_PADDING_Y + 1 * CELL_H, openCol: 1 }, // Giữa H1 & H2: mở ở Cột 1
    { y: SVG_PADDING_Y + 2 * CELL_H, openCol: 5 }, // Giữa H2 & H3: mở ở Cột 5
    { y: SVG_PADDING_Y + 3 * CELL_H, openCol: 1 }, // Giữa H3 & H4: mở ở Cột 1
    { y: SVG_PADDING_Y + 4 * CELL_H, openCol: 5 }, // Giữa H4 & H5: mở ở Cột 5
    { y: SVG_PADDING_Y + 5 * CELL_H, openCol: 1 }, // Giữa H5 & H6: mở ở Cột 1
  ];

  // Tọa độ mũi tên đỏ từ ô XUẤT PHÁT (H6, C5) hướng sang trái vào ô (0 | 1) (H6, C4)
  const startCellOrigin = getCellOrigin(6, 5);

  return (
    <svg
      viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
      preserveAspectRatio="xMidYMid meet"
      className="w-full h-full max-w-full max-h-full select-none drop-shadow-sm"
      role="img"
      aria-label="Bàn chơi Cầu thang – Cầu trượt Toán 1 Tập một gồm 6 hàng 5 cột"
    >
      <defs>
        <clipPath id="ctctBoardClip">
          <rect
            x={SVG_PADDING_X}
            y={SVG_PADDING_Y}
            width={CELL_W * BOARD_COLS}
            height={CELL_H * BOARD_ROWS}
            rx="16"
          />
        </clipPath>
      </defs>

      {/* Nền tổng thể khung bàn chơi sáng rõ */}
      <rect
        x={SVG_PADDING_X}
        y={SVG_PADDING_Y}
        width={CELL_W * BOARD_COLS}
        height={CELL_H * BOARD_ROWS}
        rx="16"
        fill="#FFFFFF"
      />

      {/* LỚP 1: Nền pastel dịu từng ô + làm nổi bật ô đang dừng */}
      <g clipPath="url(#ctctBoardClip)">
        {BOARD_CELLS_GRID.map((cell) => {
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
                  rx="10"
                  fill="none"
                  stroke="#0284C7"
                  strokeWidth="3.2"
                />
              )}
            </g>
          );
        })}

        {/* Các đường phân cột nét đứt giống SGK */}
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
              strokeWidth="1.8"
              strokeDasharray="5 4"
            />
          );
        })}

        {/* Đường ngăn hàng: tường xanh đậm + cửa mở nét đứt theo đúng đường đi zích zắc SGK */}
        {rowBoundaries.map((b, idx) => {
          const openStartX = SVG_PADDING_X + (b.openCol - 1) * CELL_W;
          const openEndX = openStartX + CELL_W;
          const solidStartX = b.openCol === 1 ? openEndX : SVG_PADDING_X;
          const solidEndX = b.openCol === 1 ? boardRight : openStartX;

          return (
            <g key={`hdiv-${idx}`}>
              {/* Phần cửa mở zích zắc (nét đứt) */}
              <line
                x1={openStartX}
                y1={b.y}
                x2={openEndX}
                y2={b.y}
                stroke="#7DD3FC"
                strokeWidth="1.8"
                strokeDasharray="5 4"
              />
              {/* Phần tường ngăn cách hàng (nét liền xanh đậm) */}
              <line
                x1={solidStartX}
                y1={b.y}
                x2={solidEndX}
                y2={b.y}
                stroke="#0369A1"
                strokeWidth="3.2"
              />
            </g>
          );
        })}
      </g>

      {/* Khung viền ngoài bàn chơi bo góc mềm mại */}
      <rect
        x={SVG_PADDING_X}
        y={SVG_PADDING_Y}
        width={CELL_W * BOARD_COLS}
        height={CELL_H * BOARD_ROWS}
        rx="16"
        fill="none"
        stroke="#0284C7"
        strokeWidth="3"
      />

      {/* LỚP 2: Hai cầu trượt màu xanh lá cây (vẽ phía sau cầu thang 2 giống ảnh SGK) */}
      <SvgGreenSlide
        geom={SLIDE_GEOMETRIES['slide-1']}
        highlighted={activeSpecialLinkId === 'slide-1'}
      />
      <SvgGreenSlide
        geom={SLIDE_GEOMETRIES['slide-2']}
        highlighted={activeSpecialLinkId === 'slide-2'}
      />

      {/* LỚP 3: Hai cầu thang màu vàng có bậc rõ ràng */}
      <SvgYellowLadder
        geom={LADDER_GEOMETRIES['ladder-1']}
        highlighted={activeSpecialLinkId === 'ladder-1'}
      />
      <SvgYellowLadder
        geom={LADDER_GEOMETRIES['ladder-2']}
        highlighted={activeSpecialLinkId === 'ladder-2'}
      />

      {/* LỚP 4: Tất cả 28 cặp số + ô XUẤT PHÁT + ô ĐÍCH (luôn nổi rõ, không bị cầu thang/cầu trượt che khuất) */}
      {BOARD_CELLS_GRID.map((cell) => {
        const origin = getCellOrigin(cell.row, cell.col);

        if (cell.kind === 'start') {
          return (
            <g key={`cell-content-${cell.index}`}>
              {/* Mũi tên đỏ chỉ hướng xuất phát sang trái giống SGK */}
              <path
                d={`M ${startCellOrigin.x + 28} ${startCellOrigin.y + 52} L ${startCellOrigin.x + 9} ${startCellOrigin.y + 52}`}
                stroke="#DC2626"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <polygon
                points={`${startCellOrigin.x + 4},${startCellOrigin.y + 52} ${startCellOrigin.x + 16},${startCellOrigin.y + 45} ${startCellOrigin.x + 14},${startCellOrigin.y + 52} ${startCellOrigin.x + 16},${startCellOrigin.y + 59}`}
                fill="#DC2626"
              />
              <text
                x={origin.x + 76}
                y={origin.y + 47}
                textAnchor="middle"
                fill="#DC2626"
                fontSize="18.5"
                fontWeight="900"
                className="font-display"
              >
                XUẤT
              </text>
              <text
                x={origin.x + 76}
                y={origin.y + 69}
                textAnchor="middle"
                fill="#DC2626"
                fontSize="18.5"
                fontWeight="900"
                className="font-display"
              >
                PHÁT
              </text>
            </g>
          );
        }

        if (cell.kind === 'finish') {
          return (
            <g key={`cell-content-${cell.index}`}>
              {/* Ngôi sao vàng nhỏ chào đón về đích */}
              <polygon
                points={`${origin.x + 66},${origin.y + 22} ${origin.x + 69.5},${origin.y + 29.5} ${origin.x + 77.5},${origin.y + 30.5} ${origin.x + 71.5},${origin.y + 36} ${origin.x + 73},${origin.y + 44} ${origin.x + 66},${origin.y + 40} ${origin.x + 59},${origin.y + 44} ${origin.x + 60.5},${origin.y + 36} ${origin.x + 54.5},${origin.y + 30.5} ${origin.x + 62.5},${origin.y + 29.5}`}
                fill="#FACC15"
                stroke="#CA8A04"
                strokeWidth="1.4"
              />
              <text
                x={origin.x + CELL_W / 2}
                y={origin.y + 70}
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

        const isHighlighted = highlightedCellIndex === cell.index;

        // MỨC NÂNG CAO: Hai phép tính cộng/trừ phạm vi 10 xếp thành 2 dòng rõ nét, không che quân cờ
        if (level === 'advanced') {
          const advCell = ADVANCED_BOARD_CELL_BY_INDEX[cell.index];
          const [exprTop, exprBottom] = advCell.expressions!;
          const barX = origin.x + 10;
          const barW = 112;
          const barH = 25;
          const topY = origin.y + 27;
          const bottomY = origin.y + 54;

          return (
            <g key={`cell-content-${cell.index}`}>
              {/* Dòng phép tính 1 */}
              <rect
                x={barX}
                y={topY}
                width={barW}
                height={barH}
                rx="7"
                fill={isHighlighted ? '#FFFBEB' : '#FFFDF5'}
                stroke={isHighlighted ? '#F59E0B' : '#7DD3FC'}
                strokeWidth={isHighlighted ? '2.4' : '1.8'}
              />
              <text
                x={barX + barW / 2}
                y={topY + 18.5}
                textAnchor="middle"
                fill="#C2410C"
                fontSize="22"
                fontWeight="900"
                className="font-display tabular-nums"
              >
                {exprTop.compactDisplay}
              </text>

              {/* Dòng phép tính 2 */}
              <rect
                x={barX}
                y={bottomY}
                width={barW}
                height={barH}
                rx="7"
                fill={isHighlighted ? '#FFFBEB' : '#FFFDF5'}
                stroke={isHighlighted ? '#F59E0B' : '#7DD3FC'}
                strokeWidth={isHighlighted ? '2.4' : '1.8'}
              />
              <text
                x={barX + barW / 2}
                y={bottomY + 18.5}
                textAnchor="middle"
                fill="#C2410C"
                fontSize="22"
                fontWeight="900"
                className="font-display tabular-nums"
              >
                {exprBottom.compactDisplay}
              </text>
            </g>
          );
        }

        // MỨC CƠ BẢN (GIỮ NGUYÊN 100%): Hai ô số đặt cạnh nhau theo đúng SGK
        const [leftNum, rightNum] = cell.pair!;
        const tileW = 50;
        const tileH = 44;
        const tileY = origin.y + 30;
        const leftX = origin.x + 11;
        const rightX = origin.x + 71;

        return (
          <g key={`cell-content-${cell.index}`}>
            {/* Thẻ số bên trái */}
            <rect
              x={leftX}
              y={tileY}
              width={tileW}
              height={tileH}
              rx="9"
              fill={isHighlighted ? '#FFFBEB' : '#FFFDF5'}
              stroke={isHighlighted ? '#F59E0B' : '#7DD3FC'}
              strokeWidth={isHighlighted ? '2.8' : '2.1'}
            />
            <text
              x={leftX + tileW / 2}
              y={tileY + tileH / 2 + 11.5}
              textAnchor="middle"
              fill="#EA580C"
              fontSize="33"
              fontWeight="900"
              className="font-display tabular-nums"
            >
              {leftNum}
            </text>

            {/* Thẻ số bên phải */}
            <rect
              x={rightX}
              y={tileY}
              width={tileW}
              height={tileH}
              rx="9"
              fill={isHighlighted ? '#FFFBEB' : '#FFFDF5'}
              stroke={isHighlighted ? '#F59E0B' : '#7DD3FC'}
              strokeWidth={isHighlighted ? '2.8' : '2.1'}
            />
            <text
              x={rightX + tileW / 2}
              y={tileY + tileH / 2 + 11.5}
              textAnchor="middle"
              fill="#EA580C"
              fontSize="33"
              fontWeight="900"
              className="font-display tabular-nums"
            >
              {rightNum}
            </text>
          </g>
        );
      })}

      {/* LỚP 5: Hiệu ứng sao lấp lánh trên ô khi trả lời đúng */}
      {sparkleCellIndex !== null && (() => {
        const target = BOARD_CELLS_GRID.find((c) => c.index === sparkleCellIndex);
        if (!target) return null;
        const origin = getCellOrigin(target.row, target.col);
        const cx = origin.x + CELL_W / 2;
        const cy = origin.y + CELL_H / 2;
        return (
          <g pointerEvents="none">
            {[
              { dx: -44, dy: -22, r: 7, fill: '#FACC15' },
              { dx: 46, dy: -20, r: 6, fill: '#38BDF8' },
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
                strokeWidth="1.5"
              />
            ))}
          </g>
        );
      })()}

      {/* LỚP 6: Hai quân cờ (quân đang đi hoặc đến lượt nằm trên cùng) */}
      {activeTurn === 'blue' ? (
        <>
          <SvgBoardPiece
            side="orange"
            x={orangePos.x}
            y={orangePos.y}
            active={false}
            scale={orangePos.scale}
            tiltDeg={orangePos.tiltDeg}
            label={orangeLabel}
          />
          <SvgBoardPiece
            side="blue"
            x={bluePos.x}
            y={bluePos.y}
            active
            scale={bluePos.scale}
            tiltDeg={bluePos.tiltDeg}
            label={blueLabel}
          />
        </>
      ) : (
        <>
          <SvgBoardPiece
            side="blue"
            x={bluePos.x}
            y={bluePos.y}
            active={false}
            scale={bluePos.scale}
            tiltDeg={bluePos.tiltDeg}
            label={blueLabel}
          />
          <SvgBoardPiece
            side="orange"
            x={orangePos.x}
            y={orangePos.y}
            active
            scale={orangePos.scale}
            tiltDeg={orangePos.tiltDeg}
            label={orangeLabel}
          />
        </>
      )}
    </svg>
  );
}
