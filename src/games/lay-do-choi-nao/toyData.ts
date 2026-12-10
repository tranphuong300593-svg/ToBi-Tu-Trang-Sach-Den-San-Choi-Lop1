import {
  planSmartCollectionRoll,
  type SmartDiceTracker,
} from '../../utils/smartDice';
import type { ToyItem } from './types';

/** Số bị trừ cố định theo SGK Toán 1 – Tập hai (Kết nối tri thức với cuộc sống) */
export const FIXED_MINUEND = 49;

/** Mục tiêu thu thập để chiến thắng (đủ 6 món đồ chơi trước sẽ thắng) */
export const TARGET_TOYS_TO_WIN = 6;

/**
 * Bảng đáp án chuẩn theo SGK:
 * 49 - 1 = 48 | 49 - 2 = 47 | 49 - 3 = 46 | 49 - 4 = 45 | 49 - 5 = 44 | 49 - 6 = 43
 */
export const SUBTRACTION_ANSWER_TABLE: Readonly<Record<number, number>> = {
  1: 48,
  2: 47,
  3: 46,
  4: 45,
  5: 44,
  6: 43,
};

/**
 * Chính xác 12 món đồ chơi theo SGK, bố trí cố định trên kệ 3 hàng × 4 cột (từ trái sang phải):
 * - Hàng 1: Gấu 48 – Ô tô 44 – Ô tô 45 – Gấu 47
 * - Hàng 2: Ô tô 47 – Gấu 43 – Gấu 46 – Ô tô 48
 * - Hàng 3: Ô tô 45 – Ô tô 43 – Gấu 44 – Gấu 46
 *
 * Kiểm tra dữ liệu:
 * - 6 ô tô vàng: 44, 45, 47, 48, 45, 43
 * - 6 gấu bông xanh lá nhạt có nơ đỏ: 48, 47, 43, 46, 44, 46
 * - Số 45 xuất hiện trên 2 ô tô; số 46 xuất hiện trên 2 gấu bông.
 */
export const SGK_TOY_SHELF: readonly ToyItem[] = [
  // Hàng 1
  { id: 'toy-r1-c1-bear-48', kind: 'bear', value: 48, row: 1, col: 1 },
  { id: 'toy-r1-c2-car-44', kind: 'car', value: 44, row: 1, col: 2 },
  { id: 'toy-r1-c3-car-45-a', kind: 'car', value: 45, row: 1, col: 3 },
  { id: 'toy-r1-c4-bear-47', kind: 'bear', value: 47, row: 1, col: 4 },

  // Hàng 2
  { id: 'toy-r2-c1-car-47', kind: 'car', value: 47, row: 2, col: 1 },
  { id: 'toy-r2-c2-bear-43', kind: 'bear', value: 43, row: 2, col: 2 },
  { id: 'toy-r2-c3-bear-46-a', kind: 'bear', value: 46, row: 2, col: 3 },
  { id: 'toy-r2-c4-car-48', kind: 'car', value: 48, row: 2, col: 4 },

  // Hàng 3
  { id: 'toy-r3-c1-car-45-b', kind: 'car', value: 45, row: 3, col: 1 },
  { id: 'toy-r3-c2-car-43', kind: 'car', value: 43, row: 3, col: 2 },
  { id: 'toy-r3-c3-bear-44', kind: 'bear', value: 44, row: 3, col: 3 },
  { id: 'toy-r3-c4-bear-46-b', kind: 'bear', value: 46, row: 3, col: 4 },
] as const;

/** Tính kết quả phép trừ cố định 49 − số chấm */
export function computeSubtractionResult(dieValue: number): number {
  return SUBTRACTION_ANSWER_TABLE[dieValue] ?? FIXED_MINUEND - dieValue;
}

/** Gieo xúc xắc 6 mặt dùng cho hiệu ứng xoay */
export function rollFairSixSidedDie(): number {
  return Math.floor(Math.random() * 6) + 1;
}

/**
 * Thuật toán Xúc xắc thông minh cho trò chơi Lấy đồ chơi nào?:
 * - Kiểm tra toàn bộ đồ chơi chưa lấy trên kệ hiện tại.
 * - Chỉ giữ lại các mặt xúc xắc (1..6) cho phép tính (N − d) có ít nhất 1 đồ chơi còn lại trên kệ.
 * - Loại bỏ hoàn toàn mặt xúc xắc ứng với món đồ chơi đã lấy hết; ưu tiên giá trị chưa/ít xuất hiện.
 */
