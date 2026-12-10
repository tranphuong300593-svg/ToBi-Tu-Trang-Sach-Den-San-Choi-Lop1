export type BoardCellKind = 'start' | 'finish' | 'numbers';

export interface BoardCell {
  /** Chỉ số nội bộ theo đường zích zắc: 0 = XUẤT PHÁT (Hàng 6, Cột 5), 29 = ĐÍCH (Hàng 1, Cột 5) */
  index: number;
  /** Hàng theo quy ước SGK: 1 = hàng trên cùng, 6 = hàng dưới cùng */
  row: 1 | 2 | 3 | 4 | 5 | 6;
  /** Cột theo quy ước SGK: 1 = ngoài cùng bên trái, 5 = ngoài cùng bên phải */
  col: 1 | 2 | 3 | 4 | 5;
  kind: BoardCellKind;
  /** Giữ nguyên chính xác thứ tự hai số [trái, phải] trong SGK (Mức Cơ bản) */
  pair?: readonly [number, number];
}

export interface MathExpressionItem {
  left: number;
  op: '+' | '-';
  right: number;
  /** Hiển thị rõ ràng trên thẻ câu hỏi, ví dụ "4 + 5", "10 − 2" */
  display: string;
  /** Hiển thị gọn rõ trong từng ô của bàn chơi SVG */
  compactDisplay: string;
  /** Kết quả tính toán trong mã nguồn (0..10), không hiển thị trước trên bàn chơi */
  result: number;
}

export interface AdvancedBoardCell {
  index: number;
  row: 1 | 2 | 3 | 4 | 5 | 6;
  col: 1 | 2 | 3 | 4 | 5;
  kind: BoardCellKind;
  /** Hai phép tính cộng/trừ phạm vi 10 có kết quả khớp chính xác cặp số mức Cơ bản */
  expressions?: readonly [MathExpressionItem, MathExpressionItem];
}

export interface SpecialLink {
  id: 'ladder-1' | 'ladder-2' | 'slide-1' | 'slide-2';
  type: 'ladder' | 'slide';
  fromIndex: number;
  toIndex: number;
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
}

export type CtctMode = 'vs_tobi' | 'two_teams';

/** blue = Bé / Đội Gà Con; orange = TOBI / Đội Thỏ Trắng */
export type PlayerSide = 'blue' | 'orange';

export type CtctPhase =
  | 'waiting_roll'
  | 'rolling'
  | 'holding_result'
  | 'moving'
  | 'waiting_answer'
  | 'tobi_answering'
  | 'climbing'
  | 'sliding'
  | 'switching_turn'
  | 'finished';

export interface Point2D {
  x: number;
  y: number;
}
