import type { DifficultyLevel } from '../../types/game';
import {
  planSmartCardSelectionDie,
  type SmartCardCandidate,
  type SmartDiceTracker,
} from '../../utils/smartDice';
import type { MagicCardSpec } from './types';

export const TARGET_CARDS_TO_WIN = 6;

export const DICE_FACES = [1, 2, 3, 4, 5, 6] as const;

/**
 * Chính xác 12 tấm thẻ theo SGK Toán 1 – Tập một (Chủ đề "Những tấm thẻ kì diệu"):
 * - Hàng 1: 1 + 0 | 2 − 1 | 1 + 1 | 5 − 3 | 3 + 0 | 6 − 3
 * - Hàng 2: 3 + 1 | 10 − 6 | 3 + 2 | 8 − 3 | 3 + 3 | 10 − 4
 * - 6 phép cộng màu vàng kem, 6 phép trừ màu xanh da trời nhạt.
 * - Mỗi kết quả từ 1 đến 6 xuất hiện đúng 2 lần.
 */
export const SGK_MAGIC_CARDS: readonly MagicCardSpec[] = [
  // Hàng 1
  {
    id: 'card-1',
    slotNumber: 1,
    row: 1,
    left: 1,
    op: '+',
    right: 0,
    expression: '1 + 0',
    value: 1,
    color: 'yellow',
  },
  {
    id: 'card-2',
    slotNumber: 2,
    row: 1,
    left: 2,
    op: '-',
    right: 1,
    expression: '2 − 1',
    value: 1,
    color: 'blue',
  },
  {
    id: 'card-3',
    slotNumber: 3,
    row: 1,
    left: 1,
    op: '+',
    right: 1,
    expression: '1 + 1',
    value: 2,
    color: 'yellow',
  },
  {
    id: 'card-4',
    slotNumber: 4,
    row: 1,
    left: 5,
    op: '-',
    right: 3,
    expression: '5 − 3',
    value: 2,
    color: 'blue',
  },
  {
    id: 'card-5',
    slotNumber: 5,
    row: 1,
    left: 3,
    op: '+',
    right: 0,
    expression: '3 + 0',
    value: 3,
    color: 'yellow',
  },
  {
    id: 'card-6',
    slotNumber: 6,
    row: 1,
    left: 6,
    op: '-',
    right: 3,
    expression: '6 − 3',
    value: 3,
    color: 'blue',
  },

  // Hàng 2
  {
    id: 'card-7',
    slotNumber: 7,
    row: 2,
    left: 3,
    op: '+',
    right: 1,
    expression: '3 + 1',
    value: 4,
    color: 'yellow',
  },
  {
    id: 'card-8',
    slotNumber: 8,
    row: 2,
    left: 10,
    op: '-',
    right: 6,
    expression: '10 − 6',
    value: 4,
    color: 'blue',
  },
  {
    id: 'card-9',
    slotNumber: 9,
    row: 2,
    left: 3,
    op: '+',
    right: 2,
    expression: '3 + 2',
    value: 5,
    color: 'yellow',
  },
  {
    id: 'card-10',
    slotNumber: 10,
    row: 2,
    left: 8,
    op: '-',
    right: 3,
    expression: '8 − 3',
    value: 5,
    color: 'blue',
  },
  {
    id: 'card-11',
    slotNumber: 11,
    row: 2,
    left: 3,
    op: '+',
    right: 3,
    expression: '3 + 3',
    value: 6,
    color: 'yellow',
  },
  {
    id: 'card-12',
    slotNumber: 12,
    row: 2,
    left: 10,
    op: '-',
    right: 4,
    expression: '10 − 4',
    value: 6,
    color: 'blue',
  },
] as const;

/**
 * BỘ DỮ LIỆU RIÊNG CHO MỨC NÂNG CAO – BÉ CHINH PHỤC (12 TẤM THẺ TÌM SỐ CÒN THIẾU):
 * - Hàng 1: □ + 3 = 4 | 6 − □ = 5 | 3 + □ = 5 | □ − 1 = 1 | □ + 4 = 7 | 8 − □ = 5
 * - Hàng 2: 2 + □ = 6 | □ − 2 = 2 | □ + 2 = 7 | 9 − □ = 4 | 4 + □ = 10 | □ − 3 = 3
 * - 6 phép cộng vàng nhạt, 6 phép trừ xanh nhạt; mỗi số còn thiếu 1..6 xuất hiện đúng 2 lần.
 * - Giá trị đối chiếu xúc xắc (value) luôn là SỐ CÒN THIẾU trong ô trống, tuyệt đối không dùng resultValue.
 */
