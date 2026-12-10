import type { DifficultyLevel } from '../../types/game';
import { planSmartMoveAndCollectDie, type SmartDiceTracker } from '../../utils/smartDice';
import type { BatGaChicken, BatGaPathCell } from './types';

export const BAT_GA_VIEWBOX = {
  width: 1040,
  height: 760,
} as const;

export const BAT_GA_GRID = {
  cols: 6,
  rows: 7,
  cellW: 148,
  cellH: 88,
  gap: 5,
  startX: 63.5,
  startY: 57,
} as const;

export const TOTAL_BAT_GA_CELLS = 22;
export const START_CELL_ID = 0;
export const TARGET_CHICKENS_TO_WIN = 5;
export const TOTAL_CHICKENS = 10;

export function getCellRect(row: number, col: number): {
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
} {
  const x = BAT_GA_GRID.startX + col * (BAT_GA_GRID.cellW + BAT_GA_GRID.gap);
  const y = BAT_GA_GRID.startY + row * (BAT_GA_GRID.cellH + BAT_GA_GRID.gap);
  return {
    x,
    y,
    w: BAT_GA_GRID.cellW,
    h: BAT_GA_GRID.cellH,
    cx: x + BAT_GA_GRID.cellW / 2,
    cy: y + BAT_GA_GRID.cellH / 2,
  };
}

/**
 * CHÍNH XÁC 22 Ô ĐƯỜNG ĐI BAO QUANH KHU VỰC NUÔI GÀ (LƯỚI 7 HÀNG x 6 CỘT) THEO SGK TOÁN 1 – TẬP MỘT:
 * - ID 0 ở góc dưới bên phải (row 6, col 5): XUẤT PHÁT (mũi tên đỏ hướng lên trên).
 * - Đi ngược chiều kim đồng hồ: cột phải đi lên (1..6) -> hàng trên sang trái (7..11)
 *   -> cột trái đi xuống (12..17) -> hàng dưới sang phải (18..21) -> quay lại 0.
 * - Tuyệt đối không hiển thị kết quả phép tính trong các ô.
 */
