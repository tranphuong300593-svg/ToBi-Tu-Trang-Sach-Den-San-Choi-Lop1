/**
 * Dữ liệu tập trung THÔNG TIN HỌC TẬP cho toàn bộ 12 trò chơi Toán 1
 * ("TOBI – TỪ TRANG SÁCH ĐẾN SÂN CHƠI", Bộ sách Kết nối tri thức với cuộc sống).
 * - Mỗi trò chơi được định danh bằng `gameId` duy nhất, phân tách rõ Tập 1 và Tập 2
 *   (đặc biệt hai trò Cầu thang – Cầu trượt Tập 1 và Tập 2).
 * - Không suy đoán hoặc tự tạo số trang sách giáo khoa.
 * - Ngôn từ khoa học, chuẩn giáo dục tiểu học ("góp phần phát triển", "tạo cơ hội rèn luyện").
 */

export interface GameLearningTheme {
  label: string;
  headerBgClass: string;
  headerBorderClass: string;
  badgeClass: string;
  accentTextClass: string;
  sectionIconBgClass: string;
  buttonPrimaryClass: string;
}

export interface GameLearningInfo {
  gameId: string;
  title: string;
  volumeLabel: 'Toán 1 – Tập 1' | 'Toán 1 – Tập 2';
  sourceTextbook: string;
  keyKnowledge: string;
  learningObjectives: readonly string[];
  basicTask: string;
  advancedTask: string;
  competencies: readonly string[];
  theme: GameLearningTheme;
}

export const GENERAL_PLAY_COMPETENCY_NOTE =
  'Thông qua hoạt động chơi cùng TOBI, học sinh có cơ hội rèn luyện năng lực tự chủ và tự học. Khi tham gia hình thức hai đội chơi, học sinh có thêm cơ hội phát triển năng lực giao tiếp và hợp tác.';

