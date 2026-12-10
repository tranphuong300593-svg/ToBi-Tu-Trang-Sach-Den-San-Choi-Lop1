import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  Edit3,
  Play,
  PlayCircle,
  RotateCcw,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  DifficultyLevel,
  FeedbackMood,
  GameDefinition,
  GameProgressRecord,
  MatchCompletionReward,
} from '../../types/game';
import {
  AudioUnlockPrompt,
  CLASSROOM_SIDE_THEME,
  ClassroomPortraitBanner,
  GameResultScreen,
  GameVolumeControl,
  LearningInfoButton,
  LearningInfoModal,
  PauseGameButton,
  PauseGameModal,
  PlayerTurnBadge,
  StageTurnBanner,
  StarRewardStrip,
  TobiHintInlineBar,
  getPlayerCardFrameClasses,
} from '../../components/game-kit';
import { TobiMascot, TobiVectorSvg } from '../../components/TobiMascot';
import { getMediaAsset } from '../../config/mediaAssets';
import {
  calculateMemoryCardStars,
  createMatchId,
  type RecordCompletionOptions,
} from '../../utils/achievements';
import type { HintContext } from '../../utils/hintSystemData';
import { useLearningFeedbackController } from '../../utils/learningFeedback';
import { useGameBgm } from '../../utils/bgmEngine';
import { useGuideVideoMusic } from '../../utils/guideVideoMusic';
import { usePausableGameController } from '../../utils/gamePauseController';
import { useViewportLayout } from '../../utils/useViewportLayout';
import { BunnyTeamSvg, ChickTeamSvg, StudentAvatarSvg } from '../nhat-trung/EggVisuals';
import { capTheAudio } from './capTheAudio';
import {
  createShuffledDeck,
  createShuffledDeckForLevel,
  TARGET_PAIRS_TO_WIN,
  validateAdvancedSiblingDeckIntegrity,
  validateSiblingDeckIntegrity,
} from './cardData';
import { CollectionBox, SiblingFlipCard } from './CardVisuals';
import type {
  CapTheMode,
  CapThePhase,
  CapTheSide,
  CollectedPair,
  SiblingCard,
} from './types';

interface CapTheAnhEmGameProps {
  game: GameDefinition;
  progress?: GameProgressRecord;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onBackHome: () => void;
  onBackLibrary: (volume: 1 | 2) => void;
  onViewAchievements?: () => void;
  onRecordCompletion: (
    gameId: string,
    level: DifficultyLevel,
    stars: number,
    options?: RecordCompletionOptions
  ) => MatchCompletionReward | undefined;
}

type ScreenStage = 'guide' | 'choose_level' | 'choose_mode' | 'playing';

type PendingConfirmAction =
  | { type: 'restart' }
  | { type: 'back_guide' }
  | { type: 'back_library' };



/**
 * TRÒ CHƠI SỐ 03 – CẶP TẤM THẺ ANH EM (MỨC CƠ BẢN – TOÁN 1 TẬP MỘT)
 * - Sử dụng chính xác 20 tấm thẻ trong SGK Kết nối tri thức với cuộc sống:
 *   + 10 thẻ phép cộng màu hồng (trên, lưới 2×5)
 *   + 10 thẻ kết quả màu xanh dương (dưới, lưới 2×5)
 * - Quy trình 4 màn hình đồng bộ: Hướng dẫn -> Chọn mức độ -> Chọn hình thức -> Bàn chơi toàn màn hình 16:9.
 * - 2 hình thức: Chơi cùng TOBI (trí nhớ trung thực, không gian lận) & Hai đội chơi (Đội Gà Con vs Đội Thỏ Trắng).
 * - Thắng ngay khi thu đủ 2 cặp tấm thẻ anh em.
 */