export const SGK_BAT_GA_PATH_CELLS: readonly BatGaPathCell[] = [
  // ID 0: XUẤT PHÁT (Góc dưới bên phải)
  {
    id: 0,
    row: 6,
    col: 5,
    kind: 'start',
    label: 'XUẤT PHÁT',
    result: null,
    pawnOuterSide: 'bottom-right',
  },
  // Cột phải đi lên (row 5 -> row 0, col 5)
  {
    id: 1,
    row: 5,
    col: 5,
    kind: 'expression',
    label: '5 − 2',
    leftOperand: 5,
    op: '-',
    rightOperand: 2,
    result: 3,
    pawnOuterSide: 'right',
  },
  {
    id: 2,
    row: 4,
    col: 5,
    kind: 'expression',
    label: '4 + 3',
    leftOperand: 4,
    op: '+',
    rightOperand: 3,
    result: 7,
    pawnOuterSide: 'right',
  },
  {
    id: 3,
    row: 3,
    col: 5,
    kind: 'expression',
    label: '3 − 1',
    leftOperand: 3,
    op: '-',
    rightOperand: 1,
    result: 2,
    pawnOuterSide: 'right',
  },
  {
    id: 4,
    row: 2,
    col: 5,
    kind: 'expression',
    label: '6 + 3',
    leftOperand: 6,
    op: '+',
    rightOperand: 3,
    result: 9,
    pawnOuterSide: 'right',
  },
  {
    id: 5,
    row: 1,
    col: 5,
    kind: 'expression',
    label: '8 − 2',
    leftOperand: 8,
    op: '-',
    rightOperand: 2,
    result: 6,
    pawnOuterSide: 'right',
  },
  {
    id: 6,
    row: 0,
    col: 5,
    kind: 'expression',
    label: '6 − 1',
    leftOperand: 6,
    op: '-',
    rightOperand: 1,
    result: 5,
    pawnOuterSide: 'top-right',
  },

  // Hàng trên sang trái (row 0, col 4 -> col 0)
  {
    id: 7,
    row: 0,
    col: 4,
    kind: 'expression',
    label: '7 − 0',
    leftOperand: 7,
    op: '-',
    rightOperand: 0,
    result: 7,
    pawnOuterSide: 'top',
  },
  {
    id: 8,
    row: 0,
    col: 3,
    kind: 'expression',
    label: '6 − 3',
    leftOperand: 6,
    op: '-',
    rightOperand: 3,
    result: 3,
    pawnOuterSide: 'top',
  },
  {
    id: 9,
    row: 0,
    col: 2,
    kind: 'expression',
    label: '3 − 3',
    leftOperand: 3,
    op: '-',
    rightOperand: 3,
    result: 0,
    pawnOuterSide: 'top',
  },
  {
    id: 10,
    row: 0,
    col: 1,
    kind: 'expression',
    label: '10 − 9',
    leftOperand: 10,
    op: '-',
    rightOperand: 9,
    result: 1,
    pawnOuterSide: 'top',
  },
  {
    id: 11,
    row: 0,
    col: 0,
    kind: 'expression',
    label: '6 + 1',
    leftOperand: 6,
    op: '+',
    rightOperand: 1,
    result: 7,
    pawnOuterSide: 'top-left',
  },

  // Cột trái đi xuống (row 1 -> row 6, col 0)
  {
    id: 12,
    row: 1,
    col: 0,
    kind: 'expression',
    label: '5 + 4',
    leftOperand: 5,
    op: '+',
    rightOperand: 4,
    result: 9,
    pawnOuterSide: 'left',
  },
  {
    id: 13,
    row: 2,
    col: 0,
    kind: 'expression',
    label: '7 − 6',
    leftOperand: 7,
    op: '-',
    rightOperand: 6,
    result: 1,
    pawnOuterSide: 'left',
  },
  {
    id: 14,
    row: 3,
    col: 0,
    kind: 'expression',
    label: '2 − 0',
    leftOperand: 2,
    op: '-',
    rightOperand: 0,
    result: 2,
    pawnOuterSide: 'left',
  },
  {
    id: 15,
    row: 4,
    col: 0,
    kind: 'expression',
    label: '6 + 2',
    leftOperand: 6,
    op: '+',
    rightOperand: 2,
    result: 8,
    pawnOuterSide: 'left',
  },
  {
    id: 16,
    row: 5,
    col: 0,
    kind: 'expression',
    label: '9 − 4',
    leftOperand: 9,
    op: '-',
    rightOperand: 4,
    result: 5,
    pawnOuterSide: 'left',
  },
  {
    id: 17,
    row: 6,
    col: 0,
    kind: 'expression',
    label: '1 + 3',
    leftOperand: 1,
    op: '+',
    rightOperand: 3,
    result: 4,
    pawnOuterSide: 'bottom-left',
  },

  // Hàng dưới sang phải (row 6, col 1 -> col 4)
  {
    id: 18,
    row: 6,
    col: 1,
    kind: 'expression',
    label: '3 + 5',
    leftOperand: 3,
    op: '+',
    rightOperand: 5,
    result: 8,
    pawnOuterSide: 'bottom',
  },
  {
    id: 19,
    row: 6,
    col: 2,
    kind: 'expression',
    label: '6 − 0',
    leftOperand: 6,
    op: '-',
    rightOperand: 0,
    result: 6,
    pawnOuterSide: 'bottom',
  },
  {
    id: 20,
    row: 6,
    col: 3,
    kind: 'expression',
    label: '7 − 3',
    leftOperand: 7,
    op: '-',
    rightOperand: 3,
    result: 4,
    pawnOuterSide: 'bottom',
  },
  {
    id: 21,
    row: 6,
    col: 4,
    kind: 'expression',
    label: '8 − 8',
    leftOperand: 8,
    op: '-',
    rightOperand: 8,
    result: 0,
    pawnOuterSide: 'bottom',
  },
] as const;

/**
 * 10 CON GÀ MỨC CƠ BẢN (G0..G9) MANG CÁC SỐ 0..9 ĐÚNG VỊ TRÍ SGK:
 * - Phía trên: gà con số 7 và số 1
 * - Phía trên bên trái: gà trống số 5
 * - Phía trên bên phải: gà con số 4
 * - Chính giữa: gà mái số 2
 * - Phía dưới bên trái: gà con số 3
 * - Phía dưới bên phải: gà con số 6
 * - Phía dưới chính giữa: gà con số 8
 * - Góc dưới bên trái: gà con số 0
 * - Góc dưới bên phải: gà con số 9
 */
