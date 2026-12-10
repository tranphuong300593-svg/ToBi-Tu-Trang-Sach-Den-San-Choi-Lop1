import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  Dices,
  Fish,
  Play,
  RotateCcw,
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
import { cauCaAudio } from './cauCaAudio';
import {
  DICE_A_VALUES,
  DICE_B_VALUES,
  getPondFishByValue,
  getPondFishForLevel,
  pickDifferentFaceFromSet,
  rollSmartDicePair,
  TARGET_FISH_TO_WIN,
  validateAdvancedCauCaDataIntegrity,
  validateCauCaDataIntegrity,
} from './cauCaData';
import {
  FlyingPondFishOverlay,
  NumberCubeDice3D,
  PondFishBasketSvg,
  WonderPondBoardSvg,
} from './PondVisuals';
import type {
  CauCaDiceMotion,
  CauCaGameMode,
  CauCaGamePhase,
  CauCaOutcome,
  CauCaPlayerSide,
  DicePair,
  FlyingPondFishState,
  PondFishSpec,
} from './types';

interface CauCaGameProps {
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
  'Tuyệt vời! Bé câu được cá rồi!',
  'Hoan hô! Bé tính nhẩm rất nhanh!',
  'Giỏi lắm! Thêm một chú cá nữa!',
] as const;

/**
 * Quy chuẩn thời gian gieo xúc xắc chậm rãi & đồng nhất (~7 giây):
 * - Chờ lượt TOBI trước khi gieo: 1000ms (1 giây)
 * - Giai đoạn 1: Hai xúc xắc cùng xoay và lăn 3000ms (3 giây) + tiếng lộc cộc
 * - Giai đoạn 2: Hai xúc xắc giảm tốc từ từ 1000ms (3000 -> 4000ms) + dừng hẳn + tiếng "Ting!"
 * - Giai đoạn 3: Giữ nguyên kết quả ít nhất 3000ms (4000 -> 7000ms) để học sinh đọc hai số
 * - Giai đoạn 4 (7000ms): Hiển thị câu hỏi "BÉ HÃY CÂU CON CÁ THÍCH HỢP!" & phép tính B − A = ?
 */
const TOBI_PREPARE_MS = 1000;
const ROLL_FACE_CHANGE_MS = [0, 250, 520, 800, 1100, 1420, 1760, 2120, 2500, 2900] as const;
const ROLL_DECELERATE_AT_MS = 3000;
const ROLL_DECEL_FACE_1_MS = 3360;
const ROLL_DECEL_FACE_2_MS = 3700;
const ROLL_STOP_AT_MS = 4000;
const RESULT_HOLD_MS = 3000;
const TOBI_THINK_MS = 2200;
const HOOK_PULL_MS = 620;
const FLY_TO_BASKET_MS = 520;
const CATCH_OBSERVE_HOLD_MS = 1800;
const ADVANCED_CATCH_OBSERVE_HOLD_MS = 2100;
const VICTORY_MODAL_DELAY_MS = 450;

