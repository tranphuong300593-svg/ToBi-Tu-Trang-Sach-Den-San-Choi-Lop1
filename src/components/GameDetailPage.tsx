import { Suspense, lazy, useEffect, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  Compass,
  PlayCircle,
  RotateCcw,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { TOBI_FEEDBACK_MESSAGES } from '../data/games';
import type {
  DifficultyLevel,
  FeedbackMood,
  GameDefinition,
  GameProgressRecord,
  MatchCompletionReward,
} from '../types/game';
import type { RecordCompletionOptions } from '../utils/achievements';
import { soundEngine } from '../utils/soundEngine';
import { StarRewardStrip } from './game-kit';
import { MediaVideo } from './MediaVideo';
import { TobiMascot, TobiVectorSvg } from './TobiMascot';

const BatGaGame = lazy(() =>
  import('../games/bat-ga/BatGaGame').then((m) => ({ default: m.BatGaGame }))
);
const CanhCutCauCaGame = lazy(() =>
  import('../games/canh-cut-cau-ca/CanhCutCauCaGame').then((m) => ({ default: m.CanhCutCauCaGame }))
);
const CapTheAnhEmGame = lazy(() =>
  import('../games/cap-the-anh-em/CapTheAnhEmGame').then((m) => ({ default: m.CapTheAnhEmGame }))
);
const CauCaGame = lazy(() =>
  import('../games/cau-ca/CauCaGame').then((m) => ({ default: m.CauCaGame }))
);
const CauThangCauTruotGame = lazy(() =>
  import('../games/cau-thang-cau-truot-tap1/CauThangCauTruotGame').then((m) => ({
    default: m.CauThangCauTruotGame,
  }))
);
const CauThangTap2Game = lazy(() =>
  import('../games/cau-thang-cau-truot-tap2/CauThangTap2Game').then((m) => ({
    default: m.CauThangTap2Game,
  }))
);
const ChonTamTheNaoGame = lazy(() =>
  import('../games/chon-tam-the-nao/ChonTamTheNaoGame').then((m) => ({
    default: m.ChonTamTheNaoGame,
  }))
);
const DuaOngVeToGame = lazy(() =>
  import('../games/dua-ong-ve-to/DuaOngVeToGame').then((m) => ({ default: m.DuaOngVeToGame }))
);
const DuongDenDaoGiauVangGame = lazy(() =>
  import('../games/duong-den-dao-giau-vang/DuongDenDaoGiauVangGame').then((m) => ({
    default: m.DuongDenDaoGiauVangGame,
  }))
);
const HaiNamGame = lazy(() =>
  import('../games/hai-nam/HaiNamGame').then((m) => ({ default: m.HaiNamGame }))
);
const LayDoChoiNaoGame = lazy(() =>
  import('../games/lay-do-choi-nao/LayDoChoiNaoGame').then((m) => ({ default: m.LayDoChoiNaoGame }))
);
const NhatTrungGame = lazy(() =>
  import('../games/nhat-trung/NhatTrungGame').then((m) => ({ default: m.NhatTrungGame }))
);

interface GameDetailPageProps {
  game: GameDefinition;
  progress?: GameProgressRecord;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onBackHome: () => void;
  onBackLibrary: (volume: 1 | 2) => void;
  onOpenGame: (gameId: string) => void;
  onViewAchievements?: () => void;
  onRecordCompletion?: (
    gameId: string,
    level: DifficultyLevel,
    stars: number,
    options?: RecordCompletionOptions
  ) => MatchCompletionReward | undefined;
}

function GameLoadingFallback({ title }: { title: string }) {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center gap-3">
      <TobiMascot mood="welcome" size="md" floating />
      <p className="font-display text-lg sm:text-xl font-black text-sky-950">
        Đang mở trò chơi {title}...
      </p>
      <p className="text-sm font-medium text-slate-600">
        TOBI đang chuẩn bị bàn chơi cho bạn nhỏ nhé!
      </p>
    </div>
  );
}

/**
 * Trang chi tiết thống nhất, đơn giản và trực quan cho cả 12 trò chơi Toán 1.
 * Thứ tự hiển thị từ trên xuống:
 * 1. Nút quay về trang chủ
 * 2. Tên trò chơi
 * 3. Video TOBI hướng dẫn chơi ("Cùng TOBI học cách chơi")
 * 4. Thanh lựa chọn mức độ chơi ("Cơ bản – Bé làm quen" / "Nâng cao – Bé chinh phục")
 * 5. Khu vực tương tác chơi trực tiếp
 * 6. Khu vực hiển thị kết quả và nút chơi lại
 */
