import type { DifficultyLevel } from '../../types/game';
import type { SiblingCard } from './types';

/**
 * DỮ LIỆU CHÍNH XÁC 100% THEO SÁCH GIÁO KHOA TOÁN 1 – TẬP MỘT
 * (Bộ sách Kết nối tri thức với cuộc sống – Trò chơi Cặp tấm thẻ anh em)
 *
 * - Mức Cơ bản (20 thẻ):
 *   + Nhóm 1 (10 thẻ phép cộng màu hồng):
 *     1 + 0, 4 + 3, 2 + 1, 2 + 4, 7 + 3
 *     6 + 2, 1 + 1, 2 + 2, 5 + 4, 3 + 2
 *   + Nhóm 2 (10 thẻ kết quả màu xanh dương):
 *     8, 2, 6, 10, 5
 *     3, 7, 1, 4, 9
 *
 * - Mức Nâng cao (10 thẻ – bộ dữ liệu riêng, không ghi đè mức Cơ bản):
 *   + Nhóm 1 (5 thẻ phép tính màu hồng): 2 + 1, 2 + 3, 4 + 3, 6 + 2, 7 + 3
 *   + Nhóm 2 (5 thẻ phép tính màu xanh dương): 10 − 2, 8 − 3, 5 + 5, 5 − 2, 9 − 2
 */

export const TARGET_PAIRS_TO_WIN = 2;

export interface RawCardDef {
  key: string;
  label: string;
  value: number;
}

export const SGK_PINK_EXPRESSION_CARDS: readonly RawCardDef[] = [
  { key: 'pink-1-0', label: '1 + 0', value: 1 },
  { key: 'pink-4-3', label: '4 + 3', value: 7 },
  { key: 'pink-2-1', label: '2 + 1', value: 3 },
  { key: 'pink-2-4', label: '2 + 4', value: 6 },
  { key: 'pink-7-3', label: '7 + 3', value: 10 },
  { key: 'pink-6-2', label: '6 + 2', value: 8 },
  { key: 'pink-1-1', label: '1 + 1', value: 2 },
  { key: 'pink-2-2', label: '2 + 2', value: 4 },
  { key: 'pink-5-4', label: '5 + 4', value: 9 },
  { key: 'pink-3-2', label: '3 + 2', value: 5 },
] as const;

export const SGK_BLUE_RESULT_CARDS: readonly RawCardDef[] = [
  { key: 'blue-8', label: '8', value: 8 },
  { key: 'blue-2', label: '2', value: 2 },
  { key: 'blue-6', label: '6', value: 6 },
  { key: 'blue-10', label: '10', value: 10 },
  { key: 'blue-5', label: '5', value: 5 },
  { key: 'blue-3', label: '3', value: 3 },
  { key: 'blue-7', label: '7', value: 7 },
  { key: 'blue-1', label: '1', value: 1 },
  { key: 'blue-4', label: '4', value: 4 },
  { key: 'blue-9', label: '9', value: 9 },
] as const;

/**
 * BỘ DỮ LIỆU RIÊNG CHO MỨC NÂNG CAO (CHÍNH XÁC 10 TẤM THẺ = 5 CẶP ANH EM)
 * - 2 + 1 <-> 5 − 2 (= 3)
 * - 2 + 3 <-> 8 − 3 (= 5)
 * - 4 + 3 <-> 9 − 2 (= 7)
 * - 6 + 2 <-> 10 − 2 (= 8)
 * - 7 + 3 <-> 5 + 5 (= 10)
 */
export const ADVANCED_PINK_EXPRESSION_CARDS: readonly RawCardDef[] = [
  { key: 'adv-pink-2-1', label: '2 + 1', value: 3 },
  { key: 'adv-pink-2-3', label: '2 + 3', value: 5 },
  { key: 'adv-pink-4-3', label: '4 + 3', value: 7 },
  { key: 'adv-pink-6-2', label: '6 + 2', value: 8 },
  { key: 'adv-pink-7-3', label: '7 + 3', value: 10 },
] as const;

