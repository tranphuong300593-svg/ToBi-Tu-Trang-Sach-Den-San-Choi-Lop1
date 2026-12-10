import {
  planSmartRaceDie,
  type SmartDiceSide,
  type SmartDiceTracker,
} from '../../utils/smartDice';
import type {
  TreasureBoardCell,
  TreasureExpressionItem,
  TreasureTriangleArrow,
} from './types';

export const TREASURE_BOARD_VIEWBOX = {
  width: 940,
  height: 720,
} as const;

export const START_CELL_INDEX = 0;
export const FINISH_CELL_INDEX = 39;

/**
 * Bảng dữ liệu cách đọc chuẩn các số từ 0 đến 20 theo chương trình Toán lớp 1.
 * Đặc biệt: 15 đọc là "Mười lăm" (không đọc "mười năm").
 */
export const NUMBER_READINGS_0_TO_20: Readonly<Record<number, string>> = {
  0: 'Không',
  1: 'Một',
  2: 'Hai',
  3: 'Ba',
  4: 'Bốn',
  5: 'Năm',
  6: 'Sáu',
  7: 'Bảy',
  8: 'Tám',
  9: 'Chín',
  10: 'Mười',
  11: 'Mười một',
  12: 'Mười hai',
  13: 'Mười ba',
  14: 'Mười bốn',
  15: 'Mười lăm',
  16: 'Mười sáu',
  17: 'Mười bảy',
  18: 'Mười tám',
  19: 'Mười chín',
  20: 'Hai mươi',
};

/**
 * TÁCH RIÊNG DỮ LIỆU ĐƯỜNG ĐI KHỎI DỮ LIỆU GIÁ TRỊ SỐ:
 * 40 ô đúng 100% thứ tự, cấu trúc chữ S và vị trí tương đối theo SGK Toán 1 – Tập hai
 * (Kết nối tri thức với cuộc sống – Trò chơi: Đường đến Đảo giấu vàng).
 * Tọa độ được tối ưu tràn khung 940 x 720 để phóng to tối đa các ô tròn số (r = 31.5)
 * và chữ số đậm rõ cho học sinh lớp 1 quan sát từ xa trên tivi/máy chiếu.
 */
