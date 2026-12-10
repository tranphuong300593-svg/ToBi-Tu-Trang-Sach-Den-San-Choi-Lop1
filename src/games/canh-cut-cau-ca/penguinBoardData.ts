import type { DifficultyLevel } from '../../types/game';
import { planSmartMoveAndCollectDie, type SmartDiceTracker } from '../../utils/smartDice';
import type { PenguinBoardCell, PenguinFishItem } from './types';

export const PENGUIN_BOARD_VIEWBOX = {
  width: 980,
  height: 720,
} as const;

export const TOTAL_PATH_CELLS = 16;
export const START_CELL_INDEX = 0;

/**
 * ĐƯỜNG ĐI KHÉP KÍN 16 Ô CHÍNH XÁC 100% THEO HÌNH ẢNH SGK TOÁN 1 – TẬP HAI:
 * Bố trí hình chữ nhật 5 hàng x 5 cột ở viền ngoài bàn chơi.
 * Ô 0 (XUẤT PHÁT) nằm ở góc dưới bên phải, mũi tên đỏ hướng lên trên (đi ngược chiều kim đồng hồ):
 * - Cột phải (dưới -> trên): XUẤT PHÁT (0) -> 76 (1) -> 58 (2) -> 93 (3) -> 76 (4)
 * - Hàng trên (phải -> trái): 14 (5) -> 58 (6) -> 42 (7) -> 93 (8)
 * - Cột trái (trên -> dưới): 14 (9) -> 42 (10) -> 93 (11) -> 58 (12)
 * - Hàng dưới (trái -> phải): 76 (13) -> 42 (14) -> 14 (15) -> quay về XUẤT PHÁT (0)
 */
export const SGK_PENGUIN_PATH_CELLS: readonly PenguinBoardCell[] = [
  // Cột phải: dưới -> trên
  { id: 'cell-00-start', index: 0, kind: 'start', x: 870, y: 612, pawnAnchor: { dx: 54, dy: 2 } },
  { id: 'cell-01-n76', index: 1, kind: 'number', x: 870, y: 486, pawnAnchor: { dx: 54, dy: 0 } },
  { id: 'cell-02-n58', index: 2, kind: 'number', x: 870, y: 360, pawnAnchor: { dx: 54, dy: 0 } },
  { id: 'cell-03-n93', index: 3, kind: 'number', x: 870, y: 234, pawnAnchor: { dx: 54, dy: 0 } },
  { id: 'cell-04-n76', index: 4, kind: 'number', x: 870, y: 108, pawnAnchor: { dx: 42, dy: -34 } },

  // Hàng trên: phải -> trái
  { id: 'cell-05-n14', index: 5, kind: 'number', x: 680, y: 108, pawnAnchor: { dx: 0, dy: -52 } },
  { id: 'cell-06-n58', index: 6, kind: 'number', x: 490, y: 108, pawnAnchor: { dx: 0, dy: -52 } },
  { id: 'cell-07-n42', index: 7, kind: 'number', x: 300, y: 108, pawnAnchor: { dx: 0, dy: -52 } },
  { id: 'cell-08-n93', index: 8, kind: 'number', x: 110, y: 108, pawnAnchor: { dx: -42, dy: -34 } },

  // Cột trái: trên -> dưới
  { id: 'cell-09-n14', index: 9, kind: 'number', x: 110, y: 234, pawnAnchor: { dx: -54, dy: 0 } },
  { id: 'cell-10-n42', index: 10, kind: 'number', x: 110, y: 360, pawnAnchor: { dx: -54, dy: 0 } },
  { id: 'cell-11-n93', index: 11, kind: 'number', x: 110, y: 486, pawnAnchor: { dx: -54, dy: 0 } },
  { id: 'cell-12-n58', index: 12, kind: 'number', x: 110, y: 612, pawnAnchor: { dx: -42, dy: 34 } },

  // Hàng dưới: trái -> phải
  { id: 'cell-13-n76', index: 13, kind: 'number', x: 300, y: 612, pawnAnchor: { dx: 0, dy: 52 } },
  { id: 'cell-14-n42', index: 14, kind: 'number', x: 490, y: 612, pawnAnchor: { dx: 0, dy: 52 } },
  { id: 'cell-15-n14', index: 15, kind: 'number', x: 680, y: 612, pawnAnchor: { dx: 0, dy: 52 } },
] as const;

