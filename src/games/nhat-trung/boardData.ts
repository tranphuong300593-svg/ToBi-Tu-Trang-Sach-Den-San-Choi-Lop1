import type { DifficultyLevel } from '../../types/game';
import {
  planSmartCollectionRoll,
  type SmartDiceTracker,
} from '../../utils/smartDice';
import type {
  BoardValidationResult,
  EggBoardData,
  TriangleCell,
  TriangleOrientation,
  Vertex2D,
} from './types';

export const BOARD_ROWS = 8;
export const BOARD_COLS = 10;
export const TARGET_EGGS_TO_WIN = 6;

const TRIANGLE_SIDE = 96;
const TRIANGLE_HEIGHT = (TRIANGLE_SIDE * Math.sqrt(3)) / 2;
const BOARD_PADDING = 18;

/**
 * 16 vị trí ô trứng đã được kiểm chứng toán học trên lưới 8 hàng × 10 tam giác (80 ô):
 * - Mỗi hàng có đúng 2 ô trứng (8 tam giác hướng lên, 8 tam giác hướng xuống).
 * - Mỗi ô trứng có đúng 3 ô tam giác chung cạnh (xác định bằng 2 đỉnh chung).
 * - 16 bộ 3 ô bao quanh đôi một rời nhau, đảm bảo tuyệt đối không xảy ra xung đột giá trị
 *   ở cả mức Cơ bản (1–6) lẫn mức Nâng cao (2–10).
 *
 * Cấu trúc dữ liệu tách rời giúp dễ dàng đối chiếu và tinh chỉnh 1-1 với ảnh SGK khi cần.
 */
const EGG_SLOTS: ReadonlyArray<{ row: number; col: number; patternIndex: number }> = [
  { row: 0, col: 2, patternIndex: 0 },
  { row: 0, col: 6, patternIndex: 3 },
  { row: 1, col: 4, patternIndex: 1 },
  { row: 1, col: 8, patternIndex: 4 },
  { row: 2, col: 1, patternIndex: 2 },
  { row: 2, col: 4, patternIndex: 5 },
  { row: 3, col: 1, patternIndex: 4 },
  { row: 3, col: 6, patternIndex: 0 },
  { row: 4, col: 3, patternIndex: 3 },
  { row: 4, col: 6, patternIndex: 2 },
  { row: 5, col: 1, patternIndex: 5 },
  { row: 5, col: 8, patternIndex: 1 },
  { row: 6, col: 4, patternIndex: 0 },
  { row: 6, col: 8, patternIndex: 3 },
  { row: 7, col: 2, patternIndex: 1 },
  { row: 7, col: 6, patternIndex: 4 },
];

/**
 * Giá trị 3 ô số bao quanh 16 quả trứng ở mức Cơ bản (1–6):
 * Đủ cả 6 số từ 1 đến 6, phân bố đều 2–3 quả trứng mỗi số và trải đều trên 8 hàng.
 */
const BASIC_EGG_VALUES: ReadonlyArray<number> = [
  1, 4,
  6, 2,
  3, 5,
  4, 1,
  2, 6,
  5, 3,
  3, 4,
  5, 2,
];

/**
 * Giá trị 3 ô số bao quanh 16 quả trứng ở mức Nâng cao (2–10):
 * - Phủ đầy đủ tất cả các tổng từ 2 đến 10 (mỗi số có ít nhất 1 quả trứng).
 * - Ưu tiên nhiều quả trứng hơn cho các tổng thường gặp khi gieo 2 xúc xắc (tổng 7 có 3 trứng;
 *   các tổng 4, 5, 6, 8, 9 có 2 trứng; các tổng ít gặp 2, 3, 10 có 1 trứng).
 */
const ADVANCED_EGG_VALUES: ReadonlyArray<number> = [
  2, 7,
  5, 9,
  4, 8,
  6, 3,
  10, 5,
  7, 4,
  8, 6,
  7, 9,
];