export const SGK_TREASURE_PATH_CELLS: readonly TreasureBoardCell[] = [
  // Chặng 1: Từ XUẤT PHÁT đi lên phải rồi vòng xuống dưới tàu cướp biển
  { id: 'cell-00-start', index: 0, kind: 'start', x: 74, y: 654, pawnAnchor: { dx: 0, dy: -56 } },
  { id: 'cell-01-n11', index: 1, kind: 'number', x: 164, y: 642, pawnAnchor: { dx: 0, dy: 42 } },
  { id: 'cell-02-n07', index: 2, kind: 'number', x: 232, y: 584, pawnAnchor: { dx: -30, dy: 34 } },
  { id: 'cell-03-n15', index: 3, kind: 'number', x: 318, y: 556, pawnAnchor: { dx: 0, dy: 42 } },
  { id: 'cell-04-n12', index: 4, kind: 'number', x: 404, y: 556, pawnAnchor: { dx: 0, dy: 42 } },
  {
    id: 'cell-05-tri1',
    index: 5,
    kind: 'triangle',
    x: 484,
    y: 572,
    pawnAnchor: { dx: 0, dy: 42 },
    arrowId: 'arrow-1',
  },
  { id: 'cell-06-n10', index: 6, kind: 'number', x: 562, y: 614, pawnAnchor: { dx: 0, dy: 42 } },
  { id: 'cell-07-n13', index: 7, kind: 'number', x: 648, y: 628, pawnAnchor: { dx: 0, dy: 42 } },
  { id: 'cell-08-n20', index: 8, kind: 'number', x: 734, y: 618, pawnAnchor: { dx: 18, dy: 40 } },
  { id: 'cell-09-n14', index: 9, kind: 'number', x: 820, y: 574, pawnAnchor: { dx: 42, dy: 16 } },
  { id: 'cell-10-n09', index: 10, kind: 'number', x: 854, y: 502, pawnAnchor: { dx: 46, dy: 0 } },
  { id: 'cell-11-n19', index: 11, kind: 'number', x: 812, y: 428, pawnAnchor: { dx: 42, dy: -16 } },
  { id: 'cell-12-n16', index: 12, kind: 'number', x: 724, y: 404, pawnAnchor: { dx: 0, dy: -42 } },
  { id: 'cell-13-n06', index: 13, kind: 'number', x: 638, y: 408, pawnAnchor: { dx: 0, dy: -42 } },

  // Chặng 2: Vòng sang trái đi dưới chú bạch tuộc hồng
  { id: 'cell-14-n11', index: 14, kind: 'number', x: 554, y: 440, pawnAnchor: { dx: 0, dy: -42 } },
  { id: 'cell-15-n19', index: 15, kind: 'number', x: 470, y: 468, pawnAnchor: { dx: 0, dy: -42 } },
  {
    id: 'cell-16-tri2',
    index: 16,
    kind: 'triangle',
    x: 390,
    y: 478,
    pawnAnchor: { dx: 0, dy: -42 },
    arrowId: 'arrow-2',
  },
  { id: 'cell-17-n15', index: 17, kind: 'number', x: 306, y: 484, pawnAnchor: { dx: 0, dy: -42 } },
  { id: 'cell-18-n08', index: 18, kind: 'number', x: 220, y: 472, pawnAnchor: { dx: -20, dy: 40 } },
  {
    id: 'cell-19-tri3',
    index: 19,
    kind: 'triangle',
    x: 144,
    y: 426,
    pawnAnchor: { dx: -46, dy: 6 },
    arrowId: 'arrow-3',
  },

  // Chặng 3: Vòng lên bên trái bạch tuộc rồi băng ngang sang phải phía dưới đảo cây dừa
  { id: 'cell-20-n18', index: 20, kind: 'number', x: 102, y: 352, pawnAnchor: { dx: -46, dy: 0 } },
  { id: 'cell-21-n11', index: 21, kind: 'number', x: 122, y: 272, pawnAnchor: { dx: -42, dy: -16 } },
  { id: 'cell-22-n01', index: 22, kind: 'number', x: 208, y: 228, pawnAnchor: { dx: 0, dy: -42 } },
  { id: 'cell-23-n07', index: 23, kind: 'number', x: 294, y: 230, pawnAnchor: { dx: 0, dy: -42 } },
  { id: 'cell-24-n03', index: 24, kind: 'number', x: 380, y: 246, pawnAnchor: { dx: 0, dy: -42 } },
  {
    id: 'cell-25-tri4',
    index: 25,
    kind: 'triangle',
    x: 460,
    y: 264,
    pawnAnchor: { dx: 0, dy: 42 },
    arrowId: 'arrow-4',
  },
  { id: 'cell-26-n18', index: 26, kind: 'number', x: 540, y: 282, pawnAnchor: { dx: 0, dy: 42 } },
  { id: 'cell-27-n10', index: 27, kind: 'number', x: 626, y: 286, pawnAnchor: { dx: 0, dy: 42 } },
  { id: 'cell-28-n20', index: 28, kind: 'number', x: 712, y: 278, pawnAnchor: { dx: 0, dy: 42 } },
  { id: 'cell-29-n12', index: 29, kind: 'number', x: 798, y: 260, pawnAnchor: { dx: 16, dy: 42 } },

  // Chặng 4: Vòng lên bên phải đảo cây dừa, đi sang trái về ĐẢO GIẤU VÀNG
  { id: 'cell-30-n04', index: 30, kind: 'number', x: 864, y: 204, pawnAnchor: { dx: 40, dy: 18 } },
  { id: 'cell-31-n15', index: 31, kind: 'number', x: 886, y: 134, pawnAnchor: { dx: 0, dy: -42 } },
  { id: 'cell-32-n19', index: 32, kind: 'number', x: 842, y: 70, pawnAnchor: { dx: 36, dy: -22 } },
  { id: 'cell-33-n16', index: 33, kind: 'number', x: 756, y: 48, pawnAnchor: { dx: 0, dy: 42 } },
  { id: 'cell-34-n13', index: 34, kind: 'number', x: 670, y: 48, pawnAnchor: { dx: 0, dy: 42 } },
  { id: 'cell-35-n10', index: 35, kind: 'number', x: 584, y: 56, pawnAnchor: { dx: 0, dy: 42 } },
  { id: 'cell-36-n17', index: 36, kind: 'number', x: 498, y: 72, pawnAnchor: { dx: 0, dy: -42 } },
  { id: 'cell-37-n14', index: 37, kind: 'number', x: 412, y: 94, pawnAnchor: { dx: 0, dy: -42 } },
  { id: 'cell-38-n20', index: 38, kind: 'number', x: 326, y: 122, pawnAnchor: { dx: 0, dy: -42 } },
  { id: 'cell-39-finish', index: 39, kind: 'finish', x: 212, y: 126, pawnAnchor: { dx: 0, dy: -56 } },
] as const;

