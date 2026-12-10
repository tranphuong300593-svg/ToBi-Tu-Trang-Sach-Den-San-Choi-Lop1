import type { DifficultyLevel } from '../../types/game';
import {
  planSmartCollectionRoll,
  type SmartDiceTracker,
} from '../../utils/smartDice';
import type { MushroomItem } from './types';

/**
 * Xúc xắc đặc biệt theo SGK Toán 1 – Tập hai (Kết nối tri thức với cuộc sống):
 * 6 mặt ghi chính xác 6 số: 6, 12, 34, 35, 50, 67 (KHÔNG dùng xúc xắc 1–6 chấm).
 */
export const SPECIAL_DIE_FACES = [6, 12, 34, 35, 50, 67] as const;
export type SpecialDieValue = (typeof SPECIAL_DIE_FACES)[number];

/** Số cây nấm cần hái để chiến thắng (4 cây nấm) */
export const TARGET_MUSHROOMS_TO_WIN = 4;

/** Tổng số cây nấm trên bàn chơi theo SGK */
export const TOTAL_SGK_MUSHROOMS = 6;

/**
 * MỨC CƠ BẢN – Chính xác 6 cây nấm theo SGK Toán 1 – Tập hai, bố trí cố định tương tự hình minh họa:
 * 1. Phía trên, lệch phải: Nấm hồng đậm  -> 85 − 50 = 35
 * 2. Phía trên bên trái:   Nấm xanh lá   -> 74 − 40 = 34
 * 3. Chính giữa:           Nấm cam       -> 88 − 82 = 6
 * 4. Chính giữa bên phải:  Nấm xanh dương -> 97 − 30 = 67
 * 5. Phía dưới bên trái:   Nấm hồng nhạt -> 42 − 30 = 12
 * 6. Phía dưới, gần giữa:  Nấm vàng      -> 56 − 6  = 50
 */
export const SGK_MUSHROOMS: readonly MushroomItem[] = [
  {
    id: 'mush-1-deep-pink-35',
    color: 'deep_pink',
    colorLabel: 'nấm hồng đậm',
    expression: '85 − 50',
    value: 35,
    xPercent: 62,
    yPercent: 18.5,
    swayDelaySec: 0,
  },
  {
    id: 'mush-2-green-34',
    color: 'green',
    colorLabel: 'nấm xanh lá',
    expression: '74 − 40',
    value: 34,
    xPercent: 20,
    yPercent: 21.5,
    swayDelaySec: 0.45,
  },
  {
    id: 'mush-3-orange-6',
    color: 'orange',
    colorLabel: 'nấm cam',
    expression: '88 − 82',
    value: 6,
    xPercent: 46,
    yPercent: 50,
    swayDelaySec: 0.9,
  },
  {
    id: 'mush-4-blue-67',
    color: 'blue',
    colorLabel: 'nấm xanh dương',
    expression: '97 − 30',
    value: 67,
    xPercent: 83,
    yPercent: 50,
    swayDelaySec: 1.35,
  },
  {
    id: 'mush-5-light-pink-12',
    color: 'light_pink',
    colorLabel: 'nấm hồng nhạt',
    expression: '42 − 30',
    value: 12,
    xPercent: 20,
    yPercent: 79.5,
    swayDelaySec: 1.8,
  },
  {
    id: 'mush-6-yellow-50',
    color: 'yellow',
    colorLabel: 'nấm vàng',
    expression: '56 − 6',
    value: 50,
    xPercent: 59,
    yPercent: 82.5,
    swayDelaySec: 2.25,
  },
] as const;

