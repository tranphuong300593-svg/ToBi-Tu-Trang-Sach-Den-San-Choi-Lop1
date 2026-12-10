import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  Clock,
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
  RecordCompletionOptions,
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
import { usePausableGameController } from '../../utils/gamePauseController';
import { useViewportLayout } from '../../utils/useViewportLayout';
import {
  calculateStudentFirstTryStars,
  createMatchId,
} from '../../utils/achievements';
import { type HintContext } from '../../utils/hintSystemData';
import { useLearningFeedbackController } from '../../utils/learningFeedback';
import { TobiMascot, TobiVectorSvg } from '../../components/TobiMascot';
import { getMediaAsset } from '../../config/mediaAssets';
import { BunnyTeamSvg, ChickTeamSvg, StudentAvatarSvg } from '../nhat-trung/EggVisuals';
import { AnalogClockSvg } from './AnalogClockSvg';
import {
  buildAdvancedClockQuestion,
  validateAdvancedClockScenariosIntegrity,
} from './advancedClockQuestions';
import {
  createSmartDiceTracker,
  resetSmartDiceTracker,
  type SmartDiceTracker,
} from '../../utils/smartDice';
import { useGameBgm } from '../../utils/bgmEngine';
import { useGuideVideoMusic } from '../../utils/guideVideoMusic';
import {
  FINISH_CELL_INDEX,
  generateClockOptions,
  getBoardCell,
  pickDifferentPipFace,
  rollSmartBeeDie,
  START_CELL_INDEX,
  validateBeeBoardIntegrity,
} from './beeBoardData';
import { BeeGardenBoardSvg, BeePawnSvg, ClassicPipDice3D } from './BeeGardenVisuals';
import { duaOngAudio } from './duaOngAudio';
import type {
  BeeDiceMotion,
  BeeGameMode,
  BeeGamePhase,
  BeeMatchOutcome,
  BeePlayerSide,
  ClockQuestionState,
} from './types';

