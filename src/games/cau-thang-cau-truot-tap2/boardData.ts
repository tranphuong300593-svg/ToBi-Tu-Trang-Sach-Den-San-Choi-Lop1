import type { DifficultyLevel } from '../../types/game';
import {
  planSmartRaceDie,
  type SmartDiceSide,
  type SmartDiceTracker,
} from '../../utils/smartDice';
import type {
  Point2D,
  Tap2AdvancedBoardCell,
  Tap2BoardCell,
  Tap2MathExpressionItem,
  Tap2PlayerSide,
  Tap2SpecialLink,
  Tap2SpecialLinkId,
} from './types';

/**
 * DỮ LIỆU CHÍNH XÁC 100% THEO SÁCH GIÁO KHOA TOÁN 1 – TẬP HAI
 * (Bộ sách Kết nối tri thức với cuộc sống – Trò chơi số 09: Cầu thang – Cầu trượt)
 *
 * - Bàn chơi gồm 6 hàng × 5 cột = 30 ô.
 * - Đường đi zích zắc từ ô 0 (XUẤT PHÁT, Hàng 6 Cột 5) đến ô 29 (ĐÍCH, Hàng 1 Cột 5):
 *     Hàng 6: 4 <- 3 <- 2 <- 1 <- 0   (phải sang trái)
 *     Hàng 5: 5 -> 6 -> 7 -> 8 -> 9   (trái sang phải)
 *     Hàng 4: 14 <- 13 <- 12 <- 11 <- 10 (phải sang trái)
 *     Hàng 3: 15 -> 16 -> 17 -> 18 -> 19 (trái sang phải)
 *     Hàng 2: 24 <- 23 <- 22 <- 21 <- 20 (phải sang trái)
 *     Hàng 1: 25 -> 26 -> 27 -> 28 -> 29 (trái sang phải)
 * - Trong mỗi ô số: pair = [số góc dưới trái, số góc trên phải].
 * - Luật chơi Tập hai: CHỌN SỐ / PHÉP TÍNH CÓ KẾT QUẢ BÉ HƠN.
 */

export const BOARD_ROWS = 6;
export const BOARD_COLS = 5;
export const START_INDEX = 0;
export const FINISH_INDEX = 29;

// Hệ tọa độ SVG mở rộng để các ô số và phép tính lớn và rõ nét trên mọi màn hình (tỉ lệ ~1.326:1)
export const SVG_PADDING_X = 12;
export const SVG_PADDING_Y = 12;
export const CELL_W = 148;
export const CELL_H = 92;
export const SVG_WIDTH = SVG_PADDING_X * 2 + CELL_W * BOARD_COLS; // 764
export const SVG_HEIGHT = SVG_PADDING_Y * 2 + CELL_H * BOARD_ROWS; // 576

/**
 * Bảng dữ liệu Mức Cơ bản theo từng hàng (Hàng 1 -> Hàng 6, Cột 1 -> Cột 5).
 * Giữ nguyên tuyệt đối cặp số và vị trí chéo [dưới-trái, trên-phải] theo ảnh SGK Tập hai.
 */
const SGK_TAP2_GRID_LAYOUT: ReadonlyArray<
  ReadonlyArray<{ kind: 'start' | 'finish' } | { kind: 'numbers'; pair: readonly [number, number] }>
