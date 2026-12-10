import {
  ArrowDown,
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Compass,
  Gamepad2,
  GraduationCap,
  Heart,
  Layers,
  Play,
  SlidersHorizontal,
  Sparkles,
  Users,
  Video,
  XCircle,
} from 'lucide-react';
import { VOLUME_1_GAMES, VOLUME_2_GAMES } from '../../data/games';
import type { GameDefinition } from '../../types/game';
import { soundEngine } from '../../utils/soundEngine';
import { MediaImage } from '../MediaImage';
import { ClockFamilyIllustration } from './ParentsVisuals';

interface ParentsGuideViewProps {
  onBackToParentsOverview: () => void;
  onOpenGame: (gameId: string) => void;
}

const ACCOMPANY_STEPS = [
  {
    step: 'Bước 1',
    title: 'CHỌN TRÒ CHƠI',
    description: 'Chọn trò chơi ở Toán 1 – Tập 1 hoặc Tập 2 phù hợp với bài học trên lớp của con.',
    icon: Gamepad2,
    surface: 'bg-sky-50 border-sky-200',
    iconBox: 'bg-sky-600 text-white',
  },
  {
    step: 'Bước 2',
    title: 'XEM VIDEO TOBI HƯỚNG DẪN',
    description: 'Cùng con xem video ngắn để hiểu rõ cách chơi và luật chơi trước khi bắt đầu.',
    icon: Video,
    surface: 'bg-amber-50/80 border-amber-200',
    iconBox: 'bg-amber-500 text-white',
  },
  {
    step: 'Bước 3',
    title: 'CHỌN MỨC ĐỘ PHÙ HỢP',
    description:
      'Ưu tiên Mức Cơ bản – Bé làm quen khi mới học; thử sức Mức Nâng cao – Bé chinh phục khi đã vững.',
    icon: SlidersHorizontal,
    surface: 'bg-emerald-50/80 border-emerald-200',
    iconBox: 'bg-emerald-600 text-white',
  },
  {
    step: 'Bước 4',
    title: 'CHỌN HÌNH THỨC CHƠI',
    description:
      'Chọn Chơi cùng TOBI để con tự rèn luyện hoặc Hai đội chơi để cha mẹ cùng tham gia tương tác.',
    icon: Users,
    surface: 'bg-violet-50/80 border-violet-200',
    iconBox: 'bg-violet-600 text-white',
  },
  {
    step: 'Bước 5',
    title: 'GHI NHẬN TIẾN BỘ',
    description:
      'Quan sát số sao và huy hiệu trong phần Theo dõi thành tích để động viên con kịp thời.',
    icon: Award,
    surface: 'bg-rose-50/75 border-rose-200',
    iconBox: 'bg-rose-500 text-white',
  },
] as const;

/**
 * Nội dung kiến thức thực tế được lập trình của 12 trò chơi trên website
 * để phụ huynh chọn đúng bài luyện tập cho con.
 */
const ACCURATE_GAME_TOPICS: Record<string, string> = {
  'tap1-nhat-trung': 'Nhận biết số, tính nhẩm cộng, trừ quanh ô tam giác trong phạm vi 10.',
  'tap1-cau-thang-cau-truot':
    'Nhận biết số, đếm bước trên bàn cờ và thực hành phép cộng, trừ trong phạm vi 10.',
  'tap1-cap-the-anh-em':
    'Tính nhẩm và ghép cặp phép cộng, phép trừ có cùng kết quả trong phạm vi 10.',
  'tap1-cau-ca': 'Thực hành phép cộng và phép trừ trong phạm vi 10 qua hai xúc xắc số.',
  'tap1-chon-tam-the-nao':
    'Tính nhẩm cộng, trừ phạm vi 10 và tìm số còn thiếu trong phép tính.',
  'tap1-bat-ga':
    'Đếm bước theo xúc xắc, tính nhẩm cộng, trừ phạm vi 10 và nhận biết phép tính cùng kết quả.',
  'tap2-duong-den-dao-giau-vang':
    'Đọc số và tính nhẩm phép cộng, phép trừ không nhớ trong phạm vi 20.',
  'tap2-canh-cut-cau-ca':
    'Đọc các số có hai chữ số và tính nhẩm cấu tạo số gồm chục và đơn vị.',
  'tap2-cau-thang-cau-truot':
    'So sánh số và tính nhẩm cộng, trừ không nhớ trong phạm vi 100.',
  'tap2-lay-do-choi-nao':
    'Tính nhẩm phép trừ dạng 49 − số và phép trừ không nhớ trong phạm vi 100.',
  'tap2-hai-nam':
    'Thực hành phép cộng, phép trừ số có hai chữ số không nhớ trong phạm vi 100.',
  'tap2-dua-ong-ve-to':
    'Xem đồng hồ chỉ giờ đúng và gắn kết giờ đúng với hoạt động sinh hoạt hằng ngày.',
};

