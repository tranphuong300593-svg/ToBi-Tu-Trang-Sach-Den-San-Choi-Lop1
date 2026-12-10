import {
  planSmartRaceDie,
  type SmartDiceSide,
  type SmartDiceTracker,
} from '../../utils/smartDice';
import type {
  AdvancedBoardCell,
  BoardCell,
  MathExpressionItem,
  Point2D,
  SpecialLink,
} from './types';

/**
 * DỮ LIỆU CHÍNH XÁC 100% THEO SÁCH GIÁO KHOA TOÁN 1 – TẬP MỘT
 * (Bộ sách Kết nối tri thức với cuộc sống – Trò chơi Cầu thang – Cầu trượt)
 *
 * - Bàn chơi gồm 6 hàng × 5 cột = 30 ô.
 * - Hàng 1 ở trên cùng, Hàng 6 ở dưới cùng; Cột 1 ở trái, Cột 5 ở phải.
 * - Đường đi zích zắc từ ô 0 (XUẤT PHÁT, Hàng 6 Cột 5) đến ô 29 (ĐÍCH, Hàng 1 Cột 5):
 *     Hàng 6: 4 <- 3 <- 2 <- 1 <- 0  (phải sang trái)
 *     Hàng 5: 5 -> 6 -> 7 -> 8 -> 9  (trái sang phải)
 *     Hàng 4: 14 <- 13 <- 12 <- 11 <- 10 (phải sang trái)
 *     Hàng 3: 15 -> 16 -> 17 -> 18 -> 19 (trái sang phải)
 *     Hàng 2: 24 <- 23 <- 22 <- 21 <- 20 (phải sang trái)
 *     Hàng 1: 25 -> 26 -> 27 -> 28 -> 29 (trái sang phải)
 */

export const BOARD_ROWS = 6;
export const BOARD_COLS = 5;
export const START_INDEX = 0;
export const FINISH_INDEX = 29;

// Kích thước chuẩn của hệ tọa độ SVG bàn chơi (tỉ lệ ~1.28:1 cân đối giữa khung 16:9)
export const SVG_PADDING_X = 12;
export const SVG_PADDING_Y = 12;
export const CELL_W = 132;
export const CELL_H = 84;
export const SVG_WIDTH = SVG_PADDING_X * 2 + CELL_W * BOARD_COLS; // 684
export const SVG_HEIGHT = SVG_PADDING_Y * 2 + CELL_H * BOARD_ROWS; // 528

/**
 * Bảng dữ liệu chính xác theo từng hàng (Hàng 1 -> Hàng 6, Cột 1 -> Cột 5).
 * Tuyệt đối không đảo vị trí hai số trong từng ô và không sinh số ngẫu nhiên.
 */
const SGK_GRID_LAYOUT: ReadonlyArray<
  ReadonlyArray<{ kind: 'start' | 'finish' } | { kind: 'numbers'; pair: readonly [number, number] }>