export function GameDetailPage({
  game,
  progress,
  soundEnabled,
  onToggleSound,
  onBackHome,
  onBackLibrary,
  onViewAchievements,
  onRecordCompletion,
}: GameDetailPageProps) {
  const [selectedLevel, setSelectedLevel] = useState<DifficultyLevel>('basic');
  const [feedbackMood, setFeedbackMood] = useState<FeedbackMood>('welcome');
  const [tobiCue, setTobiCue] = useState<string>(TOBI_FEEDBACK_MESSAGES.keepGoing);
  const [boardSessionKey, setBoardSessionKey] = useState<number>(0);

  // Mặc định luôn mở ở mức Cơ bản khi chuyển trò chơi
  useEffect(() => {
    setSelectedLevel('basic');
    setFeedbackMood('welcome');
    setTobiCue(TOBI_FEEDBACK_MESSAGES.keepGoing);
    setBoardSessionKey(0);
  }, [game.id]);

  const sharedProps = {
    game,
    progress,
    soundEnabled,
    onToggleSound,
    onBackHome,
    onBackLibrary,
    onViewAchievements,
    onRecordCompletion: (
      gameId: string,
      level: DifficultyLevel,
      stars: number,
      options?: RecordCompletionOptions
    ) => onRecordCompletion?.(gameId, level, stars, options),
  };

  let lazyGameNode: React.ReactNode = null;
  if (game.id === 'tap1-nhat-trung') {
    lazyGameNode = <NhatTrungGame {...sharedProps} />;
  } else if (game.id === 'tap1-cau-thang-cau-truot') {
    lazyGameNode = <CauThangCauTruotGame {...sharedProps} />;
  } else if (game.id === 'tap1-cap-the-anh-em') {
    lazyGameNode = <CapTheAnhEmGame {...sharedProps} />;
  } else if (game.id === 'tap1-cau-ca') {
    lazyGameNode = <CauCaGame {...sharedProps} />;
  } else if (game.id === 'tap1-chon-tam-the-nao') {
    lazyGameNode = <ChonTamTheNaoGame {...sharedProps} />;
  } else if (game.id === 'tap1-bat-ga') {
    lazyGameNode = <BatGaGame {...sharedProps} />;
  } else if (game.id === 'tap2-duong-den-dao-giau-vang') {
    lazyGameNode = <DuongDenDaoGiauVangGame {...sharedProps} />;
  } else if (game.id === 'tap2-canh-cut-cau-ca') {
    lazyGameNode = <CanhCutCauCaGame {...sharedProps} />;
  } else if (game.id === 'tap2-cau-thang-cau-truot') {
    lazyGameNode = <CauThangTap2Game {...sharedProps} />;
  } else if (game.id === 'tap2-lay-do-choi-nao') {
    lazyGameNode = <LayDoChoiNaoGame {...sharedProps} />;
  } else if (game.id === 'tap2-hai-nam') {
    lazyGameNode = <HaiNamGame {...sharedProps} />;
  } else if (game.id === 'tap2-dua-ong-ve-to') {
    lazyGameNode = <DuaOngVeToGame {...sharedProps} />;
  }

  if (lazyGameNode) {
    return (
      <Suspense fallback={<GameLoadingFallback title={game.title} />}>{lazyGameNode}</Suspense>
    );
  }

  const activeLevelProgress = progress?.[selectedLevel];
  const earnedStars = activeLevelProgress?.bestStars ?? 0;
  const playCount = activeLevelProgress?.plays ?? 0;

  const handleSelectLevel = (level: DifficultyLevel) => {
    soundEngine.playClick();
    setSelectedLevel(level);
    setFeedbackMood('encourage');
    setTobiCue(
      level === 'basic'
        ? 'Cơ bản – Bé làm quen! Cùng TOBI chơi nhé!'
        : 'Nâng cao – Bé chinh phục! Cố lên em nhé!'
    );
  };

  const handleReplay = () => {
    soundEngine.playClick();
    setBoardSessionKey((prev) => prev + 1);
    setFeedbackMood('encourage');
    setTobiCue(TOBI_FEEDBACK_MESSAGES.encourage);
  };

  return (
    <main className="w-full bg-[#F4FAFE] pb-10 sm:pb-14">
      <div className="max-w-4xl mx-auto px-3.5 sm:px-6 pt-4 sm:pt-6 space-y-4 sm:space-y-5">
        {/* =================================================================
            1. NÚT QUAY VỀ TRANG CHỦ & ÂM THANH
           ================================================================= */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onBackHome();
            }}
            className="min-h-[46px] px-4 py-2 rounded-2xl bg-white hover:bg-sky-50 active:scale-[0.98] border-2 border-sky-200 text-sky-900 font-display font-extrabold text-sm sm:text-base inline-flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5 text-sky-600" />
            <span>Quay về trang chủ</span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
            className="min-w-[46px] min-h-[46px] px-3.5 rounded-2xl bg-white hover:bg-sky-50 border-2 border-sky-200 text-sky-800 inline-flex items-center justify-center gap-1.5 text-sm font-bold shadow-2xs transition-colors cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="w-5 h-5 text-sky-600" />
            ) : (
              <VolumeX className="w-5 h-5 text-slate-400" />
            )}
            <span className="hidden sm:inline">{soundEnabled ? 'Âm thanh' : 'Đã tắt'}</span>
          </button>
        </div>

        {/* =================================================================
            2. TÊN TRÒ CHƠI (Gọn, nổi bật, trực quan cho học sinh lớp 1)
           ================================================================= */}
        <header className="rounded-3xl bg-white border-2 border-sky-200 px-4 py-3.5 sm:px-6 sm:py-4 shadow-sm flex items-center gap-3.5">
          <span className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-sky-600 text-white font-display font-black text-lg sm:text-xl flex items-center justify-center shrink-0 tabular-nums shadow-xs">
            {game.orderLabel}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-teal-700">{game.volumeLabel}</p>
            <h1 className="font-display text-2xl sm:text-3xl font-black text-slate-900 leading-tight truncate">
              {game.title}
            </h1>
          </div>
          <TobiMascot mood={feedbackMood} size="xs" className="hidden sm:block" />
        </header>

        {/* =================================================================
            3. VIDEO TOBI HƯỚNG DẪN CHƠI ("Cùng TOBI học cách chơi")
           ================================================================= */}
        <section
          aria-label="Cùng TOBI học cách chơi"
          className="rounded-3xl bg-white border-2 border-sky-200 p-3.5 sm:p-5 shadow-sm"
        >
          <div className="flex items-center gap-2.5 mb-3">
            <span className="w-9 h-9 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
              <PlayCircle className="w-5 h-5" />
            </span>
            <h2 className="font-display text-lg sm:text-xl font-black text-sky-950">
              Cùng TOBI học cách chơi
            </h2>
          </div>

          <div className="max-w-2xl mx-auto">
            <MediaVideo
              videoKey={game.guideVideoKey}
              posterKey={game.thumbnailKey}
              title={`Cùng TOBI học cách chơi: ${game.title}`}
              placeholderNote={`Đặt tệp ${game.guideVideoKey}.mp4 vào thư mục src/assets/media/ để phát video hướng dẫn của trò chơi "${game.title}".`}
              fallbackPoster={
                <div className="w-full h-full bg-gradient-to-br from-[#0284C7] via-[#0EA5E9] to-[#14B8A6] flex flex-col items-center justify-center p-5 text-center text-white">
                  <div className="w-24 h-24 sm:w-32 sm:h-32">
                    <TobiVectorSvg mood="welcome" />
                  </div>
                  <p className="mt-2 font-display text-lg sm:text-xl font-black">
                    Cùng TOBI học cách chơi
                  </p>
                </div>
              }
            />
          </div>
        </section>

        {/* =================================================================
            4. THANH LỰA CHỌN MỨC ĐỘ CHƠI (Cập nhật trực tiếp bàn chơi ngay bên dưới)
           ================================================================= */}
        <section aria-label="Chọn mức độ chơi" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleSelectLevel('basic')}
            aria-pressed={selectedLevel === 'basic'}
            className={`min-h-[60px] px-4 py-3.5 rounded-2xl border-2 font-display font-black text-base sm:text-lg flex items-center justify-center gap-3 shadow-sm transition-all duration-150 active:scale-[0.98] cursor-pointer ${
              selectedLevel === 'basic'
                ? 'bg-sky-600 border-sky-600 text-white shadow-md ring-4 ring-sky-200/70'
                : 'bg-white border-sky-200 text-sky-900 hover:bg-sky-50'
            }`}
          >
            <span
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                selectedLevel === 'basic'
                  ? 'bg-white/20 text-white'
                  : 'bg-sky-100 text-sky-700'
              }`}
            >
              <BookOpen className="w-5 h-5" />
            </span>
            <span>Cơ bản – Bé làm quen</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectLevel('advanced')}
            aria-pressed={selectedLevel === 'advanced'}
            className={`min-h-[60px] px-4 py-3.5 rounded-2xl border-2 font-display font-black text-base sm:text-lg flex items-center justify-center gap-3 shadow-sm transition-all duration-150 active:scale-[0.98] cursor-pointer ${
              selectedLevel === 'advanced'
                ? 'bg-amber-400 border-amber-500 text-slate-950 shadow-md ring-4 ring-amber-200/80'
                : 'bg-white border-amber-200 text-amber-950 hover:bg-amber-50'
            }`}
          >
            <span
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                selectedLevel === 'advanced'
                  ? 'bg-slate-950/10 text-slate-950'
                  : 'bg-amber-100 text-amber-700'
              }`}
            >
              <Compass className="w-5 h-5" />
            </span>
            <span>Nâng cao – Bé chinh phục</span>
          </button>
        </section>

        {/* =================================================================
            5. KHU VỰC TƯƠNG TÁC CHƠI TRỰC TIẾP (Tối ưu diện tích bàn chơi)
           ================================================================= */}
        <section
          key={`${game.id}-${selectedLevel}-${boardSessionKey}`}
          aria-label="Khu vực chơi trực tiếp"
          className="rounded-3xl border-2 border-sky-200 shadow-sm overflow-hidden bg-white"
          style={{ background: game.theme.boardBackdropStyle }}
        >
          {/* Thanh trạng thái siêu gọn ngay đầu bàn chơi */}
          <div className="bg-white/90 backdrop-blur-xs border-b border-sky-100 px-4 py-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <TobiMascot mood={feedbackMood} size="xs" />
              <p className="font-display text-sm sm:text-base font-extrabold text-sky-950 truncate">
                {tobiCue}
              </p>
            </div>
            <span
              className={`px-3 py-1 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 ${
                selectedLevel === 'basic'
                  ? 'bg-sky-100 text-sky-800'
                  : 'bg-amber-100 text-amber-900'
              }`}
            >
              {selectedLevel === 'basic' ? 'Cơ bản' : 'Nâng cao'}
            </span>
          </div>

          {/* Diện tích bàn chơi tương tác rộng rãi */}
          <div className="p-6 sm:p-10 min-h-[320px] sm:min-h-[400px] flex flex-col items-center justify-center text-center">
            <TobiMascot mood="welcome" size="lg" floating />
            <h3 className="mt-4 font-display text-2xl sm:text-3xl font-black text-slate-900">
              Trò chơi đang được chuẩn bị
            </h3>
            <p className="mt-2 font-display text-sm sm:text-base font-bold text-sky-800">
              {selectedLevel === 'basic'
                ? 'Cơ bản – Bé làm quen'
                : 'Nâng cao – Bé chinh phục'}
            </p>
          </div>
        </section>

        {/* =================================================================
            6. KHU VỰC HIỂN THỊ KẾT QUẢ VÀ NÚT CHƠI LẠI
           ================================================================= */}
        <section
          aria-label="Kết quả và chơi lại"
          className="rounded-3xl bg-white border-2 border-sky-200 p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4"
        >
          <div className="flex items-center gap-4 w-full sm:w-auto justify-center sm:justify-start">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-500 flex items-center justify-center shrink-0">
              <Star className="w-6 h-6 fill-amber-400 text-amber-500" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-500">
                Kết quả ({selectedLevel === 'basic' ? 'Cơ bản' : 'Nâng cao'})
              </p>
              <div className="mt-1 flex items-center gap-2.5">
                <StarRewardStrip earned={earnedStars} total={3} size="md" />
                <span className="text-xs sm:text-sm font-bold text-slate-700 tabular-nums">
                  {playCount} lượt chơi
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleReplay}
            className="w-full sm:w-auto min-h-[52px] px-7 py-3 rounded-2xl bg-amber-400 hover:bg-amber-500 active:scale-[0.98] text-slate-950 font-display font-black text-base inline-flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" />
            <span>Chơi lại</span>
          </button>
        </section>
      </div>
    </main>
  );
}
