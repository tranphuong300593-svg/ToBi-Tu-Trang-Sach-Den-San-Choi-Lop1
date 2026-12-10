import {
  planSmartRaceDie,
  type SmartDiceSide,
  type SmartDiceTracker,
} from '../../utils/smartDice';
import type { BeeBoardCell } from './types';

export const BEE_BOARD_VIEWBOX = {
  width: 960,
  height: 600,
} as const;

export const TOTAL_BOARD_CELLS = 16;
export const START_CELL_INDEX = 0;
export const FINISH_CELL_INDEX = 15;

/**
 * 16 vị trí bàn chơi trò số 12 – ĐƯA ONG VỀ TỔ (Mức cơ bản – SGK Toán 1 Tập hai, Kết nối tri thức):
 * Bám sát tuyệt đối thứ tự đường đi, vị trí 12 đồng hồ chỉ giờ đúng và 2 ô may mắn trong SGK:
 * - 0: XUẤT PHÁT
 * - 1..6: 1 giờ -> 7 giờ -> 10 giờ -> 12 giờ -> 6 giờ -> 9 giờ
 * - 7: Ô MAY MẮN 1 (chú ong trên nền xanh)
 * - 8..10: 3 giờ -> 5 giờ -> 11 giờ
 * - 11: Ô MAY MẮN 2 (chú ong trên nền xanh)
 * - 12..14: 2 giờ -> 8 giờ -> 4 giờ
 * - 15: ĐÍCH (tổ ong treo trên cành cây)
 */
export const SGK_BEE_BOARD_CELLS: readonly BeeBoardCell[] = [
  {
    id: 'bee-cell-00-start',
    index: 0,
    kind: 'start',
    x: 590,
    y: 534,
    pawnAnchor: { dx: -44, dy: -6 },
    label: 'Xuất phát',
  },
  {
    id: 'bee-cell-01-clock-1h',
    index: 1,
    kind: 'clock',
    hour: 1,
    x: 766,
    y: 518,
    pawnAnchor: { dx: 48, dy: 28 },
    label: 'Ô 1: Đồng hồ 1 giờ',
  },
  {
    id: 'bee-cell-02-clock-7h',
    index: 2,
    kind: 'clock',
    hour: 7,
    x: 882,
    y: 416,
    pawnAnchor: { dx: 36, dy: -46 },
    label: 'Ô 2: Đồng hồ 7 giờ',
  },
  {
    id: 'bee-cell-03-clock-10h',
    index: 3,
    kind: 'clock',
    hour: 10,
    x: 714,
    y: 398,
    pawnAnchor: { dx: 0, dy: -56 },
    label: 'Ô 3: Đồng hồ 10 giờ',
  },
  {
    id: 'bee-cell-04-clock-12h',
    index: 4,
    kind: 'clock',
    hour: 12,
    x: 506,
    y: 426,
    pawnAnchor: { dx: 0, dy: -56 },
    label: 'Ô 4: Đồng hồ 12 giờ',
  },
  {
    id: 'bee-cell-05-clock-6h',
    index: 5,
    kind: 'clock',
    hour: 6,
    x: 306,
    y: 492,
    pawnAnchor: { dx: 0, dy: -56 },
    label: 'Ô 5: Đồng hồ 6 giờ',
  },
  {
    id: 'bee-cell-06-clock-9h',
    index: 6,
    kind: 'clock',
    hour: 9,
    x: 124,
    y: 410,
    pawnAnchor: { dx: -36, dy: -48 },
    label: 'Ô 6: Đồng hồ 9 giờ',
  },
  {
    id: 'bee-cell-07-lucky-1',
    index: 7,
    kind: 'lucky',
    luckyNumber: 1,
    x: 168,
    y: 274,
    pawnAnchor: { dx: -44, dy: -36 },
    label: 'Ô 7: Ô may mắn',
  },
  {
    id: 'bee-cell-08-clock-3h',
    index: 8,
    kind: 'clock',
    hour: 3,
    x: 348,
    y: 238,
    pawnAnchor: { dx: 0, dy: -56 },
    label: 'Ô 8: Đồng hồ 3 giờ',
  },
  {
    id: 'bee-cell-09-clock-5h',
    index: 9,
    kind: 'clock',
    hour: 5,
    x: 530,
    y: 256,
    pawnAnchor: { dx: 0, dy: -56 },
    label: 'Ô 9: Đồng hồ 5 giờ',
  },
  {
    id: 'bee-cell-10-clock-11h',
    index: 10,
    kind: 'clock',
    hour: 11,
    x: 712,
    y: 248,
    pawnAnchor: { dx: 0, dy: -56 },
    label: 'Ô 10: Đồng hồ 11 giờ',
  },
  {
    id: 'bee-cell-11-lucky-2',
    index: 11,
    kind: 'lucky',
    luckyNumber: 2,
    x: 876,
    y: 234,
    pawnAnchor: { dx: 36, dy: -40 },
    label: 'Ô 11: Ô may mắn',
  },
  {
    id: 'bee-cell-12-clock-2h',
    index: 12,
    kind: 'clock',
    hour: 2,
    x: 824,
    y: 108,
    pawnAnchor: { dx: 46, dy: -34 },
    label: 'Ô 12: Đồng hồ 2 giờ',
  },
  {
    id: 'bee-cell-13-clock-8h',
    index: 13,
    kind: 'clock',
    hour: 8,
    x: 634,
    y: 84,
    pawnAnchor: { dx: 0, dy: -54 },
    label: 'Ô 13: Đồng hồ 8 giờ',
  },
  {
    id: 'bee-cell-14-clock-4h',
    index: 14,
    kind: 'clock',
    hour: 4,
    x: 432,
    y: 88,
    pawnAnchor: { dx: 0, dy: -54 },
    label: 'Ô 14: Đồng hồ 4 giờ',
  },
  {
    id: 'bee-cell-15-finish',
    index: 15,
    kind: 'finish',
    x: 154,
    y: 120,
    pawnAnchor: { dx: 34, dy: 28 },
    label: 'Đích – Tổ ong',
  },
] as const;

