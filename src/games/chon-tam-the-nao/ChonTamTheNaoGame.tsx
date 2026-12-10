import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  Dices,
  Play,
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
import { BunnyTeamSvg, ChickTeamSvg, StudentAvatarSvg } from '../nhat-trung/EggVisuals';
import {
  calculateStudentFirstTryStars,
  createMatchId,
  type RecordCompletionOptions,
} from '../../utils/achievements';
import type { HintContext } from '../../utils/hintSystemData';
import { useLearningFeedbackController } from '../../utils/learningFeedback';
import {
  createSmartDiceTracker,
  markSmartDiceCollectionProgress,
  resetSmartDiceTracker,
  type SmartDiceTracker,
} from '../../utils/smartDice';
import { useGameBgm } from '../../utils/bgmEngine';
import { useGuideVideoMusic } from '../../utils/guideVideoMusic';
import { usePausableGameController } from '../../utils/gamePauseController';
import { useViewportLayout } from '../../utils/useViewportLayout';
import { chonTheAudio } from './chonTheAudio';
import {
  getMagicCardsForLevel,
  getMatchingFaceUpCards,
  pickDifferentDiceFace,
  rollSmartCardDie,
  TARGET_CARDS_TO_WIN,
  validateAdvancedChonTheDataIntegrity,
  validateChonTheDataIntegrity,
} from './chonTheData';
import { CardStarMeter, MagicExpressionCard, PinkDice3D } from './ChonTheVisuals';
import type {
  ChonTheDiceMotion,
  ChonTheGameMode,
  ChonTheGamePhase,
  ChonTheOutcome,
  ChonThePlayerSide,
  MagicCardSpec,
} from './types';