export const SGK_BAT_GA_CHICKENS: readonly BatGaChicken[] = [
  {
    id: 'G0',
    numberValue: 0,
    displayLabel: '0',
    isExpression: false,
    kind: 'chick',
    speciesLabel: 'Gà con số 0',
    x: 300,
    y: 526,
    facing: 'right',
    flapDelaySec: 0.4,
  },
  {
    id: 'G1',
    numberValue: 1,
    displayLabel: '1',
    isExpression: false,
    kind: 'chick',
    speciesLabel: 'Gà con số 1',
    x: 594,
    y: 214,
    facing: 'left',
    flapDelaySec: 0.9,
  },
  {
    id: 'G2',
    numberValue: 2,
    displayLabel: '2',
    isExpression: false,
    kind: 'hen',
    speciesLabel: 'Gà mái số 2',
    x: 520,
    y: 362,
    facing: 'right',
    flapDelaySec: 0.2,
  },
  {
    id: 'G3',
    numberValue: 3,
    displayLabel: '3',
    isExpression: false,
    kind: 'chick',
    speciesLabel: 'Gà con số 3',
    x: 316,
    y: 378,
    facing: 'right',
    flapDelaySec: 1.4,
  },
  {
    id: 'G4',
    numberValue: 4,
    displayLabel: '4',
    isExpression: false,
    kind: 'chick',
    speciesLabel: 'Gà con số 4',
    x: 742,
    y: 226,
    facing: 'left',
    flapDelaySec: 1.8,
  },
  {
    id: 'G5',
    numberValue: 5,
    displayLabel: '5',
    isExpression: false,
    kind: 'rooster',
    speciesLabel: 'Gà trống số 5',
    x: 295,
    y: 226,
    facing: 'right',
    flapDelaySec: 0,
  },
  {
    id: 'G6',
    numberValue: 6,
    displayLabel: '6',
    isExpression: false,
    kind: 'chick',
    speciesLabel: 'Gà con số 6',
    x: 724,
    y: 378,
    facing: 'left',
    flapDelaySec: 0.7,
  },
  {
    id: 'G7',
    numberValue: 7,
    displayLabel: '7',
    isExpression: false,
    kind: 'chick',
    speciesLabel: 'Gà con số 7',
    x: 448,
    y: 214,
    facing: 'right',
    flapDelaySec: 1.2,
  },
  {
    id: 'G8',
    numberValue: 8,
    displayLabel: '8',
    isExpression: false,
    kind: 'chick',
    speciesLabel: 'Gà con số 8',
    x: 520,
    y: 522,
    facing: 'left',
    flapDelaySec: 0.5,
  },
  {
    id: 'G9',
    numberValue: 9,
    displayLabel: '9',
    isExpression: false,
    kind: 'chick',
    speciesLabel: 'Gà con số 9',
    x: 740,
    y: 526,
    facing: 'left',
    flapDelaySec: 1.5,
  },
] as const;

/**
 * 10 CON GÀ MỨC NÂNG CAO (G0..G9) MANG 10 PHÉP TÍNH CỘNG TRỪ PHẠM VI 10:
 * - Gồm 5 phép cộng & 5 phép trừ cho kết quả lần lượt từ 0 đến 9.
 * - Không trùng bất kỳ phép tính nào trên 21 ô đường đi.
 * - Giữ nguyên vị trí tương ứng của từng chú gà so với mức Cơ bản.
 */