/**
 * GIÁ TRỊ SỐ TÁCH BIỆT THEO TỪNG ID Ô (15 ô số, mỗi số 14, 42, 58, 76, 93 xuất hiện đúng 3 lần).
 */
export const SGK_PENGUIN_CELL_VALUES: Readonly<Record<string, number>> = {
  'cell-01-n76': 76,
  'cell-02-n58': 58,
  'cell-03-n93': 93,
  'cell-04-n76': 76,
  'cell-05-n14': 14,
  'cell-06-n58': 58,
  'cell-07-n42': 42,
  'cell-08-n93': 93,
  'cell-09-n14': 14,
  'cell-10-n42': 42,
  'cell-11-n93': 93,
  'cell-12-n58': 58,
  'cell-13-n76': 76,
  'cell-14-n42': 42,
  'cell-15-n14': 14,
};

/**
 * 5 CON CÁ LỚN Ở CHÍNH GIỮA HỒ BĂNG ĐÚNG CHUẨN VỊ TRÍ VÀ CÁCH ĐỌC TRONG SGK:
 * - Trên trái: Bốn mươi hai (42)
 * - Trên phải: Chín mươi ba (93)
 * - Giữa trái: Bảy mươi sáu (76)
 * - Giữa phải: Mười bốn (14)
 * - Dưới gần giữa: Năm mươi tám (58)
 */
export const SGK_PENGUIN_FISH_ITEMS: readonly PenguinFishItem[] = [
  {
    id: 'fish_42',
    value: 42,
    label: 'Bốn mươi hai',
    x: 312,
    y: 232,
    facing: 'left',
    swayPhaseSec: 0,
  },
  {
    id: 'fish_93',
    value: 93,
    label: 'Chín mươi ba',
    x: 668,
    y: 240,
    facing: 'right',
    swayPhaseSec: 0.7,
  },
  {
    id: 'fish_76',
    value: 76,
    label: 'Bảy mươi sáu',
    x: 298,
    y: 362,
    facing: 'left',
    swayPhaseSec: 1.4,
  },
  {
    id: 'fish_14',
    value: 14,
    label: 'Mười bốn',
    x: 676,
    y: 374,
    facing: 'right',
    swayPhaseSec: 2.1,
  },
  {
    id: 'fish_58',
    value: 58,
    label: 'Năm mươi tám',
    x: 490,
    y: 486,
    facing: 'left',
    swayPhaseSec: 1.1,
  },
] as const;

/**
 * 5 CON CÁ LỚN MỨC NÂNG CAO – BÉ CHINH PHỤC (PHÉP CỘNG CẤU TẠO SỐ CHỤC + ĐƠN VỊ):
 * Giữ nguyên 100% ID, giá trị kiểm tra, vị trí và hướng bơi như mức cơ bản:
 * - Trên trái: 40 + 2 (42)
 * - Trên phải: 90 + 3 (93)
 * - Giữa trái: 70 + 6 (76)
 * - Giữa phải: 10 + 4 (14)
 * - Dưới gần giữa: 50 + 8 (58)
 */
export const ADVANCED_PENGUIN_FISH_ITEMS: readonly PenguinFishItem[] = [
  {
    id: 'fish_42',
    value: 42,
    label: '40 + 2',
    x: 312,
    y: 232,
    facing: 'left',
    swayPhaseSec: 0,
  },
  {
    id: 'fish_93',
    value: 93,
    label: '90 + 3',
    x: 668,
    y: 240,
    facing: 'right',
    swayPhaseSec: 0.7,
  },
  {
    id: 'fish_76',
    value: 76,
    label: '70 + 6',
    x: 298,
    y: 362,
    facing: 'left',
    swayPhaseSec: 1.4,
  },
  {
    id: 'fish_14',
    value: 14,
    label: '10 + 4',
    x: 676,
    y: 374,
    facing: 'right',
    swayPhaseSec: 2.1,
  },
  {
    id: 'fish_58',
    value: 58,
    label: '50 + 8',
    x: 490,
    y: 486,
    facing: 'left',
    swayPhaseSec: 1.1,
  },
] as const;