/** Các số lấp đầy các ô rìa không kề cạnh với ô trứng để bàn chơi hoàn chỉnh, tự nhiên */
const BASIC_FILLER_SEQUENCE: ReadonlyArray<number> = [
  2, 5, 3, 6, 1, 4, 6, 2, 5, 1, 3, 4, 6, 1, 4, 3,
];

const ADVANCED_FILLER_SEQUENCE: ReadonlyArray<number> = [
  3, 6, 8, 4, 9, 5, 7, 2, 10, 6, 4, 8, 5, 7, 9, 3,
];

function makeCellId(row: number, col: number): string {
  return `r${row}c${col}`;
}

function toVertex(u: number, v: number): Vertex2D {
  return {
    u,
    v,
    x: BOARD_PADDING + u * (TRIANGLE_SIDE / 2),
    y: BOARD_PADDING + v * TRIANGLE_HEIGHT,
  };
}

/**
 * Đếm số đỉnh lưới trùng nhau giữa hai tam giác.
 * Hai tam giác chung cạnh khi và chỉ khi chúng có đúng 2 đỉnh trùng nhau.
 */
function countSharedVertices(a: TriangleCell, b: TriangleCell): number {
  let shared = 0;
  for (const va of a.vertices) {
    if (b.vertices.some((vb) => vb.u === va.u && vb.v === va.v)) {
      shared += 1;
    }
  }
  return shared;
}

/**
 * Xây dựng toàn bộ lưới 8 hàng tam giác ghép kín (80 ô), tính quan hệ chung cạnh
 * bằng thuật toán so khớp đúng 2 đỉnh chung, gán 16 quả trứng và 3 ô số bao quanh.
 */
export function createEggBoard(level: DifficultyLevel): EggBoardData {
  const cells: TriangleCell[] = [];
  const eggSlotMap = new Map<string, { index: number; patternIndex: number }>();

  EGG_SLOTS.forEach((slot, index) => {
    eggSlotMap.set(makeCellId(slot.row, slot.col), {
      index,
      patternIndex: slot.patternIndex,
    });
  });

  for (let row = 0; row < BOARD_ROWS; row += 1) {
    for (let col = 0; col < BOARD_COLS; col += 1) {
      const id = makeCellId(row, col);
      const orientation: TriangleOrientation = (row + col) % 2 === 0 ? 'up' : 'down';

      const vertices: [Vertex2D, Vertex2D, Vertex2D] =
        orientation === 'up'
          ? [toVertex(col + 1, row), toVertex(col, row + 1), toVertex(col + 2, row + 1)]
          : [toVertex(col, row), toVertex(col + 2, row), toVertex(col + 1, row + 1)];

      const center = {
        x: (vertices[0].x + vertices[1].x + vertices[2].x) / 3,
        y: (vertices[0].y + vertices[1].y + vertices[2].y) / 3,
      };

      const eggMeta = eggSlotMap.get(id);
      cells.push({
        id,
        row,
        col,
        orientation,
        vertices,
        center,
        type: eggMeta ? 'egg' : 'number',
        value: null,
        adjacentIds: [],
        picked: false,
        eggPatternIndex: eggMeta ? eggMeta.patternIndex : undefined,
      });
    }
  }

  // Xác định danh sách ô chung cạnh dựa hoàn toàn vào 2 đỉnh chung của hai tam giác
  for (let i = 0; i < cells.length; i += 1) {
    for (let j = i + 1; j < cells.length; j += 1) {
      if (countSharedVertices(cells[i], cells[j]) === 2) {
        cells[i].adjacentIds.push(cells[j].id);
        cells[j].adjacentIds.push(cells[i].id);
      }
    }
  }

  const cellMap: Record<string, TriangleCell> = {};
  for (const cell of cells) {
    cellMap[cell.id] = cell;
  }

  const targetValues = level === 'basic' ? BASIC_EGG_VALUES : ADVANCED_EGG_VALUES;
  const eggIds: string[] = [];

  // Gán cùng một giá trị cho đúng 3 ô số chung cạnh với từng quả trứng
  EGG_SLOTS.forEach((slot, index) => {
    const eggId = makeCellId(slot.row, slot.col);
    const eggCell = cellMap[eggId];
    const value = targetValues[index];
    eggIds.push(eggId);

    for (const neighborId of eggCell.adjacentIds) {
      const neighbor = cellMap[neighborId];
      if (neighbor.type === 'number') {
        neighbor.value = value;
      }
    }
  });

  // Gán số hợp lệ cho các ô rìa chưa được gán
  const fillerSeq = level === 'basic' ? BASIC_FILLER_SEQUENCE : ADVANCED_FILLER_SEQUENCE;
  let fillerCursor = 0;
  for (const cell of cells) {
    if (cell.type === 'number' && cell.value === null) {
      cell.value = fillerSeq[fillerCursor % fillerSeq.length];
      fillerCursor += 1;
    }
  }

  const viewBoxWidth = BOARD_PADDING * 2 + (BOARD_COLS + 1) * (TRIANGLE_SIDE / 2);
  const viewBoxHeight = BOARD_PADDING * 2 + BOARD_ROWS * TRIANGLE_HEIGHT;

  return {
    level,
    rows: BOARD_ROWS,
    cols: BOARD_COLS,
    viewBoxWidth,
    viewBoxHeight,
    cells,
    cellMap,
    eggIds,
  };
}

