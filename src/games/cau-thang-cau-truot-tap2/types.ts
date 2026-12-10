export type Tap2BoardCellKind = 'start' | 'finish' | 'numbers';

export interface Tap2BoardCell {
  /** Chỉ số nội bộ theo đường zích zắc: 0 = XUẤT PHÁT (Hàng 6, Cột 5), 29 = ĐÍCH (Hàng 1, Cột 5) */
  index: number;
  /** Hàng theo quy ước SGK: 1 = hàng trên cùng, 6 = hàng dưới cùng */
  row: 1 | 2 | 3 | 4 | 5 | 6;
  /** Cột theo quy ước SGK: 1 = ngoài cùng bên trái, 5 = ngoài cùng bên phải */
  col: 1 | 2 | 3 | 4 | 5;
  kind: Tap2BoardCellKind;
  /** Giữ chính xác vị trí chéo SGK: [số ở góc dưới trái, số ở góc trên phải] */
  pair?: readonly [number, number];
}

export interface Tap2MathExpressionItem {
  left: number;
  op: '+' | '-';
  right: number;
  /** Nội dung hiển thị rõ ràng, ví dụ "50 + 3", "19 − 2" */
  display: string;
  /** Giá trị kết quả tính toán bằng số trong mã nguồn (0..100), không hiển thị trước trên bàn chơi */
  result: number;
}

export interface Tap2AdvancedBoardCell {
  index: number;
  row: 1 | 2 | 3 | 4 | 5 | 6;
  col: 1 | 2 | 3 | 4 | 5;
  kind: Tap2BoardCellKind;
  /** Hai phép tính cộng/trừ không nhớ phạm vi 100 có kết quả khớp với cặp số mức Cơ bản */
  expressions?: readonly [Tap2MathExpressionItem, Tap2MathExpressionItem];
}

export type Tap2SpecialLinkId =
  | 'ladder-1'
  | 'ladder-2'
  | 'ladder-3'
  | 'slide-1'
  | 'slide-2';

export interface Tap2SpecialLink {
  id: Tap2SpecialLinkId;
  type: 'ladder' | 'slide';
  fromIndex: number;
  toIndex: number;
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
}

export type Tap2PlayMode = 'vs_tobi' | 'two_teams';

/** left = Bé / Đội Gà Con (Quân đỏ cam); right = TOBI / Đội Thỏ Trắng (Quân xanh dương) */
export type Tap2PlayerSide = 'left' | 'right';

export type Tap2DiceMotion = 'idle' | 'rolling' | 'decelerating' | 'holding';

export type Tap2GamePhase =
  | 'waiting_roll'
  | 'rolling'
  | 'holding_result'
  | 'moving'
  | 'waiting_answer'
  | 'tobi_answering'
  | 'showing_comparison'
  | 'climbing'
  | 'sliding'
  | 'switching_turn'
  | 'finished';

export interface Point2D {
  x: number;
  y: number;
}