/**
 * DỮ LIỆU GIÁ TRỊ SỐ TÁCH BIỆT THEO TỪNG ID Ô (34 ô số đúng chuẩn SGK Toán 1 – Tập hai).
 * Các ô cùng giá trị số (ví dụ 11, 15, 19, 20, 10...) đều được quản lý bằng ID riêng biệt.
 */
export const SGK_TREASURE_CELL_VALUES: Readonly<Record<string, number>> = {
  'cell-01-n11': 11,
  'cell-02-n07': 7,
  'cell-03-n15': 15,
  'cell-04-n12': 12,
  'cell-06-n10': 10,
  'cell-07-n13': 13,
  'cell-08-n20': 20,
  'cell-09-n14': 14,
  'cell-10-n09': 9,
  'cell-11-n19': 19,
  'cell-12-n16': 16,
  'cell-13-n06': 6,
  'cell-14-n11': 11,
  'cell-15-n19': 19,
  'cell-17-n15': 15,
  'cell-18-n08': 8,
  'cell-20-n18': 18,
  'cell-21-n11': 11,
  'cell-22-n01': 1,
  'cell-23-n07': 7,
  'cell-24-n03': 3,
  'cell-26-n18': 18,
  'cell-27-n10': 10,
  'cell-28-n20': 20,
  'cell-29-n12': 12,
  'cell-30-n04': 4,
  'cell-31-n15': 15,
  'cell-32-n19': 19,
  'cell-33-n16': 16,
  'cell-34-n13': 13,
  'cell-35-n10': 10,
  'cell-36-n17': 17,
  'cell-37-n14': 14,
  'cell-38-n20': 20,
};

/**
 * DỮ LIỆU PHÉP TÍNH MỨC NÂNG CAO – BÉ CHINH PHỤC (34 ô tương ứng):
 * - Phép cộng và phép trừ KHÔNG NHỚ trong phạm vi 20, phân bố xen kẽ hợp lý.
 * - Kết quả từng phép tính bằng CHÍNH XÁC giá trị số ban đầu tại ô tương ứng trong SGK.
 * - Không hiển thị kết quả trên bàn chơi; không thay đổi phép tính trong suốt ván chơi.
 */