export function getBoardCell(index: number): BeeBoardCell {
  const safe = Math.min(FINISH_CELL_INDEX, Math.max(START_CELL_INDEX, Math.round(index)));
  return SGK_BEE_BOARD_CELLS[safe];
}

/** Gieo xúc xắc 6 mặt công bằng tuyệt đối (1 đến 6 chấm, mỗi mặt xác suất 1/6) */
export function rollStandardSixSidedDie(): number {
  return Math.floor(Math.random() * 6) + 1;
}

/**
 * Xúc xắc thông minh cho trò chơi Đưa ong về tổ:
 * - Phân bổ cân bằng các mặt 1..6 giữa hai bên, tránh lặp lại cùng kết quả liên tiếp.
 * - Mô phỏng chính xác ô May mắn (7, 11 -> bay thẳng về Tổ ong 15) và không thiên vị bên nào.
 */
export function rollSmartBeeDie(
  currentPos: number,
  side: SmartDiceSide,
  tracker?: SmartDiceTracker
): number {
  return planSmartRaceDie({
    currentPos,
    finishIndex: FINISH_CELL_INDEX,
    side,
    tracker,
    simulateMove: (fromPos, face) => {
      const rawLanding = Math.min(FINISH_CELL_INDEX, fromPos + face);
      const cell = getBoardCell(rawLanding);
      if (cell.kind === 'lucky') {
        return {
          rawLanding,
          finalLanding: FINISH_CELL_INDEX,
          hitSetback: false,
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

/** Chọn một mặt xúc xắc khác mặt hiện tại để tạo hiệu ứng lăn mượt mà */
export function pickDifferentPipFace(current: number): number {
  const candidates = [1, 2, 3, 4, 5, 6].filter((v) => v !== current);
  return candidates[Math.floor(Math.random() * candidates.length)] ?? 1;
}

/**
 * Sinh 3 phương án trả lời giờ đúng (1 đáp án đúng + 2 phương án nhiễu khác nhau trong 1..12)
 * và xáo trộn Fisher-Yates để đáp án đúng không bao giờ cố định một vị trí.
 */
export function generateClockOptions(correctHour: number): number[] {
  const normalized = ((Math.round(correctHour) - 1 + 12) % 12) + 1;
  const pool: number[] = [];
  for (let h = 1; h <= 12; h++) {
    if (h !== normalized) pool.push(h);
  }
  // Xáo trộn pool bằng Fisher-Yates
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const options = [normalized, pool[0], pool[1]];
  // Xáo trộn 3 phương án cuối cùng
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return options;
}

/**
 * Tạo chuỗi đường cong mượt mà (Catmull-Rom -> Cubic Bezier) nối chính xác 16 vị trí theo thứ tự 0 -> 15.
 */
export function buildGardenPathD(cells: readonly BeeBoardCell[]): string {
  if (cells.length < 2) return '';
  const pts = cells.map((c) => ({ x: c.x, y: c.y }));
  let d = `M ${pts[0].x} ${pts[0].y}`;
  const tension = 0.22;

  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) * tension;
    const cp1y = p1.y + (p2.y - p0.y) * tension;
    const cp2x = p2.x - (p3.x - p1.x) * tension;
    const cp2y = p2.y - (p3.y - p1.y) * tension;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x} ${p2.y}`;
  }
  return d;
}

/**
 * Kiểm tra toàn vẹn dữ liệu bàn chơi theo SGK trước khi chơi:
 * - Đủ 16 vị trí (0..15)
 * - 1 ô Xuất phát (0), 1 ô Đích (15), 2 ô May mắn (7, 11), 12 ô đồng hồ
 * - 12 đồng hồ chứa đầy đủ và duy nhất các giờ từ 1 đến 12
 */
export function validateBeeBoardIntegrity(): boolean {
  if (SGK_BEE_BOARD_CELLS.length !== TOTAL_BOARD_CELLS) return false;
  const ids = new Set<string>();
  const hours = new Set<number>();
  let starts = 0;
  let finishes = 0;
  let luckies = 0;

  for (let i = 0; i < SGK_BEE_BOARD_CELLS.length; i++) {
    const cell = SGK_BEE_BOARD_CELLS[i];
    if (cell.index !== i) return false;
    if (ids.has(cell.id)) return false;
    ids.add(cell.id);

    if (cell.kind === 'start') starts += 1;
    else if (cell.kind === 'finish') finishes += 1;
    else if (cell.kind === 'lucky') luckies += 1;
    else if (cell.kind === 'clock') {
      if (typeof cell.hour !== 'number' || !Number.isInteger(cell.hour) || cell.hour < 1 || cell.hour > 12) {
        return false;
      }
      hours.add(cell.hour);
    }
  }

  return starts === 1 && finishes === 1 && luckies === 2 && hours.size === 12;
}