export const LEARNING_INFO_BY_GAME_ID: Record<string, GameLearningInfo> = {
  // =========================================================================
  // TOÁN 1 – TẬP 1 (01 -> 06)
  // =========================================================================
  'tap1-nhat-trung': {
    gameId: 'tap1-nhat-trung',
    title: 'Nhặt trứng',
    volumeLabel: 'Toán 1 – Tập 1',
    sourceTextbook: 'Sách giáo khoa Toán 1 – Tập 1, bộ sách Kết nối tri thức với cuộc sống.',
    keyKnowledge: 'Nhận biết số, đếm số lượng và thực hiện phép cộng trong phạm vi 10.',
    learningObjectives: [
      'Rèn kĩ năng đếm và nhận biết số.',
      'Xác định mối liên hệ giữa số lượng và số tương ứng.',
      'Rèn khả năng quan sát, lựa chọn và tính nhẩm.',
    ],
    basicTask:
      'Gieo một xúc xắc, đếm số chấm và lựa chọn quả trứng phù hợp với các số xung quanh theo luật chơi.',
    advancedTask:
      'Gieo hai xúc xắc, tính tổng số chấm và lựa chọn quả trứng tương ứng với kết quả trong phạm vi 10.',
    competencies: [
      'Góp phần phát triển năng lực tư duy và lập luận toán học.',
      'Tạo cơ hội rèn luyện năng lực giải quyết vấn đề toán học.',
      'Tạo cơ hội rèn luyện năng lực tự chủ và tự học.',
    ],
    theme: {
      label: 'Vàng cam',
      headerBgClass: 'from-amber-50 via-orange-50/70 to-white',
      headerBorderClass: 'border-amber-200',
      badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
      accentTextClass: 'text-amber-800',
      sectionIconBgClass: 'bg-amber-100 text-amber-700',
      buttonPrimaryClass: 'bg-amber-500 hover:bg-amber-600 text-white',
    },
  },

  'tap1-cau-thang-cau-truot': {
    gameId: 'tap1-cau-thang-cau-truot',
    title: 'Cầu thang – Cầu trượt',
    volumeLabel: 'Toán 1 – Tập 1',
    sourceTextbook: 'Sách giáo khoa Toán 1 – Tập 1, bộ sách Kết nối tri thức với cuộc sống.',
    keyKnowledge: 'So sánh các số và kết quả phép tính trong phạm vi 10.',
    learningObjectives: [
      'Nhận biết và so sánh các số.',
      'Xác định số lớn hơn.',
      'Rèn kĩ năng tính nhẩm và so sánh kết quả phép tính.',
    ],
    basicTask:
      'Gieo xúc xắc, di chuyển quân cờ và lựa chọn số lớn hơn trong hai số tại ô dừng chân.',
    advancedTask:
      'Tính nhẩm hai phép tính trong phạm vi 10 và lựa chọn phép tính có kết quả lớn hơn.',
    competencies: [
      'Góp phần phát triển năng lực tư duy và lập luận toán học.',
      'Tạo cơ hội rèn luyện năng lực giải quyết vấn đề toán học.',
      'Tạo cơ hội rèn luyện năng lực tự chủ và tự học.',
    ],
    theme: {
      label: 'Xanh lá',
      headerBgClass: 'from-emerald-50 via-lime-50/70 to-white',
      headerBorderClass: 'border-emerald-200',
      badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
      accentTextClass: 'text-emerald-800',
      sectionIconBgClass: 'bg-emerald-100 text-emerald-700',
      buttonPrimaryClass: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    },
  },

  'tap1-cap-the-anh-em': {
    gameId: 'tap1-cap-the-anh-em',
    title: 'Cặp tấm thẻ anh em',
    volumeLabel: 'Toán 1 – Tập 1',
    sourceTextbook: 'Sách giáo khoa Toán 1 – Tập 1, bộ sách Kết nối tri thức với cuộc sống.',
    keyKnowledge: 'Phép cộng trong phạm vi 10 và mối liên hệ giữa phép tính với kết quả.',
    learningObjectives: [
      'Củng cố kĩ năng tính nhẩm.',
      'Nhận biết phép tính và kết quả tương ứng.',
      'Rèn khả năng ghi nhớ, quan sát và tìm kiếm thông tin.',
    ],
    basicTask: 'Lật hai tấm thẻ để tìm cặp gồm một phép cộng và kết quả tương ứng.',
    advancedTask: 'Tìm hai tấm thẻ mang các phép tính có cùng kết quả trong phạm vi 10.',
    competencies: [
      'Góp phần phát triển năng lực tư duy và lập luận toán học.',
      'Tạo cơ hội rèn luyện năng lực giải quyết vấn đề toán học.',
      'Tạo cơ hội rèn luyện năng lực tự chủ và tự học.',
    ],
    theme: {
      label: 'Hồng pastel',
      headerBgClass: 'from-pink-50 via-rose-50/70 to-white',
      headerBorderClass: 'border-pink-200',
      badgeClass: 'bg-pink-100 text-pink-900 border-pink-300',
      accentTextClass: 'text-pink-800',
      sectionIconBgClass: 'bg-pink-100 text-pink-700',
      buttonPrimaryClass: 'bg-pink-600 hover:bg-pink-700 text-white',
    },
  },

  'tap1-cau-ca': {
    gameId: 'tap1-cau-ca',
    title: 'Câu cá',
    volumeLabel: 'Toán 1 – Tập 1',
    sourceTextbook: 'Sách giáo khoa Toán 1 – Tập 1, bộ sách Kết nối tri thức với cuộc sống.',
    keyKnowledge: 'Phép trừ trong phạm vi 10.',
    learningObjectives: [
      'Củng cố kĩ năng thực hiện phép trừ.',
      'Rèn khả năng tính nhẩm.',
      'Nhận biết mối liên hệ giữa các phép tính có cùng kết quả.',
    ],
    basicTask:
      'Gieo hai xúc xắc, lấy số trên xúc xắc thứ hai trừ đi số trên xúc xắc thứ nhất và câu chú cá mang số bằng kết quả vừa tìm được.',
    advancedTask: 'Câu chú cá mang phép tính có kết quả bằng hiệu của hai số vừa gieo được.',
    competencies: [
      'Góp phần phát triển năng lực tư duy và lập luận toán học.',
      'Tạo cơ hội rèn luyện năng lực giải quyết vấn đề toán học.',
      'Tạo cơ hội rèn luyện năng lực tự chủ và tự học.',
    ],
    theme: {
      label: 'Xanh đại dương',
      headerBgClass: 'from-cyan-50 via-sky-50/80 to-white',
      headerBorderClass: 'border-cyan-200',
      badgeClass: 'bg-cyan-100 text-cyan-900 border-cyan-300',
      accentTextClass: 'text-cyan-800',
      sectionIconBgClass: 'bg-cyan-100 text-cyan-700',
      buttonPrimaryClass: 'bg-cyan-600 hover:bg-cyan-700 text-white',
    },
  },

  'tap1-chon-tam-the-nao': {
    gameId: 'tap1-chon-tam-the-nao',
    title: 'Chọn tấm thẻ nào?',
    volumeLabel: 'Toán 1 – Tập 1',
    sourceTextbook: 'Sách giáo khoa Toán 1 – Tập 1, bộ sách Kết nối tri thức với cuộc sống.',
    keyKnowledge: 'Phép cộng, phép trừ và tìm số còn thiếu trong phạm vi 10.',
    learningObjectives: [
      'Rèn kĩ năng tính nhẩm.',
      'Xác định phép tính có kết quả phù hợp.',
      'Nhận biết mối liên hệ giữa các thành phần của phép tính.',
    ],
    basicTask: 'Chọn tấm thẻ có phép tính cho kết quả bằng số chấm trên xúc xắc.',
    advancedTask: 'Chọn tấm thẻ có số còn thiếu trong phép tính bằng số chấm vừa gieo được.',
    competencies: [
      'Góp phần phát triển năng lực tư duy và lập luận toán học.',
      'Tạo cơ hội rèn luyện năng lực giải quyết vấn đề toán học.',
      'Tạo cơ hội rèn luyện năng lực tự chủ và tự học.',
    ],
    theme: {
      label: 'Tím pastel',
      headerBgClass: 'from-violet-50 via-purple-50/70 to-white',
      headerBorderClass: 'border-violet-200',
      badgeClass: 'bg-violet-100 text-violet-900 border-violet-300',
      accentTextClass: 'text-violet-800',
      sectionIconBgClass: 'bg-violet-100 text-violet-700',
      buttonPrimaryClass: 'bg-violet-600 hover:bg-violet-700 text-white',
    },
  },

  'tap1-bat-ga': {
    gameId: 'tap1-bat-ga',
    title: 'Bắt gà',
    volumeLabel: 'Toán 1 – Tập 1',
    sourceTextbook: 'Sách giáo khoa Toán 1 – Tập 1, bộ sách Kết nối tri thức với cuộc sống.',
    keyKnowledge: 'Phép cộng và phép trừ trong phạm vi 10.',
    learningObjectives: [
      'Củng cố kĩ năng tính nhẩm cộng, trừ.',
      'Xác định kết quả của phép tính.',
      'Nhận biết các phép tính có cùng kết quả.',
    ],
    basicTask: 'Tính nhẩm phép tính tại ô dừng chân và bắt chú gà mang số bằng kết quả vừa tìm được.',
    advancedTask: 'Bắt chú gà mang phép tính có cùng kết quả với phép tính tại ô dừng chân.',
    competencies: [
      'Góp phần phát triển năng lực tư duy và lập luận toán học.',
      'Tạo cơ hội rèn luyện năng lực giải quyết vấn đề toán học.',
      'Tạo cơ hội rèn luyện năng lực tự chủ và tự học.',
    ],
    theme: {
      label: 'Đỏ cam',
      headerBgClass: 'from-orange-50 via-rose-50/60 to-white',
      headerBorderClass: 'border-orange-200',
      badgeClass: 'bg-orange-100 text-orange-900 border-orange-300',
      accentTextClass: 'text-orange-800',
      sectionIconBgClass: 'bg-orange-100 text-orange-700',
      buttonPrimaryClass: 'bg-orange-600 hover:bg-orange-700 text-white',
    },
  },

  // =========================================================================
  // TOÁN 1 – TẬP 2 (07 -> 12)
  // =========================================================================
  'tap2-duong-den-dao-giau-vang': {
    gameId: 'tap2-duong-den-dao-giau-vang',
    title: 'Đường đến Đảo giấu vàng',
    volumeLabel: 'Toán 1 – Tập 2',
    sourceTextbook: 'Sách giáo khoa Toán 1 – Tập 2, bộ sách Kết nối tri thức với cuộc sống.',
    keyKnowledge: 'Đọc số và thực hiện các phép tính trong phạm vi 20.',
    learningObjectives: [
      'Củng cố khả năng nhận biết và đọc số.',
      'Rèn kĩ năng tính nhẩm.',
      'Rèn khả năng quan sát, xác định hướng di chuyển và thực hiện nhiệm vụ.',
    ],
    basicTask: 'Di chuyển tàu theo số chấm trên xúc xắc và đọc đúng số tại ô dừng chân.',
    advancedTask: 'Tính nhẩm phép tính tại ô dừng chân và lựa chọn kết quả chính xác.',
    competencies: [
      'Góp phần phát triển năng lực tư duy và lập luận toán học.',
      'Tạo cơ hội rèn luyện năng lực giao tiếp toán học.',
      'Tạo cơ hội rèn luyện năng lực giải quyết vấn đề toán học.',
    ],
    theme: {
      label: 'Vàng ánh kim',
      headerBgClass: 'from-yellow-50 via-amber-50/75 to-white',
      headerBorderClass: 'border-yellow-300',
      badgeClass: 'bg-yellow-100 text-amber-950 border-yellow-300',
      accentTextClass: 'text-amber-800',
      sectionIconBgClass: 'bg-yellow-100 text-amber-700',
      buttonPrimaryClass: 'bg-amber-600 hover:bg-amber-700 text-white',
    },
  },

  'tap2-canh-cut-cau-ca': {
    gameId: 'tap2-canh-cut-cau-ca',
    title: 'Cánh cụt câu cá',
    volumeLabel: 'Toán 1 – Tập 2',
    sourceTextbook: 'Sách giáo khoa Toán 1 – Tập 2, bộ sách Kết nối tri thức với cuộc sống.',
    keyKnowledge: 'Đọc, nhận biết và phân tích cấu tạo các số có hai chữ số.',
    learningObjectives: [
      'Củng cố cách đọc số trong phạm vi 100.',
      'Nhận biết hàng chục và hàng đơn vị.',
      'Biểu diễn số có hai chữ số dưới dạng tổng của số tròn chục và số đơn vị.',
    ],
    basicTask: 'Đọc số tại ô dừng chân và câu chú cá ghi cách đọc của số đó.',
    advancedTask:
      'Câu chú cá mang phép tính biểu diễn số tại ô dừng chân dưới dạng tổng của số tròn chục và số đơn vị.',
    competencies: [
      'Góp phần phát triển năng lực tư duy và lập luận toán học.',
      'Tạo cơ hội rèn luyện năng lực giao tiếp toán học.',
      'Tạo cơ hội rèn luyện năng lực giải quyết vấn đề toán học.',
    ],
    theme: {
      label: 'Xanh băng tuyết',
      headerBgClass: 'from-sky-50 via-cyan-50/80 to-white',
      headerBorderClass: 'border-sky-200',
      badgeClass: 'bg-sky-100 text-sky-900 border-sky-300',
      accentTextClass: 'text-sky-800',
      sectionIconBgClass: 'bg-sky-100 text-sky-700',
      buttonPrimaryClass: 'bg-sky-600 hover:bg-sky-700 text-white',
    },
  },

  'tap2-cau-thang-cau-truot': {
    gameId: 'tap2-cau-thang-cau-truot',
    title: 'Cầu thang – Cầu trượt',
    volumeLabel: 'Toán 1 – Tập 2',
    sourceTextbook: 'Sách giáo khoa Toán 1 – Tập 2, bộ sách Kết nối tri thức với cuộc sống.',
    keyKnowledge: 'So sánh các số và kết quả phép tính trong phạm vi 100.',
    learningObjectives: [
      'Củng cố kĩ năng so sánh các số có hai chữ số.',
      'Xác định số bé hơn (phân biệt với trò Cầu thang – Cầu trượt Tập 1 là chọn số lớn hơn).',
      'Rèn kĩ năng tính nhẩm và so sánh kết quả phép tính.',
    ],
    basicTask:
      'Gieo xúc xắc, di chuyển quân cờ và lựa chọn số bé hơn trong hai số tại ô dừng chân.',
    advancedTask: 'Tính nhẩm hai phép tính và lựa chọn phép tính có kết quả bé hơn.',
    competencies: [
      'Góp phần phát triển năng lực tư duy và lập luận toán học.',
      'Tạo cơ hội rèn luyện năng lực giải quyết vấn đề toán học.',
      'Tạo cơ hội rèn luyện năng lực tự chủ và tự học.',
    ],
    theme: {
      label: 'Xanh ngọc',
      headerBgClass: 'from-teal-50 via-emerald-50/70 to-white',
      headerBorderClass: 'border-teal-200',
      badgeClass: 'bg-teal-100 text-teal-900 border-teal-300',
      accentTextClass: 'text-teal-800',
      sectionIconBgClass: 'bg-teal-100 text-teal-700',
      buttonPrimaryClass: 'bg-teal-600 hover:bg-teal-700 text-white',
    },
  },

  'tap2-lay-do-choi-nao': {
    gameId: 'tap2-lay-do-choi-nao',
    title: 'Lấy đồ chơi nào?',
    volumeLabel: 'Toán 1 – Tập 2',
    sourceTextbook: 'Sách giáo khoa Toán 1 – Tập 2, bộ sách Kết nối tri thức với cuộc sống.',
    keyKnowledge: 'Phép cộng và phép trừ không nhớ trong phạm vi 100.',
    learningObjectives: [
      'Củng cố kĩ năng thực hiện phép trừ.',
      'Rèn khả năng tính nhẩm và lựa chọn kết quả đúng.',
      'Nhận biết các phép tính có cùng kết quả.',
    ],
    basicTask:
      'Gieo xúc xắc, lấy 49 trừ đi số chấm nhận được và lựa chọn các đồ chơi mang số bằng kết quả phép tính.',
    advancedTask:
      'Thực hiện phép trừ với số ban đầu được xác định trong ván chơi, sau đó lựa chọn các đồ chơi mang phép tính có kết quả tương ứng.',
    competencies: [
      'Góp phần phát triển năng lực tư duy và lập luận toán học.',
      'Tạo cơ hội rèn luyện năng lực giải quyết vấn đề toán học.',
      'Tạo cơ hội rèn luyện năng lực tự chủ và tự học.',
    ],
    theme: {
      label: 'Hồng cam',
      headerBgClass: 'from-rose-50 via-orange-50/70 to-white',
      headerBorderClass: 'border-rose-200',
      badgeClass: 'bg-rose-100 text-rose-900 border-rose-300',
      accentTextClass: 'text-rose-800',
      sectionIconBgClass: 'bg-rose-100 text-rose-700',
      buttonPrimaryClass: 'bg-rose-600 hover:bg-rose-700 text-white',
    },
  },

  'tap2-hai-nam': {
    gameId: 'tap2-hai-nam',
    title: 'Hái nấm',
    volumeLabel: 'Toán 1 – Tập 2',
    sourceTextbook: 'Sách giáo khoa Toán 1 – Tập 2, bộ sách Kết nối tri thức với cuộc sống.',
    keyKnowledge: 'Phép cộng và phép trừ không nhớ trong phạm vi 100.',
    learningObjectives: [
      'Rèn kĩ năng tính nhẩm các phép trừ.',
      'Củng cố phép cộng và phép trừ trong phạm vi 100.',
      'Lựa chọn phép tính có kết quả phù hợp với số đã cho.',
    ],
    basicTask:
      'Gieo xúc xắc có ghi số và hái cây nấm mang phép trừ có kết quả bằng số vừa nhận được.',
    advancedTask: 'Hái cây nấm mang phép cộng hoặc phép trừ có kết quả bằng số trên xúc xắc.',
    competencies: [
      'Góp phần phát triển năng lực tư duy và lập luận toán học.',
      'Tạo cơ hội rèn luyện năng lực giải quyết vấn đề toán học.',
      'Tạo cơ hội rèn luyện năng lực tự chủ và tự học.',
    ],
    theme: {
      label: 'Xanh rừng',
      headerBgClass: 'from-green-50 via-emerald-50/70 to-white',
      headerBorderClass: 'border-green-200',
      badgeClass: 'bg-green-100 text-green-900 border-green-300',
      accentTextClass: 'text-green-800',
      sectionIconBgClass: 'bg-green-100 text-green-700',
      buttonPrimaryClass: 'bg-green-600 hover:bg-green-700 text-white',
    },
  },

  'tap2-dua-ong-ve-to': {
    gameId: 'tap2-dua-ong-ve-to',
    title: 'Đưa ong về tổ',
    volumeLabel: 'Toán 1 – Tập 2',
    sourceTextbook: 'Sách giáo khoa Toán 1 – Tập 2, bộ sách Kết nối tri thức với cuộc sống.',
    keyKnowledge: 'Xem đồng hồ và nhận biết giờ đúng.',
    learningObjectives: [
      'Nhận biết kim giờ và kim phút.',
      'Đọc đúng giờ trên mặt đồng hồ.',
      'Liên hệ kiến thức xem giờ với các hoạt động trong cuộc sống hằng ngày.',
    ],
    basicTask: 'Gieo xúc xắc, di chuyển chú ong và đọc giờ đúng trên đồng hồ tại ô dừng chân.',
    advancedTask:
      'Đọc giờ trong các tình huống thực tế hoặc lựa chọn mặt đồng hồ phù hợp với thời gian được nêu.',
    competencies: [
      'Góp phần phát triển năng lực tư duy và lập luận toán học.',
      'Tạo cơ hội rèn luyện năng lực giải quyết vấn đề toán học.',
      'Góp phần phát triển năng lực sử dụng công cụ, phương tiện học toán.',
      'Tạo cơ hội rèn luyện năng lực giao tiếp toán học.',
    ],
    theme: {
      label: 'Vàng mật ong',
      headerBgClass: 'from-amber-50 via-yellow-50/80 to-white',
      headerBorderClass: 'border-amber-200',
      badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
      accentTextClass: 'text-amber-800',
      sectionIconBgClass: 'bg-amber-100 text-amber-700',
      buttonPrimaryClass: 'bg-amber-500 hover:bg-amber-600 text-white',
    },
  },
};

export function getLearningInfoForGame(gameId: string): GameLearningInfo | undefined {
  return LEARNING_INFO_BY_GAME_ID[gameId];
}