> = [
  // Hàng 1 (trên cùng): chỉ số 25, 26, 27, 28, 29
  [
    { kind: 'numbers', pair: [5, 6] },
    { kind: 'numbers', pair: [2, 1] },
    { kind: 'numbers', pair: [9, 8] },
    { kind: 'numbers', pair: [2, 4] },
    { kind: 'finish' },
  ],
  // Hàng 2: chỉ số 24, 23, 22, 21, 20
  [
    { kind: 'numbers', pair: [6, 10] },
    { kind: 'numbers', pair: [5, 1] },
    { kind: 'numbers', pair: [8, 3] },
    { kind: 'numbers', pair: [5, 8] },
    { kind: 'numbers', pair: [7, 4] },
  ],
  // Hàng 3: chỉ số 15, 16, 17, 18, 19
  [
    { kind: 'numbers', pair: [10, 9] },
    { kind: 'numbers', pair: [6, 9] },
    { kind: 'numbers', pair: [8, 10] },
    { kind: 'numbers', pair: [3, 9] },
    { kind: 'numbers', pair: [9, 7] },
  ],
  // Hàng 4: chỉ số 14, 13, 12, 11, 10
  [
    { kind: 'numbers', pair: [8, 1] },
    { kind: 'numbers', pair: [3, 5] },
    { kind: 'numbers', pair: [5, 2] },
    { kind: 'numbers', pair: [3, 10] },
    { kind: 'numbers', pair: [9, 3] },
  ],
  // Hàng 5: chỉ số 5, 6, 7, 8, 9
  [
    { kind: 'numbers', pair: [2, 5] },
    { kind: 'numbers', pair: [1, 4] },
    { kind: 'numbers', pair: [0, 6] },
    { kind: 'numbers', pair: [4, 3] },
    { kind: 'numbers', pair: [8, 5] },
  ],
  // Hàng 6 (dưới cùng): chỉ số 4, 3, 2, 1, 0
  [
    { kind: 'numbers', pair: [3, 8] },
    { kind: 'numbers', pair: [2, 6] },
    { kind: 'numbers', pair: [3, 1] },
    { kind: 'numbers', pair: [0, 1] },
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

/** Danh sách toàn bộ 30 ô theo đúng thứ tự hiển thị lưới (Hàng 1 Cột 1 -> Hàng 6 Cột 5) */
export const BOARD_CELLS_GRID: readonly BoardCell[] = SGK_GRID_LAYOUT.flatMap((rowItems, rIdx) => {
  const row = (rIdx + 1) as BoardCell['row'];
  return rowItems.map((item, cIdx) => {
    const col = (cIdx + 1) as BoardCell['col'];
    const index = rowColToIndex(row, col);
    return item.kind === 'numbers'
      ? { index, row, col, kind: 'numbers' as const, pair: item.pair }
      : { index, row, col, kind: item.kind };
  });
});

/** Tra cứu nhanh ô theo chỉ số nội bộ 0..29 */
export const BOARD_CELL_BY_INDEX: Readonly<Record<number, BoardCell>> = Object.fromEntries(
  BOARD_CELLS_GRID.map((cell) => [cell.index, cell])
);

/**
 * 2 CẦU THANG VÀ 2 CẦU TRƯỢT KHỚP TUYỆT ĐỐI VỚI ẢNH SGK:
 * - Cầu thang 1: ô 3 (H6, C2: 2 & 6) -> ô 14 (H4, C1: 8 & 1)
 * - Cầu thang 2: ô 12 (H4, C3: 5 & 2) -> ô 23 (H2, C2: 5 & 1)
 * - Cầu trượt 1: ô 27 (H1, C3: 9 & 8) -> ô 16 (H3, C2: 6 & 9)
 * - Cầu trượt 2: ô 18 (H3, C4: 3 & 9) -> ô 9 (H5, C5: 8 & 5)
 */
export const SPECIAL_LINKS: readonly SpecialLink[] = [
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
    fromIndex: 12,
    toIndex: 23,
    fromRow: 4,
    fromCol: 3,
    toRow: 2,
    toCol: 2,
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

export const SPECIAL_LINK_FROM_INDEX: Readonly<Record<number, SpecialLink>> = Object.fromEntries(
  SPECIAL_LINKS.map((link) => [link.fromIndex, link])
);

/** Tọa độ góc trên trái của 1 ô theo hàng (1..6) và cột (1..5) */
export function getCellOrigin(row: number, col: number): Point2D {
  return {
    x: SVG_PADDING_X + (col - 1) * CELL_W,
    y: SVG_PADDING_Y + (row - 1) * CELL_H,
  };
}

/** Tọa độ tâm của 1 ô theo chỉ số 0..29 */
export function getCellCenter(index: number): Point2D {
  const cell = BOARD_CELL_BY_INDEX[index] ?? BOARD_CELL_BY_INDEX[START_INDEX];
  const origin = getCellOrigin(cell.row, cell.col);
  return {
    x: origin.x + CELL_W / 2,
    y: origin.y + CELL_H / 2,
  };
}

/**
 * Tọa độ đặt quân cờ trong một ô sao cho:
 * - Không che khuất hai ô số ở giữa.
 * - Khi 2 quân cờ cùng đứng trong một ô, bố trí lệch nhau gọn gàng (trái / phải) ở mép trên ô.
 */
export function getPieceAnchor(
  index: number,
  side: 'blue' | 'orange',
  sharedWithOther: boolean
): Point2D {
  const cell = BOARD_CELL_BY_INDEX[index] ?? BOARD_CELL_BY_INDEX[START_INDEX];
  const origin = getCellOrigin(cell.row, cell.col);

  if (cell.kind === 'start') {
    // Ô XUẤT PHÁT: đặt quân cờ gọn ở góc trên hoặc dưới tránh chữ XUẤT PHÁT
    if (sharedWithOther) {
      return {
        x: origin.x + (side === 'blue' ? 44 : 90),
        y: origin.y + 18,
      };
    }
    return {
      x: origin.x + CELL_W / 2,
      y: origin.y + 18,
    };
  }

  if (cell.kind === 'finish') {
    if (sharedWithOther) {
      return {
        x: origin.x + (side === 'blue' ? 44 : 90),
        y: origin.y + 20,
      };
    }
    return {
      x: origin.x + CELL_W / 2,
      y: origin.y + 20,
    };
  }

  // Ô chứa cặp số: các thẻ số nằm ở khoảng y = origin.y + 28..72 -> đặt quân cờ gọn phía trên
  if (sharedWithOther) {
    return {
      x: origin.x + (side === 'blue' ? 38 : 94),
      y: origin.y + 18,
    };
  }
  return {
    x: origin.x + (side === 'blue' ? 38 : 94),
    y: origin.y + 18,
  };
}

/**
 * Hệ tọa độ hình học chuẩn cho 2 cầu thang và 2 cầu trượt.
 * Điểm đầu và điểm cuối khớp tuyệt đối với vị trí ảnh SGK và dùng chung cho cả vẽ SVG lẫn hoạt ảnh di chuyển quân cờ!
 */
export interface LadderGeometry {
  id: 'ladder-1' | 'ladder-2';
  start: Point2D; // Chân cầu thang (dưới phải)
  end: Point2D; // Đầu cầu thang (trên trái)
  rungs: number;
  width: number;
}

export interface SlideGeometry {
  id: 'slide-1' | 'slide-2';
  p0: Point2D; // Đầu trên cầu trượt
  cp1: Point2D; // Điểm uốn 1 (cubic bezier)
  cp2: Point2D; // Điểm uốn 2 (cubic bezier)
  p3: Point2D; // Cuối dưới cầu trượt
  width: number;
}

export const LADDER_GEOMETRIES: Record<'ladder-1' | 'ladder-2', LadderGeometry> = (() => {
  // Cầu thang 1: Chân tại H6 C2 (ô 3: 2 & 6), đầu tại H4 C1 (ô 14: 8 & 1)
  const l1StartOrigin = getCellOrigin(6, 2);
  const l1EndOrigin = getCellOrigin(4, 1);

  // Cầu thang 2: Chân tại H4 C3 (ô 12: 5 & 2), đầu tại H2 C2 (ô 23: 5 & 1)
  const l2StartOrigin = getCellOrigin(4, 3);
  const l2EndOrigin = getCellOrigin(2, 2);

  return {
    'ladder-1': {
      id: 'ladder-1',
      start: { x: l1StartOrigin.x + 26, y: l1StartOrigin.y + 22 },
      end: { x: l1EndOrigin.x + 68, y: l1EndOrigin.y + 72 },
      rungs: 7,
      width: 24,
    },
    'ladder-2': {
      id: 'ladder-2',
      start: { x: l2StartOrigin.x + 26, y: l2StartOrigin.y + 22 },
      end: { x: l2EndOrigin.x + 68, y: l2EndOrigin.y + 72 },
      rungs: 7,
      width: 24,
    },
  };
})();

export const SLIDE_GEOMETRIES: Record<'slide-1' | 'slide-2', SlideGeometry> = (() => {
  // Cầu trượt 1: Đầu tại H1 C3 (ô 27: 9 & 8), cuối tại H3 C2 (ô 16: 6 & 9)
  const s1StartOrigin = getCellOrigin(1, 3);
  const s1EndOrigin = getCellOrigin(3, 2);

  // Cầu trượt 2: Đầu tại H3 C4 (ô 18: 3 & 9), cuối tại H5 C5 (ô 9: 8 & 5)
  const s2StartOrigin = getCellOrigin(3, 4);
  const s2EndOrigin = getCellOrigin(5, 5);

  return {
    'slide-1': {
      id: 'slide-1',
      p0: { x: s1StartOrigin.x + 34, y: s1StartOrigin.y + 74 },
      cp1: { x: s1StartOrigin.x - 42, y: s1StartOrigin.y + 92 },
      cp2: { x: s1EndOrigin.x + 26, y: s1EndOrigin.y - 26 },
      p3: { x: s1EndOrigin.x + 42, y: s1EndOrigin.y + 22 },
      width: 26,
    },
    'slide-2': {
      id: 'slide-2',
      p0: { x: s2StartOrigin.x + 62, y: s2StartOrigin.y + 74 },
      cp1: { x: s2StartOrigin.x + 124, y: s2StartOrigin.y + 96 },
      cp2: { x: s2EndOrigin.x - 4, y: s2EndOrigin.y - 30 },
      p3: { x: s2EndOrigin.x + 56, y: s2EndOrigin.y + 22 },
      width: 26,
    },
  };
})();

/** Nội suy tọa độ trên đoạn thẳng cầu thang (t thuộc [0, 1]) */
export function sampleLadderPoint(id: 'ladder-1' | 'ladder-2', t: number): Point2D {
  const g = LADDER_GEOMETRIES[id];
  const clamped = Math.max(0, Math.min(1, t));
  return {
    x: g.start.x + (g.end.x - g.start.x) * clamped,
    y: g.start.y + (g.end.y - g.start.y) * clamped,
  };
}

/** Nội suy tọa độ trên đường cong Cubic Bezier của cầu trượt (t thuộc [0, 1]) */
export function sampleSlidePoint(id: 'slide-1' | 'slide-2', t: number): Point2D {
  const { p0, cp1, cp2, p3 } = SLIDE_GEOMETRIES[id];
  const u = Math.max(0, Math.min(1, t));
  const inv = 1 - u;
  const x =
    inv * inv * inv * p0.x +
    3 * inv * inv * u * cp1.x +
    3 * inv * u * u * cp2.x +
    u * u * u * p3.x;
  const y =
    inv * inv * inv * p0.y +
    3 * inv * inv * u * cp1.y +
    3 * inv * u * u * cp2.y +
    u * u * u * p3.y;
  return { x, y };
}

/** Gieo xúc xắc 6 mặt công bằng tuyệt đối (xác suất mỗi mặt 1/6, không thiên vị) */
export function rollFairDie(): number {
  return Math.floor(Math.random() * 6) + 1;
}

/**
 * Xúc xắc thông minh cho trò chơi đua về đích Cầu thang – Cầu trượt (Tập 1):
 * - Cân bằng và công bằng tuyệt đối giữa hai bên, giữ nguyên sự kịch tính leo thang / trượt cầu trượt.
 * - Ngăn lặp vòng vô tận ở các ô cầu trượt và chống chững bước cuối hành trình.
 */
export function rollSmartRaceDie(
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
      const link = rawLanding < FINISH_INDEX ? SPECIAL_LINK_FROM_INDEX[rawLanding] : undefined;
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

/** Xác định số lớn hơn trong cặp số của một ô */
export function getLargerNumber(pair: readonly [number, number]): number {
  return pair[0] > pair[1] ? pair[0] : pair[1];
}

/** Kiểm chứng tự động cấu trúc bàn chơi SGK (30 ô, 28 cặp số khác nhau, 4 liên kết hợp lệ) */
export function validateBoardIntegrity(): boolean {
  if (BOARD_CELLS_GRID.length !== 30) return false;
  if (BOARD_CELL_BY_INDEX[START_INDEX]?.kind !== 'start') return false;
  if (BOARD_CELL_BY_INDEX[FINISH_INDEX]?.kind !== 'finish') return false;
  for (let i = 1; i < FINISH_INDEX; i++) {
    const cell = BOARD_CELL_BY_INDEX[i];
    if (!cell || cell.kind !== 'numbers' || !cell.pair) return false;
    if (cell.pair[0] === cell.pair[1]) return false;
  }
  for (const link of SPECIAL_LINKS) {
    const fromCell = BOARD_CELL_BY_INDEX[link.fromIndex];
    const toCell = BOARD_CELL_BY_INDEX[link.toIndex];
    if (!fromCell || !toCell) return false;
    if (fromCell.row !== link.fromRow || fromCell.col !== link.fromCol) return false;
    if (toCell.row !== link.toRow || toCell.col !== link.toCol) return false;
    if (link.type === 'ladder' && link.toIndex <= link.fromIndex) return false;
    if (link.type === 'slide' && link.toIndex >= link.fromIndex) return false;
  }
  return true;
}

// ===========================================================================
// BỘ DỮ LIỆU RIÊNG CHO MỨC NÂNG CAO – BÉ CHINH PHỤC (CỘNG, TRỪ PHẠM VI 10)
// Không ghi đè dữ liệu mức cơ bản. Kết quả từng phép tính khớp chính xác 100%
// với cặp số ở cùng vị trí trên bàn chơi SGK mức cơ bản.
// ===========================================================================

function createExpr(left: number, op: '+' | '-', right: number): MathExpressionItem {
  const result = op === '+' ? left + right : left - right;
  const symbol = op === '+' ? '+' : '−';
  return {
    left,
    op,
    right,
    display: `${left} ${symbol} ${right}`,
    compactDisplay: `${left} ${symbol} ${right}`,
    result,
  };
}

const ADVANCED_GRID_LAYOUT: ReadonlyArray<
  ReadonlyArray<
    | { kind: 'start' | 'finish' }
    | { kind: 'numbers'; expressions: readonly [MathExpressionItem, MathExpressionItem] }
  >
> = [
  // Hàng 1 (trên cùng): kết quả [5,6], [2,1], [9,8], [2,4], ĐÍCH
  [
    { kind: 'numbers', expressions: [createExpr(2, '+', 3), createExpr(4, '+', 2)] },
    { kind: 'numbers', expressions: [createExpr(5, '-', 3), createExpr(4, '-', 3)] },
    { kind: 'numbers', expressions: [createExpr(4, '+', 5), createExpr(10, '-', 2)] },
    { kind: 'numbers', expressions: [createExpr(1, '+', 1), createExpr(7, '-', 3)] },
    { kind: 'finish' },
  ],
  // Hàng 2: kết quả [6,10], [5,1], [8,3], [5,8], [7,4]
  [
    { kind: 'numbers', expressions: [createExpr(2, '+', 4), createExpr(6, '+', 4)] },
    { kind: 'numbers', expressions: [createExpr(8, '-', 3), createExpr(3, '-', 2)] },
    { kind: 'numbers', expressions: [createExpr(5, '+', 3), createExpr(7, '-', 4)] },
    { kind: 'numbers', expressions: [createExpr(2, '+', 3), createExpr(4, '+', 4)] },
    { kind: 'numbers', expressions: [createExpr(3, '+', 4), createExpr(6, '-', 2)] },
  ],
  // Hàng 3: kết quả [10,9], [6,9], [8,10], [3,9], [9,7]
  [
    { kind: 'numbers', expressions: [createExpr(5, '+', 5), createExpr(10, '-', 1)] },
    { kind: 'numbers', expressions: [createExpr(8, '-', 2), createExpr(4, '+', 5)] },
    { kind: 'numbers', expressions: [createExpr(10, '-', 2), createExpr(7, '+', 3)] },
    { kind: 'numbers', expressions: [createExpr(1, '+', 2), createExpr(6, '+', 3)] },
    { kind: 'numbers', expressions: [createExpr(5, '+', 4), createExpr(9, '-', 2)] },
  ],
  // Hàng 4: kết quả [8,1], [3,5], [5,2], [3,10], [9,3]
  [
    { kind: 'numbers', expressions: [createExpr(6, '+', 2), createExpr(5, '-', 4)] },
    { kind: 'numbers', expressions: [createExpr(7, '-', 4), createExpr(2, '+', 3)] },
    { kind: 'numbers', expressions: [createExpr(9, '-', 4), createExpr(6, '-', 4)] },
    { kind: 'numbers', expressions: [createExpr(1, '+', 2), createExpr(8, '+', 2)] },
    { kind: 'numbers', expressions: [createExpr(4, '+', 5), createExpr(8, '-', 5)] },
  ],
  // Hàng 5: kết quả [2,5], [1,4], [0,6], [4,3], [8,5]
  [
    { kind: 'numbers', expressions: [createExpr(4, '-', 2), createExpr(1, '+', 4)] },
    { kind: 'numbers', expressions: [createExpr(6, '-', 5), createExpr(2, '+', 2)] },
    { kind: 'numbers', expressions: [createExpr(4, '-', 4), createExpr(9, '-', 3)] },
    { kind: 'numbers', expressions: [createExpr(7, '-', 3), createExpr(1, '+', 2)] },
    { kind: 'numbers', expressions: [createExpr(3, '+', 5), createExpr(8, '-', 3)] },
  ],
  // Hàng 6 (dưới cùng): kết quả [3,8], [2,6], [3,1], [0,1], XUẤT PHÁT
  [
    { kind: 'numbers', expressions: [createExpr(1, '+', 2), createExpr(4, '+', 4)] },
    { kind: 'numbers', expressions: [createExpr(5, '-', 3), createExpr(3, '+', 3)] },
    { kind: 'numbers', expressions: [createExpr(6, '-', 3), createExpr(2, '-', 1)] },
    { kind: 'numbers', expressions: [createExpr(3, '-', 3), createExpr(5, '-', 4)] },
    { kind: 'start' },
  ],
];

/** Danh sách 30 ô của bàn chơi Mức Nâng cao */
export const ADVANCED_BOARD_CELLS_GRID: readonly AdvancedBoardCell[] = ADVANCED_GRID_LAYOUT.flatMap(
  (rowItems, rIdx) => {
    const row = (rIdx + 1) as AdvancedBoardCell['row'];
    return rowItems.map((item, cIdx) => {
      const col = (cIdx + 1) as AdvancedBoardCell['col'];
      const index = rowColToIndex(row, col);
      return item.kind === 'numbers'
        ? { index, row, col, kind: 'numbers' as const, expressions: item.expressions }
        : { index, row, col, kind: item.kind };
    });
  }
);

/** Tra cứu nhanh ô Mức Nâng cao theo chỉ số nội bộ 0..29 */
export const ADVANCED_BOARD_CELL_BY_INDEX: Readonly<Record<number, AdvancedBoardCell>> =
  Object.fromEntries(ADVANCED_BOARD_CELLS_GRID.map((cell) => [cell.index, cell]));

/** Xác định chỉ số (0 hoặc 1) của phép tính có kết quả lớn hơn */
export function getLargerExpressionIndex(
  expressions: readonly [MathExpressionItem, MathExpressionItem]
): 0 | 1 {
  return expressions[0].result > expressions[1].result ? 0 : 1;
}

/**
 * Kiểm chứng toàn diện bàn chơi Mức Nâng cao:
 * - Đủ 30 ô (28 ô phép tính, 1 xuất phát, 1 đích).
 * - Mọi toán hạng và kết quả đều thuộc [0, 10], chỉ dùng phép + và −.
 * - Hai phép tính trong cùng một ô có kết quả khác nhau và khớp tuyệt đối với cặp số ở Mức Cơ bản.
 */
export function validateAdvancedBoardIntegrity(): boolean {
  if (!validateBoardIntegrity()) return false;
  if (ADVANCED_BOARD_CELLS_GRID.length !== 30) return false;
  if (ADVANCED_BOARD_CELL_BY_INDEX[START_INDEX]?.kind !== 'start') return false;
  if (ADVANCED_BOARD_CELL_BY_INDEX[FINISH_INDEX]?.kind !== 'finish') return false;

  for (let i = 1; i < FINISH_INDEX; i++) {
    const advCell = ADVANCED_BOARD_CELL_BY_INDEX[i];
    const basicCell = BOARD_CELL_BY_INDEX[i];
    if (!advCell || advCell.kind !== 'numbers' || !advCell.expressions) return false;
    if (!basicCell || basicCell.kind !== 'numbers' || !basicCell.pair) return false;

    const [e0, e1] = advCell.expressions;
    const [b0, b1] = basicCell.pair;

    for (const e of [e0, e1]) {
      if (e.left < 0 || e.left > 10 || e.right < 0 || e.right > 10) return false;
      if (e.result < 0 || e.result > 10) return false;
      const computed = e.op === '+' ? e.left + e.right : e.left - e.right;
      if (computed !== e.result) return false;
    }

    if (e0.result === e1.result) return false;
    if (e0.result !== b0 || e1.result !== b1) return false;
  }
  return true;
}