export function CapTheAnhEmGame({
  game,
  progress,
  soundEnabled,
  onToggleSound,
  onBackLibrary,
  onViewAchievements,
  onRecordCompletion,
}: CapTheAnhEmGameProps) {
  const [stage, setStage] = useState<ScreenStage>('guide');
  const [selectedLevel, setSelectedLevel] = useState<DifficultyLevel>('basic');
  const [selectedMode, setSelectedMode] = useState<CapTheMode | null>(null);

  const isAdvanced = selectedLevel === 'advanced';
  const { isPortrait, isPhonePortrait } = useViewportLayout();
  const guideVideoRef = useRef<HTMLVideoElement | null>(null);
  const [guideVideoStarted, setGuideVideoStarted] = useState<boolean>(false);
  const guideVideoAsset = useMemo(() => getMediaAsset(game.guideVideoKey), [game.guideVideoKey]);
  const isDeckValid = useMemo(
    () => (isAdvanced ? validateAdvancedSiblingDeckIntegrity() : validateSiblingDeckIntegrity()),
    [isAdvanced]
  );

  // Tên 2 đội (giáo viên có thể chỉnh trước lượt lật đầu tiên)
  const [team1Name, setTeam1Name] = useState<string>('Đội Gà Con');
  const [team2Name, setTeam2Name] = useState<string>('Đội Thỏ Trắng');
  const [editingTeams, setEditingTeams] = useState<boolean>(false);

  // Dữ liệu thẻ của ván hiện tại (20 thẻ ở Cơ bản; 10 thẻ ở Nâng cao — cố định vị trí suốt ván)
  const [pinkCards, setPinkCards] = useState<SiblingCard[]>(() => createShuffledDeck().pinkCards);
  const [blueCards, setBlueCards] = useState<SiblingCard[]>(() => createShuffledDeck().blueCards);

  // Trạng thái ván chơi
  const [phase, setPhase] = useState<CapThePhase>('selecting');
  const [turn, setTurn] = useState<CapTheSide>('left');
  const [flippedPinkId, setFlippedPinkId] = useState<string | null>(null);
  const [flippedBlueId, setFlippedBlueId] = useState<string | null>(null);
  const [flyDirection, setFlyDirection] = useState<CapTheSide | null>(null);
  const [leftPairs, setLeftPairs] = useState<CollectedPair[]>([]);
  const [rightPairs, setRightPairs] = useState<CollectedPair[]>([]);
  const [winner, setWinner] = useState<CapTheSide | null>(null);
  const [earnedStars, setEarnedStars] = useState<number>(1);
  const [matchReward, setMatchReward] = useState<MatchCompletionReward | null>(null);

  useGameBgm(game.id, stage, phase === 'finished' || Boolean(winner));
  useGuideVideoMusic(game.guideVideoKey, guideVideoRef, stage === 'guide', soundEnabled);
  const [hasMadeAnyFlip, setHasMadeAnyFlip] = useState<boolean>(false);

  // Phản hồi của TOBI (cố định chiều cao, không đẩy giao diện)
  const [tobiMood, setTobiMood] = useState<FeedbackMood>('welcome');
  const [tobiMessage, setTobiMessage] = useState<string>(
    'Lật 1 thẻ hồng và 1 thẻ xanh để tìm cặp thẻ anh em nhé!'
  );
  const [matchEquations, setMatchEquations] = useState<string[]>([]);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmAction | null>(null);
  const [learningInfoOpen, setLearningInfoOpen] = useState<boolean>(false);

  const pauseCtrl = usePausableGameController();
  const { clearAllTimers, resetAndClearAll, scheduleTimeout } = pauseCtrl;

  // Refs đồng bộ chống stale closure + quản lý bộ nhớ trung thực của TOBI + dọn timer
  const pinkCardsRef = useRef<SiblingCard[]>(pinkCards);
  const blueCardsRef = useRef<SiblingCard[]>(blueCards);
  const leftPairsRef = useRef<CollectedPair[]>(leftPairs);
  const rightPairsRef = useRef<CollectedPair[]>(rightPairs);
  const recordedWinRef = useRef<boolean>(false);
  const matchIdRef = useRef<string>(createMatchId(game.id, 'basic'));
  const finalActiveElapsedMsRef = useRef<number>(0);
  const learningFb = useLearningFeedbackController();
  const {
    clearSideTask: clearLearningSideTask,
    recordCorrectAttempt: recordLearningCorrect,
    recordMemoryTip,
    resetMatch: resetLearningMatch,
    setHelperOpen: setLearningHelperOpen,
  } = learningFb;

  /**
   * Trí nhớ trung thực của TOBI:
   * Chỉ ghi nhớ những thẻ ĐÃ ĐƯỢC LẬT NGỬA trong ván hiện tại (từ lượt Bé hoặc lượt TOBI).
   * Tuyệt đối không nhìn trộm thẻ chưa lật. Xóa sạch khi bắt đầu ván mới.
   */
  const tobiMemoryRef = useRef<{
    seenPink: Map<string, number>;
    seenBlue: Map<string, number>;
  }>({
    seenPink: new Map(),
    seenBlue: new Map(),
  });

  const sessionTokenRef = useRef<number>(0);

  const stopGuideVideo = useCallback(() => {
    const vid = guideVideoRef.current;
    if (vid) {
      vid.pause();
      vid.currentTime = 0;
    }
    setGuideVideoStarted(false);
  }, []);

  const clearAllTrackedTimers = useCallback(() => {
    sessionTokenRef.current += 1;
    clearAllTimers();
  }, [clearAllTimers]);

  const scheduleTrackedTimeout = useCallback(
    (fn: () => void, ms: number) => {
      const token = sessionTokenRef.current;
      return scheduleTimeout(() => {
        if (sessionTokenRef.current !== token) return;
        fn();
      }, ms);
    },
    [scheduleTimeout]
  );

  // Đồng bộ bật/tắt âm thanh
  useEffect(() => {
    capTheAudio.setEnabled(soundEnabled);
  }, [soundEnabled]);

  // Tự động ẩn thanh cuộn trang nền khi vào chế độ toàn màn hình của trò chơi
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Dọn dẹp toàn bộ timer, video và âm thanh khi thoát
  useEffect(() => {
    return () => {
      stopGuideVideo();
      sessionTokenRef.current += 1;
      resetAndClearAll();
      capTheAudio.stopAll();
    };
  }, [resetAndClearAll, stopGuideVideo]);

  const leftName = selectedMode === 'vs_tobi' ? 'Bé' : team1Name.trim() || 'Đội Gà Con';
  const rightName = selectedMode === 'vs_tobi' ? 'TOBI' : team2Name.trim() || 'Đội Thỏ Trắng';

  const getSideName = useCallback(
    (side: CapTheSide, mode: CapTheMode): string => {
      if (mode === 'vs_tobi') {
        return side === 'left' ? 'Bé' : 'TOBI';
      }
      return side === 'left' ? team1Name.trim() || 'Đội Gà Con' : team2Name.trim() || 'Đội Thỏ Trắng';
    },
    [team1Name, team2Name]
  );

  const recordCardSeen = useCallback((card: SiblingCard) => {
    if (card.group === 'pink') {
      tobiMemoryRef.current.seenPink.set(card.id, card.value);
    } else {
      tobiMemoryRef.current.seenBlue.set(card.id, card.value);
    }
  }, []);

  // Khởi tạo ván chơi mới hoàn toàn theo mức độ (Cơ bản 20 thẻ / Nâng cao 10 thẻ), úp toàn bộ thẻ, xóa trí nhớ TOBI
  const startFreshMatch = useCallback(
    (level: DifficultyLevel, mode: CapTheMode) => {
      sessionTokenRef.current += 1;
      resetAndClearAll();
      capTheAudio.stopAll();
      capTheAudio.unlock();

      const freshDeck = createShuffledDeckForLevel(level);
      pinkCardsRef.current = freshDeck.pinkCards;
      blueCardsRef.current = freshDeck.blueCards;
      leftPairsRef.current = [];
      rightPairsRef.current = [];
      recordedWinRef.current = false;
      matchIdRef.current = createMatchId(game.id, level);
      finalActiveElapsedMsRef.current = 0;
      resetLearningMatch();
      tobiMemoryRef.current.seenPink.clear();
      tobiMemoryRef.current.seenBlue.clear();

      setSelectedLevel(level);
      setSelectedMode(mode);
      setPinkCards(freshDeck.pinkCards);
      setBlueCards(freshDeck.blueCards);
      setPhase('selecting');
      setTurn('left');
      setFlippedPinkId(null);
      setFlippedBlueId(null);
      setFlyDirection(null);
      setLeftPairs([]);
      setRightPairs([]);
      setWinner(null);
      setEarnedStars(1);
      setMatchReward(null);
      setHasMadeAnyFlip(false);
      setEditingTeams(false);
      setPendingConfirm(null);
      setMatchEquations([]);
      setTobiMood('welcome');
      setTobiMessage(
        mode === 'vs_tobi'
          ? level === 'advanced'
            ? 'Đến lượt Bé! Lật 1 thẻ hồng và 1 thẻ xanh có cùng kết quả nhé!'
            : 'Đến lượt Bé! Lật 1 thẻ hồng và 1 thẻ xanh nhé!'
          : `Đến lượt ${team1Name.trim() || 'Đội Gà Con'}! Lật 1 thẻ hồng và 1 thẻ xanh nhé!`
      );
      setStage('playing');
    },
    [game.id, resetAndClearAll, resetLearningMatch, team1Name]
  );

  // Kiểm tra cặp thẻ anh em ngay sau khi đủ 1 thẻ hồng và 1 thẻ xanh được lật ngửa
  const evaluateFlippedPair = useCallback(
    (
      pinkId: string,
      blueId: string,
      activeSide: CapTheSide,
      mode: CapTheMode,
      level: DifficultyLevel
    ) => {
      const pinkCard = pinkCardsRef.current.find((c) => c.id === pinkId);
      const blueCard = blueCardsRef.current.find((c) => c.id === blueId);
      if (!pinkCard || !blueCard) return;

      const isMatch = pinkCard.value === blueCard.value;

      if (isMatch) {
        const equationText =
          level === 'advanced'
            ? `${pinkCard.label} = ${blueCard.label} = ${pinkCard.value}`
            : `${pinkCard.label} = ${blueCard.label}`;
        const equationsToShow =
          level === 'advanced'
            ? [`${pinkCard.label} = ${pinkCard.value}`, `${blueCard.label} = ${blueCard.value}`]
            : [`${pinkCard.label} = ${blueCard.label}`];

        setPhase('checking_match');
        setMatchEquations(equationsToShow);
        setTobiMood('correct');
        setTobiMessage(
          level === 'advanced'
            ? 'Tuyệt vời! Hai phép tính có cùng kết quả!'
            : 'Tuyệt vời! Hai tấm thẻ anh em đã gặp nhau!'
        );
        capTheAudio.playMatchChime();

        // Giữ hiệu ứng phát sáng, ngôi sao và trái tim rồi bay về hộp thu thẻ
        scheduleTrackedTimeout(() => {
          setPhase('collecting');
          setFlyDirection(activeSide);
          capTheAudio.playCollectSparkle();

          scheduleTrackedTimeout(() => {
            // Đánh dấu 2 thẻ đã thu (giữ nguyên ô trống cố định tại vị trí cũ)
            const nextPink = pinkCardsRef.current.map((c) =>
              c.id === pinkId ? { ...c, collected: true } : c
            );
            const nextBlue = blueCardsRef.current.map((c) =>
              c.id === blueId ? { ...c, collected: true } : c
            );
            pinkCardsRef.current = nextPink;
            blueCardsRef.current = nextBlue;
            setPinkCards(nextPink);
            setBlueCards(nextBlue);

            // Xóa 2 thẻ đã thu khỏi trí nhớ TOBI
            tobiMemoryRef.current.seenPink.delete(pinkId);
            tobiMemoryRef.current.seenBlue.delete(blueId);

            const collectedItem: CollectedPair = {
              id: `${pinkCard.id}__${blueCard.id}`,
              expressionLabel: pinkCard.label,
              resultLabel: blueCard.label,
              value: pinkCard.value,
              equation: equationText,
            };

            let updatedSideCount = 0;
            if (activeSide === 'left') {
              const nextLeft = [...leftPairsRef.current, collectedItem];
              leftPairsRef.current = nextLeft;
              setLeftPairs(nextLeft);
              updatedSideCount = nextLeft.length;
            } else {
              const nextRight = [...rightPairsRef.current, collectedItem];
              rightPairsRef.current = nextRight;
              setRightPairs(nextRight);
              updatedSideCount = nextRight.length;
            }

            setFlippedPinkId(null);
            setFlippedBlueId(null);
            setFlyDirection(null);
            setMatchEquations([]);

            // Thắng ngay khi thu đủ 2 cặp tấm thẻ anh em
            if (updatedSideCount >= TARGET_PAIRS_TO_WIN) {
              finalActiveElapsedMsRef.current = pauseCtrl.getActiveElapsedMs();
              setWinner(activeSide);
              setPhase('finished');
              capTheAudio.playVictoryFanfare();

              if (mode === 'vs_tobi') {
                // Trò chơi ghép thẻ ghi nhớ: không tính lật nhầm là sai kiến thức;
                // tính sao công bằng theo hoàn thành & số cặp học sinh tự tìm được
                const stars = calculateMemoryCardStars({
                  matchedPairsByStudent: leftPairsRef.current.length,
                  targetPairsToWin: TARGET_PAIRS_TO_WIN,
                });
                setEarnedStars(stars);
                if (!recordedWinRef.current) {
                  recordedWinRef.current = true;
                  const reward = onRecordCompletion(game.id, level, stars, {
                    matchId: matchIdRef.current,
                    didWin: activeSide === 'left',
                  });
                  setMatchReward(reward ?? null);
                }
                if (activeSide === 'left') {
                  setTobiMood('complete');
                  setTobiMessage('Tuyệt vời! Bé đã chiến thắng!');
                } else {
                  setTobiMood('encourage');
                  setTobiMessage('Bạn đã rất cố gắng! Cùng Tô bi thử lại nhé!');
                }
              } else {
                const winnerLabel = getSideName(activeSide, mode);
                setTobiMood('complete');
                setTobiMessage(`Chúc mừng ${winnerLabel} chiến thắng!`);
              }
              return;
            }

            // Chưa đủ 2 cặp: chuyển lượt sang người chơi / đội còn lại
            const nextSide: CapTheSide = activeSide === 'left' ? 'right' : 'left';
            clearLearningSideTask(nextSide);
            setTurn(nextSide);
            setPhase('selecting');
            setTobiMood('welcome');
            const nextLabel = getSideName(nextSide, mode);
            setTobiMessage(
              mode === 'vs_tobi' && nextSide === 'right'
                ? 'Đến lượt TOBI tìm cặp thẻ anh em!'
                : `Đến lượt ${nextLabel}! Lật 1 thẻ hồng và 1 thẻ xanh nhé!`
            );
          }, 520);
        }, 980);
      } else {
        // Không khớp: lắc nhẹ, tiếng boop nhẹ, mở ~2 giây để học sinh ghi nhớ vị trí rồi úp lại (không phạt sai)
        setPhase('checking_mismatch');
        setMatchEquations([]);
        setTobiMood('retry');
        const mismatchTip = 'Chưa phải cặp anh em rồi! Hãy nhớ vị trí nhé!';
        setTobiMessage(mismatchTip);
        if (mode === 'two_teams' || activeSide === 'left') {
          recordMemoryTip(activeSide, `mismatch-${pinkId}-${blueId}`, mismatchTip);
        }
        capTheAudio.playMismatchBoop();

        scheduleTrackedTimeout(() => {
          capTheAudio.playCardFlipDown();
          setFlippedPinkId(null);
          setFlippedBlueId(null);

          scheduleTrackedTimeout(() => {
            const nextSide: CapTheSide = activeSide === 'left' ? 'right' : 'left';
            clearLearningSideTask(nextSide);
            setTurn(nextSide);
            setPhase('selecting');
            setTobiMood('welcome');
            const nextLabel = getSideName(nextSide, mode);
            setTobiMessage(
              mode === 'vs_tobi' && nextSide === 'right'
                ? 'Đến lượt TOBI tìm cặp thẻ anh em!'
                : `Đến lượt ${nextLabel}! Lật 1 thẻ hồng và 1 thẻ xanh nhé!`
            );
          }, 320);
        }, 2000);
      }
    },
    [clearLearningSideTask, game.id, getSideName, onRecordCompletion, pauseCtrl, recordMemoryTip, scheduleTrackedTimeout]
  );

  // Lượt tự động của TOBI trong chế độ "Chơi cùng TOBI" (TRÍ NHỚ TRUNG THỰC, KHÔNG GIAN LẬN)
  useEffect(() => {
    if (
      stage !== 'playing' ||
      selectedMode !== 'vs_tobi' ||
      turn !== 'right' ||
      phase !== 'selecting' ||
      flippedPinkId !== null ||
      flippedBlueId !== null
    ) {
      return;
    }

    setPhase('tobi_thinking');
    setTobiMood('encourage');
    setTobiMessage('TOBI đang suy nghĩ và nhớ lại vị trí thẻ...');

    // Chờ ~1.25 giây tạo nhịp điệu tự nhiên như bạn chơi thật
    scheduleTrackedTimeout(() => {
      const availPink = pinkCardsRef.current.filter((c) => !c.collected);
      const availBlue = blueCardsRef.current.filter((c) => !c.collected);
      if (availPink.length === 0 || availBlue.length === 0) return;

      const { seenPink, seenBlue } = tobiMemoryRef.current;

      // 1. Kiểm tra trong trí nhớ (các thẻ đã từng lật) có cặp khớp sẵn chưa
      let rememberedMatch: { pink: SiblingCard; blue: SiblingCard } | null = null;
      for (const p of availPink) {
        if (!seenPink.has(p.id)) continue;
        const matchedBlue = availBlue.find((b) => seenBlue.has(b.id) && b.value === p.value);
        if (matchedBlue) {
          rememberedMatch = { pink: p, blue: matchedBlue };
          break;
        }
      }

      if (rememberedMatch) {
        const { pink, blue } = rememberedMatch;
        setHasMadeAnyFlip(true);
        recordCardSeen(pink);
        setFlippedPinkId(pink.id);
        capTheAudio.playCardFlipUp();
        setTobiMood('welcome');
        setTobiMessage('TOBI nhớ cặp thẻ anh em này ở đây rồi!');

        scheduleTrackedTimeout(() => {
          recordCardSeen(blue);
          setFlippedBlueId(blue.id);
          capTheAudio.playCardFlipUp();
          evaluateFlippedPair(pink.id, blue.id, 'right', 'vs_tobi', selectedLevel);
        }, 820);
        return;
      }

      // 2. Chưa có cặp khớp trong trí nhớ -> ưu tiên chọn ngẫu nhiên 1 thẻ hồng chưa từng lật
      const unseenPink = availPink.filter((c) => !seenPink.has(c.id));
      const pinkPool = unseenPink.length > 0 ? unseenPink : availPink;
      const chosenPink = pinkPool[Math.floor(Math.random() * pinkPool.length)];

      setHasMadeAnyFlip(true);
      recordCardSeen(chosenPink);
      setFlippedPinkId(chosenPink.id);
      capTheAudio.playCardFlipUp();
      setTobiMood('welcome');
      setTobiMessage(
        selectedLevel === 'advanced'
          ? `TOBI lật thẻ "${chosenPink.label}", để TOBI tìm phép tính có cùng kết quả nhé!`
          : `TOBI lật thẻ "${chosenPink.label}", để TOBI tìm thẻ kết quả nhé!`
      );

      scheduleTrackedTimeout(() => {
        // Sau khi lật thẻ hồng, kiểm tra trí nhớ xem thẻ xanh khớp đã từng xuất hiện chưa
        const rememberedBlue = availBlue.find(
          (b) => seenBlue.has(b.id) && b.value === chosenPink.value
        );

        let chosenBlue: SiblingCard;
        if (rememberedBlue) {
          chosenBlue = rememberedBlue;
        } else {
          // Nếu chưa thấy thẻ khớp, chọn ngẫu nhiên 1 thẻ xanh chưa từng lật
          const unseenBlue = availBlue.filter((c) => !seenBlue.has(c.id));
          const bluePool = unseenBlue.length > 0 ? unseenBlue : availBlue;
          chosenBlue = bluePool[Math.floor(Math.random() * bluePool.length)];
        }

        recordCardSeen(chosenBlue);
        setFlippedBlueId(chosenBlue.id);
        capTheAudio.playCardFlipUp();
        evaluateFlippedPair(chosenPink.id, chosenBlue.id, 'right', 'vs_tobi', selectedLevel);
      }, 920);
    }, 1250);
  }, [
    stage,
    selectedLevel,
    selectedMode,
    turn,
    phase,
    flippedPinkId,
    flippedBlueId,
    recordCardSeen,
    evaluateFlippedPair,
    scheduleTrackedTimeout,
  ]);

  // Hỗ trợ phím Esc mở cửa sổ tạm dừng khi đang ở trên bàn chơi
  useEffect(() => {
    if (
      stage !== 'playing' ||
      phase === 'finished' ||
      Boolean(winner) ||
      Boolean(pendingConfirm) ||
      editingTeams
    ) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || pauseCtrl.isPausedRef.current) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      e.preventDefault();
      capTheAudio.playButtonPop();
      pauseCtrl.pauseGame();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, phase, winner, pendingConfirm, editingTeams, pauseCtrl]);

  // Xử lý người chơi (Bé hoặc Đội) chọn lật 1 tấm thẻ (cho phép lật thẻ hồng trước HOẶC thẻ xanh trước)
  const handleSelectCard = (card: SiblingCard) => {
    if (pauseCtrl.isPausedRef.current) return;
    if (stage !== 'playing' || phase !== 'selecting' || !selectedMode) return;
    if (selectedMode === 'vs_tobi' && turn === 'right') return;
    if (card.collected) return;

    if (card.group === 'pink' && flippedPinkId !== null) return;
    if (card.group === 'blue' && flippedBlueId !== null) return;

    capTheAudio.unlock();
    capTheAudio.playCardFlipUp();
    setHasMadeAnyFlip(true);
    setEditingTeams(false);
    recordCardSeen(card);

    const nextPinkId = card.group === 'pink' ? card.id : flippedPinkId;
    const nextBlueId = card.group === 'blue' ? card.id : flippedBlueId;

    if (card.group === 'pink') {
      setFlippedPinkId(card.id);
    } else {
      setFlippedBlueId(card.id);
    }

    if (nextPinkId && nextBlueId) {
      const pCard = pinkCardsRef.current.find((c) => c.id === nextPinkId);
      const bCard = blueCardsRef.current.find((c) => c.id === nextBlueId);
      if (pCard && bCard && pCard.value === bCard.value) {
        recordLearningCorrect({
          side: turn,
          taskKey: `pair-${nextPinkId}-${nextBlueId}`,
          isHuman: selectedMode === 'two_teams' || turn === 'left',
          countTowardsEval: true,
        });
      }
      evaluateFlippedPair(nextPinkId, nextBlueId, turn, selectedMode, selectedLevel);
    } else {
      const msg =
        card.group === 'pink'
          ? selectedLevel === 'advanced'
            ? `Đã lật "${card.label}"! Hãy lật thêm 1 thẻ phép tính màu xanh dương nhé!`
            : `Đã lật "${card.label}"! Hãy lật thêm 1 thẻ màu xanh dương nhé!`
          : selectedLevel === 'advanced'
            ? `Đã lật "${card.label}"! Hãy lật thêm 1 thẻ phép tính màu hồng nhé!`
            : `Đã lật số "${card.label}"! Hãy lật thêm 1 thẻ phép cộng màu hồng nhé!`;
      setTobiMood('welcome');
      setTobiMessage(msg);
      recordMemoryTip(turn, `flip-${card.id}`, msg);
    }
  };

  const handleSoundToggle = () => {
    capTheAudio.unlock();
    if (soundEnabled) {
      capTheAudio.stopAll();
    }
    onToggleSound();
  };

  const handleBackToLibrary = () => {
    stopGuideVideo();
    capTheAudio.playButtonPop();
    sessionTokenRef.current += 1;
    resetAndClearAll();
    capTheAudio.stopAll();
    onBackLibrary(game.volume);
  };

  const isMatchInProgress =
    stage === 'playing' && phase !== 'finished' && hasMadeAnyFlip;

  const requestActionWithConfirm = (action: PendingConfirmAction) => {
    capTheAudio.playButtonPop();
    if (isMatchInProgress) {
      setPendingConfirm(action);
      return;
    }
    if (action.type === 'restart' && selectedMode) {
      startFreshMatch(selectedLevel, selectedMode);
    } else if (action.type === 'back_guide') {
      clearAllTrackedTimers();
      capTheAudio.stopAll();
      setStage('guide');
    } else if (action.type === 'back_library') {
      handleBackToLibrary();
    }
  };

  const confirmPending = () => {
    if (!pendingConfirm) return;
    const act = pendingConfirm;
    setPendingConfirm(null);
    capTheAudio.playButtonPop();
    if (act.type === 'restart' && selectedMode) {
      startFreshMatch(selectedLevel, selectedMode);
    } else if (act.type === 'back_guide') {
      clearAllTrackedTimers();
      capTheAudio.stopAll();
      setStage('guide');
    } else if (act.type === 'back_library') {
      handleBackToLibrary();
    }
  };

  const canHumanPickPink =
    stage === 'playing' &&
    phase === 'selecting' &&
    !(selectedMode === 'vs_tobi' && turn === 'right') &&
    flippedPinkId === null;

  const canHumanPickBlue =
    stage === 'playing' &&
    phase === 'selecting' &&
    !(selectedMode === 'vs_tobi' && turn === 'right') &&
    flippedBlueId === null;

  const canEditTeams =
    stage === 'playing' &&
    selectedMode === 'two_teams' &&
    phase === 'selecting' &&
    !hasMadeAnyFlip;

  const activeTurnLabel =
    phase === 'finished'
      ? 'Kết thúc ván chơi'
      : turn === 'left'
        ? `Lượt: ${leftName}`
        : `Lượt: ${rightName}`;

  const activeFlippedCard = useMemo(() => {
    if (flippedPinkId && !flippedBlueId) {
      return pinkCards.find((c) => c.id === flippedPinkId) ?? null;
    }
    if (flippedBlueId && !flippedPinkId) {
      return blueCards.find((c) => c.id === flippedBlueId) ?? null;
    }
    return null;
  }, [blueCards, flippedBlueId, flippedPinkId, pinkCards]);

  const activeHintContext: HintContext | null =
    stage === 'playing'
      ? {
          gameId: game.id,
          level: selectedLevel,
          memoryFlippedText: activeFlippedCard?.label,
        }
      : null;

  // =========================================================================
  // MÀN HÌNH 1: VIDEO HƯỚNG DẪN (GỌN TRỌN TRONG 1 MÀN HÌNH, TỈ LỆ 16:9)
  // =========================================================================
  if (stage === 'guide') {
    return (
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#FFF5FA] via-[#F0F9FF] to-[#FFFDF4] flex flex-col overflow-y-auto">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-2.5 sm:py-4 flex flex-col items-center justify-between gap-2 sm:gap-3">
          {/* Thanh trên cùng: Quay lại nhỏ góc trái & Âm thanh góc phải */}
          <div className="w-full flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={handleBackToLibrary}
              aria-label="Quay lại kho trò chơi"
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-slate-800 font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <ChevronLeft className="w-4 h-4 text-sky-600 shrink-0" />
              <span>Quay lại</span>
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              <LearningInfoButton
                onClick={() => {
                  const vid = guideVideoRef.current;
                  if (vid && !vid.paused) vid.pause();
                  capTheAudio.playButtonPop();
                  setLearningInfoOpen(true);
                }}
              />
              <button
                type="button"
                onClick={handleSoundToggle}
                aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
                className="min-w-[38px] min-h-[38px] px-2.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-sky-800 inline-flex items-center justify-center gap-1 text-xs font-bold shadow-2xs transition-colors cursor-pointer"
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-sky-600" />
                ) : (
                  <VolumeX className="w-4 h-4 text-slate-400" />
                )}
                <span className="hidden sm:inline">{soundEnabled ? 'Âm thanh' : 'Đã tắt'}</span>
              </button>
            </div>
          </div>

          {/* Khu trung tâm: Tiêu đề -> Dòng phụ -> Video 16:9 -> Nút CHƠI NGAY */}
          <div className="w-full flex-1 min-h-0 flex flex-col items-center justify-center gap-2 sm:gap-3">
            <div className="flex flex-col items-center text-center gap-0.5 shrink-0">
              <h1 className="font-display text-2xl sm:text-3xl font-black tracking-tight text-sky-950 leading-tight">
                CẶP TẤM THẺ ANH EM
              </h1>
              <p className="font-display text-xs sm:text-sm font-extrabold text-sky-700">
                Cùng TOBI tìm hiểu cách chơi nhé!
              </p>
            </div>

            {/* Khung video ngang chuẩn 16:9 (~70% vùng nội dung máy tính, tự co giãn đẹp trên điện thoại) */}
            <div className="ctct-guide-video relative rounded-2xl sm:rounded-3xl border-[3px] border-sky-200 bg-sky-950 shadow-lg shadow-sky-200/60 overflow-hidden shrink-0">
              {guideVideoAsset.src ? (
                <>
                  <video
                    ref={guideVideoRef}
                    src={guideVideoAsset.src}
                    controls
                    playsInline
                    preload="metadata"
                    onPlay={() => setGuideVideoStarted(true)}
                    onEnded={() => setGuideVideoStarted(false)}
                    aria-label="Video TOBI hướng dẫn chơi trò Cặp tấm thẻ anh em"
                    className="w-full h-full object-contain block bg-sky-950"
                  />

                  {/* Nút phát rõ ràng ở chính giữa trước khi học sinh nhấn xem */}
                  {!guideVideoStarted && (
                    <button
                      type="button"
                      onClick={() => {
                        capTheAudio.unlock();
                        capTheAudio.playButtonPop();
                        const vid = guideVideoRef.current;
                        if (!vid) return;
                        setGuideVideoStarted(true);
                        void vid.play().catch(() => {
                          setGuideVideoStarted(false);
                        });
                      }}
                      aria-label="Phát video hướng dẫn trò chơi Cặp tấm thẻ anh em"
                      className="absolute inset-0 flex items-center justify-center bg-slate-950/25 hover:bg-slate-950/35 transition-colors cursor-pointer group"
                    >
                      <span className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-amber-400 group-hover:bg-amber-300 text-slate-950 ring-4 ring-white/85 shadow-xl flex items-center justify-center transition-transform duration-150 group-hover:scale-105 active:scale-95">
                        <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-current ml-0.5" />
                      </span>
                    </button>
                  )}
                </>
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#F472B6] via-[#0EA5E9] to-[#14B8A6] flex flex-col items-center justify-center p-4 text-center text-white">
                  <div className="w-20 h-20 sm:w-28 sm:h-28 drop-shadow-md">
                    <TobiVectorSvg mood="welcome" />
                  </div>
                  <p className="mt-2 font-display text-base sm:text-lg font-black leading-snug">
                    Video TOBI hướng dẫn cách chơi
                  </p>
                </div>
              )}
            </div>

            {/* Nút CHƠI NGAY nổi bật ngay bên dưới video */}
            <button
              type="button"
              onClick={() => {
                stopGuideVideo();
                capTheAudio.unlock();
                capTheAudio.playButtonPop();
                setStage('choose_level');
              }}
              className="min-h-[50px] sm:min-h-[56px] px-8 sm:px-11 py-2.5 rounded-2xl bg-gradient-to-b from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 active:scale-95 text-white font-display font-black text-base sm:text-xl tracking-wide inline-flex items-center justify-center gap-2.5 shadow-lg shadow-emerald-600/25 transition-transform duration-150 cursor-pointer shrink-0"
            >
              <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-current shrink-0" />
              <span>CHƠI NGAY</span>
            </button>
          </div>

          <div className="h-1 shrink-0" aria-hidden="true" />
        </div>

        <LearningInfoModal
          game={game}
          isOpen={learningInfoOpen}
          onClose={() => setLearningInfoOpen(false)}
        />
      </div>
    );
  }

  // =========================================================================
  // MÀN HÌNH 2: CHỌN MỨC ĐỘ (Cơ bản hoạt động; Nâng cao giữ trạng thái chờ)
  // =========================================================================
  if (stage === 'choose_level') {
    return (
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#FFF5FA] via-[#F0F9FF] to-[#FFFDF4] flex flex-col overflow-y-auto">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-3 sm:py-5 flex flex-col items-center justify-between gap-3">
          <div className="w-full flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={() => {
                capTheAudio.playButtonPop();
                setStage('guide');
              }}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-slate-800 font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 shadow-2xs transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4 text-sky-600 shrink-0" />
              <span>Xem lại hướng dẫn</span>
            </button>

            <button
              type="button"
              onClick={handleSoundToggle}
              aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
              className="min-w-[38px] min-h-[38px] px-2.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-sky-800 inline-flex items-center justify-center gap-1 text-xs font-bold shadow-2xs transition-colors cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-sky-600" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
              <span className="hidden sm:inline">{soundEnabled ? 'Âm thanh' : 'Đã tắt'}</span>
            </button>
          </div>

          <div className="w-full flex-1 flex flex-col items-center justify-center gap-4 sm:gap-5">
            <div className="flex flex-col items-center text-center gap-1">
              <TobiMascot mood="welcome" size="sm" />
              <h1 className="font-display text-2xl sm:text-3xl font-black text-slate-900">
                CẶP TẤM THẺ ANH EM
              </h1>
              <p className="font-display text-base sm:text-lg font-extrabold text-sky-800">
                Chọn mức độ chơi
              </p>
            </div>

            <div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              {/* CƠ BẢN – BÉ LÀM QUEN: xanh dương pastel + biểu tượng ngôi sao */}
              <button
                type="button"
                onClick={() => {
                  capTheAudio.unlock();
                  capTheAudio.playButtonPop();
                  setSelectedLevel('basic');
                  setSelectedMode(null);
                  setStage('choose_mode');
                }}
                className="group min-h-[132px] sm:min-h-[150px] p-5 rounded-3xl bg-sky-50 hover:bg-sky-100/90 active:scale-[0.98] border-2 border-sky-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <span className="w-12 h-12 rounded-2xl bg-sky-200/80 text-sky-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Star className="w-6 h-6 fill-current" />
                </span>
                <span className="font-display text-lg sm:text-xl font-black text-sky-950">
                  CƠ BẢN – BÉ LÀM QUEN
                </span>
                <span className="text-xs sm:text-sm font-semibold text-sky-700">
                  Ghép thẻ phép cộng và kết quả trong phạm vi 10
                </span>
                {(progress?.basic.plays ?? 0) > 0 && (
                  <StarRewardStrip earned={progress?.basic.bestStars ?? 0} total={3} size="sm" />
                )}
              </button>

              {/* NÂNG CAO – BÉ CHINH PHỤC: vàng cam pastel + cúp vàng */}
              <button
                type="button"
                onClick={() => {
                  capTheAudio.unlock();
                  capTheAudio.playButtonPop();
                  setSelectedLevel('advanced');
                  setSelectedMode(null);
                  setStage('choose_mode');
                }}
                className="group min-h-[132px] sm:min-h-[150px] p-5 rounded-3xl bg-amber-50 hover:bg-amber-100/90 active:scale-[0.98] border-2 border-amber-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <span className="w-12 h-12 rounded-2xl bg-amber-200/80 text-amber-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Trophy className="w-6 h-6 fill-amber-400 text-amber-700" />
                </span>
                <span className="font-display text-lg sm:text-xl font-black text-amber-950">
                  NÂNG CAO – BÉ CHINH PHỤC
                </span>
                <span className="text-xs sm:text-sm font-semibold text-amber-800">
                  Ghép hai phép tính cộng, trừ có cùng kết quả
                </span>
                {(progress?.advanced.plays ?? 0) > 0 && (
                  <StarRewardStrip earned={progress?.advanced.bestStars ?? 0} total={3} size="sm" />
                )}
              </button>
            </div>
          </div>

          <div className="h-1 shrink-0" aria-hidden="true" />
        </div>
      </div>
    );
  }

  // =========================================================================
  // MÀN HÌNH 3: CHỌN HÌNH THỨC CHƠI (CHƠI CÙNG TOBI / HAI ĐỘI CHƠI)
  // =========================================================================
  if (stage === 'choose_mode') {
    return (
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#FFF5FA] via-[#F0F9FF] to-[#FFFDF4] flex flex-col overflow-y-auto">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-3 sm:py-5 flex flex-col items-center justify-between gap-3">
          <div className="w-full flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={() => {
                capTheAudio.playButtonPop();
                setStage('choose_level');
              }}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-slate-800 font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 shadow-2xs transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4 text-sky-600 shrink-0" />
              <span>Chọn mức độ</span>
            </button>

            <button
              type="button"
              onClick={handleSoundToggle}
              aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
              className="min-w-[38px] min-h-[38px] px-2.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-sky-800 inline-flex items-center justify-center gap-1 text-xs font-bold shadow-2xs transition-colors cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-sky-600" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
              <span className="hidden sm:inline">{soundEnabled ? 'Âm thanh' : 'Đã tắt'}</span>
            </button>
          </div>

          <div className="w-full flex-1 flex flex-col items-center justify-center gap-4 sm:gap-6">
            <div className="flex flex-col items-center text-center gap-1">
              <p
                className={`font-display text-xs sm:text-sm font-black tracking-wide ${
                  isAdvanced ? 'text-amber-700' : 'text-sky-700'
                }`}
              >
                {isAdvanced ? 'NÂNG CAO – BÉ CHINH PHỤC' : 'CƠ BẢN – BÉ LÀM QUEN'}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-black text-slate-900">
                Chọn hình thức chơi
              </h1>
            </div>

            <div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              {/* CHƠI CÙNG TOBI: tím pastel */}
              <button
                type="button"
                onClick={() => {
                  capTheAudio.unlock();
                  capTheAudio.playButtonPop();
                  startFreshMatch(selectedLevel, 'vs_tobi');
                }}
                className="group min-h-[132px] sm:min-h-[150px] p-5 rounded-3xl bg-purple-50 hover:bg-purple-100/90 active:scale-[0.98] border-2 border-purple-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <div className="flex items-center -space-x-2">
                  <StudentAvatarSvg className="w-12 h-12" />
                  <TobiMascot size="xs" />
                </div>
                <span className="font-display text-lg sm:text-xl font-black text-purple-950">
                  CHƠI CÙNG TOBI
                </span>
                <span className="text-xs sm:text-sm font-semibold text-purple-700">
                  Bé thi tìm cặp thẻ anh em cùng TOBI
                </span>
              </button>

              {/* HAI ĐỘI CHƠI: hồng pastel */}
              <button
                type="button"
                onClick={() => {
                  capTheAudio.unlock();
                  capTheAudio.playButtonPop();
                  startFreshMatch(selectedLevel, 'two_teams');
                }}
                className="group min-h-[132px] sm:min-h-[150px] p-5 rounded-3xl bg-pink-50 hover:bg-pink-100/90 active:scale-[0.98] border-2 border-pink-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <div className="flex items-center -space-x-2">
                  <ChickTeamSvg className="w-12 h-12" />
                  <BunnyTeamSvg className="w-12 h-12" />
                </div>
                <span className="font-display text-lg sm:text-xl font-black text-pink-950">
                  HAI ĐỘI CHƠI
                </span>
                <span className="text-xs sm:text-sm font-semibold text-pink-700">
                  Đội Gà Con &amp; Đội Thỏ Trắng
                </span>
              </button>
            </div>
          </div>

          <div className="h-1 shrink-0" aria-hidden="true" />
        </div>
      </div>
    );
  }

  // =========================================================================
  // MÀN HÌNH 4: BÀN CHƠI TOÀN MÀN HÌNH TỰ ĐỘNG (16:9, KHÔNG CUỘN NGANG/DỌC)
  // =========================================================================
  const isPairMatchedState = phase === 'checking_match' || phase === 'collecting';
  const isPairMismatchedState = phase === 'checking_mismatch';

  const renderCardGrid = (
    cards: SiblingCard[],
    group: 'pink' | 'blue',
    compact = false
  ) => {
    const flippedId = group === 'pink' ? flippedPinkId : flippedBlueId;
    const canPickGroup = group === 'pink' ? canHumanPickPink : canHumanPickBlue;
    const rowsClass = isAdvanced ? 'grid-rows-1' : 'grid-rows-2';

    return (
      <div
        className={`grid grid-cols-5 ${rowsClass} ${
          compact ? 'gap-1.5' : isAdvanced ? 'gap-2 lg:gap-3.5' : 'gap-1.5 lg:gap-2.5'
        } flex-1 min-h-0 w-full`}
      >
        {cards.map((card) => {
          const isFlipped = card.id === flippedId;
          const isMatched = isFlipped && isPairMatchedState;
          const isMismatched = isFlipped && isPairMismatchedState;
          const cardFlyDir = isFlipped && phase === 'collecting' ? flyDirection : null;

          return (
            <SiblingFlipCard
              key={card.id}
              card={card}
              isFlipped={isFlipped}
              isMatched={isMatched}
              isMismatched={isMismatched}
              flyDirection={cardFlyDir}
              canInteract={canPickGroup && !card.collected}
              large={isAdvanced && !compact}
              onSelect={handleSelectCard}
            />
          );
        })}
      </div>
    );
  };

  const isGameFinished = phase === 'finished' || Boolean(winner);

  return (
    <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-br from-[#FFF4FA] via-[#EFF9FF] to-[#F4FCEB] overflow-hidden select-none">
      {/* ===================================================================
          BỐ CỤC NGANG 16:9 TOÀN MÀN HÌNH (MÁY TÍNH / BẢNG TƯƠNG TÁC / TABLET)
         =================================================================== */}
      {!isPortrait ? (
        <div
          data-game-paused={pauseCtrl.isPaused ? 'true' : 'false'}
          inert={pauseCtrl.isPaused || undefined}
          className="nhat-trung-viewport w-full h-full flex items-center justify-center p-0.5 sm:p-1"
        >
          <div className="tobi-stage-full bg-white/80 backdrop-blur-xs rounded-xl lg:rounded-2xl border-2 border-sky-200/90 shadow-xl px-2 py-1 sm:px-2.5 sm:py-1.5 flex flex-col gap-1 lg:gap-1.5">
            {/* THANH ĐIỀU KHIỂN TRÊN CÙNG SIÊU GỌN */}
            <header className="flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1.5 lg:gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => requestActionWithConfirm({ type: 'back_library' })}
                  className="h-8 sm:h-9 lg:h-10 px-2 sm:px-2.5 lg:px-3 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-slate-800 font-display font-extrabold text-xs lg:text-sm inline-flex items-center gap-1 shadow-2xs transition-colors cursor-pointer shrink-0"
                >
                  <ChevronLeft className="w-4 h-4 text-sky-600 shrink-0" />
                  <span>Quay lại</span>
                </button>

                <div className="flex items-center gap-1.5 min-w-0">
                  <h1 className="font-display font-black text-xs sm:text-sm lg:text-lg text-sky-950 truncate">
                    CẶP TẤM THẺ ANH EM
                  </h1>
                  <span
                    className={`px-2 py-0.5 rounded-lg border font-display font-black text-[10px] lg:text-xs shrink-0 whitespace-nowrap ${
                      isAdvanced
                        ? 'bg-amber-100 border-amber-300 text-amber-900'
                        : 'bg-sky-100 border-sky-200 text-sky-800'
                    }`}
                  >
                    {isAdvanced ? 'NÂNG CAO – BÉ CHINH PHỤC' : 'CƠ BẢN'}
                  </span>
                </div>
              </div>

              {/* Chỉ báo lượt chơi hiện tại */}
              <StageTurnBanner
                side={turn}
                mode={selectedMode ?? 'vs_tobi'}
                leftName={leftName}
                rightName={rightName}
                finished={phase === 'finished'}
              />

              {/* Nút tiện ích bên phải */}
              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                {canEditTeams && (
                  <button
                    type="button"
                    onClick={() => {
                      capTheAudio.playButtonPop();
                      setEditingTeams((prev) => !prev);
                    }}
                    className="h-8 sm:h-9 lg:h-10 px-2 sm:px-2.5 rounded-xl bg-orange-50 hover:bg-orange-100 border border-orange-200 text-orange-900 font-display font-extrabold text-xs inline-flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden lg:inline">Tên đội</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => requestActionWithConfirm({ type: 'restart' })}
                  className="h-8 sm:h-9 lg:h-10 px-2 sm:px-2.5 lg:px-3 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-950 font-display font-extrabold text-xs lg:text-sm inline-flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 lg:w-4 lg:h-4 shrink-0" />
                  <span>Chơi lại</span>
                </button>

                <button
                  type="button"
                  onClick={() => requestActionWithConfirm({ type: 'back_guide' })}
                  className="h-8 sm:h-9 lg:h-10 px-2 sm:px-2.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-sky-900 font-display font-extrabold text-xs lg:text-sm inline-flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <PlayCircle className="w-4 h-4 text-sky-600 shrink-0" />
                  <span className="hidden xl:inline">Hướng dẫn</span>
                </button>

                <GameVolumeControl
                  soundEnabled={soundEnabled}
                  onToggleSound={handleSoundToggle}
                  tone="sky"
                />
                {!isGameFinished && (
                  <PauseGameButton
                    showLabel
                    className="!h-8 sm:!h-9"
                    onClick={() => {
                      capTheAudio.playButtonPop();
                      pauseCtrl.pauseGame();
                    }}
                  />
                )}
              </div>
            </header>

            {/* Ô chỉnh tên 2 đội (chỉ hiện trước lượt lật đầu tiên khi giáo viên bật) */}
            {editingTeams && canEditTeams && (
              <div className="shrink-0 rounded-xl bg-orange-50/90 border border-orange-200 px-3 py-1.5 flex items-center justify-center gap-3">
                <label className="flex items-center gap-1.5 text-xs font-extrabold text-orange-900">
                  <span>Đội 1:</span>
                  <input
                    type="text"
                    maxLength={18}
                    value={team1Name}
                    onChange={(e) => setTeam1Name(e.target.value)}
                    className="w-32 px-2 py-1 rounded-lg bg-white border border-orange-300 text-xs font-bold text-slate-900"
                  />
                </label>
                <label className="flex items-center gap-1.5 text-xs font-extrabold text-sky-900">
                  <span>Đội 2:</span>
                  <input
                    type="text"
                    maxLength={18}
                    value={team2Name}
                    onChange={(e) => setTeam2Name(e.target.value)}
                    className="w-32 px-2 py-1 rounded-lg bg-white border border-sky-300 text-xs font-bold text-slate-900"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    capTheAudio.playButtonPop();
                    setEditingTeams(false);
                  }}
                  className="px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white font-display font-black text-xs cursor-pointer"
                >
                  Xong
                </button>
              </div>
            )}

            {/* THÂN CHÍNH 3 CỘT: TRÁI (~15%) – GIỮA BÀN THẺ (~70%) – PHẢI (~15%) */}
            <div className="flex-1 min-h-0 grid grid-cols-[minmax(142px,15%)_minmax(0,1fr)_minmax(142px,15%)] gap-1.5 sm:gap-2">
              {/* CỘT TRÁI: BÉ / ĐỘI GÀ CON (ĐỎ CAM) + HỘP THU THẺ */}
              <aside
                className={`min-h-0 rounded-xl lg:rounded-2xl border-2 p-1.5 sm:p-2 lg:p-2.5 flex flex-col gap-1.5 lg:gap-2 transition-all ${getPlayerCardFrameClasses(
                  'left',
                  turn === 'left',
                  phase === 'finished'
                )}`}
              >
                <div className="flex flex-col items-center text-center gap-1 shrink-0">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 lg:w-16 lg:h-16 flex items-center justify-center">
                    {selectedMode === 'vs_tobi' ? (
                      <StudentAvatarSvg className="w-full h-full" />
                    ) : (
                      <ChickTeamSvg className="w-full h-full" />
                    )}
                  </div>
                  <h2
                    className={`font-display font-black text-sm lg:text-base xl:text-lg ${CLASSROOM_SIDE_THEME.left.nameText} leading-tight truncate max-w-full`}
                  >
                    {leftName}
                  </h2>
                  <PlayerTurnBadge
                    side="left"
                    mode={selectedMode ?? 'vs_tobi'}
                    isActive={turn === 'left'}
                    finished={phase === 'finished'}
                    customName={leftName}
                  />
                </div>

                <CollectionBox
                  pairs={leftPairs}
                  targetPairs={TARGET_PAIRS_TO_WIN}
                  side="left"
                  isHighlighted={turn === 'left' && phase !== 'finished'}
                  isAdvanced={isAdvanced}
                />
              </aside>

              {/* CỘT GIỮA: PHẢN HỒI TOBI + NHÓM THẺ HỒNG (TRÊN) + NHÓM THẺ XANH (DƯỚI) */}
              <section
                aria-label={isAdvanced ? 'Khu vực 10 tấm thẻ anh em nâng cao' : 'Khu vực 20 tấm thẻ anh em'}
                className="min-h-0 flex flex-col gap-1.5 lg:gap-2"
              >
                {/* Dải phản hồi cố định chiều cao (tuyệt đối không làm nhảy bàn thẻ) */}
                <div
                  className={`h-10 sm:h-11 lg:h-12 shrink-0 rounded-xl lg:rounded-2xl border-2 px-2.5 lg:px-3.5 flex items-center justify-between gap-2 transition-colors ${
                    isPairMatchedState
                      ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                      : isPairMismatchedState
                        ? 'bg-amber-50 border-amber-300 text-amber-950'
                        : phase === 'tobi_thinking'
                          ? 'bg-sky-50 border-sky-300 text-sky-950'
                          : 'bg-white/95 border-sky-200 text-sky-950'
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <TobiHintInlineBar
                      banner={learningFb.banner}
                      hintContext={activeHintContext}
                      defaultPrompt={tobiMessage}
                      isPaused={pauseCtrl.isPaused}
                      onToggleHelper={setLearningHelperOpen}
                      compact
                      popoverPosition="bottom"
                    />
                  </div>

                  {matchEquations.length > 0 && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      {matchEquations.map((eq, idx) => (
                        <span
                          key={eq}
                          className={`px-2 lg:px-2.5 py-0.5 lg:py-1 rounded-xl font-display font-black text-xs sm:text-sm lg:text-base tabular-nums whitespace-nowrap shadow-xs animate-star-pop ${
                            idx === 0
                              ? 'bg-emerald-500 text-white'
                              : 'bg-teal-600 text-white'
                          }`}
                        >
                          {eq}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* NHÓM 1 (TRÊN): THẺ MÀU HỒNG */}
                <div
                  className={`flex-1 min-h-0 rounded-xl lg:rounded-2xl bg-pink-50/75 border-2 border-pink-200/90 ${
                    isAdvanced ? 'p-2 sm:p-2.5 lg:p-3.5' : 'p-1.5 sm:p-2 lg:p-2.5'
                  } flex flex-col gap-1 lg:gap-2`}
                >
                  <div className="flex items-center justify-between px-1 shrink-0">
                    <span className="font-display font-black text-[11px] sm:text-xs lg:text-sm text-pink-800 tracking-wide">
                      {isAdvanced ? 'NHÓM THẺ PHÉP TÍNH 1' : 'NHÓM THẺ PHÉP CỘNG'}
                    </span>
                    <span className="font-display font-bold text-[11px] sm:text-xs lg:text-sm text-pink-700 tabular-nums">
                      Còn {pinkCards.filter((c) => !c.collected).length}/{pinkCards.length} thẻ
                    </span>
                  </div>
                  {isDeckValid && renderCardGrid(pinkCards, 'pink')}
                </div>

                {/* NHÓM 2 (DƯỚI): THẺ MÀU XANH DƯƠNG */}
                <div
                  className={`flex-1 min-h-0 rounded-xl lg:rounded-2xl bg-sky-50/75 border-2 border-sky-200/90 ${
                    isAdvanced ? 'p-2 sm:p-2.5 lg:p-3.5' : 'p-1.5 sm:p-2 lg:p-2.5'
                  } flex flex-col gap-1 lg:gap-2`}
                >
                  <div className="flex items-center justify-between px-1 shrink-0">
                    <span className="font-display font-black text-[11px] sm:text-xs lg:text-sm text-sky-800 tracking-wide">
                      {isAdvanced ? 'NHÓM THẺ PHÉP TÍNH 2' : 'NHÓM THẺ KẾT QUẢ'}
                    </span>
                    <span className="font-display font-bold text-[11px] sm:text-xs lg:text-sm text-sky-700 tabular-nums">
                      Còn {blueCards.filter((c) => !c.collected).length}/{blueCards.length} thẻ
                    </span>
                  </div>
                  {isDeckValid && renderCardGrid(blueCards, 'blue')}
                </div>
              </section>

              {/* CỘT PHẢI: TOBI / ĐỘI THỎ TRẮNG (XANH DƯƠNG) + HỘP THU THẺ */}
              <aside
                className={`min-h-0 rounded-xl lg:rounded-2xl border-2 p-1.5 sm:p-2 lg:p-2.5 flex flex-col gap-1.5 lg:gap-2 transition-all ${getPlayerCardFrameClasses(
                  'right',
                  turn === 'right',
                  phase === 'finished'
                )}`}
              >
                <div className="flex flex-col items-center text-center gap-1 shrink-0">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 lg:w-16 lg:h-16 flex items-center justify-center">
                    {selectedMode === 'vs_tobi' ? (
                      <TobiVectorSvg
                        mood={
                          phase === 'tobi_thinking'
                            ? 'encourage'
                            : winner === 'right'
                              ? 'complete'
                              : 'welcome'
                        }
                      />
                    ) : (
                      <BunnyTeamSvg className="w-full h-full" />
                    )}
                  </div>
                  <h2
                    className={`font-display font-black text-sm lg:text-base xl:text-lg ${CLASSROOM_SIDE_THEME.right.nameText} leading-tight truncate max-w-full`}
                  >
                    {rightName}
                  </h2>
                  <PlayerTurnBadge
                    side="right"
                    mode={selectedMode ?? 'vs_tobi'}
                    isActive={turn === 'right'}
                    finished={phase === 'finished'}
                    isThinking={phase === 'tobi_thinking'}
                    customName={rightName}
                  />
                </div>

                <CollectionBox
                  pairs={rightPairs}
                  targetPairs={TARGET_PAIRS_TO_WIN}
                  side="right"
                  isHighlighted={turn === 'right' && phase !== 'finished'}
                  isAdvanced={isAdvanced}
                />
              </aside>
            </div>
          </div>
        </div>
      ) : (
        /* ===================================================================
            BỐ CỤC THÍCH ỨNG TRÊN ĐIỆN THOẠI DỌC + GỢI Ý XOAY NGANG
           =================================================================== */
        <div
          data-game-paused={pauseCtrl.isPaused ? 'true' : 'false'}
          inert={pauseCtrl.isPaused || undefined}
          className="nhat-trung-viewport w-full h-full max-w-2xl mx-auto flex flex-col p-2 sm:p-3 gap-1.5 sm:gap-2 overflow-hidden"
        >
          {/* Gợi ý xoay ngang thân thiện */}
          {isPhonePortrait && (
            <ClassroomPortraitBanner message="Xoay ngang điện thoại để xem thẻ to và rõ hơn nhé!" />
          )}

          {/* Thanh điều khiển gọn */}
          <div className="flex items-center justify-between gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => requestActionWithConfirm({ type: 'back_library' })}
              className="h-9 px-2.5 rounded-xl bg-white border border-sky-200 text-slate-800 font-display font-extrabold text-xs inline-flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4 text-sky-600" />
              <span>Quay lại</span>
            </button>

            <span className="font-display font-black text-xs text-sky-950 truncate">
              CẶP TẤM THẺ ANH EM
            </span>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => requestActionWithConfirm({ type: 'restart' })}
                aria-label="Chơi lại"
                className="w-9 h-9 rounded-xl bg-amber-100 border border-amber-300 text-amber-950 inline-flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleSoundToggle}
                aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
                className="w-9 h-9 rounded-xl bg-white border border-sky-200 text-sky-800 inline-flex items-center justify-center cursor-pointer"
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              {!isGameFinished && (
                <PauseGameButton
                  onClick={() => {
                    capTheAudio.playButtonPop();
                    pauseCtrl.pauseGame();
                  }}
                />
              )}
            </div>
          </div>

          {/* Thanh điểm 2 bên trên điện thoại dọc (Đỏ cam vs Xanh dương) */}
          <div className="grid grid-cols-2 gap-2 shrink-0">
            <div
              className={`rounded-xl border-2 px-2.5 py-1.5 flex items-center justify-between transition-all ${getPlayerCardFrameClasses(
                'left',
                turn === 'left',
                phase === 'finished'
              )}`}
            >
              <span className="font-display font-black text-xs text-orange-950 truncate">
                {leftName}
              </span>
              <span className="px-2 py-0.5 rounded-lg bg-orange-100 text-orange-900 font-display font-black text-xs tabular-nums">
                {leftPairs.length}/{TARGET_PAIRS_TO_WIN}
              </span>
            </div>

            <div
              className={`rounded-xl border-2 px-2.5 py-1.5 flex items-center justify-between transition-all ${getPlayerCardFrameClasses(
                'right',
                turn === 'right',
                phase === 'finished'
              )}`}
            >
              <span className="font-display font-black text-xs text-sky-950 truncate">
                {rightName}
              </span>
              <span className="px-2 py-0.5 rounded-lg bg-sky-100 text-sky-900 font-display font-black text-xs tabular-nums">
                {rightPairs.length}/{TARGET_PAIRS_TO_WIN}
              </span>
            </div>
          </div>

          {/* Phản hồi TOBI */}
          <div className="rounded-xl bg-white border-2 border-sky-200 px-2.5 py-2 flex items-center justify-between gap-2 shrink-0 flex-wrap">
            <div className="flex-1 min-w-0">
              <TobiHintInlineBar
                banner={learningFb.banner}
                hintContext={activeHintContext}
                defaultPrompt={tobiMessage}
                isPaused={pauseCtrl.isPaused}
                onToggleHelper={setLearningHelperOpen}
                compact
                popoverPosition="bottom"
              />
            </div>
            {matchEquations.length > 0 && (
              <div className="flex items-center gap-1">
                {matchEquations.map((eq, idx) => (
                  <span
                    key={eq}
                    className={`px-2 py-0.5 rounded-lg text-white font-display font-black text-xs whitespace-nowrap ${
                      idx === 0 ? 'bg-emerald-500' : 'bg-teal-600'
                    }`}
                  >
                    {eq}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Nhóm thẻ hồng */}
          <div className="rounded-2xl bg-pink-50/80 border-2 border-pink-200 p-1.5 sm:p-2 flex flex-col gap-1 flex-1 min-h-0 overflow-hidden">
            <span className="font-display font-black text-[11px] text-pink-800 shrink-0">
              {isAdvanced ? 'NHÓM THẺ PHÉP TÍNH 1' : 'NHÓM THẺ PHÉP CỘNG'}
            </span>
            {isDeckValid && renderCardGrid(pinkCards, 'pink', true)}
          </div>

          {/* Nhóm thẻ xanh */}
          <div className="rounded-2xl bg-sky-50/80 border-2 border-sky-200 p-1.5 sm:p-2 flex flex-col gap-1 flex-1 min-h-0 overflow-hidden">
            <span className="font-display font-black text-[11px] text-sky-800 shrink-0">
              {isAdvanced ? 'NHÓM THẺ PHÉP TÍNH 2' : 'NHÓM THẺ KẾT QUẢ'}
            </span>
            {isDeckValid && renderCardGrid(blueCards, 'blue', true)}
          </div>
        </div>
      )}

      {/* ===================================================================
          HỘP THOẠI XÁC NHẬN KHI ĐANG CHƠI DỞ
         =================================================================== */}
      {pendingConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white border-2 border-sky-200 p-5 shadow-2xl text-center space-y-4">
            <div className="w-16 h-16 mx-auto">
              <TobiVectorSvg mood="encourage" />
            </div>
            <h2 className="font-display font-black text-xl text-slate-900">
              {pendingConfirm.type === 'restart'
                ? 'Bắt đầu ván mới?'
                : 'Rời ván chơi hiện tại?'}
            </h2>
            <p className="text-sm font-semibold text-slate-600">
              {pendingConfirm.type === 'restart'
                ? `Tất cả ${isAdvanced ? 10 : 20} tấm thẻ sẽ được xáo trộn lại và bắt đầu từ đầu nhé!`
                : 'Tiến trình của ván chơi này sẽ không được lưu lại.'}
            </p>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  capTheAudio.playButtonPop();
                  setPendingConfirm(null);
                }}
                className="min-h-[44px] rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-display font-extrabold text-sm cursor-pointer"
              >
                Tiếp tục chơi
              </button>
              <button
                type="button"
                onClick={confirmPending}
                className="min-h-[44px] rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-display font-black text-sm cursor-pointer"
              >
                Đồng ý
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          MÀN HÌNH KẾT THÚC ĐỒNG BỘ (GHI NHỚ THẺ ANH EM – KHÔNG PHẠT LỖI)
         =================================================================== */}
      <GameResultScreen
        open={phase === 'finished' && Boolean(winner)}
        gameId={game.id}
        gameTitle="CẶP TẤM THẺ ANH EM"
        level={selectedLevel}
        mode={selectedMode ?? 'vs_tobi'}
        outcome={winner === 'right' ? 'right' : 'left'}
        leftSide={{
          name: leftName,
          avatar:
            selectedMode === 'vs_tobi' ? (
              <StudentAvatarSvg className="w-6 h-6" />
            ) : (
              <ChickTeamSvg className="w-6 h-6" />
            ),
          countLabel: `${leftPairs.length}/${TARGET_PAIRS_TO_WIN} cặp thẻ`,
        }}
        rightSide={{
          name: rightName,
          avatar:
            selectedMode === 'vs_tobi' ? (
              <TobiMascot mood="welcome" size="xs" className="!w-6 !h-6" />
            ) : (
              <BunnyTeamSvg className="w-6 h-6" />
            ),
          countLabel: `${rightPairs.length}/${TARGET_PAIRS_TO_WIN} cặp thẻ`,
        }}
        learningStats={{
          evaluatedTasks: leftPairs.length,
          firstTryCorrectTasks: leftPairs.length,
          activeElapsedMs: finalActiveElapsedMsRef.current,
          hideErrorMetric: true,
          memoryPairsLabel: `${leftPairs.length}/${TARGET_PAIRS_TO_WIN} cặp`,
        }}
        starsEarned={earnedStars}
        bestStarsBefore={
          matchReward?.previousBestStars ?? progress?.[selectedLevel]?.bestStars ?? 0
        }
        isFirstCompletion={(progress?.[selectedLevel]?.plays ?? 0) === 0}
        reward={matchReward}
        soundEnabled={soundEnabled}
        accentHex={game.theme.accentHex}
        onReplay={() => {
          capTheAudio.playButtonPop();
          if (selectedMode) startFreshMatch(selectedLevel, selectedMode);
        }}
        onViewAchievements={
          onViewAchievements
            ? () => {
                stopGuideVideo();
                sessionTokenRef.current += 1;
                resetAndClearAll();
                capTheAudio.stopAll();
                capTheAudio.playButtonPop();
                onViewAchievements();
              }
            : undefined
        }
        onChangeLevel={() => {
          capTheAudio.playButtonPop();
          sessionTokenRef.current += 1;
          resetAndClearAll();
          capTheAudio.stopAll();
          setStage('choose_level');
        }}
        onExploreOtherGames={handleBackToLibrary}
      />

      <PauseGameModal
        isOpen={pauseCtrl.isPaused}
        onResume={() => {
          capTheAudio.playButtonPop();
          pauseCtrl.resumeGame();
        }}
        onConfirmRestart={() => {
          capTheAudio.playButtonPop();
          if (selectedMode) startFreshMatch(selectedLevel, selectedMode);
        }}
        onConfirmExit={() => {
          stopGuideVideo();
          capTheAudio.playButtonPop();
          sessionTokenRef.current += 1;
          resetAndClearAll();
          capTheAudio.stopAll();
          onBackLibrary(game.volume);
        }}
      />
      <AudioUnlockPrompt soundEnabled={soundEnabled} />
    </div>
  );
}