interface ChonTamTheNaoGameProps {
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
  | { type: 'back_library' };

const CORRECT_PRAISES = [
  'Chính xác! Bé giỏi quá!',
  'Tuyệt vời! Bé đã chọn đúng!',
  'Hoan hô! Thêm một tấm thẻ nữa!',
  'Bé tính nhẩm thật giỏi!',
] as const;

const ADVANCED_CORRECT_PRAISES = [
  'Tuyệt vời! Bé đã tìm đúng số còn thiếu!',
  'Chính xác! Bé giỏi quá!',
  'Hoan hô! Thêm một tấm thẻ nữa!',
  'Bé tính nhẩm thật tài!',
] as const;

/**
 * Quy chuẩn thời gian gieo xúc xắc chậm rãi & đồng nhất (~7 giây):
 * - Chờ lượt TOBI trước khi gieo: 1000ms
 * - Giai đoạn 1: Xúc xắc hồng lăn xoay 3000ms + tiếng lộc cộc
 * - Giai đoạn 2: Giảm tốc từ từ 1000ms (3000 -> 4000ms) + dừng đúng mặt + tiếng Ting!
 * - Giai đoạn 3: Giữ kết quả ít nhất 3000ms (4000 -> 7000ms) để học sinh đếm số chấm
 * - Giai đoạn 4 (7000ms): Hiển thị nhiệm vụ và mở khóa 12 tấm thẻ còn ngửa
 */
const TOBI_PREPARE_MS = 1000;
const ROLL_FACE_CHANGE_MS = [0, 250, 520, 800, 1100, 1420, 1760, 2120, 2500, 2900] as const;
const ROLL_DECELERATE_AT_MS = 3000;
const ROLL_DECEL_FACE_1_MS = 3360;
const ROLL_DECEL_FACE_2_MS = 3700;
const ROLL_STOP_AT_MS = 4000;
const RESULT_HOLD_MS = 3000;
const TOBI_THINK_MS = 2200;
const CORRECT_OBSERVE_MS = 1550;
const ADVANCED_CORRECT_OBSERVE_MS = 2000;
const FLIP_SETTLE_MS = 560;
const VICTORY_MODAL_DELAY_MS = 420;

export function ChonTamTheNaoGame({
  game,
  progress,
  soundEnabled,
  onToggleSound,
  onBackLibrary,
  onViewAchievements,
  onRecordCompletion,
}: ChonTamTheNaoGameProps) {
  const [stage, setStage] = useState<ScreenStage>('guide');
  const [selectedLevel, setSelectedLevel] = useState<DifficultyLevel>('basic');
  const [selectedMode, setSelectedMode] = useState<ChonTheGameMode | null>(null);

  const { isPortrait, isPhonePortrait } = useViewportLayout();
  const guideVideoRef = useRef<HTMLVideoElement | null>(null);
  const [guideVideoStarted, setGuideVideoStarted] = useState<boolean>(false);
  const [guideVideoEnded, setGuideVideoEnded] = useState<boolean>(false);
  const [learningInfoOpen, setLearningInfoOpen] = useState<boolean>(false);
  const guideVideoAsset = useMemo(() => getMediaAsset(game.guideVideoKey), [game.guideVideoKey]);
  const boardCards = useMemo(() => getMagicCardsForLevel(selectedLevel), [selectedLevel]);
  const isDataValid = useMemo(
    () =>
      selectedLevel === 'advanced'
        ? validateAdvancedChonTheDataIntegrity()
        : validateChonTheDataIntegrity(),
    [selectedLevel]
  );

  // Trạng thái ván chơi
  const [phase, setPhase] = useState<ChonTheGamePhase>('ready_to_roll');
  const [diceMotion, setDiceMotion] = useState<ChonTheDiceMotion>('idle');
  const [turn, setTurn] = useState<ChonThePlayerSide>('left');
  const [turnId, setTurnId] = useState<number>(0);

  const [dieFace, setDieFace] = useState<number>(1);
  const [rolledValue, setRolledValue] = useState<number | null>(null);
  const [dieJustLanded, setDieJustLanded] = useState<boolean>(false);

  // Quản lý trạng thái sở hữu & úp thẻ cố định vị trí theo ID thẻ
  const [cardOwners, setCardOwners] = useState<Record<string, ChonThePlayerSide | null>>({});
  const [leftCount, setLeftCount] = useState<number>(0);
  const [rightCount, setRightCount] = useState<number>(0);

  // Hiệu ứng chọn đúng / nhắc nhẹ khi chọn sai
  const [pendingCorrectCard, setPendingCorrectCard] = useState<MagicCardSpec | null>(null);
  const [wrongCardId, setWrongCardId] = useState<string | null>(null);
  const [wrongPromptVisible, setWrongPromptVisible] = useState<boolean>(false);
  const [correctPraise, setCorrectPraise] = useState<string | null>(null);

  const [isTobiThinking, setIsTobiThinking] = useState<boolean>(false);
  const [tobiMood, setTobiMood] = useState<FeedbackMood>('welcome');
  const [statusBanner, setStatusBanner] = useState<string>(
    'Nhấn GIEO XÚC XẮC để tìm tấm thẻ thích hợp nhé!'
  );

  const [outcome, setOutcome] = useState<ChonTheOutcome | null>(null);
  const [earnedStars, setEarnedStars] = useState<number>(1);
  const [matchReward, setMatchReward] = useState<MatchCompletionReward | null>(null);

  useGameBgm(game.id, stage, phase === 'finished' || Boolean(outcome));
  useGuideVideoMusic(game.guideVideoKey, guideVideoRef, stage === 'guide', soundEnabled);
  const pauseCtrl = usePausableGameController();
  const { clearTimeoutTask, scheduleTimeout: schedulePauseTask } = pauseCtrl;
  const learningFb = useLearningFeedbackController();
  const {
    recordCorrectAttempt: recordLearningCorrect,
    recordWrongAttempt: recordLearningWrong,
    setHelperOpen: setLearningHelperOpen,
    clearBanner: clearLearningBanner,
    clearSideTask: clearLearningSideTask,
    resetMatch: resetLearningMatch,
    getStatsSnapshot: getLearningStatsSnapshot,
  } = learningFb;
  const [hasRolledInMatch, setHasRolledInMatch] = useState<boolean>(false);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmAction | null>(null);

  // Refs bảo vệ timer, Smart Dice và chống nhấn đúp trong lượt
  const matchSessionRef = useRef<number>(0);
  const rolledTurnIdRef = useRef<number>(-1);
  const levelRef = useRef<DifficultyLevel>('basic');
  const modeRef = useRef<ChonTheGameMode | null>(null);
  const phaseRef = useRef<ChonTheGamePhase>('ready_to_roll');
  const turnRef = useRef<ChonThePlayerSide>('left');
  const rolledValueRef = useRef<number | null>(null);
  const flippedIdsRef = useRef<string[]>([]);
  const leftCountRef = useRef<number>(0);
  const rightCountRef = useRef<number>(0);
  const studentEvaluatedTasksRef = useRef<number>(0);
  const studentFirstTryCorrectRef = useRef<number>(0);
  const taskWrongAttemptRef = useRef<boolean>(false);
  const taskCounterRef = useRef<number>(0);
  const currentTaskKeyRef = useRef<string>('');
  const finalActiveElapsedMsRef = useRef<number>(0);
  const matchIdRef = useRef<string>(createMatchId(game.id, 'basic'));
  const completionRecordedRef = useRef<boolean>(false);
  const smartDiceTrackerRef = useRef<SmartDiceTracker>(createSmartDiceTracker());
  const onRecordCompletionRef = useRef(onRecordCompletion);
  onRecordCompletionRef.current = onRecordCompletion;

  const handleSelectCardRef = useRef<(card: MagicCardSpec, initiatedByTobi?: boolean) => void>(
    () => {}
  );

  const clearAllTimers = pauseCtrl.clearAllTimers;
  const resetAndClearAll = pauseCtrl.resetAndClearAll;

  const scheduleTimeout = useCallback(
    (fn: () => void, ms: number) => {
      const capturedSession = matchSessionRef.current;
      return schedulePauseTask(() => {
        if (matchSessionRef.current !== capturedSession) return;
        fn();
      }, ms);
    },
    [schedulePauseTask]
  );

  const stopGuideVideo = useCallback(() => {
    const vid = guideVideoRef.current;
    if (vid) {
      try {
        vid.pause();
        vid.currentTime = 0;
      } catch {
        // Bỏ qua lỗi media khi unmount
      }
    }
    setGuideVideoStarted(false);
    setGuideVideoEnded(false);
  }, []);

  useEffect(() => {
    if (stage !== 'guide') {
      stopGuideVideo();
      setLearningInfoOpen(false);
    }
  }, [stage, stopGuideVideo]);

  useEffect(() => {
    chonTheAudio.setEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  useEffect(() => {
    return () => {
      matchSessionRef.current += 1;
      resetAndClearAll();
      stopGuideVideo();
      chonTheAudio.stopAll();
      resetSmartDiceTracker(smartDiceTrackerRef.current);
    };
  }, [resetAndClearAll, stopGuideVideo]);

  const getPlayerName = useCallback(
    (mode: ChonTheGameMode | null, side: ChonThePlayerSide): string => {
      if (mode === 'two_teams') {
        return side === 'left' ? 'Đội Gà Con' : 'Đội Thỏ Trắng';
      }
      return side === 'left' ? 'Bé' : 'TOBI';
    },
    []
  );

  const leftName = getPlayerName(selectedMode, 'left');
  const rightName = getPlayerName(selectedMode, 'right');
  const flippedCount = leftCount + rightCount;
  const remainingCardsCount = boardCards.length - flippedCount;
  const isTobiTurn = selectedMode === 'vs_tobi' && turn === 'right';

  const triggerVictory = useCallback(
    (mode: ChonTheGameMode, winnerSide: ChonThePlayerSide, leftVal: number, rightVal: number) => {
      finalActiveElapsedMsRef.current = pauseCtrl.getActiveElapsedMs();
      clearAllTimers();
      clearLearningBanner();
      phaseRef.current = 'finished';
      setPhase('finished');
      setDiceMotion('idle');
      setIsTobiThinking(false);
      setPendingCorrectCard(null);
      setWrongCardId(null);
      setTobiMood(mode === 'vs_tobi' && winnerSide === 'right' ? 'encourage' : 'complete');

      const winName = getPlayerName(mode, winnerSide);
      setStatusBanner(
        mode === 'vs_tobi'
          ? winnerSide === 'left'
            ? 'CHÚC MỪNG! BẠN ĐÃ ÚP ĐƯỢC 6 TẤM THẺ!'
            : 'TOBI đã úp đủ 6 tấm thẻ! Bé đã rất cố gắng!'
          : `${winName} đã úp được ${TARGET_CARDS_TO_WIN} tấm thẻ và giành chiến thắng!`
      );
      chonTheAudio.playVictoryFanfare();

      if (mode === 'vs_tobi') {
        const snap = getLearningStatsSnapshot();
        const stars = calculateStudentFirstTryStars({
          evaluatedTasks: snap.evaluatedTasks || studentEvaluatedTasksRef.current,
          firstTryCorrectTasks:
            snap.evaluatedTasks > 0 ? snap.firstTryCorrectTasks : studentFirstTryCorrectRef.current,
        });
        setEarnedStars(stars);
        if (!completionRecordedRef.current) {
          completionRecordedRef.current = true;
          const reward = onRecordCompletionRef.current(game.id, levelRef.current, stars, {
            matchId: matchIdRef.current,
            didWin: winnerSide === 'left',
          });
          setMatchReward(reward ?? null);
        }
      }

      scheduleTimeout(() => {
        setOutcome({
          winner: winnerSide,
          leftCount: leftVal,
          rightCount: rightVal,
        });
      }, VICTORY_MODAL_DELAY_MS);
    },
    [clearAllTimers, clearLearningBanner, game.id, getLearningStatsSnapshot, getPlayerName, pauseCtrl, scheduleTimeout]
  );

  const switchToNextTurn = useCallback(
    (nextTurn: ChonThePlayerSide, mode: ChonTheGameMode) => {
      if (phaseRef.current === 'finished') return;

      turnRef.current = nextTurn;
      phaseRef.current = 'ready_to_roll';
      rolledValueRef.current = null;
      clearLearningBanner();
      clearLearningSideTask(nextTurn);

      setTurn(nextTurn);
      setPhase('ready_to_roll');
      setDiceMotion('idle');
      setRolledValue(null);
      setDieJustLanded(false);
      setPendingCorrectCard(null);
      setWrongCardId(null);
      setWrongPromptVisible(false);
      setCorrectPraise(null);
      setIsTobiThinking(false);
      setTurnId((prev) => prev + 1);
      setTobiMood('encourage');
      chonTheAudio.playTurnSwitch();

      const nextName = getPlayerName(mode, nextTurn);
      if (mode === 'vs_tobi' && nextTurn === 'right') {
        setStatusBanner('ĐẾN LƯỢT TOBI!');
      } else {
        setStatusBanner(`Đến lượt ${nextName}! Hãy nhấn GIEO XÚC XẮC nhé!`);
      }
    },
    [clearLearningBanner, clearLearningSideTask, getPlayerName]
  );

  const startFreshMatch = useCallback(
    (mode: ChonTheGameMode, levelOverride?: DifficultyLevel) => {
      const activeLevel = levelOverride ?? levelRef.current;
      matchSessionRef.current += 1;
      stopGuideVideo();
      resetAndClearAll();
      chonTheAudio.stopAll();

      levelRef.current = activeLevel;
      modeRef.current = mode;
      phaseRef.current = 'ready_to_roll';
      turnRef.current = 'left';
      rolledValueRef.current = null;
      rolledTurnIdRef.current = -1;
      flippedIdsRef.current = [];
      leftCountRef.current = 0;
      rightCountRef.current = 0;
      studentEvaluatedTasksRef.current = 0;
      studentFirstTryCorrectRef.current = 0;
      taskWrongAttemptRef.current = false;
      taskCounterRef.current = 0;
      currentTaskKeyRef.current = '';
      finalActiveElapsedMsRef.current = 0;
      resetLearningMatch();
      matchIdRef.current = createMatchId(game.id, activeLevel);
      completionRecordedRef.current = false;
      resetSmartDiceTracker(smartDiceTrackerRef.current);

      setSelectedLevel(activeLevel);
      setSelectedMode(mode);
      setStage('playing');
      setPhase('ready_to_roll');
      setDiceMotion('idle');
      setTurn('left');
      setTurnId(1);
      setDieFace(1);
      setRolledValue(null);
      setDieJustLanded(false);
      setCardOwners({});
      setLeftCount(0);
      setRightCount(0);
      setPendingCorrectCard(null);
      setWrongCardId(null);
      setWrongPromptVisible(false);
      setCorrectPraise(null);
      setIsTobiThinking(false);
      setOutcome(null);
      setEarnedStars(1);
      setMatchReward(null);
      setHasRolledInMatch(false);
      setPendingConfirm(null);
      setTobiMood('welcome');
      setStatusBanner(
        mode === 'vs_tobi'
          ? activeLevel === 'advanced'
            ? 'Đến lượt Bé! Nhấn GIEO XÚC XẮC để tìm số còn thiếu nhé!'
            : 'Đến lượt Bé! Nhấn GIEO XÚC XẮC để cùng chọn tấm thẻ nhé!'
          : 'Đến lượt Đội Gà Con! Nhấn GIEO XÚC XẮC để bắt đầu nhé!'
      );
    },
    [game.id, resetAndClearAll, resetLearningMatch, stopGuideVideo]
  );

  /**
   * Xử lý khi người chơi (hoặc TOBI) chọn một tấm thẻ còn ngửa:
   * - Kiểm tra bằng giá trị số học (card.value === rolledValue), không dùng eval / so sánh chuỗi.
   * - Đúng: thẻ phát sáng + dấu tích xanh + nhạc vui + hiển thị phép tính hoàn chỉnh (~1.55s)
   *   -> Lật úp 3D sang màu người chơi -> tăng bộ đếm & sao -> kiểm tra đủ 6/6 thẻ -> chuyển lượt.
   * - Sai: thẻ lắc nhẹ + tiếng Boop + nhắc "Bé hãy tính lại và thử nhé!" -> giữ nguyên xúc xắc & lượt.
   */
  const handleSelectCard = useCallback(
    (card: MagicCardSpec, initiatedByTobi = false) => {
      if (pauseCtrl.isPausedRef.current) return;
      const mode = modeRef.current;
      const targetDotValue = rolledValueRef.current;
      if (!mode || targetDotValue === null || phaseRef.current !== 'selecting') return;

      const activeTurn = turnRef.current;
      if (mode === 'vs_tobi' && activeTurn === 'right' && !initiatedByTobi) return;
      if (flippedIdsRef.current.includes(card.id)) return;

      chonTheAudio.playCardTapClick();
      const isHumanActor = mode === 'two_teams' || (activeTurn === 'left' && !initiatedByTobi);
      const taskKey = currentTaskKeyRef.current || `chonthe-${activeTurn}-${targetDotValue}`;

      if (card.value === targetDotValue) {
        if (mode === 'vs_tobi' && activeTurn === 'left' && !initiatedByTobi) {
          studentEvaluatedTasksRef.current += 1;
          if (!taskWrongAttemptRef.current) {
            studentFirstTryCorrectRef.current += 1;
          }
        }
        const dynamicPraise = recordLearningCorrect({
          side: activeTurn,
          taskKey,
          isHuman: isHumanActor,
          countTowardsEval: isHumanActor,
        });
        // KHÓA NGAY LẬP TỨC chống nhấn chọn nhiều thẻ trong 1 lượt
        const isAdvanced = levelRef.current === 'advanced';
        phaseRef.current = 'flipping';
        markSmartDiceCollectionProgress(smartDiceTrackerRef.current);
        setPhase('flipping');
        setIsTobiThinking(false);
        setWrongCardId(null);
        setWrongPromptVisible(false);
        setTobiMood('correct');

        const praisePool = isAdvanced ? ADVANCED_CORRECT_PRAISES : CORRECT_PRAISES;
        const randomPraise =
          dynamicPraise ?? praisePool[Math.floor(Math.random() * praisePool.length)];
        const equationLabel = isAdvanced
          ? card.completedExpression ?? `${card.expression} (số ${card.value})`
          : `${card.expression} = ${card.value}`;
        const praiseText = initiatedByTobi
          ? `TOBI đã chọn thẻ ${equationLabel}!`
          : randomPraise;
        setCorrectPraise(praiseText);
        setStatusBanner(`${equationLabel}. ${praiseText}`);
        setPendingCorrectCard(card);
        chonTheAudio.playCorrectCardChime();

        // Bước 1: Giữ phép tính hoàn chỉnh & dấu tích xanh (~2s ở Nâng cao, ~1.55s ở Cơ bản) để học sinh quan sát
        scheduleTimeout(() => {
          if (phaseRef.current === 'finished') return;

          // Bước 2: Lật úp 3D sang mặt sau mang màu nhận diện người chơi + cộng điểm & sao
          const nextFlippedIds = [...flippedIdsRef.current, card.id];
          flippedIdsRef.current = nextFlippedIds;

          setPendingCorrectCard(null);
          setCardOwners((prev) => ({
            ...prev,
            [card.id]: activeTurn,
          }));
          chonTheAudio.playCardFlipAndStar();

          let updatedPlayerCards = 0;
          if (activeTurn === 'left') {
            leftCountRef.current += 1;
            updatedPlayerCards = leftCountRef.current;
            setLeftCount(updatedPlayerCards);
          } else {
            rightCountRef.current += 1;
            updatedPlayerCards = rightCountRef.current;
            setRightCount(updatedPlayerCards);
          }

          // Bước 3: Chờ hiệu ứng lật thẻ 3D hoàn tất rồi kiểm tra chiến thắng hoặc chuyển lượt
          scheduleTimeout(() => {
            if (phaseRef.current === 'finished') return;
            if (updatedPlayerCards >= TARGET_CARDS_TO_WIN) {
              triggerVictory(mode, activeTurn, leftCountRef.current, rightCountRef.current);
              return;
            }
            const nextSide: ChonThePlayerSide = activeTurn === 'left' ? 'right' : 'left';
            switchToNextTurn(nextSide, mode);
          }, FLIP_SETTLE_MS);
        }, isAdvanced ? ADVANCED_CORRECT_OBSERVE_MS : CORRECT_OBSERVE_MS);

        return;
      }

      // CHỌN SAI THẺ: lắc nhẹ thẻ, giữ nguyên mặt trước & xúc xắc, cho chọn lại + gợi ý 3 mức
      if (mode === 'vs_tobi' && activeTurn === 'left' && !initiatedByTobi) {
        taskWrongAttemptRef.current = true;
      }
      chonTheAudio.playWrongBoop();
      recordLearningWrong({
        side: activeTurn,
        taskKey,
        isHuman: isHumanActor,
        playSound: false,
      });
      setTobiMood('retry');
      setWrongCardId(card.id);
      setWrongPromptVisible(true);
      setStatusBanner('Bạn thử lại nhé!');

      scheduleTimeout(() => {
        setWrongCardId((curr) => (curr === card.id ? null : curr));
      }, 420);
    },
    [
      pauseCtrl.isPausedRef,
      recordLearningCorrect,
      recordLearningWrong,
      scheduleTimeout,
      switchToNextTurn,
      triggerVictory,
    ]
  );

  useEffect(() => {
    handleSelectCardRef.current = handleSelectCard;
  }, [handleSelectCard]);

  /**
   * Chu trình GIEO XÚC XẮC MÀU HỒNG (~7 giây):
   * - 0 -> 3000ms: Xúc xắc lăn xoay chậm rãi + tiếng lộc cộc
   * - 3000 -> 4000ms: Giảm tốc từ từ, dừng đúng giá trị hợp lệ của Smart Dice + tiếng Ting!
   * - 4000 -> 7000ms: Giữ nguyên mặt xúc xắc ít nhất 3 giây để học sinh đếm số chấm
   * - Từ 7000ms: Hiển thị "BÉ HÃY CHỌN TẤM THẺ THÍCH HỢP!" & mở khóa các thẻ còn ngửa
   */
  const executeRollDice = useCallback(
    (initiatedByTobi = false) => {
      if (pauseCtrl.isPausedRef.current) return;
      const mode = modeRef.current;
      if (!mode) return;
      if (phaseRef.current !== 'ready_to_roll') return;
      if (rolledTurnIdRef.current === turnId) return;

      const activeTurn = turnRef.current;
      if (mode === 'vs_tobi' && activeTurn === 'right' && !initiatedByTobi) return;
      if (mode === 'two_teams' && initiatedByTobi) return;

      chonTheAudio.unlock();
      rolledTurnIdRef.current = turnId;
      phaseRef.current = 'rolling';

      setPhase('rolling');
      setDiceMotion('rolling');
      setRolledValue(null);
      rolledValueRef.current = null;
      setDieJustLanded(false);
      setHasRolledInMatch(true);
      setPendingCorrectCard(null);
      setWrongCardId(null);
      setWrongPromptVisible(false);
      setCorrectPraise(null);

      // Thuật toán Smart Dice: chỉ gieo số chấm (1..6) còn ít nhất 1 thẻ ngửa tương ứng
      const activeLevel = levelRef.current;
      const chosenFace = rollSmartCardDie(
        flippedIdsRef.current,
        smartDiceTrackerRef.current,
        activeLevel
      );
      const actorName = getPlayerName(mode, activeTurn);
      setTobiMood('encourage');
      setStatusBanner(
        initiatedByTobi
          ? 'TOBI đang gieo xúc xắc màu hồng...'
          : `${actorName} đang gieo xúc xắc màu hồng...`
      );
      chonTheAudio.playSlowDiceRollSequence();

      let previewFace = dieFace;
      ROLL_FACE_CHANGE_MS.forEach((delayMs) => {
        scheduleTimeout(() => {
          previewFace = pickDifferentDiceFace(previewFace);
          setDieFace(previewFace);
        }, delayMs);
      });

      scheduleTimeout(() => {
        phaseRef.current = 'decelerating';
        setPhase('decelerating');
        setDiceMotion('decelerating');
      }, ROLL_DECELERATE_AT_MS);

      scheduleTimeout(() => {
        previewFace = pickDifferentDiceFace(previewFace);
        setDieFace(previewFace);
      }, ROLL_DECEL_FACE_1_MS);

      scheduleTimeout(() => {
        previewFace = pickDifferentDiceFace(chosenFace);
        setDieFace(previewFace);
      }, ROLL_DECEL_FACE_2_MS);

      scheduleTimeout(() => {
        phaseRef.current = 'holding_result';
        rolledValueRef.current = chosenFace;
        setPhase('holding_result');
        setDiceMotion('holding');
        setDieFace(chosenFace);
        setRolledValue(chosenFace);
        setDieJustLanded(true);
        chonTheAudio.playDiceStopTing();
        setTobiMood('encourage');

        setStatusBanner(`Xúc xắc dừng ở ${chosenFace} chấm. Cùng đếm số chấm nhé!`);

        scheduleTimeout(() => {
          if (phaseRef.current === 'finished') return;
          phaseRef.current = 'selecting';
          setPhase('selecting');

          if (mode === 'vs_tobi' && activeTurn === 'right') {
            setIsTobiThinking(true);
            setStatusBanner(
              activeLevel === 'advanced'
                ? `TOBI đang tìm thẻ có số còn thiếu bằng ${chosenFace}...`
                : `TOBI đang tìm thẻ có kết quả bằng ${chosenFace}...`
            );

            scheduleTimeout(() => {
              if (phaseRef.current !== 'selecting' || turnRef.current !== 'right') return;
              const matches = getMatchingFaceUpCards(
                chosenFace,
                flippedIdsRef.current,
                activeLevel
              );
              if (matches.length > 0) {
                const pick = matches[Math.floor(Math.random() * matches.length)];
                handleSelectCardRef.current(pick, true);
              }
            }, TOBI_THINK_MS);
          } else {
            taskWrongAttemptRef.current = false;
            taskCounterRef.current += 1;
            currentTaskKeyRef.current = `chonthe-${activeTurn}-${chosenFace}-${taskCounterRef.current}`;
            clearLearningBanner();
            setIsTobiThinking(false);
            setStatusBanner(
              activeLevel === 'advanced'
                ? `${actorName} hãy chọn 1 tấm thẻ có số cần điền là ${chosenFace}!`
                : `${actorName} hãy chọn 1 tấm thẻ có kết quả bằng ${chosenFace}!`
            );
          }
        }, RESULT_HOLD_MS);
      }, ROLL_STOP_AT_MS);
    },
    [clearLearningBanner, dieFace, getPlayerName, pauseCtrl.isPausedRef, scheduleTimeout, turnId]
  );

  // CHỈ DUY NHẤT TOBI trong chế độ CHƠI CÙNG TOBI được tự động gieo xúc xắc (sau 1 giây)
  useEffect(() => {
    if (stage !== 'playing') return;
    if (selectedMode !== 'vs_tobi') return;
    if (turn !== 'right') return;
    if (phase !== 'ready_to_roll') return;
    if (outcome) return;

    const capturedSession = matchSessionRef.current;
    const timer = schedulePauseTask(() => {
      if (matchSessionRef.current !== capturedSession) return;
      if (
        modeRef.current !== 'vs_tobi' ||
        turnRef.current !== 'right' ||
        phaseRef.current !== 'ready_to_roll'
      ) {
        return;
      }
      executeRollDice(true);
    }, TOBI_PREPARE_MS);

    return () => clearTimeoutTask(timer);
  }, [clearTimeoutTask, executeRollDice, outcome, phase, schedulePauseTask, selectedMode, stage, turn, turnId]);

  useEffect(() => {
    if (stage !== 'playing') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (pauseCtrl.isPausedRef.current) return;
      if (phaseRef.current === 'finished' || outcome || pendingConfirm) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      chonTheAudio.playButtonPop();
      pauseCtrl.pauseGame();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [outcome, pauseCtrl, pendingConfirm, stage]);

  const handleSoundToggle = () => {
    chonTheAudio.unlock();
    onToggleSound();
  };

  const handleBackToLibrary = () => {
    matchSessionRef.current += 1;
    stopGuideVideo();
    resetAndClearAll();
    chonTheAudio.stopAll();
    chonTheAudio.playButtonPop();
    onBackLibrary(game.volume);
  };

  const requestActionWithConfirm = (action: PendingConfirmAction) => {
    chonTheAudio.playButtonPop();
    if (!hasRolledInMatch || phase === 'finished') {
      executeConfirmedAction(action);
      return;
    }
    setPendingConfirm(action);
  };

  const executeConfirmedAction = (action: PendingConfirmAction) => {
    setPendingConfirm(null);
    if (action.type === 'restart') {
      if (selectedMode) startFreshMatch(selectedMode);
      return;
    }
    handleBackToLibrary();
  };

  const canHumanRoll =
    !pauseCtrl.isPaused &&
    phase === 'ready_to_roll' &&
    !outcome &&
    isDataValid &&
    !(selectedMode === 'vs_tobi' && turn === 'right');

  const canHumanSelectCard =
    !pauseCtrl.isPaused &&
    phase === 'selecting' &&
    !outcome &&
    !(selectedMode === 'vs_tobi' && turn === 'right');

  const rollButtonLabel =
    phase === 'rolling' || phase === 'decelerating'
      ? 'ĐANG GIEO...'
      : phase === 'holding_result'
        ? 'ĐẾM SỐ CHẤM!'
        : phase === 'selecting' || phase === 'flipping'
          ? 'CHỌN TẤM THẺ!'
          : isTobiTurn
            ? 'LƯỢT TOBI...'
            : 'GIEO XÚC XẮC';

  // =========================================================================
  // MÀN HÌNH 1: VIDEO TOBI HƯỚNG DẪN CÁCH CHƠI + NÚT CHƠI NGAY
  // =========================================================================
  if (stage === 'guide') {
    return (
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#EFF6FF] via-[#FFFBEB] to-[#FEF3C7] flex flex-col overflow-hidden">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-2.5 sm:py-4 flex flex-col items-center justify-between gap-2 sm:gap-3">
          <div className="w-full flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={handleBackToLibrary}
              aria-label="Quay lại kho trò chơi"
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white hover:bg-amber-50 border border-amber-200 text-slate-800 font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <ChevronLeft className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Quay lại</span>
            </button>

            <div className="flex items-center gap-2 shrink-0">
              <LearningInfoButton
                onClick={() => {
                  chonTheAudio.playButtonPop();
                  const vid = guideVideoRef.current;
                  if (vid && !vid.paused) {
                    try {
                      vid.pause();
                      setGuideVideoStarted(false);
                    } catch {
                      // Bỏ qua lỗi media khi tạm dừng
                    }
                  }
                  setLearningInfoOpen(true);
                }}
              />
              <button
                type="button"
                onClick={handleSoundToggle}
                aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
                className="min-w-[40px] min-h-[40px] px-3 rounded-xl bg-white hover:bg-amber-50 border border-amber-200 text-slate-800 inline-flex items-center justify-center gap-1 text-xs font-bold shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-amber-600" />
                ) : (
                  <VolumeX className="w-4 h-4 text-slate-400" />
                )}
                <span className="hidden sm:inline">{soundEnabled ? 'Âm thanh' : 'Đã tắt'}</span>
              </button>
            </div>
          </div>

          <div className="w-full flex-1 min-h-0 flex flex-col items-center justify-center gap-2.5 sm:gap-3.5">
            <div className="flex flex-col items-center text-center gap-0.5 shrink-0">
              <h1 className="font-display text-2xl sm:text-3xl font-black tracking-tight text-slate-900 leading-tight">
                CHỌN TẤM THẺ NÀO?
              </h1>
              <p className="font-display text-xs sm:text-sm font-extrabold text-sky-800">
                Cùng TOBI thử tài tính nhẩm và khám phá những tấm thẻ thú vị nhé!
              </p>
            </div>

            <div className="ctct-guide-video relative rounded-2xl sm:rounded-3xl border-[3px] border-amber-300 bg-sky-950 shadow-lg shadow-amber-200/60 overflow-hidden shrink-0">
              {guideVideoAsset.src ? (
                <>
                  <video
                    ref={guideVideoRef}
                    src={guideVideoAsset.src}
                    controls
                    playsInline
                    preload="metadata"
                    onPlay={() => {
                      setGuideVideoStarted(true);
                      setGuideVideoEnded(false);
                    }}
                    onEnded={() => {
                      setGuideVideoStarted(false);
                      setGuideVideoEnded(true);
                    }}
                    aria-label="Video TOBI hướng dẫn chơi trò Chọn tấm thẻ nào?"
                    className="w-full h-full object-contain block bg-sky-950"
                  />
                  {!guideVideoStarted && (
                    <button
                      type="button"
                      onClick={() => {
                        chonTheAudio.unlock();
                        chonTheAudio.playButtonPop();
                        const vid = guideVideoRef.current;
                        if (!vid) return;
                        if (vid.ended || guideVideoEnded) {
                          vid.currentTime = 0;
                        }
                        setGuideVideoStarted(true);
                        setGuideVideoEnded(false);
                        void vid.play().catch(() => {
                          setGuideVideoStarted(false);
                        });
                      }}
                      aria-label={
                        guideVideoEnded
                          ? 'Xem lại video hướng dẫn trò chơi Chọn tấm thẻ nào?'
                          : 'Phát video hướng dẫn trò chơi Chọn tấm thẻ nào?'
                      }
                      className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/25 hover:bg-slate-950/35 transition-colors cursor-pointer group"
                    >
                      <span className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-amber-400 group-hover:bg-amber-300 text-slate-950 ring-4 ring-white/85 shadow-xl flex items-center justify-center transition-transform duration-150 group-hover:scale-105 active:scale-95">
                        {guideVideoEnded ? (
                          <RotateCcw className="w-7 h-7 sm:w-8 sm:h-8" />
                        ) : (
                          <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-current ml-0.5" />
                        )}
                      </span>
                      {guideVideoEnded && (
                        <span className="px-3.5 py-1 rounded-full bg-white/95 text-slate-900 font-display font-extrabold text-xs sm:text-sm shadow-md">
                          Xem lại video
                        </span>
                      )}
                    </button>
                  )}
                </>
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#2563EB] via-[#0EA5E9] to-[#F59E0B] flex flex-col items-center justify-center p-4 text-center text-white">
                  <div className="flex items-center justify-center gap-3 sm:gap-5">
                    <div className="px-3 py-2 rounded-2xl bg-[#FEF9C3] border-2 border-[#EAB308] text-slate-900 font-display font-black text-xl sm:text-2xl shadow-md -rotate-3">
                      3 + 2
                    </div>
                    <div className="w-20 h-20 sm:w-24 sm:h-24 drop-shadow-md">
                      <TobiVectorSvg mood="welcome" />
                    </div>
                    <PinkDice3D value={5} className="w-14 h-14 sm:w-16 sm:h-16" />
                    <div className="hidden sm:flex px-3 py-2 rounded-2xl bg-[#E0F2FE] border-2 border-[#38BDF8] text-slate-900 font-display font-black text-xl sm:text-2xl shadow-md rotate-3">
                      8 − 3
                    </div>
                  </div>
                  <p className="mt-2 font-display text-base sm:text-lg font-black leading-snug drop-shadow-xs">
                    Khu vực video TOBI hướng dẫn cách chơi
                  </p>
                  <p className="mt-0.5 text-xs sm:text-sm font-semibold text-white/95">
                    Khung video 16:9 đã sẵn sàng để bổ sung video hướng dẫn trò Chọn tấm thẻ nào?
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                stopGuideVideo();
                chonTheAudio.unlock();
                chonTheAudio.playButtonPop();
                setStage('choose_level');
              }}
              className="min-h-[50px] sm:min-h-[56px] px-8 sm:px-11 py-2.5 rounded-2xl bg-gradient-to-b from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 active:scale-95 text-white font-display font-black text-base sm:text-xl tracking-wide inline-flex items-center justify-center gap-2.5 shadow-lg shadow-orange-600/25 transition-transform duration-150 cursor-pointer shrink-0 whitespace-nowrap"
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
          onClose={() => {
            chonTheAudio.playButtonPop();
            setLearningInfoOpen(false);
          }}
        />
      </div>
    );
  }

  // =========================================================================
  // MÀN HÌNH 2: CHỌN MỨC ĐỘ (CƠ BẢN – BÉ LÀM QUEN & NÂNG CAO – BÉ CHINH PHỤC)
  // =========================================================================
  if (stage === 'choose_level') {
    return (
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#EFF6FF] via-[#FFFBEB] to-[#FEF3C7] flex flex-col overflow-y-auto">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-3 sm:py-5 flex flex-col items-center justify-between gap-3">
          <div className="w-full flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={() => {
                chonTheAudio.playButtonPop();
                setStage('guide');
              }}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white hover:bg-amber-50 border border-amber-200 text-slate-800 font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <ChevronLeft className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Xem lại hướng dẫn</span>
            </button>

            <button
              type="button"
              onClick={handleSoundToggle}
              aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
              className="min-w-[40px] min-h-[40px] px-3 rounded-xl bg-white hover:bg-amber-50 border border-amber-200 text-slate-800 inline-flex items-center justify-center gap-1 text-xs font-bold shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-amber-600" />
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
                CHỌN TẤM THẺ NÀO?
              </h1>
              <p className="font-display text-base sm:text-lg font-extrabold text-sky-800">
                Chọn mức độ chơi
              </p>
            </div>

            <div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              {/* CƠ BẢN – BÉ LÀM QUEN */}
              <button
                type="button"
                onClick={() => {
                  chonTheAudio.unlock();
                  chonTheAudio.playButtonPop();
                  levelRef.current = 'basic';
                  setSelectedLevel('basic');
                  setSelectedMode(null);
                  setStage('choose_mode');
                }}
                className="group min-h-[164px] sm:min-h-[182px] p-5 rounded-3xl bg-sky-50 hover:bg-sky-100/90 active:scale-[0.98] border-2 border-sky-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <span className="w-12 h-12 rounded-2xl bg-sky-200/85 text-sky-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Star className="w-6 h-6 fill-current" />
                </span>
                <span className="font-display text-lg sm:text-xl font-black text-sky-950">
                  CƠ BẢN – BÉ LÀM QUEN
                </span>
                <span className="text-xs sm:text-sm font-semibold text-sky-800">
                  Gieo xúc xắc hồng, tính nhẩm phép cộng trừ trong phạm vi 10 và úp đủ 6 tấm thẻ
                </span>
                {(progress?.basic.plays ?? 0) > 0 && (
                  <StarRewardStrip earned={progress?.basic.bestStars ?? 0} total={3} size="sm" />
                )}
              </button>

              {/* NÂNG CAO – BÉ CHINH PHỤC */}
              <button
                type="button"
                onClick={() => {
                  chonTheAudio.unlock();
                  chonTheAudio.playButtonPop();
                  levelRef.current = 'advanced';
                  setSelectedLevel('advanced');
                  setSelectedMode(null);
                  setStage('choose_mode');
                }}
                className="group min-h-[164px] sm:min-h-[182px] p-5 rounded-3xl bg-amber-50 hover:bg-amber-100/90 active:scale-[0.98] border-2 border-amber-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <span className="w-12 h-12 rounded-2xl bg-amber-200/85 text-amber-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Trophy className="w-6 h-6 fill-amber-400 text-amber-700" />
                </span>
                <span className="font-display text-lg sm:text-xl font-black text-amber-950">
                  NÂNG CAO – BÉ CHINH PHỤC
                </span>
                <span className="text-xs sm:text-sm font-semibold text-amber-800">
                  Tìm số còn thiếu trong ô trống ở phép cộng, phép trừ phạm vi 10 và úp đủ 6 tấm thẻ
                </span>
                {(progress?.advanced.plays ?? 0) > 0 && (
                  <StarRewardStrip
                    earned={progress?.advanced.bestStars ?? 0}
                    total={3}
                    size="sm"
                  />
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
  // MÀN HÌNH 3: CHỌN HÌNH THỨC CHƠI (VÀO THẲNG BÀN CHƠI TOÀN MÀN HÌNH)
  // =========================================================================
  if (stage === 'choose_mode') {
    return (
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#EFF6FF] via-[#FFFBEB] to-[#FEF3C7] flex flex-col overflow-y-auto">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-3 sm:py-5 flex flex-col items-center justify-between gap-3">
          <div className="w-full flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={() => {
                chonTheAudio.playButtonPop();
                setStage('choose_level');
              }}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white hover:bg-amber-50 border border-amber-200 text-slate-800 font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <ChevronLeft className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Chọn mức độ</span>
            </button>

            <button
              type="button"
              onClick={handleSoundToggle}
              aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
              className="min-w-[40px] min-h-[40px] px-3 rounded-xl bg-white hover:bg-amber-50 border border-amber-200 text-slate-800 inline-flex items-center justify-center gap-1 text-xs font-bold shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-amber-600" />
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
                  selectedLevel === 'advanced' ? 'text-amber-700' : 'text-sky-700'
                }`}
              >
                {selectedLevel === 'advanced'
                  ? 'NÂNG CAO – BÉ CHINH PHỤC'
                  : 'CƠ BẢN – BÉ LÀM QUEN'}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-black text-slate-900">
                Chọn hình thức chơi
              </h1>
              <p className="text-xs sm:text-sm font-bold text-slate-600">
                Ai úp được 6 tấm thẻ trước sẽ giành chiến thắng!
              </p>
            </div>

            <div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              {/* CHƠI CÙNG TOBI */}
              <button
                type="button"
                onClick={() => {
                  chonTheAudio.unlock();
                  chonTheAudio.playButtonPop();
                  startFreshMatch('vs_tobi', selectedLevel);
                }}
                className="group min-h-[164px] sm:min-h-[182px] p-5 rounded-3xl bg-purple-50 hover:bg-purple-100/90 active:scale-[0.98] border-2 border-purple-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <div className="flex items-center -space-x-2">
                  <StudentAvatarSvg className="w-12 h-12" />
                  <TobiMascot size="xs" />
                </div>
                <span className="font-display text-lg sm:text-xl font-black text-purple-950">
                  CHƠI CÙNG TOBI
                </span>
                <span className="text-xs sm:text-sm font-semibold text-purple-800">
                  Bé (màu đỏ cam) thi cùng TOBI (màu xanh dương) úp đủ 6 tấm thẻ trước
                </span>
              </button>

              {/* HAI ĐỘI CHƠI */}
              <button
                type="button"
                onClick={() => {
                  chonTheAudio.unlock();
                  chonTheAudio.playButtonPop();
                  startFreshMatch('two_teams', selectedLevel);
                }}
                className="group min-h-[164px] sm:min-h-[182px] p-5 rounded-3xl bg-rose-50 hover:bg-rose-100/90 active:scale-[0.98] border-2 border-rose-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <ChickTeamSvg className="w-12 h-12" />
                  <BunnyTeamSvg className="w-12 h-12" />
                </div>
                <span className="font-display text-lg sm:text-xl font-black text-rose-950">
                  HAI ĐỘI CHƠI
                </span>
                <span className="text-xs sm:text-sm font-semibold text-rose-800">
                  Đội Gà Con (đỏ cam) và Đội Thỏ Trắng (xanh dương) tự gieo xúc xắc & chọn thẻ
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
  // MÀN HÌNH 4: BÀN CHƠI TOÀN MÀN HÌNH (100dvh, KHÔNG CUỘN, BÀN THẺ RỘNG TỐI ĐA)
  // =========================================================================
  const showTaskEquation =
    rolledValue !== null && (phase === 'selecting' || phase === 'flipping');
  const activeHintContext: HintContext | null =
    rolledValue !== null && phase === 'selecting'
      ? {
          gameId: game.id,
          level: selectedLevel,
          dieValue: rolledValue,
        }
      : null;

  return (
    <div className="nhat-trung-viewport fixed inset-0 z-50 w-full h-[100dvh] overflow-hidden bg-gradient-to-br from-[#FEF9C3] via-[#FFFDF7] to-[#E0F2FE] flex flex-col select-none">
      <div
        data-game-paused={pauseCtrl.isPaused ? 'true' : 'false'}
        inert={pauseCtrl.isPaused || undefined}
        className="flex-1 min-h-0 flex flex-col overflow-hidden"
      >
      {/* Thanh điều khiển siêu gọn trên cùng */}
      <header className="w-full shrink-0 px-2 sm:px-3.5 py-1 bg-white/95 backdrop-blur-xs border-b border-amber-200/90 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => requestActionWithConfirm({ type: 'back_library' })}
            aria-label="Quay lại kho trò chơi"
            className="min-h-[32px] px-2.5 py-1 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-slate-800 font-display font-extrabold text-xs inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ChevronLeft className="w-4 h-4 text-amber-700 shrink-0" />
            <span className="hidden sm:inline">Kho trò chơi</span>
          </button>

          <div className="min-w-0 flex items-baseline gap-2 truncate">
            <h1 className="font-display text-sm sm:text-base font-black text-slate-900 whitespace-nowrap shrink-0">
              CHỌN TẤM THẺ NÀO?
            </h1>
            <span
              className={`hidden xl:inline text-xs font-extrabold whitespace-nowrap shrink-0 ${
                selectedLevel === 'advanced' ? 'text-amber-700' : 'text-sky-700'
              }`}
            >
              {selectedLevel === 'advanced' ? 'Nâng cao – Bé chinh phục' : 'Cơ bản – Bé làm quen'}
            </span>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-2.5 min-w-0">
          <StageTurnBanner
            side={turn}
            mode={selectedMode ?? 'vs_tobi'}
            leftName={leftName}
            rightName={rightName}
            finished={Boolean(outcome)}
          />
          <span className="font-display text-xs lg:text-sm font-black text-slate-800 tabular-nums whitespace-nowrap shrink-0">
            Còn {remainingCardsCount}/12 thẻ · Đích 6 thẻ
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => requestActionWithConfirm({ type: 'restart' })}
            aria-label="Chơi lại ván mới"
            className="min-h-[32px] px-2.5 py-1 rounded-xl bg-white hover:bg-amber-50 border border-amber-200 text-slate-800 font-display font-extrabold text-xs inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-700 shrink-0" />
            <span className="hidden md:inline">Chơi lại</span>
          </button>

          <GameVolumeControl
            soundEnabled={soundEnabled}
            onToggleSound={handleSoundToggle}
            tone="amber"
            size="sm"
          />

          {phase !== 'finished' && !outcome && (
            <PauseGameButton
              onClick={() => {
                chonTheAudio.playButtonPop();
                pauseCtrl.pauseGame();
              }}
            />
          )}
        </div>
      </header>

      {isPhonePortrait && (
        <div className="shrink-0 px-2 pt-1">
          <ClassroomPortraitBanner message="Xoay ngang điện thoại để xem 12 tấm thẻ và xúc xắc hồng to rõ hơn nhé!" />
        </div>
      )}

      {/* KHU VỰC CHƠI CHÍNH */}
      <main
        className={`flex-1 min-h-0 w-full p-1.5 sm:p-2 lg:p-2.5 flex gap-1.5 sm:gap-2.5 overflow-hidden ${
          isPortrait ? 'flex-col' : 'flex-row items-stretch'
        }`}
      >
        {/* ===============================================================
            KHU VỰC CHÍNH (~75% DIỆN TÍCH): HAI ĐỘI CHƠI + BÀN 12 TẤM THẺ
           =============================================================== */}
        <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-1.5 sm:gap-2">
          {/* Thanh thông tin 2 người chơi cân đối phía trên bàn thẻ */}
          <div className="shrink-0 grid grid-cols-2 gap-1.5 sm:gap-2.5">
            {/* Người chơi 1 (Bé / Đội Gà Con - Đỏ cam) */}
            <div
              className={`rounded-2xl border-2 px-2 sm:px-3 py-1.5 [@media(max-height:560px)]:py-1 flex items-center justify-between gap-2 transition-all ${getPlayerCardFrameClasses(
                'left',
                turn === 'left',
                Boolean(outcome)
              )}`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {selectedMode === 'two_teams' ? (
                  <ChickTeamSvg className="w-9 h-9 sm:w-11 sm:h-11 [@media(max-height:560px)]:w-7 [@media(max-height:560px)]:h-7 shrink-0" />
                ) : (
                  <StudentAvatarSvg className="w-9 h-9 sm:w-11 sm:h-11 [@media(max-height:560px)]:w-7 [@media(max-height:560px)]:h-7 shrink-0" />
                )}

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <p className="font-display text-xs sm:text-sm lg:text-base font-black text-orange-950 truncate leading-tight">
                      {leftName}
                    </p>
                    <PlayerTurnBadge
                      side="left"
                      isActive={turn === 'left'}
                      finished={Boolean(outcome)}
                      mode={selectedMode ?? 'vs_tobi'}
                    />
                  </div>
                  {!isPortrait && (
                    <div className="mt-0.5 [@media(max-height:560px)]:hidden">
                      <CardStarMeter count={leftCount} total={TARGET_CARDS_TO_WIN} side="left" />
                    </div>
                  )}
                </div>
              </div>

              <div className="shrink-0 text-right">
                <p className="font-display text-base sm:text-xl lg:text-2xl font-black text-orange-700 tabular-nums leading-none">
                  {leftCount}/6 THẺ
                </p>
              </div>
            </div>

            {/* Người chơi 2 (TOBI / Đội Thỏ Trắng - Xanh dương) */}
            <div
              className={`rounded-2xl border-2 px-2 sm:px-3 py-1.5 [@media(max-height:560px)]:py-1 flex items-center justify-between gap-2 transition-all ${getPlayerCardFrameClasses(
                'right',
                turn === 'right',
                Boolean(outcome)
              )}`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {selectedMode === 'two_teams' ? (
                  <BunnyTeamSvg className="w-9 h-9 sm:w-11 sm:h-11 [@media(max-height:560px)]:w-7 [@media(max-height:560px)]:h-7 shrink-0" />
                ) : (
                  <div className="w-9 h-9 sm:w-11 sm:h-11 [@media(max-height:560px)]:w-7 [@media(max-height:560px)]:h-7 shrink-0">
                    <TobiVectorSvg mood={isTobiThinking ? 'encourage' : tobiMood} />
                  </div>
                )}

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <p className="font-display text-xs sm:text-sm lg:text-base font-black text-sky-950 truncate leading-tight">
                      {rightName}
                    </p>
                    <PlayerTurnBadge
                      side="right"
                      isActive={turn === 'right'}
                      finished={Boolean(outcome)}
                      isThinking={isTobiThinking}
                      mode={selectedMode ?? 'vs_tobi'}
                    />
                  </div>
                  {!isPortrait && (
                    <div className="mt-0.5 [@media(max-height:560px)]:hidden">
                      <CardStarMeter count={rightCount} total={TARGET_CARDS_TO_WIN} side="right" />
                    </div>
                  )}
                </div>
              </div>

              <div className="shrink-0 text-right">
                <p className="font-display text-base sm:text-xl lg:text-2xl font-black text-sky-700 tabular-nums leading-none">
                  {rightCount}/6 THẺ
                </p>
              </div>
            </div>
          </div>

          {/* MẶT BÀN CHƠI RỘNG NHẤT CHỨA CHÍNH XÁC 12 TẤM THẺ THEO SGK */}
          <section
            aria-label="Bàn chơi 12 tấm thẻ kì diệu"
            className="relative flex-1 min-h-0 rounded-2xl lg:rounded-3xl border-[3px] border-amber-300/90 bg-gradient-to-br from-[#FFFDF7] via-[#FFFBEB] to-[#F0F9FF] shadow-md p-2 sm:p-3 lg:p-4 overflow-hidden flex flex-col"
          >
            {/* Trang trí nhẹ nhàng ở bốn góc bàn chơi, không che lấp tấm thẻ */}
            <Sparkles
              aria-hidden="true"
              className="absolute top-2 left-2 w-4 h-4 text-amber-400/55 pointer-events-none"
            />
            <Sparkles
              aria-hidden="true"
              className="absolute bottom-2 right-2 w-4 h-4 text-sky-400/55 pointer-events-none"
            />

            {isDataValid ? (
              <div
                className={`relative z-10 w-full h-full grid ${
                  selectedLevel === 'advanced'
                    ? isPortrait
                      ? 'grid-cols-3 grid-rows-4 gap-1.5 sm:gap-2'
                      : 'grid-cols-4 grid-rows-3 gap-2 sm:gap-2.5 lg:gap-3.5 [@media(max-height:560px)]:gap-1.5'
                    : isPortrait
                      ? 'grid-cols-4 grid-rows-3 gap-1.5 sm:gap-2'
                      : 'grid-cols-6 grid-rows-2 gap-2 sm:gap-2.5 lg:gap-3.5 [@media(max-height:560px)]:gap-1.5'
                }`}
              >
                {boardCards.map((card) => (
                  <MagicExpressionCard
                    key={card.id}
                    card={card}
                    owner={cardOwners[card.id] ?? null}
                    isCorrectPending={pendingCorrectCard?.id === card.id}
                    isWrongShaking={wrongCardId === card.id}
                    canSelect={canHumanSelectCard}
                    mode={selectedMode ?? 'vs_tobi'}
                    compact={isPhonePortrait}
                    onSelect={(picked) => handleSelectCard(picked, false)}
                  />
                ))}
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center">
                <p className="text-sm font-bold text-rose-700">Dữ liệu tấm thẻ không hợp lệ.</p>
              </div>
            )}
          </section>
        </div>

        {/* ===============================================================
            CỘT ĐIỀU KHIỂN (~25% CHIỀU RỘNG / DẢI DƯỚI TRÊN MÀN HÌNH DỌC):
            XÚC XẮC MÀU HỒNG LỚN + NÚT GIEO XÚC XẮC + NHIỆM VỤ & KẾT QUẢ
           =============================================================== */}
        <aside
          className={
            isPortrait
              ? 'shrink-0 rounded-2xl border-2 border-pink-200 bg-white/95 p-1.5 sm:p-2 shadow-sm grid grid-cols-12 gap-2 items-center'
              : 'w-[25%] min-w-[244px] max-w-[336px] shrink-0 flex flex-col gap-2 [@media(max-height:560px)]:gap-1.5 min-h-0'
          }
        >
          {/* 1. Khối Xúc xắc hồng 3D thật lớn + Nút GIEO XÚC XẮC */}
          <div
            className={
              isPortrait
                ? 'col-span-5 flex flex-col items-center gap-1.5'
                : 'shrink-0 rounded-2xl border-2 border-pink-300/90 bg-gradient-to-b from-pink-50/90 to-white p-2.5 lg:p-3 [@media(max-height:560px)]:p-1.5 shadow-sm flex flex-col items-center gap-2 [@media(max-height:560px)]:gap-1'
            }
          >
            <PinkDice3D
              value={dieFace}
              motion={diceMotion}
              justLanded={dieJustLanded}
              className={
                isPortrait
                  ? 'w-12 h-12 sm:w-16 sm:h-16'
                  : 'w-20 h-20 lg:w-24 lg:h-24 xl:w-28 xl:h-28 [@media(max-height:560px)]:w-14 [@media(max-height:560px)]:h-14'
              }
            />

            {!isPortrait && (
              <span className="text-xs font-extrabold text-pink-900 leading-none [@media(max-height:560px)]:hidden">
                Xúc xắc màu hồng
              </span>
            )}

            <button
              type="button"
              disabled={!canHumanRoll}
              onClick={() => executeRollDice(false)}
              className={`w-full ${
                isPortrait
                  ? 'min-h-[44px] px-2 py-1 text-xs sm:text-sm rounded-xl'
                  : 'min-h-[46px] xl:min-h-[54px] [@media(max-height:560px)]:min-h-[36px] px-3 py-2 [@media(max-height:560px)]:py-1 rounded-2xl text-sm xl:text-base'
              } font-display font-black tracking-wide inline-flex items-center justify-center gap-1.5 shadow-md transition-all duration-150 ${
                canHumanRoll
                  ? 'bg-gradient-to-b from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 active:scale-95 text-white cursor-pointer shadow-orange-500/25'
                  : 'bg-slate-200 text-slate-500 cursor-not-allowed shadow-none'
              }`}
            >
              <Dices className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              <span className="truncate">{rollButtonLabel}</span>
            </button>
          </div>

          {/* 2. Khu vực Nhiệm vụ toán học & Phản hồi kết quả cố định */}
          <div
            className={
              isPortrait
                ? 'relative col-span-7 h-full rounded-xl border border-amber-200 bg-amber-50/40 px-2.5 py-2 flex flex-col items-center justify-center text-center gap-1'
                : 'relative flex-1 min-h-0 rounded-2xl border-2 border-amber-300/95 bg-white p-2.5 lg:p-3 [@media(max-height:560px)]:p-1.5 shadow-sm flex flex-col items-center justify-center text-center gap-2 [@media(max-height:560px)]:gap-1'
            }
          >
            {!isPortrait && (
              <div className="[@media(max-height:610px)]:hidden shrink-0">
                <TobiMascot mood={tobiMood} size="xs" />
              </div>
            )}

            {phase === 'flipping' && pendingCorrectCard ? (
              <div className="w-full flex flex-col items-center justify-center gap-1.5 animate-tobi-correct-pop">
                <p className="font-display text-xs lg:text-sm xl:text-base font-black text-emerald-700 leading-tight">
                  {correctPraise ?? 'Chính xác!'}
                </p>
                {pendingCorrectCard.blankSlot &&
                typeof pendingCorrectCard.resultValue === 'number' ? (
                  <div className="px-3 py-1.5 rounded-2xl bg-emerald-50 border-2 border-emerald-300 font-display font-black text-xl sm:text-2xl lg:text-3xl [@media(max-height:560px)]:text-lg leading-none tabular-nums whitespace-nowrap text-slate-900 inline-flex items-center gap-1">
                    {pendingCorrectCard.blankSlot === 'left' ? (
                      <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded-lg bg-emerald-100 border-2 border-emerald-500 text-emerald-700">
                        {pendingCorrectCard.value}
                      </span>
                    ) : (
                      <span>{pendingCorrectCard.left}</span>
                    )}
                    <span>{pendingCorrectCard.op === '+' ? '+' : '−'}</span>
                    {pendingCorrectCard.blankSlot === 'right' ? (
                      <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded-lg bg-emerald-100 border-2 border-emerald-500 text-emerald-700">
                        {pendingCorrectCard.value}
                      </span>
                    ) : (
                      <span>{pendingCorrectCard.right}</span>
                    )}
                    <span>=</span>
                    <span>{pendingCorrectCard.resultValue}</span>
                  </div>
                ) : (
                  <div className="px-3 py-1.5 rounded-2xl bg-emerald-50 border-2 border-emerald-300 font-display font-black text-2xl sm:text-3xl lg:text-4xl [@media(max-height:560px)]:text-xl leading-none tabular-nums whitespace-nowrap text-slate-900">
                    <span>{pendingCorrectCard.expression}</span>
                    <span className="mx-1.5 text-emerald-700">=</span>
                    <span className="text-amber-600">{pendingCorrectCard.value}</span>
                  </div>
                )}
              </div>
            ) : showTaskEquation && rolledValue !== null ? (
              <div className="w-full flex flex-col items-center justify-center gap-1.5 [@media(max-height:560px)]:gap-0.5">
                <p className="font-display text-xs lg:text-sm font-black text-sky-900 leading-tight">
                  {isTobiThinking
                    ? 'TOBI ĐANG TÍNH NHẨM...'
                    : selectedLevel === 'advanced'
                      ? 'TÌM SỐ CÒN THIẾU!'
                      : 'BÉ HÃY CHỌN TẤM THẺ THÍCH HỢP!'}
                </p>

                <div className="w-full px-2.5 py-1.5 rounded-2xl bg-pink-50/90 border-2 border-pink-200 flex flex-col items-center gap-0.5">
                  <span className="font-display text-xs lg:text-sm font-extrabold text-slate-800 leading-tight">
                    {selectedLevel === 'advanced'
                      ? 'Chọn tấm thẻ có số cần điền là'
                      : 'Chọn phép tính có kết quả bằng'}
                  </span>
                  <span className="font-display text-4xl lg:text-5xl xl:text-[54px] [@media(max-height:560px)]:text-2xl font-black text-rose-600 tabular-nums leading-none">
                    {rolledValue}!
                  </span>
                </div>

                <div className="w-full text-left pt-0.5">
                  <TobiHintInlineBar
                    banner={wrongPromptVisible ? learningFb.banner : null}
                    hintContext={activeHintContext}
                    defaultPrompt={
                      isTobiTurn
                        ? 'Cùng xem TOBI chọn tấm thẻ nào nhé!'
                        : 'Nhấn trực tiếp vào 1 tấm thẻ đang ngửa!'
                    }
                    isPaused={pauseCtrl.isPaused}
                    onToggleHelper={setLearningHelperOpen}
                    compact
                    popoverPosition="top"
                  />
                </div>
              </div>
            ) : phase === 'holding_result' && rolledValue !== null ? (
              <div className="w-full flex flex-col items-center justify-center gap-1.5">
                <p className="font-display text-xs lg:text-sm font-black text-pink-800 leading-tight">
                  QUAN SÁT SỐ CHẤM VỪA GIEO
                </p>
                <p className="font-display text-3xl lg:text-4xl font-black text-pink-600 tabular-nums leading-none">
                  {rolledValue} chấm
                </p>
                <p className="text-[11px] lg:text-xs font-bold text-slate-600 leading-tight">
                  Hãy đếm kỹ số chấm trên xúc xắc nhé!
                </p>
              </div>
            ) : phase === 'rolling' || phase === 'decelerating' ? (
              <div className="w-full flex flex-col items-center justify-center gap-1">
                <p className="font-display text-sm lg:text-base font-black text-pink-900 leading-tight">
                  Xúc xắc màu hồng đang lăn...
                </p>
                <p className="text-xs font-bold text-slate-600 leading-snug">
                  Cùng chờ xem xúc xắc dừng ở mấy chấm nhé!
                </p>
              </div>
            ) : (
              <div className="w-full flex flex-col items-center justify-center gap-1">
                <p className="font-display text-xs lg:text-sm font-black text-sky-950 leading-tight">
                  {isTobiTurn
                    ? 'ĐẾN LƯỢT TOBI!'
                    : `ĐẾN LƯỢT ${leftName === 'Bé' && turn === 'left' ? 'BẠN' : (turn === 'left' ? leftName : rightName).toUpperCase()}!`}
                </p>
                <p className="text-[11px] lg:text-xs font-bold text-slate-700 leading-snug line-clamp-3">
                  {statusBanner}
                </p>
                {!isPortrait && (
                  <p className="pt-1 border-t border-amber-100 w-full text-[11px] font-bold text-amber-800 leading-tight [@media(max-height:560px)]:hidden">
                    Mỗi lượt úp 1 thẻ · Đủ 6 thẻ là thắng!
                  </p>
                )}
              </div>
            )}
          </div>
        </aside>
      </main>
      </div>

      <AudioUnlockPrompt soundEnabled={soundEnabled} />

      <PauseGameModal
        isOpen={pauseCtrl.isPaused}
        onResume={() => {
          chonTheAudio.playButtonPop();
          pauseCtrl.resumeGame();
        }}
        onConfirmRestart={() => {
          chonTheAudio.playButtonPop();
          if (selectedMode) startFreshMatch(selectedMode, selectedLevel);
        }}
        onConfirmExit={handleBackToLibrary}
      />

      {/* =====================================================================
          HỘP THOẠI XÁC NHẬN CHƠI LẠI / VỀ KHO TRÒ CHƠI
         ===================================================================== */}
      {pendingConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Xác nhận thao tác"
          className="fixed inset-0 z-60 bg-slate-950/45 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-3xl bg-white border-2 border-amber-200 p-5 sm:p-6 shadow-2xl space-y-4 text-center">
            <h2 className="font-display text-xl font-black text-slate-900">
              {pendingConfirm.type === 'restart'
                ? 'Chơi lại từ đầu?'
                : 'Quay về kho trò chơi?'}
            </h2>
            <p className="text-sm font-medium text-slate-600 leading-relaxed">
              {pendingConfirm.type === 'restart'
                ? 'Tất cả 12 tấm thẻ sẽ được lật ngửa lại và đặt lại số thẻ của hai bên về 0/6.'
                : 'Ván chơi Chọn tấm thẻ nào? hiện tại sẽ kết thúc nếu bạn rời khỏi bàn chơi.'}
            </p>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  chonTheAudio.playButtonPop();
                  setPendingConfirm(null);
                }}
                className="min-h-[44px] px-4 py-2 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-display font-extrabold text-sm cursor-pointer"
              >
                Tiếp tục chơi
              </button>
              <button
                type="button"
                onClick={() => {
                  chonTheAudio.playButtonPop();
                  executeConfirmedAction(pendingConfirm);
                }}
                className="min-h-[44px] px-4 py-2 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-display font-extrabold text-sm cursor-pointer"
              >
                Đồng ý
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MÀN HÌNH KẾT THÚC ĐỒNG BỘ CHO 12 TRÒ CHƠI
         ===================================================================== */}
      <GameResultScreen
        open={Boolean(outcome)}
        gameId={game.id}
        gameTitle="CHỌN TẤM THẺ NÀO?"
        level={selectedLevel}
        mode={selectedMode ?? 'vs_tobi'}
        outcome={outcome?.winner === 'right' ? 'right' : 'left'}
        leftSide={{
          name: leftName,
          avatar:
            selectedMode === 'two_teams' ? (
              <ChickTeamSvg className="w-6 h-6" />
            ) : (
              <StudentAvatarSvg className="w-6 h-6" />
            ),
          countLabel: `${outcome?.leftCount ?? leftCount}/${TARGET_CARDS_TO_WIN} thẻ`,
        }}
        rightSide={{
          name: rightName,
          avatar:
            selectedMode === 'two_teams' ? (
              <BunnyTeamSvg className="w-6 h-6" />
            ) : (
              <TobiMascot mood="welcome" size="xs" className="!w-6 !h-6" />
            ),
          countLabel: `${outcome?.rightCount ?? rightCount}/${TARGET_CARDS_TO_WIN} thẻ`,
        }}
        learningStats={{
          evaluatedTasks: learningFb.stats.evaluatedTasks,
          firstTryCorrectTasks: learningFb.stats.firstTryCorrectTasks,
          activeElapsedMs: finalActiveElapsedMsRef.current,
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
          chonTheAudio.playButtonPop();
          if (selectedMode) startFreshMatch(selectedMode);
        }}
        onViewAchievements={
          onViewAchievements
            ? () => {
                matchSessionRef.current += 1;
                stopGuideVideo();
                resetAndClearAll();
                chonTheAudio.stopAll();
                chonTheAudio.playButtonPop();
                onViewAchievements();
              }
            : undefined
        }
        onChangeLevel={() => {
          matchSessionRef.current += 1;
          stopGuideVideo();
          resetAndClearAll();
          chonTheAudio.stopAll();
          chonTheAudio.playButtonPop();
          setOutcome(null);
          setStage('choose_level');
        }}
        onExploreOtherGames={handleBackToLibrary}
      />
    </div>
  );
}
