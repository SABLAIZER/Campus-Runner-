import { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import {
  Check,
  Coins,
  Gift,
  Heart,
  Home,
  ListChecks,
  Lock,
  LogIn,
  LogOut,
  Magnet,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Share2,
  Shirt,
  Snowflake,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { AudioSettingsModal } from './components/AudioSettingsModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LeaderboardModal } from './components/LeaderboardModal';
import { LoginPage } from './components/LoginPage';
import { MissionsModal } from './components/MissionsModal';
import { ScoreCardModal } from './components/ScoreCardModal';
import { auth } from './firebase';
import { AudioSettings, soundEngine } from './game/audio';
import {
  CampusRunnerEngine,
  HudSnapshot,
  PowerUpKind,
  RunFinishedSummary,
} from './game/CampusRunnerEngine';
import { publishLeaderboardScore } from './game/leaderboard';
import {
  loadOrCreatePlayerProfile,
  saveRunFinishedToCloud,
  saveSkinStateToCloud,
} from './game/playerSync';
import {
  applyRunToDailyMissions,
  DailyMissionsState,
  getPowerUpDuration,
  getUpgradeCost,
  loadDailyMissions,
  loadPowerUpUpgrades,
  MAX_UPGRADE_LEVEL,
  PowerUpUpgradeState,
  saveDailyMissions,
  savePowerUpUpgrades,
  UpgradeKind,
} from './game/progression';
import { CHARACTER_SKINS, SkinCategory, SkinId } from './game/skins';

type LockerTab = SkinCategory | 'upgrades';

const INITIAL_HUD: HudSnapshot = {
  phase: 'start',
  paused: false,
  score: 0,
  coins: 0,
  bankedCoins: 0,
  selectedSkin: 'default',
  unlockedSkins: ['default'],
  hearts: 3,
  speedLevel: 1,
  elapsedSeconds: 0,
  bestScore: 0,
  currentCampus: null,
  eventBanner: null,
  pickupToast: null,
  heldPowerUps: [],
  activePowerUps: [],
  coinCombo: 0,
  maxCombo: 0,
  timeOfDayLabel: 'Golden Hour',
};

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function App() {
  return (
    <ErrorBoundary>
      <CampusRunnerApp />
    </ErrorBoundary>
  );
}

function CampusRunnerApp() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CampusRunnerEngine | null>(null);
  const userRef = useRef<User | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => soundEngine.getSettings());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [skinsOpen, setSkinsOpen] = useState(false);
  const [lockerTab, setLockerTab] = useState<LockerTab>('character');
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [scoreCardOpen, setScoreCardOpen] = useState(false);
  const [lastRunSummary, setLastRunSummary] = useState<RunFinishedSummary | null>(null);
  const [missionsState, setMissionsState] = useState<DailyMissionsState>(() => loadDailyMissions());
  const [upgradesState, setUpgradesState] = useState<PowerUpUpgradeState>(() => loadPowerUpUpgrades());
  const [contextLost, setContextLost] = useState(false);
  const [activeToast, setActiveToast] = useState<HudSnapshot['pickupToast']>(null);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  const isGuestRef = useRef(false);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    isGuestRef.current = isGuest;
  }, [isGuest]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new CampusRunnerEngine(
      container,
      (snapshot) => {
        setHud(snapshot);
        if (snapshot.pickupToast) {
          setActiveToast(snapshot.pickupToast);
        }
      },
      () => setContextLost(true),
      () => setContextLost(false),
    );
    engine.setAuthLocked(true);
    engine.setSyncCallbacks({
      onRunFinished: (summary) => {
        setLastRunSummary(summary);
        const { state } = applyRunToDailyMissions({
          runCoins: summary.runCoins,
          score: summary.score,
          powerUpsUsed: summary.powerUpsUsed,
          elapsedSeconds: summary.elapsedSeconds,
          maxCombo: summary.maxCombo,
        });
        setMissionsState(state);

        const activeUser = userRef.current;
        if (!activeUser) return;
        void saveRunFinishedToCloud(
          activeUser.uid,
          summary.bestScore,
          summary.bankedCoins,
        ).catch((err) => {
          console.error('Failed to sync finished run:', err);
        });
        void publishLeaderboardScore(
          activeUser,
          summary.bestScore,
          summary.selectedSkin,
        ).catch((err) => {
          console.error('Failed to publish leaderboard score:', err);
        });
      },
      onSkinChanged: ({ bankedCoins, unlockedSkins, selectedSkin }) => {
        const uid = userRef.current?.uid;
        if (!uid) return;
        void saveSkinStateToCloud(uid, bankedCoins, unlockedSkins, selectedSkin).catch(
          (err) => {
            console.error('Failed to sync skin update:', err);
          },
        );
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (cancelled) return;
      userRef.current = nextUser;
      setUser(nextUser);
      setAvatarFailed(false);
      setProfileError(null);
      setAuthReady(true);

      if (!nextUser) {
        setProfileReady(false);
        setLoadingProfile(false);
        if (!isGuestRef.current) {
          setSkinsOpen(false);
          engineRef.current?.setSkinPreviewOpen(false);
          engineRef.current?.goHome();
          engineRef.current?.setAuthLocked(true);
        }
        return;
      }

      setIsGuest(false);
      setLoadingProfile(true);
      setProfileReady(false);
      engineRef.current?.setAuthLocked(true);

      try {
        const progress = await loadOrCreatePlayerProfile(nextUser);
        if (cancelled) return;
        engineRef.current?.hydrateProgress({
          bestScore: progress.bestScore,
          bankedCoins: progress.bankedCoins,
          unlockedSkins: progress.unlockedSkins,
          selectedSkin: progress.selectedSkin,
        });
        setProfileReady(true);
        engineRef.current?.setAuthLocked(false);
        if (progress.bestScore > 0) {
          void publishLeaderboardScore(
            nextUser,
            progress.bestScore,
            progress.selectedSkin,
          ).catch((err) => {
            console.error('Initial leaderboard sync skipped:', err);
          });
        }
      } catch (err) {
        if (cancelled) return;
        console.error('Profile load failed:', err);
        setProfileError('Could not load your saved progress. Please try signing in again.');
        setProfileReady(false);
        engineRef.current?.setAuthLocked(true);
      } finally {
        if (!cancelled) {
          setLoadingProfile(false);
        }
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!activeToast) return;
    const timer = window.setTimeout(() => setActiveToast(null), 750);
    return () => window.clearTimeout(timer);
  }, [activeToast]);

  const toggleMute = () => {
    const nextMuted = !audioSettings.muted;
    soundEngine.setMuted(nextMuted);
    setAudioSettings(soundEngine.getSettings());
  };

  const handleSfxVolumeChange = (volume: number) => {
    soundEngine.setSfxVolume(volume);
    setAudioSettings(soundEngine.getSettings());
  };

  const handleSfxVolumeRelease = () => {
    soundEngine.unlock();
    soundEngine.playSfxPreview();
  };

  const handleMusicVolumeChange = (volume: number) => {
    soundEngine.unlock();
    soundEngine.setMusicVolume(volume);
    setAudioSettings(soundEngine.getSettings());
  };

  const handleTogglePause = () => {
    engineRef.current?.togglePause();
  };

  const handleActivatePowerUpByKind = (kind: PowerUpKind) => {
    engineRef.current?.activateHeldPowerUpByKind(kind);
  };

  const handleCloseAudioModal = () => {
    if (hud.phase === 'playing' && hud.paused) {
      engineRef.current?.setPaused(false);
    }
    setSettingsOpen(false);
  };

  const openSkins = (open: boolean, tab?: LockerTab) => {
    if (tab) {
      setLockerTab(tab);
    } else if (open) {
      const current = CHARACTER_SKINS.find((s) => s.id === hud.selectedSkin);
      setLockerTab(current?.category ?? 'character');
    }
    setSkinsOpen(open);
    engineRef.current?.setSkinPreviewOpen(open);
  };

  const handlePlay = () => {
    setSettingsOpen(false);
    setLeaderboardOpen(false);
    setMissionsOpen(false);
    setScoreCardOpen(false);
    openSkins(false);
    engineRef.current?.startGame();
  };

  const handleHome = () => {
    setSettingsOpen(false);
    setScoreCardOpen(false);
    openSkins(false);
    engineRef.current?.goHome();
  };

  const handleOpenSkinsFromGameOver = () => {
    setScoreCardOpen(false);
    engineRef.current?.goHome();
    openSkins(true, 'character');
  };

  const handleSkinAction = (skinId: SkinId) => {
    engineRef.current?.selectOrUnlockSkin(skinId);
  };

  const handleClaimMission = (missionId: string) => {
    const target = missionsState.missions.find((m) => m.id === missionId);
    if (!target || target.claimed || target.progress < target.target) return;
    const nextState: DailyMissionsState = {
      ...missionsState,
      missions: missionsState.missions.map((m) =>
        m.id === missionId ? { ...m, claimed: true } : m,
      ),
    };
    saveDailyMissions(nextState);
    setMissionsState(nextState);
    engineRef.current?.addCoins(target.reward);
  };

  const handleUpgradePowerUp = (kind: UpgradeKind) => {
    const currentLv = upgradesState[kind];
    const cost = getUpgradeCost(currentLv);
    if (cost === null) return;
    const ok = engineRef.current?.spendCoins(cost) ?? false;
    if (!ok) return;
    const nextState: PowerUpUpgradeState = {
      ...upgradesState,
      [kind]: Math.min(MAX_UPGRADE_LEVEL, currentLv + 1),
    };
    savePowerUpUpgrades(nextState);
    setUpgradesState(nextState);
  };

  const handleGuestPlay = () => {
    soundEngine.unlock();
    setProfileError(null);
    setIsGuest(true);
    engineRef.current?.setAuthLocked(false);
  };

  const handleRequestSignIn = () => {
    setLeaderboardOpen(false);
    setMissionsOpen(false);
    setSettingsOpen(false);
    openSkins(false);
    setIsGuest(false);
    engineRef.current?.goHome();
    engineRef.current?.setAuthLocked(true);
  };

  const handleSignOut = async () => {
    setSettingsOpen(false);
    setLeaderboardOpen(false);
    setMissionsOpen(false);
    setScoreCardOpen(false);
    openSkins(false);
    setIsGuest(false);
    engineRef.current?.goHome();
    engineRef.current?.setAuthLocked(true);
    try {
      await signOut(auth);
    } catch (err) {
      console.error('Sign out failed:', err);
    }
  };

  const isAuthenticated = authReady && ((Boolean(user) && profileReady) || isGuest);
  const displayName = user?.displayName?.trim() || (isGuest ? 'Guest Runner' : 'Student Runner');
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
  const unclaimedMissionsCount = missionsState.missions.filter(
    (m) => !m.claimed && m.progress >= m.target,
  ).length;

  const toastColorClass =
    activeToast?.color === 'gold'
      ? 'text-amber-300'
      : activeToast?.color === 'green'
        ? 'text-emerald-300'
        : activeToast?.color === 'blue'
          ? 'text-sky-300'
          : 'text-rose-400';

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950 select-none">
      {/* Isolated WebGL Viewport Container */}
      <div
        ref={mountRef}
        className="fixed inset-0 w-full h-full z-0"
        aria-label="Campus Runner 3D Game Canvas"
      />

      {/* WebGL Context Lost Fallback */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 p-6 text-center">
          <div className="max-w-md rounded-2xl border border-white/15 bg-slate-900 p-8 shadow-2xl">
            <h2 className="font-display text-2xl font-extrabold text-white">
              3D Graphics Interrupted
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              WebGL context was lost. Reload the page to restore the 3D campus track.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-amber-400 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer"
            >
              Reload Game
            </button>
          </div>
        </div>
      )}

      {/* AUTH LOADING & LOGIN GATE */}
      {!authReady && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/90 p-6 text-center">
          <div className="font-display text-lg font-bold tracking-wide text-slate-200">
            Loading Campus Runner...
          </div>
        </div>
      )}

      {authReady && !isAuthenticated && (
        <LoginPage
          loadingProfile={loadingProfile}
          externalError={profileError}
          onGuestPlay={handleGuestPlay}
        />
      )}

      {/* TOP HUD (Visible during Playing & Game Over) */}
      {isAuthenticated && hud.phase !== 'start' && (
        <header className="pointer-events-none fixed top-0 left-0 right-0 z-20 flex items-start justify-between gap-2 px-3 py-3 sm:px-6 sm:py-5">
          {/* Top Left: Score */}
          <div className="pointer-events-auto min-w-0 rounded-xl border border-white/15 bg-slate-950/80 px-3 py-2 sm:px-4 sm:py-2.5 shadow-lg">
            <div className="flex items-center justify-between gap-2 sm:gap-3">
              <span className="text-[10px] sm:text-[11px] font-semibold tracking-wider text-amber-300">
                SCORE
              </span>
              {hud.phase === 'playing' && hud.coinCombo >= 2 && (
                <span className="font-display text-[11px] sm:text-xs font-extrabold tracking-wide text-cyan-300 whitespace-nowrap">
                  x{hud.coinCombo}
                </span>
              )}
            </div>
            <div className="font-score text-xl sm:text-3xl font-bold leading-none text-white mt-0.5 tabular-nums">
              {hud.score.toLocaleString()}
            </div>
            <div className="mt-1 sm:mt-1.5 flex items-center gap-1 sm:gap-1.5 whitespace-nowrap text-[11px] sm:text-xs text-slate-300 font-score">
              <span>LVL {hud.speedLevel}</span>
              <span aria-hidden="true">·</span>
              <span>{formatTime(hud.elapsedSeconds)}</span>
              {hud.phase === 'playing' && (
                <span className="hidden sm:inline-flex items-center gap-1.5">
                  <span aria-hidden="true">·</span>
                  <span className="font-sans text-[11px] text-slate-400">{hud.timeOfDayLabel}</span>
                </span>
              )}
            </div>
            {hud.phase === 'playing' && hud.currentCampus && (
              <div className="mt-1 text-[11px] sm:text-xs font-bold tracking-wide text-emerald-300 truncate max-w-[165px] sm:max-w-none">
                {hud.currentCampus}
              </div>
            )}
          </div>

          {/* Top Right: Coins, 3 Hearts, Audio Toggle */}
          <div className="pointer-events-auto flex shrink-0 items-center gap-1.5 sm:gap-3">
            <div className="flex items-center gap-2 sm:gap-4 rounded-xl border border-white/15 bg-slate-950/80 px-2.5 py-2 sm:px-3.5 sm:py-2.5 shadow-lg shrink-0">
              {/* Coins */}
              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                <Coins className="h-4 w-4 sm:h-5 sm:w-5 text-amber-400 shrink-0" aria-hidden="true" />
                <span className="font-score text-base sm:text-xl font-bold text-amber-300 tabular-nums whitespace-nowrap">
                  {hud.coins.toLocaleString()}
                </span>
              </div>

              <div className="h-4 sm:h-5 w-px bg-white/15 shrink-0" aria-hidden="true" />

              {/* 3 Hearts */}
              <div className="flex items-center gap-0.5 sm:gap-1 shrink-0" aria-label={`${hud.hearts} of 3 lives remaining`}>
                {[0, 1, 2].map((idx) => {
                  const active = idx < hud.hearts;
                  return (
                    <Heart
                      key={idx}
                      className={`h-4 w-4 sm:h-6 sm:w-6 transition-transform duration-150 ${
                        active
                          ? 'fill-rose-500 text-rose-400 scale-100'
                          : 'fill-slate-800 text-slate-600 scale-90'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={toggleMute}
              aria-label={audioSettings.muted ? 'Unmute audio' : 'Mute audio'}
              className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl border border-white/15 bg-slate-950/80 text-white hover:bg-slate-900 transition-colors cursor-pointer shrink-0"
            >
              {audioSettings.muted ? (
                <VolumeX className="h-5 w-5 text-slate-400" />
              ) : (
                <Volume2 className="h-5 w-5 text-emerald-400" />
              )}
            </button>

            {hud.phase === 'playing' && (
              <button
                type="button"
                onClick={handleTogglePause}
                aria-label="Pause and audio settings"
                title="Pause / Settings (Esc)"
                className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl border border-white/15 bg-slate-950/80 text-white hover:bg-slate-900 transition-colors cursor-pointer shrink-0"
              >
                <Pause className="h-5 w-5 text-amber-300" aria-hidden="true" />
              </button>
            )}
          </div>
        </header>
      )}

      {/* Event Banner (Speed Up / Lecturer Alert) */}
      {hud.phase === 'playing' && hud.eventBanner && (
        <div className="pointer-events-none fixed top-24 left-1/2 z-20 -translate-x-1/2">
          <div className="rounded-xl border border-amber-400/40 bg-slate-950/90 px-5 py-2 text-center shadow-xl">
            <span className="font-display text-sm sm:text-base font-extrabold tracking-wide text-amber-300 whitespace-nowrap">
              {hud.eventBanner}
            </span>
          </div>
        </div>
      )}

      {/* Floating Pickup Toast */}
      {hud.phase === 'playing' && activeToast && (
        <div
          key={activeToast.id}
          className={`pointer-events-none fixed top-1/3 left-1/2 z-20 animate-float-pop font-display text-xl sm:text-2xl font-extrabold drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] whitespace-nowrap ${toastColorClass}`}
        >
          {activeToast.text}
        </div>
      )}

      {/* Active Power-Up Timer Bars (Speed Boost, Coin Magnet & Time Freeze can run together) */}
      {hud.phase === 'playing' && hud.activePowerUps.length > 0 && (
        <div className="pointer-events-none fixed top-5 left-1/2 z-20 -translate-x-1/2 w-[210px] sm:w-[244px] space-y-2">
          {hud.activePowerUps.map((pu) => {
            const isSpeed = pu.kind === 'speed';
            const isFreeze = pu.kind === 'freeze';
            const isSlowed = isSpeed && (pu.charges ?? 2) <= 1;
            return (
              <div
                key={pu.kind}
                className={`rounded-xl border bg-slate-950/90 px-3.5 py-2 shadow-xl ${
                  isSpeed
                    ? isSlowed
                      ? 'border-amber-400/70'
                      : 'border-cyan-400/55'
                    : isFreeze
                      ? 'border-sky-400/70'
                      : 'border-rose-400/55'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
                  <span
                    className={`inline-flex items-center gap-1.5 ${
                      isSpeed
                        ? isSlowed
                          ? 'text-amber-300'
                          : 'text-cyan-300'
                        : isFreeze
                          ? 'text-sky-300'
                          : 'text-rose-300'
                    }`}
                  >
                    {isSpeed ? (
                      <Zap className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    ) : isFreeze ? (
                      <Snowflake className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Magnet className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {isSpeed
                      ? isSlowed
                        ? 'BOOST SLOWED'
                        : 'SPEED BOOST'
                      : isFreeze
                        ? 'TIME FREEZE'
                        : 'COIN MAGNET'}
                  </span>
                  <span className="font-score text-white tabular-nums">{pu.remaining.toFixed(1)}s</span>
                </div>

                {isSpeed && pu.maxCharges && (
                  <div className="mt-1.5 flex items-center gap-1.5" aria-label={`${pu.charges} of ${pu.maxCharges} energy charges left`}>
                    {Array.from({ length: pu.maxCharges }).map((_, idx) => {
                      const filled = idx < (pu.charges ?? 0);
                      return (
                        <span
                          key={idx}
                          className={`h-1.5 flex-1 rounded-full ${
                            filled
                              ? isSlowed
                                ? 'bg-amber-400'
                                : 'bg-cyan-300'
                              : 'bg-slate-800'
                          }`}
                        />
                      );
                    })}
                  </div>
                )}

                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-[width] duration-75 ${
                      isSpeed
                        ? isSlowed
                          ? 'bg-gradient-to-r from-amber-500 to-yellow-300'
                          : 'bg-gradient-to-r from-cyan-400 to-lime-300'
                        : isFreeze
                          ? 'bg-gradient-to-r from-sky-500 to-cyan-200'
                          : 'bg-gradient-to-r from-rose-500 to-amber-300'
                    }`}
                    style={{
                      width: `${Math.max(0, Math.min(100, (pu.remaining / pu.duration) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Held Power-Up Stacks (one card per power-up type; identical ones show ×N count) */}
      {hud.phase === 'playing' && hud.heldPowerUps.length > 0 && !hud.paused && (() => {
        const grouped: { kind: PowerUpKind; count: number }[] = [];
        for (const kind of hud.heldPowerUps) {
          const existing = grouped.find((g) => g.kind === kind);
          if (existing) existing.count += 1;
          else grouped.push({ kind, count: 1 });
        }
        return (
          <div className="fixed bottom-14 right-4 sm:right-6 z-20 flex flex-col items-end gap-2">
            {grouped.map(({ kind, count }, idx) => {
              const label =
                kind === 'speed'
                  ? 'Speed Boost'
                  : kind === 'freeze'
                    ? 'Time Freeze'
                    : 'Coin Magnet';
              const borderClass =
                kind === 'speed'
                  ? 'border-cyan-400/80'
                  : kind === 'freeze'
                    ? 'border-sky-400/80'
                    : 'border-rose-400/80';
              const iconBgClass =
                kind === 'speed'
                  ? 'bg-cyan-500/20 text-cyan-300'
                  : kind === 'freeze'
                    ? 'bg-sky-500/20 text-sky-300'
                    : 'bg-rose-500/20 text-rose-300';
              const subTextClass =
                kind === 'speed'
                  ? 'text-cyan-300'
                  : kind === 'freeze'
                    ? 'text-sky-300'
                    : 'text-amber-300';
              return (
                <button
                  key={kind}
                  type="button"
                  onClick={() => handleActivatePowerUpByKind(kind)}
                  aria-label={`Activate ${label}${count > 1 ? ` (${count} stacked)` : ''} (or double-tap screen)`}
                  className={`flex items-center gap-2.5 rounded-2xl border bg-slate-950/92 px-3.5 py-2.5 text-left shadow-2xl active:scale-95 transition-transform cursor-pointer ${
                    idx === 0 ? 'animate-pulse' : 'opacity-95'
                  } ${borderClass}`}
                >
                  <span className={`relative flex h-9 w-9 items-center justify-center rounded-xl shrink-0 ${iconBgClass}`}>
                    {kind === 'speed' ? (
                      <Zap className="h-5 w-5 fill-cyan-300" aria-hidden="true" />
                    ) : kind === 'freeze' ? (
                      <Snowflake className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <Magnet className="h-5 w-5" aria-hidden="true" />
                    )}
                  </span>
                  <span className="flex flex-col leading-tight">
                    <span className="flex items-center gap-1.5 font-display text-xs sm:text-sm font-extrabold text-white whitespace-nowrap">
                      <span>{label}</span>
                      {count > 1 && (
                        <span className="rounded-md bg-white/15 px-1.5 py-0.5 font-score text-[11px] font-bold text-amber-300">
                          ×{count}
                        </span>
                      )}
                    </span>
                    <span className={`text-[10px] font-bold tracking-wide whitespace-nowrap ${subTextClass}`}>
                      {idx === 0 ? 'Double-tap · E' : 'Tap to use'}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        );
      })()}

      {/* Subtle Bottom Controls Hint during Play */}
      {hud.phase === 'playing' && (
        <div className="pointer-events-none fixed bottom-4 left-1/2 z-10 -translate-x-1/2">
          <div className="rounded-lg bg-slate-950/70 px-3.5 py-1.5 text-[11px] sm:text-xs font-medium text-slate-200 whitespace-nowrap">
            <span className="sm:hidden">Swipe to Steer · Double-Tap Power-Up</span>
            <span className="hidden sm:inline">
              Swipe or Arrow Keys to Steer · Space / Up to Jump · Down to Slide · Double-Tap Power-Up
            </span>
          </div>
        </div>
      )}

      {/* START SCREEN & LIVE SKIN WARDROBE */}
      {isAuthenticated && hud.phase === 'start' && (
        <main
          className={`fixed inset-0 z-30 flex flex-col items-center justify-between p-5 sm:p-8 ${
            skinsOpen
              ? 'bg-gradient-to-b from-slate-950/60 via-transparent to-slate-950/90 pointer-events-none'
              : 'bg-gradient-to-b from-slate-950/70 via-slate-950/25 to-slate-950/85'
          }`}
        >
          {/* Top Utility Bar (clean 2-row wrap on narrow phones so coins never hide/overlap) */}
          <div className="pointer-events-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-2 sm:flex-nowrap sm:gap-3">
            {/* Left: Banked Coins + Player Identity */}
            <div className="flex items-center gap-2 shrink-0 min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2 rounded-xl border border-white/15 bg-slate-950/85 px-3 py-2 sm:px-3.5 shadow-lg shrink-0">
                <Coins className="h-5 w-5 text-amber-400 shrink-0" aria-hidden="true" />
                <span className="font-score text-base sm:text-lg font-bold text-amber-300 tabular-nums whitespace-nowrap">
                  {hud.bankedCoins.toLocaleString()}
                </span>
                <span className="hidden sm:inline text-xs font-medium text-slate-400 whitespace-nowrap">
                  Coins
                </span>
              </div>

              <div className="hidden md:flex items-center gap-2 rounded-xl border border-white/15 bg-slate-950/85 px-3 py-1.5 shadow-lg min-w-0">
                {user?.photoURL && !avatarFailed ? (
                  <img
                    src={user.photoURL}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                    className="h-7 w-7 rounded-lg object-cover shrink-0"
                  />
                ) : (
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 text-[11px] font-bold text-white shrink-0">
                    {initials || 'SR'}
                  </div>
                )}
                <span className="max-w-[140px] truncate text-xs font-semibold text-slate-100">
                  {displayName}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-1.5 sm:flex-nowrap sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setLeaderboardOpen(true)}
                aria-label="Global leaderboard"
                title="Global leaderboard"
                className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl border border-white/15 bg-slate-950/85 text-amber-300 hover:bg-slate-900 transition-colors cursor-pointer shrink-0"
              >
                <Trophy className="h-4.5 w-4.5 sm:h-5 sm:w-5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setMissionsState(loadDailyMissions());
                  setMissionsOpen(true);
                }}
                aria-label="Daily missions"
                title="Daily missions"
                className="relative flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl border border-white/15 bg-slate-950/85 text-emerald-300 hover:bg-slate-900 transition-colors cursor-pointer shrink-0"
              >
                <ListChecks className="h-4.5 w-4.5 sm:h-5 sm:w-5" aria-hidden="true" />
                {unclaimedMissionsCount > 0 && (
                  <span
                    aria-label={`${unclaimedMissionsCount} mission reward ready`}
                    className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-[10px] font-extrabold text-slate-950"
                  >
                    {unclaimedMissionsCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => openSkins(!skinsOpen)}
                className={`inline-flex h-10 sm:h-11 items-center gap-2 rounded-xl border px-3 sm:px-4 text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  skinsOpen
                    ? 'border-emerald-400/60 bg-emerald-500 text-slate-950'
                    : 'border-white/15 bg-slate-950/85 text-white hover:bg-slate-900'
                }`}
              >
                <Users className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">{skinsOpen ? 'Close' : 'Locker'}</span>
              </button>

              {isGuest ? (
                <button
                  type="button"
                  onClick={handleRequestSignIn}
                  aria-label="Sign in with Google"
                  title="Sign in with Google"
                  className="inline-flex h-10 sm:h-11 items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-2.5 sm:px-3 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Sign in</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSignOut}
                  aria-label="Sign out"
                  title="Sign out"
                  className="inline-flex h-10 sm:h-11 items-center gap-1.5 rounded-xl border border-white/15 bg-slate-950/85 px-2.5 sm:px-3 text-xs font-semibold text-slate-200 hover:bg-slate-900 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Sign out</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                aria-label="Open audio settings"
                title="Audio settings"
                className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl border border-white/15 bg-slate-950/85 text-white hover:bg-slate-900 transition-colors cursor-pointer shrink-0"
              >
                <Settings className="h-4.5 w-4.5 sm:h-5 sm:w-5 text-slate-200" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={toggleMute}
                aria-label={audioSettings.muted ? 'Unmute audio' : 'Mute audio'}
                className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl border border-white/15 bg-slate-950/85 text-white hover:bg-slate-900 transition-colors cursor-pointer shrink-0"
              >
                {audioSettings.muted ? (
                  <VolumeX className="h-4.5 w-4.5 sm:h-5 sm:w-5 text-slate-400" />
                ) : (
                  <Volume2 className="h-4.5 w-4.5 sm:h-5 sm:w-5 text-emerald-400" />
                )}
              </button>
            </div>
          </div>

          {/* Center Title Logo & Action (hidden while previewing 3D skins) */}
          {!skinsOpen ? (
            <div className="flex flex-col items-center text-center max-w-xl my-auto">
              {/* Ghana Tricolour Accent Bar */}
              <div className="mb-4 flex h-1.5 w-28 overflow-hidden rounded-sm">
                <span className="flex-1 bg-red-600" />
                <span className="flex-1 bg-amber-400" />
                <span className="flex-1 bg-emerald-600" />
              </div>

              <h1 className="font-display text-5xl sm:text-7xl font-extrabold tracking-tight text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)] leading-[0.95]">
                CAMPUS
                <span className="block text-emerald-400">RUNNER</span>
              </h1>

              <p className="mt-4 max-w-md text-sm sm:text-base font-medium text-slate-100 drop-shadow">
                Sprint down the campus avenue. Dodge Trotros, leap potholes, slide under barriers, and outrun the angry lecturer.
              </p>

              {hud.bestScore > 0 && (
                <div className="mt-3 font-score text-sm font-semibold text-amber-300">
                  BEST SCORE · {hud.bestScore.toLocaleString()}
                </div>
              )}

              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handlePlay}
                  className="inline-flex items-center justify-center gap-3 rounded-2xl bg-emerald-500 px-10 py-4 font-display text-xl font-extrabold tracking-wide text-slate-950 shadow-[0_12px_32px_rgba(16,185,129,0.45)] hover:bg-emerald-400 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                >
                  <Play className="h-6 w-6 fill-slate-950" aria-hidden="true" />
                  PLAY
                </button>

                <button
                  type="button"
                  onClick={() => openSkins(true, 'character')}
                  className="inline-flex items-center justify-center gap-2.5 rounded-2xl border border-white/20 bg-slate-950/85 px-6 py-4 font-display text-lg font-bold text-white hover:bg-slate-900 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                >
                  <Users className="h-5 w-5 text-amber-300" aria-hidden="true" />
                  CHARACTERS
                </button>
              </div>
            </div>
          ) : (
            <div className="my-auto" />
          )}

          {/* Bottom Area: Guide OR Interactive Skins Locker */}
          {!skinsOpen ? (
            <div className="w-full max-w-3xl rounded-2xl border border-white/15 bg-slate-950/85 px-5 py-3.5 text-xs sm:text-sm text-slate-200">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div>
                  <div className="font-bold text-amber-300">Gold Coins</div>
                  <div className="text-slate-300">Unlock rare runners</div>
                </div>
                <div>
                  <div className="font-bold text-cyan-300">Energy & Magnet</div>
                  <div className="text-slate-300">Boost shield & pull coins</div>
                </div>
                <div>
                  <div className="font-bold text-sky-300">Time Freeze</div>
                  <div className="text-slate-300">Slows fast levels down</div>
                </div>
                <div>
                  <div className="inline-flex items-center gap-1 font-bold text-emerald-300">
                    <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                    Mystery Gift
                  </div>
                  <div className="text-slate-300">Jackpot coins & surprises</div>
                </div>
              </div>
            </div>
          ) : (
            <section
              aria-label="Characters and Outfits Locker"
              className="pointer-events-auto w-full max-w-4xl rounded-2xl border border-white/15 bg-slate-950/95 p-4 sm:p-5 shadow-2xl"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <div>
                    <h2 className="font-display text-lg sm:text-xl font-extrabold text-white">
                      {lockerTab === 'character'
                        ? 'Campus Runners'
                        : lockerTab === 'outfit'
                          ? 'Aizer Outfits'
                          : 'Power-Up Upgrades'}
                    </h2>
                    <p className="text-xs text-slate-400">
                      {lockerTab === 'character'
                        ? 'Unlock and run as your favorite character'
                        : lockerTab === 'outfit'
                          ? 'Unlock outfits for Aizer using your collected coins'
                          : 'Spend coins to extend Energy Drink, Coin Magnet, and Time Freeze'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Tab Switcher */}
                  <div className="inline-flex rounded-xl border border-white/15 bg-slate-900/90 p-1">
                    <button
                      type="button"
                      onClick={() => setLockerTab('character')}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        lockerTab === 'character'
                          ? 'bg-emerald-500 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      Characters
                    </button>
                    <button
                      type="button"
                      onClick={() => setLockerTab('outfit')}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        lockerTab === 'outfit'
                          ? 'bg-emerald-500 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      <Shirt className="h-3.5 w-3.5" aria-hidden="true" />
                      Outfits
                    </button>
                    <button
                      type="button"
                      onClick={() => setLockerTab('upgrades')}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        lockerTab === 'upgrades'
                          ? 'bg-emerald-500 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                      Upgrades
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handlePlay}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 font-display text-sm font-extrabold text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Play className="h-4 w-4 fill-slate-950" aria-hidden="true" />
                    Play Now
                  </button>
                  <button
                    type="button"
                    onClick={() => openSkins(false)}
                    aria-label="Close characters locker"
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-slate-900 text-slate-300 hover:text-white cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {lockerTab === 'upgrades' ? (
                <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-3 gap-3 max-h-[38vh] overflow-y-auto pr-0.5">
                  {([
                    {
                      kind: 'speed' as UpgradeKind,
                      title: 'Energy Drink',
                      desc: 'Turbo speed, bonus score & 2-hit shield',
                      accent: 'text-cyan-300',
                      bar: 'bg-cyan-400',
                      icon: <Zap className="h-5 w-5 text-cyan-300 fill-cyan-300" aria-hidden="true" />,
                    },
                    {
                      kind: 'magnet' as UpgradeKind,
                      title: 'Coin Magnet',
                      desc: 'Pulls gold coins smoothly from every lane',
                      accent: 'text-rose-300',
                      bar: 'bg-rose-400',
                      icon: <Magnet className="h-5 w-5 text-rose-300" aria-hidden="true" />,
                    },
                    {
                      kind: 'freeze' as UpgradeKind,
                      title: 'Time Freeze',
                      desc: 'Slows the road & Trotros on fast levels',
                      accent: 'text-sky-300',
                      bar: 'bg-sky-400',
                      icon: <Snowflake className="h-5 w-5 text-sky-300" aria-hidden="true" />,
                    },
                  ]).map((item) => {
                    const level = upgradesState[item.kind];
                    const isMax = level >= MAX_UPGRADE_LEVEL;
                    const cost = getUpgradeCost(level);
                    const curDur = getPowerUpDuration(item.kind, level);
                    const nextDur = isMax ? curDur : getPowerUpDuration(item.kind, level + 1);
                    const canAfford = cost !== null && hud.bankedCoins >= cost;

                    return (
                      <div
                        key={item.kind}
                        className="flex flex-col justify-between rounded-xl border border-white/10 bg-slate-900/90 p-4"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 shrink-0">
                                {item.icon}
                              </span>
                              <div>
                                <div className="font-display text-sm font-bold text-white leading-tight">
                                  {item.title}
                                </div>
                                <div className="text-[11px] text-slate-400 leading-snug mt-0.5">
                                  {item.desc}
                                </div>
                              </div>
                            </div>
                            <span className={`font-score text-xs font-bold shrink-0 ${item.accent}`}>
                              LV {level}/{MAX_UPGRADE_LEVEL}
                            </span>
                          </div>

                          {/* Level pips */}
                          <div className="mt-3 flex gap-1.5">
                            {Array.from({ length: MAX_UPGRADE_LEVEL }).map((_, idx) => (
                              <span
                                key={idx}
                                className={`h-2 flex-1 rounded-full ${
                                  idx < level ? item.bar : 'bg-slate-800'
                                }`}
                              />
                            ))}
                          </div>

                          <div className="mt-2.5 font-score text-xs text-slate-300">
                            {isMax
                              ? `Max Duration · ${curDur.toFixed(1)}s`
                              : `${curDur.toFixed(1)}s → ${nextDur.toFixed(1)}s`}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={isMax || !canAfford}
                          onClick={() => handleUpgradePowerUp(item.kind)}
                          className={`mt-3 w-full inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
                            isMax
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 cursor-default'
                              : canAfford
                                ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                                : 'bg-slate-800/60 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {isMax ? (
                            <>
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              Maxed Out
                            </>
                          ) : (
                            <>
                              <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                              Upgrade · {cost}
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div
                  className={`mt-3.5 grid gap-2.5 max-h-[38vh] overflow-y-auto pr-0.5 ${
                    lockerTab === 'character'
                      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5'
                      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
                  }`}
                >
                  {CHARACTER_SKINS.filter((s) => s.category === lockerTab).map((skin) => {
                    const isUnlocked = hud.unlockedSkins.includes(skin.id);
                    const isEquipped = hud.selectedSkin === skin.id;
                    const canAfford = hud.bankedCoins >= skin.cost;
                    const rarityClass =
                      skin.rarity === 'Legendary'
                        ? 'text-amber-300'
                        : skin.rarity === 'Epic'
                          ? 'text-violet-300'
                          : skin.rarity === 'Rare'
                            ? 'text-sky-300'
                            : 'text-slate-400';

                    return (
                      <div
                        key={skin.id}
                        className={`flex flex-col justify-between rounded-xl border p-3 transition-colors ${
                          isEquipped
                            ? 'border-emerald-400 bg-emerald-950/40'
                            : skin.rarity === 'Legendary'
                              ? 'border-amber-400/40 bg-slate-900/95'
                              : 'border-white/10 bg-slate-900/90'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex h-7 w-7 shrink-0 overflow-hidden rounded-lg border border-white/20">
                              <span
                                className="flex-1"
                                style={{ backgroundColor: skin.swatchPrimary }}
                              />
                              <span
                                className="flex-1"
                                style={{ backgroundColor: skin.swatchSecondary }}
                              />
                            </div>
                            {isEquipped ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300">
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                Equipped
                              </span>
                            ) : !isUnlocked ? (
                              <span className="inline-flex items-center gap-1 font-score text-xs font-bold text-amber-300 tabular-nums">
                                <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                                {skin.cost.toLocaleString()}
                              </span>
                            ) : (
                              <span className="text-[11px] font-semibold text-slate-400">
                                Unlocked
                              </span>
                            )}
                          </div>

                          <div className="mt-2 flex items-center justify-between gap-1.5">
                            <span className="font-display text-sm font-bold text-white leading-tight truncate">
                              {skin.name}
                            </span>
                            <span className={`text-[10px] font-bold uppercase tracking-wide shrink-0 ${rarityClass}`}>
                              {skin.badge ?? skin.rarity}
                            </span>
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-400 leading-snug">
                            {skin.subtitle}
                          </div>
                          <div className={`mt-1 text-[11px] font-semibold ${skin.scoreMultiplier > 1 ? 'text-emerald-300' : 'text-slate-500'}`}>
                            {skin.perkLabel}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={!isUnlocked && !canAfford}
                          onClick={() => handleSkinAction(skin.id)}
                          className={`mt-3 w-full inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                            isEquipped
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 cursor-default'
                              : isUnlocked
                                ? 'bg-slate-800 text-white hover:bg-slate-700 cursor-pointer'
                                : canAfford
                                  ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                                  : 'bg-slate-800/60 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {isEquipped ? (
                            'Selected'
                          ) : isUnlocked ? (
                            'Select'
                          ) : (
                            <>
                              <Lock className="h-3 w-3" aria-hidden="true" />
                              Unlock · {skin.cost.toLocaleString()}
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </main>
      )}

      {/* GAME OVER SCREEN */}
      {isAuthenticated && hud.phase === 'gameover' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/80 p-5">
          <div className="w-full max-w-md rounded-2xl border border-rose-500/35 bg-slate-950/95 p-7 sm:p-8 text-center shadow-2xl">
            <div className="text-xs font-bold tracking-widest text-rose-400">
              BUSTED ON CAMPUS
            </div>
            <h2 className="mt-1.5 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              LECTURER CATCH YOU!
            </h2>

            <div className="mt-6 grid grid-cols-2 gap-4 border-y border-white/10 py-5">
              <div>
                <div className="text-xs font-medium text-slate-400">Final Score</div>
                <div className="mt-1 font-score text-2xl font-bold text-white">
                  {hud.score.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-slate-400">Run Coins</div>
                <div className="mt-1 font-score text-2xl font-bold text-amber-300">
                  +{hud.coins}
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-slate-400">Time Survived</div>
                <div className="mt-1 font-score text-lg font-semibold text-slate-200">
                  {formatTime(hud.elapsedSeconds)}
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-slate-400">Total Coin Bank</div>
                <div className="mt-1 font-score text-lg font-semibold text-amber-300">
                  {hud.bankedCoins.toLocaleString()}
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleHome}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-slate-900 px-3 py-3.5 font-display text-sm font-bold text-white hover:bg-slate-800 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
              >
                <Home className="h-4 w-4" aria-hidden="true" />
                HOME
              </button>
              <button
                type="button"
                onClick={handleOpenSkinsFromGameOver}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-400/35 bg-slate-900 px-3 py-3.5 font-display text-sm font-bold text-amber-300 hover:bg-slate-800 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
              >
                <Users className="h-4 w-4" aria-hidden="true" />
                CHARS
              </button>
              <button
                type="button"
                onClick={handlePlay}
                className="flex-[1.3] inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-3.5 font-display text-sm font-extrabold text-slate-950 hover:bg-emerald-400 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                RETRY
              </button>
            </div>

            {lastRunSummary && (
              <button
                type="button"
                onClick={() => setScoreCardOpen(true)}
                className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-400/35 bg-cyan-500/10 px-4 py-2.5 font-display text-xs font-extrabold text-cyan-200 hover:bg-cyan-500/20 transition-colors cursor-pointer"
              >
                <Share2 className="h-4 w-4" aria-hidden="true" />
                Share Score Card
              </button>
            )}
          </div>
        </div>
      )}
      {/* PAUSE & AUDIO SETTINGS MODAL */}
      {isAuthenticated && (settingsOpen || (hud.phase === 'playing' && hud.paused)) && (
        <AudioSettingsModal
          mode={hud.phase === 'playing' && hud.paused ? 'pause' : 'settings'}
          audio={audioSettings}
          onSfxChange={handleSfxVolumeChange}
          onSfxRelease={handleSfxVolumeRelease}
          onMusicChange={handleMusicVolumeChange}
          onToggleMute={toggleMute}
          onClose={handleCloseAudioModal}
          onRestart={hud.phase === 'playing' && hud.paused ? handlePlay : undefined}
          onHome={hud.phase === 'playing' && hud.paused ? handleHome : undefined}
        />
      )}

      {/* GLOBAL LEADERBOARD MODAL */}
      {isAuthenticated && leaderboardOpen && (
        <LeaderboardModal
          currentUid={user?.uid ?? null}
          isGuest={isGuest}
          onSignInPrompt={handleRequestSignIn}
          onClose={() => setLeaderboardOpen(false)}
        />
      )}

      {/* DAILY MISSIONS MODAL */}
      {isAuthenticated && missionsOpen && (
        <MissionsModal
          state={missionsState}
          onClaim={handleClaimMission}
          onClose={() => setMissionsOpen(false)}
        />
      )}

      {/* SHAREABLE SCORE CARD MODAL */}
      {isAuthenticated && scoreCardOpen && lastRunSummary && (
        <ScoreCardModal
          summary={lastRunSummary}
          playerName={displayName}
          onClose={() => setScoreCardOpen(false)}
        />
      )}
    </div>
  );
}