const DAILY_HABIT_TIPS = [
  'Nên dành khoảng 10–15 phút mỗi ngày để bảo vệ mắt và giữ sự hào hứng cho bé lớp 1.',
  'Mỗi lần chỉ nên chơi 1–2 trò chơi phù hợp với bài vừa học trên lớp.',
  'Ưu tiên Mức Cơ bản – Bé làm quen khi con mới tiếp cận kiến thức mới.',
  'Khuyến khích con thử sức Mức Nâng cao – Bé chinh phục khi đã tính nhẩm thành thạo.',
  'Không thúc ép hay quát mắng khi con làm sai; hãy coi đó là cơ hội để con thử lại.',
  'Khích lệ con tự đếm, tự suy nghĩ và nói thành lời trước khi cha mẹ gợi ý.',
] as const;

const PARENTS_SHOULD_DO = [
  'Kiên nhẫn lắng nghe cách con đếm và lý giải đáp án của mình.',
  'Đặt câu hỏi gợi mở nhẹ nhàng khi con ngập ngừng thay vì nói ngay kết quả.',
  'Khen ngợi sự cố gắng, tập trung và từng tiến bộ nhỏ của con mỗi ngày.',
  'Tham gia chế độ Hai đội chơi để biến giờ học thành khoảng thời gian gắn kết.',
  'Giữ không khí vui vẻ, thoải mái để con luôn mong chờ giờ chơi Toán cùng TOBI.',
  'Kết nối kiến thức trong trò chơi với đồ vật quen thuộc xung quanh nhà.',
] as const;

const PARENTS_SHOULD_AVOID = [
  'Làm hộ hoặc bấm chọn đáp án thay con khi con đang suy nghĩ.',
  'Thúc ép con chơi quá lâu khi con đã mệt hoặc mất tập trung.',
  'Tạo áp lực phải đạt trọn 3 sao ngay từ những lần chơi đầu tiên.',
  'So sánh tốc độ hay số sao của con với các bạn học sinh khác.',
  'Trách mắng khi con chọn nhầm câu trả lời hoặc lỡ lượt.',
  'Bỏ qua phần video TOBI hướng dẫn khiến con chưa nắm rõ luật chơi.',
] as const;

const HOME_SCHOOL_FLOW = [
  {
    order: '1',
    title: 'Cô giáo hướng dẫn trên lớp',
    description: 'Con làm quen kiến thức mới và các trò chơi trong sách giáo khoa Toán 1.',
    icon: GraduationCap,
    bgClass: 'bg-sky-50 border-sky-200',
    badgeClass: 'bg-sky-600 text-white',
  },
  {
    order: '2',
    title: 'Con thực hành tại nhà cùng TOBI',
    description: 'Con ôn luyện lại trực quan qua các bàn chơi sinh động và hệ thống âm thanh vui tươi.',
    icon: Compass,
    bgClass: 'bg-amber-50/85 border-amber-200',
    badgeClass: 'bg-amber-500 text-white',
  },
  {
    order: '3',
    title: 'Cha mẹ đồng hành và khích lệ',
    description: 'Cha mẹ ngồi bên lắng nghe, gợi mở và ghi nhận từng nỗ lực nhỏ của con.',
    icon: Heart,
    bgClass: 'bg-rose-50/75 border-rose-200',
    badgeClass: 'bg-rose-500 text-white',
  },
  {
    order: '4',
    title: 'Con tiến bộ và tự tin mỗi ngày',
    description: 'Con hình thành phản xạ tính nhẩm tự nhiên và niềm yêu thích môn Toán.',
    icon: Sparkles,
    bgClass: 'bg-emerald-50/80 border-emerald-200',
    badgeClass: 'bg-emerald-600 text-white',
  },
] as const;

