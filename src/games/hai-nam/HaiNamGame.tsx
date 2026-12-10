import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  Dices,
  Play,
  PlayCircle,
  RotateCcw,
  Sparkles,
  Star,
  Trees,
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
  StageTurnBanner,
  StarRewardStrip,
  TobiHintInlineBar,
  getTurnAnnouncementLabel,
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
import {
  createSmartDiceTracker,
  markSmartDiceCollectionProgress,
  resetSmartDiceTracker,
  type SmartDiceTracker,
} from '../../utils/smartDice';
import { useGameBgm } from '../../utils/bgmEngine';
import { useGuideVideoMusic } from '../../utils/guideVideoMusic';
import { haiNamAudio } from './haiNamAudio';
import {
  getMushroomsForLevel,
  pickDifferentDieFace,
  rollSmartMushroomDie,
  TARGET_MUSHROOMS_TO_WIN,
  TOTAL_SGK_MUSHROOMS,
  validateAdvancedMushroomDataIntegrity,
  validateMushroomDataIntegrity,
  type SpecialDieValue,
} from './mushroomData';
import {
  FlyingMushroomOverlay,
  ForestClearingBackdrop,
  MushroomForestSlot,
  WovenMushroomBasketPanel,
  YellowNumberDice3D,
} from './MushroomVisuals';
import type {
  DiceMotionStage,
  FlyingMushroomState,
  HaiNamGameMode,
  HaiNamOutcome,
  HaiNamPhase,
  HaiNamPlayerSide,
  MushroomItem,
} from './types';