> = [
  // Hàng 1 (trên cùng): chỉ số 25, 26, 27, 28, 29
  [
    { kind: 'numbers', pair: [4, 13] },
    { kind: 'numbers', pair: [20, 17] },
    { kind: 'numbers', pair: [53, 17] },
    { kind: 'numbers', pair: [89, 36] },
    { kind: 'finish' },
  ],
  // Hàng 2: chỉ số 24, 23, 22, 21, 20
  [
    { kind: 'numbers', pair: [90, 80] },
    { kind: 'numbers', pair: [13, 18] },
    { kind: 'numbers', pair: [83, 38] },
    { kind: 'numbers', pair: [55, 59] },
    { kind: 'numbers', pair: [51, 26] },
  ],
  // Hàng 3: chỉ số 15, 16, 17, 18, 19
  [
    { kind: 'numbers', pair: [34, 19] },
    { kind: 'numbers', pair: [65, 28] },
    { kind: 'numbers', pair: [9, 12] },
    { kind: 'numbers', pair: [20, 14] },
    { kind: 'numbers', pair: [87, 35] },
  ],
  // Hàng 4: chỉ số 14, 13, 12, 11, 10
  [
    { kind: 'numbers', pair: [27, 22] },
    { kind: 'numbers', pair: [62, 26] },
    { kind: 'numbers', pair: [55, 15] },
    { kind: 'numbers', pair: [88, 29] },
    { kind: 'numbers', pair: [42, 31] },
  ],
  // Hàng 5: chỉ số 5, 6, 7, 8, 9
  [
    { kind: 'numbers', pair: [41, 14] },
    { kind: 'numbers', pair: [12, 9] },
    { kind: 'numbers', pair: [30, 13] },
    { kind: 'numbers', pair: [47, 49] },
    { kind: 'numbers', pair: [40, 18] },
  ],
  // Hàng 6 (dưới cùng): chỉ số 4, 3, 2, 1, 0
  [
    { kind: 'numbers', pair: [71, 17] },
    { kind: 'numbers', pair: [99, 93] },
    { kind: 'numbers', pair: [22, 31] },
    { kind: 'numbers', pair: [10, 11] },
    { kind: 'start' },
  ],
];

/** Chuyển đổi tọa độ (hàng 1..6, cột 1..5) sang chỉ số nội bộ zích zắc (0..29) */
export function rowColToIndex(row: number, col: number): number {
  const rowFromBottom = BOARD_ROWS - row; // Hàng 6 -> 0, Hàng 1 -> 5
  const isRightToLeft = rowFromBottom % 2 === 0; // Hàng 6, 4, 2 đi phải -> trái
  const offsetInRow = isRightToLeft ? BOARD_COLS - col : col - 1;
  return rowFromBottom * BOARD_COLS + offsetInRow;
}

/** Danh sách toàn bộ 30 ô Mức Cơ bản theo thứ tự lưới từ trên xuống dưới, trái sang phải */
export const TAP2_BOARD_CELLS_GRID: readonly Tap2BoardCell[] = SGK_TAP2_GRID_LAYOUT.flatMap(
  (rowItems, rIdx) => {
    const row = (rIdx + 1) as Tap2BoardCell['row'];
    return rowItems.map((item, cIdx) => {
      const col = (cIdx + 1) as Tap2BoardCell['col'];
      const index = rowColToIndex(row, col);
      return item.kind === 'numbers'
        ? { index, row, col, kind: 'numbers' as const, pair: item.pair }
        : { index, row, col, kind: item.kind };
    });
  }
);

/** Tra cứu nhanh ô Mức Cơ bản theo chỉ số nội bộ 0..29 */
export const TAP2_BOARD_CELL_BY_INDEX: Readonly<Record<number, Tap2BoardCell>> = Object.fromEntries(
  TAP2_BOARD_CELLS_GRID.map((cell) => [cell.index, cell])
);

/**
 * 3 CẦU THANG VÀNG VÀ 2 CẦU TRƯỢT XANH LÁ KHỚP CHÍNH XÁC ẢNH SGK TẬP HAI:
 * - Cầu thang 1: ô 3 (H6, C2: 99 & 93) -> ô 14 (H4, C1: 27 & 22)
 * - Cầu thang 2: ô 17 (H3, C3: 9 & 12) -> ô 26 (H1, C2: 20 & 17)
 * - Cầu thang 3: ô 8 (H5, C4: 47 & 49) -> ô 19 (H3, C5: 87 & 35)
 * - Cầu trượt 1: ô 27 (H1, C3: 53 & 17) -> ô 16 (H3, C2: 65 & 28)
 * - Cầu trượt 2: ô 18 (H3, C4: 20 & 14) -> ô 9 (H5, C5: 40 & 18)
 */
