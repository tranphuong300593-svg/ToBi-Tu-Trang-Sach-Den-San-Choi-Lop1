export type CardGroup = 'pink' | 'blue';

export interface SiblingCard {
  /** Mã duy nhất cố định của từng tấm thẻ trong ván */
  id: string;
  /** Nhóm thẻ: pink = phép cộng màu hồng; blue = kết quả màu xanh dương */
  group: CardGroup;
  /** Nội dung hiển thị trên mặt trước (ví dụ "4 + 3" hoặc "7") */
  label: string;
  /** Giá trị toán học (1..10) dùng để so khớp cặp thẻ anh em */
  value: number;
  /** Vị trí cố định 0..9 trong lưới 2×5 của nhóm sau khi xáo trộn đầu ván */
  slotIndex: number;
  /** Đã được thu về hộp thẻ hay chưa (nếu true vẫn giữ nguyên ô trống trên lưới) */
  collected: boolean;
}

export interface CollectedPair {
  id: string;
  expressionLabel: string;
  resultLabel: string;
  value: number;
  /** Phương trình hoàn chỉnh để củng cố, ví dụ "4 + 3 = 7" */
  equation: string;
}

export type CapTheMode = 'vs_tobi' | 'two_teams';

/** left = Bé / Đội Gà Con; right = TOBI / Đội Thỏ Trắng */
export type CapTheSide = 'left' | 'right';

export type CapThePhase =
  | 'selecting'
  | 'tobi_thinking'
  | 'checking_match'
  | 'collecting'
  | 'checking_mismatch'
  | 'finished';