/**
 * MỨC NÂNG CAO – Giữ nguyên 6 cây nấm, màu sắc và vị trí cố định như mức cơ bản,
 * gồm đúng 3 phép cộng và 3 phép trừ không nhớ / không mượn trong phạm vi 100 khớp 1–1 với 6 mặt xúc xắc:
 * 1. Nấm hồng đậm  -> 21 + 14 = 35
 * 2. Nấm xanh lá   -> 68 − 34 = 34
 * 3. Nấm cam       -> 28 − 22 = 6
 * 4. Nấm xanh dương -> 45 + 22 = 67
 * 5. Nấm hồng nhạt -> 10 + 2  = 12
 * 6. Nấm vàng      -> 78 − 28 = 50
 */
export const ADVANCED_MUSHROOMS: readonly MushroomItem[] = [
  {
    id: 'adv-mush-1-deep-pink-35',
    color: 'deep_pink',
    colorLabel: 'nấm hồng đậm',
    expression: '21 + 14',
    value: 35,
    xPercent: 62,
    yPercent: 18.5,
    swayDelaySec: 0,
  },
  {
    id: 'adv-mush-2-green-34',
    color: 'green',
    colorLabel: 'nấm xanh lá',
    expression: '68 − 34',
    value: 34,
    xPercent: 20,
    yPercent: 21.5,
    swayDelaySec: 0.45,
  },
  {
    id: 'adv-mush-3-orange-6',
    color: 'orange',
    colorLabel: 'nấm cam',
    expression: '28 − 22',
    value: 6,
    xPercent: 46,
    yPercent: 50,
    swayDelaySec: 0.9,
  },
  {
    id: 'adv-mush-4-blue-67',
    color: 'blue',
    colorLabel: 'nấm xanh dương',
    expression: '45 + 22',
    value: 67,
    xPercent: 83,
    yPercent: 50,
    swayDelaySec: 1.35,
  },
  {
    id: 'adv-mush-5-light-pink-12',
    color: 'light_pink',
    colorLabel: 'nấm hồng nhạt',
    expression: '10 + 2',
    value: 12,
    xPercent: 20,
    yPercent: 79.5,
    swayDelaySec: 1.8,
  },
  {
    id: 'adv-mush-6-yellow-50',
    color: 'yellow',
    colorLabel: 'nấm vàng',
    expression: '78 − 28',
    value: 50,
    xPercent: 59,
    yPercent: 82.5,
    swayDelaySec: 2.25,
  },
] as const;

export function getMushroomsForLevel(level: DifficultyLevel): readonly MushroomItem[] {
  return level === 'advanced' ? ADVANCED_MUSHROOMS : SGK_MUSHROOMS;
}

/** Gieo xúc xắc đặc biệt thuần ngẫu nhiên (dự phòng) */
export function rollSpecialNumberDie(): SpecialDieValue {
  const idx = Math.floor(Math.random() * SPECIAL_DIE_FACES.length);
  return SPECIAL_DIE_FACES[idx] ?? 35;
}

/**
 * Thuật toán Xúc xắc thông minh cho trò chơi Hái nấm:
 * - Kiểm tra những cây nấm chưa được hái trên bàn chơi.
 * - Loại bỏ hoàn toàn mặt xúc xắc tương ứng với cây nấm đã nằm trong giỏ.
 * - Ưu tiên các số chưa xuất hiện trước và giữ công bằng tuyệt đối cho cả hai bên.
 */
export function rollSmartMushroomDie(
  mushrooms: readonly MushroomItem[],
  pickedIds: ReadonlySet<string>,
  tracker?: SmartDiceTracker
): SpecialDieValue {
  const remainingCountByValue = new Map<number, number>();
  for (const m of mushrooms) {
    if (!pickedIds.has(m.id)) {
      remainingCountByValue.set(m.value, (remainingCountByValue.get(m.value) ?? 0) + 1);
    }
  }

  const { chosen } = planSmartCollectionRoll({
    candidates: SPECIAL_DIE_FACES.map((face) => ({
      item: face,
      outcomeKey: String(face),
      targetValue: face,
    })),
    remainingCountByValue,
    tracker,
  });

  return chosen;
}