/**
 * Kiểm tra tính hợp lệ toán học của toàn bộ bàn chơi:
 * - Đủ 16 quả trứng
 * - Mỗi quả trứng có đúng 3 ô số chung cạnh và cả 3 ô cùng giá trị
 * - Đủ phạm vi giá trị (1–6 cho Cơ bản, 2–10 cho Nâng cao)
 */
export function validateEggBoard(board: EggBoardData): BoardValidationResult {
  const errors: string[] = [];
  const eggs = board.cells.filter((c) => c.type === 'egg');

  if (eggs.length !== 16) {
    errors.push(`Số quả trứng phải là 16 (hiện tại: ${eggs.length}).`);
  }

  const coveredValues = new Set<number>();

  for (const egg of eggs) {
    if (egg.adjacentIds.length !== 3) {
      errors.push(`Ô trứng ${egg.id} không có đúng 3 ô chung cạnh (${egg.adjacentIds.length}).`);
      continue;
    }
    const neighbors = egg.adjacentIds.map((id) => board.cellMap[id]);
    if (neighbors.some((n) => !n || n.type !== 'number' || n.value === null)) {
      errors.push(`Ô trứng ${egg.id} có ô chung cạnh không phải ô số.`);
      continue;
    }
    const firstVal = neighbors[0].value!;
    if (!neighbors.every((n) => n.value === firstVal)) {
      errors.push(`Ô trứng ${egg.id} có 3 ô số bao quanh không giống nhau.`);
      continue;
    }
    coveredValues.add(firstVal);
  }

  const expectedRange =
    board.level === 'basic' ? [1, 2, 3, 4, 5, 6] : [2, 3, 4, 5, 6, 7, 8, 9, 10];
  for (const num of expectedRange) {
    if (!coveredValues.has(num)) {
      errors.push(`Thiếu quả trứng mang giá trị ${num} ở mức ${board.level}.`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    eggCount: eggs.length,
  };
}

/**
 * Thuật toán kiểm tra chính xác một quả trứng có hợp lệ với giá trị cần tìm hay không:
 * 1. Ô tồn tại, là ô trứng và chưa được nhặt.
 * 2. Xác định đúng 3 ô tam giác chung cạnh từ dữ liệu hình học.
 * 3. Cả 3 ô đều là ô chứa số.
 * 4. Cả 3 số đều bằng đúng giá trị cần tìm.
 */
export function isEggValidForTarget(
  board: EggBoardData,
  eggId: string,
  targetValue: number
): boolean {
  const egg = board.cellMap[eggId];
  if (!egg || egg.type !== 'egg' || egg.picked) {
    return false;
  }
  if (egg.adjacentIds.length !== 3) {
    return false;
  }
  const neighbors = egg.adjacentIds.map((id) => board.cellMap[id]);
  return neighbors.every(
    (neighbor) =>
      Boolean(neighbor) && neighbor.type === 'number' && neighbor.value === targetValue
  );
}

/**
 * Tìm danh sách tất cả mã quả trứng chưa nhặt thỏa mãn đúng giá trị cần tìm.
 * Dùng chung cho cả kiểm tra "Không còn trứng phù hợp" và thuật toán chơi của TOBI.
 */
export function findValidEggIds(board: EggBoardData, targetValue: number): string[] {
  return board.eggIds.filter((eggId) => isEggValidForTarget(board, eggId, targetValue));
}

/**
 * Danh sách chính xác 33 cặp kết quả hợp lệ của 2 xúc xắc sao cho d1 + d2 <= 10.
 * Tuyệt đối loại bỏ (5, 6), (6, 5) và (6, 6).
 */
export const VALID_ADVANCED_PAIRS: ReadonlyArray<readonly [number, number]> = (() => {
  const pairs: Array<readonly [number, number]> = [];
  for (let d1 = 1; d1 <= 6; d1 += 1) {
    for (let d2 = 1; d2 <= 6; d2 += 1) {
      if (d1 + d2 <= 10) {
        pairs.push([d1, d2] as const);
      }
    }
  }
  return pairs;
})();

export function pickRandomValidAdvancedPair(): readonly [number, number] {
  return VALID_ADVANCED_PAIRS[Math.floor(Math.random() * VALID_ADVANCED_PAIRS.length)];
}

export function getRemainingEggCountsByValue(board: EggBoardData): Map<number, number> {
  const counts = new Map<number, number>();
  for (const eggId of board.eggIds) {
    const egg = board.cellMap[eggId];
    if (!egg || egg.type !== 'egg' || egg.picked) continue;
    const neighbors = egg.adjacentIds.map((id) => board.cellMap[id]);
    const val = neighbors[0]?.value;
    if (
      typeof val === 'number' &&
      neighbors.length === 3 &&
      neighbors.every((n) => n && n.type === 'number' && n.value === val)
    ) {
      counts.set(val, (counts.get(val) ?? 0) + 1);
    }
  }
  return counts;
}

export function rollDiceValues(
  level: DifficultyLevel,
  board?: EggBoardData,
  tracker?: SmartDiceTracker
): {
  dice: number[];
  targetValue: number;
} {
  const remainingCountByValue = board
    ? getRemainingEggCountsByValue(board)
    : level === 'basic'
      ? new Map([1, 2, 3, 4, 5, 6].map((v) => [v, 1]))
      : new Map([2, 3, 4, 5, 6, 7, 8, 9, 10].map((v) => [v, 1]));

  if (level === 'basic') {
    const result = planSmartCollectionRoll({
      candidates: [1, 2, 3, 4, 5, 6].map((face) => ({
        item: [face],
        outcomeKey: String(face),
        targetValue: face,
      })),
      remainingCountByValue,
      tracker,
    });
    return { dice: result.chosen, targetValue: result.targetValue };
  }

  const result = planSmartCollectionRoll({
    candidates: VALID_ADVANCED_PAIRS.map(([d1, d2]) => ({
      item: [d1, d2],
      outcomeKey: `${d1}+${d2}`,
      targetValue: d1 + d2,
    })),
    remainingCountByValue,
    tracker,
  });
  return { dice: result.chosen, targetValue: result.targetValue };
}