export const TAP2_SPECIAL_LINKS: readonly Tap2SpecialLink[] = [
  {
    id: 'ladder-1',
    type: 'ladder',
    fromIndex: 3,
    toIndex: 14,
    fromRow: 6,
    fromCol: 2,
    toRow: 4,
    toCol: 1,
  },
  {
    id: 'ladder-2',
    type: 'ladder',
    fromIndex: 17,
    toIndex: 26,
    fromRow: 3,
    fromCol: 3,
    toRow: 1,
    toCol: 2,
  },
  {
    id: 'ladder-3',
    type: 'ladder',
    fromIndex: 8,
    toIndex: 19,
    fromRow: 5,
    fromCol: 4,
    toRow: 3,
    toCol: 5,
  },
  {
    id: 'slide-1',
    type: 'slide',
    fromIndex: 27,
    toIndex: 16,
    fromRow: 1,
    fromCol: 3,
    toRow: 3,
    toCol: 2,
  },
  {
    id: 'slide-2',
    type: 'slide',
    fromIndex: 18,
    toIndex: 9,
    fromRow: 3,
    fromCol: 4,
    toRow: 5,
    toCol: 5,
  },
] as const;

export const TAP2_SPECIAL_LINK_FROM_INDEX: Readonly<Record<number, Tap2SpecialLink>> =
  Object.fromEntries(TAP2_SPECIAL_LINKS.map((link) => [link.fromIndex, link]));

/** Tọa độ góc trên trái của một ô theo hàng (1..6) và cột (1..5) */
export function getCellOrigin(row: number, col: number): Point2D {
  return {
    x: SVG_PADDING_X + (col - 1) * CELL_W,
    y: SVG_PADDING_Y + (row - 1) * CELL_H,
  };
}

/** Tọa độ tâm một ô theo chỉ số 0..29 */
export function getCellCenter(index: number): Point2D {
  const cell = TAP2_BOARD_CELL_BY_INDEX[index] ?? TAP2_BOARD_CELL_BY_INDEX[START_INDEX];
  const origin = getCellOrigin(cell.row, cell.col);
  return {
    x: origin.x + CELL_W / 2,
    y: origin.y + CELL_H / 2,
  };
}

/**
 * Tọa độ đặt 2 quân cờ trong ô theo từng mức độ để tuyệt đối không che khuất chữ số hay phép tính:
 * - Mức Cơ bản: 2 thẻ số nằm chéo dưới-trái & trên-phải -> quân đỏ cam ở trên-trái, xanh dương ở dưới-phải.
 * - Mức Nâng cao: 2 dòng phép tính xếp gọn từ y+30 đến y+87 -> cả 2 quân đặt gọn trên dải trên (y+17) trái/phải.
 */
export function getPieceAnchor(
  index: number,
  side: Tap2PlayerSide,
  sharedWithOther: boolean,
  level: DifficultyLevel = 'basic'
): Point2D {
  const cell = TAP2_BOARD_CELL_BY_INDEX[index] ?? TAP2_BOARD_CELL_BY_INDEX[START_INDEX];
  const origin = getCellOrigin(cell.row, cell.col);

  if (cell.kind === 'start') {
    if (sharedWithOther) {
      return {
        x: origin.x + (side === 'left' ? 42 : 114),
        y: origin.y + (side === 'left' ? 22 : 70),
      };
    }
    return {
      x: origin.x + (side === 'left' ? 42 : 114),
      y: origin.y + 22,
    };
  }

  if (cell.kind === 'finish') {
    if (sharedWithOther) {
      return {
        x: origin.x + (side === 'left' ? 46 : 102),
        y: origin.y + 72,
      };
    }
    return {
      x: origin.x + CELL_W / 2,
      y: origin.y + 72,
    };
  }

  if (level === 'advanced') {
    return {
      x: origin.x + (side === 'left' ? 38 : 110),
      y: origin.y + 17,
    };
  }

  return {
    x: origin.x + (side === 'left' ? 35 : 113),
    y: origin.y + (side === 'left' ? 24 : 68),
  };
}

export interface LadderGeometry {
  id: 'ladder-1' | 'ladder-2' | 'ladder-3';
  start: Point2D;
  end: Point2D;
  rungs: number;
  width: number;
}

export interface SlideGeometry {
  id: 'slide-1' | 'slide-2';
  p0: Point2D;
  cp1: Point2D;
  cp2: Point2D;
  p3: Point2D;
  width: number;
}

