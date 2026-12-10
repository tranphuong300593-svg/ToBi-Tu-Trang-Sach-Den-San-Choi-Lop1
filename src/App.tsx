import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { HomePage } from './components/HomePage';
import { Navbar, type NavTarget } from './components/Navbar';
import { TobiMascot } from './components/TobiMascot';
import { getGameById } from './data/games';
import type { AchievementStore, DifficultyLevel, MatchCompletionReward } from './types/game';
import {
  clearAchievements,
  loadAchievements,
  recordGameCompletionWithReward,
  type RecordCompletionOptions,
} from './utils/achievements';
import { bgmEngine } from './utils/bgmEngine';
import { guideVideoMusic } from './utils/guideVideoMusic';
import { soundEngine } from './utils/soundEngine';

const AchievementsPage = lazy(() =>
  import('./components/AchievementsPage').then((m) => ({ default: m.AchievementsPage }))
);
const ParentsCornerPage = lazy(() =>
  import('./components/ParentsCornerPage').then((m) => ({ default: m.ParentsCornerPage }))
);
const TobiCharacterIntroPage = lazy(() =>
  import('./components/TobiCharacterIntroPage').then((m) => ({
    default: m.TobiCharacterIntroPage,
  }))
);
const GameDetailPage = lazy(() =>
  import('./components/GameDetailPage').then((m) => ({ default: m.GameDetailPage }))
);

const GAME_HASH_PREFIX = '#/tro-choi/';
const ACHIEVEMENTS_HASH = '#/thanh-tich';
const PARENTS_HASH = '#/goc-phu-huynh';
const TOBI_INTRO_HASH = '#/gioi-thieu-nhan-vat-tobi';

type AppRoute =
  | { view: 'home' }
  | { view: 'achievements' }
  | { view: 'parents' }
  | { view: 'tobi-intro' }
  | { view: 'game'; gameId: string };

function parseRouteFromHash(): AppRoute {
  if (typeof window === 'undefined') return { view: 'home' };
  const hash = window.location.hash;
  if (hash === ACHIEVEMENTS_HASH) {
    return { view: 'achievements' };
  }
  if (hash === PARENTS_HASH) {
    return { view: 'parents' };
  }
  if (hash === TOBI_INTRO_HASH) {
    return { view: 'tobi-intro' };
  }
  if (hash.startsWith(GAME_HASH_PREFIX)) {
    const id = decodeURIComponent(hash.slice(GAME_HASH_PREFIX.length));
    if (getGameById(id)) {
      return { view: 'game', gameId: id };
    }
  }
  return { view: 'home' };
}

function PageLoadingFallback() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center gap-3">
      <TobiMascot mood="welcome" size="sm" floating />
      <p className="font-display text-base sm:text-lg font-extrabold text-sky-900">
        TOBI đang chuẩn bị nội dung...
      </p>
    </div>
  );
}