export const SGK_BAT_GA_ADVANCED_CHICKENS: readonly BatGaChicken[] = [
  {
    id: 'G0',
    numberValue: 0,
    displayLabel: '5 − 5',
    isExpression: true,
    leftOperand: 5,
    op: '-',
    rightOperand: 5,
    kind: 'chick',
    speciesLabel: 'Gà con ghi 5 − 5',
    x: 300,
    y: 526,
    facing: 'right',
    flapDelaySec: 0.4,
  },
  {
    id: 'G1',
    numberValue: 1,
    displayLabel: '4 − 3',
    isExpression: true,
    leftOperand: 4,
    op: '-',
    rightOperand: 3,
    kind: 'chick',
    speciesLabel: 'Gà con ghi 4 − 3',
    x: 598,
    y: 214,
    facing: 'left',
    flapDelaySec: 0.9,
  },
  {
    id: 'G2',
    numberValue: 2,
    displayLabel: '1 + 1',
    isExpression: true,
    leftOperand: 1,
    op: '+',
    rightOperand: 1,
    kind: 'hen',
    speciesLabel: 'Gà mái ghi 1 + 1',
    x: 520,
    y: 364,
    facing: 'right',
    flapDelaySec: 0.2,
  },
  {
    id: 'G3',
    numberValue: 3,
    displayLabel: '1 + 2',
    isExpression: true,
    leftOperand: 1,
    op: '+',
    rightOperand: 2,
    kind: 'chick',
    speciesLabel: 'Gà con ghi 1 + 2',
    x: 314,
    y: 378,
    facing: 'right',
    flapDelaySec: 1.4,
  },
  {
    id: 'G4',
    numberValue: 4,
    displayLabel: '2 + 2',
    isExpression: true,
    leftOperand: 2,
    op: '+',
    rightOperand: 2,
    kind: 'chick',
    speciesLabel: 'Gà con ghi 2 + 2',
    x: 744,
    y: 226,
    facing: 'left',
    flapDelaySec: 1.8,
  },
  {
    id: 'G5',
    numberValue: 5,
    displayLabel: '2 + 3',
    isExpression: true,
    leftOperand: 2,
    op: '+',
    rightOperand: 3,
    kind: 'rooster',
    speciesLabel: 'Gà trống ghi 2 + 3',
    x: 294,
    y: 226,
    facing: 'right',
    flapDelaySec: 0,
  },
  {
    id: 'G6',
    numberValue: 6,
    displayLabel: '3 + 3',
    isExpression: true,
    leftOperand: 3,
    op: '+',
    rightOperand: 3,
    kind: 'chick',
    speciesLabel: 'Gà con ghi 3 + 3',
    x: 726,
    y: 378,
    facing: 'left',
    flapDelaySec: 0.7,
  },
  {
    id: 'G7',
    numberValue: 7,
    displayLabel: '9 − 2',
    isExpression: true,
    leftOperand: 9,
    op: '-',
    rightOperand: 2,
    kind: 'chick',
    speciesLabel: 'Gà con ghi 9 − 2',
    x: 444,
    y: 214,
    facing: 'right',
    flapDelaySec: 1.2,
  },
  {
    id: 'G8',
    numberValue: 8,
    displayLabel: '10 − 2',
    isExpression: true,
    leftOperand: 10,
    op: '-',
    rightOperand: 2,
    kind: 'chick',
    speciesLabel: 'Gà con ghi 10 − 2',
    x: 520,
    y: 522,
    facing: 'left',
    flapDelaySec: 0.5,
  },
  {
    id: 'G9',
    numberValue: 9,
    displayLabel: '10 − 1',
    isExpression: true,
    leftOperand: 10,
    op: '-',
    rightOperand: 1,
    kind: 'chick',
    speciesLabel: 'Gà con ghi 10 − 1',
    x: 740,
    y: 526,
    facing: 'left',
    flapDelaySec: 1.5,
  },
] as const;

export function getBatGaChickens(level: DifficultyLevel = 'basic'): readonly BatGaChicken[] {
  return level === 'advanced' ? SGK_BAT_GA_ADVANCED_CHICKENS : SGK_BAT_GA_CHICKENS;
}

export function getBatGaCell(cellId: number): BatGaPathCell {
  const idx = ((cellId % TOTAL_BAT_GA_CELLS) + TOTAL_BAT_GA_CELLS) % TOTAL_BAT_GA_CELLS;
  return SGK_BAT_GA_PATH_CELLS[idx];
}

export function getChickenByNumber(
  numVal: number,
  level: DifficultyLevel = 'basic'
): BatGaChicken | undefined {
  return getBatGaChickens(level).find((c) => c.numberValue === numVal);
}

export interface SmartBatGaInspection {
  currentPosition: number;
  chosenFace: number;
  validFaces: number[];
  fallbackFaces: number[];
  chosenFrom: 'valid' | 'closest_fallback' | 'uniform_fallback';
}