export const TAP2_LADDER_GEOMETRIES: Record<'ladder-1' | 'ladder-2' | 'ladder-3', LadderGeometry> =
  (() => {
    const l1Start = getCellOrigin(6, 2);
    const l1End = getCellOrigin(4, 1);

    const l2Start = getCellOrigin(3, 3);
    const l2End = getCellOrigin(1, 2);

    const l3Start = getCellOrigin(5, 4);
    const l3End = getCellOrigin(3, 5);

    return {
      'ladder-1': {
        id: 'ladder-1',
        start: { x: l1Start.x + 44, y: l1Start.y + 26 },
        end: { x: l1End.x + 70, y: l1End.y + 74 },
        rungs: 7,
        width: 24,
      },
      'ladder-2': {
        id: 'ladder-2',
        start: { x: l2Start.x + 46, y: l2Start.y + 30 },
        end: { x: l2End.x + 84, y: l2End.y + 74 },
        rungs: 7,
        width: 24,
      },
      'ladder-3': {
        id: 'ladder-3',
        start: { x: l3Start.x + 36, y: l3Start.y + 24 },
        end: { x: l3End.x + 56, y: l3End.y + 74 },
        rungs: 7,
        width: 24,
      },
    };
  })();

export const TAP2_SLIDE_GEOMETRIES: Record<'slide-1' | 'slide-2', SlideGeometry> = (() => {
  const s1Start = getCellOrigin(1, 3);
  const s1End = getCellOrigin(3, 2);

  const s2Start = getCellOrigin(3, 4);
  const s2End = getCellOrigin(5, 5);

  return {
    'slide-1': {
      id: 'slide-1',
      p0: { x: s1Start.x + 72, y: s1Start.y + 74 },
      cp1: { x: s1Start.x - 10, y: s1Start.y + 84 },
      cp2: { x: s1End.x + 28, y: s1End.y - 26 },
      p3: { x: s1End.x + 62, y: s1End.y + 44 },
      width: 26,
    },
    'slide-2': {
      id: 'slide-2',
      p0: { x: s2Start.x + 48, y: s2Start.y + 72 },
      cp1: { x: s2Start.x + 124, y: s2Start.y + 88 },
      cp2: { x: s2End.x + 4, y: s2End.y - 26 },
      p3: { x: s2End.x + 58, y: s2End.y + 46 },
      width: 26,
    },
  };
})();

/** Nội suy tọa độ trên cầu thang (t thuộc [0, 1]) */
export function sampleTap2LadderPoint(
  id: 'ladder-1' | 'ladder-2' | 'ladder-3',
  t: number
): Point2D {
  const g = TAP2_LADDER_GEOMETRIES[id];
  const clamped = Math.max(0, Math.min(1, t));
  return {
    x: g.start.x + (g.end.x - g.start.x) * clamped,
    y: g.start.y + (g.end.y - g.start.y) * clamped,
  };
}

/** Nội suy tọa độ trên đường cong Cubic Bezier của cầu trượt (t thuộc [0, 1]) */
export function sampleTap2SlidePoint(id: 'slide-1' | 'slide-2', t: number): Point2D {
  const g = TAP2_SLIDE_GEOMETRIES[id];
  const u = Math.max(0, Math.min(1, t));
  const inv = 1 - u;
  const inv2 = inv * inv;
  const u2 = u * u;
  return {
    x: inv2 * inv * g.p0.x + 3 * inv2 * u * g.cp1.x + 3 * inv * u2 * g.cp2.x + u2 * u * g.p3.x,
    y: inv2 * inv * g.p0.y + 3 * inv2 * u * g.cp1.y + 3 * inv * u2 * g.cp2.y + u2 * u * g.p3.y,
  };
}

/** Xác định số BÉ HƠN giữa hai số (luật chơi riêng của Cầu thang – Cầu trượt Tập hai) */
export function getSmallerNumber(pair: readonly [number, number]): number {
  return Math.min(pair[0], pair[1]);
}

/** Xúc xắc 6 mặt công bằng hoàn toàn (xác suất đều 1/6) */
export function rollFairDie(): number {
  return Math.floor(Math.random() * 6) + 1;
}

/**
 * Xúc xắc thông minh cho trò chơi Cầu thang – Cầu trượt (Tập 2):
 * - Cân bằng các mặt xúc xắc, giữ nguyên trải nghiệm 3 cầu thang và 2 cầu trượt.
 * - Ngăn lặp vòng vô tận ở các ô cầu trượt và chống chững tiến độ cuối ván.
 */
