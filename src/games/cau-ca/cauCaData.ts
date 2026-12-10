import type { DifficultyLevel } from '../../types/game';
import {
  planSmartCollectionRoll,
  type SmartDiceTracker,
} from '../../utils/smartDice';
import type {
  AdvancedPondFishSpec,
  CauCaOperator,
  DicePair,
  PondFishSpec,
} from './types';

export const POND_VIEWBOX = {
  width: 1000,
  height: 660,
} as const;

export const TARGET_FISH_TO_WIN = 5;

/** Xúc xắc A: 6 mặt ghi các số 0, 1, 2, 3, 4, 5 */
export const DICE_A_VALUES = [0, 1, 2, 3, 4, 5] as const;

/** Xúc xắc B: 6 mặt ghi các số 5, 6, 7, 8, 9, 10 */
export const DICE_B_VALUES = [5, 6, 7, 8, 9, 10] as const;

/**
 * Tất cả 36 cặp giá trị (A, B) và hiệu B − A luôn thuộc [0, 10].
 */
export const ALL_DICE_PAIRS: readonly DicePair[] = (() => {
  const pairs: DicePair[] = [];
  for (const a of DICE_A_VALUES) {
    for (const b of DICE_B_VALUES) {
      pairs.push({ a, b, diff: b - a });
    }
  }
  return pairs;
})();

/**
 * Chính xác 11 con cá (số 0 đến 10) bố trí đúng hàng, vị trí, hình dáng và màu sắc theo SGK:
 * - Hàng 1: Cá hồng (1) | Cá xanh dương (5) | Cá xanh lá (8)
 * - Hàng 2: Cá vàng (4) | Cá tím (0) | Cá vàng (7)
 * - Hàng 3: Cá cam đỏ (10) | Cá xanh lá (2) | Cá đỏ hồng (6)
 * - Hàng 4 (cân đối ở giữa): Cá xanh ngọc (9) | Cá cam (3)
 */
export const SGK_POND_FISH: readonly PondFishSpec[] = [
  // Hàng 1
  {
    id: 'fish-1',
    value: 1,
    row: 1,
    x: 192,
    y: 120,
    facing: 'left',
    shape: 'disc',
    colorName: 'Cá hồng',
    bodyLight: '#FBCFE8',
    bodyMain: '#F472B6',
    bodyDark: '#DB2777',
    finColor: '#EC4899',
    strokeColor: '#9D174D',
  },
  {
    id: 'fish-5',
    value: 5,
    row: 1,
    x: 502,
    y: 96,
    facing: 'right',
    shape: 'tropical',
    colorName: 'Cá xanh dương',
    bodyLight: '#67E8F9',
    bodyMain: '#0EA5E9',
    bodyDark: '#0369A1',
    finColor: '#0284C7',
    strokeColor: '#075985',
  },
  {
    id: 'fish-8',
    value: 8,
    row: 1,
    x: 814,
    y: 116,
    facing: 'left',
    shape: 'oval',
    colorName: 'Cá xanh lá',
    bodyLight: '#D9F99D',
    bodyMain: '#A3E635',
    bodyDark: '#65A30D',
    finColor: '#84CC16',
    strokeColor: '#3F6212',
  },

  // Hàng 2
  {
    id: 'fish-4',
    value: 4,
    row: 2,
    x: 184,
    y: 280,
    facing: 'right',
    shape: 'tropical',
    colorName: 'Cá vàng',
    bodyLight: '#FEF08A',
    bodyMain: '#FACC15',
    bodyDark: '#CA8A04',
    finColor: '#F59E0B',
    strokeColor: '#854D0E',
  },
  {
    id: 'fish-0',
    value: 0,
    row: 2,
    x: 498,
    y: 266,
    facing: 'right',
    shape: 'disc',
    colorName: 'Cá tím',
    bodyLight: '#DDD6FE',
    bodyMain: '#8B5CF6',
    bodyDark: '#6D28D9',
    finColor: '#7C3AED',
    strokeColor: '#4C1D95',
  },
  {
    id: 'fish-7',
    value: 7,
    row: 2,
    x: 812,
    y: 274,
    facing: 'right',
    shape: 'tropical',
    colorName: 'Cá vàng',
    bodyLight: '#FEF08A',
    bodyMain: '#FBBF24',
    bodyDark: '#D97706',
    finColor: '#F59E0B',
    strokeColor: '#92400E',
  },

  // Hàng 3
  {
    id: 'fish-10',
    value: 10,
    row: 3,
    x: 204,
    y: 452,
    facing: 'left',
    shape: 'disc',
    colorName: 'Cá cam đỏ',
    bodyLight: '#FDBA74',
    bodyMain: '#F97316',
    bodyDark: '#C2410C',
    finColor: '#EF4444',
    strokeColor: '#9A3412',
  },
  {
    id: 'fish-2',
    value: 2,
    row: 3,
    x: 506,
    y: 424,
    facing: 'left',
    shape: 'oval',
    colorName: 'Cá xanh lá',
    bodyLight: '#D9F99D',
    bodyMain: '#A3E635',
    bodyDark: '#65A30D',
    finColor: '#84CC16',
    strokeColor: '#3F6212',
  },
  {
    id: 'fish-6',
    value: 6,
    row: 3,
    x: 810,
    y: 432,
    facing: 'right',
    shape: 'tropical',
    colorName: 'Cá đỏ hồng',
    bodyLight: '#FDA4AF',
    bodyMain: '#FB7185',
    bodyDark: '#E11D48',
    finColor: '#F43F5E',
    strokeColor: '#9F1239',
  },

  // Hàng 4 (hai con cá cân đối ở giữa hồ)
  {
    id: 'fish-9',
    value: 9,
    row: 4,
    x: 382,
    y: 572,
    facing: 'right',
    shape: 'tropical',
    colorName: 'Cá xanh ngọc',
    bodyLight: '#6EE7B7',
    bodyMain: '#10B981',
    bodyDark: '#047857',
    finColor: '#059669',
    strokeColor: '#064E3B',
  },
  {
    id: 'fish-3',
    value: 3,
    row: 4,
    x: 672,
    y: 564,
    facing: 'right',
    shape: 'disc',
    colorName: 'Cá cam',
    bodyLight: '#FDBA74',
    bodyMain: '#FB923C',
    bodyDark: '#EA580C',
    finColor: '#EF4444',
    strokeColor: '#9A3412',
  },
] as const;