/**
 * Thuật toán XÚC XẮC THÔNG MINH (SMART DICE) cho cả mức Cơ bản & Nâng cao:
 * - Kiểm tra 6 ô tiếp theo theo công thức nextPosition = (currentPosition + diceValue) % 22.
 * - Lọc các mặt xúc xắc (1..6) đưa quân cờ đến ô có phép tính cùng kết quả với 1 con gà CHƯA BỊ BẮT.
 * - Nếu có ô hợp lệ: chọn ngẫu nhiên cân bằng (ưu tiên giá trị/mặt ít xuất hiện, không thiên vị bên nào).
 * - Nếu cả 6 ô đều không có gà còn lại: chọn mặt đưa quân cờ tiến gần nhất theo hướng di chuyển tới
 *   ô gần nhất có gà chưa bị bắt (ưu tiên 6 chấm khi khoảng cách > 6, không tạo vòng lặp vô hạn).
 */
export function inspectSmartBatGaDie(
  currentPosition: number,
  caughtChickenIds: readonly string[],
  tracker?: SmartDiceTracker,
  rng: () => number = Math.random,
  level: DifficultyLevel = 'basic'
): SmartBatGaInspection {
  const caughtSet = new Set(caughtChickenIds);
  const chickens = getBatGaChickens(level);
  const remainingChickenValues = new Set<number>(
    chickens.filter((ch) => !caughtSet.has(ch.id)).map((ch) => ch.numberValue)
  );

  const inspection = planSmartMoveAndCollectDie({
    currentIndex: currentPosition,
    totalCells: TOTAL_BAT_GA_CELLS,
    getCellValue: (idx) => getBatGaCell(idx).result,
    remainingValues: remainingChickenValues,
    tracker,
    rng,
  });

  return {
    currentPosition: inspection.currentIndex,
    chosenFace: inspection.chosenFace,
    validFaces: inspection.validFaces,
    fallbackFaces: inspection.fallbackFaces,
    chosenFrom: inspection.chosenFrom,
  };
}

export function rollSmartBatGaDie(
  currentPosition: number,
  caughtChickenIds: readonly string[],
  tracker?: SmartDiceTracker,
  rng: () => number = Math.random,
  level: DifficultyLevel = 'basic'
): number {
  const { chosenFace } = inspectSmartBatGaDie(
    currentPosition,
    caughtChickenIds,
    tracker,
    rng,
    level
  );
  return typeof chosenFace === 'number' && chosenFace >= 1 && chosenFace <= 6
    ? chosenFace
    : Math.floor(rng() * 6) + 1;
}

export function pickDifferentDieFace(currentFace: number): number {
  const candidates = [1, 2, 3, 4, 5, 6].filter((f) => f !== currentFace);
  return candidates[Math.floor(Math.random() * candidates.length)] ?? 1;
}

/**
 * Kiểm chứng toàn vẹn dữ liệu 22 ô đường đi (21 phép tính + 1 ô XUẤT PHÁT),
 * 10 con gà Cơ bản (0..9) và 10 con gà Nâng cao (10 phép tính 0..9):
 * - Đúng thứ tự ID 0..21 và vị trí hàng/cột trên lưới 7 hàng x 6 cột.
 * - Phép tính hợp lệ không dùng eval, kết quả nằm trong 0..9.
 * - Mức Nâng cao có đúng 5 phép cộng, 5 phép trừ, không trùng với phép tính trên đường đi.
 * - Smart Dice hoạt động chính xác cho cả hai mức.
 */