export function rollSmartTap2Die(
  currentPos: number,
  side: SmartDiceSide,
  tracker?: SmartDiceTracker
): number {
  return planSmartRaceDie({
    currentPos,
    finishIndex: FINISH_INDEX,
    side,
    tracker,
    simulateMove: (fromPos, face) => {
      const rawLanding = Math.min(FINISH_INDEX, fromPos + face);
      const link =
        rawLanding < FINISH_INDEX ? TAP2_SPECIAL_LINK_FROM_INDEX[rawLanding] : undefined;
      if (link) {
        return {
          rawLanding,
          finalLanding: link.toIndex,
          hitSetback: link.type === 'slide',
        };
      }
      return {
        rawLanding,
        finalLanding: rawLanding,
        hitSetback: false,
      };
    },
  });
}

/** Chọn mặt xúc xắc khác mặt hiện tại khi đang xoay */
export function pickDifferentDieFace(currentFace: number): number {
  const candidates = [1, 2, 3, 4, 5, 6].filter((v) => v !== currentFace);
  return candidates[Math.floor(Math.random() * candidates.length)] ?? 1;
}

/**
 * Kiểm chứng toàn bộ tính toàn vẹn toán học & bố cục bàn chơi SGK Tập hai (Mức Cơ bản).
 */
export function validateTap2BoardIntegrity(): boolean {
  if (TAP2_BOARD_CELLS_GRID.length !== BOARD_ROWS * BOARD_COLS) return false;
  for (let i = 0; i <= FINISH_INDEX; i++) {
    const cell = TAP2_BOARD_CELL_BY_INDEX[i];
    if (!cell) return false;
    if (i === START_INDEX && cell.kind !== 'start') return false;
    if (i === FINISH_INDEX && cell.kind !== 'finish') return false;
    if (i > START_INDEX && i < FINISH_INDEX) {
      if (cell.kind !== 'numbers' || !cell.pair) return false;
      const [a, b] = cell.pair;
      if (a === b || a < 0 || a > 100 || b < 0 || b > 100) return false;
    }
  }
  const ladders = TAP2_SPECIAL_LINKS.filter((l) => l.type === 'ladder');
  const slides = TAP2_SPECIAL_LINKS.filter((l) => l.type === 'slide');
  if (ladders.length !== 3 || slides.length !== 2) return false;
  for (const l of ladders) {
    if (l.toIndex <= l.fromIndex) return false;
  }
  for (const s of slides) {
    if (s.toIndex >= s.fromIndex) return false;
  }
  const seenSources = new Set(TAP2_SPECIAL_LINKS.map((l) => l.fromIndex));
  return seenSources.size === TAP2_SPECIAL_LINKS.length;
}

export function getSpecialLinkLabel(id: Tap2SpecialLinkId): string {
  switch (id) {
    case 'ladder-1':
      return 'Cầu thang 1';
    case 'ladder-2':
      return 'Cầu thang 2';
    case 'ladder-3':
      return 'Cầu thang 3';
    case 'slide-1':
      return 'Cầu trượt 1';
    case 'slide-2':
      return 'Cầu trượt 2';
  }
}

// ===========================================================================
// BỘ DỮ LIỆU RIÊNG CHO MỨC NÂNG CAO – BÉ CHINH PHỤC
// (CỘNG, TRỪ KHÔNG NHỚ TRONG PHẠM VI 100 – CHỌN PHÉP TÍNH CÓ KẾT QUẢ BÉ HƠN)
// - Tách riêng hoàn toàn khỏi dữ liệu Mức Cơ bản.
// - Giữ nguyên 30 ô, 3 cầu thang, 2 cầu trượt và thứ tự giá trị từng ô.
// - Áp dụng chính xác 3 phép tính thay thế không nhớ:
//     + Hàng 2, cột 2: 19 − 1 (= 18)
//     + Hàng 4, cột 3: 50 + 5 (= 55)
//     + Hàng 6, cột 4: 20 − 10 (= 10)
// ===========================================================================

function createTap2Expr(left: number, op: '+' | '-', right: number): Tap2MathExpressionItem {
  const result = op === '+' ? left + right : left - right;
  const symbol = op === '+' ? '+' : '−';
  return {
    left,
    op,
    right,
    display: `${left} ${symbol} ${right}`,
    result,
  };
}

const ADVANCED_TAP2_GRID_LAYOUT: ReadonlyArray<
  ReadonlyArray<
    | { kind: 'start' | 'finish' }
    | {
        kind: 'numbers';
        expressions: readonly [Tap2MathExpressionItem, Tap2MathExpressionItem];
      }
  >