export function getPondFishForLevel(level: DifficultyLevel): readonly PondFishSpec[] {
  return level === 'advanced' ? ADVANCED_POND_FISH : SGK_POND_FISH;
}

export function getPondFishById(
  id: string,
  level: DifficultyLevel = 'basic'
): PondFishSpec | undefined {
  return getPondFishForLevel(level).find((fish) => fish.id === id);
}

export function getPondFishByValue(
  value: number,
  level: DifficultyLevel = 'basic'
): PondFishSpec | undefined {
  return getPondFishForLevel(level).find((fish) => fish.value === value);
}

/**
 * Thuật toán gieo xúc xắc thông minh:
 * - Lọc danh sách các cặp (A, B) trong 36 cặp có hiệu B − A khớp với ít nhất 1 con cá CHƯA ĐƯỢC CÂU.
 * - Loại bỏ hoàn toàn mọi cặp có kết quả trùng với cá đã nằm trong giỏ.
 * - Chọn ngẫu nhiên đồng đều (không thiên vị) một cặp hợp lệ.
 */
export function getValidDicePairs(
  caughtFishIds: readonly string[],
  level: DifficultyLevel = 'basic'
): DicePair[] {
  const caughtSet = new Set(caughtFishIds);
  const fishes = getPondFishForLevel(level);
  const remainingValues = new Set(
    fishes.filter((fish) => !caughtSet.has(fish.id)).map((fish) => fish.value)
  );
  return ALL_DICE_PAIRS.filter((pair) => remainingValues.has(pair.diff));
}

export function rollSmartDicePair(
  caughtFishIds: readonly string[],
  tracker?: SmartDiceTracker,
  level: DifficultyLevel = 'basic'
): DicePair {
  const caughtSet = new Set(caughtFishIds);
  const fishes = getPondFishForLevel(level);
  const remainingCountByValue = new Map<number, number>();
  for (const fish of fishes) {
    if (!caughtSet.has(fish.id)) {
      remainingCountByValue.set(fish.value, (remainingCountByValue.get(fish.value) ?? 0) + 1);
    }
  }

  const { chosen } = planSmartCollectionRoll({
    candidates: ALL_DICE_PAIRS.map((pair) => ({
      item: pair,
      outcomeKey: `${pair.b}-${pair.a}`,
      targetValue: pair.diff,
    })),
    remainingCountByValue,
    tracker,
  });
  return chosen;
}

export function pickDifferentFaceFromSet(current: number, allowed: readonly number[]): number {
  const candidates = allowed.filter((v) => v !== current);
  if (candidates.length === 0) return allowed[0];
  return candidates[Math.floor(Math.random() * candidates.length)];
}

/**
 * Kiểm chứng toàn vẹn dữ liệu toán học của trò chơi số 04 – CÂU CÁ (Mức Cơ bản).
 */
export function validateCauCaDataIntegrity(): boolean {
  if (SGK_POND_FISH.length !== 11) return false;

  const idSet = new Set(SGK_POND_FISH.map((f) => f.id));
  const valueSet = new Set(SGK_POND_FISH.map((f) => f.value));
  if (idSet.size !== 11 || valueSet.size !== 11) return false;
  for (let v = 0; v <= 10; v++) {
    if (!valueSet.has(v)) return false;
  }

  if (DICE_A_VALUES.length !== 6 || DICE_B_VALUES.length !== 6) return false;
  for (let i = 0; i < 6; i++) {
    if (DICE_A_VALUES[i] !== i) return false;
    if (DICE_B_VALUES[i] !== i + 5) return false;
  }

  if (ALL_DICE_PAIRS.length !== 36) return false;
  for (const pair of ALL_DICE_PAIRS) {
    if (pair.diff < 0 || pair.diff > 10) return false;
  }

  // Đảm bảo nếu con cá số 6 đã bị câu thì không còn cặp nào có hiệu 6
  const pairsWithout6 = getValidDicePairs(['fish-6']);
  if (pairsWithout6.some((p) => p.diff === 6)) return false;
  if (pairsWithout6.length !== 31) return false;

  // Khi mới bắt đầu còn đủ 11 cá -> tất cả 36 cặp hợp lệ
  if (getValidDicePairs([]).length !== 36) return false;

  return true;
}