export const ADVANCED_MAGIC_CARDS: readonly MagicCardSpec[] = [
  // Hàng 1
  {
    id: 'adv-card-1',
    slotNumber: 1,
    row: 1,
    left: 1,
    op: '+',
    right: 3,
    blankSlot: 'left',
    resultValue: 4,
    expression: '□ + 3 = 4',
    completedExpression: '1 + 3 = 4',
    value: 1,
    color: 'yellow',
  },
  {
    id: 'adv-card-2',
    slotNumber: 2,
    row: 1,
    left: 6,
    op: '-',
    right: 1,
    blankSlot: 'right',
    resultValue: 5,
    expression: '6 − □ = 5',
    completedExpression: '6 − 1 = 5',
    value: 1,
    color: 'blue',
  },
  {
    id: 'adv-card-3',
    slotNumber: 3,
    row: 1,
    left: 3,
    op: '+',
    right: 2,
    blankSlot: 'right',
    resultValue: 5,
    expression: '3 + □ = 5',
    completedExpression: '3 + 2 = 5',
    value: 2,
    color: 'yellow',
  },
  {
    id: 'adv-card-4',
    slotNumber: 4,
    row: 1,
    left: 2,
    op: '-',
    right: 1,
    blankSlot: 'left',
    resultValue: 1,
    expression: '□ − 1 = 1',
    completedExpression: '2 − 1 = 1',
    value: 2,
    color: 'blue',
  },
  {
    id: 'adv-card-5',
    slotNumber: 5,
    row: 1,
    left: 3,
    op: '+',
    right: 4,
    blankSlot: 'left',
    resultValue: 7,
    expression: '□ + 4 = 7',
    completedExpression: '3 + 4 = 7',
    value: 3,
    color: 'yellow',
  },
  {
    id: 'adv-card-6',
    slotNumber: 6,
    row: 1,
    left: 8,
    op: '-',
    right: 3,
    blankSlot: 'right',
    resultValue: 5,
    expression: '8 − □ = 5',
    completedExpression: '8 − 3 = 5',
    value: 3,
    color: 'blue',
  },

  // Hàng 2
  {
    id: 'adv-card-7',
    slotNumber: 7,
    row: 2,
    left: 2,
    op: '+',
    right: 4,
    blankSlot: 'right',
    resultValue: 6,
    expression: '2 + □ = 6',
    completedExpression: '2 + 4 = 6',
    value: 4,
    color: 'yellow',
  },
  {
    id: 'adv-card-8',
    slotNumber: 8,
    row: 2,
    left: 4,
    op: '-',
    right: 2,
    blankSlot: 'left',
    resultValue: 2,
    expression: '□ − 2 = 2',
    completedExpression: '4 − 2 = 2',
    value: 4,
    color: 'blue',
  },
  {
    id: 'adv-card-9',
    slotNumber: 9,
    row: 2,
    left: 5,
    op: '+',
    right: 2,
    blankSlot: 'left',
    resultValue: 7,
    expression: '□ + 2 = 7',
    completedExpression: '5 + 2 = 7',
    value: 5,
    color: 'yellow',
  },
  {
    id: 'adv-card-10',
    slotNumber: 10,
    row: 2,
    left: 9,
    op: '-',
    right: 5,
    blankSlot: 'right',
    resultValue: 4,
    expression: '9 − □ = 4',
    completedExpression: '9 − 5 = 4',
    value: 5,
    color: 'blue',
  },
  {
    id: 'adv-card-11',
    slotNumber: 11,
    row: 2,
    left: 4,
    op: '+',
    right: 6,
    blankSlot: 'right',
    resultValue: 10,
    expression: '4 + □ = 10',
    completedExpression: '4 + 6 = 10',
    value: 6,
    color: 'yellow',
  },
  {
    id: 'adv-card-12',
    slotNumber: 12,
    row: 2,
    left: 6,
    op: '-',
    right: 3,
    blankSlot: 'left',
    resultValue: 3,
    expression: '□ − 3 = 3',
    completedExpression: '6 − 3 = 3',
    value: 6,
    color: 'blue',
  },
] as const;

export function getMagicCardsForLevel(level: DifficultyLevel): readonly MagicCardSpec[] {
  return level === 'advanced' ? ADVANCED_MAGIC_CARDS : SGK_MAGIC_CARDS;
}

