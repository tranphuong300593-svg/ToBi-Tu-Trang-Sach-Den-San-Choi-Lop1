import { generateClockOptions } from './beeBoardData';
import type { ClockQuestionState } from './types';

export interface AdvancedClockScenario {
  hour: number;
  /** Biểu tượng nhỏ minh họa hoạt động (không che khuất đồng hồ) */
  activityEmoji: string;
  /** Dạng 1: Quan sát đồng hồ và xác định thời gian thực hiện hoạt động */
  readClockPrompts: readonly string[];
  /** Dạng 2: Đọc tình huống và chọn mặt đồng hồ SVG phù hợp (tư duy ngược) */
  chooseClockPrompts: readonly string[];
}

/**
 * Ngân hàng câu hỏi MỨC NÂNG CAO – BÉ CHINH PHỤC (Toán 1 – Tập hai, Kết nối tri thức):
 * - Gắn chặt với 12 giờ đúng (1 giờ -> 12 giờ) trong sinh hoạt, học tập, vui chơi của học sinh lớp 1.
 * - Không yêu cầu tính khoảng thời gian, không dùng giờ lẻ/phút, không dùng hệ 24 giờ.
 * - Mỗi giờ có nhiều tình huống phong phú để thay đổi linh hoạt giữa các ván chơi.
 */