> = [
  // Hàng 1: [4, 13], [20, 17], [53, 17], [89, 36], ĐÍCH
  [
    { kind: 'numbers', expressions: [createTap2Expr(2, '+', 2), createTap2Expr(10, '+', 3)] },
    { kind: 'numbers', expressions: [createTap2Expr(10, '+', 10), createTap2Expr(19, '-', 2)] },
    { kind: 'numbers', expressions: [createTap2Expr(50, '+', 3), createTap2Expr(10, '+', 7)] },
    { kind: 'numbers', expressions: [createTap2Expr(80, '+', 9), createTap2Expr(38, '-', 2)] },
    { kind: 'finish' },
  ],
  // Hàng 2: [90, 80], [13, 18], [83, 38], [55, 59], [51, 26]
  [
    { kind: 'numbers', expressions: [createTap2Expr(60, '+', 30), createTap2Expr(90, '-', 10)] },
    { kind: 'numbers', expressions: [createTap2Expr(11, '+', 2), createTap2Expr(19, '-', 1)] },
    { kind: 'numbers', expressions: [createTap2Expr(80, '+', 3), createTap2Expr(30, '+', 8)] },
    { kind: 'numbers', expressions: [createTap2Expr(50, '+', 5), createTap2Expr(69, '-', 10)] },
    { kind: 'numbers', expressions: [createTap2Expr(50, '+', 1), createTap2Expr(28, '-', 2)] },
  ],
  // Hàng 3: [34, 19], [65, 28], [9, 12], [20, 14], [87, 35]
  [
    { kind: 'numbers', expressions: [createTap2Expr(30, '+', 4), createTap2Expr(10, '+', 9)] },
    { kind: 'numbers', expressions: [createTap2Expr(60, '+', 5), createTap2Expr(29, '-', 1)] },
    { kind: 'numbers', expressions: [createTap2Expr(5, '+', 4), createTap2Expr(10, '+', 2)] },
    { kind: 'numbers', expressions: [createTap2Expr(40, '-', 20), createTap2Expr(12, '+', 2)] },
    { kind: 'numbers', expressions: [createTap2Expr(80, '+', 7), createTap2Expr(30, '+', 5)] },
  ],
  // Hàng 4: [27, 22], [62, 26], [55, 15], [88, 29], [42, 31]
  [
    { kind: 'numbers', expressions: [createTap2Expr(20, '+', 7), createTap2Expr(24, '-', 2)] },
    { kind: 'numbers', expressions: [createTap2Expr(60, '+', 2), createTap2Expr(20, '+', 6)] },
    { kind: 'numbers', expressions: [createTap2Expr(50, '+', 5), createTap2Expr(10, '+', 5)] },
    { kind: 'numbers', expressions: [createTap2Expr(80, '+', 8), createTap2Expr(20, '+', 9)] },
    { kind: 'numbers', expressions: [createTap2Expr(40, '+', 2), createTap2Expr(33, '-', 2)] },
  ],
  // Hàng 5: [41, 14], [12, 9], [30, 13], [47, 49], [40, 18]
  [
    { kind: 'numbers', expressions: [createTap2Expr(40, '+', 1), createTap2Expr(16, '-', 2)] },
    { kind: 'numbers', expressions: [createTap2Expr(10, '+', 2), createTap2Expr(6, '+', 3)] },
    { kind: 'numbers', expressions: [createTap2Expr(10, '+', 20), createTap2Expr(15, '-', 2)] },
    { kind: 'numbers', expressions: [createTap2Expr(40, '+', 7), createTap2Expr(40, '+', 9)] },
    { kind: 'numbers', expressions: [createTap2Expr(60, '-', 20), createTap2Expr(10, '+', 8)] },
  ],
  // Hàng 6: [71, 17], [99, 93], [22, 31], [10, 11], XUẤT PHÁT
  [
    { kind: 'numbers', expressions: [createTap2Expr(70, '+', 1), createTap2Expr(10, '+', 7)] },
    { kind: 'numbers', expressions: [createTap2Expr(90, '+', 9), createTap2Expr(95, '-', 2)] },
    { kind: 'numbers', expressions: [createTap2Expr(20, '+', 2), createTap2Expr(30, '+', 1)] },
    { kind: 'numbers', expressions: [createTap2Expr(20, '-', 10), createTap2Expr(10, '+', 1)] },
    { kind: 'start' },
  ],
];