const DICE_CARD_CANDIDATES: readonly SmartCardCandidate<number>[] = DICE_FACES.map((face) => ({
  item: face,
  outcomeKey: String(face),
  targetValue: face,
}));

/**
 * Lấy danh sách các số chấm xúc xắc (1..6) còn ít nhất 1 tấm thẻ CHƯA ÚP tương ứng.
 * - Mức Cơ bản: dựa trên kết quả phép tính.
 * - Mức Nâng cao: dựa trên SỐ CÒN THIẾU (card.value), không phải số sau dấu "=".
 */
export function getValidCardDiceFaces(
  flippedCardIds: readonly string[],
  level: DifficultyLevel = 'basic'
): number[] {
  const flippedSet = new Set(flippedCardIds);
  const cards = getMagicCardsForLevel(level);
  const availableValues = new Set(
    cards.filter((card) => !flippedSet.has(card.id)).map((card) => card.value)
  );
  return DICE_FACES.filter((face) => availableValues.has(face));
}

/**
 * Lấy danh sách các tấm thẻ đang còn ngửa khớp với số chấm xúc xắc.
 */
export function getMatchingFaceUpCards(
  diceValue: number,
  flippedCardIds: readonly string[],
  level: DifficultyLevel = 'basic'
): MagicCardSpec[] {
  const flippedSet = new Set(flippedCardIds);
  return getMagicCardsForLevel(level).filter(
    (card) => !flippedSet.has(card.id) && card.value === diceValue
  );
}

/**
 * Thuật toán Xúc xắc thông minh cho trò chơi CHỌN TẤM THẺ NÀO?:
 * - Lọc chỉ các số chấm 1..6 có ít nhất 1 thẻ đang ngửa tương ứng.
 * - KHÔNG loại bỏ kết quả chỉ vì đã xuất hiện trước đó nếu vẫn còn 1 thẻ ngửa hợp lệ.
 * - CHỈ loại bỏ khi TOÀN BỘ thẻ có giá trị tương ứng đã được úp.
 * - Ưu tiên kết quả chưa xuất hiện / ít xuất hiện và chọn ngẫu nhiên không thiên vị.
 */
export function rollSmartCardDie(
  flippedCardIds: readonly string[],
  tracker?: SmartDiceTracker,
  level: DifficultyLevel = 'basic',
  rng: () => number = Math.random
): number {
  const flippedSet = new Set(flippedCardIds);
  const cards = getMagicCardsForLevel(level);
  const availableCardValues = new Set(
    cards.filter((card) => !flippedSet.has(card.id)).map((card) => card.value)
  );

  const { chosen } = planSmartCardSelectionDie({
    candidates: DICE_CARD_CANDIDATES,
    availableCardValues,
    tracker,
    rng,
  });

  return chosen;
}

export function pickDifferentDiceFace(current: number): number {
  const candidates = DICE_FACES.filter((f) => f !== current);
  return candidates[Math.floor(Math.random() * candidates.length)] ?? 1;
}

/**
 * Kiểm chứng toàn vẹn dữ liệu toán học và thuật toán Smart Dice (Mức Cơ bản).
 */
export function validateChonTheDataIntegrity(): boolean {
  if (SGK_MAGIC_CARDS.length !== 12) return false;

  const ids = new Set<string>();
  const countByValue = new Map<number, number>();
  let addCount = 0;
  let subCount = 0;

  for (let i = 0; i < SGK_MAGIC_CARDS.length; i++) {
    const card = SGK_MAGIC_CARDS[i];
    if (ids.has(card.id)) return false;
    ids.add(card.id);

    if (card.slotNumber !== i + 1) return false;
    if (card.row !== (i < 6 ? 1 : 2)) return false;
    if (card.expression.includes('=')) return false;

    const computed = card.op === '+' ? card.left + card.right : card.left - card.right;
    if (computed !== card.value || computed < 1 || computed > 6) return false;

    if (card.op === '+') {
      if (card.color !== 'yellow') return false;
      addCount += 1;
    } else {
      if (card.color !== 'blue') return false;
      subCount += 1;
    }

    countByValue.set(card.value, (countByValue.get(card.value) ?? 0) + 1);
  }

  if (addCount !== 6 || subCount !== 6) return false;

  for (let v = 1; v <= 6; v++) {
    if (countByValue.get(v) !== 2) return false;
  }

  const validAfterOneFive = getValidCardDiceFaces(['card-9'], 'basic');
  if (!validAfterOneFive.includes(5) || validAfterOneFive.length !== 6) return false;

  const validAfterBothFives = getValidCardDiceFaces(['card-9', 'card-10'], 'basic');
  if (validAfterBothFives.includes(5) || validAfterBothFives.length !== 5) return false;

  const keep246 = new Set([2, 4, 6]);
  const flippedOthers = SGK_MAGIC_CARDS.filter((c) => !keep246.has(c.value)).map((c) => c.id);
  const valid246 = getValidCardDiceFaces(flippedOthers, 'basic');
  if (valid246.length !== 3 || valid246.some((v) => !keep246.has(v))) return false;

  return true;
}