export const ADVANCED_CLOCK_SCENARIOS: Readonly<Record<number, AdvancedClockScenario>> = {
  1: {
    hour: 1,
    activityEmoji: '📖',
    readClockPrompts: [
      'Buổi chiều, bạn Hoa bắt đầu đọc truyện khi đồng hồ chỉ như hình. Bạn Hoa đọc truyện lúc mấy giờ?',
      'Buổi chiều, bạn Nam thu dọn đồ dùng học tập khi đồng hồ chỉ như hình. Bạn Nam dọn đồ lúc mấy giờ?',
    ],
    chooseClockPrompts: [
      'Buổi chiều, bạn Hoa bắt đầu đọc truyện lúc 1 giờ. Bé hãy chọn đồng hồ chỉ thời gian đó.',
      'Bạn Nam bắt đầu sắp xếp góc học tập lúc 1 giờ chiều. Đồng hồ nào chỉ đúng thời gian đó?',
    ],
  },
  2: {
    hour: 2,
    activityEmoji: '✏️',
    readClockPrompts: [
      'Buổi chiều, bạn An bắt đầu học bài khi đồng hồ chỉ như hình. Bạn An học bài lúc mấy giờ?',
      'Buổi chiều, lớp của bạn Mai bắt đầu tiết học mới khi đồng hồ chỉ như hình. Tiết học bắt đầu lúc mấy giờ?',
    ],
    chooseClockPrompts: [
      'Buổi chiều, bạn An bắt đầu học bài lúc 2 giờ. Bé hãy chọn đồng hồ chỉ thời gian bạn An học bài.',
      'Bạn Mai bắt đầu tiết học buổi chiều lúc 2 giờ. Đồng hồ nào chỉ đúng thời gian đó?',
    ],
  },
  3: {
    hour: 3,
    activityEmoji: '🎨',
    readClockPrompts: [
      'Buổi chiều, các bạn bắt đầu sinh hoạt câu lạc bộ khi đồng hồ chỉ như hình. Các bạn sinh hoạt lúc mấy giờ?',
      'Buổi chiều, bạn Lan tập hát cùng cả lớp khi đồng hồ chỉ như hình. Bạn Lan tập hát lúc mấy giờ?',
    ],
    chooseClockPrompts: [
      'Buổi chiều, các bạn sinh hoạt câu lạc bộ lúc 3 giờ. Bé hãy chọn đồng hồ chỉ đúng thời gian đó.',
      'Bạn Lan bắt đầu giờ tập hát lúc 3 giờ chiều. Đồng hồ nào chỉ đúng thời gian bạn Lan tập hát?',
    ],
  },
  4: {
    hour: 4,
    activityEmoji: '🌱',
    readClockPrompts: [
      'Buổi chiều, bạn Mai bắt đầu tưới cây khi đồng hồ chỉ như hình. Bạn Mai tưới cây lúc mấy giờ?',
      'Buổi chiều, bạn Minh cùng bố mẹ tan học về nhà khi đồng hồ chỉ như hình. Bạn Minh về nhà lúc mấy giờ?',
    ],
    chooseClockPrompts: [
      'Bạn Mai tưới cây lúc 4 giờ chiều. Đồng hồ nào chỉ đúng thời gian đó?',
      'Bạn Minh tan học về nhà lúc 4 giờ chiều. Bé hãy chọn đồng hồ chỉ đúng thời gian đó.',
    ],
  },
  5: {
    hour: 5,
    activityEmoji: '⚽',
    readClockPrompts: [
      'Buổi chiều, bạn Nam bắt đầu chơi đá bóng khi đồng hồ chỉ như hình. Bạn Nam chơi đá bóng lúc mấy giờ?',
      'Buổi chiều, bạn Hoa giúp mẹ nhặt rau khi đồng hồ chỉ như hình. Bạn Hoa giúp mẹ lúc mấy giờ?',
    ],
    chooseClockPrompts: [
      'Bạn Nam chơi đá bóng lúc 5 giờ chiều. Bé hãy chọn đồng hồ chỉ đúng thời gian đó.',
      'Bạn Hoa giúp mẹ chuẩn bị bữa tối lúc 5 giờ chiều. Đồng hồ nào chỉ đúng thời gian đó?',
    ],
  },
  6: {
    hour: 6,
    activityEmoji: '🌅',
    readClockPrompts: [
      'Buổi sáng, bạn An thức dậy khi đồng hồ chỉ như hình. Bạn An thức dậy lúc mấy giờ?',
      'Buổi sáng, bạn Lan tập thể dục khi đồng hồ chỉ như hình. Bạn Lan tập thể dục lúc mấy giờ?',
    ],
    chooseClockPrompts: [
      'Bạn An thức dậy lúc 6 giờ sáng. Bé hãy chọn đồng hồ chỉ thời gian bạn An thức dậy.',
      'Bạn Lan tập thể dục buổi sáng lúc 6 giờ. Đồng hồ nào chỉ đúng thời gian đó?',
    ],
  },
  7: {
    hour: 7,
    activityEmoji: '🎒',
    readClockPrompts: [
      'Bạn Mai đến trường vào thời điểm đồng hồ chỉ như hình. Bạn Mai đến trường lúc mấy giờ?',
      'Buổi sáng, bạn Minh ăn sáng xong và ra khỏi nhà khi đồng hồ chỉ như hình. Bạn Minh đi học lúc mấy giờ?',
    ],
    chooseClockPrompts: [
      'Bạn Mai đến trường lúc 7 giờ sáng. Bé hãy chọn đồng hồ chỉ thời gian bạn Mai đến trường.',
      'Bạn Minh xuất phát đi học lúc 7 giờ sáng. Đồng hồ nào chỉ đúng thời gian đó?',
    ],
  },
  8: {
    hour: 8,
    activityEmoji: '📚',
    readClockPrompts: [
      'Tiết học của các bạn bắt đầu khi đồng hồ chỉ như hình. Tiết học bắt đầu lúc mấy giờ?',
      'Buổi sáng, cô giáo bắt đầu dạy bài Toán mới khi đồng hồ chỉ như hình. Bài học bắt đầu lúc mấy giờ?',
    ],
    chooseClockPrompts: [
      'Tiết học của các bạn bắt đầu lúc 8 giờ sáng. Bé hãy chọn đồng hồ chỉ đúng thời gian đó.',
      'Cô giáo bắt đầu giờ học Toán lúc 8 giờ sáng. Đồng hồ nào chỉ đúng thời gian đó?',
    ],
  },
  9: {
    hour: 9,
    activityEmoji: '📘',
    readClockPrompts: [
      'Các bạn bắt đầu đọc sách khi đồng hồ chỉ như hình. Các bạn đọc sách lúc mấy giờ?',
      'Buổi sáng, lớp 1A ra sân tập thể dục giữa giờ khi đồng hồ chỉ như hình. Các bạn tập lúc mấy giờ?',
    ],
    chooseClockPrompts: [
      'Các bạn bắt đầu giờ đọc sách lúc 9 giờ sáng. Bé hãy chọn đồng hồ chỉ đúng thời gian đó.',
      'Lớp 1A tập thể dục giữa giờ lúc 9 giờ sáng. Đồng hồ nào chỉ đúng thời gian đó?',
    ],
  },
  10: {
    hour: 10,
    activityEmoji: '🖍️',
    readClockPrompts: [
      'Bạn Nam bắt đầu vẽ tranh khi đồng hồ chỉ như hình. Bạn Nam vẽ tranh lúc mấy giờ?',
      'Buổi sáng, bạn Hoa tham gia giờ thủ công cắt dán khi đồng hồ chỉ như hình. Giờ thủ công bắt đầu lúc mấy giờ?',
    ],
    chooseClockPrompts: [
      'Bạn Nam bắt đầu vẽ tranh lúc 10 giờ sáng. Bé hãy chọn đồng hồ chỉ đúng thời gian đó.',
      'Bạn Hoa học giờ thủ công lúc 10 giờ sáng. Đồng hồ nào chỉ đúng thời gian đó?',
    ],
  },
  11: {
    hour: 11,
    activityEmoji: '🍱',
    readClockPrompts: [
      'Bạn Lan ăn trưa khi đồng hồ chỉ như hình. Bạn Lan ăn trưa lúc mấy giờ?',
      'Các bạn học sinh bán trú bắt đầu bữa trưa khi đồng hồ chỉ như hình. Bữa trưa bắt đầu lúc mấy giờ?',
    ],
    chooseClockPrompts: [
      'Bạn Lan ăn trưa lúc 11 giờ. Bé hãy chọn đồng hồ chỉ thời gian bạn Lan ăn trưa.',
      'Các bạn nhỏ bắt đầu ăn trưa lúc 11 giờ. Đồng hồ nào chỉ đúng thời gian đó?',
    ],
  },
  12: {
    hour: 12,
    activityEmoji: '😴',
    readClockPrompts: [
      'Bạn Minh bắt đầu nghỉ trưa khi đồng hồ chỉ như hình. Bạn Minh nghỉ trưa lúc mấy giờ?',
      'Buổi trưa, cả lớp của bạn An bắt đầu giờ ngủ trưa khi đồng hồ chỉ như hình. Giờ ngủ trưa bắt đầu lúc mấy giờ?',
    ],
    chooseClockPrompts: [
      'Bạn Minh bắt đầu nghỉ trưa lúc 12 giờ. Bé hãy chọn đồng hồ chỉ thời gian bạn Minh nghỉ trưa.',
      'Cả lớp của bạn An bắt đầu ngủ trưa lúc 12 giờ. Đồng hồ nào chỉ đúng thời gian đó?',
    ],
  },
};