export function rollSmartToyDie(
  minuend: number,
  shelfToys: readonly ToyItem[],
  collectedIds: ReadonlySet<string>,
  tracker?: SmartDiceTracker
): number {
  const remainingCountByValue = new Map<number, number>();
  for (const toy of shelfToys) {
    if (!collectedIds.has(toy.id)) {
      remainingCountByValue.set(toy.value, (remainingCountByValue.get(toy.value) ?? 0) + 1);
    }
  }

  const { chosen } = planSmartCollectionRoll({
    candidates: [1, 2, 3, 4, 5, 6].map((face) => ({
      item: face,
      outcomeKey: String(face),
      targetValue: minuend - face,
    })),
    remainingCountByValue,
    tracker,
  });

  return chosen;
}

/**
 * Kiểm tra toàn vẹn dữ liệu SGK:
 * - Đúng 12 món, 12 ID duy nhất
 * - Đúng 6 ô tô và 6 gấu bông
 * - Đúng bảng phân bố số 43..48 (mỗi số xuất hiện đúng 2 lần; 45 có 2 ô tô; 46 có 2 gấu)
 */
export function validateToyShelfIntegrity(): boolean {
  if (SGK_TOY_SHELF.length !== 12) return false;
  const uniqueIds = new Set(SGK_TOY_SHELF.map((t) => t.id));
  if (uniqueIds.size !== 12) return false;

  const cars = SGK_TOY_SHELF.filter((t) => t.kind === 'car');
  const bears = SGK_TOY_SHELF.filter((t) => t.kind === 'bear');
  if (cars.length !== 6 || bears.length !== 6) return false;

  const expected: Record<number, { car: number; bear: number }> = {
    43: { car: 1, bear: 1 },
    44: { car: 1, bear: 1 },
    45: { car: 2, bear: 0 },
    46: { car: 0, bear: 2 },
    47: { car: 1, bear: 1 },
    48: { car: 1, bear: 1 },
  };

  for (const [numStr, counts] of Object.entries(expected)) {
    const num = Number(numStr);
    const carCount = cars.filter((t) => t.value === num).length;
    const bearCount = bears.filter((t) => t.value === num).length;
    if (carCount !== counts.car || bearCount !== counts.bear) return false;
  }

  for (let die = 1; die <= 6; die++) {
    if (computeSubtractionResult(die) !== 49 - die) return false;
  }

  return true;
}

// ============================================================================
// MỨC NÂNG CAO – BÉ CHINH PHỤC
// Số bị trừ chọn ngẫu nhiên từ {59, 69, 79, 89, 99}, giữ cố định suốt ván chơi.
// Mỗi kết quả N − 1 .. N − 6 có đúng 2 đồ chơi: 1 phép cộng không nhớ & 1 phép trừ không nhớ.
// ============================================================================

export const ADVANCED_MINUENDS = [59, 69, 79, 89, 99] as const;
export type AdvancedMinuend = (typeof ADVANCED_MINUENDS)[number];

/** Chọn ngẫu nhiên một số bị trừ N trong tập {59, 69, 79, 89, 99} */
export function pickRandomAdvancedMinuend(): AdvancedMinuend {
  const index = Math.floor(Math.random() * ADVANCED_MINUENDS.length);
  return ADVANCED_MINUENDS[index] ?? 69;
}

/** Tính kết quả phép trừ tổng quát N − số chấm */
export function computeSubtractionForMinuend(minuend: number, dieValue: number): number {
  return minuend - dieValue;
}

/**
 * Tạo đúng 12 món đồ chơi cho mức nâng cao theo số bị trừ N (59, 69, 79, 89, 99),
 * giữ nguyên cấu trúc kệ 3 hàng × 4 cột (6 ô tô vàng + 6 gấu bông xanh lá nhạt có nơ đỏ) như mức cơ bản.
 *
 * Ví dụ khi N = 69 (hàng chục tens = 60):
 * - Hàng 1: Gấu (60 + 8) | Ô tô (60 + 4) | Ô tô (60 + 5) | Gấu (60 + 7)
 * - Hàng 2: Ô tô (68 − 1) | Gấu (60 + 3) | Gấu (60 + 6) | Ô tô (68 − 0)
 * - Hàng 3: Ô tô (67 − 2) | Ô tô (66 − 3) | Gấu (67 − 3) | Gấu (68 − 2)
 */