/**
 * Kiểm chứng toàn vẹn dữ liệu toán học và Smart Dice cho MỨC NÂNG CAO – BÉ CHINH PHỤC:
 * - Đủ 12 tấm thẻ tìm số còn thiếu, ID riêng biệt không trùng Mức Cơ bản.
 * - Đúng 6 phép cộng (vàng nhạt) và 6 phép trừ (xanh nhạt), phạm vi 10, không kết quả âm.
 * - Mỗi số còn thiếu từ 1 đến 6 xuất hiện đúng 2 lần.
 * - Smart Dice lọc strictly theo SỐ CÒN THIẾU (card.value), không phải resultValue.
 */
export function validateAdvancedChonTheDataIntegrity(): boolean {
  if (!validateChonTheDataIntegrity()) return false;
  if (ADVANCED_MAGIC_CARDS.length !== 12) return false;

  const basicIds = new Set(SGK_MAGIC_CARDS.map((c) => c.id));
  const advIds = new Set<string>();
  const countByMissing = new Map<number, number>();
  let addCount = 0;
  let subCount = 0;

  for (let i = 0; i < ADVANCED_MAGIC_CARDS.length; i++) {
    const card = ADVANCED_MAGIC_CARDS[i];
    if (basicIds.has(card.id) || advIds.has(card.id)) return false;
    advIds.add(card.id);

    if (card.slotNumber !== i + 1) return false;
    if (card.row !== (i < 6 ? 1 : 2)) return false;
    if (!card.blankSlot || typeof card.resultValue !== 'number') return false;

    const missing = card.blankSlot === 'left' ? card.left : card.right;
    if (missing !== card.value || missing < 1 || missing > 6) return false;

    const computedResult = card.op === '+' ? card.left + card.right : card.left - card.right;
    if (computedResult !== card.resultValue || computedResult < 0 || computedResult > 10) {
      return false;
    }
    if (card.left < 0 || card.left > 10 || card.right < 0 || card.right > 10) return false;

    // Đảm bảo chỉ có đúng 1 ô trống □ trên mặt thẻ và không lộ số cần điền
    const blankCount = (card.expression.match(/□/g) ?? []).length;
    if (blankCount !== 1) return false;

    if (card.op === '+') {
      if (card.color !== 'yellow') return false;
      addCount += 1;
    } else {
      if (card.color !== 'blue') return false;
      subCount += 1;
    }

    countByMissing.set(card.value, (countByMissing.get(card.value) ?? 0) + 1);
  }

  if (addCount !== 6 || subCount !== 6) return false;

  for (let v = 1; v <= 6; v++) {
    if (countByMissing.get(v) !== 2) return false;
  }

  // Trường hợp □ + 2 = 7 (adv-card-9) đã úp nhưng 9 − □ = 4 (adv-card-10) còn ngửa -> số 5 vẫn hợp lệ
  const validAfterOneFive = getValidCardDiceFaces(['adv-card-9'], 'advanced');
  if (!validAfterOneFive.includes(5) || validAfterOneFive.length !== 6) return false;

  // Khi cả adv-card-9 và adv-card-10 đã úp -> số 5 bị loại bỏ hoàn toàn
  const validAfterBothFives = getValidCardDiceFaces(['adv-card-9', 'adv-card-10'], 'advanced');
  if (validAfterBothFives.includes(5) || validAfterBothFives.length !== 5) return false;

  // Nếu chỉ còn các thẻ có số còn thiếu 2, 4, 6 -> chỉ được phép gieo 2, 4 hoặc 6
  const keep246 = new Set([2, 4, 6]);
  const flippedOthers = ADVANCED_MAGIC_CARDS.filter((c) => !keep246.has(c.value)).map(
    (c) => c.id
  );
  const valid246 = getValidCardDiceFaces(flippedOthers, 'advanced');
  if (valid246.length !== 3 || valid246.some((v) => !keep246.has(v))) return false;

  return true;
}