export function getPenguinFishItems(level: DifficultyLevel = 'basic'): readonly PenguinFishItem[] {
  return level === 'advanced' ? ADVANCED_PENGUIN_FISH_ITEMS : SGK_PENGUIN_FISH_ITEMS;
}

export function getPenguinCell(index: number): PenguinBoardCell {
  const normalized = ((index % TOTAL_PATH_CELLS) + TOTAL_PATH_CELLS) % TOTAL_PATH_CELLS;
  return SGK_PENGUIN_PATH_CELLS[normalized];
}

export function getPenguinCellValue(cellId: string): number | null {
  return typeof SGK_PENGUIN_CELL_VALUES[cellId] === 'number'
    ? SGK_PENGUIN_CELL_VALUES[cellId]
    : null;
}

export function getFishByValue(
  value: number,
  level: DifficultyLevel = 'basic'
): PenguinFishItem | undefined {
  return getPenguinFishItems(level).find((f) => f.value === value);
}

export function getFishById(
  fishId: string,
  level: DifficultyLevel = 'basic'
): PenguinFishItem | undefined {
  return getPenguinFishItems(level).find((f) => f.id === fishId);
}

/** Giải thích ngắn cấu tạo số có 2 chữ số cho mức Nâng cao (ví dụ: "42 gồm 4 chục và 2 đơn vị.") */
export function formatNumberDecompositionExplanation(value: number): string {
  const tens = Math.floor(value / 10);
  const ones = value % 10;
  return `${value} gồm ${tens} chục và ${ones} đơn vị.`;
}

/** Gieo xúc xắc 6 mặt thuần ngẫu nhiên (1..6) dùng làm fallback dự phòng */
export function rollPenguinDie(): number {
  return Math.floor(Math.random() * 6) + 1;
}

export interface SmartDiceInspection {
  currentIndex: number;
  validFaces: number[];
  fallbackFaces: number[];
  chosenFrom: 'valid' | 'closest_fallback' | 'uniform_fallback';
}

/**
 * Kiểm tra 6 ô tiếp theo (1..6 chấm) từ vị trí hiện tại của chim cánh cụt
 * dựa trên danh sách các con cá chưa được câu:
 * - Nếu có ô dừng chân thuộc con cá chưa được câu: lọc tất cả mặt hợp lệ.
 * - Nếu cả 6 ô đều không có cá chưa được câu: chọn các mặt đưa chim cánh cụt
 *   tiến gần nhất theo chiều di chuyển tới ô có cá chưa được câu gần nhất.
 */
export function inspectSmartPenguinDieOptions(
  currentIndex: number,
  caughtFishIds: readonly string[],
  level: DifficultyLevel = 'basic'
): SmartDiceInspection {
  const caughtSet = new Set(caughtFishIds);
  const uncaughtValues = new Set<number>(
    getPenguinFishItems(level)
      .filter((fish) => !caughtSet.has(fish.id))
      .map((fish) => fish.value)
  );

  const inspection = planSmartMoveAndCollectDie({
    currentIndex,
    totalCells: TOTAL_PATH_CELLS,
    getCellValue: (cellIndex) => {
      const cell = SGK_PENGUIN_PATH_CELLS[cellIndex];
      if (!cell || cell.kind !== 'number') return null;
      return getPenguinCellValue(cell.id);
    },
    remainingValues: uncaughtValues,
  });

  return {
    currentIndex: inspection.currentIndex,
    validFaces: inspection.validFaces,
    fallbackFaces: inspection.fallbackFaces,
    chosenFrom: inspection.chosenFrom,
  };
}

/**
 * Thuật toán gieo xúc xắc thông minh cho trò chơi Cánh cụt câu cá (Cơ bản & Nâng cao):
 * - Kiểm tra 6 ô tiếp theo từ vị trí hiện tại dựa trên danh sách cá chưa được câu.
 * - Nếu có ô dừng chân thuộc con cá chưa câu: ưu tiên giá trị/mặt ít xuất hiện, không thiên vị cố định.
 * - Nếu cả 6 ô đều không có cá phù hợp: tính số lượt tối thiểu (BFS) và số hướng bắt ở lượt kế tiếp
 *   để đưa cánh cụt đến con cá còn lại nhanh nhất, tránh đi vòng vô ích.
 */