export const SGK_TREASURE_ADVANCED_EXPRESSIONS: Readonly<Record<string, TreasureExpressionItem>> = {
  'cell-01-n11': { expression: '10 + 1', op: '+', answer: 11 },
  'cell-02-n07': { expression: '9 − 2', op: '-', answer: 7 },
  'cell-03-n15': { expression: '10 + 5', op: '+', answer: 15 },
  'cell-04-n12': { expression: '16 − 4', op: '-', answer: 12 },
  'cell-06-n10': { expression: '6 + 4', op: '+', answer: 10 },
  'cell-07-n13': { expression: '18 − 5', op: '-', answer: 13 },
  'cell-08-n20': { expression: '10 + 10', op: '+', answer: 20 },
  'cell-09-n14': { expression: '19 − 5', op: '-', answer: 14 },
  'cell-10-n09': { expression: '5 + 4', op: '+', answer: 9 },
  'cell-11-n19': { expression: '10 + 9', op: '+', answer: 19 },
  'cell-12-n16': { expression: '18 − 2', op: '-', answer: 16 },
  'cell-13-n06': { expression: '4 + 2', op: '+', answer: 6 },
  'cell-14-n11': { expression: '17 − 6', op: '-', answer: 11 },
  'cell-15-n19': { expression: '11 + 8', op: '+', answer: 19 },
  'cell-17-n15': { expression: '19 − 4', op: '-', answer: 15 },
  'cell-18-n08': { expression: '5 + 3', op: '+', answer: 8 },
  'cell-20-n18': { expression: '12 + 6', op: '+', answer: 18 },
  'cell-21-n11': { expression: '15 − 4', op: '-', answer: 11 },
  'cell-22-n01': { expression: '9 − 8', op: '-', answer: 1 },
  'cell-23-n07': { expression: '4 + 3', op: '+', answer: 7 },
  'cell-24-n03': { expression: '8 − 5', op: '-', answer: 3 },
  'cell-26-n18': { expression: '11 + 7', op: '+', answer: 18 },
  'cell-27-n10': { expression: '17 − 7', op: '-', answer: 10 },
  'cell-28-n20': { expression: '10 + 10', op: '+', answer: 20 },
  'cell-29-n12': { expression: '15 − 3', op: '-', answer: 12 },
  'cell-30-n04': { expression: '2 + 2', op: '+', answer: 4 },
  'cell-31-n15': { expression: '18 − 3', op: '-', answer: 15 },
  'cell-32-n19': { expression: '13 + 6', op: '+', answer: 19 },
  'cell-33-n16': { expression: '19 − 3', op: '-', answer: 16 },
  'cell-34-n13': { expression: '10 + 3', op: '+', answer: 13 },
  'cell-35-n10': { expression: '16 − 6', op: '-', answer: 10 },
  'cell-36-n17': { expression: '12 + 5', op: '+', answer: 17 },
  'cell-37-n14': { expression: '18 − 4', op: '-', answer: 14 },
  'cell-38-n20': { expression: '10 + 10', op: '+', answer: 20 },
};

/**
 * DỮ LIỆU 4 MŨI TÊN CỦA 4 Ô TAM GIÁC XANH CHÍNH XÁC 100% THEO HÌNH ẢNH SGK:
 * - arrow-1: Ô 5 (▲ sau số 12) -> Ô 13 (số 6, phía trên tàu cướp biển) [Đi tắt tiến lên]
 * - arrow-2: Ô 16 (▲ giữa 19 và 15) -> Ô 27 (số 10, giữa 18 và 20 phía trên bạch tuộc) [Đi tắt tiến lên]
 * - arrow-3: Ô 19 (▲ ngoài cùng bên trái bạch tuộc) -> Ô 3 (số 15, gần đầu hành trình) [Quay lại]
 * - arrow-4: Ô 25 (▲ giữa 3 và 18) -> Ô 36 (số 17, hàng trên cùng gần Đảo giấu vàng) [Đi tắt tiến lên]
 */
export const SGK_TRIANGLE_ARROWS: readonly TreasureTriangleArrow[] = [
  {
    id: 'arrow-1',
    fromCellId: 'cell-05-tri1',
    fromIndex: 5,
    toCellId: 'cell-13-n06',
    toIndex: 13,
    direction: 'forward',
    controlPoint: { x: 568, y: 512 },
  },
  {
    id: 'arrow-2',
    fromCellId: 'cell-16-tri2',
    fromIndex: 16,
    toCellId: 'cell-27-n10',
    toIndex: 27,
    direction: 'forward',
    controlPoint: { x: 468, y: 356 },
  },
  {
    id: 'arrow-3',
    fromCellId: 'cell-19-tri3',
    fromIndex: 19,
    toCellId: 'cell-03-n15',
    toIndex: 3,
    direction: 'backward',
    controlPoint: { x: 184, y: 534 },
  },
  {
    id: 'arrow-4',
    fromCellId: 'cell-25-tri4',
    fromIndex: 25,
    toCellId: 'cell-36-n17',
    toIndex: 36,
    direction: 'forward',
    controlPoint: { x: 536, y: 182 },
  },
] as const;

