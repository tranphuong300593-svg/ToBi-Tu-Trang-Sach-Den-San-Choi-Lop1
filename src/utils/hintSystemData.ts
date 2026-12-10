import type { DifficultyLevel } from '../types/game';
import type { HintEscalationLevel } from './learningFeedback';

export type HintVisualAid =
  | {
      kind: 'dot_add';
      a: number;
      b: number;
      caption: string;
    }
  | {
      kind: 'dot_subtract';
      total: number;
      take: number;
      caption: string;
    }
  | {
      kind: 'number_line';
      max: 10 | 20;
      start: number;
      steps: number;
      direction: 'forward' | 'backward';
      caption: string;
    }
  | {
      kind: 'tens_units';
      tens: number;
      units: number;
      displayTarget: number;
      mode: 'read_2digit' | 'place_value';
      caption: string;
    }
  | {
      kind: 'split_combine';
      leftLabel: string;
      rightLabel: string;
      totalLabel: string;
      caption: string;
    }
  | {
      kind: 'compare_cards';
      leftLabel: string;
      rightLabel: string;
      rule: 'larger' | 'smaller';
      caption: string;
    }
  | {
      kind: 'clock_guide';
      mode: 'read' | 'situation';
      caption: string;
    };

export interface HintContext {
  gameId: string;
  level: DifficultyLevel;
  /** Xúc xắc 1 viên (game 1 cơ bản, game 5, game 10, game 11) */
  dieValue?: number;
  /** Hai viên xúc xắc (game 1 nâng cao, game 4) */
  dicePair?: [number, number];
  /** Biểu thức đang hiển thị ở câu hỏi/ô bàn cờ (game 6, game 7 nâng cao, game 10...) */
  expressionText?: string;
  /** Cặp số so sánh (game 2 cơ bản, game 9 cơ bản) */
  compareNumbers?: [number, number];
  /** Cặp phép tính so sánh (game 2 nâng cao, game 9 nâng cao) */
  compareExpressions?: [string, string];
  /** Số mục tiêu 2 chữ số (game 7 cơ bản, game 8 cơ bản/nâng cao) */
  targetNumber?: number;
  /** Số bị trừ hiện tại ở Game 10 (Cơ bản: 49; Nâng cao: 59|69|79|89|99) */
  minuend?: number;
  /** Trạng thái Game 3 ghép thẻ anh em */
  memoryFlippedText?: string;
  /** Trạng thái Game 12 đồng hồ */
  clockKind?: 'basic_read' | 'read_clock_situation' | 'choose_matching_clock';
}

export interface MathHintPayload {
  level1Encouragement: string;
  level2Hint: string;
  level3Title: string;
  level3Steps: string[];
  visualAid: HintVisualAid | null;
}

function parseSimpleExpr(expr?: string): { a: number; op: '+' | '-'; b: number } | null {
  if (!expr) return null;
  const normalized = expr.replace(/−/g, '-').replace(/\s+/g, '');
  const match = normalized.match(/^(\d+)([+-])(\d+)$/);
  if (!match) return null;
  return {
    a: Number(match[1]),
    op: match[2] as '+' | '-',
    b: Number(match[3]),
  };
}

function makeExprVisual(expr?: string): HintVisualAid | null {
  const parsed = parseSimpleExpr(expr);
  if (!parsed) return null;
  const { a, op, b } = parsed;

  if (op === '+' && a <= 10 && b <= 10 && a + b <= 18) {
    return {
      kind: 'dot_add',
      a,
      b,
      caption: `Đếm gộp ${a} chấm xanh và ${b} chấm vàng để tìm tổng nhé!`,
    };
  }
  if (op === '-' && a <= 18) {
    return {
      kind: 'dot_subtract',
      total: a,
      take: b,
      caption: `Có ${a} chấm, bớt đi ${b} chấm mờ rồi đếm số chấm còn lại nhé!`,
    };
  }
  if (a <= 20 && b <= 10) {
    return {
      kind: 'number_line',
      max: 20,
      start: a,
      steps: b,
      direction: op === '+' ? 'forward' : 'backward',
      caption:
        op === '+'
          ? `Bắt đầu từ ${a}, đếm thêm ${b} bước về bên phải nhé!`
          : `Bắt đầu từ ${a}, đếm lùi ${b} bước về bên trái nhé!`,
    };
  }
  return {
    kind: 'split_combine',
    leftLabel: String(a),
    rightLabel: `${op === '+' ? '+' : '−'} ${b}`,
    totalLabel: '?',
    caption:
      'Với số có hai chữ số, bé tính hàng đơn vị trước rồi giữ nguyên hoặc tính tiếp hàng chục nhé!',
  };
}