export function rollSmartPenguinDie(
  currentIndex: number,
  caughtFishIds: readonly string[],
  level: DifficultyLevel = 'basic',
  tracker?: SmartDiceTracker
): number {
  const caughtSet = new Set(caughtFishIds);
  const uncaughtValues = new Set<number>(
    getPenguinFishItems(level)
      .filter((fish) => !caughtSet.has(fish.id))
      .map((fish) => fish.value)
  );

  const { chosenFace } = planSmartMoveAndCollectDie({
    currentIndex,
    totalCells: TOTAL_PATH_CELLS,
    getCellValue: (cellIndex) => {
      const cell = SGK_PENGUIN_PATH_CELLS[cellIndex];
      if (!cell || cell.kind !== 'number') return null;
      return getPenguinCellValue(cell.id);
    },
    remainingValues: uncaughtValues,
    tracker,
  });

  return typeof chosenFace === 'number' && chosenFace >= 1 && chosenFace <= 6
    ? chosenFace
    : rollPenguinDie();
}

/** Chọn mặt khác mặt hiện tại khi chạy hiệu ứng xúc xắc xoay */
export function pickDifferentDieFace(prevFace: number): number {
  const candidates = [1, 2, 3, 4, 5, 6].filter((n) => n !== prevFace);
  return candidates[Math.floor(Math.random() * candidates.length)] ?? 1;
}

/**
 * Kiểm tra toàn vẹn dữ liệu bàn chơi 16 ô và 5 con cá theo đúng SGK:
 * - Đúng 16 ô (1 ô XUẤT PHÁT ở index 0 + 15 ô số).
 * - Đúng thứ tự các số theo chiều ngược kim đồng hồ và khớp cấu trúc hàng trên/dưới/cột trái/phải.
 * - Mỗi số 14, 42, 58, 76, 93 xuất hiện đúng 3 lần.
 * - Đúng 5 con cá có giá trị khớp 5 số trên bàn chơi.
 */
export function validatePenguinBoardIntegrity(): boolean {
  if (SGK_PENGUIN_PATH_CELLS.length !== TOTAL_PATH_CELLS) return false;
  if (SGK_PENGUIN_FISH_ITEMS.length !== 5) return false;
  if (ADVANCED_PENGUIN_FISH_ITEMS.length !== 5) return false;

  const expectedOrder: Array<number | null> = [
    null,
    76,
    58,
    93,
    76,
    14,
    58,
    42,
    93,
    14,
    42,
    93,
    58,
    76,
    42,
    14,
  ];

  const seenIds = new Set<string>();
  const freq = new Map<number, number>();

  for (let i = 0; i < TOTAL_PATH_CELLS; i++) {
    const cell = SGK_PENGUIN_PATH_CELLS[i];
    if (cell.index !== i || seenIds.has(cell.id)) return false;
    seenIds.add(cell.id);

    if (i === 0) {
      if (cell.kind !== 'start') return false;
    } else {
      if (cell.kind !== 'number') return false;
      const val = getPenguinCellValue(cell.id);
      if (val === null || val !== expectedOrder[i]) return false;
      freq.set(val, (freq.get(val) ?? 0) + 1);
    }
  }

  for (const fish of SGK_PENGUIN_FISH_ITEMS) {
    if (freq.get(fish.value) !== 3) return false;
  }

  // Kiểm tra dữ liệu cá mức Nâng cao: khớp cấu tạo số chục + đơn vị và đủ 5 giá trị
  for (const advFish of ADVANCED_PENGUIN_FISH_ITEMS) {
    if (freq.get(advFish.value) !== 3) return false;
    const tens = Math.floor(advFish.value / 10) * 10;
    const ones = advFish.value % 10;
    if (advFish.label !== `${tens} + ${ones}`) return false;
  }

  return freq.size === 5;
}
