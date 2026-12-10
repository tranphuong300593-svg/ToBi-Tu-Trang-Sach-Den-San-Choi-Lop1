import type { DifficultyLevel } from '../../types/game';

export type TriangleOrientation = 'up' | 'down';

export type TriangleCellType = 'number' | 'egg';

export type NhatTrungMode = 'vs_tobi' | 'two_teams';

export type TurnOwner = 'left' | 'right';

export type EggGamePhase =
  | 'waiting_roll'
  | 'rolling'
  | 'holding_result'
  | 'waiting_pick'
  | 'checking'
  | 'flying_egg'
  | 'no_match'
  | 'switching_turn'
  | 'tobi_thinking'
  | 'finished';

export interface Vertex2D {
  /** Tọa độ lưới nguyên (u, v) dùng để kiểm tra chính xác 2 đỉnh chung cạnh */
  u: number;
  v: number;
  /** Tọa độ SVG thực tế */
  x: number;
  y: number;
}

export interface TriangleCell {
  /** Mã định danh duy nhất (ví dụ: r0c2) */
  id: string;
  /** Chỉ số hàng (0 -> 7) */
  row: number;
  /** Vị trí trong hàng (0 -> 9) */
  col: number;
  /** Hướng tam giác: lên (up) hoặc xuống (down) */
  orientation: TriangleOrientation;
  /** 3 đỉnh tam giác (cả tọa độ lưới và tọa độ SVG) */
  vertices: [Vertex2D, Vertex2D, Vertex2D];
  /** Tâm trọng tâm tam giác để đặt số hoặc quả trứng */
  center: { x: number; y: number };
  /** Loại ô: ô số hoặc ô trứng */
  type: TriangleCellType;
  /** Giá trị số nếu là ô số */
  value: number | null;
  /** Danh sách mã định danh các ô chung cạnh (xác định bằng đúng 2 đỉnh chung) */
  adjacentIds: string[];
  /** Trạng thái đã nhặt hay chưa nếu là ô trứng */
  picked: boolean;
  /** Kiểu họa tiết trang trí trứng (độc lập hoàn toàn với đáp án số) */
  eggPatternIndex?: number;
}

export interface EggBoardData {
  level: DifficultyLevel;
  rows: number;
  cols: number;
  viewBoxWidth: number;
  viewBoxHeight: number;
  cells: TriangleCell[];
  cellMap: Record<string, TriangleCell>;
  eggIds: string[];
}

export interface BoardValidationResult {
  valid: boolean;
  errors: string[];
  eggCount: number;
}