export const ADVANCED_BLUE_EXPRESSION_CARDS: readonly RawCardDef[] = [
  { key: 'adv-blue-10-2', label: '10 − 2', value: 8 },
  { key: 'adv-blue-8-3', label: '8 − 3', value: 5 },
  { key: 'adv-blue-5-5', label: '5 + 5', value: 10 },
  { key: 'adv-blue-5-2', label: '5 − 2', value: 3 },
  { key: 'adv-blue-9-2', label: '9 − 2', value: 7 },
] as const;

/** Xáo trộn Fisher–Yates độc lập cho một mảng mới (không làm biến đổi mảng gốc) */
function shuffleArray<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildShuffledPairGroups(
  rawPink: readonly RawCardDef[],
  rawBlue: readonly RawCardDef[]
): { pinkCards: SiblingCard[]; blueCards: SiblingCard[] } {
  const shuffledPink = shuffleArray(rawPink);
  const shuffledBlue = shuffleArray(rawBlue);

  const pinkCards: SiblingCard[] = shuffledPink.map((item, idx) => ({
    id: item.key,
    group: 'pink',
    label: item.label,
    value: item.value,
    slotIndex: idx,
    collected: false,
  }));

  const blueCards: SiblingCard[] = shuffledBlue.map((item, idx) => ({
    id: item.key,
    group: 'blue',
    label: item.label,
    value: item.value,
    slotIndex: idx,
    collected: false,
  }));

  return { pinkCards, blueCards };
}

/**
 * Khởi tạo bàn chơi mức Cơ bản (20 thẻ SGK).
 * Xáo trộn độc lập 10 thẻ phép cộng màu hồng và 10 thẻ kết quả màu xanh dương.
 */
export function createShuffledDeck(): {
  pinkCards: SiblingCard[];
  blueCards: SiblingCard[];
} {
  return buildShuffledPairGroups(SGK_PINK_EXPRESSION_CARDS, SGK_BLUE_RESULT_CARDS);
}

/**
 * Khởi tạo bàn chơi theo mức độ:
 * - 'basic': 20 thẻ SGK (10 hồng + 10 xanh)
 * - 'advanced': 10 thẻ Nâng cao (5 phép tính hồng + 5 phép tính xanh)
 */
export function createShuffledDeckForLevel(level: DifficultyLevel): {
  pinkCards: SiblingCard[];
  blueCards: SiblingCard[];
} {
  if (level === 'advanced') {
    return buildShuffledPairGroups(
      ADVANCED_PINK_EXPRESSION_CARDS,
      ADVANCED_BLUE_EXPRESSION_CARDS
    );
  }
  return createShuffledDeck();
}

/** Kiểm chứng tự động 20 tấm thẻ mức Cơ bản (đủ 10 hồng, 10 xanh, khớp 1-1 từ 1 đến 10) */
export function validateSiblingDeckIntegrity(): boolean {
  if (SGK_PINK_EXPRESSION_CARDS.length !== 10 || SGK_BLUE_RESULT_CARDS.length !== 10) {
    return false;
  }
  const pinkValues = new Set(SGK_PINK_EXPRESSION_CARDS.map((c) => c.value));
  const blueValues = new Set(SGK_BLUE_RESULT_CARDS.map((c) => c.value));
  if (pinkValues.size !== 10 || blueValues.size !== 10) return false;
  for (let v = 1; v <= 10; v++) {
    if (!pinkValues.has(v) || !blueValues.has(v)) return false;
  }
  return true;
}

/** Kiểm chứng tự động 10 tấm thẻ mức Nâng cao (đủ 5 hồng, 5 xanh, khớp 1-1 trong phạm vi 10) */
export function validateAdvancedSiblingDeckIntegrity(): boolean {
  if (
    ADVANCED_PINK_EXPRESSION_CARDS.length !== 5 ||
    ADVANCED_BLUE_EXPRESSION_CARDS.length !== 5
  ) {
    return false;
  }
  const expectedValues = [3, 5, 7, 8, 10];
  const pinkValues = new Set(ADVANCED_PINK_EXPRESSION_CARDS.map((c) => c.value));
  const blueValues = new Set(ADVANCED_BLUE_EXPRESSION_CARDS.map((c) => c.value));
  if (pinkValues.size !== 5 || blueValues.size !== 5) return false;
  for (const v of expectedValues) {
    if (!pinkValues.has(v) || !blueValues.has(v) || v < 0 || v > 10) return false;
  }
  return true;
}