interface HaiNamGameProps {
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
 * Các mốc thời gian thật cho quy trình gieo xúc xắc chậm rãi (áp dụng đồng nhất cho TẤT CẢ người chơi ở cả Mức cơ bản & Mức nâng cao):
 * - Chuẩn bị lượt TOBI: 1000ms (1 giây)
 * - Xoay & lăn chậm: 0 -> 3000ms (3 giây)
 * - Giảm tốc từ từ & dừng hẳn: 3000 -> 4000ms (1 giây) + phát "Ting!"
 * - Giữ nguyên kết quả để học sinh lớp 1 quan sát: 3000ms (3 giây) => tổng 7 giây từ lúc gieo đến khi người chơi thực chọn nấm
 * - Riêng lượt TOBI: suy nghĩ thêm 2000ms (2 giây) => tổng 10 giây tính cả chuẩn bị
 */
const TOBI_PREPARE_MS = 1000;
const BASIC_ROLL_FACE_CHANGE_MS = [
  0, 250, 520, 800, 1100, 1420, 1760, 2120, 2500, 2900,
] as const;
const BASIC_ROLL_DECELERATE_AT_MS = 3000;
const BASIC_ROLL_DECEL_FACE_1_MS = 3360;
const BASIC_ROLL_DECEL_FACE_2_MS = 3700;
const BASIC_ROLL_STOP_AT_MS = 4000;
const BASIC_RESULT_HOLD_MS = 3000;
const BASIC_TOBI_THINK_MS = 2000;

/**
 * TRÒ CHƠI SỐ 11 – HÁI NẤM (MỨC CƠ BẢN & MỨC NÂNG CAO – TOÁN 1 TẬP HAI)
 * - Chủ đề: "KHU RỪNG NẤM KÌ DIỆU CỦA TOBI"
 * - Xúc xắc đặc biệt 6 mặt ghi số [6, 12, 34, 35, 50, 67] (màu vàng nhạt, chữ số đỏ cam, không dùng chấm).
 * - Mức cơ bản: 6 cây nấm phép trừ không nhớ theo đúng SGK.
 * - Mức nâng cao: 6 cây nấm giữ nguyên màu & vị trí, thay bằng 6 phép cộng & trừ không nhớ/không mượn trong phạm vi 100.
 * - Hái đủ 4 cây nấm trước sẽ chiến thắng; xử lý hòa 3–3 khi cả 6 cây nấm đã được hái.
 * - Cơ chế lượt chơi rõ ràng:
 *   1) CHƠI CÙNG TOBI: Học sinh chủ động gieo & chọn nấm; TOBI tự động gieo chậm rãi (5 giai đoạn ~8,65s) & tự động chọn nấm.
 *   2) HAI ĐỘI CHƠI (cả Cơ bản & Nâng cao): Đội Gà Con và Đội Thỏ Trắng đều là người chơi thực — ĐẾN LƯỢT ĐỘI NÀO ĐỘI ĐÓ CHỦ ĐỘNG NHẤN NÚT GIEO XÚC XẮC (cùng tốc độ gieo chậm ~3,35s + giữ kết quả 2,5s) và tự chọn nấm. Tuyệt đối không tự động gieo hay chọn nấm thay đội nào.
 */
export function HaiNamGame({
  game,
  progress,
  soundEnabled,
  onToggleSound,
  onBackLibrary,
  onViewAchievements,
  onRecordCompletion,
}: HaiNamGameProps) {
  const [stage, setStage] = useState<ScreenStage>('guide');
  const [selectedLevel, setSelectedLevel] = useState<DifficultyLevel>('basic');
  const [selectedMode, setSelectedMode] = useState<HaiNamGameMode | null>(null);

  const { isPortrait, isPhonePortrait } = useViewportLayout();
  const guideVideoRef = useRef<HTMLVideoElement | null>(null);
  const [guideVideoStarted, setGuideVideoStarted] = useState<boolean>(false);
  const guideVideoAsset = useMemo(() => getMediaAsset(game.guideVideoKey), [game.guideVideoKey]);
  const isDataValid = useMemo(
    () =>
      selectedLevel === 'advanced'
        ? validateAdvancedMushroomDataIntegrity()
        : validateMushroomDataIntegrity(),
    [selectedLevel]
  );
  const activeMushrooms = useMemo(
    () => getMushroomsForLevel(selectedLevel),
    [selectedLevel]
  );

  // Trạng thái ván chơi
  const [phase, setPhase] = useState<HaiNamPhase>('ready_to_roll');
  const [diceMotion, setDiceMotion] = useState<DiceMotionStage>('idle');
  const [turn, setTurn] = useState<HaiNamPlayerSide>('left');
  const [turnId, setTurnId] = useState<number>(0);
  const [dieFace, setDieFace] = useState<SpecialDieValue>(35);
  const [rolledNumber, setRolledNumber] = useState<SpecialDieValue | null>(null);
  const [dieJustLanded, setDieJustLanded] = useState<boolean>(false);

  const [pickedIds, setPickedIds] = useState<Set<string>>(() => new Set());
  const [leftBasket, setLeftBasket] = useState<MushroomItem[]>([]);
  const [rightBasket, setRightBasket] = useState<MushroomItem[]>([]);

  const [celebratingMushroomId, setCelebratingMushroomId] = useState<string | null>(null);
  const [flyingMushroom, setFlyingMushroom] = useState<FlyingMushroomState | null>(null);
  const [wrongMushroomId, setWrongMushroomId] = useState<string | null>(null);
  const [bouncingBasket, setBouncingBasket] = useState<HaiNamPlayerSide | null>(null);

  const [isTobiThinking, setIsTobiThinking] = useState<boolean>(false);
  const [tobiMood, setTobiMood] = useState<FeedbackMood>('welcome');
  const [statusMessage, setStatusMessage] = useState<string>(
    'Bé hãy gieo xúc xắc để bắt đầu!'
  );
  const [outcome, setOutcome] = useState<HaiNamOutcome | null>(null);
  const [earnedStars, setEarnedStars] = useState<number>(1);
  const [matchReward, setMatchReward] = useState<MatchCompletionReward | null>(null);

  useGameBgm(game.id, stage, phase === 'finished' || Boolean(outcome));
  useGuideVideoMusic(game.guideVideoKey, guideVideoRef, stage === 'guide', soundEnabled);
  const [hasRolledInMatch, setHasRolledInMatch] = useState<boolean>(false);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmAction | null>(null);
  const [learningInfoOpen, setLearningInfoOpen] = useState<boolean>(false);
  const pauseCtrl = usePausableGameController();
  const {
    clearAllTimers: clearPauseTimers,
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

  // Refs đồng bộ chống stale closure, mã lượt duy nhất chống gieo trùng & ổn định callback
  const onRecordCompletionRef = useRef(onRecordCompletion);
  onRecordCompletionRef.current = onRecordCompletion;
  const levelRef = useRef<DifficultyLevel>('basic');
  const modeRef = useRef<HaiNamGameMode | null>(selectedMode);
  const phaseRef = useRef<HaiNamPhase>('ready_to_roll');
  const turnRef = useRef<HaiNamPlayerSide>('left');
  const turnIdRef = useRef<number>(0);
  const dieFaceRef = useRef<SpecialDieValue>(35);
  const rolledNumberRef = useRef<SpecialDieValue | null>(null);
  const rolledTurnIdRef = useRef<number>(-1);
  const pickedIdsRef = useRef<Set<string>>(new Set());
  const leftBasketRef = useRef<MushroomItem[]>([]);
  const rightBasketRef = useRef<MushroomItem[]>([]);
  const taskCounterRef = useRef<number>(0);
  const currentTaskKeyRef = useRef<string>('');
  const finalActiveElapsedMsRef = useRef<number>(0);
  const matchIdRef = useRef<string>(createMatchId(game.id, 'basic'));
  const recordedWinRef = useRef<boolean>(false);
  const smartDiceTrackerRef = useRef<SmartDiceTracker>(createSmartDiceTracker());

  const mushroomButtonRefs = useRef<Map<string, HTMLButtonElement | null>>(new Map());
  const leftBasketElRef = useRef<HTMLDivElement | null>(null);
  const rightBasketElRef = useRef<HTMLDivElement | null>(null);

  const sessionTokenRef = useRef<number>(0);

  const setPhaseSync = useCallback((nextPhase: HaiNamPhase) => {
    phaseRef.current = nextPhase;
    setPhase(nextPhase);
  }, []);

  const setTurnSync = useCallback((nextTurn: HaiNamPlayerSide) => {
    turnRef.current = nextTurn;
    setTurn(nextTurn);
  }, []);

  const setDieFaceSync = useCallback((nextFace: SpecialDieValue) => {
    dieFaceRef.current = nextFace;
    setDieFace(nextFace);
  }, []);

  const setRolledNumberSync = useCallback((nextNum: SpecialDieValue | null) => {
    rolledNumberRef.current = nextNum;
    setRolledNumber(nextNum);
  }, []);

  const registerMushroomRef = useCallback((id: string, el: HTMLButtonElement | null) => {
    if (el) {
      mushroomButtonRefs.current.set(id, el);
    } else {
      mushroomButtonRefs.current.delete(id);
    }
  }, []);

  const stopGuideVideo = useCallback(() => {
    const vid = guideVideoRef.current;
    if (vid) {
      vid.pause();
      vid.currentTime = 0;
    }
    setGuideVideoStarted(false);
  }, []);

  useEffect(() => {
    if (stage !== 'guide') {
      stopGuideVideo();
      setLearningInfoOpen(false);
    }
  }, [stage, stopGuideVideo]);

  const clearAllTimers = useCallback(() => {
    sessionTokenRef.current += 1;
    clearPauseTimers();
  }, [clearPauseTimers]);

  const clearAllAndResetPause = useCallback(() => {
    sessionTokenRef.current += 1;
    resetAndClearAll();
  }, [resetAndClearAll]);

  const scheduleTimeout = useCallback(
    (fn: () => void, ms: number) => {
      const token = sessionTokenRef.current;
      return schedulePauseTask(() => {
        if (sessionTokenRef.current !== token) return;
        fn();
      }, ms);
    },
    [schedulePauseTask]
  );

  // Đồng bộ bật/tắt âm thanh
  useEffect(() => {
    haiNamAudio.setEnabled(soundEnabled);
  }, [soundEnabled]);

  // Ẩn thanh cuộn body khi ở không gian toàn màn hình
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Hủy toàn bộ bộ đếm, tác vụ tự động của TOBI và âm thanh khi thoát trò chơi
  useEffect(() => {
    const tracker = smartDiceTrackerRef.current;
    return () => {
      stopGuideVideo();
      clearAllAndResetPause();
      haiNamAudio.stopAll();
      resetSmartDiceTracker(tracker);
    };
  }, [clearAllAndResetPause, stopGuideVideo]);

  const leftName = selectedMode === 'vs_tobi' ? 'Bé' : 'Đội Gà Con';
  const rightName = selectedMode === 'vs_tobi' ? 'TOBI' : 'Đội Thỏ Trắng';
  const levelLabel =
    selectedLevel === 'advanced' ? 'NÂNG CAO – BÉ CHINH PHỤC' : 'CƠ BẢN – BÉ LÀM QUEN';

  const getPlayerName = useCallback((side: HaiNamPlayerSide, mode: HaiNamGameMode): string => {
    if (mode === 'vs_tobi') {
      return side === 'left' ? 'Bé' : 'TOBI';
    }
    return side === 'left' ? 'Đội Gà Con' : 'Đội Thỏ Trắng';
  }, []);

  const findAvailableMushroomForValue = useCallback((targetValue: number): MushroomItem | undefined => {
    const list = getMushroomsForLevel(levelRef.current);
    return list.find((m) => m.value === targetValue && !pickedIdsRef.current.has(m.id));
  }, []);

  const measureFlight = useCallback(
    (mushroom: MushroomItem, targetSide: HaiNamPlayerSide): FlyingMushroomState | null => {
      const mushEl = mushroomButtonRefs.current.get(mushroom.id);
      const basketEl = targetSide === 'left' ? leftBasketElRef.current : rightBasketElRef.current;
      if (!mushEl || !basketEl) return null;

      const fromRect = mushEl.getBoundingClientRect();
      const toRect = basketEl.getBoundingClientRect();

      const fromCenterX = fromRect.left + fromRect.width / 2;
      const fromCenterY = fromRect.top + fromRect.height / 2;
      const toCenterX = toRect.left + toRect.width / 2;
      const toCenterY = toRect.top + toRect.height / 2;

      return {
        mushroom,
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

  // Chuyển lượt an toàn: cấp mã lượt mới, đặt lại đầy đủ trạng thái xúc xắc & nhiệm vụ lượt trước
  const switchTurnTo = useCallback(
    (nextSide: HaiNamPlayerSide, activeMode: HaiNamGameMode) => {
      if (phaseRef.current === 'finished') return;

      const nextTurnId = turnIdRef.current + 1;
      turnIdRef.current = nextTurnId;
      setTurnId(nextTurnId);
      setTurnSync(nextSide);
      setRolledNumberSync(null);
      setDiceMotion('idle');
      setDieJustLanded(false);
      setCelebratingMushroomId(null);
      setWrongMushroomId(null);
      setPhaseSync('ready_to_roll');
      currentTaskKeyRef.current = '';
      clearLearningSideTask('left');
      clearLearningSideTask('right');
      clearLearningBanner();

      if (activeMode === 'vs_tobi' && nextSide === 'right') {
        // Giai đoạn 1 – Chuẩn bị (1 giây) cho TOBI với biểu cảm suy nghĩ & thông báo rõ ràng
        setIsTobiThinking(true);
        setTobiMood('encourage');
        setStatusMessage('Đến lượt TOBI! Mình đang gieo xúc xắc đây!');
      } else if (activeMode === 'two_teams' && nextSide === 'right') {
        // HAI ĐỘI CHƠI: Đội Thỏ Trắng là người chơi thực, tự chủ động nhấn nút GIEO XÚC XẮC
        setIsTobiThinking(false);
        setTobiMood('welcome');
        setStatusMessage('Đến lượt Đội Thỏ Trắng! Nhấn nút GIEO XÚC XẮC nhé!');
      } else if (activeMode === 'two_teams') {
        // HAI ĐỘI CHƠI: Đội Gà Con tự chủ động nhấn nút GIEO XÚC XẮC
        setIsTobiThinking(false);
        setTobiMood('welcome');
        setStatusMessage('Đến lượt Đội Gà Con! Nhấn nút GIEO XÚC XẮC nhé!');
      } else {
        setIsTobiThinking(false);
        setTobiMood('welcome');
        setStatusMessage('Đến lượt Bé! Bé hãy gieo xúc xắc nhé!');
      }

      haiNamAudio.playTurnSwitch();
    },
    [
      clearLearningBanner,
      clearLearningSideTask,
      setPhaseSync,
      setRolledNumberSync,
      setTurnSync,
    ]
  );

  // Kết thúc ván chơi: thắng (đủ 4 nấm) hoặc hòa (3 – 3 khi hết cả 6 nấm)
  const finishMatch = useCallback(
    (finalOutcome: HaiNamOutcome, activeMode: HaiNamGameMode) => {
      if (finalActiveElapsedMsRef.current === 0) {
        finalActiveElapsedMsRef.current = pauseCtrl.getActiveElapsedMs();
      }
      clearAllTimers();
      clearLearningBanner();
      setPhaseSync('finished');
      setDiceMotion('idle');
      setOutcome(finalOutcome);
      setIsTobiThinking(false);
      setCelebratingMushroomId(null);
      setFlyingMushroom(null);
      setWrongMushroomId(null);
      setTobiMood(
        activeMode === 'vs_tobi' && finalOutcome !== 'left' ? 'encourage' : 'complete'
      );

      if (finalOutcome === 'draw') {
        setStatusMessage('Hai bên đều rất xuất sắc! Kết quả hòa rồi!');
        haiNamAudio.playDrawChime();
      } else {
        const winName = getPlayerName(finalOutcome, activeMode);
        if (activeMode === 'vs_tobi') {
          setStatusMessage(
            finalOutcome === 'left'
              ? 'Chúc mừng bé! Bé đã hái được 4 cây nấm kì diệu rồi!'
              : 'Bé đã rất cố gắng! Cùng TOBI thử lại nhé!'
          );
        } else {
          setStatusMessage(`Chúc mừng ${winName} đã hái đủ 4 cây nấm trước!`);
        }
        haiNamAudio.playVictoryFanfare();
      }

      // Ghi thành tích cá nhân ở chế độ Chơi cùng TOBI (kể cả khi hòa hoặc TOBI về đích trước; didWin chỉ true khi bé thắng)
      if (activeMode === 'vs_tobi') {
        const snapshot = getLearningStatsSnapshot();
        const stars = calculateStudentFirstTryStars({
          evaluatedTasks: snapshot.evaluatedTasks,
          firstTryCorrectTasks: snapshot.firstTryCorrectTasks,
        });
        setEarnedStars(stars);

        if (!recordedWinRef.current) {
          recordedWinRef.current = true;
          const reward = onRecordCompletionRef.current(game.id, levelRef.current, stars, {
            matchId: matchIdRef.current,
            didWin: finalOutcome === 'left',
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
      setPhaseSync,
    ]
  );

  // Thực hiện hái cây nấm đúng -> hiệu ứng bật khỏi đất -> bay về giỏ -> kiểm tra thắng 4 / hòa 3–3 / đổi lượt
  const executePickMushroom = useCallback(
    (mushroom: MushroomItem, activeSide: HaiNamPlayerSide, activeMode: HaiNamGameMode) => {
      if (phaseRef.current === 'finished' || phaseRef.current === 'animating_collect') return;
      if (pickedIdsRef.current.has(mushroom.id)) return;
      pickedIdsRef.current = new Set(pickedIdsRef.current).add(mushroom.id);
      markSmartDiceCollectionProgress(smartDiceTrackerRef.current);

      setPhaseSync('animating_collect');
      setDiceMotion('idle');
      setIsTobiThinking(false);
      setWrongMushroomId(null);
      setCelebratingMushroomId(mushroom.id);
      setTobiMood('correct');

      const actorName = getPlayerName(activeSide, activeMode);
      if (activeMode === 'vs_tobi' && activeSide === 'right') {
        setStatusMessage(`TOBI hái đúng! ${mushroom.expression} = ${mushroom.value}!`);
      } else if (activeMode === 'vs_tobi') {
        setStatusMessage(
          `${mushroom.expression} = ${mushroom.value} — Tuyệt vời! Bé đã hái đúng cây nấm rồi!`
        );
      } else {
        setStatusMessage(
          `${mushroom.expression} = ${mushroom.value} — Tuyệt vời! ${actorName} đã hái đúng cây nấm rồi!`
        );
      }
      haiNamAudio.playCorrectMelody();

      // Giai đoạn 1 (360ms): Viền xanh phát sáng + biểu cảm vui + sao trái tim -> Giai đoạn 2: Bật khỏi đất & bay về giỏ (520ms)
      scheduleTimeout(() => {
        const flight = measureFlight(mushroom, activeSide);
        setCelebratingMushroomId(null);
        setPickedIds(new Set(pickedIdsRef.current));

        if (flight) {
          setFlyingMushroom(flight);
        }
        haiNamAudio.playMushroomPopAndFly();

        scheduleTimeout(() => {
          setFlyingMushroom(null);

          // Đưa cây nấm vào giỏ tương ứng & làm nảy giỏ + tăng bộ đếm
          let nextSideCount = 0;
          if (activeSide === 'left') {
            const updated = [...leftBasketRef.current, mushroom];
            leftBasketRef.current = updated;
            setLeftBasket(updated);
            nextSideCount = updated.length;
          } else {
            const updated = [...rightBasketRef.current, mushroom];
            rightBasketRef.current = updated;
            setRightBasket(updated);
            nextSideCount = updated.length;
          }

          setBouncingBasket(activeSide);
          scheduleTimeout(() => {
            setBouncingBasket((curr) => (curr === activeSide ? null : curr));
          }, 480);

          // 1) Kiểm tra điều kiện chiến thắng: hái đủ 4 cây nấm trước
          if (nextSideCount >= TARGET_MUSHROOMS_TO_WIN) {
            finalActiveElapsedMsRef.current = pauseCtrl.getActiveElapsedMs();
            scheduleTimeout(() => {
              finishMatch(activeSide, activeMode);
            }, 340);
            return;
          }

          // 2) Kiểm tra trường hợp hòa 3 – 3 khi cả 6 cây nấm đã được hái hết
          const totalHarvested = leftBasketRef.current.length + rightBasketRef.current.length;
          if (totalHarvested >= TOTAL_SGK_MUSHROOMS) {
            finalActiveElapsedMsRef.current = pauseCtrl.getActiveElapsedMs();
            scheduleTimeout(() => {
              finishMatch('draw', activeMode);
            }, 340);
            return;
          }

          // 3) Chưa kết thúc -> tự động chuyển lượt cho đối thủ
          setPhaseSync('turn_transition');
        }, 520);
      }, 360);
    },
    [finishMatch, getPlayerName, measureFlight, pauseCtrl, scheduleTimeout, setPhaseSync]
  );

  /**
   * Gieo xúc xắc đặc biệt [6, 12, 34, 35, 50, 67] với tốc độ chậm rãi, mượt mà, có thể hủy sạch sẽ:
   * - Áp dụng ĐỒNG NHẤT cho:
   *   + TOBI (trong Chơi cùng TOBI – cả Cơ bản & Nâng cao)
   *   + Đội Gà Con & Đội Thỏ Trắng (trong Hai đội chơi – cả Cơ bản & Nâng cao, tốc độ hoàn toàn công bằng như nhau)
   * - Các giai đoạn thực tế:
   *   + Chuyển động lăn chậm: 2,7 giây (2700ms) với 10 nhịp đổi mặt giãn thưa dần + tiếng lộc cộc chậm
   *   + Giảm tốc & dừng mượt: 0,65 giây (2700 -> 3350ms) + dừng đúng mặt finalValue + tiếng "Ting!"
   *   + Giữ kết quả rõ ràng: chuyển sang phase 'holding_result' (2,5 giây) trước khi sang bước tiếp theo
   * - Riêng Học sinh (Bé) trong Chơi cùng TOBI: lăn mượt ~1,0s + dừng + "Ting!" để Bé thao tác nhanh nhạy, không bị chờ đợi lâu.
   */
  const executeRollDice = useCallback(
    (activeSide: HaiNamPlayerSide, activeMode: HaiNamGameMode, expectedTurnId?: number) => {
      const currentTurnId = expectedTurnId ?? turnIdRef.current;
      if (
        phaseRef.current !== 'ready_to_roll' ||
        turnIdRef.current !== currentTurnId ||
        rolledTurnIdRef.current === currentTurnId
      ) {
        return;
      }
      rolledTurnIdRef.current = currentTurnId;

      setPhaseSync('rolling');
      setHasRolledInMatch(true);
      setRolledNumberSync(null);
      setDieJustLanded(false);
      setWrongMushroomId(null);
      setCelebratingMushroomId(null);

      const rollerName = getPlayerName(activeSide, activeMode);
      const isTobiRolling = activeMode === 'vs_tobi' && activeSide === 'right';
      const finalValue = rollSmartMushroomDie(
        getMushroomsForLevel(levelRef.current),
        pickedIdsRef.current,
        smartDiceTrackerRef.current
      );

      // Áp dụng tốc độ gieo chậm đồng nhất cho TẤT CẢ người chơi (Bé, TOBI, Đội Gà Con, Đội Thỏ Trắng) ở cả Cơ bản & Nâng cao:
      // 3 giây xoay lăn + 1 giây giảm tốc từ từ -> dừng hẳn + "Ting!" -> giữ kết quả 3 giây trong phase 'holding_result'
      setDiceMotion('rolling_slow');
      setIsTobiThinking(isTobiRolling);
      setTobiMood(isTobiRolling ? 'encourage' : 'welcome');
      setStatusMessage(
        isTobiRolling
          ? 'TOBI đang gieo xúc xắc... Cùng quan sát thật kỹ nhé!'
          : `${rollerName} đang gieo xúc xắc... Cùng quan sát nhé!`
      );
      haiNamAudio.playBasicSlowDiceRollSequence();

      // 3 giây chuyển động xoay & lăn chậm (0 -> 3000ms)
      BASIC_ROLL_FACE_CHANGE_MS.forEach((delayMs, idx) => {
        scheduleTimeout(() => {
          const avoidFinal = idx >= BASIC_ROLL_FACE_CHANGE_MS.length - 3 ? finalValue : undefined;
          setDieFaceSync(pickDifferentDieFace(dieFaceRef.current, avoidFinal));
        }, delayMs);
      });

      // 1 giây giảm tốc từ từ (3000ms -> 4000ms)
      scheduleTimeout(() => {
        setDiceMotion('decelerating_slow');
      }, BASIC_ROLL_DECELERATE_AT_MS);

      scheduleTimeout(() => {
        setDieFaceSync(pickDifferentDieFace(dieFaceRef.current, finalValue));
      }, BASIC_ROLL_DECEL_FACE_1_MS);

      scheduleTimeout(() => {
        setDieFaceSync(pickDifferentDieFace(dieFaceRef.current, finalValue));
      }, BASIC_ROLL_DECEL_FACE_2_MS);

      // Dừng hẳn tại 4000ms -> phát "Ting!" -> giữ nguyên kết quả đủ 3 giây để học sinh quan sát
      scheduleTimeout(() => {
        setDieFaceSync(finalValue);
        setRolledNumberSync(finalValue);
        setDieJustLanded(true);
        setDiceMotion('holding');
        setIsTobiThinking(false);
        setTobiMood('welcome');
        haiNamAudio.playDiceStopTing();

        setStatusMessage(
          isTobiRolling
            ? `TOBI vừa gieo được số ${finalValue}! Cùng quan sát nhé!`
            : `${rollerName} vừa gieo được số ${finalValue}! Hãy quan sát thật kỹ nhé!`
        );
        setPhaseSync('holding_result');
      }, BASIC_ROLL_STOP_AT_MS);
    },
    [getPlayerName, scheduleTimeout, setDieFaceSync, setPhaseSync, setRolledNumberSync]
  );

  // =========================================================================
  // CÁC TÁC VỤ TỰ ĐỘNG THEO TRẠNG THÁI (ĐƯỢC HỦY SẠCH KHI CHƠI LẠI / THOÁT)
  // =========================================================================

  // 1. Giai đoạn giữ kết quả rõ ràng 3 giây (tổng 7 giây từ lúc bắt đầu gieo) trước khi sang bước tiếp theo
  useEffect(() => {
    if (
      stage !== 'playing' ||
      !selectedMode ||
      outcome !== null ||
      pendingConfirm !== null ||
      phase !== 'holding_result' ||
      rolledNumber === null
    ) {
      return;
    }

    const activeValue = rolledNumber;
    const activeTurn = turn;
    const activeMode = selectedMode;

    const timerId = schedulePauseTask(() => {
      const matchingMushroom = findAvailableMushroomForValue(activeValue);
      if (!matchingMushroom) {
        // Kể cả khi cây nấm đã bị hái, vẫn hiển thị kết quả đủ 3 giây quan sát rồi mới thông báo & chuyển lượt
        setDiceMotion('idle');
        setIsTobiThinking(false);
        setTobiMood('encourage');
        setStatusMessage('Cây nấm này đã được hái rồi!');
        setPhaseSync('already_picked_pause');
        return;
      }

      if (activeMode === 'vs_tobi' && activeTurn === 'right') {
        // TOBI suy nghĩ thêm 2 giây (tổng 10 giây tính cả chuẩn bị) để học sinh kịp tính nhẩm theo
        setDiceMotion('idle');
        setIsTobiThinking(true);
        setTobiMood('retry');
        setStatusMessage('Để TOBI tính một chút nhé!');
        setPhaseSync('selecting');
        return;
      }

      // Lượt người chơi thực (Bé, Đội Gà Con hoặc Đội Thỏ Trắng): mở chọn nấm & giữ nguyên kết quả xúc xắc suốt quá trình chọn
      const playerName = getPlayerName(activeTurn, activeMode);
      taskCounterRef.current += 1;
      currentTaskKeyRef.current = `mush-${activeTurn}-${turnIdRef.current}-${taskCounterRef.current}`;
      clearLearningBanner();
      setDiceMotion('idle');
      setIsTobiThinking(false);
      setTobiMood('welcome');
      setStatusMessage(
        activeMode === 'vs_tobi'
          ? `Bé hãy hái cây nấm có phép tính bằng ${activeValue} nhé!`
          : `${playerName} hãy hái cây nấm có phép tính bằng ${activeValue} nhé!`
      );
      setPhaseSync('selecting');
    }, BASIC_RESULT_HOLD_MS);

    return () => clearTimeoutTask(timerId);
  }, [
    clearLearningBanner,
    clearTimeoutTask,
    findAvailableMushroomForValue,
    getPlayerName,
    outcome,
    pendingConfirm,
    phase,
    rolledNumber,
    schedulePauseTask,
    selectedMode,
    setPhaseSync,
    stage,
    turn,
  ]);

  // 2. Tự động chuyển lượt sau khi hái xong 1 cây nấm (chưa đủ 4 và chưa hòa)
  useEffect(() => {
    if (
      stage !== 'playing' ||
      !selectedMode ||
      outcome !== null ||
      pendingConfirm !== null ||
      phase !== 'turn_transition'
    ) {
      return;
    }
    const nextSide: HaiNamPlayerSide = turn === 'left' ? 'right' : 'left';
    const timerId = schedulePauseTask(() => {
      switchTurnTo(nextSide, selectedMode);
    }, 750);
    return () => clearTimeoutTask(timerId);
  }, [
    clearTimeoutTask,
    outcome,
    pendingConfirm,
    phase,
    schedulePauseTask,
    selectedMode,
    stage,
    switchTurnTo,
    turn,
  ]);

  // 3. Tự động chuyển lượt sau ~1,3 giây khi gieo trúng số của cây nấm đã bị hái
  useEffect(() => {
    if (
      stage !== 'playing' ||
      !selectedMode ||
      outcome !== null ||
      pendingConfirm !== null ||
      phase !== 'already_picked_pause'
    ) {
      return;
    }
    const nextSide: HaiNamPlayerSide = turn === 'left' ? 'right' : 'left';
    const timerId = schedulePauseTask(() => {
      switchTurnTo(nextSide, selectedMode);
    }, 1300);
    return () => clearTimeoutTask(timerId);
  }, [
    clearTimeoutTask,
    outcome,
    pendingConfirm,
    phase,
    schedulePauseTask,
    selectedMode,
    stage,
    switchTurnTo,
    turn,
  ]);

  // 4. TỰ ĐỘNG GIEO XÚC XẮC — CHỈ DÀNH RIÊNG CHO TOBI TRONG HÌNH THỨC CHƠI CÙNG TOBI!
  // (Tuyệt đối KHÔNG chạy ở hình thức HAI ĐỘI CHƠI: cả Đội Gà Con & Đội Thỏ Trắng đều tự nhấn nút gieo xúc xắc)
  useEffect(() => {
    if (
      stage !== 'playing' ||
      selectedMode !== 'vs_tobi' ||
      turn !== 'right' ||
      phase !== 'ready_to_roll' ||
      outcome !== null ||
      pendingConfirm !== null
    ) {
      return;
    }
    const activeTurnId = turnId;
    const timerId = schedulePauseTask(() => {
      executeRollDice('right', 'vs_tobi', activeTurnId);
    }, TOBI_PREPARE_MS);
    return () => clearTimeoutTask(timerId);
  }, [
    clearTimeoutTask,
    executeRollDice,
    outcome,
    pendingConfirm,
    phase,
    schedulePauseTask,
    selectedMode,
    stage,
    turn,
    turnId,
  ]);

  // 5. TỰ ĐỘNG HÁI NẤM — CHỈ DÀNH RIÊNG CHO TOBI (suy nghĩ thêm 2 giây sau khi giữ kết quả 3 giây)
  useEffect(() => {
    if (
      stage !== 'playing' ||
      selectedMode !== 'vs_tobi' ||
      turn !== 'right' ||
      phase !== 'selecting' ||
      rolledNumber === null ||
      outcome !== null ||
      pendingConfirm !== null
    ) {
      return;
    }
    const targetValue = rolledNumber;
    const timerId = schedulePauseTask(() => {
      const targetMushroom = findAvailableMushroomForValue(targetValue);
      if (targetMushroom && !pickedIdsRef.current.has(targetMushroom.id)) {
        executePickMushroom(targetMushroom, 'right', 'vs_tobi');
      } else {
        switchTurnTo('left', 'vs_tobi');
      }
    }, BASIC_TOBI_THINK_MS);
    return () => clearTimeoutTask(timerId);
  }, [
    clearTimeoutTask,
    executePickMushroom,
    findAvailableMushroomForValue,
    outcome,
    pendingConfirm,
    phase,
    rolledNumber,
    schedulePauseTask,
    selectedMode,
    stage,
    switchTurnTo,
    turn,
    turnId,
  ]);

  useEffect(() => {
    if (stage !== 'playing') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (pauseCtrl.isPausedRef.current) return;
      if (phaseRef.current === 'finished' || outcome !== null || pendingConfirm) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      e.preventDefault();
      haiNamAudio.playButtonPop();
      pauseCtrl.pauseGame();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [outcome, pauseCtrl, pendingConfirm, stage]);

  // Khởi tạo ván chơi mới sạch sẽ hoàn toàn (hủy toàn bộ animation & bộ đếm ván trước)
  const startFreshMatch = useCallback(
    (mode: HaiNamGameMode, levelOverride?: DifficultyLevel) => {
      const activeLevel = levelOverride ?? levelRef.current;
      clearAllAndResetPause();
      haiNamAudio.stopAll();
      haiNamAudio.unlock();

      const freshTurnId = turnIdRef.current + 1;
      levelRef.current = activeLevel;
      modeRef.current = mode;
      phaseRef.current = 'ready_to_roll';
      turnRef.current = 'left';
      turnIdRef.current = freshTurnId;
      dieFaceRef.current = 35;
      rolledNumberRef.current = null;
      rolledTurnIdRef.current = -1;
      pickedIdsRef.current = new Set();
      leftBasketRef.current = [];
      rightBasketRef.current = [];
      taskCounterRef.current = 0;
      currentTaskKeyRef.current = '';
      finalActiveElapsedMsRef.current = 0;
      resetLearningMatch();
      matchIdRef.current = createMatchId(game.id, activeLevel);
      recordedWinRef.current = false;
      resetSmartDiceTracker(smartDiceTrackerRef.current);

      setSelectedLevel(activeLevel);
      setSelectedMode(mode);
      setStage('playing');
      setPhase('ready_to_roll');
      setDiceMotion('idle');
      setTurn('left');
      setTurnId(freshTurnId);
      setDieFace(35);
      setRolledNumber(null);
      setDieJustLanded(false);
      setPickedIds(new Set());
      setLeftBasket([]);
      setRightBasket([]);
      setCelebratingMushroomId(null);
      setFlyingMushroom(null);
      setWrongMushroomId(null);
      setBouncingBasket(null);
      setIsTobiThinking(false);
      setTobiMood('welcome');
      setOutcome(null);
      setEarnedStars(1);
      setMatchReward(null);
      setHasRolledInMatch(false);
      setPendingConfirm(null);
      setStatusMessage(
        mode === 'vs_tobi'
          ? 'Bé hãy gieo xúc xắc để bắt đầu!'
          : 'Đến lượt Đội Gà Con! Nhấn nút GIEO XÚC XẮC nhé!'
      );
    },
    [clearAllAndResetPause, game.id, resetLearningMatch]
  );

  // Phân tách tuyệt đối CHƠI CÙNG TOBI vs HAI ĐỘI CHƠI:
  // - CHƠI CÙNG TOBI: chỉ lượt TOBI (right) mới tự động gieo và tự động hái nấm.
  // - HAI ĐỘI CHƠI: CẢ Đội Gà Con (left) VÀ Đội Thỏ Trắng (right) đều CHỦ ĐỘNG nhấn nút GIEO XÚC XẮC và TỰ CHỌN NẤM!
  const isTobiTurn = selectedMode === 'vs_tobi' && turn === 'right';

  const canHumanRoll =
    stage === 'playing' &&
    selectedMode !== null &&
    !pauseCtrl.isPaused &&
    !isTobiTurn &&
    phase === 'ready_to_roll' &&
    outcome === null;

  const canHumanPickMushroom =
    stage === 'playing' &&
    selectedMode !== null &&
    !pauseCtrl.isPaused &&
    !isTobiTurn &&
    phase === 'selecting' &&
    rolledNumber !== null &&
    outcome === null;

  const handleHumanRollClick = () => {
    if (pauseCtrl.isPausedRef.current) return;
    const activeMode = modeRef.current ?? selectedMode;
    const activeTurn = turnRef.current;
    const currentTurnId = turnIdRef.current;
    if (
      !activeMode ||
      (activeMode === 'vs_tobi' && activeTurn === 'right') ||
      phaseRef.current !== 'ready_to_roll' ||
      rolledTurnIdRef.current === currentTurnId ||
      outcome !== null
    ) {
      return;
    }

    haiNamAudio.unlock();
    haiNamAudio.playButtonPop();
    executeRollDice(activeTurn, activeMode, currentTurnId);
  };

  const handleSelectMushroom = (mushroom: MushroomItem) => {
    if (pauseCtrl.isPausedRef.current) return;
    const activeMode = modeRef.current ?? selectedMode;
    const activeTurn = turnRef.current;
    const activeNum = rolledNumberRef.current;
    if (
      !activeMode ||
      phaseRef.current !== 'selecting' ||
      activeNum === null ||
      outcome !== null
    ) {
      return;
    }
    if (activeMode === 'vs_tobi' && activeTurn === 'right') return;
    if (pickedIdsRef.current.has(mushroom.id)) return;

    haiNamAudio.unlock();
    const tKey = currentTaskKeyRef.current || `mush-${activeTurn}-${turnIdRef.current}`;

    if (mushroom.value === activeNum) {
      const isStudentVsTobi = activeMode === 'vs_tobi' && activeTurn === 'left';
      recordLearningCorrect({
        side: activeTurn,
        taskKey: tKey,
        isHuman: true,
        countTowardsEval: isStudentVsTobi,
        playSound: false,
      });
      executePickMushroom(mushroom, activeTurn, activeMode);
      return;
    }

    // Chọn sai: rung nhẹ, tiếng "boop" thân thiện, không trừ điểm, không mất lượt, không tiết lộ đáp án
    recordLearningWrong({
      side: activeTurn,
      taskKey: tKey,
      isHuman: true,
      playSound: false,
    });
    haiNamAudio.playWrongBoop();
    setWrongMushroomId(mushroom.id);
    setTobiMood('retry');
    setStatusMessage('Bạn thử tính lại nhé!');
    scheduleTimeout(() => {
      setWrongMushroomId((curr) => (curr === mushroom.id ? null : curr));
    }, 480);
  };

  const handleSoundToggle = () => {
    haiNamAudio.unlock();
    onToggleSound();
  };

  const handleBackToLibrary = () => {
    stopGuideVideo();
    clearAllAndResetPause();
    resetLearningMatch();
    haiNamAudio.stopAll();
    haiNamAudio.playButtonPop();
    onBackLibrary(game.volume);
  };

  const requestActionWithConfirm = (action: PendingConfirmAction) => {
    haiNamAudio.playButtonPop();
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
      clearAllAndResetPause();
      resetLearningMatch();
      haiNamAudio.stopAll();
      resetSmartDiceTracker(smartDiceTrackerRef.current);
      phaseRef.current = 'ready_to_roll';
      turnRef.current = 'left';
      rolledNumberRef.current = null;
      rolledTurnIdRef.current = -1;
      setDiceMotion('idle');
      setStage('guide');
      return;
    }
    handleBackToLibrary();
  };

  const rollButtonText =
    phase === 'rolling'
      ? 'ĐANG GIEO...'
      : phase === 'holding_result'
        ? `SỐ ${rolledNumber ?? ''}!`
        : isTobiTurn
          ? 'LƯỢT TOBI...'
          : phase === 'selecting'
            ? 'CHỌN NẤM!'
            : 'GIEO XÚC XẮC';

  const compactRollButtonText =
    phase === 'rolling'
      ? 'Đang gieo...'
      : phase === 'holding_result'
        ? `Số ${rolledNumber ?? ''}!`
        : isTobiTurn
          ? 'Lượt TOBI'
          : phase === 'selecting'
            ? 'Chọn nấm'
            : 'GIEO XÚC XẮC';

  // =========================================================================
  // MÀN HÌNH 1: VIDEO HƯỚNG DẪN (16:9, NÚT CHƠI NGAY KHÔNG CẦN CUỘN)
  // =========================================================================
  if (stage === 'guide') {
    return (
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#ECFDF5] via-[#F0FDF4] to-[#FEFCE8] flex flex-col overflow-y-auto">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-2.5 sm:py-4 flex flex-col items-center justify-between gap-2 sm:gap-3">
          {/* Thanh trên cùng */}
          <div className="w-full flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={handleBackToLibrary}
              aria-label="Quay lại kho trò chơi"
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-50 border border-emerald-200 text-slate-800 font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <ChevronLeft className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Quay lại</span>
            </button>

            <div className="flex items-center gap-2">
              <LearningInfoButton
                onClick={() => {
                  haiNamAudio.unlock();
                  haiNamAudio.playButtonPop();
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
                className="min-w-[38px] min-h-[38px] px-2.5 rounded-xl bg-white hover:bg-emerald-50 border border-emerald-200 text-emerald-800 inline-flex items-center justify-center gap-1 text-xs font-bold shadow-2xs transition-colors cursor-pointer"
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-emerald-600" />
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
              <h1 className="font-display text-2xl sm:text-3xl font-black tracking-tight text-emerald-950 leading-tight">
                HÁI NẤM
              </h1>
              <p className="font-display text-xs sm:text-sm font-extrabold text-emerald-700">
                Cùng TOBI khám phá khu rừng kì diệu nhé!
              </p>
            </div>

            {/* Khung video ngang chuẩn 16:9 */}
            <div className="ctct-guide-video relative rounded-2xl sm:rounded-3xl border-[3px] border-emerald-200 bg-emerald-950 shadow-lg shadow-emerald-200/60 overflow-hidden shrink-0">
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
                    aria-label="Video TOBI hướng dẫn chơi trò Hái nấm"
                    className="w-full h-full object-contain block bg-emerald-950"
                  />
                  {!guideVideoStarted && (
                    <button
                      type="button"
                      onClick={() => {
                        haiNamAudio.unlock();
                        haiNamAudio.playButtonPop();
                        const vid = guideVideoRef.current;
                        if (!vid) return;
                        setGuideVideoStarted(true);
                        void vid.play().catch(() => {
                          setGuideVideoStarted(false);
                        });
                      }}
                      aria-label="Phát video hướng dẫn trò chơi Hái nấm"
                      className="absolute inset-0 flex items-center justify-center bg-slate-950/25 hover:bg-slate-950/35 transition-colors cursor-pointer group"
                    >
                      <span className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-amber-400 group-hover:bg-amber-300 text-slate-950 ring-4 ring-white/85 shadow-xl flex items-center justify-center transition-transform duration-150 group-hover:scale-105 active:scale-95">
                        <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-current ml-0.5" />
                      </span>
                    </button>
                  )}
                </>
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#059669] via-[#10B981] to-[#FBBF24] flex flex-col items-center justify-center p-4 text-center text-white">
                  <div className="w-20 h-20 sm:w-28 sm:h-28 drop-shadow-md">
                    <TobiVectorSvg mood="welcome" />
                  </div>
                  <p className="mt-2 font-display text-base sm:text-lg font-black leading-snug drop-shadow-xs">
                    Video TOBI hướng dẫn cách chơi
                  </p>
                  <p className="mt-0.5 text-xs sm:text-sm font-semibold text-white/90">
                    Khung video ngang 16:9 đã sẵn sàng để cập nhật video hướng dẫn
                  </p>
                </div>
              )}
            </div>

            {/* Nút CHƠI NGAY ngay bên dưới video */}
            <button
              type="button"
              onClick={() => {
                stopGuideVideo();
                haiNamAudio.unlock();
                haiNamAudio.playButtonPop();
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
          onClose={() => {
            haiNamAudio.playButtonPop();
            setLearningInfoOpen(false);
          }}
        />
      </div>
    );
  }

  // =========================================================================
  // MÀN HÌNH 2: CHỌN MỨC ĐỘ (CẢ CƠ BẢN & NÂNG CAO ĐỀU SẴN SÀNG)
  // =========================================================================
  if (stage === 'choose_level') {
    return (
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#ECFDF5] via-[#F0FDF4] to-[#FEFCE8] flex flex-col overflow-y-auto">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-3 sm:py-5 flex flex-col items-center justify-between gap-3">
          <div className="w-full flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={() => {
                haiNamAudio.playButtonPop();
                setStage('guide');
              }}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-50 border border-emerald-200 text-slate-800 font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 shadow-2xs transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Xem lại hướng dẫn</span>
            </button>

            <button
              type="button"
              onClick={handleSoundToggle}
              aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
              className="min-w-[38px] min-h-[38px] px-2.5 rounded-xl bg-white hover:bg-emerald-50 border border-emerald-200 text-emerald-800 inline-flex items-center justify-center gap-1 text-xs font-bold shadow-2xs transition-colors cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-emerald-600" />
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
                HÁI NẤM
              </h1>
              <p className="font-display text-base sm:text-lg font-extrabold text-emerald-800">
                Chọn mức độ chơi
              </p>
            </div>

            <div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              {/* CƠ BẢN – BÉ LÀM QUEN: xanh dương pastel + biểu tượng ngôi sao */}
              <button
                type="button"
                onClick={() => {
                  haiNamAudio.unlock();
                  haiNamAudio.playButtonPop();
                  levelRef.current = 'basic';
                  setSelectedLevel('basic');
                  setSelectedMode(null);
                  setStage('choose_mode');
                }}
                className="group min-h-[144px] sm:min-h-[164px] p-5 rounded-3xl bg-sky-50 hover:bg-sky-100/90 active:scale-[0.98] border-2 border-sky-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <span className="w-12 h-12 rounded-2xl bg-sky-200/85 text-sky-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Star className="w-6 h-6 fill-current" />
                </span>
                <span className="font-display text-lg sm:text-xl font-black text-sky-950">
                  CƠ BẢN – BÉ LÀM QUEN
                </span>
                <span className="text-xs sm:text-sm font-semibold text-sky-700">
                  Gieo xúc xắc ghi số, tính nhẩm phép trừ và hái nấm đúng
                </span>
                {(progress?.basic.plays ?? 0) > 0 && (
                  <StarRewardStrip earned={progress?.basic.bestStars ?? 0} total={3} size="sm" />
                )}
              </button>

              {/* NÂNG CAO – BÉ CHINH PHỤC: vàng cam pastel + cúp vàng */}
              <button
                type="button"
                onClick={() => {
                  haiNamAudio.unlock();
                  haiNamAudio.playButtonPop();
                  levelRef.current = 'advanced';
                  setSelectedLevel('advanced');
                  setSelectedMode(null);
                  setStage('choose_mode');
                }}
                className="group min-h-[144px] sm:min-h-[164px] p-5 rounded-3xl bg-amber-50 hover:bg-amber-100/90 active:scale-[0.98] border-2 border-amber-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <span className="w-12 h-12 rounded-2xl bg-amber-200/85 text-amber-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Trophy className="w-6 h-6 fill-amber-400 text-amber-700" />
                </span>
                <span className="font-display text-lg sm:text-xl font-black text-amber-950">
                  NÂNG CAO – BÉ CHINH PHỤC
                </span>
                <span className="text-xs sm:text-sm font-semibold text-amber-800">
                  Thử thách kết hợp phép cộng và phép trừ trong phạm vi 100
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
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#ECFDF5] via-[#F0FDF4] to-[#FEFCE8] flex flex-col overflow-y-auto">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-3 sm:py-5 flex flex-col items-center justify-between gap-3">
          <div className="w-full flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={() => {
                haiNamAudio.playButtonPop();
                setStage('choose_level');
              }}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-50 border border-emerald-200 text-slate-800 font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 shadow-2xs transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Chọn mức độ</span>
            </button>

            <button
              type="button"
              onClick={handleSoundToggle}
              aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
              className="min-w-[38px] min-h-[38px] px-2.5 rounded-xl bg-white hover:bg-emerald-50 border border-emerald-200 text-emerald-800 inline-flex items-center justify-center gap-1 text-xs font-bold shadow-2xs transition-colors cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-emerald-600" />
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
                {levelLabel}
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
                  haiNamAudio.unlock();
                  haiNamAudio.playButtonPop();
                  startFreshMatch('vs_tobi', selectedLevel);
                }}
                className="group min-h-[144px] sm:min-h-[164px] p-5 rounded-3xl bg-purple-50 hover:bg-purple-100/90 active:scale-[0.98] border-2 border-purple-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <div className="flex items-center -space-x-2">
                  <StudentAvatarSvg className="w-12 h-12" />
                  <TobiMascot size="xs" />
                </div>
                <span className="font-display text-lg sm:text-xl font-black text-purple-950">
                  CHƠI CÙNG TOBI
                </span>
                <span className="text-xs sm:text-sm font-semibold text-purple-700">
                  Bé thi hái đủ 4 cây nấm kì diệu cùng TOBI
                </span>
              </button>

              {/* HAI ĐỘI CHƠI: hồng pastel */}
              <button
                type="button"
                onClick={() => {
                  haiNamAudio.unlock();
                  haiNamAudio.playButtonPop();
                  startFreshMatch('two_teams', selectedLevel);
                }}
                className="group min-h-[144px] sm:min-h-[164px] p-5 rounded-3xl bg-pink-50 hover:bg-pink-100/90 active:scale-[0.98] border-2 border-pink-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <div className="flex items-center -space-x-2">
                  <ChickTeamSvg className="w-12 h-12" />
                  <BunnyTeamSvg className="w-12 h-12" />
                </div>
                <span className="font-display text-lg sm:text-xl font-black text-pink-950">
                  HAI ĐỘI CHƠI
                </span>
                <span className="text-xs sm:text-sm font-semibold text-pink-700">
                  Đội Gà Con &amp; Đội Thỏ Trắng tự gieo và tự chọn nấm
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
  const activeMode: HaiNamGameMode = selectedMode ?? 'vs_tobi';
  const isHoldingResult = phase === 'holding_result' && rolledNumber !== null;

  const renderForestBoard = () => (
    <div
      className="flex-1 min-h-0 rounded-2xl border-2 border-emerald-400/90 bg-emerald-100 shadow-inner flex flex-col overflow-hidden"
      aria-label="Khu rừng nấm kì diệu của TOBI gồm 6 cây nấm"
    >
      {/* Dải tiêu đề khu rừng nấm gọn gàng */}
      <div className="shrink-0 bg-gradient-to-r from-emerald-600 via-emerald-500 to-lime-500 px-3 py-0.5 sm:py-1 flex items-center justify-center gap-1.5 text-white shadow-2xs">
        <Trees className="w-3.5 h-3.5 lg:w-4 lg:h-4 shrink-0" />
        <span className="font-display font-black text-[10px] sm:text-xs lg:text-sm tracking-wide">
          KHU RỪNG NẤM KÌ DIỆU CỦA TOBI
        </span>
        <Sparkles className="w-3.5 h-3.5 lg:w-4 lg:h-4 shrink-0" />
      </div>

      {/* Bãi cỏ xanh mướt chứa đúng 6 cây nấm theo vị trí cố định SGK */}
      <div className="relative flex-1 min-h-0 w-full">
        <ForestClearingBackdrop />
        {isDataValid &&
          activeMushrooms.map((mushroom) => (
            <MushroomForestSlot
              key={mushroom.id}
              mushroom={mushroom}
              isPicked={pickedIds.has(mushroom.id)}
              isFlyingOut={flyingMushroom?.mushroom.id === mushroom.id}
              isCelebrating={celebratingMushroomId === mushroom.id}
              isWrong={wrongMushroomId === mushroom.id}
              canClick={canHumanPickMushroom}
              registerRef={registerMushroomRef}
              onSelect={handleSelectMushroom}
            />
          ))}
      </div>
    </div>
  );

  const renderTargetNumberCard = (compact = false) => (
    <div
      className={`flex-1 min-w-0 rounded-xl border-2 px-2 py-0.5 sm:px-3 sm:py-1 flex flex-col items-center justify-center transition-all duration-200 ${
        isHoldingResult
          ? 'bg-amber-50 border-orange-400 ring-2 ring-orange-300/80 shadow-md'
          : 'bg-white border-amber-300 shadow-2xs'
      }`}
    >
      <span className="font-display text-xs lg:text-sm font-extrabold text-amber-700 leading-none mb-0.5">
        Số nhận được
      </span>
      <div
        className={`font-display font-black tabular-nums leading-none flex items-center justify-center gap-1.5 ${
          compact ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl lg:text-[42px]'
        }`}
        aria-live="polite"
      >
        {rolledNumber !== null ? (
          <span
            key={`rolled-num-${turnId}-${rolledNumber}`}
            className={`inline-flex items-center justify-center min-w-[1.85em] px-2.5 py-0.5 rounded-lg border-2 text-orange-600 animate-star-pop transition-transform ${
              isHoldingResult
                ? 'bg-amber-200 border-orange-500 scale-110 shadow-sm'
                : 'bg-amber-100 border-orange-400'
            }`}
          >
            {rolledNumber}
          </span>
        ) : (
          <span className="inline-flex items-center justify-center min-w-[1.65em] px-2 py-0.5 rounded-lg bg-amber-50 border-2 border-amber-300 text-amber-700">
            ?
          </span>
        )}
      </div>
    </div>
  );

  const activeHintContext: HintContext | null =
    phase === 'selecting' && rolledNumber !== null && !isTobiTurn
      ? {
          gameId: game.id,
          level: selectedLevel,
          dieValue: rolledNumber,
        }
      : null;

  return (
    <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-br from-[#ECFDF5] via-[#F0FDF4] to-[#FEFCE8] overflow-hidden select-none nhat-trung-viewport">
      <div
        data-game-paused={pauseCtrl.isPaused ? 'true' : 'false'}
        inert={pauseCtrl.isPaused || undefined}
        className="w-full h-full"
      >
      {/* ===================================================================
          BỐ CỤC NGANG 16:9 TOÀN MÀN HÌNH (MÁY TÍNH / BẢNG TƯƠNG TÁC / ĐIỆN THOẠI NGANG)
         =================================================================== */}
      {!isPortrait ? (
        <div className="w-full h-full flex items-center justify-center p-0.5 sm:p-1">
          <div className="tobi-stage-full bg-white/92 backdrop-blur-xs rounded-2xl border-2 border-emerald-200/90 shadow-lg px-2 py-1 sm:px-3 sm:py-1.5 flex flex-col gap-1 sm:gap-1.5">
            {/* THANH THÔNG TIN PHÍA TRÊN SIÊU GỌN */}
            <header className="flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1.5 lg:gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => requestActionWithConfirm({ type: 'back_library' })}
                  className="h-7 sm:h-9 lg:h-10 px-2 sm:px-2.5 lg:px-3 rounded-xl bg-white hover:bg-emerald-50 border border-emerald-200 text-slate-800 font-display font-extrabold text-[11px] sm:text-xs lg:text-sm inline-flex items-center gap-1 shadow-2xs transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 shrink-0" />
                  <span>Quay lại</span>
                </button>

                <div className="flex items-center gap-1.5 min-w-0">
                  <h1 className="font-display font-black text-xs sm:text-sm lg:text-base text-emerald-950 truncate">
                    HÁI NẤM
                  </h1>
                  <span className="hidden md:inline text-emerald-300 font-bold" aria-hidden="true">
                    ·
                  </span>
                  <span
                    className={`hidden md:inline font-display font-extrabold text-[11px] lg:text-xs whitespace-nowrap shrink-0 ${
                      selectedLevel === 'advanced' ? 'text-amber-700' : 'text-sky-700'
                    }`}
                  >
                    {levelLabel}
                  </span>
                </div>
              </div>

              {/* Thông báo lượt chơi */}
              <StageTurnBanner
                side={turn}
                mode={activeMode}
                leftName={leftName}
                rightName={rightName}
                finished={phase === 'finished'}
              />

              {/* Nút chức năng bên phải */}
              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => requestActionWithConfirm({ type: 'restart' })}
                  className="h-7 sm:h-9 lg:h-10 px-2 sm:px-2.5 lg:px-3 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-950 font-display font-extrabold text-[11px] sm:text-xs lg:text-sm inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5 lg:w-4 lg:h-4 shrink-0" />
                  <span>Chơi lại</span>
                </button>

                <button
                  type="button"
                  onClick={() => requestActionWithConfirm({ type: 'back_guide' })}
                  className="h-7 sm:h-9 lg:h-10 px-2 sm:px-2.5 rounded-xl bg-white hover:bg-emerald-50 border border-emerald-200 text-emerald-900 font-display font-extrabold text-[11px] sm:text-xs lg:text-sm inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <PlayCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 shrink-0" />
                  <span className="hidden xl:inline">Hướng dẫn</span>
                </button>

                <GameVolumeControl
                  soundEnabled={soundEnabled}
                  onToggleSound={handleSoundToggle}
                  tone="emerald"
                  size="sm"
                />

                {phase !== 'finished' && outcome === null && (
                  <PauseGameButton
                    onClick={() => {
                      haiNamAudio.playButtonPop();
                      pauseCtrl.pauseGame();
                    }}
                  />
                )}
              </div>
            </header>

            {/* 3 KHU VỰC CHÍNH TỐI ĐA HÓA KHU RỪNG NẤM (15% – 70% – 15%) */}
            <div className="flex-1 min-h-0 grid grid-cols-[minmax(142px,15%)_minmax(0,1fr)_minmax(142px,15%)] gap-1.5 sm:gap-2 lg:gap-2.5">
              {/* TRÁI: Giỏ Bé hoặc Đội Gà Con (Đỏ cam) */}
              <WovenMushroomBasketPanel
                side="left"
                mode={activeMode}
                name={leftName}
                collectedMushrooms={leftBasket}
                isActiveTurn={phase !== 'finished' && turn === 'left'}
                isWinner={outcome === 'left'}
                bouncing={bouncingBasket === 'left'}
                basketRef={(el) => {
                  leftBasketElRef.current = el;
                }}
              />

              {/* GIỮA: Xúc xắc ghi số + Nút gieo + Số nhận được + Khu rừng 6 cây nấm + Khung thông báo */}
              <div className="h-full min-h-0 flex flex-col gap-1 sm:gap-1.5 lg:gap-2">
                {/* Thanh xúc xắc 3D ghi số + Nút GIEO XÚC XẮC + Số nhận được */}
                <div className="shrink-0 rounded-2xl bg-gradient-to-r from-amber-50 via-white to-emerald-50 border-2 border-emerald-200/90 px-2 py-1 sm:px-3 sm:py-1.5 lg:px-4 lg:py-2 [@media(max-height:560px)]:py-1 flex items-center justify-between gap-2 lg:gap-4 shadow-2xs">
                  <div className="flex items-center gap-2 sm:gap-2.5 lg:gap-3.5 shrink-0">
                    <button
                      type="button"
                      disabled={!canHumanRoll}
                      onClick={handleHumanRollClick}
                      aria-label="Gieo xúc xắc ghi số"
                      className={`rounded-2xl transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                        canHumanRoll
                          ? 'cursor-pointer hover:scale-105 active:scale-95'
                          : 'cursor-default'
                      }`}
                    >
                      <YellowNumberDice3D
                        value={dieFace}
                        rolling={phase === 'rolling'}
                        landed={dieJustLanded && phase !== 'rolling'}
                        motionStage={diceMotion}
                        className="w-16 h-16 sm:w-18 sm:h-18 lg:w-20 lg:h-20 xl:w-24 xl:h-24 [@media(max-height:560px)]:w-11 [@media(max-height:560px)]:h-11"
                      />
                    </button>

                    <button
                      type="button"
                      disabled={!canHumanRoll}
                      onClick={handleHumanRollClick}
                      className={`h-12 sm:h-14 lg:h-15 [@media(max-height:560px)]:h-11 px-4 sm:px-6 lg:px-7 rounded-xl font-display font-black text-sm sm:text-base lg:text-lg xl:text-xl inline-flex items-center justify-center gap-2 shadow-md transition-all whitespace-nowrap shrink-0 ${
                        canHumanRoll
                          ? turn === 'right' && activeMode === 'two_teams'
                            ? 'bg-gradient-to-b from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 active:scale-95 text-white shadow-blue-500/30 cursor-pointer ring-2 ring-sky-200'
                            : 'bg-gradient-to-b from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 active:scale-95 text-white shadow-orange-500/30 cursor-pointer ring-2 ring-amber-200'
                          : 'bg-slate-200 text-slate-500 shadow-none cursor-not-allowed'
                      }`}
                    >
                      <Dices className="w-5 h-5 shrink-0" />
                      <span>{rollButtonText}</span>
                    </button>
                  </div>

                  {renderTargetNumberCard()}
                </div>

                {/* Khu rừng 6 cây nấm (chiếm diện tích lớn nhất) */}
                {renderForestBoard()}

                {/* Khung thông báo nhiệm vụ và kết quả cố định chiều cao + gợi ý 3 mức */}
                <div
                  className={`relative shrink-0 min-h-[40px] sm:min-h-[44px] [@media(max-height:560px)]:min-h-[34px] rounded-xl border px-3 py-1 flex items-center transition-colors ${
                    learningFb.banner?.mood === 'retry' || wrongMushroomId
                      ? 'bg-amber-50/95 border-amber-300 text-amber-950'
                      : isHoldingResult
                        ? 'bg-amber-50 border-orange-300 text-orange-900'
                        : celebratingMushroomId || phase === 'finished'
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-900 animate-tobi-correct-pop'
                          : 'bg-emerald-50/85 border-emerald-200 text-emerald-950'
                  }`}
                >
                  <TobiHintInlineBar
                    banner={
                      !isTobiTurn && phase === 'selecting' && learningFb.banner?.mood === 'retry'
                        ? learningFb.banner
                        : null
                    }
                    hintContext={activeHintContext}
                    defaultPrompt={statusMessage}
                    isPaused={pauseCtrl.isPaused}
                    onToggleHelper={setLearningHelperOpen}
                    compact
                    popoverPosition="top"
                  />
                </div>
              </div>

              {/* PHẢI (20%): Giỏ TOBI hoặc Đội Thỏ Trắng */}
              <WovenMushroomBasketPanel
                side="right"
                mode={activeMode}
                name={rightName}
                collectedMushrooms={rightBasket}
                isActiveTurn={phase !== 'finished' && turn === 'right'}
                isWinner={outcome === 'right'}
                bouncing={bouncingBasket === 'right'}
                tobiMood={tobiMood}
                isTobiThinking={activeMode === 'vs_tobi' && isTobiThinking}
                basketRef={(el) => {
                  rightBasketElRef.current = el;
                }}
              />
            </div>
          </div>
        </div>
      ) : (
        /* ===================================================================
           BỐ CỤC THÍCH ỨNG CHO ĐIỆN THOẠI & IPAD ĐẶT DỌC (KHÔNG CUỘN)
           =================================================================== */
        <div className="w-full h-full flex flex-col p-2 gap-1.5 overflow-hidden">
          {isPhonePortrait && (
            <ClassroomPortraitBanner message="Xoay ngang điện thoại để ngắm trọn khu rừng nấm rộng đẹp hơn nhé!" />
          )}

          <header className="shrink-0 flex items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={() => requestActionWithConfirm({ type: 'back_library' })}
              className="min-h-[44px] px-2.5 rounded-lg bg-white border border-emerald-200 text-slate-800 font-display font-extrabold text-xs inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ChevronLeft className="w-3.5 h-3.5 text-emerald-600" />
              <span>Quay lại</span>
            </button>

            <span className="font-display font-black text-xs text-emerald-950 truncate">
              {getTurnAnnouncementLabel({
                side: turn,
                mode: activeMode,
                leftName,
                rightName,
                finished: phase === 'finished',
              })}
            </span>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => requestActionWithConfirm({ type: 'restart' })}
                aria-label="Chơi lại"
                className="w-11 h-11 rounded-lg bg-amber-100 border border-amber-300 text-amber-950 inline-flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleSoundToggle}
                aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
                className="w-11 h-11 rounded-lg bg-white border border-emerald-200 text-emerald-800 inline-flex items-center justify-center cursor-pointer"
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              {phase !== 'finished' && outcome === null && (
                <PauseGameButton
                  onClick={() => {
                    haiNamAudio.playButtonPop();
                    pauseCtrl.pauseGame();
                  }}
                />
              )}
            </div>
          </header>

          {/* 2 giỏ nấm xếp ngang phía trên */}
          <div className="shrink-0 grid grid-cols-2 gap-1.5 h-[100px] sm:h-[128px]">
            <WovenMushroomBasketPanel
              side="left"
              mode={activeMode}
              name={leftName}
              collectedMushrooms={leftBasket}
              isActiveTurn={phase !== 'finished' && turn === 'left'}
              isWinner={outcome === 'left'}
              bouncing={bouncingBasket === 'left'}
              basketRef={(el) => {
                leftBasketElRef.current = el;
              }}
              compact
            />
            <WovenMushroomBasketPanel
              side="right"
              mode={activeMode}
              name={rightName}
              collectedMushrooms={rightBasket}
              isActiveTurn={phase !== 'finished' && turn === 'right'}
              isWinner={outcome === 'right'}
              bouncing={bouncingBasket === 'right'}
              tobiMood={tobiMood}
              isTobiThinking={activeMode === 'vs_tobi' && isTobiThinking}
              basketRef={(el) => {
                rightBasketElRef.current = el;
              }}
              compact
            />
          </div>

          {/* Xúc xắc + Nút gieo + Số nhận được */}
          <div className="shrink-0 rounded-xl bg-white border-2 border-emerald-200 p-1.5 sm:p-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!canHumanRoll}
                onClick={handleHumanRollClick}
                aria-label="Gieo xúc xắc ghi số"
                className={`rounded-2xl transition-transform ${
                  canHumanRoll ? 'cursor-pointer active:scale-95' : 'cursor-default'
                }`}
              >
                <YellowNumberDice3D
                  value={dieFace}
                  rolling={phase === 'rolling'}
                  landed={dieJustLanded && phase !== 'rolling'}
                  motionStage={diceMotion}
                  className="w-11 h-11 sm:w-12 sm:h-12"
                />
              </button>
              <button
                type="button"
                disabled={!canHumanRoll}
                onClick={handleHumanRollClick}
                className={`min-h-[44px] px-3 rounded-xl font-display font-black text-xs sm:text-sm inline-flex items-center gap-1 whitespace-nowrap ${
                  canHumanRoll
                    ? turn === 'right' && activeMode === 'two_teams'
                      ? 'bg-sky-600 text-white shadow-sm cursor-pointer'
                      : 'bg-orange-500 text-white shadow-sm cursor-pointer'
                    : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Dices className="w-4 h-4" />
                <span>{compactRollButtonText}</span>
              </button>
            </div>
            {renderTargetNumberCard(true)}
          </div>

          {/* Khu rừng nấm */}
          <div className="flex-1 min-h-0 flex flex-col">{renderForestBoard()}</div>

          {/* Thông báo & gợi ý học tập */}
          <div className="relative shrink-0 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1">
            <TobiHintInlineBar
              banner={
                !isTobiTurn && phase === 'selecting' && learningFb.banner?.mood === 'retry'
                  ? learningFb.banner
                  : null
              }
              hintContext={activeHintContext}
              defaultPrompt={statusMessage}
              isPaused={pauseCtrl.isPaused}
              onToggleHelper={setLearningHelperOpen}
              compact
              popoverPosition="top"
            />
          </div>
        </div>
      )}

      {/* Hiệu ứng cây nấm bật khỏi mặt đất và bay về đúng giỏ */}
      {flyingMushroom && <FlyingMushroomOverlay flying={flyingMushroom} />}
      </div>

      <AudioUnlockPrompt soundEnabled={soundEnabled} />

      {/* Hộp xác nhận nhẹ nhàng khi nhấn Chơi lại / Quay lại giữa ván */}
      {pendingConfirm && (
        <div
          className="fixed inset-0 z-[80] bg-slate-950/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Xác nhận thao tác"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white border-2 border-emerald-200 p-5 shadow-2xl text-center space-y-4">
            <div className="flex justify-center">
              <TobiMascot mood="welcome" size="sm" />
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-lg font-black text-slate-900">
                {pendingConfirm.type === 'restart'
                  ? 'Bắt đầu ván chơi mới?'
                  : pendingConfirm.type === 'back_guide'
                    ? 'Quay lại video hướng dẫn?'
                    : 'Thoát khỏi trò chơi?'}
              </h2>
              <p className="text-sm text-slate-600">
                {pendingConfirm.type === 'restart'
                  ? 'Cả 6 cây nấm sẽ mọc lại đúng vị trí ban đầu trong khu rừng.'
                  : 'Tiến trình ván đang chơi hiện tại sẽ dừng lại.'}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  haiNamAudio.playButtonPop();
                  setPendingConfirm(null);
                }}
                className="min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-display font-extrabold text-sm cursor-pointer transition-colors"
              >
                Chơi tiếp
              </button>
              <button
                type="button"
                onClick={() => {
                  haiNamAudio.playButtonPop();
                  executeConfirmedAction(pendingConfirm);
                }}
                className="min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-display font-extrabold text-sm cursor-pointer transition-colors"
              >
                Đồng ý
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MÀN HÌNH KẾT THÚC ĐỒNG BỘ CHO 12 TRÒ CHƠI */}
      <GameResultScreen
        open={phase === 'finished' && outcome !== null}
        gameId={game.id}
        gameTitle="HÁI NẤM"
        level={selectedLevel}
        mode={activeMode}
        outcome={outcome === 'right' ? 'right' : outcome === 'draw' ? 'draw' : 'left'}
        leftSide={{
          name: leftName,
          avatar:
            activeMode === 'two_teams' ? (
              <ChickTeamSvg className="w-6 h-6" />
            ) : (
              <StudentAvatarSvg className="w-6 h-6" />
            ),
          countLabel: `${leftBasket.length} cây nấm`,
        }}
        rightSide={{
          name: rightName,
          avatar:
            activeMode === 'two_teams' ? (
              <BunnyTeamSvg className="w-6 h-6" />
            ) : (
              <TobiMascot mood="welcome" size="xs" className="!w-6 !h-6" />
            ),
          countLabel: `${rightBasket.length} cây nấm`,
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
          haiNamAudio.playButtonPop();
          startFreshMatch(activeMode, selectedLevel);
        }}
        onViewAchievements={
          onViewAchievements
            ? () => {
                stopGuideVideo();
                clearAllAndResetPause();
                haiNamAudio.stopAll();
                haiNamAudio.playButtonPop();
                onViewAchievements();
              }
            : undefined
        }
        onChangeLevel={() => {
          stopGuideVideo();
          clearAllAndResetPause();
          resetLearningMatch();
          resetSmartDiceTracker(smartDiceTrackerRef.current);
          haiNamAudio.stopAll();
          haiNamAudio.playButtonPop();
          setOutcome(null);
          setPhaseSync('ready_to_roll');
          setStage('choose_level');
        }}
        onExploreOtherGames={handleBackToLibrary}
      />

      <PauseGameModal
        isOpen={pauseCtrl.isPaused && stage === 'playing' && phase !== 'finished' && outcome === null}
        onResume={() => {
          haiNamAudio.playButtonPop();
          pauseCtrl.resumeGame();
        }}
        onConfirmRestart={() => {
          haiNamAudio.playButtonPop();
          if (selectedMode) startFreshMatch(selectedMode, levelRef.current);
        }}
        onConfirmExit={handleBackToLibrary}
      />
    </div>
  );
}
