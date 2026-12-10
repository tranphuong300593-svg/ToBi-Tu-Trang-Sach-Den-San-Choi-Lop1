export type ChonTheGameMode = 'vs_tobi' | 'two_teams';

export type ChonThePlayerSide = 'left' | 'right';

export type ChonTheGamePhase =
  | 'ready_to_roll'
  | 'rolling'
  | 'decelerating'
  | 'holding_result'
  | 'selecting'
  | 'flipping'
  | 'finished';

export type ChonTheDiceMotion = 'idle' | 'rolling' | 'decelerating' | 'holding';

export type ChonTheOperator = '+' | '-';

export type ChonTheCardColor = 'yellow' | 'blue';

export type ChonTheBlankSlot = 'left' | 'right';

export interface MagicCardSpec {
  id: string;
  slotNumber: number;
  row: 1 | 2;
  left: number;
  op: ChonTheOperator;
  right: number;
  /** Biểu thức hiển thị trên mặt trước thẻ (Cơ bản: "3 + 2"; Nâng cao: "□ + 2 = 7") */
  expression: string;
  /** Giá trị mục tiêu khớp xúc xắc (Cơ bản: kết quả phép tính; Nâng cao: số còn thiếu 1..6) */
  value: number;
  color: ChonTheCardColor;
  /** Thông tin ô trống dành riêng cho Mức Nâng cao (không ảnh hưởng Mức Cơ bản) */
  blankSlot?: ChonTheBlankSlot;
  /** Kết quả nằm sau dấu "=" ở Mức Nâng cao (chỉ dùng để hiển thị, không dùng để đối chiếu xúc xắc) */
  resultValue?: number;
  /** Phép tính hoàn chỉnh sau khi điền đúng số vào ô trống ở Mức Nâng cao */
  completedExpression?: string;
}

export interface MagicCardState {
  flipped: boolean;
  owner: ChonThePlayerSide | null;
}

export interface ChonTheOutcome {
  winner: ChonThePlayerSide;
  leftCount: number;
  rightCount: number;
}