const HOME_SECTION_MAP: Partial<Record<NavTarget, string | null>> = {
  home: null,
  'tap-1': 'toan-1-tap-1',
  'tap-2': 'toan-1-tap-2',
};

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromHash());
  const [homeHighlight, setHomeHighlight] = useState<'home' | 'tap-1' | 'tap-2'>('home');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [achievements, setAchievements] = useState<AchievementStore>(() => loadAchievements());
  const achievementsRef = useRef<AchievementStore>(achievements);
  achievementsRef.current = achievements;

  // Dừng nhạc nền ngay nếu rời khỏi màn hình trò chơi
  useEffect(() => {
    if (route.view !== 'game') {
      bgmEngine.stop();
      guideVideoMusic.stop();
    }
  }, [route.view]);

  // Đồng bộ điều hướng Back / Forward của trình duyệt qua URL hash
  useEffect(() => {
    const handleHashChange = () => {
      const nextRoute = parseRouteFromHash();
      setRoute(nextRoute);
      if (nextRoute.view !== 'game') {
        bgmEngine.stop();
        guideVideoMusic.stop();
      }
      if (nextRoute.view !== 'home') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundEngine.setEnabled(next);
      if (next) {
        soundEngine.playClick();
      }
      return next;
    });
  }, []);

  const clearHashToHome = useCallback(() => {
    if (window.location.hash) {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    }
  }, []);

  const scrollToHomeTarget = useCallback((sectionId: string | null) => {
    if (!sectionId) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.requestAnimationFrame(() => {
      const el = document.getElementById(sectionId);
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, []);

  const navigateToHomeSection = useCallback(
    (target: 'home' | 'tap-1' | 'tap-2', customSectionId?: string) => {
      setHomeHighlight(target);
      const sectionId = customSectionId ?? HOME_SECTION_MAP[target] ?? null;

      if (route.view !== 'home') {
        setRoute({ view: 'home' });
        clearHashToHome();
        window.setTimeout(() => scrollToHomeTarget(sectionId), 60);
      } else {
        scrollToHomeTarget(sectionId);
      }
    },
    [route.view, clearHashToHome, scrollToHomeTarget]
  );

  const handleOpenGame = useCallback((gameId: string) => {
    if (!getGameById(gameId)) return;
    setRoute({ view: 'game', gameId });
    const targetHash = `${GAME_HASH_PREFIX}${encodeURIComponent(gameId)}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenAchievements = useCallback(() => {
    setRoute({ view: 'achievements' });
    if (window.location.hash !== ACHIEVEMENTS_HASH) {
      window.location.hash = ACHIEVEMENTS_HASH;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenParents = useCallback(() => {
    setRoute({ view: 'parents' });
    if (window.location.hash !== PARENTS_HASH) {
      window.location.hash = PARENTS_HASH;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenTobiIntro = useCallback(() => {
    setRoute({ view: 'tobi-intro' });
    if (window.location.hash !== TOBI_INTRO_HASH) {
      window.location.hash = TOBI_INTRO_HASH;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleNavigate = useCallback(
    (target: NavTarget) => {
      if (target === 'thanh-tich') {
        handleOpenAchievements();
        return;
      }
      if (target === 'goc-phu-huynh') {
        handleOpenParents();
        return;
      }
      navigateToHomeSection(target);
    },
    [handleOpenAchievements, handleOpenParents, navigateToHomeSection]
  );

  const handleBackHome = useCallback(() => {
    navigateToHomeSection('home');
  }, [navigateToHomeSection]);

  const handleExploreGames = useCallback(() => {
    navigateToHomeSection('tap-1', 'kho-tro-choi');
  }, [navigateToHomeSection]);

  const handleBackLibrary = useCallback(
    (volume: 1 | 2) => {
      navigateToHomeSection(volume === 1 ? 'tap-1' : 'tap-2');
    },
    [navigateToHomeSection]
  );

  const handleResetAchievements = useCallback(() => {
    const fresh = clearAchievements();
    achievementsRef.current = fresh;
    setAchievements(fresh);
  }, []);

  const handleRecordCompletion = useCallback(
    (
      gameId: string,
      level: DifficultyLevel,
      stars: number,
      options?: RecordCompletionOptions
    ): MatchCompletionReward => {
      const { store: nextStore, reward } = recordGameCompletionWithReward(
        achievementsRef.current,
        gameId,
        level,
        stars,
        options
      );
      achievementsRef.current = nextStore;
      setAchievements(nextStore);
      return reward;
    },
    []
  );

  const activeGame = route.view === 'game' ? getGameById(route.gameId) : undefined;

  const activeNavTarget: NavTarget | 'game' =
    route.view === 'achievements'
      ? 'thanh-tich'
      : route.view === 'parents'
        ? 'goc-phu-huynh'
        : route.view === 'game' || route.view === 'tobi-intro'
          ? 'game'
          : homeHighlight;

  return (
    <div className="min-h-screen flex flex-col bg-[#F6FAFD] text-slate-800">
      <Navbar
        activeTarget={activeNavTarget}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        onNavigate={handleNavigate}
      />

      <div className="flex-1">
        {route.view === 'home' ? (
          <HomePage
            achievements={achievements}
            onOpenGame={handleOpenGame}
            onOpenTobiIntro={handleOpenTobiIntro}
          />
        ) : (
          <Suspense fallback={<PageLoadingFallback />}>
            {route.view === 'achievements' ? (
              <AchievementsPage
                achievements={achievements}
                onBackHome={handleBackHome}
                onExploreGames={handleExploreGames}
                onOpenGame={handleOpenGame}
                onResetAchievements={handleResetAchievements}
              />
            ) : route.view === 'parents' ? (
              <ParentsCornerPage
                achievements={achievements}
                onBackHome={handleBackHome}
                onViewAchievements={handleOpenAchievements}
                onExploreGames={handleExploreGames}
                onOpenGame={handleOpenGame}
              />
            ) : route.view === 'tobi-intro' ? (
              <TobiCharacterIntroPage soundEnabled={soundEnabled} onBackHome={handleBackHome} />
            ) : activeGame ? (
              <GameDetailPage
                game={activeGame}
                progress={achievements.games[activeGame.id]}
                soundEnabled={soundEnabled}
                onToggleSound={handleToggleSound}
                onBackHome={handleBackHome}
                onBackLibrary={handleBackLibrary}
                onOpenGame={handleOpenGame}
                onViewAchievements={handleOpenAchievements}
                onRecordCompletion={handleRecordCompletion}
              />
            ) : (
              <HomePage
                achievements={achievements}
                onOpenGame={handleOpenGame}
                onOpenTobiIntro={handleOpenTobiIntro}
              />
            )}
          </Suspense>
        )}
      </div>
    </div>
  );
}
