import { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CloudRain,
  Coins,
  Crown,
  Eye,
  Flag,
  Flame,
  Gift,
  Heart,
  Home,
  ListChecks,
  Lock,
  LogIn,
  LogOut,
  Magnet,
  Moon,
  Music,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Settings,
  Share2,
  Shield,
  Shirt,
  SkipForward,
  Snowflake,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { AudioSettingsModal } from './components/AudioSettingsModal';
import { GameGuideModal } from './components/GameGuideModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LeaderboardModal } from './components/LeaderboardModal';
import { LoginPage } from './components/LoginPage';
import { LoginStreakModal } from './components/LoginStreakModal';
import { MissionsModal } from './components/MissionsModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RaceLobbyModal } from './components/RaceLobbyModal';
import { ScoreCardModal } from './components/ScoreCardModal';
import { TrophyRoomModal } from './components/TrophyRoomModal';
import { auth } from './firebase';
import { recordSchoolBattlePoints } from './game/campusBattle';
import {
  AudioSettings,
  MusicTrackId,
  NowPlayingState,
  soundEngine,
} from './game/audio';
import {
  CampusRunnerEngine,
  HudSnapshot,
  PowerUpKind,
  RunFinishedSummary,
} from './game/CampusRunnerEngine';
import { RaceAuthRequiredError, RaceClient, type RaceTransport } from './game/raceClient';
import {
  type AiDifficulty,
  type AiRivalState,
  buildAiRaceRoomSnapshot,
  createAiRivals,
  getTargetDistanceForMode,
  PLAYER_OVERTAKE_LINES,
  type RaceModeKind,
  RIVAL_OVERTAKE_LINES,
  RIVAL_POWERUP_LINES,
  stepAiRivals,
} from './game/aiRivals';
import {
  type CosmeticsSaveState,
  HOVERBOARD_STYLES,
  type HoverboardStyleId,
  loadCosmeticsState,
  PRE_RUN_BOOSTS,
  type PreRunBoostId,
  saveCosmeticsState,
  TRAIL_STYLES,
  type TrailStyleId,
  unlockBossRewardsInCosmetics,
} from './game/cosmetics';
import type { PublicRaceRoomSummary, RaceRoomSnapshot } from './game/raceTypes';
import {
  LeaderboardEntry,
  publishLeaderboardScore,
  subscribeGlobalLeader,
} from './game/leaderboard';
import {
  loadOrCreatePlayerProfile,
  saveLoginStreakClaimToCloud,
  saveRunFinishedToCloud,
  saveSkinStateToCloud,
  saveStreakPowerUpStashToCloud,
} from './game/playerSync';
import {
  claimTodayLoginReward,
  consumeStreakPowerUps,
  getLoginStreakStatus,
  loadLoginStreak,
  LOGIN_STREAK_REWARDS,
  mergeCloudLoginStreak,
  type LoginStreakRewardDef,
  type LoginStreakState,
} from './game/loginStreak';
import {
  AchievementsState,
  applyRunToAchievements,
  claimAchievementReward,
  countClaimableAchievements,
  loadAchievements,
  recordRaceWinAchievement,
} from './game/achievements';
import {
  ALL_CLEAR_BONUS_COINS,
  applyRunToDailyMissions,
  countReadyMissionRewards,
  DailyMissionsState,
  getPowerUpDuration,
  getTodayKey,
  getUpgradeCost,
  loadDailyMissions,
  loadPowerUpUpgrades,
  MAX_UPGRADE_LEVEL,
  PowerUpUpgradeState,
  saveDailyMissions,
  savePowerUpUpgrades,
  UpgradeKind,
} from './game/progression';
import {
  CHARACTER_SKINS,
  getCharacterById,
  getOutfitById,
  getOutfitLabel,
  SkinCategory,
  SkinId,
} from './game/skins';

type LockerTab = SkinCategory | 'upgrades' | 'style';

const INITIAL_HUD: HudSnapshot = {
  phase: 'start',
  paused: false,
  score: 0,
  coins: 0,
  bankedCoins: 0,
  selectedSkin: 'default',
  characterId: 'default',
  outfitId: 'none',
  unlockedSkins: ['default'],
  hearts: 3,
  speedLevel: 1,
  elapsedSeconds: 0,
  bestScore: 0,
  currentCampus: null,
  eventBanner: null,
  activeEvent: null,
  bossFlash: null,
  raceTargetDistance: null,
  raceProgressMeters: 0,
  pickupToast: null,
  heldPowerUps: [],
  activePowerUps: [],
  coinCombo: 0,
  maxCombo: 0,
  closeCalls: 0,
  timeOfDayLabel: 'Golden Hour',
  weatherLabel: 'Clear',
  weatherKind: 'clear',
  spectateTargetName: null,
  canSpectate: false,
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
  const previewDragRef = useRef<{ active: boolean; lastX: number }>({
    active: false,
    lastX: 0,
  });

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => soundEngine.getSettings());
  const [nowPlaying, setNowPlaying] = useState<NowPlayingState>({
    trackId: soundEngine.getSettings().trackId,
    title: 'Love Groove',
    mode: 'menu',
    lyric: '',
    active: false,
    unlocked: false,
  });
  const [globalLeader, setGlobalLeader] = useState<LeaderboardEntry | null>(null);
  const globalLeaderRef = useRef<LeaderboardEntry | null>(null);
  const [isNewGlobalLeader, setIsNewGlobalLeader] = useState(false);
  const lastCountdownRef = useRef<number | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [skinsOpen, setSkinsOpen] = useState(false);
  const [lockerTab, setLockerTab] = useState<LockerTab>('character');
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [trophiesOpen, setTrophiesOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [streakOpen, setStreakOpen] = useState(false);
  const [loginStreakState, setLoginStreakState] = useState<LoginStreakState>(() => loadLoginStreak());
  const [lastStreakReward, setLastStreakReward] = useState<LoginStreakRewardDef | null>(null);
  const [scoreCardOpen, setScoreCardOpen] = useState(false);
  const [lastRunSummary, setLastRunSummary] = useState<RunFinishedSummary | null>(null);
  const [missionsState, setMissionsState] = useState<DailyMissionsState>(() => loadDailyMissions());
  const [achievementsState, setAchievementsState] = useState<AchievementsState>(() =>
    loadAchievements(),
  );
  const [newTrophyNames, setNewTrophyNames] = useState<string[]>([]);
  const [upgradesState, setUpgradesState] = useState<PowerUpUpgradeState>(() => loadPowerUpUpgrades());
  const [cosmeticsState, setCosmeticsState] = useState<CosmeticsSaveState>(() => loadCosmeticsState());
  const [bossFlash, setBossFlash] = useState<{ id: number; color: 'red' | 'gold' | 'cyan' } | null>(null);
  const [rivalChatter, setRivalChatter] = useState<{ id: number; name: string; line: string } | null>(null);
  const [closeRaceInfo, setCloseRaceInfo] = useState<{ name: string; gapMeters: number } | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [activeToast, setActiveToast] = useState<HudSnapshot['pickupToast']>(null);

  // Multiplayer Race State
  const raceClientRef = useRef<RaceClient | null>(null);
  const raceRoomRef = useRef<RaceRoomSnapshot | null>(null);
  const racePlayerIdRef = useRef<string | null>(null);
  const prevRaceStatusRef = useRef<RaceRoomSnapshot['status'] | null>(null);
  const [raceOpen, setRaceOpen] = useState(false);
  const [raceJoinCode] = useState(() => {
    try {
      const code = new URLSearchParams(window.location.search).get('race') ?? '';
      return code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    } catch {
      return '';
    }
  });
  const [raceRoom, setRaceRoom] = useState<RaceRoomSnapshot | null>(null);
  const [publicRooms, setPublicRooms] = useState<PublicRaceRoomSummary[]>([]);
  const [racePlayerId, setRacePlayerId] = useState<string | null>(null);
  const [raceConnecting, setRaceConnecting] = useState(false);
  const [raceError, setRaceError] = useState<string | null>(null);
  const [raceNeedsAuth, setRaceNeedsAuth] = useState(false);
  const [raceTransport, setRaceTransport] = useState<RaceTransport | null>(null);
  const [raceCountdownSec, setRaceCountdownSec] = useState<number | null>(null);
  const [raceLiveMap, setRaceLiveMap] = useState<
    Record<string, { score: number; distance: number; hearts: number; alive: boolean }>
  >({});
  const raceLiveBufferRef = useRef<
    Record<string, { score: number; distance: number; hearts: number; alive: boolean }>
  >({});
  const raceLiveFlushTimeRef = useRef(0);
  const closeRaceRef = useRef<{ name: string; gapMeters: number } | null>(null);

  const flushRaceLiveEntry = (
    id: string,
    entry: { score: number; distance: number; hearts: number; alive: boolean },
    force = false,
  ) => {
    raceLiveBufferRef.current[id] = entry;
    const now = performance.now();
    if (force || now - raceLiveFlushTimeRef.current >= 180) {
      raceLiveFlushTimeRef.current = now;
      setRaceLiveMap({ ...raceLiveBufferRef.current });
    }
  };

  // AI Quick Run Practice Race refs
  const isAiRaceRef = useRef(false);
  const aiRivalsRef = useRef<AiRivalState[]>([]);
  const aiIntervalRef = useRef<number | null>(null);
  const aiStartTimeoutRef = useRef<number | null>(null);
  const aiBotCountRef = useRef(3);
  const aiDifficultyRef = useRef<AiDifficulty>('pro');
  const aiRaceModeRef = useRef<RaceModeKind>('sprint_1200');
  const aiChatterCooldownRef = useRef(0);
  const aiChatterIdRef = useRef(0);
  const aiLastLeaderRef = useRef<string | null>(null);
  const aiPowerUpSeqSeenRef = useRef<Record<string, number>>({});
  const aiSeedRef = useRef(1);
  const aiStartedAtRef = useRef(0);
  const aiPlayerStatsRef = useRef({
    alive: true,
    hearts: 3,
    score: 0,
    coins: 0,
    distance: 0,
    eliminatedAt: null as number | null,
  });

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
        if (snapshot.bossFlash) {
          setBossFlash(snapshot.bossFlash);
          window.setTimeout(() => {
            setBossFlash((prev) => (prev?.id === snapshot.bossFlash?.id ? null : prev));
          }, 320);
        }
      },
      () => setContextLost(true),
      () => setContextLost(false),
    );
    engine.setAuthLocked(true);
    engine.setSyncCallbacks({
      onBossKo: () => {
        // Unlock exclusive Boss KO outfit, hoverboard & blaze trail automatically!
        engine.unlockSkinFree('boss_hunter');
        const unlockedCos = unlockBossRewardsInCosmetics();
        setCosmeticsState(unlockedCos);
      },
      onRunFinished: (summary) => {
        setLastRunSummary(summary);
        recordSchoolBattlePoints(summary.score);
        const { state } = applyRunToDailyMissions({
          runCoins: summary.runCoins,
          score: summary.score,
          powerUpsUsed: summary.powerUpsUsed,
          elapsedSeconds: summary.elapsedSeconds,
          maxCombo: summary.maxCombo,
          trotrosDodged: summary.trotrosDodged,
          giftsOpened: summary.giftsOpened,
        });
        setMissionsState(state);

        const achResult = applyRunToAchievements({
          score: summary.score,
          runCoins: summary.runCoins,
          powerUpsUsed: summary.powerUpsUsed,
          elapsedSeconds: summary.elapsedSeconds,
          maxCombo: summary.maxCombo,
          trotrosDodged: summary.trotrosDodged,
          obstaclesDodged: summary.obstaclesDodged,
          giftsOpened: summary.giftsOpened,
          bossesDefeated: summary.bossesDefeated,
          flawlessBossKos: summary.flawlessBossKos,
        });
        setAchievementsState(achResult.state);
        setNewTrophyNames(achResult.newlyUnlocked.map((t) => t.title));
        if (achResult.newlyUnlocked.length > 0) {
          soundEngine.playUnlock();
        }

        const activeUser = userRef.current;
        if (!activeUser) return;

        // Celebrate overtaking the #1 Global Leader!
        const currentLeader = globalLeaderRef.current;
        if (
          summary.bestScore > 0 &&
          (!currentLeader || summary.bestScore > currentLeader.bestScore) &&
          (!currentLeader || currentLeader.uid !== activeUser.uid)
        ) {
          setIsNewGlobalLeader(true);
          soundEngine.playNewLeaderFanfare();
        } else {
          setIsNewGlobalLeader(false);
        }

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
      raceClientRef.current?.disconnect();
      raceClientRef.current = null;
    };
  }, []);

  // Initialize WebSocket RaceClient once
  useEffect(() => {
    const client = new RaceClient({
      onWelcome: (pid) => {
        racePlayerIdRef.current = pid;
        setRacePlayerId(pid);
      },
      onRoomState: (room) => {
        const prevStatus = prevRaceStatusRef.current;
        prevRaceStatusRef.current = room.status;
        raceRoomRef.current = room;
        setRaceRoom(room);
        setRaceError(null);
        setRaceConnecting(false);

        const myId = racePlayerIdRef.current ?? client.playerId;
        const opponents = room.players
          .filter((p) => p.connected && p.id !== myId)
          .map((p) => ({ id: p.id, name: p.name, skin: p.skin }));

        if (room.status === 'countdown') {
          setRaceOpen(false);
          setSettingsOpen(false);
          setSkinsOpen(false);
          engineRef.current?.setSkinPreviewOpen(false);
          engineRef.current?.goHome();
          engineRef.current?.prepareRaceGrid(opponents);
          raceLiveBufferRef.current = {};
          setRaceLiveMap({});
        } else if (room.status === 'racing' && prevStatus !== 'racing') {
          setRaceOpen(false);
          engineRef.current?.startRace(room.seed, opponents, {
            onState: (state) => {
              client.sendRunnerState(state);
              const selfId = racePlayerIdRef.current ?? client.playerId;
              if (selfId) {
                flushRaceLiveEntry(selfId, {
                  score: state.score,
                  distance: state.distance,
                  hearts: state.hearts,
                  alive: state.alive,
                });
              }
            },
            onEliminated: (score, coins, distance) => {
              client.sendEliminated(score, coins, distance);
            },
          });
          const { taken, state: nextStreak } = consumeStreakPowerUps(6);
          if (taken.length > 0) {
            engineRef.current?.grantHeldPowerUps(taken);
            setLoginStreakState(nextStreak);
            const uid = auth.currentUser?.uid;
            if (uid && !isGuestRef.current) {
              void saveStreakPowerUpStashToCloud(uid, nextStreak.powerUpStash).catch((err) => {
                console.error('Streak stash sync skipped:', err);
              });
            }
          }
        } else if (room.status === 'finished' && prevStatus !== 'finished') {
          if (room.winnerId !== null && room.winnerId === myId) {
            const winAch = recordRaceWinAchievement();
            setAchievementsState(winAch.state);
            soundEngine.playNewLeaderFanfare();
          }
        } else if (room.status === 'lobby' && (prevStatus === 'finished' || prevStatus === 'countdown')) {
          engineRef.current?.endRace();
          engineRef.current?.goHome();
          setRaceOpen(true);
          raceLiveBufferRef.current = {};
          setRaceLiveMap({});
        }
      },
      onRunnerUpdate: (runner) => {
        engineRef.current?.updateRemoteRunner(runner);
        flushRaceLiveEntry(runner.id, {
          score: runner.score,
          distance: runner.distance,
          hearts: runner.hearts,
          alive: runner.alive,
        });
      },
      onPublicRooms: (rooms) => {
        setPublicRooms(rooms);
      },
      onError: (msg, needsAuth) => {
        setRaceError(msg);
        setRaceNeedsAuth(Boolean(needsAuth));
        setRaceConnecting(false);
      },
      onTransportChange: (t) => {
        setRaceTransport(t);
      },
    });
    raceClientRef.current = client;

    return () => {
      if (aiIntervalRef.current !== null) {
        window.clearInterval(aiIntervalRef.current);
        aiIntervalRef.current = null;
      }
      if (aiStartTimeoutRef.current !== null) {
        window.clearTimeout(aiStartTimeoutRef.current);
        aiStartTimeoutRef.current = null;
      }
      client.disconnect();
      raceClientRef.current = null;
    };
  }, []);

  // Smooth countdown ticker for synchronized 3-2-1-GO start
  useEffect(() => {
    if (!raceRoom || raceRoom.status !== 'countdown' || !raceRoom.countdownEndsAt) {
      setRaceCountdownSec(null);
      return;
    }
    const updateTick = () => {
      const remMs = (raceRoom.countdownEndsAt ?? 0) - Date.now();
      const nextSec = remMs > 0 ? Math.ceil(remMs / 1000) : 0;
      setRaceCountdownSec(nextSec);
      if (lastCountdownRef.current !== nextSec && nextSec >= 0 && nextSec <= 3) {
        lastCountdownRef.current = nextSec;
        soundEngine.playCountdownTick(nextSec === 0);
      }
    };
    lastCountdownRef.current = null;
    updateTick();
    const id = window.setInterval(updateTick, 100);
    return () => {
      lastCountdownRef.current = null;
      window.clearInterval(id);
    };
  }, [raceRoom]);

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
        setLoginStreakState(mergeCloudLoginStreak(progress));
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
    if (hud.phase !== 'gameover') {
      soundEngine.startMusic(hud.phase === 'playing' ? 'play' : 'menu');
    }
    setAudioSettings(soundEngine.getSettings());
  };

  const handleTrackChange = (trackId: MusicTrackId) => {
    soundEngine.unlock();
    soundEngine.setTrack(trackId);
    if (hud.phase !== 'gameover') {
      soundEngine.startMusic(hud.phase === 'playing' ? 'play' : 'menu');
    }
    setAudioSettings(soundEngine.getSettings());
    soundEngine.playUiClick();
  };

  const handleNextTrack = () => {
    soundEngine.unlock();
    soundEngine.nextTrack();
    if (hud.phase !== 'gameover') {
      soundEngine.startMusic(hud.phase === 'playing' ? 'play' : 'menu');
    }
    setAudioSettings(soundEngine.getSettings());
    soundEngine.playUiClick();
  };

  const handleToggleLyrics = (show: boolean) => {
    soundEngine.setShowLyrics(show);
    setAudioSettings(soundEngine.getSettings());
    soundEngine.playUiClick();
  };

  const handleCustomFileSelect = (file: File) => {
    soundEngine.unlock();
    soundEngine.loadCustomAudio(file);
    if (hud.phase !== 'gameover') {
      soundEngine.startMusic(hud.phase === 'playing' ? 'play' : 'menu');
    } else {
      soundEngine.stopMusic();
    }
    setAudioSettings(soundEngine.getSettings());
  };

  const handleClearCustomAudio = () => {
    soundEngine.clearCustomAudio();
    setAudioSettings(soundEngine.getSettings());
    soundEngine.playUiClick();
  };

  const handleTogglePause = () => {
    soundEngine.playUiClick();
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
    soundEngine.unlock();
    soundEngine.playUiClick();
    setIsNewGlobalLeader(false);
    setNewTrophyNames([]);
    if (raceRoomRef.current) {
      raceClientRef.current?.leaveRoom();
      raceRoomRef.current = null;
      prevRaceStatusRef.current = null;
      setRaceRoom(null);
    }
    setSettingsOpen(false);
    setLeaderboardOpen(false);
    setMissionsOpen(false);
    setTrophiesOpen(false);
    setStreakOpen(false);
    setScoreCardOpen(false);
    setRaceOpen(false);
    openSkins(false);
    engineRef.current?.startGame();
    // Apply & consume any queued pre-run coin shop boosts
    if (cosmeticsState.queuedBoosts.length > 0) {
      const toApply = [...cosmeticsState.queuedBoosts];
      engineRef.current?.applyPreRunBoosts(toApply);
      const nextCos: CosmeticsSaveState = { ...cosmeticsState, queuedBoosts: [] };
      saveCosmeticsState(nextCos);
      setCosmeticsState(nextCos);
    }
    const { taken, state: nextStreak } = consumeStreakPowerUps(6);
    if (taken.length > 0) {
      engineRef.current?.grantHeldPowerUps(taken);
      setLoginStreakState(nextStreak);
      const uid = auth.currentUser?.uid;
      if (uid && !isGuestRef.current) {
        void saveStreakPowerUpStashToCloud(uid, nextStreak.powerUpStash).catch((err) => {
          console.error('Streak stash sync skipped:', err);
        });
      }
    }
  };

  const handleHome = () => {
    soundEngine.playUiClick();
    if (raceRoomRef.current) {
      raceClientRef.current?.leaveRoom();
      raceRoomRef.current = null;
      prevRaceStatusRef.current = null;
      setRaceRoom(null);
      raceLiveBufferRef.current = {};
      closeRaceRef.current = null;
      setRaceLiveMap({});
    }
    setSettingsOpen(false);
    setTrophiesOpen(false);
    setScoreCardOpen(false);
    setRaceOpen(false);
    openSkins(false);
    engineRef.current?.goHome();
  };

  const handleOpenRace = () => {
    soundEngine.unlock();
    soundEngine.playUiOpen();
    setSettingsOpen(false);
    setLeaderboardOpen(false);
    setMissionsOpen(false);
    setTrophiesOpen(false);
    setStreakOpen(false);
    setScoreCardOpen(false);
    openSkins(false);
    setRaceError(null);
    setRaceNeedsAuth(false);
    setRaceOpen(true);
    void raceClientRef.current?.listPublicRooms().catch((err) => {
      if (err instanceof RaceAuthRequiredError) {
        setPublicRooms([]);
      }
    });
  };

  const handleRefreshPublicRooms = () => {
    void raceClientRef.current?.listPublicRooms().catch((err) => {
      if (err instanceof RaceAuthRequiredError) {
        setRaceNeedsAuth(true);
        setPublicRooms([]);
      }
    });
  };

  const stopAiRaceTimers = () => {
    if (aiIntervalRef.current !== null) {
      window.clearInterval(aiIntervalRef.current);
      aiIntervalRef.current = null;
    }
    if (aiStartTimeoutRef.current !== null) {
      window.clearTimeout(aiStartTimeoutRef.current);
      aiStartTimeoutRef.current = null;
    }
  };

  const finishAiRace = () => {
    if (!isAiRaceRef.current) return;
    stopAiRaceTimers();
    const myId = 'player_local';
    const finishedSnap = buildAiRaceRoomSnapshot(
      'AI',
      aiSeedRef.current,
      'finished',
      myId,
      displayName,
      hud.selectedSkin,
      aiPlayerStatsRef.current,
      aiRivalsRef.current,
      null,
      aiStartedAtRef.current,
    );
    prevRaceStatusRef.current = 'finished';
    raceRoomRef.current = finishedSnap;
    setRaceRoom(finishedSnap);
    if (finishedSnap.winnerId === myId) {
      soundEngine.playNewLeaderFanfare();
    }
  };

  const pushRivalChatter = (name: string, line: string) => {
    const now = performance.now();
    if (now - aiChatterCooldownRef.current < 4200) return;
    aiChatterCooldownRef.current = now;
    aiChatterIdRef.current += 1;
    const id = aiChatterIdRef.current;
    setRivalChatter({ id, name, line });
    window.setTimeout(() => {
      setRivalChatter((prev) => (prev?.id === id ? null : prev));
    }, 2800);
  };

  const handleStartAiRace = (
    botCount: number,
    difficulty: AiDifficulty = aiDifficultyRef.current,
    raceMode: RaceModeKind = aiRaceModeRef.current,
  ) => {
    soundEngine.unlock();
    soundEngine.playUiClick();
    if (raceRoomRef.current && !isAiRaceRef.current) {
      raceClientRef.current?.leaveRoom();
    }
    stopAiRaceTimers();

    const myId = 'player_local';
    const count = Math.max(1, Math.min(3, Math.round(botCount)));
    const seed = Math.max(1, Math.floor(Math.random() * 2_147_483_646));
    const rivals = createAiRivals(count, hud.selectedSkin, difficulty);
    const targetDistance = getTargetDistanceForMode(raceMode);

    isAiRaceRef.current = true;
    aiBotCountRef.current = count;
    aiDifficultyRef.current = difficulty;
    aiRaceModeRef.current = raceMode;
    aiLastLeaderRef.current = null;
    aiPowerUpSeqSeenRef.current = {};
    aiChatterCooldownRef.current = 0;
    setRivalChatter(null);
    setCloseRaceInfo(null);
    aiSeedRef.current = seed;
    aiRivalsRef.current = rivals;
    aiPlayerStatsRef.current = {
      alive: true,
      hearts: 3,
      score: 0,
      coins: 0,
      distance: 0,
      eliminatedAt: null,
    };

    const countdownEndsAt = Date.now() + 3100;
    racePlayerIdRef.current = myId;
    setRacePlayerId(myId);
    setRaceError(null);
    setRaceNeedsAuth(false);
    setRaceConnecting(false);
    setRaceOpen(false);
    setSettingsOpen(false);
    setSkinsOpen(false);
    raceLiveBufferRef.current = {};
    closeRaceRef.current = null;
    setRaceLiveMap({});

    const countdownSnap = buildAiRaceRoomSnapshot(
      'AI',
      seed,
      'countdown',
      myId,
      displayName,
      hud.selectedSkin,
      aiPlayerStatsRef.current,
      rivals,
      countdownEndsAt,
      null,
    );
    prevRaceStatusRef.current = 'countdown';
    raceRoomRef.current = countdownSnap;
    setRaceRoom(countdownSnap);

    const opponents = rivals.map((r) => ({ id: r.id, name: r.name, skin: r.skin }));
    engineRef.current?.setSkinPreviewOpen(false);
    engineRef.current?.goHome();
    engineRef.current?.prepareRaceGrid(opponents);

    aiStartTimeoutRef.current = window.setTimeout(() => {
      if (!isAiRaceRef.current) return;
      const startedAt = Date.now();
      aiStartedAtRef.current = startedAt;
      const racingSnap = buildAiRaceRoomSnapshot(
        'AI',
        seed,
        'racing',
        myId,
        displayName,
        hud.selectedSkin,
        aiPlayerStatsRef.current,
        aiRivalsRef.current,
        null,
        startedAt,
      );
      prevRaceStatusRef.current = 'racing';
      raceRoomRef.current = racingSnap;
      setRaceRoom(racingSnap);

      engineRef.current?.startRace(
        seed,
        opponents,
        {
          onState: (state) => {
            aiPlayerStatsRef.current = {
              alive: state.alive,
              hearts: state.hearts,
              score: state.score,
              coins: state.coins,
              distance: state.distance,
              eliminatedAt: aiPlayerStatsRef.current.eliminatedAt,
            };
            raceLiveBufferRef.current[myId] = {
              score: state.score,
              distance: state.distance,
              hearts: state.hearts,
              alive: state.alive,
            };
          },
          onEliminated: (score, coins, distance) => {
            aiPlayerStatsRef.current = {
              alive: false,
              hearts: 0,
              score,
              coins,
              distance,
              eliminatedAt: Date.now(),
            };
            const aliveBots = aiRivalsRef.current.filter((r) => r.alive).length;
            if (aliveBots === 0) {
              finishAiRace();
            }
          },
          onFinish: (distance, score, coins) => {
            aiPlayerStatsRef.current = {
              ...aiPlayerStatsRef.current,
              distance,
              score,
              coins,
            };
            setCloseRaceInfo(null);
            setRivalChatter(null);
            finishAiRace();
          },
        },
        targetDistance,
      );

      let lastTick = performance.now();
      aiIntervalRef.current = window.setInterval(() => {
        if (!isAiRaceRef.current) return;
        const now = performance.now();
        const dt = Math.min(0.2, Math.max(0.01, (now - lastTick) / 1000));
        lastTick = now;
        const elapsedSec = (Date.now() - startedAt) / 1000;

        stepAiRivals(
          aiRivalsRef.current,
          dt,
          aiPlayerStatsRef.current.distance,
          elapsedSec,
          difficulty,
          targetDistance,
          engineRef.current?.getCurrentSpeed(),
        );

        const nextLive: Record<string, { score: number; distance: number; hearts: number; alive: boolean }> = {
          [myId]: {
            score: aiPlayerStatsRef.current.score,
            distance: aiPlayerStatsRef.current.distance,
            hearts: aiPlayerStatsRef.current.hearts,
            alive: aiPlayerStatsRef.current.alive,
          },
        };
        let nearestBot: { name: string; gap: number } | null = null;
        let leaderId = myId;
        let leaderDist = aiPlayerStatsRef.current.alive ? aiPlayerStatsRef.current.distance : -1;

        for (const bot of aiRivalsRef.current) {
          engineRef.current?.updateRemoteRunner({
            id: bot.id,
            x: bot.x,
            y: bot.y,
            sliding: bot.slideTimer > 0,
            distance: bot.distance,
            score: bot.score,
            coins: bot.coins,
            hearts: bot.hearts,
            alive: bot.alive,
            powerUp: bot.powerUp,
            powerUpSeq: bot.powerUpSeq,
            hitSeq: bot.hitSeq,
          });
          nextLive[bot.id] = {
            score: bot.score,
            distance: bot.distance,
            hearts: bot.hearts,
            alive: bot.alive,
          };

          if (bot.alive) {
            if (bot.distance > leaderDist) {
              leaderDist = bot.distance;
              leaderId = bot.id;
            }
            const gap = bot.distance - aiPlayerStatsRef.current.distance;
            if (!nearestBot || Math.abs(gap) < Math.abs(nearestBot.gap)) {
              nearestBot = { name: bot.name, gap };
            }
            // Power-up chatter!
            const seenSeq = aiPowerUpSeqSeenRef.current[bot.id] ?? 0;
            if (bot.powerUpSeq > seenSeq) {
              aiPowerUpSeqSeenRef.current[bot.id] = bot.powerUpSeq;
              if (Math.random() < 0.65) {
                pushRivalChatter(
                  bot.name,
                  RIVAL_POWERUP_LINES[Math.floor(Math.random() * RIVAL_POWERUP_LINES.length)],
                );
              }
            }
            // Sprint finish triggered by an AI bot
            if (targetDistance !== null && bot.distance >= targetDistance) {
              setCloseRaceInfo(null);
              setRivalChatter(null);
              finishAiRace();
              return;
            }
          }
        }
        raceLiveBufferRef.current = nextLive;
        const flushNow = performance.now();
        if (flushNow - raceLiveFlushTimeRef.current >= 180) {
          raceLiveFlushTimeRef.current = flushNow;
          setRaceLiveMap(nextLive);
        }

        // Close-race proximity badge! (only update React state when value changes)
        const nextClose =
          aiPlayerStatsRef.current.alive && nearestBot && Math.abs(nearestBot.gap) <= 35
            ? { name: nearestBot.name, gapMeters: Math.round(nearestBot.gap) }
            : null;
        const prevClose = closeRaceRef.current;
        if (
          (nextClose?.name ?? '') !== (prevClose?.name ?? '') ||
          (nextClose?.gapMeters ?? 9999) !== (prevClose?.gapMeters ?? 9999)
        ) {
          closeRaceRef.current = nextClose;
          setCloseRaceInfo(nextClose);
        }

        // Leader overtake chatter!
        if (elapsedSec > 3 && aiLastLeaderRef.current && aiLastLeaderRef.current !== leaderId) {
          if (leaderId === myId) {
            const bot = aiRivalsRef.current.find((r) => r.id === aiLastLeaderRef.current);
            if (bot) {
              pushRivalChatter(
                bot.name,
                PLAYER_OVERTAKE_LINES[Math.floor(Math.random() * PLAYER_OVERTAKE_LINES.length)],
              );
            }
          } else {
            const bot = aiRivalsRef.current.find((r) => r.id === leaderId);
            if (bot) {
              pushRivalChatter(
                bot.name,
                RIVAL_OVERTAKE_LINES[Math.floor(Math.random() * RIVAL_OVERTAKE_LINES.length)],
              );
            }
          }
        }
        aiLastLeaderRef.current = leaderId;

        const aliveCount =
          (aiPlayerStatsRef.current.alive ? 1 : 0) +
          aiRivalsRef.current.filter((r) => r.alive).length;
        if (aliveCount <= 1 && elapsedSec > 2) {
          setCloseRaceInfo(null);
          setRivalChatter(null);
          finishAiRace();
        }
      }, 100);
    }, 3100);
  };

  const handleQuickMatch = async () => {
    setRaceError(null);
    setRaceNeedsAuth(false);
    setRaceConnecting(true);
    try {
      await raceClientRef.current?.quickMatch(displayName, hud.selectedSkin);
    } catch (err) {
      const needsAuth = err instanceof RaceAuthRequiredError;
      setRaceNeedsAuth(needsAuth);
      setRaceError(err instanceof Error ? err.message : 'Could not join quick match.');
      setRaceConnecting(false);
    }
  };

  const handleCreateRaceRoom = async (isPublic = false) => {
    setRaceError(null);
    setRaceNeedsAuth(false);
    setRaceConnecting(true);
    try {
      await raceClientRef.current?.createRoom(displayName, hud.selectedSkin, isPublic);
    } catch (err) {
      const needsAuth = err instanceof RaceAuthRequiredError;
      setRaceNeedsAuth(needsAuth);
      setRaceError(err instanceof Error ? err.message : 'Could not create race room.');
      setRaceConnecting(false);
    }
  };

  const handleJoinRaceRoom = async (code: string) => {
    setRaceError(null);
    setRaceNeedsAuth(false);
    setRaceConnecting(true);
    try {
      await raceClientRef.current?.joinRoom(code, displayName, hud.selectedSkin);
    } catch (err) {
      const needsAuth = err instanceof RaceAuthRequiredError;
      setRaceNeedsAuth(needsAuth);
      setRaceError(err instanceof Error ? err.message : 'Could not join race room.');
      setRaceConnecting(false);
    }
  };

  const handleOpenStreak = () => {
    soundEngine.playUiOpen();
    setLastStreakReward(null);
    setLoginStreakState(loadLoginStreak());
    setStreakOpen(true);
  };

  const handleClaimStreakReward = () => {
    const result = claimTodayLoginReward();
    if (!result.claimed || !result.reward) return;
    setLoginStreakState(result.state);
    setLastStreakReward(result.reward);
    const nextBanked =
      engineRef.current?.creditStreakCoins(result.reward.coins) ?? hud.bankedCoins + result.reward.coins;
    soundEngine.playMissionClaim();
    const uid = auth.currentUser?.uid;
    if (uid && !isGuestRef.current && result.state.lastClaimDate) {
      void saveLoginStreakClaimToCloud(
        uid,
        nextBanked,
        result.state.streakDay,
        result.state.lastClaimDate,
        result.state.powerUpStash,
      ).catch((err) => {
        console.error('Login streak cloud sync skipped:', err);
      });
    }
  };

  const handleLeaveRaceRoom = () => {
    stopAiRaceTimers();
    const wasAi = isAiRaceRef.current;
    isAiRaceRef.current = false;
    aiRivalsRef.current = [];
    if (!wasAi) {
      raceClientRef.current?.leaveRoom();
    }
    raceRoomRef.current = null;
    prevRaceStatusRef.current = null;
    setRaceRoom(null);
    raceLiveBufferRef.current = {};
    closeRaceRef.current = null;
    setRaceLiveMap({});
    setRaceOpen(false);
    engineRef.current?.endRace();
    engineRef.current?.goHome();
  };

  const handleRaceRematch = () => {
    if (isAiRaceRef.current) {
      handleStartAiRace(aiBotCountRef.current, aiDifficultyRef.current, aiRaceModeRef.current);
      return;
    }
    raceClientRef.current?.requestRematch();
  };

  const handleSelectOrBuyBoard = (boardId: HoverboardStyleId) => {
    const def = HOVERBOARD_STYLES.find((b) => b.id === boardId);
    if (!def) return;
    if (cosmeticsState.unlockedBoards.includes(boardId)) {
      const next: CosmeticsSaveState = { ...cosmeticsState, selectedBoard: boardId };
      saveCosmeticsState(next);
      setCosmeticsState(next);
      engineRef.current?.setCosmetics(boardId, next.selectedTrail);
      soundEngine.playUiClick();
      return;
    }
    if (def.unlockRequirement === 'boss_ko') return;
    const ok = engineRef.current?.spendCoins(def.cost) ?? false;
    if (!ok) return;
    const next: CosmeticsSaveState = {
      ...cosmeticsState,
      unlockedBoards: [...cosmeticsState.unlockedBoards, boardId],
      selectedBoard: boardId,
    };
    saveCosmeticsState(next);
    setCosmeticsState(next);
    engineRef.current?.setCosmetics(boardId, next.selectedTrail);
    soundEngine.playUnlock();
  };

  const handleSelectOrBuyTrail = (trailId: TrailStyleId) => {
    const def = TRAIL_STYLES.find((t) => t.id === trailId);
    if (!def) return;
    if (cosmeticsState.unlockedTrails.includes(trailId)) {
      const next: CosmeticsSaveState = { ...cosmeticsState, selectedTrail: trailId };
      saveCosmeticsState(next);
      setCosmeticsState(next);
      engineRef.current?.setCosmetics(next.selectedBoard, trailId);
      soundEngine.playUiClick();
      return;
    }
    if (def.unlockRequirement === 'boss_ko') return;
    const ok = engineRef.current?.spendCoins(def.cost) ?? false;
    if (!ok) return;
    const next: CosmeticsSaveState = {
      ...cosmeticsState,
      unlockedTrails: [...cosmeticsState.unlockedTrails, trailId],
      selectedTrail: trailId,
    };
    saveCosmeticsState(next);
    setCosmeticsState(next);
    engineRef.current?.setCosmetics(next.selectedBoard, trailId);
    soundEngine.playUnlock();
  };

  const handleBuyPreRunBoost = (boostId: PreRunBoostId) => {
    if (cosmeticsState.queuedBoosts.includes(boostId)) return;
    const def = PRE_RUN_BOOSTS.find((b) => b.id === boostId);
    if (!def) return;
    const ok = engineRef.current?.spendCoins(def.cost) ?? false;
    if (!ok) return;
    const next: CosmeticsSaveState = {
      ...cosmeticsState,
      queuedBoosts: [...cosmeticsState.queuedBoosts, boostId],
    };
    saveCosmeticsState(next);
    setCosmeticsState(next);
    soundEngine.playPowerUpPickup();
  };

  const handleToggleOnScreenControls = (enabled: boolean) => {
    const next: CosmeticsSaveState = { ...cosmeticsState, onScreenControls: enabled };
    saveCosmeticsState(next);
    setCosmeticsState(next);
    soundEngine.playUiClick();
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
    soundEngine.playMissionClaim();
  };

  const handleClaimDailyChallenge = () => {
    const ch = missionsState.dailyChallenge;
    if (ch.claimed || ch.progress < ch.target) return;
    const today = getTodayKey();
    const nextStreak =
      missionsState.lastStreakDate === today
        ? missionsState.challengeStreak
        : missionsState.challengeStreak + 1;
    const nextState: DailyMissionsState = {
      ...missionsState,
      dailyChallenge: { ...ch, claimed: true },
      challengeStreak: nextStreak,
      lastStreakDate: today,
    };
    saveDailyMissions(nextState);
    setMissionsState(nextState);
    engineRef.current?.addCoins(ch.reward);
    soundEngine.playGiftOpen();
  };

  const handleClaimAllClear = () => {
    if (
      missionsState.allClearClaimed ||
      !missionsState.missions.every((m) => m.progress >= m.target)
    ) {
      return;
    }
    const nextState: DailyMissionsState = {
      ...missionsState,
      allClearClaimed: true,
    };
    saveDailyMissions(nextState);
    setMissionsState(nextState);
    engineRef.current?.addCoins(ALL_CLEAR_BONUS_COINS);
    soundEngine.playNewLeaderFanfare();
  };

  const handleClaimAchievement = (achievementId: string) => {
    const { state, reward } = claimAchievementReward(achievementId);
    if (reward <= 0) return;
    setAchievementsState(state);
    engineRef.current?.addCoins(reward);
    soundEngine.playMissionClaim();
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
    setTrophiesOpen(false);
    setSettingsOpen(false);
    setRaceOpen(false);
    if (raceRoomRef.current) {
      raceClientRef.current?.leaveRoom();
      raceRoomRef.current = null;
      prevRaceStatusRef.current = null;
      setRaceRoom(null);
      raceLiveBufferRef.current = {};
      closeRaceRef.current = null;
      setRaceLiveMap({});
    }
    openSkins(false);
    setIsGuest(false);
    engineRef.current?.goHome();
    engineRef.current?.setAuthLocked(true);
  };

  const handleSignOut = async () => {
    setSettingsOpen(false);
    setLeaderboardOpen(false);
    setMissionsOpen(false);
    setTrophiesOpen(false);
    setScoreCardOpen(false);
    setRaceOpen(false);
    if (raceRoomRef.current) {
      raceClientRef.current?.leaveRoom();
      raceRoomRef.current = null;
      prevRaceStatusRef.current = null;
      setRaceRoom(null);
      raceLiveBufferRef.current = {};
      closeRaceRef.current = null;
      setRaceLiveMap({});
    }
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
  const raceInviteAutoOpenedRef = useRef(false);

  useEffect(() => {
    if (
      raceInviteAutoOpenedRef.current ||
      !isAuthenticated ||
      !raceJoinCode ||
      raceRoom
    ) {
      return;
    }
    raceInviteAutoOpenedRef.current = true;
    setRaceOpen(true);
  }, [isAuthenticated, raceJoinCode, raceRoom]);

  useEffect(() => {
    if (raceRoom?.status !== 'lobby') return;
    raceClientRef.current?.updateProfile(displayName, hud.selectedSkin);
  }, [raceRoom?.status, displayName, hud.selectedSkin]);

  // Subscribe to live Now Playing music state
  useEffect(() => {
    return soundEngine.subscribeNowPlaying((state) => {
      setNowPlaying(state);
    });
  }, []);

  // Auto-start warm Home Page sing-along music after the first user gesture
  useEffect(() => {
    if (!isAuthenticated) return;
    const startMenuAudio = () => {
      soundEngine.unlock();
      if (hud.phase === 'start' && !audioSettings.muted && audioSettings.musicVolume > 0.005) {
        soundEngine.startMusic('menu');
      }
    };
    startMenuAudio();
    window.addEventListener('pointerdown', startMenuAudio, { once: true, passive: true });
    window.addEventListener('keydown', startMenuAudio, { once: true });
    return () => {
      window.removeEventListener('pointerdown', startMenuAudio);
      window.removeEventListener('keydown', startMenuAudio);
    };
  }, [isAuthenticated]); // eslint-disable-line react-hooks/exhaustive-deps

  // Subscribe to live #1 Global Leader on Home Page
  useEffect(() => {
    if (!isAuthenticated) return;
    const unsub = subscribeGlobalLeader(
      (leader) => {
        globalLeaderRef.current = leader;
        setGlobalLeader(leader);
      },
      () => {
        // Keep Home Page clean if leaderboard is briefly unavailable
      },
    );
    return () => {
      unsub();
    };
  }, [isAuthenticated]);

  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
  const unclaimedMissionsCount = countReadyMissionRewards(missionsState);
  const claimableTrophiesCount = countClaimableAchievements(achievementsState);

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
      <OfflineIndicator />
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
        <header className="pointer-events-none fixed top-0 left-0 right-0 z-20 flex items-start justify-between gap-2 safe-hud-top">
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
            {hud.phase === 'playing' && hud.weatherKind !== 'clear' && (
              <div
                className={`mt-1 inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-bold tracking-wide ${
                  hud.weatherKind === 'rain' ? 'text-sky-300' : 'text-amber-300'
                }`}
              >
                {hud.weatherKind === 'rain' ? (
                  <CloudRain className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Wind className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{hud.weatherLabel}</span>
              </div>
            )}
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

      {/* Boss Screen Flash Vignette */}
      {hud.phase === 'playing' && bossFlash && (
        <div
          key={bossFlash.id}
          className={`pointer-events-none fixed inset-0 z-10 transition-opacity duration-300 ${
            bossFlash.color === 'gold'
              ? 'bg-amber-300/25'
              : bossFlash.color === 'cyan'
                ? 'bg-cyan-300/20'
                : 'bg-rose-600/28'
          }`}
        />
      )}

      {/* Finish-Line Sprint Progress Bar */}
      {hud.phase === 'playing' && hud.raceTargetDistance !== null && (() => {
        const pct = Math.max(0, Math.min(100, (hud.raceProgressMeters / hud.raceTargetDistance) * 100));
        const left = Math.max(0, hud.raceTargetDistance - hud.raceProgressMeters);
        return (
          <div className="pointer-events-none fixed safe-top-20 left-1/2 z-20 -translate-x-1/2 w-[210px] sm:w-[250px]">
            <div className="rounded-xl border border-cyan-400/50 bg-slate-950/90 px-3 py-1.5 shadow-lg">
              <div className="flex items-center justify-between text-[10px] font-extrabold tracking-wide">
                <span className="inline-flex items-center gap-1 text-cyan-300">
                  <Flag className="h-3 w-3" aria-hidden="true" />
                  FINISH LINE
                </span>
                <span className="font-score text-white tabular-nums">{left}m left</span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-amber-300 transition-[width] duration-100"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          </div>
        );
      })()}

      {/* Close-Race Indicator & Rival Trash-Talk */}
      {hud.phase === 'playing' && closeRaceInfo && raceRoom?.status === 'racing' && (
        <div className="pointer-events-none fixed safe-top-32 left-1/2 z-20 -translate-x-1/2">
          <div className="rounded-lg border border-amber-400/60 bg-slate-950/90 px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-amber-300 shadow-lg animate-pulse whitespace-nowrap">
            {closeRaceInfo.gapMeters > 0
              ? `${closeRaceInfo.name} +${closeRaceInfo.gapMeters}m ahead`
              : closeRaceInfo.gapMeters < 0
                ? `${closeRaceInfo.name} ${Math.abs(closeRaceInfo.gapMeters)}m behind`
                : `NECK & NECK with ${closeRaceInfo.name}!`}
          </div>
        </div>
      )}
      {hud.phase === 'playing' && rivalChatter && (
        <div
          key={rivalChatter.id}
          className="pointer-events-none fixed safe-top-40 left-1/2 z-20 -translate-x-1/2"
        >
          <div className="rounded-xl border border-cyan-300/45 bg-slate-950/92 px-3 py-1.5 text-center shadow-xl whitespace-nowrap">
            <span className="text-[10px] font-extrabold text-cyan-300 mr-1.5">{rivalChatter.name}:</span>
            <span className="text-[11px] font-bold text-white">&ldquo;{rivalChatter.line}&rdquo;</span>
          </div>
        </div>
      )}

      {/* Mid-Run Event Pill (Exam Rush / Night Mode / Lecturer Boss Face-Off with HP!) */}
      {hud.phase === 'playing' && hud.activeEvent && (() => {
        const isExam = hud.activeEvent.kind === 'exam_rush';
        const isBoss = hud.activeEvent.kind === 'boss_faceoff';
        const pct = Math.max(0, Math.min(100, (hud.activeEvent.remaining / hud.activeEvent.duration) * 100));
        const bossHp = hud.activeEvent.bossHp ?? 0;
        const bossMaxHp = hud.activeEvent.bossMaxHp ?? 3;
        return (
          <div className="pointer-events-none fixed safe-top-20 left-1/2 z-20 -translate-x-1/2 w-[238px] sm:w-[276px]">
            <div
              className={`rounded-xl border bg-slate-950/92 px-3.5 py-2 shadow-xl ${
                isBoss
                  ? 'border-rose-500/80 shadow-rose-950/50'
                  : isExam
                    ? 'border-amber-400/70'
                    : 'border-indigo-400/70'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold tracking-wide">
                <span
                  className={`inline-flex items-center gap-1.5 ${
                    isBoss ? 'text-rose-300' : isExam ? 'text-amber-300' : 'text-indigo-200'
                  }`}
                >
                  {isBoss ? (
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : isExam ? (
                    <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {hud.activeEvent.label}
                </span>
                <span className="font-score text-white tabular-nums">
                  {hud.activeEvent.remaining.toFixed(0)}s
                </span>
              </div>
              {isBoss && (
                <div className="mt-1.5 flex items-center justify-between gap-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-rose-200/80">
                    Boss HP
                  </span>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: bossMaxHp }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`h-2.5 w-5 rounded-sm border transition-colors ${
                          idx < bossHp
                            ? 'border-rose-300/70 bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.7)]'
                            : 'border-white/10 bg-slate-800'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full rounded-full transition-[width] duration-100 ${
                    isBoss
                      ? 'bg-gradient-to-r from-rose-600 to-orange-400'
                      : isExam
                        ? 'bg-gradient-to-r from-amber-500 to-yellow-300'
                        : 'bg-gradient-to-r from-indigo-500 to-cyan-300'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          </div>
        );
      })()}

      {/* Event Banner (Speed Up / Lecturer Alert) */}
      {hud.phase === 'playing' && hud.eventBanner && (
        <div
          className={`pointer-events-none fixed left-1/2 z-20 -translate-x-1/2 ${
            hud.activeEvent ? 'top-36 sm:top-40' : 'top-24'
          }`}
        >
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

      {/* Active Power-Up Timer Bars */}
      {hud.phase === 'playing' && hud.activePowerUps.length > 0 && (
        <div className="pointer-events-none fixed safe-top-5 left-1/2 z-20 -translate-x-1/2 w-[210px] sm:w-[244px] space-y-2">
          {hud.activePowerUps.map((pu) => {
            const isSpeed = pu.kind === 'speed';
            const isFreeze = pu.kind === 'freeze';
            const isShield = pu.kind === 'shield';
            const isHoverboard = pu.kind === 'hoverboard';
            const isSlowed = isSpeed && (pu.charges ?? 2) <= 1;
            const borderClass = isSpeed
              ? isSlowed
                ? 'border-amber-400/70'
                : 'border-cyan-400/55'
              : isFreeze
                ? 'border-sky-400/70'
                : isShield
                  ? 'border-emerald-400/70'
                  : isHoverboard
                    ? 'border-amber-400/70'
                    : 'border-rose-400/55';
            const textClass = isSpeed
              ? isSlowed
                ? 'text-amber-300'
                : 'text-cyan-300'
              : isFreeze
                ? 'text-sky-300'
                : isShield
                  ? 'text-emerald-300'
                  : isHoverboard
                    ? 'text-amber-300'
                    : 'text-rose-300';
            const barClass = isSpeed
              ? isSlowed
                ? 'bg-gradient-to-r from-amber-500 to-yellow-300'
                : 'bg-gradient-to-r from-cyan-400 to-lime-300'
              : isFreeze
                ? 'bg-gradient-to-r from-sky-500 to-cyan-200'
                : isShield
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-300'
                  : isHoverboard
                    ? 'bg-gradient-to-r from-amber-500 to-orange-300'
                    : 'bg-gradient-to-r from-rose-500 to-amber-300';
            const label = isSpeed
              ? isSlowed
                ? 'BOOST SLOWED'
                : 'SPEED BOOST'
              : isFreeze
                ? 'TIME FREEZE'
                : isShield
                  ? 'SHIELD BUBBLE'
                  : isHoverboard
                    ? 'HOVERBOARD'
                    : 'COIN MAGNET';

            return (
              <div
                key={pu.kind}
                className={`rounded-xl border bg-slate-950/90 px-3.5 py-2 shadow-xl ${borderClass}`}
              >
                <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
                  <span className={`inline-flex items-center gap-1.5 ${textClass}`}>
                    {isSpeed ? (
                      <Zap className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    ) : isFreeze ? (
                      <Snowflake className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : isShield ? (
                      <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : isHoverboard ? (
                      <Wind className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Magnet className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {label}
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
                    className={`h-full rounded-full transition-[width] duration-75 ${barClass}`}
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
                    : kind === 'shield'
                      ? 'Shield Bubble'
                      : kind === 'hoverboard'
                        ? 'Hoverboard'
                        : 'Coin Magnet';
              const borderClass =
                kind === 'speed'
                  ? 'border-cyan-400/80'
                  : kind === 'freeze'
                    ? 'border-sky-400/80'
                    : kind === 'shield'
                      ? 'border-emerald-400/80'
                      : kind === 'hoverboard'
                        ? 'border-amber-400/80'
                        : 'border-rose-400/80';
              const iconBgClass =
                kind === 'speed'
                  ? 'bg-cyan-500/20 text-cyan-300'
                  : kind === 'freeze'
                    ? 'bg-sky-500/20 text-sky-300'
                    : kind === 'shield'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : kind === 'hoverboard'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-rose-500/20 text-rose-300';
              const subTextClass =
                kind === 'speed'
                  ? 'text-cyan-300'
                  : kind === 'freeze'
                    ? 'text-sky-300'
                    : kind === 'shield'
                      ? 'text-emerald-300'
                      : kind === 'hoverboard'
                        ? 'text-amber-300'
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
                    ) : kind === 'shield' ? (
                      <Shield className="h-5 w-5" aria-hidden="true" />
                    ) : kind === 'hoverboard' ? (
                      <Wind className="h-5 w-5" aria-hidden="true" />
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
        <div className="pointer-events-none fixed safe-bottom-bar left-1/2 z-10 -translate-x-1/2">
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
          className={`fixed inset-0 z-30 flex flex-col items-center justify-between safe-screen-pad ${
            skinsOpen
              ? 'bg-gradient-to-b from-slate-950/35 via-transparent to-slate-950/75 pointer-events-none'
              : 'bg-gradient-to-b from-slate-950/42 via-transparent to-slate-950/65'
          }`}
        >
          {/* Top Utility Bar (guaranteed non-overlapping 2-row layout on phones, single row on sm+) */}
          <div className="pointer-events-auto flex w-full max-w-4xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
            {/* Row 1 on mobile / Left + trailing utilities on desktop */}
            <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-start min-w-0">
              <div className="flex items-center gap-2 shrink-0 min-w-0">
                <div className="flex items-center gap-1.5 sm:gap-2 rounded-xl border border-white/15 bg-slate-950/85 px-3 py-2 sm:px-3.5 shadow-lg shrink-0">
                  <Coins className="h-4.5 w-4.5 sm:h-5 sm:w-5 text-amber-400 shrink-0" aria-hidden="true" />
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

              {/* Mobile-only compact account & audio buttons on Row 1 right */}
              <div className="flex items-center gap-1.5 sm:hidden shrink-0">
                {isGuest ? (
                  <button
                    type="button"
                    onClick={handleRequestSignIn}
                    aria-label="Sign in with Google"
                    title="Sign in with Google"
                    className="inline-flex h-9 items-center gap-1 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-2.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    <span>Sign in</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSignOut}
                    aria-label="Sign out"
                    title="Sign out"
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-slate-950/85 text-slate-200 hover:bg-slate-900 hover:text-white transition-colors cursor-pointer shrink-0"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  aria-label="Open audio settings"
                  title="Audio settings"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-slate-950/85 text-white hover:bg-slate-900 transition-colors cursor-pointer shrink-0"
                >
                  <Settings className="h-4 w-4 text-slate-200" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={audioSettings.muted ? 'Unmute audio' : 'Mute audio'}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-slate-950/85 text-white hover:bg-slate-900 transition-colors cursor-pointer shrink-0"
                >
                  {audioSettings.muted ? (
                    <VolumeX className="h-4 w-4 text-slate-400" />
                  ) : (
                    <Volume2 className="h-4 w-4 text-emerald-400" />
                  )}
                </button>
              </div>
            </div>

            {/* Row 2 on mobile / Right group on desktop */}
            <div className="flex w-full items-center justify-between gap-1.5 sm:w-auto sm:justify-end sm:gap-2 shrink-0">
              <div className="grid w-full grid-cols-5 gap-1.5 sm:flex sm:w-auto sm:items-center sm:gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiOpen();
                    setLeaderboardOpen(true);
                  }}
                  aria-label="Global leaderboard"
                  title="Global leaderboard"
                  className="flex h-12 flex-col sm:h-11 sm:w-11 sm:flex-row items-center justify-center gap-0.5 sm:gap-1 rounded-xl border border-white/15 bg-slate-950/85 text-amber-300 hover:bg-slate-900 transition-colors cursor-pointer shrink-0"
                >
                  <Trophy className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                  <span className="text-[10px] font-bold leading-none text-slate-200 sm:hidden">Ranks</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiOpen();
                    setAchievementsState(loadAchievements());
                    setTrophiesOpen(true);
                  }}
                  aria-label="Achievements trophy room"
                  title="Trophy Room"
                  className="relative flex h-12 flex-col sm:h-11 sm:w-11 sm:flex-row items-center justify-center gap-0.5 sm:gap-1 rounded-xl border border-white/15 bg-slate-950/85 text-amber-300 hover:bg-slate-900 transition-colors cursor-pointer shrink-0"
                >
                  <Award className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                  <span className="text-[10px] font-bold leading-none text-slate-200 sm:hidden">Trophy</span>
                  {claimableTrophiesCount > 0 && (
                    <span
                      aria-label={`${claimableTrophiesCount} trophy reward ready`}
                      className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-[10px] font-extrabold text-slate-950"
                    >
                      {claimableTrophiesCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiOpen();
                    setMissionsState(loadDailyMissions());
                    setMissionsOpen(true);
                  }}
                  aria-label="Daily challenge and missions"
                  title="Daily Challenge & Missions"
                  className="relative flex h-12 flex-col sm:h-11 sm:w-11 sm:flex-row items-center justify-center gap-0.5 sm:gap-1 rounded-xl border border-white/15 bg-slate-950/85 text-emerald-300 hover:bg-slate-900 transition-colors cursor-pointer shrink-0"
                >
                  <ListChecks className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                  <span className="text-[10px] font-bold leading-none text-slate-200 sm:hidden">Tasks</span>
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
                  onClick={() => {
                    soundEngine.playUiClick();
                    openSkins(!skinsOpen);
                  }}
                  className={`inline-flex h-12 flex-col sm:h-11 sm:flex-row items-center justify-center gap-0.5 sm:gap-2 rounded-xl border px-1 sm:px-4 text-[10px] leading-none sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    skinsOpen
                      ? 'border-emerald-400/60 bg-emerald-500 text-slate-950'
                      : 'border-white/15 bg-slate-950/85 text-white hover:bg-slate-900'
                  }`}
                >
                  <Users className="h-4 w-4" aria-hidden="true" />
                  <span>{skinsOpen ? 'Close' : 'Locker'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiOpen();
                    setGuideOpen(true);
                  }}
                  aria-label="Game guide"
                  title="Game Guide"
                  className="flex h-12 flex-col sm:h-11 sm:w-11 sm:flex-row items-center justify-center gap-0.5 sm:gap-1 rounded-xl border border-cyan-400/35 bg-slate-950/85 text-cyan-300 hover:bg-slate-900 transition-colors cursor-pointer shrink-0"
                >
                  <BookOpen className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                  <span className="text-[10px] font-bold leading-none text-slate-200 sm:hidden">Guide</span>
                </button>
              </div>

              {/* Desktop-only trailing account & audio buttons */}
              <div className="hidden sm:flex items-center gap-2 shrink-0">
                {isGuest ? (
                  <button
                    type="button"
                    onClick={handleRequestSignIn}
                    aria-label="Sign in with Google"
                    title="Sign in with Google"
                    className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    <span>Sign in</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSignOut}
                    aria-label="Sign out"
                    title="Sign out"
                    className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-white/15 bg-slate-950/85 px-3 text-xs font-semibold text-slate-200 hover:bg-slate-900 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>Sign out</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  aria-label="Open audio settings"
                  title="Audio settings"
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-slate-950/85 text-white hover:bg-slate-900 transition-colors cursor-pointer shrink-0"
                >
                  <Settings className="h-5 w-5 text-slate-200" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={audioSettings.muted ? 'Unmute audio' : 'Mute audio'}
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-slate-950/85 text-white hover:bg-slate-900 transition-colors cursor-pointer shrink-0"
                >
                  {audioSettings.muted ? (
                    <VolumeX className="h-5 w-5 text-slate-400" />
                  ) : (
                    <Volume2 className="h-5 w-5 text-emerald-400" />
                  )}
                </button>
              </div>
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

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                {globalLeader && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiOpen();
                      setLeaderboardOpen(true);
                    }}
                    className="inline-flex items-center gap-2.5 rounded-xl border border-amber-400/50 bg-slate-950/88 px-3.5 py-2 text-left shadow-lg hover:bg-slate-900 transition-colors cursor-pointer"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-amber-400 text-slate-950">
                      <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <div className="leading-tight">
                      <div className="text-[9px] font-extrabold uppercase tracking-widest text-amber-300">
                        Global Leader · #1
                      </div>
                      <div className="flex items-center gap-2 text-xs font-bold text-white">
                        <span className="max-w-[140px] truncate">{globalLeader.displayName}</span>
                        <span className="font-score text-amber-300 tabular-nums">
                          {globalLeader.bestScore.toLocaleString()} PTS
                        </span>
                      </div>
                    </div>
                  </button>
                )}

                {(() => {
                  const streakStatus = getLoginStreakStatus(loginStreakState);
                  const nextDef = LOGIN_STREAK_REWARDS[streakStatus.nextClaimDay - 1];
                  return (
                    <button
                      type="button"
                      onClick={handleOpenStreak}
                      className={`inline-flex items-center gap-2.5 rounded-xl border px-3.5 py-2 text-left shadow-lg transition-colors cursor-pointer ${
                        streakStatus.canClaimToday
                          ? 'border-amber-400 bg-amber-500/20 hover:bg-amber-500/30 shadow-[0_0_20px_rgba(251,191,36,0.22)]'
                          : 'border-emerald-400/35 bg-slate-950/88 hover:bg-slate-900'
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${
                          streakStatus.canClaimToday
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-emerald-500/20 text-emerald-300'
                        }`}
                      >
                        {streakStatus.canClaimToday ? (
                          <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </span>
                      <div className="leading-tight">
                        <div
                          className={`text-[9px] font-extrabold uppercase tracking-widest ${
                            streakStatus.canClaimToday ? 'text-amber-300' : 'text-emerald-300'
                          }`}
                        >
                          {streakStatus.canClaimToday ? 'Daily Bonus Ready' : '7-Day Streak'}
                        </div>
                        <div className="flex items-center gap-1.5 text-xs font-bold text-white whitespace-nowrap">
                          {streakStatus.canClaimToday ? (
                            <>
                              <span>Day {nextDef.day}</span>
                              <span className="font-score text-amber-300 tabular-nums">
                                +{nextDef.coins} Coins
                              </span>
                            </>
                          ) : (
                            <span>
                              Day {streakStatus.completedDays} Claimed
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })()}

                <PWAInstallButton />
              </div>

              {hud.bestScore > 0 && (
                <div className="mt-2.5 font-score text-xs sm:text-sm font-semibold text-emerald-300">
                  YOUR BEST · {hud.bestScore.toLocaleString()}
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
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
                  onClick={handleOpenRace}
                  className="inline-flex items-center justify-center gap-2.5 rounded-2xl bg-cyan-400 px-6 py-4 font-display text-lg font-extrabold tracking-wide text-slate-950 shadow-[0_12px_28px_rgba(34,211,238,0.3)] hover:bg-cyan-300 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                >
                  <Flag className="h-5 w-5" aria-hidden="true" />
                  RACE
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiOpen();
                    openSkins(true, 'character');
                  }}
                  className="inline-flex items-center justify-center gap-2.5 rounded-2xl border border-white/20 bg-slate-950/85 px-6 py-4 font-display text-lg font-bold text-white hover:bg-slate-900 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                >
                  <Users className="h-5 w-5 text-amber-300" aria-hidden="true" />
                  CHARACTERS
                </button>
              </div>
            </div>
          ) : (
            <div
              className="pointer-events-auto relative flex flex-1 w-full max-w-4xl flex-col items-center justify-end pb-1.5 touch-none cursor-grab active:cursor-grabbing"
              aria-label="Interactive 3D character preview. Drag left or right to rotate 360 degrees."
              onPointerDown={(e) => {
                previewDragRef.current.active = true;
                previewDragRef.current.lastX = e.clientX;
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // ignore unsupported capture
                }
              }}
              onPointerMove={(e) => {
                if (!previewDragRef.current.active) return;
                const dx = e.clientX - previewDragRef.current.lastX;
                previewDragRef.current.lastX = e.clientX;
                engineRef.current?.rotatePreview(dx * 0.013);
              }}
              onPointerUp={(e) => {
                previewDragRef.current.active = false;
                try {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                } catch {
                  // ignore
                }
              }}
              onPointerCancel={() => {
                previewDragRef.current.active = false;
              }}
            >
              {/* Turntable Controls & Active Loadout Badge */}
              <div
                className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-white/15 bg-slate-950/85 px-3 py-1.5 shadow-lg cursor-default"
                onPointerDown={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => engineRef.current?.rotatePreview(-Math.PI / 4)}
                  aria-label="Rotate character left"
                  title="Rotate left"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <div className="px-2 text-center leading-tight">
                  <div className="font-display text-xs sm:text-sm font-extrabold text-white whitespace-nowrap">
                    {getCharacterById(hud.characterId).name}
                    <span className="mx-1.5 text-slate-500">·</span>
                    <span className="text-emerald-300">
                      {hud.outfitId === 'none'
                        ? 'Original Fit'
                        : getOutfitLabel(hud.outfitId)}
                    </span>
                  </div>
                  <div className="text-[10px] font-medium text-slate-400">
                    Drag to rotate 360°
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => engineRef.current?.rotatePreview(Math.PI / 4)}
                  aria-label="Rotate character right"
                  title="Rotate right"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
                >
                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.resetPreviewRotation()}
                  aria-label="Reset character rotation"
                  title="Face front"
                  className="rounded-lg border border-white/10 bg-slate-900 px-2 py-1.5 text-[10px] font-bold text-slate-300 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
                >
                  Front
                </button>
              </div>
            </div>
          )}

          {/* Bottom Area: Now Playing Music Bar + Guide OR Interactive Skins Locker */}
          {!skinsOpen ? (
            <div className="flex w-full max-w-3xl flex-col items-center gap-2.5">
              {/* Compact Home Page Sing-Along Music Bar */}
              <div className="pointer-events-auto flex w-full max-w-md items-center justify-between gap-2.5 rounded-xl border border-amber-400/35 bg-slate-950/90 px-3.5 py-2 shadow-lg">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.unlock();
                    if (audioSettings.muted) {
                      soundEngine.setMuted(false);
                      soundEngine.startMusic('menu');
                      setAudioSettings(soundEngine.getSettings());
                    } else if (!nowPlaying.active) {
                      soundEngine.startMusic('menu');
                    } else {
                      soundEngine.playUiClick();
                      setSettingsOpen(true);
                    }
                  }}
                  className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      nowPlaying.active
                        ? 'bg-amber-400/20 text-amber-300'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    <Music className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-display text-xs font-extrabold text-white">
                        {nowPlaying.title}
                      </span>
                      {nowPlaying.active && (
                        <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                      )}
                    </div>
                    <div className="truncate text-[11px] text-amber-200/85">
                      {nowPlaying.active
                        ? audioSettings.showLyrics && nowPlaying.lyric
                          ? `♪ ${nowPlaying.lyric}`
                          : 'Playing campus groove'
                        : 'Tap to play sing-along music'}
                    </div>
                  </div>
                </button>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleNextTrack}
                    aria-label="Next song"
                    title="Next song"
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/15 bg-slate-900 px-2.5 text-[11px] font-bold text-slate-200 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
                  >
                    <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Next</span>
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiOpen();
                  setGuideOpen(true);
                }}
                className="pointer-events-auto w-full rounded-2xl border border-white/15 bg-slate-950/85 px-4 py-3 text-left text-xs sm:text-sm text-slate-200 hover:border-cyan-400/45 hover:bg-slate-950/95 transition-colors cursor-pointer"
              >
                <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-1.5">
                  <span className="inline-flex items-center gap-1.5 font-display text-xs font-extrabold tracking-wide text-cyan-300">
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    Quick Guide · Avoid &amp; Grab
                  </span>
                  <span className="text-[11px] font-bold text-amber-300">
                    Tap for full guide →
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                  <div>
                    <div className="font-bold text-amber-300">Gold Coins</div>
                    <div className="text-slate-300 text-[11px] sm:text-xs">Unlock rare runners</div>
                  </div>
                  <div>
                    <div className="font-bold text-cyan-300">Energy &amp; Magnet</div>
                    <div className="text-slate-300 text-[11px] sm:text-xs">Boost shield &amp; pull coins</div>
                  </div>
                  <div>
                    <div className="font-bold text-sky-300">Time Freeze</div>
                    <div className="text-slate-300 text-[11px] sm:text-xs">Slows fast levels down</div>
                  </div>
                  <div>
                    <div className="inline-flex items-center gap-1 font-bold text-emerald-300">
                      <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                      Mystery Gift
                    </div>
                    <div className="text-slate-300 text-[11px] sm:text-xs">Jackpot coins &amp; surprises</div>
                  </div>
                </div>
              </button>
            </div>
          ) : (
            <section
              aria-label="Characters and Outfits Locker"
              className="pointer-events-auto w-full max-w-4xl rounded-2xl border border-white/15 bg-slate-950/94 p-3 sm:p-4 shadow-2xl"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <div>
                    <h2 className="font-display text-lg sm:text-xl font-extrabold text-white">
                      {lockerTab === 'character'
                        ? 'Campus Runners'
                        : lockerTab === 'outfit'
                          ? `${getCharacterById(hud.characterId).name}'s Outfits`
                          : lockerTab === 'style'
                            ? 'Boards, Trails & Boosts'
                            : 'Power-Up Upgrades'}
                    </h2>
                    <p className="text-xs text-slate-400">
                      {lockerTab === 'character'
                        ? 'Pick your runner — outfits stay equipped on any character'
                        : lockerTab === 'outfit'
                          ? `Dress ${getCharacterById(hud.characterId).name} in any unlocked outfit without changing character`
                          : lockerTab === 'style'
                            ? 'Customize your Hoverboard, spark trail, or queue boosts for your next run'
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
                      onClick={() => setLockerTab('style')}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        lockerTab === 'style'
                          ? 'bg-emerald-500 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      <Wind className="h-3.5 w-3.5" aria-hidden="true" />
                      Style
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

              {lockerTab === 'style' ? (
                <div className="mt-2.5 space-y-3 max-h-[34vh] overflow-y-auto pr-0.5">
                  <div>
                    <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                      Next-Run Coin Boosts
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {PRE_RUN_BOOSTS.map((boost) => {
                        const queued = cosmeticsState.queuedBoosts.includes(boost.id);
                        const canBuy = hud.bankedCoins >= boost.cost;
                        return (
                          <div
                            key={boost.id}
                            className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 ${
                              queued ? 'border-emerald-400/60 bg-emerald-950/25' : 'border-white/10 bg-slate-900/90'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-white truncate">{boost.name}</div>
                              <div className="text-[10px] text-slate-400 truncate">{boost.subtitle}</div>
                            </div>
                            <button
                              type="button"
                              disabled={queued || !canBuy}
                              onClick={() => handleBuyPreRunBoost(boost.id)}
                              className={`rounded-lg px-2.5 py-1.5 text-[11px] font-extrabold shrink-0 ${
                                queued
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                                  : canBuy
                                    ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              {queued ? 'Ready' : `${boost.cost}`}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                      Hoverboard Styles
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {HOVERBOARD_STYLES.map((board) => {
                        const unlocked = cosmeticsState.unlockedBoards.includes(board.id);
                        const selected = cosmeticsState.selectedBoard === board.id;
                        const bossLocked = !unlocked && board.unlockRequirement === 'boss_ko';
                        const canBuy = !bossLocked && hud.bankedCoins >= board.cost;
                        return (
                          <div
                            key={board.id}
                            className={`rounded-xl border p-2.5 flex flex-col justify-between ${
                              selected ? 'border-cyan-400 bg-cyan-950/25' : 'border-white/10 bg-slate-900/90'
                            }`}
                          >
                            <div>
                              <div className="h-5 w-12 rounded-md border border-white/20 flex overflow-hidden mb-1.5">
                                <span className="flex-1" style={{ backgroundColor: board.swatchPrimary }} />
                                <span className="flex-1" style={{ backgroundColor: board.swatchSecondary }} />
                              </div>
                              <div className="text-xs font-bold text-white leading-tight">{board.name}</div>
                              <div className="text-[10px] text-slate-400 leading-snug mt-0.5">{board.subtitle}</div>
                            </div>
                            <button
                              type="button"
                              disabled={!unlocked && (bossLocked || !canBuy)}
                              onClick={() => handleSelectOrBuyBoard(board.id)}
                              className={`mt-2 w-full rounded-lg px-2 py-1.5 text-[11px] font-bold ${
                                selected
                                  ? 'bg-cyan-400/20 text-cyan-200 border border-cyan-400/40'
                                  : unlocked
                                    ? 'bg-slate-800 text-white hover:bg-slate-700 cursor-pointer'
                                    : bossLocked
                                      ? 'bg-rose-950/40 text-rose-300 cursor-not-allowed'
                                      : canBuy
                                        ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              {selected ? 'Equipped' : unlocked ? 'Equip' : bossLocked ? 'KO Boss' : `${board.cost}`}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                      Run Spark Trails
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {TRAIL_STYLES.map((trail) => {
                        const unlocked = cosmeticsState.unlockedTrails.includes(trail.id);
                        const selected = cosmeticsState.selectedTrail === trail.id;
                        const bossLocked = !unlocked && trail.unlockRequirement === 'boss_ko';
                        const canBuy = !bossLocked && hud.bankedCoins >= trail.cost;
                        return (
                          <div
                            key={trail.id}
                            className={`rounded-xl border p-2.5 flex flex-col justify-between ${
                              selected ? 'border-emerald-400 bg-emerald-950/25' : 'border-white/10 bg-slate-900/90'
                            }`}
                          >
                            <div>
                              <div className="h-5 w-12 rounded-md border border-white/20 flex overflow-hidden mb-1.5">
                                <span className="flex-1" style={{ backgroundColor: trail.swatchPrimary }} />
                                <span className="flex-1" style={{ backgroundColor: trail.swatchSecondary }} />
                              </div>
                              <div className="text-xs font-bold text-white leading-tight">{trail.name}</div>
                              <div className="text-[10px] text-slate-400 leading-snug mt-0.5">{trail.subtitle}</div>
                            </div>
                            <button
                              type="button"
                              disabled={!unlocked && (bossLocked || !canBuy)}
                              onClick={() => handleSelectOrBuyTrail(trail.id)}
                              className={`mt-2 w-full rounded-lg px-2 py-1.5 text-[11px] font-bold ${
                                selected
                                  ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                                  : unlocked
                                    ? 'bg-slate-800 text-white hover:bg-slate-700 cursor-pointer'
                                    : bossLocked
                                      ? 'bg-rose-950/40 text-rose-300 cursor-not-allowed'
                                      : canBuy
                                        ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              {selected ? 'Equipped' : unlocked ? 'Equip' : bossLocked ? 'KO Boss' : `${trail.cost}`}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : lockerTab === 'upgrades' ? (
                <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 max-h-[30vh] overflow-y-auto pr-0.5">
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
                    {
                      kind: 'shield' as UpgradeKind,
                      title: 'Shield Bubble',
                      desc: 'Absorbs a crash or flying exam paper',
                      accent: 'text-emerald-300',
                      bar: 'bg-emerald-400',
                      icon: <Shield className="h-5 w-5 text-emerald-300" aria-hidden="true" />,
                    },
                    {
                      kind: 'hoverboard' as UpgradeKind,
                      title: 'Hoverboard',
                      desc: 'Glides over potholes & absorbs one crash',
                      accent: 'text-amber-300',
                      bar: 'bg-amber-400',
                      icon: <Wind className="h-5 w-5 text-amber-300" aria-hidden="true" />,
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
                  className={`mt-2.5 grid gap-2 max-h-[26vh] sm:max-h-[28vh] overflow-y-auto pr-0.5 ${
                    lockerTab === 'character'
                      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5'
                      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5'
                  }`}
                >
                  {lockerTab === 'outfit' && (() => {
                    const activeChar = getCharacterById(hud.characterId);
                    const isOriginalEquipped = hud.outfitId === 'none';
                    return (
                      <div
                        className={`flex flex-col justify-between rounded-xl border p-3 transition-colors ${
                          isOriginalEquipped
                            ? 'border-emerald-400 bg-emerald-950/40'
                            : 'border-white/10 bg-slate-900/90'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex h-7 w-7 shrink-0 overflow-hidden rounded-lg border border-white/20">
                              <span
                                className="flex-1"
                                style={{ backgroundColor: activeChar.swatchPrimary }}
                              />
                              <span
                                className="flex-1"
                                style={{ backgroundColor: activeChar.swatchSecondary }}
                              />
                            </div>
                            {isOriginalEquipped ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300">
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                Equipped
                              </span>
                            ) : (
                              <span className="text-[11px] font-semibold text-slate-400">
                                Default
                              </span>
                            )}
                          </div>
                          <div className="mt-2 flex items-center justify-between gap-1.5">
                            <span className="font-display text-sm font-bold text-white leading-tight truncate">
                              Original Fit
                            </span>
                            <span className="text-[10px] font-bold uppercase tracking-wide shrink-0 text-slate-400">
                              Base
                            </span>
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-400 leading-snug">
                            {activeChar.name}&apos;s signature campus outfit
                          </div>
                          <div className="mt-1 text-[11px] font-semibold text-slate-500">
                            Character look
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => engineRef.current?.selectDefaultOutfit()}
                          className={`mt-3 w-full inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                            isOriginalEquipped
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 cursor-default'
                              : 'bg-slate-800 text-white hover:bg-slate-700 cursor-pointer'
                          }`}
                        >
                          {isOriginalEquipped ? 'Wearing' : 'Wear Original'}
                        </button>
                      </div>
                    );
                  })()}
                  {CHARACTER_SKINS.filter((s) =>
                    lockerTab === 'character'
                      ? s.category === 'character'
                      : s.category === 'outfit' ||
                        (s.category === 'character' &&
                          s.id !== hud.characterId &&
                          hud.unlockedSkins.includes(s.id)),
                  ).map((skin) => {
                    const isUnlocked = hud.unlockedSkins.includes(skin.id);
                    const isEquipped =
                      lockerTab === 'character'
                        ? hud.characterId === skin.id
                        : hud.outfitId === skin.id;
                    const isBossExclusive = skin.id === 'boss_hunter';
                    const canAfford = !isBossExclusive && hud.bankedCoins >= skin.cost;
                    const isBorrowedCharFit =
                      lockerTab === 'outfit' && skin.category === 'character';
                    const displayTitle =
                      lockerTab === 'outfit' ? getOutfitLabel(skin.id) : skin.name;
                    const displaySubtitle = isBorrowedCharFit
                      ? `${skin.name}'s signature fit`
                      : skin.subtitle;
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
                                {isBossExclusive ? 'KO Boss' : skin.cost.toLocaleString()}
                              </span>
                            ) : (
                              <span className="text-[11px] font-semibold text-slate-400">
                                {isBorrowedCharFit ? 'Shared Fit' : 'Unlocked'}
                              </span>
                            )}
                          </div>

                          <div className="mt-2 flex items-center justify-between gap-1.5">
                            <span className="font-display text-sm font-bold text-white leading-tight truncate">
                              {displayTitle}
                            </span>
                            <span className={`text-[10px] font-bold uppercase tracking-wide shrink-0 ${rarityClass}`}>
                              {skin.badge ?? skin.rarity}
                            </span>
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-400 leading-snug">
                            {displaySubtitle}
                          </div>
                          <div className={`mt-1 text-[11px] font-semibold ${skin.scoreMultiplier > 1 ? 'text-emerald-300' : 'text-slate-500'}`}>
                            {skin.perkLabel}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={!isUnlocked && !canAfford}
                          onClick={() =>
                            lockerTab === 'outfit'
                              ? engineRef.current?.selectOutfit(skin.id)
                              : handleSkinAction(skin.id)
                          }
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
                            lockerTab === 'outfit' ? 'Wear Fit' : 'Select'
                          ) : isBossExclusive ? (
                            <>
                              <Lock className="h-3 w-3" aria-hidden="true" />
                              KO Lecturer to Unlock
                            </>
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

      {/* SYNCHRONIZED RACE COUNTDOWN OVERLAY */}
      {isAuthenticated && raceRoom?.status === 'countdown' && raceCountdownSec !== null && (
        <div className="pointer-events-none fixed inset-0 z-40 flex flex-col items-center justify-center bg-slate-950/25">
          <div className="font-display text-xs sm:text-sm font-extrabold uppercase tracking-[0.25em] text-cyan-300 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
            Room {raceRoom.code} · Get Ready
          </div>
          <div className="mt-1 font-score text-7xl sm:text-9xl font-black text-amber-300 drop-shadow-[0_8px_28px_rgba(0,0,0,0.95)] tabular-nums">
            {raceCountdownSec > 0 ? raceCountdownSec : 'GO!'}
          </div>
        </div>
      )}

      {/* LIVE RACE STANDINGS HUD (during active multiplayer race) */}
      {isAuthenticated && raceRoom?.status === 'racing' && hud.phase === 'playing' && (() => {
        const ranked = [...raceRoom.players]
          .filter((p) => p.connected)
          .map((p) => {
            const live = raceLiveMap[p.id];
            return {
              id: p.id,
              name: p.name,
              alive: live ? live.alive : p.alive,
              hearts: live ? live.hearts : p.hearts,
              distance: live ? live.distance : p.distance,
              score: live ? live.score : p.score,
            };
          })
          .sort((a, b) => {
            if (a.alive !== b.alive) return a.alive ? -1 : 1;
            return b.distance - a.distance;
          });
        return (
          <div className="pointer-events-none fixed safe-top-24 left-3 sm:left-6 z-20 w-44 sm:w-52 rounded-xl border border-cyan-400/35 bg-slate-950/85 px-3 py-2 shadow-xl">
            <div className="mb-1 flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-cyan-300">
              <span>Live Race</span>
              <span className="font-score text-slate-400">{raceRoom.code}</span>
            </div>
            <ul className="space-y-1">
              {ranked.map((r, idx) => {
                const isMe = r.id === racePlayerId;
                return (
                  <li
                    key={r.id}
                    className={`flex items-center justify-between gap-2 text-[11px] sm:text-xs ${
                      isMe ? 'font-extrabold text-emerald-300' : 'text-slate-200'
                    } ${!r.alive ? 'opacity-50 line-through' : ''}`}
                  >
                    <span className="truncate">
                      #{idx + 1} {r.name}
                    </span>
                    <span className="font-score shrink-0 text-[10px] text-rose-300">
                      {r.alive ? `${r.hearts}♥` : 'OUT'}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })()}

      {/* SUBTLE IN-GAME SING-ALONG LYRIC CUE */}
      {isAuthenticated &&
        hud.phase === 'playing' &&
        !hud.paused &&
        audioSettings.showLyrics &&
        nowPlaying.active &&
        nowPlaying.lyric && (
          <div className="pointer-events-none fixed bottom-9 sm:bottom-11 left-1/2 z-10 -translate-x-1/2 max-w-[90vw] px-3 py-1 rounded-lg bg-slate-950/65 text-center">
            <span className="font-display text-xs sm:text-sm font-bold text-amber-200 drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)] whitespace-nowrap">
              ♪ {nowPlaying.lyric} ♪
            </span>
          </div>
        )}

      {/* LIVE SPECTATING BAR (eliminated during multiplayer race while rivals still run) */}
      {isAuthenticated && hud.phase === 'gameover' && raceRoom?.status === 'racing' && hud.canSpectate && (
        <div className="fixed bottom-6 left-1/2 z-30 -translate-x-1/2 w-[calc(100%-2rem)] max-w-md">
          <div className="rounded-2xl border border-cyan-400/50 bg-slate-950/92 px-4 py-3.5 shadow-2xl">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest text-cyan-300">
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  Live Spectating · Eliminated
                </div>
                <div className="font-display text-base font-extrabold text-white truncate">
                  {hud.spectateTargetName ?? 'Rival Runner'}
                </div>
                <div className="font-score text-[11px] text-slate-400">
                  Your Score: {hud.score.toLocaleString()} · +{hud.coins} Coins
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => engineRef.current?.cycleSpectator()}
                  className="rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-3 py-2 font-display text-xs font-bold text-cyan-200 hover:bg-cyan-500/25 cursor-pointer whitespace-nowrap"
                >
                  Next Rival
                </button>
                {isAiRaceRef.current && (
                  <button
                    type="button"
                    onClick={finishAiRace}
                    className="rounded-xl border border-amber-400/45 bg-amber-500/15 px-3 py-2 font-display text-xs font-bold text-amber-200 hover:bg-amber-500/25 cursor-pointer whitespace-nowrap"
                  >
                    Results
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleLeaveRaceRoom}
                  className="rounded-xl border border-white/15 bg-slate-900 px-3 py-2 font-display text-xs font-bold text-slate-200 hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  Leave
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* GAME OVER SCREEN (solo OR waiting for race winner when not spectating) */}
      {isAuthenticated &&
        hud.phase === 'gameover' &&
        raceRoom?.status !== 'finished' &&
        !(raceRoom?.status === 'racing' && hud.canSpectate) && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/80 p-5">
          <div className="w-full max-w-md rounded-2xl border border-rose-500/35 bg-slate-950/95 p-7 sm:p-8 text-center shadow-2xl">
            {isNewGlobalLeader && (
              <div className="mb-3 inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-slate-950 shadow-lg">
                <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                New Global Leader · #1
              </div>
            )}
            {newTrophyNames.length > 0 && (
              <div className="mb-3 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-xs font-bold text-amber-200">
                <Award className="mr-1.5 inline h-3.5 w-3.5" aria-hidden="true" />
                Trophy Unlocked: {newTrophyNames.join(' · ')}
              </div>
            )}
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
                <div className="text-xs font-medium text-slate-400">
                  {hud.closeCalls > 0 ? 'Close Calls' : 'Total Coin Bank'}
                </div>
                <div className="mt-1 font-score text-lg font-semibold text-amber-300">
                  {hud.closeCalls > 0 ? hud.closeCalls : hud.bankedCoins.toLocaleString()}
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
      {/* Optional On-Screen Touch Steer Buttons (enabled in Settings) */}
      {hud.phase === 'playing' && !hud.paused && cosmeticsState.onScreenControls && (
        <div className="pointer-events-none fixed inset-x-0 bottom-5 z-20 flex items-end justify-between px-4 sm:px-6">
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onPointerDown={() => engineRef.current?.moveLane(-1)}
              aria-label="Move left"
              className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/25 bg-slate-950/75 text-white active:scale-90 active:bg-emerald-500/40"
            >
              <ChevronLeft className="h-7 w-7" aria-hidden="true" />
            </button>
            <button
              type="button"
              onPointerDown={() => engineRef.current?.moveLane(1)}
              aria-label="Move right"
              className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/25 bg-slate-950/75 text-white active:scale-90 active:bg-emerald-500/40"
            >
              <ChevronRight className="h-7 w-7" aria-hidden="true" />
            </button>
          </div>
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onPointerDown={() => engineRef.current?.slide()}
              aria-label="Slide"
              className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/25 bg-slate-950/75 text-amber-300 active:scale-90 active:bg-amber-500/40"
            >
              <ChevronDown className="h-7 w-7" aria-hidden="true" />
            </button>
            <button
              type="button"
              onPointerDown={() => engineRef.current?.jump()}
              aria-label="Jump"
              className="flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-300/40 bg-slate-950/75 text-cyan-300 active:scale-90 active:bg-cyan-500/40"
            >
              <ChevronUp className="h-7 w-7" aria-hidden="true" />
            </button>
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
          onTrackChange={handleTrackChange}
          onToggleLyrics={handleToggleLyrics}
          onToggleMute={toggleMute}
          onClose={handleCloseAudioModal}
          onRestart={hud.phase === 'playing' && hud.paused ? handlePlay : undefined}
          onHome={hud.phase === 'playing' && hud.paused ? handleHome : undefined}
          customAudioName={nowPlaying.isCustom ? nowPlaying.title : null}
          onCustomFileSelect={handleCustomFileSelect}
          onClearCustomAudio={handleClearCustomAudio}
          onScreenControls={cosmeticsState.onScreenControls}
          onToggleOnScreenControls={handleToggleOnScreenControls}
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

      {/* DAILY CHALLENGE & MISSIONS MODAL */}
      {isAuthenticated && missionsOpen && (
        <MissionsModal
          state={missionsState}
          onClaimMission={handleClaimMission}
          onClaimChallenge={handleClaimDailyChallenge}
          onClaimAllClear={handleClaimAllClear}
          onClose={() => setMissionsOpen(false)}
        />
      )}

      {/* ACHIEVEMENTS TROPHY ROOM MODAL */}
      {isAuthenticated && trophiesOpen && (
        <TrophyRoomModal
          state={achievementsState}
          onClaim={handleClaimAchievement}
          onClose={() => setTrophiesOpen(false)}
        />
      )}

      {/* 7-DAY LOGIN STREAK BONUS CALENDAR */}
      {isAuthenticated && streakOpen && (
        <LoginStreakModal
          streakState={loginStreakState}
          lastClaimedReward={lastStreakReward}
          onClaim={handleClaimStreakReward}
          onClose={() => {
            setStreakOpen(false);
            setLastStreakReward(null);
          }}
        />
      )}

      {/* MULTIPLAYER RACE LOBBY MODAL */}
      {isAuthenticated && raceOpen && (!raceRoom || raceRoom.status === 'lobby') && (
        <RaceLobbyModal
          room={raceRoom}
          playerId={racePlayerId}
          publicRooms={publicRooms}
          initialJoinCode={raceJoinCode}
          connecting={raceConnecting}
          error={raceError}
          needsAuth={raceNeedsAuth}
          transport={raceTransport}
          onRequestSignIn={() => {
            setRaceOpen(false);
            handleRequestSignIn();
          }}
          onCreateRoom={(isPublic) => void handleCreateRaceRoom(isPublic)}
          onStartAiRace={handleStartAiRace}
          onQuickMatch={() => void handleQuickMatch()}
          onRefreshPublicRooms={handleRefreshPublicRooms}
          onJoinRoom={(code) => void handleJoinRaceRoom(code)}
          onToggleReady={(ready) => raceClientRef.current?.setReady(ready)}
          onStartRace={() => raceClientRef.current?.startRace()}
          onLeaveRoom={handleLeaveRaceRoom}
          onClose={() => setRaceOpen(false)}
        />
      )}

      {/* MULTIPLAYER RACE PODIUM / RESULTS MODAL */}
      {isAuthenticated && raceRoom?.status === 'finished' && (() => {
        const sorted = [...raceRoom.players].sort((a, b) => (a.placement ?? 99) - (b.placement ?? 99));
        const iWon = raceRoom.winnerId !== null && raceRoom.winnerId === racePlayerId;
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-5"
            role="dialog"
            aria-modal="true"
          >
            <div className="w-full max-w-md rounded-2xl border border-amber-400/40 bg-slate-950 p-6 sm:p-7 text-center shadow-2xl">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-300">
                <Crown className="h-7 w-7" aria-hidden="true" />
              </div>
              <div className="mt-2 text-xs font-extrabold uppercase tracking-widest text-cyan-300">
                Race Complete · Room {raceRoom.code}
              </div>
              <h2 className="mt-1 font-display text-3xl font-extrabold text-white">
                {iWon ? 'You Won the Race!' : 'Race Finished!'}
              </h2>

              <ol className="mt-5 space-y-2 text-left">
                {sorted.map((p, idx) => {
                  const place = p.placement ?? idx + 1;
                  const isMe = p.id === racePlayerId;
                  const badgeClass =
                    place === 1
                      ? 'bg-amber-400 text-slate-950'
                      : place === 2
                        ? 'bg-slate-200 text-slate-950'
                        : 'bg-slate-800 text-slate-300';
                  return (
                    <li
                      key={p.id}
                      className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 ${
                        isMe
                          ? 'border-emerald-400/60 bg-emerald-950/40'
                          : 'border-white/10 bg-slate-900/90'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-score text-xs font-bold ${badgeClass}`}>
                          {place}
                        </span>
                        <span className="truncate font-display text-sm font-bold text-white">
                          {p.name}
                          {isMe && (
                            <span className="ml-1.5 text-[10px] font-bold uppercase text-emerald-300">
                              You
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-score text-sm font-bold text-amber-300 tabular-nums">
                          {p.score.toLocaleString()} PTS
                        </div>
                        <div className="text-[10px] text-slate-400 tabular-nums">
                          {Math.round(p.distance)}m · {p.coins} coins
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>

              <div className="mt-6 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleLeaveRaceRoom}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-slate-900 px-3 py-3.5 font-display text-sm font-bold text-white hover:bg-slate-800 cursor-pointer"
                >
                  <Home className="h-4 w-4" aria-hidden="true" />
                  Home
                </button>
                <button
                  type="button"
                  onClick={handleRaceRematch}
                  className="flex-[1.3] inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-3.5 font-display text-sm font-extrabold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Rematch
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* SHAREABLE SCORE CARD MODAL */}
      {isAuthenticated && scoreCardOpen && lastRunSummary && (
        <ScoreCardModal
          summary={lastRunSummary}
          playerName={displayName}
          onClose={() => setScoreCardOpen(false)}
        />
      )}

      {/* GAME GUIDE MODAL */}
      {isAuthenticated && guideOpen && (
        <GameGuideModal onClose={() => setGuideOpen(false)} />
      )}
    </div>
  );
}