export function ParentsGuideView({
  onBackToParentsOverview,
  onOpenGame,
}: ParentsGuideViewProps) {
  const renderGameCard = (game: GameDefinition, accent: 'sky' | 'amber') => {
    const topicText = ACCURATE_GAME_TOPICS[game.id] ?? game.knowledgeFocus;
    const cardTheme =
      accent === 'sky'
        ? 'border-sky-200 bg-white hover:border-sky-300'
        : 'border-amber-200 bg-white hover:border-amber-300';
    const buttonTheme =
      accent === 'sky'
        ? 'bg-sky-600 hover:bg-sky-700 text-white'
        : 'bg-amber-500 hover:bg-amber-600 text-slate-950';
    const orderColor = accent === 'sky' ? 'text-sky-700' : 'text-amber-700';

    return (
      <article
        key={game.id}
        className={`rounded-2xl border-2 p-4 shadow-2xs transition-colors flex flex-col justify-between gap-3.5 ${cardTheme}`}
      >
        <div className="space-y-3">
          <div className="rounded-xl overflow-hidden border border-slate-200/80 bg-slate-50">
            <MediaImage
              assetKey={game.thumbnailKey}
              alt={`Trò chơi ${game.orderLabel}: ${game.title}`}
              aspectRatio="4:3"
              fallback={
                <div className="w-full h-full flex items-center justify-center p-4 text-center font-display font-bold text-sm text-sky-900 bg-sky-50">
                  {game.title}
                </div>
              }
            />
          </div>

          <div>
            <p className={`text-xs font-extrabold tracking-wide tabular-nums ${orderColor}`}>
              TRÒ CHƠI {game.orderLabel} · {game.volumeLabel.toUpperCase()}
            </p>
            <h4 className="mt-0.5 font-display text-lg font-black text-slate-900 leading-snug">
              {game.title}
            </h4>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{topicText}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onOpenGame(game.id);
          }}
          className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl font-display font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-2xs transition-colors cursor-pointer whitespace-nowrap ${buttonTheme}`}
        >
          <Play className="w-4 h-4 fill-current shrink-0" />
          <span>CHƠI CÙNG CON</span>
        </button>
      </article>
    );
  };

  return (
    <main className="w-full bg-gradient-to-b from-[#F0F8FF] via-[#FFFDF8] to-[#F4FAFE] pb-14">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 space-y-8 sm:space-y-10">
        {/* Thanh điều hướng quay lại */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onBackToParentsOverview();
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-sky-900 text-sm font-bold inline-flex items-center gap-2 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
          >
            <ChevronLeft className="w-4 h-4 shrink-0" />
            <span>Quay lại Góc phụ huynh</span>
          </button>

          <p className="text-xs sm:text-sm font-bold text-sky-800">
            Góc phụ huynh · Hướng dẫn đồng hành
          </p>
        </div>

        {/* Tiêu đề trang Hướng dẫn đồng hành */}
        <header className="rounded-3xl bg-white border-2 border-sky-200 p-6 sm:p-8 shadow-sm text-center">
          <h1 className="font-display text-2xl sm:text-3xl font-black tracking-tight text-sky-950">
            HƯỚNG DẪN ĐỒNG HÀNH CÙNG CON
          </h1>
          <p className="mt-2 max-w-2xl mx-auto text-sm sm:text-base font-medium text-slate-600 leading-relaxed">
            Quy trình ngắn gọn, khoa học giúp cha mẹ hỗ trợ học sinh lớp 1 luyện tập Toán mỗi ngày
            vui vẻ và hiệu quả.
          </p>
        </header>

        {/* =================================================================
            4.1. CÁCH ĐỒNG HÀNH CÙNG CON TRÊN WEBSITE (5 BƯỚC TRỰC QUAN)
           ================================================================= */}
        <section aria-labelledby="guide-steps-heading" className="space-y-4">
          <div>
            <h2
              id="guide-steps-heading"
              className="font-display text-xl sm:text-2xl font-black text-slate-900"
            >
              CÁCH ĐỒNG HÀNH CÙNG CON TRÊN WEBSITE
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Thực hiện nhẹ nhàng theo 5 bước quen thuộc cho mỗi buổi luyện tập tại nhà.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {ACCOMPANY_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.step}
                  className={`rounded-2xl border-2 p-5 shadow-2xs flex flex-col gap-3 ${item.surface}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`w-11 h-11 rounded-xl flex items-center justify-center shadow-2xs shrink-0 ${item.iconBox}`}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="font-display text-xs font-extrabold uppercase tracking-wider text-slate-600">
                      {item.step}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-sm sm:text-base font-black text-slate-900 leading-snug">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* =================================================================
            4.2. HÔM NAY CON NÊN LUYỆN TẬP GÌ? (12 TRÒ CHƠI CHIA 2 TẬP)
           ================================================================= */}
        <section aria-labelledby="today-practice-heading" className="space-y-6">
          <div>
            <h2
              id="today-practice-heading"
              className="font-display text-xl sm:text-2xl font-black text-slate-900"
            >
              HÔM NAY CON NÊN LUYỆN TẬP GÌ?
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Chọn trò chơi đúng với phần kiến thức Toán 1 con đang học và nhấn CHƠI CÙNG CON để
              xem hướng dẫn chi tiết từ TOBI.
            </p>
          </div>

          {/* Nhóm 1: Toán 1 - Tập 1 */}
          <div className="rounded-3xl bg-sky-50/70 border-2 border-sky-200 p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-sky-200/80">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
                  <Layers className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="font-display text-lg sm:text-xl font-black text-sky-950">
                    TOÁN 1 – TẬP 1
                  </h3>
                  <p className="text-xs sm:text-sm text-sky-800">
                    Các số, tách – gộp và phép cộng, trừ trong phạm vi 10
                  </p>
                </div>
              </div>
              <span className="text-xs sm:text-sm font-bold text-sky-800 tabular-nums">
                6 trò chơi (01 – 06)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {VOLUME_1_GAMES.map((game) => renderGameCard(game, 'sky'))}
            </div>
          </div>

          {/* Nhóm 2: Toán 1 - Tập 2 */}
          <div className="rounded-3xl bg-[#FFFBEB]/80 border-2 border-amber-200 p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-amber-200/80">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
                  <Layers className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="font-display text-lg sm:text-xl font-black text-amber-950">
                    TOÁN 1 – TẬP 2
                  </h3>
                  <p className="text-xs sm:text-sm text-amber-900">
                    Số đến 100, phép tính không nhớ và xem đồng hồ đúng giờ
                  </p>
                </div>
              </div>
              <span className="text-xs sm:text-sm font-bold text-amber-900 tabular-nums">
                6 trò chơi (07 – 12)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {VOLUME_2_GAMES.map((game) => renderGameCard(game, 'amber'))}
            </div>
          </div>
        </section>

        {/* =================================================================
            4.3. MỖI NGÀY MỘT CHÚT – MỖI NGÀY MỘT TIẾN BỘ
           ================================================================= */}
        <section
          aria-labelledby="daily-progress-heading"
          className="rounded-3xl bg-white border-2 border-sky-200 p-6 sm:p-8 shadow-sm"
        >
          <div className="flex flex-col md:flex-row items-center gap-6 sm:gap-8">
            <div className="flex flex-col items-center shrink-0">
              <ClockFamilyIllustration className="w-32 h-32 sm:w-36 sm:h-36" />
              <span className="mt-2 inline-flex items-center gap-1.5 text-xs font-extrabold text-sky-800">
                <Clock className="w-4 h-4 text-sky-600" />
                <span>Thói quen 10–15 phút</span>
              </span>
            </div>

            <div className="flex-1 space-y-4">
              <h2
                id="daily-progress-heading"
                className="font-display text-xl sm:text-2xl font-black text-sky-950 text-center md:text-left"
              >
                MỖI NGÀY MỘT CHÚT – MỖI NGÀY MỘT TIẾN BỘ
              </h2>

              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-700 leading-relaxed">
                {DAILY_HABIT_TIPS.map((tip, idx) => (
                  <li
                    key={idx}
                    className="rounded-xl bg-sky-50/70 border border-sky-100 p-3 flex items-start gap-2.5"
                  >
                    <CheckCircle2 className="w-4 h-4 text-sky-600 mt-0.5 shrink-0" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>

              <p className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 font-display text-sm sm:text-base font-extrabold text-amber-950 text-center md:text-left">
                “Học Toán mỗi ngày một chút sẽ giúp con tự tin, nhớ lâu và yêu thích môn Toán một
                cách tự nhiên.”
              </p>
            </div>
          </div>
        </section>

        {/* =================================================================
            4.4. CHA MẸ LÀ NGƯỜI BẠN ĐỒNG HÀNH (2 CỘT: NÊN & NÊN TRÁNH)
           ================================================================= */}
        <section aria-labelledby="parents-partner-heading" className="space-y-4">
          <h2
            id="parents-partner-heading"
            className="font-display text-xl sm:text-2xl font-black text-slate-900"
          >
            CHA MẸ LÀ NGƯỜI BẠN ĐỒNG HÀNH
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Cột 1: CHA MẸ NÊN */}
            <div className="rounded-3xl bg-emerald-50/70 border-2 border-emerald-200 p-5 sm:p-6 shadow-2xs">
              <div className="flex items-center gap-2.5 pb-3 border-b border-emerald-200">
                <span className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </span>
                <h3 className="font-display text-lg font-black text-emerald-950">CHA MẸ NÊN</h3>
              </div>

              <ul className="mt-4 space-y-3 text-sm text-slate-800 leading-relaxed">
                {PARENTS_SHOULD_DO.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-1 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Cột 2: CHA MẸ NÊN TRÁNH */}
            <div className="rounded-3xl bg-rose-50/65 border-2 border-rose-200 p-5 sm:p-6 shadow-2xs">
              <div className="flex items-center gap-2.5 pb-3 border-b border-rose-200">
                <span className="w-9 h-9 rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0">
                  <XCircle className="w-5 h-5" />
                </span>
                <h3 className="font-display text-lg font-black text-rose-950">CHA MẸ NÊN TRÁNH</h3>
              </div>

              <ul className="mt-4 space-y-3 text-sm text-slate-800 leading-relaxed">
                {PARENTS_SHOULD_AVOID.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <XCircle className="w-4 h-4 text-rose-500 mt-1 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <p className="rounded-2xl bg-sky-50 border border-sky-200 px-5 py-3.5 text-center font-display text-sm sm:text-base font-extrabold text-sky-950">
            “Một lời khen đúng lúc của cha mẹ sẽ giúp con có thêm động lực học Toán mỗi ngày.”
          </p>
        </section>

        {/* =================================================================
            4.5. TỪ LỚP HỌC ĐẾN GIA ĐÌNH (SƠ ĐỒ DỌC 4 CHẶNG + MŨI TÊN)
           ================================================================= */}
        <section
          aria-labelledby="classroom-to-home-heading"
          className="rounded-3xl bg-white border-2 border-sky-200 p-6 sm:p-8 shadow-sm space-y-6"
        >
          <div className="text-center max-w-2xl mx-auto">
            <h2
              id="classroom-to-home-heading"
              className="font-display text-xl sm:text-2xl font-black text-sky-950"
            >
              TỪ LỚP HỌC ĐẾN GIA ĐÌNH
            </h2>
          </div>

          <div className="max-w-xl mx-auto flex flex-col items-center">
            {HOME_SCHOOL_FLOW.map((stage, idx) => {
              const Icon = stage.icon;
              return (
                <div key={stage.order} className="w-full flex flex-col items-center">
                  <div
                    className={`w-full rounded-2xl border-2 p-4 sm:p-5 flex items-center gap-4 ${stage.bgClass}`}
                  >
                    <span
                      className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 shadow-2xs ${stage.badgeClass}`}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-display text-base sm:text-lg font-black text-slate-900">
                        {stage.order}. {stage.title}
                      </h3>
                      <p className="mt-0.5 text-sm text-slate-700 leading-relaxed">
                        {stage.description}
                      </p>
                    </div>
                  </div>

                  {idx < HOME_SCHOOL_FLOW.length - 1 && (
                    <div className="py-1.5 text-sky-500" aria-hidden="true">
                      <ArrowDown className="w-6 h-6" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <p className="max-w-3xl mx-auto text-center text-sm sm:text-base font-medium text-slate-700 leading-relaxed">
            Website “TOBI – TỪ TRANG SÁCH ĐẾN SÂN CHƠI” giúp kết nối việc học Toán trên lớp với
            hoạt động luyện tập tại nhà, để mỗi giờ học của con đều trở thành một hành trình khám
            phá đầy niềm vui.
          </p>

          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onBackToParentsOverview();
              }}
              className="min-h-[46px] px-6 py-2.5 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-display font-extrabold text-sm sm:text-base inline-flex items-center gap-2 shadow-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <ChevronLeft className="w-4 h-4 shrink-0" />
              <span>Quay lại Góc phụ huynh</span>
              <ArrowRight className="w-4 h-4 shrink-0 hidden" />
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