/**
 * Sinh 3 phương án đồng hồ gần gũi nhưng khác nhau hoàn toàn cho Dạng 2 (ví dụ giờ kề ±1 hoặc ngẫu nhiên trong 1..12)
 * và xáo trộn Fisher-Yates để đáp án đúng không bao giờ cố định một vị trí.
 */
function generateSmartClockChoices(correctHour: number, preferAdjacent: boolean): number[] {
  if (!preferAdjacent) {
    return generateClockOptions(correctHour);
  }
  const normalized = ((Math.round(correctHour) - 1 + 12) % 12) + 1;
  const prevHour = normalized === 1 ? 12 : normalized - 1;
  const nextHour = normalized === 12 ? 1 : normalized + 1;
  const options = [prevHour, normalized, nextHour];
  // Xáo trộn Fisher-Yates
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return options;
}

/**
 * Tạo câu hỏi nâng cao đồng bộ tuyệt đối với giờ của ô đồng hồ chú ong vừa dừng lại.
 * - Tự động xen kẽ giữa Dạng 1 (xem đồng hồ -> chọn giờ) và Dạng 2 (đọc tình huống -> chọn mặt đồng hồ SVG).
 * - Thay đổi tình huống giữa các ván chơi theo variantSeed để tạo sự tươi mới.
 */
export function buildAdvancedClockQuestion(params: {
  cellIndex: number;
  cellId: string;
  hour: number;
  questionOrdinal: number;
  variantSeed: number;
}): ClockQuestionState {
  const normalizedHour = ((Math.round(params.hour) - 1 + 12) % 12) + 1;
  const scenario = ADVANCED_CLOCK_SCENARIOS[normalizedHour] ?? ADVANCED_CLOCK_SCENARIOS[6];

  // Xen kẽ chính xác hai dạng câu hỏi: chẵn -> Dạng 1, lẻ -> Dạng 2
  const kind =
    params.questionOrdinal % 2 === 0 ? 'read_clock_situation' : 'choose_matching_clock';

  const prompts =
    kind === 'read_clock_situation' ? scenario.readClockPrompts : scenario.chooseClockPrompts;
  const promptIdx = Math.abs(params.variantSeed + params.questionOrdinal) % prompts.length;
  const prompt = prompts[promptIdx] ?? prompts[0];

  // Dạng 2 thỉnh thoảng chọn giờ lân cận (ví dụ 5h-6h-7h hoặc 3h-4h-5h) để rèn quan sát kim giờ tinh hơn
  const preferAdjacent = kind === 'choose_matching_clock' && (params.questionOrdinal % 4 === 1);
  const options = generateSmartClockChoices(normalizedHour, preferAdjacent);

  return {
    kind,
    cellIndex: params.cellIndex,
    cellId: params.cellId,
    correctHour: normalizedHour,
    prompt,
    activityEmoji: scenario.activityEmoji,
    options,
    wrongAttempts: 0,
    lastWrongHour: null,
    solved: false,
    selectedHour: null,
  };
}

/** Kiểm tra toàn vẹn dữ liệu câu hỏi nâng cao cho đủ 12 giờ (1..12) */
export function validateAdvancedClockScenariosIntegrity(): boolean {
  for (let h = 1; h <= 12; h++) {
    const s = ADVANCED_CLOCK_SCENARIOS[h];
    if (!s || s.hour !== h) return false;
    if (!s.readClockPrompts.length || !s.chooseClockPrompts.length) return false;
  }
  return true;
}