export function validateBatGaBoardIntegrity(): boolean {
  if (SGK_BAT_GA_PATH_CELLS.length !== TOTAL_BAT_GA_CELLS) return false;
  if (SGK_BAT_GA_CHICKENS.length !== TOTAL_CHICKENS) return false;
  if (SGK_BAT_GA_ADVANCED_CHICKENS.length !== TOTAL_CHICKENS) return false;

  const expectedGridCoords: ReadonlyArray<readonly [number, number]> = [
    [6, 5],
    [5, 5],
    [4, 5],
    [3, 5],
    [2, 5],
    [1, 5],
    [0, 5],
    [0, 4],
    [0, 3],
    [0, 2],
    [0, 1],
    [0, 0],
    [1, 0],
    [2, 0],
    [3, 0],
    [4, 0],
    [5, 0],
    [6, 0],
    [6, 1],
    [6, 2],
    [6, 3],
    [6, 4],
  ];

  const coordKeys = new Set<string>();
  const pathExprKeys = new Set<string>();
  const reachableNumbers = new Set<number>();

  for (let i = 0; i < TOTAL_BAT_GA_CELLS; i++) {
    const cell = SGK_BAT_GA_PATH_CELLS[i];
    if (cell.id !== i) return false;
    const [expRow, expCol] = expectedGridCoords[i];
    if (cell.row !== expRow || cell.col !== expCol) return false;

    const coordKey = `${cell.row},${cell.col}`;
    if (coordKeys.has(coordKey)) return false;
    coordKeys.add(coordKey);

    if (i === 0) {
      if (cell.kind !== 'start' || cell.result !== null) return false;
    } else {
      if (
        cell.kind !== 'expression' ||
        typeof cell.leftOperand !== 'number' ||
        typeof cell.rightOperand !== 'number' ||
        !cell.op
      ) {
        return false;
      }
      const computed =
        cell.op === '+'
          ? cell.leftOperand + cell.rightOperand
          : cell.leftOperand - cell.rightOperand;
      if (computed !== cell.result || computed < 0 || computed > 9) return false;
      pathExprKeys.add(`${cell.leftOperand}${cell.op}${cell.rightOperand}`);
      reachableNumbers.add(computed);
    }
  }

  // Kiểm tra 10 con gà Cơ bản
  const seenChickenIds = new Set<string>();
  const seenChickenValues = new Set<number>();
  for (let n = 0; n < TOTAL_CHICKENS; n++) {
    const ch = SGK_BAT_GA_CHICKENS[n];
    if (ch.id !== `G${n}` || ch.numberValue !== n || ch.isExpression) return false;
    if (seenChickenIds.has(ch.id) || seenChickenValues.has(ch.numberValue)) return false;
    seenChickenIds.add(ch.id);
    seenChickenValues.add(ch.numberValue);
    if (!reachableNumbers.has(n)) return false;
  }
  if (SGK_BAT_GA_CHICKENS[2].kind !== 'hen') return false;
  if (SGK_BAT_GA_CHICKENS[5].kind !== 'rooster') return false;

  // Kiểm tra 10 con gà Nâng cao
  const advIds = new Set<string>();
  const advValues = new Set<number>();
  let addCount = 0;
  let subCount = 0;
  for (let n = 0; n < TOTAL_CHICKENS; n++) {
    const ch = SGK_BAT_GA_ADVANCED_CHICKENS[n];
    if (
      ch.id !== `G${n}` ||
      ch.numberValue !== n ||
      !ch.isExpression ||
      typeof ch.leftOperand !== 'number' ||
      typeof ch.rightOperand !== 'number' ||
      !ch.op
    ) {
      return false;
    }
    if (ch.leftOperand < 0 || ch.leftOperand > 10 || ch.rightOperand < 0 || ch.rightOperand > 10) {
      return false;
    }
    const computed =
      ch.op === '+' ? ch.leftOperand + ch.rightOperand : ch.leftOperand - ch.rightOperand;
    if (computed !== n || computed < 0 || computed > 9) return false;
    if (ch.op === '+') addCount += 1;
    else subCount += 1;
    if (advIds.has(ch.id) || advValues.has(ch.numberValue)) return false;
    if (pathExprKeys.has(`${ch.leftOperand}${ch.op}${ch.rightOperand}`)) return false;
    advIds.add(ch.id);
    advValues.add(ch.numberValue);
  }
  if (addCount !== 5 || subCount !== 5) return false;
  if (SGK_BAT_GA_ADVANCED_CHICKENS[2].kind !== 'hen') return false;
  if (SGK_BAT_GA_ADVANCED_CHICKENS[5].kind !== 'rooster') return false;

  // Kiểm tra ví dụ Smart Dice tại ô XUẤT PHÁT khi G3 và G9 đã bị bắt -> chỉ còn {2, 3, 5, 6}
  const basicCheck = inspectSmartBatGaDie(0, ['G3', 'G9'], undefined, Math.random, 'basic');
  const advCheck = inspectSmartBatGaDie(0, ['G3', 'G9'], undefined, Math.random, 'advanced');
  const expectedExample = [2, 3, 5, 6];
  if (
    basicCheck.validFaces.length !== expectedExample.length ||
    basicCheck.validFaces.some((f, idx) => f !== expectedExample[idx]) ||
    advCheck.validFaces.length !== expectedExample.length ||
    advCheck.validFaces.some((f, idx) => f !== expectedExample[idx])
  ) {
    return false;
  }

  return true;
}