// ===========================================================================
// BỘ DỮ LIỆU RIÊNG CHO MỨC NÂNG CAO – BÉ CHINH PHỤC (11 PHÉP TÍNH PHẠM VI 10)
// Không ghi đè dữ liệu Mức Cơ bản; mỗi con cá giữ nguyên màu sắc, hình dáng & vị trí.
// ===========================================================================

const ADVANCED_EXPRESSIONS_BY_VALUE: Readonly<
  Record<number, { left: number; op: CauCaOperator; right: number }>
> = {
  0: { left: 5, op: '-', right: 5 },
  1: { left: 4, op: '-', right: 3 },
  2: { left: 1, op: '+', right: 1 },
  3: { left: 7, op: '-', right: 4 },
  4: { left: 2, op: '+', right: 2 },
  5: { left: 8, op: '-', right: 3 },
  6: { left: 4, op: '+', right: 2 },
  7: { left: 3, op: '+', right: 4 },
  8: { left: 10, op: '-', right: 2 },
  9: { left: 5, op: '+', right: 4 },
  10: { left: 6, op: '+', right: 4 },
};

export const ADVANCED_POND_FISH: readonly AdvancedPondFishSpec[] = SGK_POND_FISH.map((basicFish) => {
  const expr = ADVANCED_EXPRESSIONS_BY_VALUE[basicFish.value];
  const opSymbol = expr.op === '+' ? '+' : '−';
  const computedValue = expr.op === '+' ? expr.left + expr.right : expr.left - expr.right;
  return {
    ...basicFish,
    id: `adv-${basicFish.id}`,
    value: computedValue,
    left: expr.left,
    op: expr.op,
    right: expr.right,
    expression: `${expr.left} ${opSymbol} ${expr.right}`,
  };
});

/**
 * Kiểm chứng toàn vẹn dữ liệu toán học Mức Nâng cao – Trò chơi số 04 (Câu cá):
 * - Đủ 11 con cá với ID riêng biệt, khớp đúng vị trí từng hàng và màu sắc với mức cơ bản.
 * - Có đúng 6 phép cộng và 5 phép trừ, không dùng nhân/chia, không kết quả âm, kết quả 0..10 không trùng.
 * - Không hiển thị dấu "=" hay đáp án trên thân cá.
 * - Smart Dice lọc đúng các cặp có hiệu B − A ứng với cá chưa câu.
 */
export function validateAdvancedCauCaDataIntegrity(): boolean {
  if (!validateCauCaDataIntegrity()) return false;
  if (ADVANCED_POND_FISH.length !== 11) return false;

  const basicIds = new Set(SGK_POND_FISH.map((f) => f.id));
  const advIds = new Set<string>();
  const valueSet = new Set<number>();
  let addCount = 0;
  let subCount = 0;

  for (let i = 0; i < ADVANCED_POND_FISH.length; i++) {
    const fish = ADVANCED_POND_FISH[i];
    const basicFish = SGK_POND_FISH[i];
    if (basicIds.has(fish.id) || advIds.has(fish.id)) return false;
    advIds.add(fish.id);

    if (fish.row !== basicFish.row || fish.x !== basicFish.x || fish.y !== basicFish.y) {
      return false;
    }

    if (fish.expression.includes('=')) return false;
    if (fish.left < 0 || fish.left > 10 || fish.right < 0 || fish.right > 10) return false;

    const computed = fish.op === '+' ? fish.left + fish.right : fish.left - fish.right;
    if (fish.op === '+') addCount += 1;
    else subCount += 1;

    if (computed < 0 || computed > 10 || computed !== fish.value) return false;
    valueSet.add(computed);
  }

  if (addCount !== 6 || subCount !== 5 || valueSet.size !== 11) return false;

  // Kiểm chứng trường hợp chỉ còn 3 con cá 5 − 5 (0), 2 + 2 (4), 5 + 4 (9)
  const keepIds = new Set(['adv-fish-0', 'adv-fish-4', 'adv-fish-9']);
  const caughtExcept3 = ADVANCED_POND_FISH.filter((f) => !keepIds.has(f.id)).map((f) => f.id);
  const validPairs = getValidDicePairs(caughtExcept3, 'advanced');
  if (validPairs.length === 0) return false;
  if (!validPairs.every((p) => p.diff === 0 || p.diff === 4 || p.diff === 9)) return false;

  // Kiểm chứng trường hợp đã câu cá 4 + 2 (6) thì hiệu 6 bị loại bỏ hoàn toàn
  const pairsWithout6 = getValidDicePairs(['adv-fish-6'], 'advanced');
  if (pairsWithout6.some((p) => p.diff === 6)) return false;

  return true;
}