export function getTreasureCell(index: number): TreasureBoardCell {
  const clamped = Math.max(START_CELL_INDEX, Math.min(FINISH_CELL_INDEX, index));
  return SGK_TREASURE_PATH_CELLS[clamped];
}

export function getTreasureCellValue(cellId: string): number | null {
  return typeof SGK_TREASURE_CELL_VALUES[cellId] === 'number'
    ? SGK_TREASURE_CELL_VALUES[cellId]
    : null;
}

export function getTreasureCellExpression(cellId: string): TreasureExpressionItem | null {
  return SGK_TREASURE_ADVANCED_EXPRESSIONS[cellId] ?? null;
}

export function getTriangleArrowByFromIndex(fromIndex: number): TreasureTriangleArrow | undefined {
  return SGK_TRIANGLE_ARROWS.find((a) => a.fromIndex === fromIndex);
}

export function getNumberReading(num: number): string {
  return NUMBER_READINGS_0_TO_20[num] ?? String(num);
}

/** Gieo xúc xắc 6 mặt công bằng (1..6, mỗi mặt xác suất 1/6) */
export function rollTreasureDie(): number {
  return Math.floor(Math.random() * 6) + 1;
}

/**
 * Xúc xắc thông minh cho trò chơi Đường đến Đảo giấu vàng:
 * - Giữ nguyên kịch tính của các ô tam giác xanh (đi tắt & mũi tên lùi) một cách công bằng.
 * - Tránh lặp vô tận ở mũi tên lùi ô 19 -> 3 và chống chững tiến độ.
 */