/** Danh sách toàn bộ 30 ô của Mức Nâng cao */
export const TAP2_ADVANCED_BOARD_CELLS_GRID: readonly Tap2AdvancedBoardCell[] =
  ADVANCED_TAP2_GRID_LAYOUT.flatMap((rowItems, rIdx) => {
    const row = (rIdx + 1) as Tap2AdvancedBoardCell['row'];
    return rowItems.map((item, cIdx) => {
      const col = (cIdx + 1) as Tap2AdvancedBoardCell['col'];
      const index = rowColToIndex(row, col);
      return item.kind === 'numbers'
        ? { index, row, col, kind: 'numbers' as const, expressions: item.expressions }
        : { index, row, col, kind: item.kind };
    });
  });

/** Tra cứu nhanh ô Mức Nâng cao theo chỉ số nội bộ 0..29 */
export const TAP2_ADVANCED_BOARD_CELL_BY_INDEX: Readonly<Record<number, Tap2AdvancedBoardCell>> =
  Object.fromEntries(TAP2_ADVANCED_BOARD_CELLS_GRID.map((cell) => [cell.index, cell]));

/**
 * Xác định chỉ số (0 hoặc 1) của phép tính có KẾT QUẢ BÉ HƠN (bằng so sánh số, không dùng eval hay chuỗi).
 */
export function getSmallerExpressionIndex(
  expressions: readonly [Tap2MathExpressionItem, Tap2MathExpressionItem]
): 0 | 1 {
  return expressions[0].result < expressions[1].result ? 0 : 1;
}

/** Kiểm tra một phép tính cộng hoặc trừ có thuộc dạng KHÔNG NHỚ trong phạm vi 100 hay không */
export function isNoRegroupingArithmetic(expr: Tap2MathExpressionItem): boolean {
  if (expr.left < 0 || expr.left > 100 || expr.right < 0 || expr.right > 100) return false;
  if (expr.result < 0 || expr.result > 100) return false;

  const computed = expr.op === '+' ? expr.left + expr.right : expr.left - expr.right;
  if (computed !== expr.result) return false;

  const uLeft = expr.left % 10;
  const uRight = expr.right % 10;
  if (expr.op === '+') {
    return uLeft + uRight < 10;
  }
  return uLeft >= uRight;
}

/**
 * Kiểm chứng toàn diện bàn chơi Mức Nâng cao Tập hai:
 * - Đủ 30 ô (1 xuất phát, 28 ô nhiệm vụ, 1 đích) -> 56 phép tính.
 * - Tất cả 56 phép tính đều cộng/trừ không nhớ trong phạm vi 0..100, không âm.
 * - Kết quả từng phép tính khớp chính xác 100% với cặp số tương ứng ở Mức Cơ bản.
 */
export function validateTap2AdvancedBoardIntegrity(): boolean {
  if (!validateTap2BoardIntegrity()) return false;
  if (TAP2_ADVANCED_BOARD_CELLS_GRID.length !== BOARD_ROWS * BOARD_COLS) return false;
  if (TAP2_ADVANCED_BOARD_CELL_BY_INDEX[START_INDEX]?.kind !== 'start') return false;
  if (TAP2_ADVANCED_BOARD_CELL_BY_INDEX[FINISH_INDEX]?.kind !== 'finish') return false;

  for (let i = 1; i < FINISH_INDEX; i++) {
    const advCell = TAP2_ADVANCED_BOARD_CELL_BY_INDEX[i];
    const basicCell = TAP2_BOARD_CELL_BY_INDEX[i];
    if (!advCell || advCell.kind !== 'numbers' || !advCell.expressions) return false;
    if (!basicCell || basicCell.kind !== 'numbers' || !basicCell.pair) return false;

    const [e0, e1] = advCell.expressions;
    const [b0, b1] = basicCell.pair;
    if (!isNoRegroupingArithmetic(e0) || !isNoRegroupingArithmetic(e1)) return false;
    if (e0.result === e1.result) return false;
    if (e0.result !== b0 || e1.result !== b1) return false;
  }
  return true;
}