export function createAdvancedToyShelf(minuend: AdvancedMinuend): readonly ToyItem[] {
  const tens = minuend - 9; // 50, 60, 70, 80 hoặc 90

  return [
    // Hàng 1
    {
      id: `adv-${minuend}-r1-c1-bear-add-8`,
      kind: 'bear',
      value: tens + 8,
      expression: `${tens} + 8`,
      operation: 'add',
      row: 1,
      col: 1,
    },
    {
      id: `adv-${minuend}-r1-c2-car-add-4`,
      kind: 'car',
      value: tens + 4,
      expression: `${tens} + 4`,
      operation: 'add',
      row: 1,
      col: 2,
    },
    {
      id: `adv-${minuend}-r1-c3-car-add-5`,
      kind: 'car',
      value: tens + 5,
      expression: `${tens} + 5`,
      operation: 'add',
      row: 1,
      col: 3,
    },
    {
      id: `adv-${minuend}-r1-c4-bear-add-7`,
      kind: 'bear',
      value: tens + 7,
      expression: `${tens} + 7`,
      operation: 'add',
      row: 1,
      col: 4,
    },

    // Hàng 2
    {
      id: `adv-${minuend}-r2-c1-car-sub-7`,
      kind: 'car',
      value: tens + 7,
      expression: `${tens + 8} − 1`,
      operation: 'sub',
      row: 2,
      col: 1,
    },
    {
      id: `adv-${minuend}-r2-c2-bear-add-3`,
      kind: 'bear',
      value: tens + 3,
      expression: `${tens} + 3`,
      operation: 'add',
      row: 2,
      col: 2,
    },
    {
      id: `adv-${minuend}-r2-c3-bear-add-6`,
      kind: 'bear',
      value: tens + 6,
      expression: `${tens} + 6`,
      operation: 'add',
      row: 2,
      col: 3,
    },
    {
      id: `adv-${minuend}-r2-c4-car-sub-8`,
      kind: 'car',
      value: tens + 8,
      expression: `${tens + 8} − 0`,
      operation: 'sub',
      row: 2,
      col: 4,
    },

    // Hàng 3
    {
      id: `adv-${minuend}-r3-c1-car-sub-5`,
      kind: 'car',
      value: tens + 5,
      expression: `${tens + 7} − 2`,
      operation: 'sub',
      row: 3,
      col: 1,
    },
    {
      id: `adv-${minuend}-r3-c2-car-sub-3`,
      kind: 'car',
      value: tens + 3,
      expression: `${tens + 6} − 3`,
      operation: 'sub',
      row: 3,
      col: 2,
    },
    {
      id: `adv-${minuend}-r3-c3-bear-sub-4`,
      kind: 'bear',
      value: tens + 4,
      expression: `${tens + 7} − 3`,
      operation: 'sub',
      row: 3,
      col: 3,
    },
    {
      id: `adv-${minuend}-r3-c4-bear-sub-6`,
      kind: 'bear',
      value: tens + 6,
      expression: `${tens + 8} − 2`,
      operation: 'sub',
      row: 3,
      col: 4,
    },
  ];
}

/**
 * Kiểm tra tự động bộ dữ liệu mức nâng cao:
 * - Đúng 12 món đồ chơi, 12 ID duy nhất, 6 ô tô và 6 gấu bông
 * - Số bị trừ thuộc {59, 69, 79, 89, 99}
 * - Mỗi kết quả N − 1 .. N − 6 có đúng 2 món đồ chơi (1 phép cộng không nhớ, 1 phép trừ không nhớ)
 * - Tất cả phép tính có 2 số, trong phạm vi 100, không nhớ, đúng giá trị và không trùng phép trừ nhiệm vụ
 */
export function validateAdvancedToyShelf(
  toys: readonly ToyItem[],
  minuend: number
): boolean {
  if (!(ADVANCED_MINUENDS as readonly number[]).includes(minuend)) return false;
  if (toys.length !== 12) return false;

  const uniqueIds = new Set(toys.map((t) => t.id));
  if (uniqueIds.size !== 12) return false;

  const cars = toys.filter((t) => t.kind === 'car');
  const bears = toys.filter((t) => t.kind === 'bear');
  if (cars.length !== 6 || bears.length !== 6) return false;

  for (const toy of toys) {
    if (!toy.expression || !toy.operation) return false;
    const match = toy.expression.match(/^(\d+)\s*([+−-])\s*(\d+)$/);
    if (!match) return false;
    const a = Number(match[1]);
    const op = match[2];
    const b = Number(match[3]);
    if (a < 0 || a > 100 || b < 0 || b > 100) return false;

    if (op === '+') {
      // Kiểm tra cộng không nhớ trong phạm vi 100
      if ((a % 10) + (b % 10) >= 10) return false;
      if (a + b !== toy.value || a + b > 100) return false;
    } else {
      // Kiểm tra trừ không nhớ trong phạm vi 100
      if ((a % 10) < (b % 10)) return false;
      if (a - b !== toy.value || a - b < 0) return false;
    }
  }

  for (let die = 1; die <= 6; die++) {
    const target = minuend - die;
    const missionExpr = `${minuend} − ${die}`;
    const matching = toys.filter((t) => t.value === target);
    if (matching.length !== 2) return false;
    const addCount = matching.filter((t) => t.operation === 'add').length;
    const subCount = matching.filter((t) => t.operation === 'sub').length;
    if (addCount !== 1 || subCount !== 1) return false;
    if (matching.some((t) => t.expression === missionExpr)) return false;
  }

  return true;
}