export function rollSmartTreasureDie(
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
      const arrow =
        rawLanding < FINISH_CELL_INDEX ? getTriangleArrowByFromIndex(rawLanding) : undefined;
      if (arrow) {
        return {
          rawLanding,
          finalLanding: arrow.toIndex,
          hitSetback: arrow.direction === 'backward',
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

/** Chọn 1 mặt xúc xắc khác mặt hiện tại khi đang chạy hiệu ứng lăn */
export function pickDifferentDieFace(prevFace: number): number {
  const candidates = [1, 2, 3, 4, 5, 6].filter((n) => n !== prevFace);
  return candidates[Math.floor(Math.random() * candidates.length)] ?? 1;
}

/**
 * Sinh 3 phương án đọc số trong phạm vi 20 (gồm đúng 1 phương án đúng + 2 phương án nhiễu hợp lý)
 * và xáo trộn Fisher-Yates để đáp án đúng không cố định vị trí.
 */
export function generateNumberReadingOptions(correctNum: number): number[] {
  const distractorPool: Record<number, number[]> = {
    1: [11, 10, 7, 2],
    3: [13, 8, 4, 2],
    4: [14, 10, 6, 3],
    6: [16, 9, 8, 7],
    7: [17, 1, 9, 8],
    8: [18, 6, 3, 9],
    9: [19, 6, 7, 10],
    10: [20, 11, 12, 1],
    11: [12, 20, 10, 1],
    12: [20, 11, 13, 2],
    13: [14, 12, 3, 18],
    14: [15, 13, 4, 16],
    15: [14, 16, 5, 12],
    16: [15, 19, 6, 17],
    17: [16, 18, 7, 14],
    18: [17, 19, 8, 13],
    19: [16, 18, 9, 14],
    20: [12, 2, 10, 19],
  };

  const preferred = distractorPool[correctNum] ?? [10, 12, 15, 20];
  const validPreferred = preferred.filter((n) => n !== correctNum && n >= 0 && n <= 20);
  // Xáo trộn pool gợi ý để đa dạng phương án nhiễu giữa các lần chơi
  for (let i = validPreferred.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [validPreferred[i], validPreferred[j]] = [validPreferred[j], validPreferred[i]];
  }

  const chosen = new Set<number>([correctNum]);
  for (const cand of validPreferred) {
    if (chosen.size >= 3) break;
    chosen.add(cand);
  }
  while (chosen.size < 3) {
    const fallback = Math.floor(Math.random() * 21);
    if (fallback !== correctNum) chosen.add(fallback);
  }

  const options = Array.from(chosen);
  // Xáo trộn Fisher-Yates cho vị trí 3 nút đáp án
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return options;
}

/**
 * Sinh 3 đáp án số học trong phạm vi 20 cho Mức Nâng cao (1 kết quả đúng + 2 số nhiễu khác nhau gần kề),
 * xáo trộn Fisher-Yates để vị trí đáp án đúng thay đổi ngẫu nhiên.
 */
export function generateMentalMathOptions(correctNum: number): number[] {
  const offsets = [-2, -1, 1, 2, -3, 3];
  const candidates = offsets
    .map((d) => correctNum + d)
    .filter((n) => n !== correctNum && n >= 0 && n <= 20);

  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }

  const chosen = new Set<number>([correctNum]);
  for (const cand of candidates) {
    if (chosen.size >= 3) break;
    chosen.add(cand);
  }
  while (chosen.size < 3) {
    const fallback = Math.floor(Math.random() * 21);
    if (fallback !== correctNum) chosen.add(fallback);
  }

  const options = Array.from(chosen);
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return options;
}

/**
 * Tính đường SVG cong nối điểm đầu và điểm cuối mũi tên (rút ngắn 2 đầu để bám sát mép ngoài vòng tròn/ô phép tính).
 */
export function buildArrowPathGeometry(arrow: TreasureTriangleArrow): {
  d: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
} {
  const fromCell = getTreasureCell(arrow.fromIndex);
  const toCell = getTreasureCell(arrow.toIndex);
  const cp = arrow.controlPoint;

  const startRadius = 37;
  const endRadius = 41;

  const sdx = cp.x - fromCell.x;
  const sdy = cp.y - fromCell.y;
  const sLen = Math.hypot(sdx, sdy) || 1;
  const startX = fromCell.x + (sdx / sLen) * startRadius;
  const startY = fromCell.y + (sdy / sLen) * startRadius;

  const edx = cp.x - toCell.x;
  const edy = cp.y - toCell.y;
  const eLen = Math.hypot(edx, edy) || 1;
  const endX = toCell.x + (edx / eLen) * endRadius;
  const endY = toCell.y + (edy / eLen) * endRadius;

  return {
    d: `M ${startX.toFixed(1)} ${startY.toFixed(1)} Q ${cp.x.toFixed(1)} ${cp.y.toFixed(1)} ${endX.toFixed(1)} ${endY.toFixed(1)}`,
    startX,
    startY,
    endX,
    endY,
  };
}

/**
 * Kiểm tra toàn vẹn dữ liệu đường đi, giá trị số, 4 ô tam giác xanh, mũi tên và bảng đọc số 0..20.
 */
export function validateTreasureBoardIntegrity(): boolean {
  if (SGK_TREASURE_PATH_CELLS.length !== 40) return false;

  // Kiểm tra ID duy nhất và index liên tiếp 0..39
  const seenIds = new Set<string>();
  for (let i = 0; i < SGK_TREASURE_PATH_CELLS.length; i++) {
    const c = SGK_TREASURE_PATH_CELLS[i];
    if (c.index !== i) return false;
    if (seenIds.has(c.id)) return false;
    seenIds.add(c.id);
  }

  // Kiểm tra 6 ô đầu tiên đúng chuẩn SGK: XUẤT PHÁT -> 11 -> 7 -> 15 -> 12 -> Ô tam giác xanh
  if (SGK_TREASURE_PATH_CELLS[0].kind !== 'start') return false;
  if (SGK_TREASURE_PATH_CELLS[39].kind !== 'finish') return false;
  if (getTreasureCellValue(SGK_TREASURE_PATH_CELLS[1].id) !== 11) return false;
  if (getTreasureCellValue(SGK_TREASURE_PATH_CELLS[2].id) !== 7) return false;
  if (getTreasureCellValue(SGK_TREASURE_PATH_CELLS[3].id) !== 15) return false;
  if (getTreasureCellValue(SGK_TREASURE_PATH_CELLS[4].id) !== 12) return false;
  if (SGK_TREASURE_PATH_CELLS[5].kind !== 'triangle') return false;

  // Kiểm tra đủ 34 ô số hợp lệ trong phạm vi 0..20 và đủ 4 ô tam giác xanh
  const numberCells = SGK_TREASURE_PATH_CELLS.filter((c) => c.kind === 'number');
  const triangleCells = SGK_TREASURE_PATH_CELLS.filter((c) => c.kind === 'triangle');
  if (numberCells.length !== 34 || triangleCells.length !== 4) return false;

  for (const nc of numberCells) {
    const val = getTreasureCellValue(nc.id);
    if (val === null || val < 0 || val > 20) return false;
    if (!NUMBER_READINGS_0_TO_20[val]) return false;
  }

  // Kiểm tra đặc biệt số 15 phải đọc là "Mười lăm"
  if (NUMBER_READINGS_0_TO_20[15] !== 'Mười lăm') return false;

  // Kiểm tra 4 mũi tên không trỏ sang ô tam giác khác (chống vòng lặp vô hạn)
  if (SGK_TRIANGLE_ARROWS.length !== 4) return false;
  for (const arrow of SGK_TRIANGLE_ARROWS) {
    const fromCell = SGK_TREASURE_PATH_CELLS[arrow.fromIndex];
    const toCell = SGK_TREASURE_PATH_CELLS[arrow.toIndex];
    if (!fromCell || fromCell.id !== arrow.fromCellId || fromCell.kind !== 'triangle') return false;
    if (!toCell || toCell.id !== arrow.toCellId || toCell.kind === 'triangle') return false;
  }

  return true;
}

/**
 * Kiểm tra toàn vẹn dữ liệu 34 phép tính mức nâng cao:
 * - Đủ 34 ô phép tính khớp ID với 34 ô số.
 * - Mọi phép tính đúng kết quả toán học, không nhớ (cộng không quá 10 ở hàng đơn vị, trừ không mượn), kết quả 0..20.
 */
export function validateAdvancedExpressionsIntegrity(): boolean {
  if (!validateTreasureBoardIntegrity()) return false;

  const numberCells = SGK_TREASURE_PATH_CELLS.filter((c) => c.kind === 'number');
  if (Object.keys(SGK_TREASURE_ADVANCED_EXPRESSIONS).length !== 34) return false;

  for (const nc of numberCells) {
    const basicVal = getTreasureCellValue(nc.id);
    const exprItem = getTreasureCellExpression(nc.id);
    if (basicVal === null || !exprItem) return false;

    const normalized = exprItem.expression.replace('−', '-').trim();
    const match = /^(\d+)\s*([+-])\s*(\d+)$/.exec(normalized);
    if (!match) return false;

    const a = Number(match[1]);
    const op = match[2];
    const b = Number(match[3]);
    const computed = op === '+' ? a + b : a - b;

    if (op !== exprItem.op) return false;
    if (computed !== exprItem.answer || computed !== basicVal) return false;
    if (computed < 0 || computed > 20 || a < 0 || a > 20 || b < 0 || b > 20) return false;

    // Kiểm tra không nhớ theo chương trình Toán 1
    if (op === '+' && a >= 10 && b >= 1) {
      if ((a % 10) + (b % 10) >= 10) return false;
    }
    if (op === '-' && a >= 10 && b < 10) {
      if (a % 10 < b) return false;
    }
  }

  return true;
}