/**
 * Tạo gợi ý Toán lớp 1 bám sát dữ liệu thật của câu hiện tại ở tất cả 12 trò chơi.
 * Tuyệt đối KHÔNG tính sẵn, KHÔNG tiết lộ đáp án đúng trong nội dung text hoặc hình minh họa.
 */
export function buildMathHintPayload(
  ctx: HintContext,
  escalationLevel: HintEscalationLevel
): MathHintPayload {
  const { gameId, level } = ctx;
  const baseLevel1 =
    escalationLevel >= 1 ? 'Bạn thử lại nhé!' : 'Cùng suy nghĩ từng bước với TOBI nhé!';

  switch (gameId) {
    // =========================================================================
    // 1. NHẶT TRỨNG (SGK Toán 1 – Tập 1)
    // =========================================================================
    case 'tap1-nhat-trung': {
      if (level === 'basic') {
        const d = ctx.dieValue ?? 1;
        return {
          level1Encouragement: baseLevel1,
          level2Hint: `Hãy đếm số chấm trên mặt xúc xắc (${d} chấm), rồi tìm quả trứng có 3 hình tam giác đều ghi số ${d} nhé!`,
          level3Title: 'Cách tìm quả trứng đúng (Mức Cơ bản)',
          level3Steps: [
            `Bước 1: Đếm kĩ số chấm trên viên xúc xắc: ${d} chấm tròn.`,
            'Bước 2: Nhìn vào 3 tam giác xung quanh mỗi quả trứng — cả 3 tam giác phải giống nhau.',
            `Bước 3: Chọn quả trứng có cả 3 tam giác đều mang số ${d}.`,
          ],
          visualAid: {
            kind: 'dot_add',
            a: d,
            b: 0,
            caption: `Đếm lại đủ ${d} chấm tròn và đối chiếu với số trên 3 tam giác của quả trứng nhé!`,
          },
        };
      }
      const [d1, d2] = ctx.dicePair ?? [1, 1];
      return {
        level1Encouragement: baseLevel1,
        level2Hint: `Hãy đếm gộp số chấm của cả hai viên xúc xắc (${d1} chấm và ${d2} chấm) để tìm số của quả trứng nhé!`,
        level3Title: 'Cách đếm gộp 2 xúc xắc (Mức Nâng cao)',
        level3Steps: [
          `Bước 1: Giữ số chấm của xúc xắc thứ nhất là ${d1}.`,
          `Bước 2: Đếm tiếp thêm ${d2} chấm của xúc xắc thứ hai.`,
          'Bước 3: Tìm quả trứng có 3 tam giác ghi đúng tổng vừa đếm được.',
        ],
        visualAid: {
          kind: 'dot_add',
          a: d1,
          b: d2,
          caption: `Đếm gộp ${d1} chấm xanh và ${d2} chấm vàng để tìm số trên quả trứng nhé!`,
        },
      };
    }

    // =========================================================================
    // 2. CẦU THANG – CẦU TRƯỢT (Tập 1: chọn SỐ LỚN HƠN / PHÉP TÍNH LỚN HƠN)
    // =========================================================================
    case 'tap1-cau-thang-cau-truot': {
      if (level === 'basic') {
        const [n1, n2] = ctx.compareNumbers ?? [0, 0];
        return {
          level1Encouragement: baseLevel1,
          level2Hint: `Hãy so sánh ${n1} và ${n2}: đếm từ 0 trở lên, số nào đứng sau thì số đó LỚN HƠN nhé!`,
          level3Title: 'Cách so sánh chọn SỐ LỚN HƠN',
          level3Steps: [
            `Bước 1: Nhìn hai số ${n1} và ${n2}.`,
            'Bước 2: Đếm nhẩm theo thứ tự 0, 1, 2, ..., 10. Số đứng ở sau là số lớn hơn.',
            'Bước 3: Chọn tấm thẻ ghi số lớn hơn nhé!',
          ],
          visualAid: {
            kind: 'compare_cards',
            leftLabel: String(n1),
            rightLabel: String(n2),
            rule: 'larger',
            caption: `Quan sát ${n1} và ${n2} trên dãy số để tìm số LỚN HƠN nhé!`,
          },
        };
      }
      const [e1, e2] = ctx.compareExpressions ?? ['?', '?'];
      return {
        level1Encouragement: baseLevel1,
        level2Hint: `Hãy tính nhẩm kết quả của "${e1}" và "${e2}" trước, rồi chọn phép tính có kết quả LỚN HƠN nhé!`,
        level3Title: 'Cách chọn phép tính có kết quả LỚN HƠN',
        level3Steps: [
          `Bước 1: Tính nhẩm kết quả phép tính thứ nhất (${e1}).`,
          `Bước 2: Tính nhẩm kết quả phép tính thứ hai (${e2}).`,
          'Bước 3: So sánh hai kết quả vừa tìm được và chọn phép tính lớn hơn.',
        ],
        visualAid: {
          kind: 'compare_cards',
          leftLabel: e1,
          rightLabel: e2,
          rule: 'larger',
          caption: 'Tính từng phép tính rồi so sánh hai kết quả xem bên nào LỚN HƠN nhé!',
        },
      };
    }

    // =========================================================================
    // 3. CẶP TẤM THẺ ANH EM (Ghi nhớ – KHÔNG phạt sai kiến thức)
    // =========================================================================
    case 'tap1-cap-the-anh-em': {
      const flipped = ctx.memoryFlippedText;
      if (flipped) {
        return {
          level1Encouragement: 'Hãy ghi nhớ vị trí tấm thẻ vừa lật nhé!',
          level2Hint:
            level === 'basic'
              ? `Hãy tính nhẩm ${flipped} trước, rồi nhớ xem tấm thẻ xanh nào có số bằng kết quả đó nhé!`
              : `Hãy tính kết quả của ${flipped}, rồi tìm tấm thẻ xanh có phép tính cùng kết quả nhé!`,
          level3Title: 'Mẹo tìm Cặp tấm thẻ anh em',
          level3Steps: [
            `Bước 1: Tính nhẩm tấm thẻ vừa lật (${flipped}).`,
            'Bước 2: Nhớ lại vị trí các tấm thẻ xanh đã lật ở lượt trước.',
            'Bước 3: Nếu chưa nhớ ra, mở thử một tấm thẻ mới để ghi nhớ cho lượt sau!',
          ],
          visualAid: makeExprVisual(flipped),
        };
      }
      return {
        level1Encouragement: 'Hãy ghi nhớ vị trí những tấm thẻ vừa lật nhé!',
        level2Hint:
          level === 'basic'
            ? 'Mỗi cặp gồm 1 thẻ phép cộng màu hồng và 1 thẻ số màu xanh có kết quả bằng nhau.'
            : 'Mỗi cặp gồm 1 thẻ hồng và 1 thẻ xanh là hai phép tính có kết quả bằng nhau.',
        level3Title: 'Mẹo chơi Cặp tấm thẻ anh em',
        level3Steps: [
          'Bước 1: Lật một tấm thẻ hồng và tính nhanh kết quả của phép cộng.',
          'Bước 2: Ghi nhớ vị trí các thẻ đã mở ở những lượt trước để ghép cho chuẩn!',
        ],
        visualAid: null,
      };
    }

    // =========================================================================
    // 4. CÂU CÁ (Phép trừ B − A)
    // =========================================================================
    case 'tap1-cau-ca': {
      const [b, a] = ctx.dicePair ?? [6, 1];
      return {
        level1Encouragement: baseLevel1,
        level2Hint:
          level === 'basic'
            ? `Có ${b} chấm, bớt đi ${a} chấm thì còn mấy chấm? Hãy đếm kĩ rồi chọn chú cá có số đó nhé!`
            : `Hãy tính hiệu ${b} − ${a} trước, rồi tìm chú cá mang phép tính có kết quả đúng bằng hiệu đó nhé!`,
        level3Title: `Cách tính phép trừ ${b} − ${a}`,
        level3Steps: [
          `Bước 1: Xác định số lớn hơn là ${b}, số bớt đi là ${a}.`,
          `Bước 2: Từ ${b}, gạch bớt ${a} chấm (hoặc đếm lùi ${a} bước).`,
          level === 'basic'
            ? 'Bước 3: Đếm số chấm còn lại để chọn chú cá mang đúng số đó.'
            : 'Bước 3: Tính nhẩm các phép tính trên từng chú cá để tìm phép tính có cùng kết quả.',
        ],
        visualAid: {
          kind: 'dot_subtract',
          total: b,
          take: a,
          caption: `Có ${b} chấm, bớt đi ${a} chấm mờ. Đếm số chấm còn lại nhé!`,
        },
      };
    }

    // =========================================================================
    // 5. CHỌN TẤM THẺ NÀO?
    // =========================================================================
    case 'tap1-chon-tam-the-nao': {
      const d = ctx.dieValue ?? 1;
      if (level === 'basic') {
        return {
          level1Encouragement: baseLevel1,
          level2Hint: `Xúc xắc vừa ra số ${d}. Hãy tính nhẩm từng tấm thẻ phép tính để tìm thẻ có kết quả bằng ${d} nhé!`,
          level3Title: `Cách tìm tấm thẻ có kết quả bằng ${d}`,
          level3Steps: [
            `Bước 1: Nhớ số trên viên xúc xắc là ${d}.`,
            'Bước 2: Tính nhẩm lần lượt từng tấm thẻ trên bàn.',
            `Bước 3: Tấm thẻ nào cho kết quả đúng bằng ${d} là tấm thẻ cần chọn!`,
          ],
          visualAid: {
            kind: 'number_line',
            max: 10,
            start: d,
            steps: 0,
            direction: 'forward',
            caption: `Hãy kiểm tra phép tính nào trên thẻ có kết quả đúng bằng số ${d}!`,
          },
        };
      }
      return {
        level1Encouragement: baseLevel1,
        level2Hint: `Hãy thử đặt số ${d} vào ô trống (□) trên từng tấm thẻ xem phép tính nào đúng cả hai vế nhé!`,
        level3Title: `Cách thay số ${d} vào ô trống □`,
        level3Steps: [
          `Bước 1: Tưởng tượng số ${d} đứng thay vào chỗ ô trống □ trên tấm thẻ.`,
          'Bước 2: Thực hiện phép cộng hoặc trừ ở vế trái vừa ghép.',
          'Bước 3: Nếu kết quả khớp với số sau dấu "=" thì đó là tấm thẻ đúng!',
        ],
        visualAid: {
          kind: 'split_combine',
          leftLabel: `□ (thử ${d})`,
          rightLabel: 'số còn lại',
          totalLabel: 'kết quả sau "="',
          caption: `Thử ghép số ${d} vào ô trống □ để kiểm tra phép tính nhé!`,
        },
      };
    }

    // =========================================================================
    // 6. BẮT GÀ (Cộng trừ trong phạm vi 10)
    // =========================================================================
    case 'tap1-bat-ga': {
      const expr = ctx.expressionText ?? '1 + 1';
      return {
        level1Encouragement: baseLevel1,
        level2Hint:
          level === 'basic'
            ? `Hãy tính nhẩm phép tính "${expr}" ở ô bạn vừa dừng chân để chọn chú gà mang số đúng nhé!`
            : `Hãy tính kết quả của "${expr}", rồi chọn chú gà mang phép tính có cùng kết quả nhé!`,
        level3Title: `Cách tính phép tính ${expr}`,
        level3Steps: [
          `Bước 1: Đọc kĩ phép tính ở ô vừa đi tới: ${expr}.`,
          'Bước 2: Dùng que tính hoặc đếm thêm / đếm bớt từng bước.',
          level === 'basic'
            ? 'Bước 3: Tìm chú gà có gắn đúng con số vừa tính được.'
            : 'Bước 3: Tính nhẩm từng chú gà để chọn phép tính có cùng kết quả.',
        ],
        visualAid: makeExprVisual(expr),
      };
    }

    // =========================================================================
    // 7. ĐƯỜNG ĐẾN ĐẢO GIẤU VÀNG (Tập 2)
    // =========================================================================
    case 'tap2-duong-den-dao-giau-vang': {
      if (level === 'basic') {
        const num = ctx.targetNumber ?? 12;
        const tens = Math.floor(num / 10);
        const units = num % 10;
        return {
          level1Encouragement: baseLevel1,
          level2Hint: `Số ${num} gồm ${tens} chục và ${units} đơn vị. Hãy đọc phần chục trước rồi ghép cách đọc phần đơn vị nhé!`,
          level3Title: `Cách đọc số có hai chữ số (${num})`,
          level3Steps: [
            `Bước 1: Tách số ${num} thành ${tens} chục (hàng chục) và ${units} đơn vị (hàng đơn vị).`,
            tens === 1
              ? 'Bước 2: Số có 1 chục đọc bắt đầu bằng "mười..." (lưu ý: 15 đọc là mười lăm).'
              : 'Bước 2: Số có 2 chục trở lên đọc là "hai mươi..." (nếu hàng đơn vị là 0 thì đọc tròn chục).',
            'Bước 3: Chọn thẻ chữ đọc khớp với cấu tạo chục và đơn vị vừa tách.',
          ],
          visualAid: {
            kind: 'tens_units',
            tens,
            units,
            displayTarget: num,
            mode: 'read_2digit',
            caption: `Số ${num} gồm ${tens} bó chục và ${units} que rời!`,
          },
        };
      }
      const expr = ctx.expressionText ?? '10 + 2';
      return {
        level1Encouragement: baseLevel1,
        level2Hint: `Với phép tính "${expr}", hãy tách số có 2 chữ số thành chục và đơn vị, tính hàng đơn vị trước nhé!`,
        level3Title: `Cách tính nhẩm phép tính ${expr}`,
        level3Steps: [
          `Bước 1: Quan sát kĩ phép tính ${expr}.`,
          'Bước 2: Tính hàng đơn vị với nhau (hoặc cộng/trừ nhẩm tiếp từ số đầu tiên).',
          'Bước 3: Giữ phần chục phù hợp để ghép thành kết quả đúng.',
        ],
        visualAid: makeExprVisual(expr),
      };
    }

    // =========================================================================
    // 8. CÁNH CỤT CÂU CÁ (Tập 2)
    // =========================================================================
    case 'tap2-canh-cut-cau-ca': {
      const num = ctx.targetNumber ?? 25;
      const tens = Math.floor(num / 10);
      const units = num % 10;
      if (level === 'basic') {
        return {
          level1Encouragement: baseLevel1,
          level2Hint: `Số ${num} gồm ${tens} chục và ${units} đơn vị. Lưu ý cách đọc số 1 (mốt), 4 (tư), 5 (lăm) ở hàng đơn vị nhé!`,
          level3Title: `Cách đọc số ${num}`,
          level3Steps: [
            `Bước 1: Tách ${num} thành ${tens} chục và ${units} đơn vị.`,
            `Bước 2: Đọc phần chục trước (${tens} chục), rồi đọc phần đơn vị (${units}).`,
            'Bước 3: Nhớ quy tắc đặc biệt với hàng đơn vị 1 ("mốt"), 4 ("tư"), 5 ("lăm") khi hàng chục >= 2.',
          ],
          visualAid: {
            kind: 'tens_units',
            tens,
            units,
            displayTarget: num,
            mode: 'read_2digit',
            caption: `Đếm số bó chục (${tens}) và que đơn vị (${units}) để đọc số ${num} thật chuẩn!`,
          },
        };
      }
      return {
        level1Encouragement: baseLevel1,
        level2Hint: `Hãy tách số ${num} xem có bao nhiêu chục (hàng chục) cộng với bao nhiêu đơn vị (hàng đơn vị) nhé!`,
        level3Title: `Cách tách số ${num} theo cấu tạo thập phân`,
        level3Steps: [
          `Bước 1: Chữ số đứng trước trong số ${num} là ${tens} — cho biết số chục.`,
          `Bước 2: Chữ số đứng sau là ${units} — cho biết số đơn vị.`,
          'Bước 3: Tìm chú cá ghi đúng phép cộng (số tròn chục) + (số đơn vị) tương ứng!',
        ],
        visualAid: {
          kind: 'split_combine',
          leftLabel: `${tens} chục`,
          rightLabel: `${units} đơn vị`,
          totalLabel: String(num),
          caption: `Tách ${num} thành phần chục và phần đơn vị rồi chọn phép cộng tương ứng trên chú cá nhé!`,
        },
      };
    }

    // =========================================================================
    // 9. CẦU THANG – CẦU TRƯỢT (Tập 2: chọn SỐ BÉ HƠN / PHÉP TÍNH BÉ HƠN)
    // =========================================================================
    case 'tap2-cau-thang-cau-truot': {
      if (level === 'basic') {
        const [n1, n2] = ctx.compareNumbers ?? [12, 21];
        return {
          level1Encouragement: baseLevel1,
          level2Hint: `Lần này hãy chọn SỐ BÉ HƠN giữa ${n1} và ${n2}! So sánh chữ số hàng chục trước, nếu bằng nhau mới so sánh hàng đơn vị nhé!`,
          level3Title: 'Cách so sánh chọn SỐ BÉ HƠN',
          level3Steps: [
            `Bước 1: So sánh chữ số hàng chục của ${n1} và ${n2} — hàng chục nào nhỏ hơn thì số đó bé hơn.`,
            'Bước 2: Nếu chữ số hàng chục giống nhau, hãy so sánh tiếp chữ số hàng đơn vị.',
            'Bước 3: Chọn tấm thẻ mang SỐ BÉ HƠN nhé!',
          ],
          visualAid: {
            kind: 'compare_cards',
            leftLabel: String(n1),
            rightLabel: String(n2),
            rule: 'smaller',
            caption: `Cẩn thận kẻo nhầm! Tìm số BÉ HƠN giữa ${n1} và ${n2} nhé!`,
          },
        };
      }
      const [e1, e2] = ctx.compareExpressions ?? ['?', '?'];
      return {
        level1Encouragement: baseLevel1,
        level2Hint: `Hãy tính kết quả của "${e1}" và "${e2}", rồi chọn phép tính có kết quả BÉ HƠN nhé!`,
        level3Title: 'Cách chọn phép tính có kết quả BÉ HƠN',
        level3Steps: [
          `Bước 1: Tính nhẩm kết quả của phép tính thứ nhất (${e1}).`,
          `Bước 2: Tính nhẩm kết quả của phép tính thứ hai (${e2}).`,
          'Bước 3: So sánh hai kết quả xem bên nào BÉ HƠN để chọn nhé!',
        ],
        visualAid: {
          kind: 'compare_cards',
          leftLabel: e1,
          rightLabel: e2,
          rule: 'smaller',
          caption: 'Tính kết quả mỗi bên rồi chọn phép tính có kết quả BÉ HƠN nhé!',
        },
      };
    }

    // =========================================================================
    // 10. LẤY ĐỒ CHƠI NÀO? (Trừ nhẩm: Cơ bản 49 − X, Nâng cao dynamic 59|69|79|89|99 − X)
    // =========================================================================
    case 'tap2-lay-do-choi-nao': {
      const m = ctx.minuend ?? (level === 'basic' ? 49 : 59);
      const d = ctx.dieValue ?? 1;
      const tensDigit = Math.floor(m / 10);
      const unitsDigit = m % 10;
      return {
        level1Encouragement: baseLevel1,
        level2Hint:
          level === 'basic'
            ? `Để tính ${m} − ${d}, hãy trừ phần đơn vị (${unitsDigit} − ${d}) rồi giữ nguyên ${tensDigit} chục nhé!`
            : `Tính hiệu ${m} − ${d} trước, rồi kiểm tra phép tính trên từng món đồ chơi để tìm món có cùng kết quả nhé!`,
        level3Title: `Cách tính nhẩm ${m} − ${d}`,
        level3Steps: [
          `Bước 1: Tách số ${m} thành ${tensDigit} chục và ${unitsDigit} đơn vị.`,
          `Bước 2: Thực hiện phép trừ ở hàng đơn vị: ${unitsDigit} − ${d}.`,
          level === 'basic'
            ? `Bước 3: Ghép ${tensDigit} chục với kết quả vừa trừ để chọn đúng món đồ chơi!`
            : `Bước 3: Ghép ${tensDigit} chục với kết quả vừa trừ, rồi tìm món đồ chơi có phép tính cho ra đúng số đó!`,
        ],
        visualAid: {
          kind: 'dot_subtract',
          total: unitsDigit,
          take: d,
          caption: `Trừ hàng đơn vị trước: ${unitsDigit} chấm bớt ${d} chấm, rồi ghép thêm ${tensDigit} chục nhé!`,
        },
      };
    }

    // =========================================================================
    // 11. HÁI NẤM (Cộng trừ trong phạm vi 100 matching die [6, 12, 34, 35, 50, 67])
    // =========================================================================
    case 'tap2-hai-nam': {
      const d = ctx.dieValue ?? 6;
      const tens = Math.floor(d / 10);
      const units = d % 10;
      return {
        level1Encouragement: baseLevel1,
        level2Hint: `Xúc xắc vừa ra số ${d}. Hãy tính nhẩm từng cây nấm (hàng đơn vị trước, hàng chục sau) để tìm phép tính bằng ${d} nhé!`,
        level3Title: `Cách tìm cây nấm có kết quả bằng ${d}`,
        level3Steps: [
          `Bước 1: Nhớ số mục tiêu trên xúc xắc là ${d} (gồm ${tens} chục và ${units} đơn vị).`,
          'Bước 2: Trên mỗi cây nấm, tính hàng đơn vị trước rồi tính tiếp hàng chục.',
          `Bước 3: Cây nấm nào có kết quả đúng bằng ${d} chính là cây nấm cần hái!`,
        ],
        visualAid: {
          kind: 'split_combine',
          leftLabel: `${tens} chục`,
          rightLabel: `${units} đơn vị`,
          totalLabel: String(d),
          caption: `So sánh kết quả hàng chục và hàng đơn vị của mỗi phép tính với số ${d} nhé!`,
        },
      };
    }

    // =========================================================================
    // 12. ĐƯA ONG VỀ TỔ (Xem giờ đúng trên đồng hồ)
    // =========================================================================
    case 'tap2-dua-ong-ve-to': {
      if (ctx.clockKind === 'choose_matching_clock') {
        return {
          level1Encouragement: baseLevel1,
          level2Hint:
            'Hãy đọc kĩ giờ nhắc tới trong câu hỏi, sau đó nhìn chiếc đồng hồ có kim ngắn chỉ đúng số giờ đó và kim dài chỉ số 12 nhé!',
          level3Title: 'Cách chọn đồng hồ đúng giờ',
          level3Steps: [
            'Bước 1: Tìm con số chỉ giờ được nhắc tới trong tình huống.',
            'Bước 2: Quan sát kim ngắn (kim giờ) của từng đồng hồ xem chỉ vào số nào.',
            'Bước 3: Kiểm tra kim dài (kim phút) phải chỉ thẳng lên số 12.',
          ],
          visualAid: {
            kind: 'clock_guide',
            mode: 'situation',
            caption: 'Kim ngắn chỉ GIỜ · Kim dài chỉ số 12 là giờ ĐÚNG!',
          },
        };
      }
      return {
        level1Encouragement: baseLevel1,
        level2Hint:
          'Hãy nhìn kim ngắn (kim chỉ giờ) đang hướng vào số nào và kim dài đang chỉ số 12 nhé!',
        level3Title: 'Cách đọc giờ đúng trên đồng hồ',
        level3Steps: [
          'Bước 1: Tìm kim ngắn — đó là kim chỉ GIỜ.',
          'Bước 2: Xem kim dài có chỉ thẳng lên số 12 hay không (chỉ 12 nghĩa là giờ đúng).',
          'Bước 3: Kim ngắn chỉ số nào thì đồng hồ đang chỉ đúng bấy nhiêu giờ!',
        ],
        visualAid: {
          kind: 'clock_guide',
          mode: 'read',
          caption: 'Nhìn kim NGẮN để đọc số giờ, kim DÀI chỉ thẳng số 12!',
        },
      };
    }

    default:
      return {
        level1Encouragement: baseLevel1,
        level2Hint: 'Hãy quan sát thật kĩ câu hỏi hiện tại và tính từng bước một nhé!',
        level3Title: 'Cách làm cùng TOBI',
        level3Steps: [
          'Bước 1: Đọc kĩ yêu cầu và các con số đang hiện trên bàn chơi.',
          'Bước 2: Tính nhẩm nhẹ nhàng từng phần rồi chọn kết quả khớp nhất!',
        ],
        visualAid: null,
      };
  }
}