interface DuaOngVeToGameProps {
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
 * Quy chuẩn thời gian gieo xúc xắc chậm rãi & mượt mà (áp dụng giống nhau cho TẤT CẢ người chơi):
 * - Chuẩn bị lượt TOBI: 1000ms (1 giây)
 * - Giai đoạn 1 – Chuyển động lăn chậm: 0 -> 3000ms (3 giây)
 * - Giai đoạn 2 – Giảm tốc từ từ & dừng hẳn: 3000 -> 4000ms (1 giây) + phát "Ting!"
 * - Giai đoạn 3 – Giữ nguyên mặt xúc xắc để học sinh quan sát & đếm chấm: 3000ms (3 giây)
 * - Giai đoạn 4 – Di chuyển từng ô: 450ms/ô (tổng 7 giây từ lúc bắt đầu gieo tới lúc ong bắt đầu bay)
 * - Suy nghĩ của TOBI khi trả lời đồng hồ: 2200ms (>= 2 giây)
 */
const TOBI_PREPARE_MS = 1000;
const ROLL_FACE_CHANGE_MS = [0, 250, 520, 800, 1100, 1420, 1760, 2120, 2500, 2900] as const;
const ROLL_DECELERATE_AT_MS = 3000;
const ROLL_DECEL_FACE_1_MS = 3360;
const ROLL_DECEL_FACE_2_MS = 3700;
const ROLL_STOP_AT_MS = 4000;
const RESULT_HOLD_MS = 3000;
const BEE_STEP_MS = 450;
const TOBI_THINK_MS = 2200;
const CORRECT_CELEBRATE_MS = 1350;
const LUCKY_ANNOUNCE_MS = 1200;
const LUCKY_FLIGHT_MS = 1350;

/**
 * TRÒ CHƠI SỐ 12 – ĐƯA ONG VỀ TỔ (MỨC CƠ BẢN – BÉ LÀM QUEN, TOÁN 1 – TẬP HAI)
 * - Chủ đề: KHU VƯỜN ONG MẬT KÌ DIỆU (16 vị trí đúng thứ tự SGK: Xuất phát -> 12 đồng hồ SVG chuẩn xác -> 2 ô May mắn -> Tổ ong Đích).
 * - Đồng hồ lập trình hoàn toàn bằng SVG dùng chung 1 component; kim phút dừng hẳn trước số 12.
 * - Xúc xắc 3D 6 mặt chấm (1..6), quy trình gieo chậm 7 giây (3s lăn + 1s giảm tốc + Ting! + 3s quan sát).
 * - CHƠI CÙNG TOBI: Học sinh chủ động gieo & trả lời; TOBI tự động gieo & trả lời có độ trễ suy nghĩ >= 2 giây.
 * - HAI ĐỘI CHƠI: Cả Đội Gà Con và Đội Thỏ Trắng đều là người chơi thực — tự nhấn nút GIEO XÚC XẮC và tự trả lời câu hỏi.
 */
export function DuaOngVeToGame({
  game,
  progress,
  soundEnabled,
  onToggleSound,
  onBackLibrary,
  onViewAchievements,
  onRecordCompletion,
}: DuaOngVeToGameProps) {
  const [stage, setStage] = useState<ScreenStage>('guide');
  const [selectedLevel, setSelectedLevel] = useState<DifficultyLevel>('basic');
  const [selectedMode, setSelectedMode] = useState<BeeGameMode | null>(null);

  const { isPortrait, isPhonePortrait } = useViewportLayout();
  const guideVideoRef = useRef<HTMLVideoElement | null>(null);
  const [guideVideoStarted, setGuideVideoStarted] = useState<boolean>(false);
  const guideVideoAsset = useMemo(() => getMediaAsset(game.guideVideoKey), [game.guideVideoKey]);
  const isBoardDataValid = useMemo(
    () => validateBeeBoardIntegrity() && validateAdvancedClockScenariosIntegrity(),
    []
  );

  // Trạng thái cốt lõi của ván chơi
  const [phase, setPhase] = useState<BeeGamePhase>('ready_to_roll');
  const [diceMotion, setDiceMotion] = useState<BeeDiceMotion>('idle');
  const [turn, setTurn] = useState<BeePlayerSide>('left');
  const [turnId, setTurnId] = useState<number>(0);

  const [dieFace, setDieFace] = useState<number>(1);
  const [rolledDots, setRolledDots] = useState<number | null>(null);
  const [dieJustLanded, setDieJustLanded] = useState<boolean>(false);

  // Quản lý vị trí 2 chú ong hoàn toàn độc lập (0..15)
  const [leftPos, setLeftPos] = useState<number>(START_CELL_INDEX);
  const [rightPos, setRightPos] = useState<number>(START_CELL_INDEX);

  const [movingSide, setMovingSide] = useState<BeePlayerSide | null>(null);
  const [luckyFlyingSide, setLuckyFlyingSide] = useState<BeePlayerSide | null>(null);
  const [highlightedCellIndex, setHighlightedCellIndex] = useState<number | null>(null);
  const [luckyBurstCellIndex, setLuckyBurstCellIndex] = useState<number | null>(null);
  const [happyBeeSide, setHappyBeeSide] = useState<BeePlayerSide | null>(null);

  const [question, setQuestion] = useState<ClockQuestionState | null>(null);
  const [isTobiThinking, setIsTobiThinking] = useState<boolean>(false);
  const [tobiMood, setTobiMood] = useState<FeedbackMood>('welcome');
  const [statusBanner, setStatusBanner] = useState<string>('Nhấn GIEO XÚC XẮC để đưa ong bay về tổ!');
  const [luckyBannerText, setLuckyBannerText] = useState<string | null>(null);

  const [outcome, setOutcome] = useState<BeeMatchOutcome | null>(null);
  const [earnedStars, setEarnedStars] = useState<number>(1);
  const [matchReward, setMatchReward] = useState<MatchCompletionReward | null>(null);

  useGameBgm(game.id, stage, phase === 'finished' || Boolean(outcome));
  useGuideVideoMusic(game.guideVideoKey, guideVideoRef, stage === 'guide', soundEnabled);
  const [hasRolledInMatch, setHasRolledInMatch] = useState<boolean>(false);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmAction | null>(null);
  const [learningInfoOpen, setLearningInfoOpen] = useState<boolean>(false);
  const pauseCtrl = usePausableGameController();
  const {
    clearAllTimers,
    clearTimeoutTask,
    resetAndClearAll,
    scheduleTimeout: schedulePauseTask,
  } = pauseCtrl;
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

  // Refs bảo vệ timer & chống race condition tuyệt đối giữa các lượt / lần chơi lại
  const matchSessionRef = useRef<number>(0);
  const rolledTurnIdRef = useRef<number>(-1);
  const modeRef = useRef<BeeGameMode | null>(null);
  const levelRef = useRef<DifficultyLevel>('basic');
  const phaseRef = useRef<BeeGamePhase>('ready_to_roll');
  const turnRef = useRef<BeePlayerSide>('left');
  const leftPosRef = useRef<number>(START_CELL_INDEX);
  const rightPosRef = useRef<number>(START_CELL_INDEX);
  const questionRef = useRef<ClockQuestionState | null>(null);
  const taskCounterRef = useRef<number>(0);
  const currentTaskKeyRef = useRef<string>('');
  const finalActiveElapsedMsRef = useRef<number>(0);
  const evaluatedQuestionKeyRef = useRef<string | null>(null);
  const matchIdRef = useRef<string>(createMatchId(game.id, 'basic'));
  const completionRecordedRef = useRef<boolean>(false);
  const onRecordCompletionRef = useRef(onRecordCompletion);
  const advancedQuestionOrdinalRef = useRef<number>(0);
  const matchVariantSeedRef = useRef<number>(0);
  const smartDiceTrackerRef = useRef<SmartDiceTracker>(createSmartDiceTracker());

  const setQuestionSync = useCallback((next: ClockQuestionState | null) => {
    questionRef.current = next;
    setQuestion(next);
  }, []);

  useEffect(() => {
    onRecordCompletionRef.current = onRecordCompletion;
  }, [onRecordCompletion]);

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
  }, []);

  useEffect(() => {
    if (stage !== 'guide') {
      stopGuideVideo();
      setLearningInfoOpen(false);
    }
  }, [stage, stopGuideVideo]);

  // Đồng bộ bật/tắt âm thanh toàn cục
  useEffect(() => {
    duaOngAudio.setEnabled(soundEnabled);
  }, [soundEnabled]);

  // Hủy toàn bộ timer & âm thanh khi rời trò chơi
  useEffect(() => {
    const tracker = smartDiceTrackerRef.current;
    return () => {
      matchSessionRef.current += 1;
      resetAndClearAll();
      resetSmartDiceTracker(tracker);
      stopGuideVideo();
      duaOngAudio.stopAll();
    };
  }, [resetAndClearAll, stopGuideVideo]);

  const getPlayerName = useCallback((mode: BeeGameMode | null, side: BeePlayerSide): string => {
    if (mode === 'two_teams') {
      return side === 'left' ? 'Đội Gà Con' : 'Đội Thỏ Trắng';
    }
    return side === 'left' ? 'Bé' : 'TOBI';
  }, []);

  const leftName = getPlayerName(selectedMode, 'left');
  const rightName = getPlayerName(selectedMode, 'right');
  const isAdvanced = selectedLevel === 'advanced';
  const beePalette: 'basic' | 'advanced' = selectedLevel;
  const levelHeading = isAdvanced ? 'NÂNG CAO – BÉ CHINH PHỤC' : 'CƠ BẢN – BÉ LÀM QUEN';
  const levelHeaderTag = isAdvanced ? 'Nâng cao – Bé chinh phục' : 'Cơ bản – Bé làm quen';
  const leftBadgeLabel = isAdvanced
    ? selectedMode === 'two_teams'
      ? 'Gà'
      : 'Bé'
    : undefined;
  const rightBadgeLabel = isAdvanced
    ? selectedMode === 'two_teams'
      ? 'Thỏ'
      : 'TOBI'
    : undefined;

  // CHỈ duy nhất TOBI trong hình thức CHƠI CÙNG TOBI mới là lượt máy tự động
  const isTobiTurn = selectedMode === 'vs_tobi' && turn === 'right';

  const finishMatch = useCallback(
    (winner: BeePlayerSide, viaLucky: boolean, mode: BeeGameMode) => {
      if (finalActiveElapsedMsRef.current === 0) {
        finalActiveElapsedMsRef.current = pauseCtrl.getActiveElapsedMs();
      }
      clearAllTimers();
      clearLearningBanner();
      phaseRef.current = 'finished';
      setPhase('finished');
      setDiceMotion('idle');
      setMovingSide(null);
      setLuckyFlyingSide(null);
      setIsTobiThinking(false);
      setQuestionSync(null);
      setHighlightedCellIndex(FINISH_CELL_INDEX);
      setLuckyBurstCellIndex(null);
      setLuckyBannerText(null);
      setHappyBeeSide(winner);
      setOutcome({ winner, viaLucky });

      const winnerLabel = getPlayerName(mode, winner);
      setStatusBanner(
        mode === 'vs_tobi' && winner === 'right'
          ? 'TOBI đã đưa chú ong về tổ! Bé đã rất cố gắng!'
          : viaLucky
            ? `${winnerLabel} gặp Ô MAY MẮN và đưa ong về tổ trước!`
            : `${winnerLabel} đã đưa chú ong về tổ thành công!`
      );
      setTobiMood(mode === 'vs_tobi' && winner === 'right' ? 'encourage' : 'complete');
      duaOngAudio.playVictoryFanfare();

      if (mode === 'vs_tobi') {
        const snapshot = getLearningStatsSnapshot();
        const stars = calculateStudentFirstTryStars({
          evaluatedTasks: snapshot.evaluatedTasks,
          firstTryCorrectTasks: snapshot.firstTryCorrectTasks,
        });
        setEarnedStars(stars);

        if (!completionRecordedRef.current) {
          completionRecordedRef.current = true;
          const reward = onRecordCompletionRef.current(game.id, levelRef.current, stars, {
            matchId: matchIdRef.current,
            didWin: winner === 'left',
          });
          setMatchReward(reward ?? null);
        }
      }
    },
    [
      clearAllTimers,
      clearLearningBanner,
      game.id,
      getLearningStatsSnapshot,
      getPlayerName,
      pauseCtrl,
      setQuestionSync,
    ]
  );

  const switchToNextTurn = useCallback(
    (nextTurn: BeePlayerSide, mode: BeeGameMode) => {
      turnRef.current = nextTurn;
      phaseRef.current = 'ready_to_roll';
      setTurn(nextTurn);
      setPhase('ready_to_roll');
      setDiceMotion('idle');
      setRolledDots(null);
      setDieJustLanded(false);
      setMovingSide(null);
      setLuckyFlyingSide(null);
      setHighlightedCellIndex(null);
      setLuckyBurstCellIndex(null);
      setLuckyBannerText(null);
      setHappyBeeSide(null);
      setQuestionSync(null);
      setIsTobiThinking(false);
      setTurnId((prev) => prev + 1);
      setTobiMood('encourage');
      currentTaskKeyRef.current = '';
      clearLearningSideTask('left');
      clearLearningSideTask('right');
      clearLearningBanner();
      duaOngAudio.playTurnSwitch();

      const nextName = getPlayerName(mode, nextTurn);
      if (mode === 'vs_tobi' && nextTurn === 'right') {
        setStatusBanner('Đến lượt TOBI! TOBI chuẩn bị gieo xúc xắc...');
      } else {
        setStatusBanner(`Đến lượt ${nextName}! Hãy nhấn GIEO XÚC XẮC nhé!`);
      }
    },
    [clearLearningBanner, clearLearningSideTask, getPlayerName, setQuestionSync]
  );

  const startFreshMatch = useCallback(
    (mode: BeeGameMode, level: DifficultyLevel) => {
      matchSessionRef.current += 1;
      resetAndClearAll();
      resetLearningMatch();
      resetSmartDiceTracker(smartDiceTrackerRef.current);
      duaOngAudio.stopAll();

      modeRef.current = mode;
      levelRef.current = level;
      phaseRef.current = 'ready_to_roll';
      turnRef.current = 'left';
      leftPosRef.current = START_CELL_INDEX;
      rightPosRef.current = START_CELL_INDEX;
      rolledTurnIdRef.current = -1;
      taskCounterRef.current = 0;
      currentTaskKeyRef.current = '';
      finalActiveElapsedMsRef.current = 0;
      evaluatedQuestionKeyRef.current = null;
      matchIdRef.current = createMatchId(game.id, level);
      completionRecordedRef.current = false;
      advancedQuestionOrdinalRef.current = 0;
      matchVariantSeedRef.current += 1;

      setSelectedLevel(level);
      setSelectedMode(mode);
      setStage('playing');
      setPhase('ready_to_roll');
      setDiceMotion('idle');
      setTurn('left');
      setTurnId(1);
      setDieFace(1);
      setRolledDots(null);
      setDieJustLanded(false);
      setLeftPos(START_CELL_INDEX);
      setRightPos(START_CELL_INDEX);
      setMovingSide(null);
      setLuckyFlyingSide(null);
      setHighlightedCellIndex(null);
      setLuckyBurstCellIndex(null);
      setHappyBeeSide(null);
      setQuestionSync(null);
      setIsTobiThinking(false);
      setOutcome(null);
      setEarnedStars(1);
      setMatchReward(null);
      setHasRolledInMatch(false);
      setPendingConfirm(null);
      setLuckyBannerText(null);
      setTobiMood('welcome');
      setStatusBanner(
        mode === 'vs_tobi'
          ? 'Đến lượt Bé! Hãy nhấn GIEO XÚC XẮC để đưa ong về tổ!'
          : 'Đến lượt Đội Gà Con! Hãy nhấn GIEO XÚC XẮC để bắt đầu!'
      );
    },
    [game.id, resetAndClearAll, resetLearningMatch, setQuestionSync]
  );

  const handleSelectClockAnswer = useCallback(
    (chosenHour: number, initiatedByTobi = false) => {
      if (pauseCtrl.isPausedRef.current) return;
      const mode = modeRef.current;
      if (!mode || phaseRef.current !== 'answering') return;

      const activeTurn = turnRef.current;
      // Khóa hoàn toàn thao tác của học sinh trong lượt của TOBI
      if (mode === 'vs_tobi' && activeTurn === 'right' && !initiatedByTobi) return;

      const prev = questionRef.current;
      if (!prev || prev.solved) return;

      const qKey = `${rolledTurnIdRef.current}-${prev.cellIndex}`;
      const tKey = currentTaskKeyRef.current || qKey;

      if (chosenHour === prev.correctHour) {
        // TRẢ LỜI ĐÚNG!
        const isFirstEvalForQuestion = evaluatedQuestionKeyRef.current !== qKey;
        if (isFirstEvalForQuestion) {
          evaluatedQuestionKeyRef.current = qKey;
        }
        const isStudentVsTobi = mode === 'vs_tobi' && activeTurn === 'left';

        recordLearningCorrect({
          side: activeTurn,
          taskKey: tKey,
          isHuman: !initiatedByTobi,
          countTowardsEval: isStudentVsTobi && isFirstEvalForQuestion,
          playSound: false,
        });

        setQuestionSync({
          ...prev,
          solved: true,
          selectedHour: chosenHour,
          lastWrongHour: null,
        });

        duaOngAudio.playCorrectChime();
        setIsTobiThinking(false);
        setHappyBeeSide(activeTurn);
        setTobiMood('correct');
        setStatusBanner(
          levelRef.current === 'advanced'
            ? initiatedByTobi
              ? `TOBI chọn đúng ${chosenHour} giờ! Chính xác rồi!`
              : `Chính xác! Đáp án là ${chosenHour} giờ!`
            : initiatedByTobi
              ? `TOBI chọn ${chosenHour} giờ! Chính xác rồi!`
              : 'Chính xác! Bạn giỏi quá!'
        );
        phaseRef.current = 'turn_transition';
        setPhase('turn_transition');

        scheduleTimeout(() => {
          if (phaseRef.current === 'finished') return;
          const nextSide: BeePlayerSide = activeTurn === 'left' ? 'right' : 'left';
          switchToNextTurn(nextSide, mode);
        }, CORRECT_CELEBRATE_MS);
        return;
      }

      // TRẢ LỜI SAI: nhắc nhẹ nhàng, không trừ điểm, không lùi ô, không tiết lộ đáp án, cho chọn lại
      recordLearningWrong({
        side: activeTurn,
        taskKey: tKey,
        isHuman: !initiatedByTobi,
        playSound: false,
      });
      setQuestionSync({
        ...prev,
        wrongAttempts: prev.wrongAttempts + 1,
        lastWrongHour: chosenHour,
      });
      duaOngAudio.playWrongGentle();
      setTobiMood('retry');
      setStatusBanner(
        levelRef.current === 'advanced'
          ? 'Hãy quan sát kĩ và thử lại nhé!'
          : 'Hãy quan sát lại kim giờ nhé!'
      );
    },
    [
      pauseCtrl.isPausedRef,
      recordLearningCorrect,
      recordLearningWrong,
      scheduleTimeout,
      setQuestionSync,
      switchToNextTurn,
    ]
  );

  const handleBeeArrival = useCallback(
    (landedIndex: number, side: BeePlayerSide, mode: BeeGameMode) => {
      setMovingSide(null);
      const cell = getBoardCell(landedIndex);
      setHighlightedCellIndex(landedIndex);

      // 1. Đích (Ô 15 – Tổ ong)
      if (cell.kind === 'finish' || landedIndex >= FINISH_CELL_INDEX) {
        finalActiveElapsedMsRef.current = pauseCtrl.getActiveElapsedMs();
        finishMatch(side, false, mode);
        return;
      }

      // 2. Ô MAY MẮN (chỉ kích hoạt khi dừng đúng tại ô 7 hoặc ô 11)
      if (cell.kind === 'lucky') {
        finalActiveElapsedMsRef.current = pauseCtrl.getActiveElapsedMs();
        phaseRef.current = 'lucky_flight';
        setPhase('lucky_flight');
        setLuckyBurstCellIndex(landedIndex);
        setHappyBeeSide(side);
        setTobiMood('complete');
        duaOngAudio.playLuckyMagic();
        setLuckyBannerText('Ô MAY MẮN! Tuyệt vời! Chú ong được bay về tổ ngay!');
        setStatusBanner('Ô MAY MẮN! Tuyệt vời! Chú ong được bay về tổ ngay!');

        scheduleTimeout(() => {
          setLuckyFlyingSide(side);
          if (side === 'left') {
            leftPosRef.current = FINISH_CELL_INDEX;
            setLeftPos(FINISH_CELL_INDEX);
          } else {
            rightPosRef.current = FINISH_CELL_INDEX;
            setRightPos(FINISH_CELL_INDEX);
          }
          duaOngAudio.playBeeWingStep(5);

          scheduleTimeout(() => {
            finishMatch(side, true, mode);
          }, LUCKY_FLIGHT_MS);
        }, LUCKY_ANNOUNCE_MS);
        return;
      }

      // 3. Ô ĐỒNG HỒ (12 ô chỉ giờ đúng theo SGK)
      if (cell.kind === 'clock' && typeof cell.hour === 'number') {
        const correctHour = cell.hour;
        const actorName = getPlayerName(mode, side);

        let nextQuestion: ClockQuestionState;
        if (levelRef.current === 'advanced') {
          nextQuestion = buildAdvancedClockQuestion({
            cellIndex: landedIndex,
            cellId: cell.id,
            hour: correctHour,
            questionOrdinal: advancedQuestionOrdinalRef.current,
            variantSeed: matchVariantSeedRef.current,
          });
          advancedQuestionOrdinalRef.current += 1;
        } else {
          nextQuestion = {
            kind: 'basic_read',
            cellIndex: landedIndex,
            cellId: cell.id,
            correctHour,
            prompt: 'Đồng hồ chỉ mấy giờ?',
            options: generateClockOptions(correctHour),
            wrongAttempts: 0,
            lastWrongHour: null,
            solved: false,
            selectedHour: null,
          };
        }

        phaseRef.current = 'answering';
        setPhase('answering');
        setQuestionSync(nextQuestion);

        // Nếu là lượt TOBI: hiển thị câu hỏi đầy đủ + suy nghĩ ít nhất 2 giây rồi mới chọn đáp án đúng
        if (mode === 'vs_tobi' && side === 'right') {
          currentTaskKeyRef.current = '';
          setIsTobiThinking(true);
          setTobiMood('encourage');
          setStatusBanner(
            nextQuestion.kind === 'choose_matching_clock'
              ? 'TOBI đang đọc tình huống và chọn đồng hồ phù hợp...'
              : 'TOBI đang quan sát kim giờ và suy nghĩ...'
          );

          scheduleTimeout(() => {
            if (phaseRef.current !== 'answering' || turnRef.current !== 'right') return;
            handleSelectClockAnswer(correctHour, true);
          }, TOBI_THINK_MS);
        } else {
          taskCounterRef.current += 1;
          currentTaskKeyRef.current = `bee-${side}-${landedIndex}-${taskCounterRef.current}`;
          clearLearningBanner();
          setIsTobiThinking(false);
          setTobiMood('encourage');
          setStatusBanner(
            nextQuestion.kind === 'choose_matching_clock'
              ? `${actorName} hãy đọc tình huống và chọn đồng hồ đúng nhé!`
              : nextQuestion.kind === 'read_clock_situation'
                ? `${actorName} hãy xem đồng hồ và chọn giờ phù hợp nhé!`
                : `${actorName} hãy xem đồng hồ và chọn giờ đúng nhé!`
          );
        }
      }
    },
    [
      clearLearningBanner,
      finishMatch,
      getPlayerName,
      handleSelectClockAnswer,
      pauseCtrl,
      scheduleTimeout,
      setQuestionSync,
    ]
  );

  const beginBeeMovement = useCallback(
    (dots: number, side: BeePlayerSide, mode: BeeGameMode) => {
      const startIndex = side === 'left' ? leftPosRef.current : rightPosRef.current;
      const targetIndex = Math.min(FINISH_CELL_INDEX, startIndex + dots);
      const totalSteps = targetIndex - startIndex;

      if (totalSteps <= 0) {
        handleBeeArrival(targetIndex, side, mode);
        return;
      }

      phaseRef.current = 'moving';
      setPhase('moving');
      setMovingSide(side);
      const actorName = getPlayerName(mode, side);
      setStatusBanner(`Chú ong của ${actorName} đang bay ${totalSteps} bước...`);

      for (let step = 1; step <= totalSteps; step++) {
        const nextIdx = startIndex + step;
        scheduleTimeout(() => {
          if (side === 'left') {
            leftPosRef.current = nextIdx;
            setLeftPos(nextIdx);
          } else {
            rightPosRef.current = nextIdx;
            setRightPos(nextIdx);
          }
          setHighlightedCellIndex(nextIdx);
          duaOngAudio.playBeeWingStep(step - 1);
        }, (step - 1) * BEE_STEP_MS + 60);
      }

      scheduleTimeout(() => {
        handleBeeArrival(targetIndex, side, mode);
      }, totalSteps * BEE_STEP_MS + 140);
    },
    [getPlayerName, handleBeeArrival, scheduleTimeout]
  );

  /**
   * Thực thi chu trình GIEO XÚC XẮC chuẩn chậm rãi 7 giây cho mọi người chơi:
   * - 3s xoay & lăn (0..3000ms)
   * - 1s giảm tốc & dừng hẳn tại 4000ms + phát "Ting!"
   * - 3s giữ nguyên kết quả để học sinh quan sát & đếm số chấm (4000..7000ms)
   * - Tại 7000ms: chú ong mới bắt đầu di chuyển từng ô
   */
  const executeRollDice = useCallback(
    (initiatedByTobi = false) => {
      if (pauseCtrl.isPausedRef.current) return;
      const mode = modeRef.current;
      if (!mode) return;
      if (phaseRef.current !== 'ready_to_roll') return;
      if (rolledTurnIdRef.current === turnId) return;

      const activeTurn = turnRef.current;
      // Bảo vệ tuyệt đối: học sinh không được bấm gieo trong lượt TOBI
      if (mode === 'vs_tobi' && activeTurn === 'right' && !initiatedByTobi) return;
      // Bảo vệ tuyệt đối: không bao giờ tự động gieo trong chế độ HAI ĐỘI CHƠI
      if (mode === 'two_teams' && initiatedByTobi) return;

      duaOngAudio.unlock();
      rolledTurnIdRef.current = turnId;
      phaseRef.current = 'rolling';
      setPhase('rolling');
      setDiceMotion('rolling');
      setRolledDots(null);
      setDieJustLanded(false);
      setHasRolledInMatch(true);
      setQuestionSync(null);
      setHighlightedCellIndex(null);
      setLuckyBurstCellIndex(null);
      setHappyBeeSide(null);

      const currentPos = activeTurn === 'left' ? leftPosRef.current : rightPosRef.current;
      const finalDots = rollSmartBeeDie(currentPos, activeTurn, smartDiceTrackerRef.current);
      const actorName = getPlayerName(mode, activeTurn);
      setTobiMood('encourage');
      setStatusBanner(
        initiatedByTobi
          ? 'TOBI đang gieo xúc xắc...'
          : `${actorName} đang gieo xúc xắc...`
      );
      duaOngAudio.playSlowDiceRollSequence();

      // Giai đoạn 1 (0 -> 3000ms): Đổi mặt xúc xắc chậm rãi đồng bộ tiếng lộc cộc
      let previewFace = dieFace;
      ROLL_FACE_CHANGE_MS.forEach((delayMs) => {
        scheduleTimeout(() => {
          previewFace = pickDifferentPipFace(previewFace);
          setDieFace(previewFace);
        }, delayMs);
      });

      // Giai đoạn 2 (3000 -> 4000ms): Giảm tốc từ từ trong 1 giây
      scheduleTimeout(() => {
        setDiceMotion('decelerating');
      }, ROLL_DECELERATE_AT_MS);

      scheduleTimeout(() => {
        previewFace = pickDifferentPipFace(previewFace);
        setDieFace(previewFace);
      }, ROLL_DECEL_FACE_1_MS);

      scheduleTimeout(() => {
        previewFace = pickDifferentPipFace(finalDots);
        setDieFace(previewFace);
      }, ROLL_DECEL_FACE_2_MS);

      // Dừng hẳn tại 4000ms: phát "Ting!" & bước sang Giai đoạn 3 (giữ kết quả 3 giây)
      scheduleTimeout(() => {
        phaseRef.current = 'holding_result';
        setPhase('holding_result');
        setDiceMotion('holding');
        setDieFace(finalDots);
        setRolledDots(finalDots);
        setDieJustLanded(true);
        duaOngAudio.playDiceStopTing();
        setTobiMood('encourage');

        const rollSentence =
          mode === 'vs_tobi' && activeTurn === 'left'
            ? `Bạn gieo được ${finalDots} chấm! Cùng đếm nhé!`
            : `${actorName} gieo được ${finalDots} chấm!`;
        setStatusBanner(rollSentence);

        // Giai đoạn 4 (sau đủ 3 giây quan sát -> tổng 7 giây từ lúc gieo): Chú ong bắt đầu di chuyển
        scheduleTimeout(() => {
          beginBeeMovement(finalDots, activeTurn, mode);
        }, RESULT_HOLD_MS);
      }, ROLL_STOP_AT_MS);
    },
    [beginBeeMovement, dieFace, getPlayerName, pauseCtrl.isPausedRef, scheduleTimeout, setQuestionSync, turnId]
  );

  // TỰ ĐỘNG GIEO XÚC XẮC CHỈ DÀNH RIÊNG CHO TOBI (mode === 'vs_tobi' && turn === 'right')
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
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      e.preventDefault();
      duaOngAudio.playButtonPop();
      pauseCtrl.pauseGame();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [outcome, pauseCtrl, pendingConfirm, stage]);

  const handleSoundToggle = () => {
    duaOngAudio.unlock();
    onToggleSound();
  };

  const handleBackToLibrary = () => {
    matchSessionRef.current += 1;
    stopGuideVideo();
    resetAndClearAll();
    resetLearningMatch();
    duaOngAudio.stopAll();
    duaOngAudio.playButtonPop();
    onBackLibrary(game.volume);
  };

  const requestActionWithConfirm = (action: PendingConfirmAction) => {
    duaOngAudio.playButtonPop();
    if (!hasRolledInMatch || phase === 'finished') {
      executeConfirmedAction(action);
      return;
    }
    setPendingConfirm(action);
  };

  const executeConfirmedAction = (action: PendingConfirmAction) => {
    setPendingConfirm(null);
    if (action.type === 'restart') {
      if (selectedMode) startFreshMatch(selectedMode, levelRef.current);
      return;
    }
    if (action.type === 'back_guide') {
      matchSessionRef.current += 1;
      resetAndClearAll();
      resetLearningMatch();
      resetSmartDiceTracker(smartDiceTrackerRef.current);
      duaOngAudio.stopAll();
      phaseRef.current = 'ready_to_roll';
      setDiceMotion('idle');
      setStage('guide');
      return;
    }
    handleBackToLibrary();
  };

  const canHumanRoll =
    phase === 'ready_to_roll' &&
    !pauseCtrl.isPaused &&
    !outcome &&
    isBoardDataValid &&
    !(selectedMode === 'vs_tobi' && turn === 'right');

  const rollButtonLabel =
    phase === 'rolling'
      ? 'ĐANG GIEO...'
      : phase === 'holding_result'
        ? `${rolledDots ?? ''} CHẤM!`
        : phase === 'moving' || phase === 'lucky_flight'
          ? 'ONG ĐANG BAY...'
          : phase === 'answering'
            ? 'XEM ĐỒNG HỒ'
            : isTobiTurn
              ? 'LƯỢT TOBI...'
              : 'GIEO XÚC XẮC';

  // =========================================================================
  // MÀN HÌNH 1: VIDEO TOBI HƯỚNG DẪN CÁCH CHƠI + NÚT CHƠI NGAY
  // =========================================================================
  if (stage === 'guide') {
    return (
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#FEFCE8] via-[#F0FDF4] to-[#ECFCCB] flex flex-col overflow-y-auto">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-2.5 sm:py-4 flex flex-col items-center justify-between gap-2 sm:gap-3">
          {/* Thanh trên cùng */}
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

            <div className="flex items-center gap-2">
              <LearningInfoButton
                onClick={() => {
                  duaOngAudio.unlock();
                  duaOngAudio.playButtonPop();
                  const vid = guideVideoRef.current;
                  if (vid && !vid.paused) {
                    vid.pause();
                  }
                  setLearningInfoOpen(true);
                }}
              />

              <button
                type="button"
                onClick={handleSoundToggle}
                aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
                className="min-w-[40px] min-h-[40px] px-3 rounded-xl bg-white hover:bg-amber-50 border border-amber-200 text-amber-900 inline-flex items-center justify-center gap-1 text-xs font-bold shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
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

          {/* Khu trung tâm: Tiêu đề -> Video 16:9 -> Nút CHƠI NGAY */}
          <div className="w-full flex-1 min-h-0 flex flex-col items-center justify-center gap-2.5 sm:gap-3.5">
            <div className="flex flex-col items-center text-center gap-0.5 shrink-0">
              <h1 className="font-display text-2xl sm:text-3xl font-black tracking-tight text-amber-950 leading-tight">
                ĐƯA ONG VỀ TỔ
              </h1>
              <p className="font-display text-xs sm:text-sm font-extrabold text-emerald-700">
                Cùng TOBI giúp những chú ong tìm đường về tổ nhé!
              </p>
            </div>

            {/* Khung video 16:9 TOBI hướng dẫn cách chơi Đưa ong về tổ */}
            <div className="ctct-guide-video relative rounded-2xl sm:rounded-3xl border-[3px] border-amber-300 bg-emerald-950 shadow-lg shadow-amber-200/60 overflow-hidden shrink-0">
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
                    aria-label="Video TOBI hướng dẫn chơi trò Đưa ong về tổ"
                    className="w-full h-full object-contain block bg-emerald-950"
                  />
                  {!guideVideoStarted && (
                    <button
                      type="button"
                      onClick={() => {
                        duaOngAudio.unlock();
                        duaOngAudio.playButtonPop();
                        const vid = guideVideoRef.current;
                        if (!vid) return;
                        setGuideVideoStarted(true);
                        void vid.play().catch(() => {
                          setGuideVideoStarted(false);
                        });
                      }}
                      aria-label="Phát video hướng dẫn trò chơi Đưa ong về tổ"
                      className="absolute inset-0 flex items-center justify-center bg-slate-950/25 hover:bg-slate-950/35 transition-colors cursor-pointer group"
                    >
                      <span className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-amber-400 group-hover:bg-amber-300 text-slate-950 ring-4 ring-white/85 shadow-xl flex items-center justify-center transition-transform duration-150 group-hover:scale-105 active:scale-95">
                        <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-current ml-0.5" />
                      </span>
                    </button>
                  )}
                </>
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#F59E0B] via-[#10B981] to-[#15803D] flex flex-col items-center justify-center p-4 text-center text-white">
                  <div className="flex items-center justify-center gap-3">
                    <div className="w-20 h-20 sm:w-24 sm:h-24 drop-shadow-md">
                      <TobiVectorSvg mood="welcome" />
                    </div>
                    <BeePawnSvg variant="left" happy className="w-16 h-16 sm:w-20 sm:h-20 drop-shadow-md" />
                  </div>
                  <p className="mt-2 font-display text-base sm:text-lg font-black leading-snug drop-shadow-xs">
                    Video TOBI hướng dẫn cách chơi
                  </p>
                  <p className="mt-0.5 text-xs sm:text-sm font-semibold text-white/90">
                    Khung video 16:9 đã sẵn sàng để cập nhật video hướng dẫn trò Đưa ong về tổ
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                stopGuideVideo();
                duaOngAudio.unlock();
                duaOngAudio.playButtonPop();
                setStage('choose_level');
              }}
              className="min-h-[50px] sm:min-h-[56px] px-8 sm:px-11 py-2.5 rounded-2xl bg-gradient-to-b from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 active:scale-95 text-white font-display font-black text-base sm:text-xl tracking-wide inline-flex items-center justify-center gap-2.5 shadow-lg shadow-amber-600/25 transition-transform duration-150 cursor-pointer shrink-0 whitespace-nowrap"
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
            duaOngAudio.playButtonPop();
            setLearningInfoOpen(false);
          }}
        />
      </div>
    );
  }

  // =========================================================================
  // MÀN HÌNH 2: CHỌN MỨC ĐỘ (CƠ BẢN SẴN SÀNG · NÂNG CAO ĐANG CẬP NHẬT)
  // =========================================================================
  if (stage === 'choose_level') {
    return (
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#FEFCE8] via-[#F0FDF4] to-[#ECFCCB] flex flex-col overflow-y-auto">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-3 sm:py-5 flex flex-col items-center justify-between gap-3">
          <div className="w-full flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={() => {
                duaOngAudio.playButtonPop();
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
              className="min-w-[40px] min-h-[40px] px-3 rounded-xl bg-white hover:bg-amber-50 border border-amber-200 text-amber-900 inline-flex items-center justify-center gap-1 text-xs font-bold shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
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
                ĐƯA ONG VỀ TỔ
              </h1>
              <p className="font-display text-base sm:text-lg font-extrabold text-emerald-800">
                Chọn mức độ chơi
              </p>
            </div>

            <div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              {/* CƠ BẢN – BÉ LÀM QUEN */}
              <button
                type="button"
                onClick={() => {
                  duaOngAudio.unlock();
                  duaOngAudio.playButtonPop();
                  levelRef.current = 'basic';
                  setSelectedLevel('basic');
                  setSelectedMode(null);
                  setStage('choose_mode');
                }}
                className="group min-h-[154px] sm:min-h-[172px] p-5 rounded-3xl bg-sky-50 hover:bg-sky-100/90 active:scale-[0.98] border-2 border-sky-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <span className="w-12 h-12 rounded-2xl bg-sky-200/85 text-sky-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Star className="w-6 h-6 fill-current" />
                </span>
                <span className="font-display text-lg sm:text-xl font-black text-sky-950">
                  CƠ BẢN – BÉ LÀM QUEN
                </span>
                <span className="text-xs sm:text-sm font-semibold text-sky-700">
                  Gieo xúc xắc, di chuyển chú ong và xem đồng hồ chỉ giờ đúng theo SGK
                </span>
                {(progress?.basic.plays ?? 0) > 0 && (
                  <StarRewardStrip earned={progress?.basic.bestStars ?? 0} total={3} size="sm" />
                )}
              </button>

              {/* NÂNG CAO – BÉ CHINH PHỤC */}
              <button
                type="button"
                onClick={() => {
                  duaOngAudio.unlock();
                  duaOngAudio.playButtonPop();
                  levelRef.current = 'advanced';
                  setSelectedLevel('advanced');
                  setSelectedMode(null);
                  setStage('choose_mode');
                }}
                className="group min-h-[154px] sm:min-h-[172px] p-5 rounded-3xl bg-amber-50 hover:bg-amber-100/90 active:scale-[0.98] border-2 border-amber-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <span className="w-12 h-12 rounded-2xl bg-amber-200/90 text-amber-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Trophy className="w-6 h-6 fill-amber-400 text-amber-700" />
                </span>
                <span className="font-display text-lg sm:text-xl font-black text-amber-950">
                  NÂNG CAO – BÉ CHINH PHỤC
                </span>
                <span className="text-xs sm:text-sm font-semibold text-amber-800">
                  Xem giờ qua tình huống thực tế và chọn đồng hồ phù hợp với hoạt động hằng ngày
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
  // MÀN HÌNH 3: CHỌN HÌNH THỨC CHƠI (VÀO THẲNG BÀN CHƠI, KHÔNG CÓ NÚT BẮT ĐẦU)
  // =========================================================================
  if (stage === 'choose_mode') {
    return (
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#FEFCE8] via-[#F0FDF4] to-[#ECFCCB] flex flex-col overflow-y-auto">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-3 sm:py-5 flex flex-col items-center justify-between gap-3">
          <div className="w-full flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={() => {
                duaOngAudio.playButtonPop();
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
              className="min-w-[40px] min-h-[40px] px-3 rounded-xl bg-white hover:bg-amber-50 border border-amber-200 text-amber-900 inline-flex items-center justify-center gap-1 text-xs font-bold shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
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
                  isAdvanced ? 'text-amber-700' : 'text-sky-700'
                }`}
              >
                {levelHeading}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-black text-slate-900">
                Chọn hình thức chơi
              </h1>
              {isAdvanced && (
                <div className="mt-1 flex items-center justify-center gap-4 text-xs font-extrabold">
                  <span className="inline-flex items-center gap-1 text-orange-700">
                    <BeePawnSvg variant="left" palette="advanced" className="w-7 h-7" />
                    <span>Ong vàng cam</span>
                  </span>
                  <span className="text-slate-400">đối đầu</span>
                  <span className="inline-flex items-center gap-1 text-blue-700">
                    <BeePawnSvg variant="right" palette="advanced" className="w-7 h-7" />
                    <span>Ong xanh dương</span>
                  </span>
                </div>
              )}
            </div>

            <div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              {/* CHƠI CÙNG TOBI */}
              <button
                type="button"
                onClick={() => {
                  duaOngAudio.unlock();
                  duaOngAudio.playButtonPop();
                  startFreshMatch('vs_tobi', selectedLevel);
                }}
                className="group min-h-[154px] sm:min-h-[172px] p-5 rounded-3xl bg-purple-50 hover:bg-purple-100/90 active:scale-[0.98] border-2 border-purple-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <div className="flex items-center -space-x-2">
                  <StudentAvatarSvg className="w-12 h-12" />
                  <TobiMascot size="xs" />
                </div>
                <span className="font-display text-lg sm:text-xl font-black text-purple-950">
                  CHƠI CÙNG TOBI
                </span>
                <span className="text-xs sm:text-sm font-semibold text-purple-700">
                  {isAdvanced
                    ? 'Bé (Ong vàng cam) thi cùng TOBI (Ong xanh dương) giải tình huống xem giờ'
                    : 'Bé và TOBI thi xem giờ đúng, đưa chú ong về tổ trước'}
                </span>
              </button>

              {/* HAI ĐỘI CHƠI */}
              <button
                type="button"
                onClick={() => {
                  duaOngAudio.unlock();
                  duaOngAudio.playButtonPop();
                  startFreshMatch('two_teams', selectedLevel);
                }}
                className="group min-h-[154px] sm:min-h-[172px] p-5 rounded-3xl bg-rose-50 hover:bg-rose-100/90 active:scale-[0.98] border-2 border-rose-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <ChickTeamSvg className="w-12 h-12" />
                  <BunnyTeamSvg className="w-12 h-12" />
                </div>
                <span className="font-display text-lg sm:text-xl font-black text-rose-950">
                  HAI ĐỘI CHƠI
                </span>
                <span className="text-xs sm:text-sm font-semibold text-rose-700">
                  {isAdvanced
                    ? 'Đội Gà Con (Ong vàng cam) và Đội Thỏ Trắng (Ong xanh dương) luân phiên tự gieo & giải đố'
                    : 'Đội Gà Con và Đội Thỏ Trắng luân phiên tự gieo xúc xắc & xem giờ'}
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
  // MÀN HÌNH 4: BÀN CHƠI TOÀN MÀN HÌNH (100dvh, KHÔNG CUỘN, BỐ CỤC 20% - 60% - 20%)
  // =========================================================================
  const activeHintContext: HintContext | null =
    question && !question.solved && !isTobiTurn
      ? {
          gameId: game.id,
          level: selectedLevel,
          clockKind: question.kind,
        }
      : null;

  return (
    <div className="fixed inset-0 z-50 w-full h-[100dvh] overflow-hidden bg-gradient-to-br from-[#FEFCE8] via-[#ECFCCB] to-[#DCFCE7] flex flex-col select-none nhat-trung-viewport">
      <div
        data-game-paused={pauseCtrl.isPaused ? 'true' : 'false'}
        inert={pauseCtrl.isPaused || undefined}
        className="w-full h-full flex flex-col overflow-hidden"
      >
      {/* Thanh điều khiển siêu gọn trên cùng */}
      <header className="w-full shrink-0 px-2 sm:px-3.5 py-1 bg-white/90 backdrop-blur-xs border-b border-emerald-200/90 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => requestActionWithConfirm({ type: 'back_library' })}
            aria-label="Quay lại kho trò chơi"
            className="min-h-[34px] px-2.5 py-1 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-slate-800 font-display font-extrabold text-xs inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ChevronLeft className="w-4 h-4 text-amber-700 shrink-0" />
            <span className="hidden sm:inline">Kho trò chơi</span>
          </button>

          <div className="min-w-0 flex items-baseline gap-2 truncate">
            <h1 className="font-display text-sm sm:text-base font-black text-amber-950 whitespace-nowrap shrink-0">
              ĐƯA ONG VỀ TỔ
            </h1>
            <span
              className={`hidden md:inline text-xs font-extrabold whitespace-nowrap shrink-0 ${
                isAdvanced ? 'text-amber-700' : 'text-emerald-700'
              }`}
            >
              {levelHeaderTag}
            </span>
          </div>
        </div>

        {/* Thông báo lượt chơi nổi bật chính giữa thanh trên */}
        <StageTurnBanner
          side={turn}
          mode={selectedMode ?? 'vs_tobi'}
          leftName={leftName}
          rightName={rightName}
          finished={Boolean(outcome)}
        />

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => requestActionWithConfirm({ type: 'restart' })}
            aria-label="Chơi lại ván mới"
            className="min-h-[34px] px-2.5 py-1 rounded-xl bg-white hover:bg-emerald-50 border border-emerald-200 text-emerald-900 font-display font-extrabold text-xs inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <span className="hidden md:inline">Chơi lại</span>
          </button>

          <GameVolumeControl
            soundEnabled={soundEnabled}
            onToggleSound={handleSoundToggle}
            tone="emerald"
            size="sm"
          />

          {phase !== 'finished' && !outcome && (
            <PauseGameButton
              onClick={() => {
                duaOngAudio.playButtonPop();
                pauseCtrl.pauseGame();
              }}
            />
          )}
        </div>
      </header>

      {/* Lời nhắc xoay ngang nhẹ nhàng trên điện thoại đặt dọc (không chặn chơi) */}
      {isPhonePortrait && (
        <div className="shrink-0 px-2 pt-1">
          <ClassroomPortraitBanner message="Xoay ngang điện thoại để xem mặt đồng hồ to và rõ nhất nhé!" />
        </div>
      )}

      {/* KHU VỰC CHƠI CHÍNH: Bố cục ngang 3 cột tối ưu diện tích bàn chơi */}
      <main
        className={`flex-1 min-h-0 w-full p-1 sm:p-1.5 lg:p-2 flex gap-1.5 sm:gap-2 overflow-hidden ${
          isPortrait ? 'flex-col' : 'flex-row items-stretch'
        }`}
      >
        {/* ===============================================================
            KHU VỰC TRÁI: HỌC SINH / ĐỘI GÀ CON + CHÚ ONG CAM + TRẠNG THÁI LƯỢT
           =============================================================== */}
        {!isPortrait ? (
          <aside className="w-[13.5%] min-w-[130px] max-w-[180px] shrink-0 flex flex-col justify-between gap-2 min-h-0">
            {/* Thẻ Người chơi 1 (Bé / Đội Gà Con) */}
            <div
              className={`rounded-2xl border-2 p-2.5 [@media(max-height:560px)]:p-1.5 shadow-sm flex flex-col items-center text-center gap-1.5 [@media(max-height:560px)]:gap-1 transition-all ${getPlayerCardFrameClasses(
                'left',
                turn === 'left',
                Boolean(outcome)
              )}`}
            >
              <div className="flex items-center justify-center gap-1.5">
                {selectedMode === 'two_teams' ? (
                  <ChickTeamSvg className="w-10 h-10 sm:w-11 sm:h-11 [@media(max-height:560px)]:w-8 [@media(max-height:560px)]:h-8 shrink-0" />
                ) : (
                  <StudentAvatarSvg className="w-10 h-10 sm:w-11 sm:h-11 [@media(max-height:560px)]:w-8 [@media(max-height:560px)]:h-8 shrink-0" />
                )}
                <BeePawnSvg
                  variant="left"
                  palette={beePalette}
                  badgeLabel={leftBadgeLabel}
                  happy={happyBeeSide === 'left'}
                  flying={movingSide === 'left'}
                  className="w-10 h-9 sm:w-11 sm:h-10 [@media(max-height:560px)]:w-8 [@media(max-height:560px)]:h-7 shrink-0"
                />
              </div>

              <div className="min-w-0 w-full">
                <p className="font-display text-sm sm:text-base font-black text-orange-950 truncate">
                  {leftName}
                </p>
                {isAdvanced && (
                  <p className="text-[11px] font-extrabold text-orange-600 leading-tight">
                    Ong vàng cam
                  </p>
                )}
                <p className="text-[11px] sm:text-xs font-bold text-orange-700 tabular-nums">
                  {leftPos === 0
                    ? 'Tại ô Xuất phát'
                    : leftPos === FINISH_CELL_INDEX
                      ? 'Đã về tới tổ!'
                      : `Vị trí: Ô ${leftPos} / 15`}
                </p>
              </div>

              {/* Thanh tiến độ đơn giản đến tổ ong */}
              <div className="w-full h-2 rounded-full bg-orange-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500 transition-all duration-300"
                  style={{ width: `${Math.round((leftPos / FINISH_CELL_INDEX) * 100)}%` }}
                />
              </div>

              <PlayerTurnBadge
                side="left"
                isActive={turn === 'left'}
                finished={Boolean(outcome)}
                mode={selectedMode ?? 'vs_tobi'}
              />
            </div>

            {/* Khung thông báo hướng dẫn sinh động của TOBI */}
            <div className="flex-1 min-h-0 rounded-2xl border border-emerald-200/90 bg-white/90 p-2.5 sm:p-3 flex flex-col items-center justify-center text-center gap-2 shadow-2xs">
              <TobiMascot mood={tobiMood} size="xs" />
              <p className="font-display text-xs sm:text-sm font-extrabold text-slate-800 leading-snug">
                {statusBanner}
              </p>
              <div className="w-full pt-1.5 border-t border-emerald-100 text-[11px] font-semibold text-emerald-800 space-y-0.5">
                <p>Kim giờ: ngắn, màu đỏ</p>
                <p>Kim phút: dài, chỉ số 12</p>
              </div>
            </div>
          </aside>
        ) : (
          /* Thanh thông tin hai người chơi siêu gọn cho điện thoại đặt dọc */
          <div className="shrink-0 grid grid-cols-2 gap-1.5">
            <div
              className={`rounded-xl border-2 px-2.5 py-1.5 flex items-center gap-2 transition-all ${getPlayerCardFrameClasses(
                'left',
                turn === 'left',
                Boolean(outcome)
              )}`}
            >
              <BeePawnSvg
                variant="left"
                palette={beePalette}
                happy={happyBeeSide === 'left'}
                className="w-8 h-7 shrink-0"
              />
              <div className="min-w-0">
                <p className="font-display text-xs font-black text-orange-950 truncate">{leftName}</p>
                <p className="text-[10px] font-bold text-orange-700 tabular-nums">Ô {leftPos}/15</p>
              </div>
            </div>
            <div
              className={`rounded-xl border-2 px-2.5 py-1.5 flex items-center gap-2 transition-all ${getPlayerCardFrameClasses(
                'right',
                turn === 'right',
                Boolean(outcome)
              )}`}
            >
              <BeePawnSvg
                variant="right"
                palette={beePalette}
                happy={happyBeeSide === 'right'}
                className="w-8 h-7 shrink-0"
              />
              <div className="min-w-0">
                <p className="font-display text-xs font-black text-sky-950 truncate">{rightName}</p>
                <p className="text-[10px] font-bold text-sky-700 tabular-nums">
                  Ô {rightPos}/15
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ===============================================================
            KHU VỰC CHÍNH GIỮA (~57–60%): TOÀN BỘ BÀN CHƠI KHU VƯỜN ONG MẬT SVG
           =============================================================== */}
        <section
          aria-label="Bàn chơi Khu vườn ong mật kì diệu"
          className="relative flex-1 min-w-0 min-h-0 rounded-2xl sm:rounded-3xl border-2 border-emerald-300/90 bg-[#DCFCE7] shadow-md overflow-hidden flex items-center justify-center p-1 sm:p-1.5"
        >
          <BeeGardenBoardSvg
            leftPos={leftPos}
            rightPos={rightPos}
            activeTurn={turn}
            highlightedCellIndex={highlightedCellIndex}
            maskedCellIndex={
              question && question.kind === 'choose_matching_clock' && !question.solved
                ? question.cellIndex
                : null
            }
            luckyBurstCellIndex={luckyBurstCellIndex}
            leftHappy={happyBeeSide === 'left'}
            rightHappy={happyBeeSide === 'right'}
            movingSide={movingSide}
            luckyFlyingSide={luckyFlyingSide}
            beePalette={beePalette}
            leftBadgeLabel={leftBadgeLabel}
            rightBadgeLabel={rightBadgeLabel}
          />

          {/* Thông báo Ô MAY MẮN đặt gọn trên đỉnh khu vườn (không che đồng hồ) */}
          {luckyBannerText && (
            <div className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400 border-2 border-white shadow-lg flex items-center gap-2 max-w-[92%]">
              <Sparkles className="w-5 h-5 text-amber-900 shrink-0" />
              <p className="font-display text-xs sm:text-sm md:text-base font-black text-slate-950 text-center">
                {luckyBannerText}
              </p>
            </div>
          )}
        </section>

        {/* ===============================================================
            KHU VỰC PHẢI: ĐỐI THỦ + XÚC XẮC + NÚT GIEO + CÂU HỎI ĐỒNG HỒ
           =============================================================== */}
        <aside
          className={
            isPortrait
              ? 'shrink-0 rounded-2xl border-2 border-amber-200 bg-white/95 p-1.5 sm:p-2 shadow-sm flex flex-col gap-1.5'
              : isAdvanced
                ? 'w-[24%] min-w-[236px] max-w-[330px] shrink-0 flex flex-col gap-2 [@media(max-height:560px)]:gap-1 min-h-0'
                : 'w-[21%] min-w-[208px] max-w-[292px] shrink-0 flex flex-col gap-2 [@media(max-height:560px)]:gap-1 min-h-0'
          }
        >
          {/* Thẻ Người chơi 2 (TOBI / Đội Thỏ Trắng) — hiển thị trên màn hình ngang */}
          {!isPortrait && (
            <div
              className={`shrink-0 rounded-2xl border-2 px-2.5 py-2 [@media(max-height:560px)]:py-1 shadow-sm flex flex-col gap-1.5 [@media(max-height:560px)]:gap-1 transition-all ${getPlayerCardFrameClasses(
                'right',
                turn === 'right',
                Boolean(outcome)
              )}`}
            >
              <div className="flex items-center gap-2">
                <div className="flex items-center -space-x-1 shrink-0">
                  {selectedMode === 'two_teams' ? (
                    <BunnyTeamSvg className="w-10 h-10 [@media(max-height:560px)]:w-7 [@media(max-height:560px)]:h-7 shrink-0" />
                  ) : (
                    <TobiMascot mood={isTobiThinking ? 'encourage' : tobiMood} size="xs" />
                  )}
                  <BeePawnSvg
                    variant="right"
                    palette={beePalette}
                    badgeLabel={rightBadgeLabel}
                    happy={happyBeeSide === 'right'}
                    flying={movingSide === 'right'}
                    className="w-10 h-9 [@media(max-height:560px)]:w-8 [@media(max-height:560px)]:h-7 shrink-0"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-1">
                    <p className="font-display text-sm font-black text-sky-950 truncate">
                      {rightName}
                    </p>
                    {isAdvanced && (
                      <span className="text-[11px] font-extrabold text-sky-600 shrink-0">
                        Ong xanh
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] sm:text-xs font-bold text-sky-700 tabular-nums">
                    {rightPos === 0
                      ? 'Tại ô Xuất phát'
                      : rightPos === FINISH_CELL_INDEX
                        ? 'Đã về tới tổ!'
                        : `Vị trí: Ô ${rightPos} / 15`}
                  </p>
                  <div className="mt-1 w-full h-1.5 rounded-full bg-sky-100 overflow-hidden [@media(max-height:560px)]:hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-400 to-blue-600 transition-all duration-300"
                      style={{ width: `${Math.round((rightPos / FINISH_CELL_INDEX) * 100)}%` }}
                    />
                  </div>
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

          {/* Khối XÚC XẮC 3D & NÚT GIEO XÚC XẮC (luôn giữ nguyên mặt xúc xắc trong suốt quá trình di chuyển & trả lời) */}
          <div className="shrink-0 rounded-2xl border-2 border-amber-300/90 bg-gradient-to-b from-amber-50/95 to-white p-1.5 sm:p-2 [@media(max-height:560px)]:p-1.5 shadow-sm flex flex-col items-center gap-1.5 [@media(max-height:560px)]:gap-1">
            <div className="w-full flex items-center justify-center gap-2.5">
              <ClassicPipDice3D
                value={dieFace}
                motion={diceMotion}
                justLanded={dieJustLanded}
                className={
                  isPortrait
                    ? 'w-12 h-12 sm:w-14 sm:h-14'
                    : 'w-16 h-16 xl:w-20 xl:h-20 [@media(max-height:560px)]:w-11 [@media(max-height:560px)]:h-11'
                }
              />

              <div className="min-w-0 flex-1 text-left">
                <p className="font-display text-sm sm:text-base font-black text-amber-950 leading-tight">
                  {rolledDots !== null ? `Kết quả: ${rolledDots} chấm` : 'Xúc xắc 6 mặt'}
                </p>
                <p className="text-xs font-semibold text-slate-600 leading-snug mt-0.5 [@media(max-height:560px)]:text-[10px]">
                  {phase === 'rolling'
                    ? 'Xúc xắc đang lăn chậm...'
                    : phase === 'holding_result'
                      ? 'Bé cùng đếm số chấm nhé!'
                      : phase === 'moving'
                        ? 'Chú ong đang di chuyển'
                        : phase === 'answering'
                          ? `Giữ kết quả ${rolledDots ?? ''} chấm`
                          : isTobiTurn
                            ? 'TOBI tự động gieo'
                            : 'Nhấn nút để gieo!'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => executeRollDice(false)}
              disabled={!canHumanRoll}
              className={`w-full min-h-[44px] sm:min-h-[48px] [@media(max-height:560px)]:min-h-[44px] px-3 py-1.5 rounded-xl font-display font-black text-sm sm:text-base lg:text-lg tracking-wide inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
                canHumanRoll
                  ? 'bg-gradient-to-b from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 active:scale-[0.98] text-white shadow-md shadow-orange-500/25 cursor-pointer'
                  : 'bg-slate-200 text-slate-500 cursor-not-allowed'
              }`}
            >
              <Dices className="w-5 h-5 shrink-0" />
              <span>{rollButtonLabel}</span>
            </button>
          </div>

          {/* KHU VỰC CÂU HỎI XEM ĐỒNG HỒ (hiển thị ngay trong cột phải, KHÔNG che bàn chơi) */}
          <div className="relative flex-1 min-h-0 rounded-2xl border-2 border-emerald-300/90 bg-white/95 p-1.5 sm:p-2.5 shadow-sm flex flex-col items-center justify-center text-center gap-1 sm:gap-1.5">
            {question ? (
              question.kind === 'choose_matching_clock' ? (
                <>
                  {/* DẠNG 2 (NÂNG CAO): Đọc tình huống thực tế và chọn 1 trong 3 mặt đồng hồ SVG */}
                  <div className="w-full shrink-0 px-1">
                    <p className="font-display text-xs sm:text-sm xl:text-[15px] font-black text-amber-950 leading-snug">
                      {question.activityEmoji && (
                        <span className="mr-1 inline-block" aria-hidden="true">
                          {question.activityEmoji}
                        </span>
                      )}
                      {question.prompt}
                    </p>
                  </div>

                  {/* Trạng thái TOBI suy nghĩ hoặc phản hồi đúng/gợi ý 3 mức */}
                  {isTobiThinking ? (
                    <p className="text-[11px] sm:text-xs font-extrabold text-blue-700 leading-tight shrink-0">
                      TOBI đang đọc tình huống và chọn đồng hồ...
                    </p>
                  ) : question.solved ? (
                    <p className="text-xs sm:text-sm font-black text-emerald-700 leading-tight shrink-0">
                      Chính xác! Đáp án là {question.correctHour} giờ!
                    </p>
                  ) : (
                    <div className="w-full shrink-0 text-left">
                      <TobiHintInlineBar
                        banner={
                          !isTobiTurn && learningFb.banner?.mood === 'retry'
                            ? learningFb.banner
                            : null
                        }
                        hintContext={activeHintContext}
                        defaultPrompt="Hãy đọc kĩ tình huống và chọn đồng hồ phù hợp nhé!"
                        isPaused={pauseCtrl.isPaused}
                        onToggleHelper={setLearningHelperOpen}
                        compact
                        popoverPosition="top"
                      />
                    </div>
                  )}

                  {/* 3 đồng hồ SVG dùng CHUNG 1 component chuẩn — KHÔNG ghi chữ giờ bên dưới */}
                  <div
                    className={`w-full shrink min-h-0 ${
                      isPortrait
                        ? 'grid grid-cols-3 gap-1.5'
                        : 'grid grid-cols-3 gap-1.5 xl:flex xl:flex-wrap xl:items-center xl:justify-center xl:gap-2'
                    }`}
                  >
                    {question.options.map((optHour, idx) => {
                      const isSolvedCorrect = question.solved && optHour === question.correctHour;
                      const isLastWrong = !question.solved && question.lastWrongHour === optHour;
                      const disabled = question.solved || isTobiTurn;

                      return (
                        <button
                          key={`clock-opt-${question.cellId}-${optHour}`}
                          type="button"
                          disabled={disabled}
                          aria-label={`Chọn chiếc đồng hồ số ${idx + 1}`}
                          onClick={() => handleSelectClockAnswer(optHour, false)}
                          className={`min-h-[44px] rounded-2xl border-2 p-1 sm:p-1.5 flex items-center justify-center transition-all ${
                            isPortrait ? '' : 'xl:w-[46%]'
                          } ${
                            isSolvedCorrect
                              ? 'bg-emerald-100 border-emerald-500 ring-2 ring-emerald-300 shadow-sm scale-[1.03] animate-tobi-correct-pop'
                              : isLastWrong
                                ? 'bg-rose-50 border-rose-400 animate-soft-shake cursor-pointer'
                                : disabled
                                  ? 'bg-slate-50 border-slate-200 opacity-85 cursor-not-allowed'
                                  : 'bg-amber-50/75 hover:bg-amber-100/90 active:scale-[0.97] border-amber-300 hover:border-amber-400 shadow-2xs cursor-pointer'
                          }`}
                        >
                          <AnalogClockSvg
                            hour={optHour}
                            highlighted={isSolvedCorrect}
                            className={
                              isPortrait
                                ? 'w-14 h-14 sm:w-16 sm:h-16'
                                : 'w-15 h-15 md:w-[70px] md:h-[70px] xl:w-[88px] xl:h-[88px] [@media(max-height:560px)]:w-12 [@media(max-height:560px)]:h-12'
                            }
                            ariaLabel={`Lựa chọn đồng hồ số ${idx + 1}`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <>
                  {/* CƠ BẢN hoặc DẠNG 1 (NÂNG CAO): Quan sát đồng hồ lớn và chọn 1 trong 3 giờ đúng */}
                  <p
                    className={`font-display font-black leading-snug shrink-0 ${
                      question.kind === 'read_clock_situation'
                        ? 'text-xs sm:text-sm xl:text-[15px] text-amber-950 px-1'
                        : 'text-sm sm:text-base text-emerald-950'
                    }`}
                  >
                    {question.activityEmoji && (
                      <span className="mr-1 inline-block" aria-hidden="true">
                        {question.activityEmoji}
                      </span>
                    )}
                    {question.prompt}
                  </p>

                  {/* Đồng hồ phóng to dùng CHUNG 1 component SVG với bàn chơi — không bao giờ ghi đáp án bên dưới */}
                  <div
                    className={`flex items-center justify-center shrink min-h-0 ${
                      question.solved ? 'animate-tobi-correct-pop' : ''
                    }`}
                  >
                    <AnalogClockSvg
                      hour={question.correctHour}
                      highlighted={question.solved}
                      className={
                        question.kind === 'read_clock_situation'
                          ? isPortrait
                            ? 'w-16 h-16 sm:w-20 sm:h-20'
                            : 'w-18 h-18 md:w-[84px] md:h-[84px] lg:w-[96px] lg:h-[96px] xl:w-[112px] xl:h-[112px] [@media(max-height:560px)]:w-14 [@media(max-height:560px)]:h-14 max-h-full'
                          : isPortrait
                            ? 'w-16 h-16 sm:w-20 sm:h-20'
                            : 'w-20 h-20 md:w-24 md:h-24 lg:w-28 lg:h-28 xl:w-[124px] xl:h-[124px] [@media(max-height:560px)]:w-14 [@media(max-height:560px)]:h-14 max-h-full'
                      }
                      ariaLabel="Đồng hồ phóng to trong câu hỏi xem giờ đúng"
                    />
                  </div>

                  {/* Trạng thái TOBI suy nghĩ hoặc phản hồi đúng/gợi ý 3 mức */}
                  {isTobiThinking ? (
                    <p className="text-[11px] sm:text-xs font-extrabold text-sky-700 leading-tight shrink-0">
                      TOBI đang quan sát kim giờ và suy nghĩ...
                    </p>
                  ) : question.solved ? (
                    <p className="text-xs sm:text-sm font-black text-emerald-700 leading-tight shrink-0">
                      {isAdvanced
                        ? `Chính xác! Đáp án là ${question.correctHour} giờ!`
                        : 'Chính xác! Bạn giỏi quá!'}
                    </p>
                  ) : (
                    <div className="w-full shrink-0 text-left">
                      <TobiHintInlineBar
                        banner={
                          !isTobiTurn && learningFb.banner?.mood === 'retry'
                            ? learningFb.banner
                            : null
                        }
                        hintContext={activeHintContext}
                        defaultPrompt={
                          isAdvanced
                            ? 'Quan sát kĩ kim giờ và chọn giờ phù hợp nhé!'
                            : 'Nhìn kim ngắn và kim dài để chọn giờ đúng nhé!'
                        }
                        isPaused={pauseCtrl.isPaused}
                        onToggleHelper={setLearningHelperOpen}
                        compact
                        popoverPosition="top"
                      />
                    </div>
                  )}

                  {/* 3 nút phương án trả lời lớn, rõ nét, xáo trộn ngẫu nhiên */}
                  <div
                    className={`w-full grid gap-1.5 sm:gap-2 shrink-0 ${
                      isPortrait || question.kind === 'read_clock_situation'
                        ? 'grid-cols-3'
                        : 'grid-cols-3 lg:grid-cols-1'
                    }`}
                  >
                    {question.options.map((optHour) => {
                      const isSolvedCorrect = question.solved && optHour === question.correctHour;
                      const isLastWrong = !question.solved && question.lastWrongHour === optHour;
                      const disabled = question.solved || isTobiTurn;

                      return (
                        <button
                          key={`opt-${question.cellId}-${optHour}`}
                          type="button"
                          disabled={disabled}
                          onClick={() => handleSelectClockAnswer(optHour, false)}
                          className={`min-h-[44px] lg:min-h-[52px] [@media(max-height:560px)]:min-h-[44px] px-2.5 lg:px-3.5 py-1.5 lg:py-2 rounded-xl border-2 font-display font-black text-base sm:text-lg lg:text-xl transition-all whitespace-nowrap ${
                            isSolvedCorrect
                              ? 'bg-emerald-500 border-emerald-600 text-white shadow-sm scale-[1.02] animate-tobi-correct-pop'
                              : isLastWrong
                                ? 'bg-rose-50 border-rose-400 text-rose-700 animate-soft-shake cursor-pointer'
                                : disabled
                                  ? 'bg-slate-50 border-slate-200 text-slate-500 cursor-not-allowed'
                                  : 'bg-sky-50 hover:bg-sky-100 active:scale-[0.98] border-sky-300 text-sky-950 shadow-2xs cursor-pointer'
                          }`}
                        >
                          {optHour} giờ
                        </button>
                      );
                    })}
                  </div>
                </>
              )
            ) : (
              <div className="flex flex-col items-center justify-center gap-1.5 px-1">
                <div className="w-10 h-10 [@media(max-height:560px)]:w-8 [@media(max-height:560px)]:h-8 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Clock className="w-5 h-5 [@media(max-height:560px)]:w-4 [@media(max-height:560px)]:h-4" />
                </div>
                <p className="font-display text-xs sm:text-sm font-black text-slate-800 leading-snug">
                  {isPortrait
                    ? statusBanner
                    : isAdvanced
                      ? 'Thử thách xem giờ thực tế'
                      : 'Khu vực xem đồng hồ'}
                </p>
                {!isPortrait && (
                  <p className="text-[11px] font-semibold text-slate-600 leading-snug [@media(max-height:560px)]:hidden">
                    {isAdvanced
                      ? 'Khi chú ong dừng ở ô đồng hồ, tình huống thực tế và các lựa chọn sẽ hiện tại đây.'
                      : 'Khi chú ong dừng ở ô đồng hồ, mặt đồng hồ lớn và 3 đáp án sẽ hiện tại đây.'}
                  </p>
                )}
              </div>
            )}
          </div>
        </aside>
      </main>
      </div>

      <AudioUnlockPrompt soundEnabled={soundEnabled} />

      {/* ===================================================================
          CỬA SỔ XÁC NHẬN KHI CHƠI LẠI HOẶC RỜI BÀN CHƠI GIỮA CHỪNG
         =================================================================== */}
      {pendingConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[70] bg-slate-950/45 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white border-2 border-amber-200 p-5 shadow-2xl text-center space-y-4">
            <div className="flex justify-center">
              <TobiMascot mood="encourage" size="xs" />
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-lg font-black text-slate-900">
                {pendingConfirm.type === 'restart'
                  ? 'Bắt đầu lại ván mới?'
                  : 'Rời khỏi bàn chơi hiện tại?'}
              </h2>
              <p className="text-sm font-medium text-slate-600">
                Tiến trình của hai chú ong trong ván này sẽ được đặt về ô Xuất phát.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  duaOngAudio.playButtonPop();
                  setPendingConfirm(null);
                }}
                className="min-h-[44px] px-4 py-2 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-display font-extrabold text-sm cursor-pointer transition-colors"
              >
                Chơi tiếp
              </button>
              <button
                type="button"
                onClick={() => executeConfirmedAction(pendingConfirm)}
                className="min-h-[44px] px-4 py-2 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-display font-black text-sm cursor-pointer transition-colors"
              >
                Đồng ý
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          MÀN HÌNH KẾT THÚC ĐỒNG BỘ CHO 12 TRÒ CHƠI
         =================================================================== */}
      <GameResultScreen
        open={Boolean(outcome)}
        gameId={game.id}
        gameTitle="ĐƯA ONG VỀ TỔ"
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
          countLabel:
            leftPos === FINISH_CELL_INDEX ? 'Ô 15/15 · ĐÍCH' : `Ô ${leftPos}/15`,
        }}
        rightSide={{
          name: rightName,
          avatar:
            selectedMode === 'two_teams' ? (
              <BunnyTeamSvg className="w-6 h-6" />
            ) : (
              <TobiMascot mood="welcome" size="xs" className="!w-6 !h-6" />
            ),
          countLabel:
            rightPos === FINISH_CELL_INDEX ? 'Ô 15/15 · ĐÍCH' : `Ô ${rightPos}/15`,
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
          duaOngAudio.playButtonPop();
          if (selectedMode) startFreshMatch(selectedMode, levelRef.current);
        }}
        onViewAchievements={
          onViewAchievements
            ? () => {
                matchSessionRef.current += 1;
                stopGuideVideo();
                resetAndClearAll();
                duaOngAudio.stopAll();
                duaOngAudio.playButtonPop();
                onViewAchievements();
              }
            : undefined
        }
        onChangeLevel={() => {
          matchSessionRef.current += 1;
          stopGuideVideo();
          resetAndClearAll();
          resetLearningMatch();
          resetSmartDiceTracker(smartDiceTrackerRef.current);
          duaOngAudio.stopAll();
          duaOngAudio.playButtonPop();
          setOutcome(null);
          phaseRef.current = 'ready_to_roll';
          setPhase('ready_to_roll');
          setStage('choose_level');
        }}
        onExploreOtherGames={handleBackToLibrary}
      />

      <PauseGameModal
        isOpen={pauseCtrl.isPaused && stage === 'playing' && phase !== 'finished' && !outcome}
        onResume={() => {
          duaOngAudio.playButtonPop();
          pauseCtrl.resumeGame();
        }}
        onConfirmRestart={() => {
          duaOngAudio.playButtonPop();
          if (selectedMode) startFreshMatch(selectedMode, levelRef.current);
        }}
        onConfirmExit={handleBackToLibrary}
      />
    </div>
  );
}