export function CauCaGame({
  game,
  progress,
  soundEnabled,
  onToggleSound,
  onBackLibrary,
  onViewAchievements,
  onRecordCompletion,
}: CauCaGameProps) {
  const [stage, setStage] = useState<ScreenStage>('guide');
  const [selectedLevel, setSelectedLevel] = useState<DifficultyLevel>('basic');
  const [selectedMode, setSelectedMode] = useState<CauCaGameMode | null>(null);

  const { isPortrait, isPhonePortrait } = useViewportLayout();
  const guideVideoRef = useRef<HTMLVideoElement | null>(null);
  const [guideVideoStarted, setGuideVideoStarted] = useState<boolean>(false);
  const [guideVideoEnded, setGuideVideoEnded] = useState<boolean>(false);
  const [learningInfoOpen, setLearningInfoOpen] = useState<boolean>(false);
  const guideVideoAsset = useMemo(() => getMediaAsset(game.guideVideoKey), [game.guideVideoKey]);
  const isDataValid = useMemo(
    () =>
      selectedLevel === 'advanced'
        ? validateAdvancedCauCaDataIntegrity()
        : validateCauCaDataIntegrity(),
    [selectedLevel]
  );
  const pondFishes = useMemo(() => getPondFishForLevel(selectedLevel), [selectedLevel]);

  // Trạng thái cốt lõi của ván chơi
  const [phase, setPhase] = useState<CauCaGamePhase>('ready_to_roll');
  const [diceMotion, setDiceMotion] = useState<CauCaDiceMotion>('idle');
  const [turn, setTurn] = useState<CauCaPlayerSide>('left');
  const [turnId, setTurnId] = useState<number>(0);

  const [dieAFace, setDieAFace] = useState<number>(0);
  const [dieBFace, setDieBFace] = useState<number>(5);
  const [rolledPair, setRolledPair] = useState<DicePair | null>(null);
  const [dieJustLanded, setDieJustLanded] = useState<boolean>(false);

  // Quản lý danh sách cá đã câu & giỏ cá hai người chơi
  const [caughtFishIds, setCaughtFishIds] = useState<string[]>([]);
  const [leftBasket, setLeftBasket] = useState<PondFishSpec[]>([]);
  const [rightBasket, setRightBasket] = useState<PondFishSpec[]>([]);
  const [bouncingBasketSide, setBouncingBasketSide] = useState<CauCaPlayerSide | null>(null);

  // Hiệu ứng câu đúng / nhắc nhẹ khi câu sai
  const [catchingFish, setCatchingFish] = useState<PondFishSpec | null>(null);
  const [caughtMatchFish, setCaughtMatchFish] = useState<PondFishSpec | null>(null);
  const [flyingFish, setFlyingFish] = useState<FlyingPondFishState | null>(null);
  const [wrongFishId, setWrongFishId] = useState<string | null>(null);
  const [wrongPromptVisible, setWrongPromptVisible] = useState<boolean>(false);
  const [caughtPraise, setCaughtPraise] = useState<string | null>(null);

  const [isTobiThinking, setIsTobiThinking] = useState<boolean>(false);
  const [tobiMood, setTobiMood] = useState<FeedbackMood>('welcome');
  const [statusBanner, setStatusBanner] = useState<string>(
    'Nhấn GIEO XÚC XẮC để cùng câu cá nào!'
  );

  const [outcome, setOutcome] = useState<CauCaOutcome | null>(null);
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

  // Refs bảo vệ timer, DOM flying coordinates & chống thao tác trùng
  const matchSessionRef = useRef<number>(0);
  const rolledTurnIdRef = useRef<number>(-1);
  const levelRef = useRef<DifficultyLevel>('basic');
  const modeRef = useRef<CauCaGameMode | null>(null);
  const phaseRef = useRef<CauCaGamePhase>('ready_to_roll');
  const turnRef = useRef<CauCaPlayerSide>('left');
  const rolledPairRef = useRef<DicePair | null>(null);
  const caughtFishIdsRef = useRef<string[]>([]);
  const leftBasketRef = useRef<PondFishSpec[]>([]);
  const rightBasketRef = useRef<PondFishSpec[]>([]);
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

  const fishElementRefs = useRef<Map<string, SVGGElement | null>>(new Map());
  const leftBasketElRef = useRef<HTMLDivElement | null>(null);
  const rightBasketElRef = useRef<HTMLDivElement | null>(null);

  const handleSelectFishRef = useRef<(fish: PondFishSpec, initiatedByTobi?: boolean) => void>(
    () => {}
  );

  const registerFishRef = useCallback((id: string, el: SVGGElement | null) => {
    if (el) {
      fishElementRefs.current.set(id, el);
    } else {
      fishElementRefs.current.delete(id);
    }
  }, []);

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
    cauCaAudio.setEnabled(soundEnabled);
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
      cauCaAudio.stopAll();
      resetSmartDiceTracker(smartDiceTrackerRef.current);
    };
  }, [resetAndClearAll, stopGuideVideo]);

  const getPlayerName = useCallback(
    (mode: CauCaGameMode | null, side: CauCaPlayerSide): string => {
      if (mode === 'two_teams') {
        return side === 'left' ? 'Đội Gà Con' : 'Đội Thỏ Trắng';
      }
      return side === 'left' ? 'Bé' : 'TOBI';
    },
    []
  );

  const leftName = getPlayerName(selectedMode, 'left');
  const rightName = getPlayerName(selectedMode, 'right');
  const remainingFishCount = pondFishes.length - caughtFishIds.length;
  const isTobiTurn = selectedMode === 'vs_tobi' && turn === 'right';

  const measureFishFlight = useCallback(
    (fish: PondFishSpec, targetSide: CauCaPlayerSide): FlyingPondFishState | null => {
      const fishEl = fishElementRefs.current.get(fish.id);
      const basketEl = targetSide === 'left' ? leftBasketElRef.current : rightBasketElRef.current;
      if (!fishEl || !basketEl) return null;

      const fromRect = fishEl.getBoundingClientRect();
      const toRect = basketEl.getBoundingClientRect();
      if (fromRect.width === 0 || toRect.width === 0) return null;

      const fromCenterX = fromRect.left + fromRect.width / 2;
      const fromCenterY = fromRect.top + fromRect.height / 2;
      const toCenterX = toRect.left + toRect.width / 2;
      const toCenterY = toRect.top + toRect.height / 2;

      return {
        fish,
        targetSide,
        fromX: fromRect.left,
        fromY: fromRect.top,
        fromWidth: fromRect.width,
        fromHeight: fromRect.height,
        deltaX: toCenterX - fromCenterX,
        deltaY: toCenterY - fromCenterY,
      };
    },
    []
  );

  const triggerVictory = useCallback(
    (mode: CauCaGameMode, winnerSide: CauCaPlayerSide, leftCount: number, rightCount: number) => {
      finalActiveElapsedMsRef.current = pauseCtrl.getActiveElapsedMs();
      clearAllTimers();
      clearLearningBanner();
      phaseRef.current = 'finished';
      setPhase('finished');
      setDiceMotion('idle');
      setIsTobiThinking(false);
      setCatchingFish(null);
      setFlyingFish(null);
      setWrongFishId(null);
      setTobiMood(mode === 'vs_tobi' && winnerSide === 'right' ? 'encourage' : 'complete');

      const winName = getPlayerName(mode, winnerSide);
      setStatusBanner(
        mode === 'vs_tobi'
          ? winnerSide === 'left'
            ? 'CHÚC MỪNG! BẠN ĐÃ CÂU ĐƯỢC 5 CON CÁ!'
            : 'TOBI đã câu đủ 5 con cá! Bé đã rất cố gắng!'
          : `${winName} đã câu được ${TARGET_FISH_TO_WIN} con cá và giành chiến thắng!`
      );
      cauCaAudio.playVictoryFanfare();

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
          leftCount,
          rightCount,
        });
      }, VICTORY_MODAL_DELAY_MS);
    },
    [clearAllTimers, clearLearningBanner, game.id, getLearningStatsSnapshot, getPlayerName, pauseCtrl, scheduleTimeout]
  );

  const switchToNextTurn = useCallback(
    (nextTurn: CauCaPlayerSide, mode: CauCaGameMode) => {
      if (phaseRef.current === 'finished') return;

      turnRef.current = nextTurn;
      phaseRef.current = 'ready_to_roll';
      rolledPairRef.current = null;
      clearLearningBanner();
      clearLearningSideTask(nextTurn);

      setTurn(nextTurn);
      setPhase('ready_to_roll');
      setDiceMotion('idle');
      setRolledPair(null);
      setDieJustLanded(false);
      setCatchingFish(null);
      setCaughtMatchFish(null);
      setFlyingFish(null);
      setWrongFishId(null);
      setWrongPromptVisible(false);
      setCaughtPraise(null);
      setBouncingBasketSide(null);
      setIsTobiThinking(false);
      setTurnId((prev) => prev + 1);
      setTobiMood('encourage');
      cauCaAudio.playTurnSwitch();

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
    (mode: CauCaGameMode, levelOverride?: DifficultyLevel) => {
      const activeLevel = levelOverride ?? levelRef.current;
      matchSessionRef.current += 1;
      stopGuideVideo();
      resetAndClearAll();
      cauCaAudio.stopAll();

      levelRef.current = activeLevel;
      modeRef.current = mode;
      phaseRef.current = 'ready_to_roll';
      turnRef.current = 'left';
      rolledPairRef.current = null;
      rolledTurnIdRef.current = -1;
      caughtFishIdsRef.current = [];
      leftBasketRef.current = [];
      rightBasketRef.current = [];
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
      setDieAFace(0);
      setDieBFace(5);
      setRolledPair(null);
      setDieJustLanded(false);
      setCaughtFishIds([]);
      setLeftBasket([]);
      setRightBasket([]);
      setBouncingBasketSide(null);
      setCatchingFish(null);
      setCaughtMatchFish(null);
      setFlyingFish(null);
      setWrongFishId(null);
      setWrongPromptVisible(false);
      setCaughtPraise(null);
      setIsTobiThinking(false);
      setOutcome(null);
      setEarnedStars(1);
      setMatchReward(null);
      setHasRolledInMatch(false);
      setPendingConfirm(null);
      setTobiMood('welcome');
      setStatusBanner(
        mode === 'vs_tobi'
          ? 'Đến lượt Bé! Nhấn GIEO XÚC XẮC để cùng câu cá nhé!'
          : 'Đến lượt Đội Gà Con! Nhấn GIEO XÚC XẮC để bắt đầu nhé!'
      );
    },
    [game.id, resetAndClearAll, resetLearningMatch, stopGuideVideo]
  );

  /**
   * Xử lý khi người chơi (hoặc TOBI) nhấn chọn một con cá trong hồ:
   * - Đúng: cá phát sáng + lưỡi câu kéo lên + bay vào giỏ + tăng 1 cá + hiển thị B − A = kết quả (1,8s),
   *   kiểm tra đủ 5/5 cá thì thắng ngay; chưa đủ thì chuyển lượt.
   * - Sai: cá lắc nhẹ + tiếng Boop nhẹ nhàng + giữ nguyên xúc xắc & phép tính + cho chọn lại.
   */
  const handleSelectFish = useCallback(
    (fish: PondFishSpec, initiatedByTobi = false) => {
      if (pauseCtrl.isPausedRef.current) return;
      const mode = modeRef.current;
      const currentPair = rolledPairRef.current;
      if (!mode || !currentPair || phaseRef.current !== 'selecting') return;

      const activeTurn = turnRef.current;
      if (mode === 'vs_tobi' && activeTurn === 'right' && !initiatedByTobi) return;
      if (caughtFishIdsRef.current.includes(fish.id)) return;

      cauCaAudio.playFishBubbleTap();
      const expectedAnswer = currentPair.b - currentPair.a;
      const isHumanActor = mode === 'two_teams' || (activeTurn === 'left' && !initiatedByTobi);
      const taskKey =
        currentTaskKeyRef.current || `cauca-${activeTurn}-${currentPair.b}-${currentPair.a}`;

      if (fish.value === expectedAnswer) {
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
        const activeLevel = levelRef.current;
        // KHÓA NGAY LẬP TỨC chống nhấn đúp hoặc hai người cùng câu một con cá
        phaseRef.current = 'catching';
        markSmartDiceCollectionProgress(smartDiceTrackerRef.current);
        setPhase('catching');
        setIsTobiThinking(false);
        setWrongFishId(null);
        setWrongPromptVisible(false);
        setTobiMood('correct');
        setCaughtMatchFish(fish);

        const randomPraise =
          dynamicPraise ?? CORRECT_PRAISES[Math.floor(Math.random() * CORRECT_PRAISES.length)];
        const praiseText =
          activeLevel === 'advanced'
            ? initiatedByTobi
              ? `TOBI đã câu cá ${fish.expression ?? fish.value}!`
              : `${randomPraise} Hai phép tính có kết quả bằng nhau!`
            : initiatedByTobi
              ? `TOBI câu được cá số ${fish.value}!`
              : randomPraise;
        setCaughtPraise(praiseText);
        setStatusBanner(
          activeLevel === 'advanced' && fish.expression
            ? `${currentPair.b} − ${currentPair.a} = ${fish.expression} (= ${expectedAnswer}). ${praiseText}`
            : `${currentPair.b} − ${currentPair.a} = ${expectedAnswer}. ${praiseText}`
        );

        // Bước 1: Con cá phát sáng + lưỡi câu kéo cá lên + tiếng nước bắn & nhạc vui
        setCatchingFish(fish);
        cauCaAudio.playFishCatchSuccess();

        const flightPlan = measureFishFlight(fish, activeTurn);

        scheduleTimeout(() => {
          if (phaseRef.current === 'finished') return;

          // Cá biến mất khỏi hồ vĩnh viễn trong ván (giữ nguyên vị trí các cá còn lại)
          const nextCaughtIds = [...caughtFishIdsRef.current, fish.id];
          caughtFishIdsRef.current = nextCaughtIds;
          setCaughtFishIds(nextCaughtIds);
          setCatchingFish(null);

          // Cá bay mượt mà vào giỏ người chơi
          if (flightPlan) {
            setFlyingFish(flightPlan);
          }

          scheduleTimeout(() => {
            if (phaseRef.current === 'finished') return;
            setFlyingFish(null);
            cauCaAudio.playBasketDropChime();

            let updatedBasketCount = 0;
            if (activeTurn === 'left') {
              const nextLeft = [...leftBasketRef.current, fish];
              leftBasketRef.current = nextLeft;
              setLeftBasket(nextLeft);
              updatedBasketCount = nextLeft.length;
            } else {
              const nextRight = [...rightBasketRef.current, fish];
              rightBasketRef.current = nextRight;
              setRightBasket(nextRight);
              updatedBasketCount = nextRight.length;
            }
            setBouncingBasketSide(activeTurn);

            // Kiểm tra điều kiện chiến thắng ngay khi đạt 5 con cá
            if (updatedBasketCount >= TARGET_FISH_TO_WIN) {
              scheduleTimeout(() => {
                triggerVictory(
                  mode,
                  activeTurn,
                  leftBasketRef.current.length,
                  rightBasketRef.current.length
                );
              }, 420);
              return;
            }

            // Giữ kết quả hoàn chỉnh thêm một nhịp (~1.8s–2.1s tổng sau khi bắt đầu câu) để bé quan sát rồi chuyển lượt
            const observeHoldMs =
              activeLevel === 'advanced' ? ADVANCED_CATCH_OBSERVE_HOLD_MS : CATCH_OBSERVE_HOLD_MS;
            const remainingHoldMs = Math.max(
              700,
              observeHoldMs - (HOOK_PULL_MS + FLY_TO_BASKET_MS)
            );
            scheduleTimeout(() => {
              if (phaseRef.current === 'finished') return;
              setBouncingBasketSide(null);
              const nextSide: CauCaPlayerSide = activeTurn === 'left' ? 'right' : 'left';
              switchToNextTurn(nextSide, mode);
            }, remainingHoldMs);
          }, FLY_TO_BASKET_MS);
        }, HOOK_PULL_MS);

        return;
      }

      // CHỌN SAI CÁ: lắc nhẹ cá, tiếng Boop nhẹ, nhắc thử lại + gợi ý 3 mức, giữ nguyên xúc xắc & lượt
      if (mode === 'vs_tobi' && activeTurn === 'left' && !initiatedByTobi) {
        taskWrongAttemptRef.current = true;
      }
      cauCaAudio.playWrongBoop();
      recordLearningWrong({
        side: activeTurn,
        taskKey,
        isHuman: isHumanActor,
        playSound: false,
      });
      setTobiMood('retry');
      setWrongFishId(fish.id);
      setWrongPromptVisible(true);
      setStatusBanner('Bạn thử lại nhé!');

      scheduleTimeout(() => {
        setWrongFishId((curr) => (curr === fish.id ? null : curr));
      }, 420);
    },
    [
      measureFishFlight,
      pauseCtrl.isPausedRef,
      recordLearningCorrect,
      recordLearningWrong,
      scheduleTimeout,
      switchToNextTurn,
      triggerVictory,
    ]
  );

  useEffect(() => {
    handleSelectFishRef.current = handleSelectFish;
  }, [handleSelectFish]);

  /**
   * Chu trình GIEO ĐỒNG THỜI HAI XÚC XẮC A & B (~7 giây):
   * - 0 -> 3000ms: Hai xúc xắc xoay lăn chậm + tiếng lộc cộc
   * - 3000 -> 4000ms: Giảm tốc từ từ, dừng đúng giá trị hợp lệ của thuật toán thông minh + tiếng "Ting!"
   * - 4000 -> 7000ms: Giữ nguyên kết quả hai xúc xắc ít nhất 3 giây để học sinh quan sát & đọc số
   * - Từ 7000ms: Hiện "BÉ HÃY CÂU CON CÁ THÍCH HỢP!" & phép tính B − A = ?, mở khóa chọn cá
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

      cauCaAudio.unlock();
      rolledTurnIdRef.current = turnId;
      phaseRef.current = 'rolling';

      setPhase('rolling');
      setDiceMotion('rolling');
      setRolledPair(null);
      rolledPairRef.current = null;
      setDieJustLanded(false);
      setHasRolledInMatch(true);
      setWrongFishId(null);
      setWrongPromptVisible(false);
      setCaughtPraise(null);

      const activeLevel = levelRef.current;
      // Thuật toán xúc xắc thông minh: chỉ gieo cặp (A, B) có hiệu B − A ứng với cá CHƯA ĐƯỢC CÂU
      const chosenPair = rollSmartDicePair(
        caughtFishIdsRef.current,
        smartDiceTrackerRef.current,
        activeLevel
      );
      const actorName = getPlayerName(mode, activeTurn);
      setTobiMood('encourage');
      setStatusBanner(
        initiatedByTobi
          ? 'TOBI đang gieo đồng thời hai xúc xắc...'
          : `${actorName} đang gieo hai xúc xắc A và B...`
      );
      cauCaAudio.playSlowDiceRollSequence();

      let previewA = dieAFace;
      let previewB = dieBFace;

      ROLL_FACE_CHANGE_MS.forEach((delayMs) => {
        scheduleTimeout(() => {
          previewA = pickDifferentFaceFromSet(previewA, DICE_A_VALUES);
          previewB = pickDifferentFaceFromSet(previewB, DICE_B_VALUES);
          setDieAFace(previewA);
          setDieBFace(previewB);
        }, delayMs);
      });

      scheduleTimeout(() => {
        phaseRef.current = 'decelerating';
        setPhase('decelerating');
        setDiceMotion('decelerating');
      }, ROLL_DECELERATE_AT_MS);

      scheduleTimeout(() => {
        previewA = pickDifferentFaceFromSet(previewA, DICE_A_VALUES);
        previewB = pickDifferentFaceFromSet(previewB, DICE_B_VALUES);
        setDieAFace(previewA);
        setDieBFace(previewB);
      }, ROLL_DECEL_FACE_1_MS);

      scheduleTimeout(() => {
        previewA = pickDifferentFaceFromSet(chosenPair.a, DICE_A_VALUES);
        previewB = pickDifferentFaceFromSet(chosenPair.b, DICE_B_VALUES);
        setDieAFace(previewA);
        setDieBFace(previewB);
      }, ROLL_DECEL_FACE_2_MS);

      // Dừng đúng mặt số sau 4 giây, giữ nguyên ít nhất 3 giây rồi mở khóa câu cá
      scheduleTimeout(() => {
        phaseRef.current = 'holding_result';
        rolledPairRef.current = chosenPair;
        setPhase('holding_result');
        setDiceMotion('holding');
        setDieAFace(chosenPair.a);
        setDieBFace(chosenPair.b);
        setRolledPair(chosenPair);
        setDieJustLanded(true);
        cauCaAudio.playDiceStopTing();
        setTobiMood('encourage');

        setStatusBanner(
          `Xúc xắc B là ${chosenPair.b}, xúc xắc A là ${chosenPair.a}. Cùng đọc số nhé!`
        );

        scheduleTimeout(() => {
          if (phaseRef.current === 'finished') return;
          phaseRef.current = 'selecting';
          setPhase('selecting');

          if (mode === 'vs_tobi' && activeTurn === 'right') {
            setIsTobiThinking(true);
            setStatusBanner(`TOBI đang tính nhẩm ${chosenPair.b} − ${chosenPair.a} = ?`);

            scheduleTimeout(() => {
              if (phaseRef.current !== 'selecting' || turnRef.current !== 'right') return;
              const targetFish = getPondFishByValue(chosenPair.diff, levelRef.current);
              if (targetFish && !caughtFishIdsRef.current.includes(targetFish.id)) {
                handleSelectFishRef.current(targetFish, true);
              }
            }, TOBI_THINK_MS);
          } else {
            taskWrongAttemptRef.current = false;
            taskCounterRef.current += 1;
            currentTaskKeyRef.current = `cauca-${activeTurn}-${chosenPair.b}-${chosenPair.a}-${taskCounterRef.current}`;
            clearLearningBanner();
            setIsTobiThinking(false);
            setStatusBanner(
              levelRef.current === 'advanced'
                ? `${actorName} hãy tính ${chosenPair.b} − ${chosenPair.a} = ? và tìm cá có phép tính cùng kết quả!`
                : `${actorName} hãy tính ${chosenPair.b} − ${chosenPair.a} = ? rồi nhấn chọn con cá thích hợp!`
            );
          }
        }, RESULT_HOLD_MS);
      }, ROLL_STOP_AT_MS);
    },
    [clearLearningBanner, dieAFace, dieBFace, getPlayerName, pauseCtrl.isPausedRef, scheduleTimeout, turnId]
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
      cauCaAudio.playButtonPop();
      pauseCtrl.pauseGame();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [outcome, pauseCtrl, pendingConfirm, stage]);

  const handleSoundToggle = () => {
    cauCaAudio.unlock();
    onToggleSound();
  };

  const handleBackToLibrary = () => {
    matchSessionRef.current += 1;
    stopGuideVideo();
    resetAndClearAll();
    cauCaAudio.stopAll();
    cauCaAudio.playButtonPop();
    onBackLibrary(game.volume);
  };

  const requestActionWithConfirm = (action: PendingConfirmAction) => {
    cauCaAudio.playButtonPop();
    if (!hasRolledInMatch || phase === 'finished') {
      executeConfirmedAction(action);
      return;
    }
    setPendingConfirm(action);
  };

  const executeConfirmedAction = (action: PendingConfirmAction) => {
    setPendingConfirm(null);
    if (action.type === 'restart') {
      if (selectedMode) startFreshMatch(selectedMode, selectedLevel);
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

  const canHumanSelectFish =
    !pauseCtrl.isPaused &&
    phase === 'selecting' &&
    !outcome &&
    !(selectedMode === 'vs_tobi' && turn === 'right');

  const rollButtonLabel =
    phase === 'rolling' || phase === 'decelerating'
      ? 'ĐANG GIEO...'
      : phase === 'holding_result'
        ? 'QUAN SÁT SỐ!'
        : phase === 'selecting' || phase === 'catching'
          ? 'HÃY CHỌN CÁ!'
          : isTobiTurn
            ? 'LƯỢT TOBI...'
            : 'GIEO XÚC XẮC';

  // =========================================================================
  // MÀN HÌNH 1: VIDEO TOBI HƯỚNG DẪN CÁCH CHƠI + NÚT CHƠI NGAY
  // =========================================================================
  if (stage === 'guide') {
    return (
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#ECFEFF] via-[#F0F9FF] to-[#E0F2FE] flex flex-col overflow-hidden">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-2.5 sm:py-4 flex flex-col items-center justify-between gap-2 sm:gap-3">
          <div className="w-full flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={handleBackToLibrary}
              aria-label="Quay lại kho trò chơi"
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-slate-800 font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <ChevronLeft className="w-4 h-4 text-sky-600 shrink-0" />
              <span>Quay lại</span>
            </button>

            <div className="flex items-center gap-2 shrink-0">
              <LearningInfoButton
                onClick={() => {
                  cauCaAudio.playButtonPop();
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
                className="min-w-[40px] min-h-[40px] px-3 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-sky-900 inline-flex items-center justify-center gap-1 text-xs font-bold shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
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

          <div className="w-full flex-1 min-h-0 flex flex-col items-center justify-center gap-2.5 sm:gap-3.5">
            <div className="flex flex-col items-center text-center gap-0.5 shrink-0">
              <h1 className="font-display text-2xl sm:text-3xl font-black tracking-tight text-sky-950 leading-tight">
                CÂU CÁ
              </h1>
              <p className="font-display text-xs sm:text-sm font-extrabold text-sky-700">
                Cùng TOBI trở thành những tay câu cừ khôi!
              </p>
            </div>

            <div className="ctct-guide-video relative rounded-2xl sm:rounded-3xl border-[3px] border-sky-300 bg-sky-950 shadow-lg shadow-sky-200/70 overflow-hidden shrink-0">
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
                    aria-label="Video TOBI hướng dẫn chơi trò Câu cá"
                    className="w-full h-full object-contain block bg-sky-950"
                  />
                  {!guideVideoStarted && (
                    <button
                      type="button"
                      onClick={() => {
                        cauCaAudio.unlock();
                        cauCaAudio.playButtonPop();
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
                          ? 'Xem lại video hướng dẫn trò chơi Câu cá'
                          : 'Phát video hướng dẫn trò chơi Câu cá'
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
                <div className="w-full h-full bg-gradient-to-br from-[#0284C7] via-[#0EA5E9] to-[#14B8A6] flex flex-col items-center justify-center p-4 text-center text-white">
                  <div className="flex items-center justify-center gap-3 sm:gap-5">
                    <NumberCubeDice3D variant="A" value={3} className="w-14 h-14 sm:w-16 sm:h-16" />
                    <div className="w-20 h-20 sm:w-24 sm:h-24 drop-shadow-md">
                      <TobiVectorSvg mood="welcome" />
                    </div>
                    <NumberCubeDice3D variant="B" value={9} className="w-14 h-14 sm:w-16 sm:h-16" />
                  </div>
                  <p className="mt-2 font-display text-base sm:text-lg font-black leading-snug drop-shadow-xs">
                    Khu vực video TOBI hướng dẫn cách chơi
                  </p>
                  <p className="mt-0.5 text-xs sm:text-sm font-semibold text-white/95">
                    Khung video 16:9 đã sẵn sàng để bổ sung video hướng dẫn trò Câu cá
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                stopGuideVideo();
                cauCaAudio.unlock();
                cauCaAudio.playButtonPop();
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
            cauCaAudio.playButtonPop();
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
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#ECFEFF] via-[#F0F9FF] to-[#E0F2FE] flex flex-col overflow-y-auto">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-3 sm:py-5 flex flex-col items-center justify-between gap-3">
          <div className="w-full flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={() => {
                cauCaAudio.playButtonPop();
                setStage('guide');
              }}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-slate-800 font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <ChevronLeft className="w-4 h-4 text-sky-600 shrink-0" />
              <span>Xem lại hướng dẫn</span>
            </button>

            <button
              type="button"
              onClick={handleSoundToggle}
              aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
              className="min-w-[40px] min-h-[40px] px-3 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-sky-900 inline-flex items-center justify-center gap-1 text-xs font-bold shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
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
                CÂU CÁ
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
                  cauCaAudio.unlock();
                  cauCaAudio.playButtonPop();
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
                <span className="text-xs sm:text-sm font-semibold text-sky-700">
                  Gieo 2 xúc xắc A và B, tính nhẩm phép trừ B − A và câu đủ 5 con cá
                </span>
                {(progress?.basic.plays ?? 0) > 0 && (
                  <StarRewardStrip earned={progress?.basic.bestStars ?? 0} total={3} size="sm" />
                )}
              </button>

              {/* NÂNG CAO – BÉ CHINH PHỤC */}
              <button
                type="button"
                onClick={() => {
                  cauCaAudio.unlock();
                  cauCaAudio.playButtonPop();
                  levelRef.current = 'advanced';
                  setSelectedLevel('advanced');
                  setSelectedMode(null);
                  setStage('choose_mode');
                }}
                className="group min-h-[164px] sm:min-h-[182px] p-5 rounded-3xl bg-amber-50 hover:bg-amber-100/90 active:scale-[0.98] border-2 border-amber-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <span className="w-12 h-12 rounded-2xl bg-amber-200/85 text-amber-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Trophy className="w-6 h-6" />
                </span>
                <span className="font-display text-lg sm:text-xl font-black text-amber-950">
                  NÂNG CAO – BÉ CHINH PHỤC
                </span>
                <span className="text-xs sm:text-sm font-semibold text-amber-800">
                  Tính hiệu B − A rồi câu con cá ghi phép tính có kết quả bằng nhau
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
  // MÀN HÌNH 3: CHỌN HÌNH THỨC CHƠI (VÀO THẲNG BÀN CHƠI TOÀN MÀN HÌNH)
  // =========================================================================
  if (stage === 'choose_mode') {
    return (
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#ECFEFF] via-[#F0F9FF] to-[#E0F2FE] flex flex-col overflow-y-auto">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-3 sm:py-5 flex flex-col items-center justify-between gap-3">
          <div className="w-full flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={() => {
                cauCaAudio.playButtonPop();
                setStage('choose_level');
              }}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-slate-800 font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <ChevronLeft className="w-4 h-4 text-sky-600 shrink-0" />
              <span>Chọn mức độ</span>
            </button>

            <button
              type="button"
              onClick={handleSoundToggle}
              aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
              className="min-w-[40px] min-h-[40px] px-3 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-sky-900 inline-flex items-center justify-center gap-1 text-xs font-bold shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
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
              <p className="font-display text-xs sm:text-sm font-black tracking-wide text-sky-700">
                {selectedLevel === 'advanced'
                  ? 'NÂNG CAO – BÉ CHINH PHỤC'
                  : 'CƠ BẢN – BÉ LÀM QUEN'}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-black text-slate-900">
                Chọn hình thức chơi
              </h1>
              <p className="text-xs sm:text-sm font-bold text-slate-600">
                Ai câu được 5 con cá trước sẽ giành chiến thắng!
              </p>
            </div>

            <div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              {/* CHƠI CÙNG TOBI */}
              <button
                type="button"
                onClick={() => {
                  cauCaAudio.unlock();
                  cauCaAudio.playButtonPop();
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
                <span className="text-xs sm:text-sm font-semibold text-purple-700">
                  Bé (giỏ đỏ cam) thi cùng TOBI (giỏ xanh dương) câu đủ 5 con cá trước
                </span>
              </button>

              {/* HAI ĐỘI CHƠI */}
              <button
                type="button"
                onClick={() => {
                  cauCaAudio.unlock();
                  cauCaAudio.playButtonPop();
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
                <span className="text-xs sm:text-sm font-semibold text-rose-700">
                  Đội Gà Con (đỏ cam) và Đội Thỏ Trắng (xanh dương) tự gieo xúc xắc & câu cá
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
  // MÀN HÌNH 4: BÀN CHƠI TOÀN MÀN HÌNH (100dvh, KHÔNG CUỘN, HỒ CÁ RỘNG TỐI ĐA)
  // =========================================================================
  const showQuestionEquation =
    rolledPair !== null && (phase === 'selecting' || phase === 'catching');
  const activeHintContext: HintContext | null =
    rolledPair !== null && phase === 'selecting'
      ? {
          gameId: game.id,
          level: selectedLevel,
          dicePair: [rolledPair.b, rolledPair.a],
        }
      : null;

  return (
    <div className="nhat-trung-viewport fixed inset-0 z-50 w-full h-[100dvh] overflow-hidden bg-gradient-to-br from-[#ECFEFF] via-[#BAE6FD] to-[#E0F2FE] flex flex-col select-none">
      <div
        data-game-paused={pauseCtrl.isPaused ? 'true' : 'false'}
        inert={pauseCtrl.isPaused || undefined}
        className="flex-1 min-h-0 flex flex-col overflow-hidden"
      >
      {/* Thanh điều khiển siêu gọn trên cùng */}
      <header className="w-full shrink-0 px-2 sm:px-3.5 py-1 bg-white/94 backdrop-blur-xs border-b border-sky-200/90 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => requestActionWithConfirm({ type: 'back_library' })}
            aria-label="Quay lại kho trò chơi"
            className="min-h-[32px] px-2.5 py-1 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-slate-800 font-display font-extrabold text-xs inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ChevronLeft className="w-4 h-4 text-sky-700 shrink-0" />
            <span className="hidden sm:inline">Kho trò chơi</span>
          </button>

          <div className="min-w-0 flex items-baseline gap-2 truncate">
            <h1 className="font-display text-sm sm:text-base font-black text-sky-950 whitespace-nowrap shrink-0">
              CÂU CÁ
            </h1>
            <span className="hidden xl:inline text-xs font-extrabold text-sky-700 whitespace-nowrap shrink-0">
              {selectedLevel === 'advanced'
                ? 'Nâng cao – Bé chinh phục'
                : 'Cơ bản – Bé làm quen'}
            </span>
          </div>
        </div>

        {/* Thông báo lượt chơi nổi bật giữa thanh trên + số cá trong hồ (dạng chữ sạch) */}
        <div className="hidden sm:flex items-center gap-2.5 min-w-0">
          <StageTurnBanner
            side={turn}
            mode={selectedMode ?? 'vs_tobi'}
            leftName={leftName}
            rightName={rightName}
            finished={Boolean(outcome)}
          />
          <span className="font-display text-xs lg:text-sm font-black text-sky-900 tabular-nums whitespace-nowrap shrink-0">
            Còn {remainingFishCount}/11 cá · Đích 5 cá
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => requestActionWithConfirm({ type: 'restart' })}
            aria-label="Chơi lại ván mới"
            className="min-h-[32px] px-2.5 py-1 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-sky-900 font-display font-extrabold text-xs inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5 text-sky-700 shrink-0" />
            <span className="hidden md:inline">Chơi lại</span>
          </button>

          <GameVolumeControl
            soundEnabled={soundEnabled}
            onToggleSound={handleSoundToggle}
            tone="sky"
            size="sm"
          />

          {phase !== 'finished' && !outcome && (
            <PauseGameButton
              onClick={() => {
                cauCaAudio.playButtonPop();
                pauseCtrl.pauseGame();
              }}
            />
          )}
        </div>
      </header>

      {/* Nhắc xoay ngang nhẹ nhàng nếu học sinh mở bằng điện thoại đặt dọc */}
      {isPhonePortrait && (
        <div className="shrink-0 px-2 pt-1">
          <ClassroomPortraitBanner message="Xoay ngang điện thoại để xem hồ cá và hai xúc xắc rõ nhất nhé!" />
        </div>
      )}

      {/* KHU VỰC CHƠI CHÍNH: Bố cục ngang 3 cột (12.5% - ~65% Hồ cá - ~22.5% Điều khiển) */}
      <main
        className={`flex-1 min-h-0 w-full p-1 sm:p-1.5 lg:p-2 flex gap-1.5 sm:gap-2 overflow-hidden ${
          isPortrait ? 'flex-col' : 'flex-row items-stretch'
        }`}
      >
        {/* ===============================================================
            CỘT TRÁI: HỌC SINH / ĐỘI GÀ CON + GIỎ CÁ ĐỎ CAM + TOBI ĐỒNG HÀNH
           =============================================================== */}
        {!isPortrait ? (
          <aside className="w-[12.5%] min-w-[130px] max-w-[172px] shrink-0 flex flex-col justify-between gap-1.5 min-h-0">
            {/* Thẻ Người chơi 1 + Giỏ cá đỏ cam */}
            <div
              className={`rounded-2xl border-2 p-2 shadow-sm flex flex-col items-center text-center gap-1 transition-all ${getPlayerCardFrameClasses(
                'left',
                turn === 'left',
                Boolean(outcome)
              )}`}
            >
              {selectedMode === 'two_teams' ? (
                <ChickTeamSvg className="w-9 h-9 xl:w-11 xl:h-11 shrink-0" />
              ) : (
                <StudentAvatarSvg className="w-9 h-9 xl:w-11 xl:h-11 shrink-0" />
              )}

              <p className="font-display text-xs xl:text-sm font-black text-orange-950 leading-tight truncate w-full">
                {leftName}
              </p>

              <div ref={leftBasketElRef} className="shrink-0">
                <PondFishBasketSvg
                  side="left"
                  caughtFish={leftBasket}
                  bouncing={bouncingBasketSide === 'left'}
                  winnerGlow={outcome?.winner === 'left'}
                  className="w-18 h-14 xl:w-20 xl:h-15"
                />
              </div>

              <p className="font-display text-base xl:text-lg font-black text-orange-700 tabular-nums leading-tight">
                {leftBasket.length}/5 CÁ
              </p>

              <PlayerTurnBadge
                side="left"
                isActive={turn === 'left'}
                finished={Boolean(outcome)}
                mode={selectedMode ?? 'vs_tobi'}
              />
            </div>

            {/* Khung TOBI đồng hành & nhắc luật gọn */}
            <div className="flex-1 min-h-0 rounded-2xl border border-sky-200/90 bg-white/92 p-2 [@media(max-height:560px)]:p-1.5 flex flex-col items-center justify-center text-center gap-1.5 [@media(max-height:560px)]:gap-1 shadow-2xs overflow-hidden">
              <div className="[@media(max-height:560px)]:hidden">
                <TobiMascot mood={tobiMood} size="xs" />
              </div>

              <p className="font-display text-[11px] xl:text-xs font-extrabold text-slate-800 leading-snug line-clamp-4">
                {statusBanner}
              </p>

              <div className="w-full pt-1 border-t border-sky-100 text-[10px] font-bold text-sky-800 leading-tight shrink-0">
                {selectedLevel === 'advanced' ? (
                  <>
                    <p>Tính B − A rồi câu cá</p>
                    <p className="mt-0.5">có phép tính bằng kết quả!</p>
                  </>
                ) : (
                  <>
                    <p>Lấy số B − số A</p>
                    <p className="mt-0.5">Câu đủ 5 cá là thắng!</p>
                  </>
                )}
              </div>
            </div>
          </aside>
        ) : (
          /* Thanh thông tin hai người chơi + giỏ cá gọn khi điện thoại đặt dọc */
          <div className="shrink-0 grid grid-cols-2 gap-1.5">
            <div
              className={`rounded-xl border-2 px-2 py-1 bg-white/95 flex items-center justify-between gap-1 ${
                turn === 'left' && !outcome
                  ? 'border-orange-500 bg-orange-50/80'
                  : 'border-orange-200'
              }`}
            >
              <div className="min-w-0">
                <p className="font-display text-xs font-black text-slate-900 truncate">{leftName}</p>
                <p className="text-xs font-black text-orange-700 tabular-nums">
                  {leftBasket.length}/5 CÁ
                </p>
              </div>
              <div ref={leftBasketElRef} className="shrink-0">
                <PondFishBasketSvg side="left" caughtFish={leftBasket} className="w-11 h-9" />
              </div>
            </div>

            <div
              className={`rounded-xl border-2 px-2 py-1 bg-white/95 flex items-center justify-between gap-1 ${
                turn === 'right' && !outcome
                  ? 'border-sky-500 bg-sky-50/80'
                  : 'border-sky-200'
              }`}
            >
              <div className="min-w-0">
                <p className="font-display text-xs font-black text-slate-900 truncate">{rightName}</p>
                <p className="text-xs font-black text-sky-700 tabular-nums">
                  {rightBasket.length}/5 CÁ
                </p>
              </div>
              <div ref={rightBasketElRef} className="shrink-0">
                <PondFishBasketSvg side="right" caughtFish={rightBasket} className="w-11 h-9" />
              </div>
            </div>
          </div>
        )}

        {/* ===============================================================
            CHÍNH GIỮA (~65%): HỒ CÁ KÌ DIỆU (11 CHÚ CÁ THẬT TO & RÕ)
           =============================================================== */}
        <section
          aria-label="Hồ cá kì diệu"
          className="relative flex-1 min-w-0 min-h-0 rounded-2xl border-2 border-sky-300/95 bg-[#CFFAFE] shadow-md overflow-hidden flex items-center justify-center p-0.5 sm:p-1"
        >
          {isDataValid ? (
            <WonderPondBoardSvg
              fishes={pondFishes}
              caughtIds={caughtFishIds}
              canSelectFish={canHumanSelectFish}
              wrongFishId={wrongFishId}
              catchingFish={catchingFish}
              registerFishRef={registerFishRef}
              onSelectFish={(fish) => handleSelectFish(fish, false)}
            />
          ) : (
            <p className="text-sm font-bold text-rose-700">Dữ liệu trò chơi không hợp lệ.</p>
          )}
        </section>

        {/* ===============================================================
            CỘT PHẢI (~22.5%): ĐỐI THỦ + GIỎ CÁ 2 + HAI XÚC XẮC A & B + PHÉP TÍNH B − A = ?
           =============================================================== */}
        <aside
          className={
            isPortrait
              ? 'shrink-0 rounded-2xl border-2 border-sky-200 bg-white/95 p-1.5 sm:p-2 shadow-sm grid grid-cols-12 gap-1.5 sm:gap-2 items-stretch'
              : 'w-[22.5%] min-w-[238px] max-w-[322px] shrink-0 flex flex-col gap-1.5 [@media(max-height:560px)]:gap-1 min-h-0'
          }
        >
          {/* 1. Thẻ Người chơi 2 + Giỏ cá xanh dương */}
          {!isPortrait && (
            <div
              className={`shrink-0 rounded-2xl border-2 px-2.5 py-2 [@media(max-height:560px)]:py-1 shadow-sm flex flex-col gap-1 transition-all ${getPlayerCardFrameClasses(
                'right',
                turn === 'right',
                Boolean(outcome)
              )}`}
            >
              <div className="flex items-center gap-2">
                {selectedMode === 'two_teams' ? (
                  <BunnyTeamSvg className="w-9 h-9 [@media(max-height:560px)]:w-7 [@media(max-height:560px)]:h-7 shrink-0" />
                ) : (
                  <TobiMascot mood={isTobiThinking ? 'encourage' : tobiMood} size="xs" />
                )}

                <div className="min-w-0 flex-1">
                  <p className="font-display text-xs xl:text-sm font-black text-sky-950 truncate leading-tight">
                    {rightName}
                  </p>
                  <p className="font-display text-base xl:text-lg font-black text-sky-700 tabular-nums leading-tight mt-0.5">
                    {rightBasket.length}/5 CÁ
                  </p>
                </div>

                <div ref={rightBasketElRef} className="shrink-0">
                  <PondFishBasketSvg
                    side="right"
                    caughtFish={rightBasket}
                    bouncing={bouncingBasketSide === 'right'}
                    winnerGlow={outcome?.winner === 'right'}
                    className="w-15 h-12 [@media(max-height:560px)]:w-11 [@media(max-height:560px)]:h-9"
                  />
                </div>
              </div>

              <PlayerTurnBadge
                side="right"
                isActive={turn === 'right'}
                finished={Boolean(outcome)}
                isThinking={isTobiThinking}
                mode={selectedMode ?? 'vs_tobi'}
              />
            </div>
          )}

          {/* 2. Khối HAI XÚC XẮC SỐ A (0–5) & B (5–10) + NÚT GIEO XÚC XẮC CHUNG */}
          <div
            className={
              isPortrait
                ? 'col-span-5 flex flex-col items-center justify-center gap-1.5'
                : 'shrink-0 rounded-2xl border-2 border-sky-300/95 bg-gradient-to-b from-sky-50/95 to-white p-2 [@media(max-height:560px)]:p-1.5 shadow-sm flex flex-col items-center gap-1.5 [@media(max-height:560px)]:gap-1'
            }
          >
            <div className={`w-full flex items-center justify-center ${isPortrait ? 'gap-2' : 'gap-3'}`}>
              {/* Xúc xắc A: Màu xanh dương (0–5) */}
              <div className="flex flex-col items-center gap-0.5">
                <NumberCubeDice3D
                  variant="A"
                  value={dieAFace}
                  motion={diceMotion}
                  justLanded={dieJustLanded}
                  className={
                    isPortrait
                      ? 'w-11 h-11 sm:w-14 sm:h-14'
                      : 'w-16 h-16 lg:w-18 lg:h-18 xl:w-20 xl:h-20 [@media(max-height:560px)]:w-11 [@media(max-height:560px)]:h-11'
                  }
                />
                <span className="text-[10px] sm:text-[11px] font-extrabold text-sky-900 leading-none">
                  Xúc xắc A
                </span>
              </div>

              {/* Xúc xắc B: Màu xanh lá cây (5–10) */}
              <div className="flex flex-col items-center gap-0.5">
                <NumberCubeDice3D
                  variant="B"
                  value={dieBFace}
                  motion={diceMotion}
                  justLanded={dieJustLanded}
                  className={
                    isPortrait
                      ? 'w-11 h-11 sm:w-14 sm:h-14'
                      : 'w-16 h-16 lg:w-18 lg:h-18 xl:w-20 xl:h-20 [@media(max-height:560px)]:w-11 [@media(max-height:560px)]:h-11'
                  }
                />
                <span className="text-[10px] sm:text-[11px] font-extrabold text-lime-800 leading-none">
                  Xúc xắc B
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={!canHumanRoll}
              onClick={() => executeRollDice(false)}
              className={`w-full ${
                isPortrait
                  ? 'min-h-[44px] px-2 py-1 text-xs sm:text-sm rounded-xl'
                  : 'min-h-[44px] xl:min-h-[50px] [@media(max-height:560px)]:min-h-[36px] px-3 py-1.5 [@media(max-height:560px)]:py-1 rounded-2xl text-sm xl:text-base'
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

          {/* 3. KHU VỰC PHÉP TÍNH B − A = ? CỐ ĐỊNH (Không che hồ cá, không xô lệch bố cục) */}
          <div
            className={
              isPortrait
                ? 'relative col-span-7 rounded-xl border border-amber-300/95 bg-amber-50/45 p-2 flex flex-col items-center justify-center text-center gap-1'
                : 'relative flex-1 min-h-0 rounded-2xl border-2 border-amber-300/95 bg-white p-2 [@media(max-height:560px)]:p-1.5 shadow-sm flex flex-col items-center justify-center text-center gap-1.5 [@media(max-height:560px)]:gap-1'
            }
          >
            {phase === 'catching' && rolledPair ? (
              selectedLevel === 'advanced' && caughtMatchFish?.expression ? (
                <div className="w-full flex flex-col items-center justify-center gap-1 animate-tobi-correct-pop">
                  <p className="font-display text-[11px] xl:text-xs font-black text-emerald-700 leading-tight">
                    {caughtPraise ?? 'Tuyệt vời! Hai phép tính có kết quả bằng nhau!'}
                  </p>
                  <div className="w-full px-2 py-1.5 [@media(max-height:560px)]:py-1 rounded-2xl bg-emerald-50 border-2 border-emerald-300 font-display font-black tabular-nums flex flex-col items-center gap-0.5">
                    <div className="text-lg lg:text-xl xl:text-2xl [@media(max-height:560px)]:text-base leading-tight flex items-center justify-center gap-1.5">
                      <span className="text-emerald-700">
                        {rolledPair.b} − {rolledPair.a} = {rolledPair.diff}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="text-sky-700">
                        {caughtMatchFish.expression} = {caughtMatchFish.value}
                      </span>
                    </div>
                    <div className="text-base lg:text-lg xl:text-xl [@media(max-height:560px)]:text-sm leading-tight text-amber-700">
                      {rolledPair.b} − {rolledPair.a} = {caughtMatchFish.expression}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="w-full flex flex-col items-center justify-center gap-1.5 animate-tobi-correct-pop">
                  <p className="font-display text-sm xl:text-base font-black text-emerald-700 leading-tight">
                    {caughtPraise ?? 'Chính xác!'}
                  </p>
                  <div className="px-3 py-1.5 rounded-2xl bg-emerald-50 border-2 border-emerald-300 font-display font-black text-3xl lg:text-4xl xl:text-[42px] leading-none tabular-nums flex items-center justify-center gap-2">
                    <span className="text-emerald-700">{rolledPair.b}</span>
                    <span className="text-slate-900">−</span>
                    <span className="text-sky-700">{rolledPair.a}</span>
                    <span className="text-slate-900">=</span>
                    <span className="text-amber-600">{rolledPair.diff}</span>
                  </div>
                </div>
              )
            ) : showQuestionEquation && rolledPair ? (
              <div className="w-full flex flex-col items-center justify-center gap-1.5 [@media(max-height:560px)]:gap-1">
                <div className="inline-flex items-center gap-1 text-sky-900 font-display font-black text-xs xl:text-sm leading-tight">
                  <Fish className="w-4 h-4 text-sky-600 shrink-0" />
                  <span>
                    {isTobiThinking
                      ? 'TOBI ĐANG TÍNH NHẨM...'
                      : selectedLevel === 'advanced'
                        ? 'CÂU CÁ CÓ KẾT QUẢ BẰNG HIỆU!'
                        : 'BÉ HÃY CÂU CON CÁ THÍCH HỢP!'}
                  </span>
                </div>

                <div className="px-3 py-1.5 rounded-2xl bg-sky-50/90 border-2 border-sky-200 font-display font-black text-3xl lg:text-4xl xl:text-[42px] [@media(max-height:560px)]:text-2xl leading-none tabular-nums flex items-center justify-center gap-2">
                  <span className="text-emerald-700">{rolledPair.b}</span>
                  <span className="text-slate-900">−</span>
                  <span className="text-sky-700">{rolledPair.a}</span>
                  <span className="text-slate-900">=</span>
                  <span className="text-orange-600">?</span>
                </div>

                <div className="w-full text-left pt-0.5">
                  <TobiHintInlineBar
                    banner={wrongPromptVisible ? learningFb.banner : null}
                    hintContext={activeHintContext}
                    defaultPrompt={
                      isTobiTurn
                        ? 'Cùng xem TOBI chọn con cá nào nhé!'
                        : selectedLevel === 'advanced'
                          ? 'Tìm cá ghi phép tính có kết quả bằng!'
                          : 'Nhấn trực tiếp vào con cá trong hồ!'
                    }
                    isPaused={pauseCtrl.isPaused}
                    onToggleHelper={setLearningHelperOpen}
                    compact
                    popoverPosition="top"
                  />
                </div>
              </div>
            ) : phase === 'holding_result' && rolledPair ? (
              <div className="w-full flex flex-col items-center justify-center gap-1.5">
                <p className="font-display text-xs xl:text-sm font-black text-amber-800 leading-tight">
                  QUAN SÁT HAI SỐ VỪA GIEO
                </p>
                <div className="flex items-center justify-center gap-3 font-display text-xl xl:text-2xl font-black tabular-nums">
                  <span className="text-emerald-700">B = {rolledPair.b}</span>
                  <span className="text-slate-300">·</span>
                  <span className="text-sky-700">A = {rolledPair.a}</span>
                </div>
                <p className="text-[11px] xl:text-xs font-bold text-slate-600 leading-tight">
                  Chuẩn bị tính nhẩm B − A nhé!
                </p>
              </div>
            ) : phase === 'rolling' || phase === 'decelerating' ? (
              <div className="w-full flex flex-col items-center justify-center gap-1">
                <p className="font-display text-sm xl:text-base font-black text-sky-900">
                  Xúc xắc A & B đang xoay...
                </p>
                <p className="text-xs font-bold text-slate-600">
                  Cùng chờ xem kết quả hai xúc xắc nhé!
                </p>
              </div>
            ) : (
              <div className="w-full flex flex-col items-center justify-center gap-1">
                <p className="font-display text-xs xl:text-sm font-black text-sky-900 leading-tight">
                  {isTobiTurn
                    ? 'ĐẾN LƯỢT TOBI!'
                    : `ĐẾN LƯỢT ${leftName === 'Bé' && turn === 'left' ? 'BẠN' : (turn === 'left' ? leftName : rightName).toUpperCase()}!`}
                </p>
                <p className="text-xs font-bold text-slate-600 leading-snug">
                  {isTobiTurn
                    ? 'TOBI chuẩn bị tự động gieo hai xúc xắc...'
                    : selectedLevel === 'advanced'
                      ? 'Nhấn GIEO XÚC XẮC để tìm phép tính B − A!'
                      : 'Nhấn GIEO XÚC XẮC để tìm phép trừ B − A!'}
                </p>
              </div>
            )}
          </div>
        </aside>
      </main>

      {/* Hiệu ứng con cá bay từ hồ vào giỏ của người chơi */}
      {flyingFish && <FlyingPondFishOverlay flyingFish={flyingFish} />}
      </div>

      <AudioUnlockPrompt soundEnabled={soundEnabled} />

      <PauseGameModal
        isOpen={pauseCtrl.isPaused}
        onResume={() => {
          cauCaAudio.playButtonPop();
          pauseCtrl.resumeGame();
        }}
        onConfirmRestart={() => {
          cauCaAudio.playButtonPop();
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
          <div className="w-full max-w-md rounded-3xl bg-white border-2 border-sky-200 p-5 sm:p-6 shadow-2xl space-y-4 text-center">
            <h2 className="font-display text-xl font-black text-slate-900">
              {pendingConfirm.type === 'restart'
                ? 'Chơi lại từ đầu?'
                : 'Quay về kho trò chơi?'}
            </h2>
            <p className="text-sm font-medium text-slate-600 leading-relaxed">
              {pendingConfirm.type === 'restart'
                ? 'Hồ cá sẽ khôi phục đủ 11 con cá và đặt lại hai giỏ cá về 0/5.'
                : 'Ván câu cá hiện tại sẽ kết thúc nếu bạn rời khỏi bàn chơi.'}
            </p>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  cauCaAudio.playButtonPop();
                  setPendingConfirm(null);
                }}
                className="min-h-[44px] px-4 py-2 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-display font-extrabold text-sm cursor-pointer"
              >
                Tiếp tục chơi
              </button>
              <button
                type="button"
                onClick={() => {
                  cauCaAudio.playButtonPop();
                  executeConfirmedAction(pendingConfirm);
                }}
                className="min-h-[44px] px-4 py-2 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-display font-extrabold text-sm cursor-pointer"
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
        gameTitle="CÂU CÁ"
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
          countLabel: `${outcome?.leftCount ?? leftBasket.length}/${TARGET_FISH_TO_WIN} cá`,
        }}
        rightSide={{
          name: rightName,
          avatar:
            selectedMode === 'two_teams' ? (
              <BunnyTeamSvg className="w-6 h-6" />
            ) : (
              <TobiMascot mood="welcome" size="xs" className="!w-6 !h-6" />
            ),
          countLabel: `${outcome?.rightCount ?? rightBasket.length}/${TARGET_FISH_TO_WIN} cá`,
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
          cauCaAudio.playButtonPop();
          if (selectedMode) startFreshMatch(selectedMode, selectedLevel);
        }}
        onViewAchievements={
          onViewAchievements
            ? () => {
                matchSessionRef.current += 1;
                stopGuideVideo();
                resetAndClearAll();
                cauCaAudio.stopAll();
                cauCaAudio.playButtonPop();
                onViewAchievements();
              }
            : undefined
        }
        onChangeLevel={() => {
          matchSessionRef.current += 1;
          stopGuideVideo();
          resetAndClearAll();
          cauCaAudio.stopAll();
          cauCaAudio.playButtonPop();
          setOutcome(null);
          setStage('choose_level');
        }}
        onExploreOtherGames={handleBackToLibrary}
      />
    </div>
  );
}