/** Chọn một mặt xúc xắc khác với mặt hiện tại để hoạt ảnh xoay mượt mà, không bị lặp đứng hình */
export function pickDifferentDieFace(
  current: SpecialDieValue,
  exclude?: SpecialDieValue
): SpecialDieValue {
  const candidates = SPECIAL_DIE_FACES.filter(
    (face) => face !== current && (exclude === undefined || face !== exclude)
  );
  const idx = Math.floor(Math.random() * candidates.length);
  return candidates[idx] ?? SPECIAL_DIE_FACES[0];
}

/**
 * Kiểm tra toàn vẹn dữ liệu SGK cho MỨC CƠ BẢN – Trò chơi số 11 (Hái nấm):
 * - Đúng 6 cây nấm, 6 ID duy nhất
 * - Mỗi phép trừ đều không nhớ trong phạm vi 100 và tính ra đúng giá trị
 * - Ánh xạ 1–1 tuyệt đối với 6 mặt xúc xắc [6, 12, 34, 35, 50, 67]
 */
export function validateMushroomDataIntegrity(): boolean {
  if (SGK_MUSHROOMS.length !== TOTAL_SGK_MUSHROOMS) return false;
  if (SPECIAL_DIE_FACES.length !== 6) return false;

  const uniqueIds = new Set(SGK_MUSHROOMS.map((m) => m.id));
  if (uniqueIds.size !== 6) return false;

  for (const m of SGK_MUSHROOMS) {
    const match = m.expression.match(/^(\d+)\s*[−-]\s*(\d+)$/);
    if (!match) return false;
    const a = Number(match[1]);
    const b = Number(match[2]);
    if (a > 100 || b < 0 || a < b) return false;
    if ((a % 10) < (b % 10)) return false; // Không nhớ
    if (a - b !== m.value) return false;
  }

  for (const face of SPECIAL_DIE_FACES) {
    const matches = SGK_MUSHROOMS.filter((m) => m.value === face);
    if (matches.length !== 1) return false;
  }

  return true;
}

/**
 * Kiểm tra toàn vẹn dữ liệu MỨC NÂNG CAO – Trò chơi số 11 (Hái nấm):
 * - Đúng 6 cây nấm, có cả phép cộng và phép trừ, không nhớ / không mượn trong phạm vi 100
 * - Mỗi phép tính ánh xạ 1–1 duy nhất với 6 mặt xúc xắc [6, 12, 34, 35, 50, 67]
 */
export function validateAdvancedMushroomDataIntegrity(): boolean {
  if (ADVANCED_MUSHROOMS.length !== TOTAL_SGK_MUSHROOMS) return false;
  if (SPECIAL_DIE_FACES.length !== 6) return false;

  const uniqueIds = new Set(ADVANCED_MUSHROOMS.map((m) => m.id));
  if (uniqueIds.size !== 6) return false;

  let addCount = 0;
  let subCount = 0;

  for (const m of ADVANCED_MUSHROOMS) {
    const match = m.expression.match(/^(\d+)\s*([+−-])\s*(\d+)$/);
    if (!match) return false;
    const a = Number(match[1]);
    const op = match[2];
    const b = Number(match[3]);
    if (a < 0 || b < 0 || a > 100 || b > 100) return false;

    if (op === '+') {
      addCount += 1;
      if ((a % 10) + (b % 10) >= 10) return false; // Không nhớ
      if (a + b > 100 || a + b !== m.value) return false;
    } else {
      subCount += 1;
      if (a < b || (a % 10) < (b % 10)) return false; // Không mượn
      if (a - b !== m.value) return false;
    }
  }

  if (addCount !== 3 || subCount !== 3) return false;

  for (const face of SPECIAL_DIE_FACES) {
    const matches = ADVANCED_MUSHROOMS.filter((m) => m.value === face);
    if (matches.length !== 1) return false;
  }

  return true;
}
