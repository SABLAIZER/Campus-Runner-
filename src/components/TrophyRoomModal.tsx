import { useState } from 'react';
import {
  Award,
  Check,
  Coins,
  Crown,
  Flame,
  Gift,
  Lock,
  Shield,
  Sparkles,
  Timer,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import {
  ACHIEVEMENTS,
  AchievementDef,
  AchievementsState,
  AchievementTier,
  countClaimableAchievements,
  getAchievementProgress,
} from '../game/achievements';

interface TrophyRoomModalProps {
  state: AchievementsState;
  onClaim: (achievementId: string) => void;
  onClose: () => void;
}

type TrophyFilter = 'all' | 'ready' | 'unlocked' | 'locked';

const TIER_STYLES: Record<
  AchievementTier,
  { label: string; badge: string; border: string; bar: string; iconBg: string }
> = {
  bronze: {
    label: 'Bronze',
    badge: 'bg-orange-900/60 text-orange-200 border border-orange-500/40',
    border: 'border-orange-500/30',
    bar: 'bg-orange-400',
    iconBg: 'bg-orange-500/20 text-orange-300',
  },
  silver: {
    label: 'Silver',
    badge: 'bg-slate-700/70 text-slate-100 border border-slate-400/40',
    border: 'border-slate-400/35',
    bar: 'bg-slate-200',
    iconBg: 'bg-slate-300/20 text-slate-100',
  },
  gold: {
    label: 'Gold',
    badge: 'bg-amber-500/20 text-amber-200 border border-amber-400/50',
    border: 'border-amber-400/45',
    bar: 'bg-amber-400',
    iconBg: 'bg-amber-400/20 text-amber-300',
  },
  platinum: {
    label: 'Platinum',
    badge: 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/50',
    border: 'border-cyan-400/50',
    bar: 'bg-cyan-300',
    iconBg: 'bg-cyan-400/20 text-cyan-200',
  },
};

function renderAchievementIcon(metric: AchievementDef['metric']) {
  switch (metric) {
    case 'totalTrotros':
      return <Shield className="h-5 w-5" aria-hidden="true" />;
    case 'totalSeconds':
    case 'longestRun':
      return <Timer className="h-5 w-5" aria-hidden="true" />;
    case 'totalCoins':
      return <Coins className="h-5 w-5" aria-hidden="true" />;
    case 'totalGifts':
      return <Gift className="h-5 w-5" aria-hidden="true" />;
    case 'totalPowerUps':
      return <Zap className="h-5 w-5" aria-hidden="true" />;
    case 'bestCombo':
      return <Flame className="h-5 w-5" aria-hidden="true" />;
    case 'raceWins':
      return <Crown className="h-5 w-5" aria-hidden="true" />;
    case 'bestScore':
      return <Trophy className="h-5 w-5" aria-hidden="true" />;
    default:
      return <Sparkles className="h-5 w-5" aria-hidden="true" />;
  }
}

function formatStatValue(val: number, unit?: string): string {
  if (unit === 's') {
    const mins = Math.floor(val / 60);
    const secs = val % 60;
    if (mins > 0) return `${mins}m ${secs.toString().padStart(2, '0')}s`;
    return `${val}s`;
  }
  if (unit === 'x') return `x${val}`;
  return val.toLocaleString();
}

export function TrophyRoomModal({ state, onClaim, onClose }: TrophyRoomModalProps) {
  const [filter, setFilter] = useState<TrophyFilter>('all');

  const unlockedCount = ACHIEVEMENTS.filter(
    (def) => getAchievementProgress(def, state.stats) >= def.target,
  ).length;
  const readyCount = countClaimableAchievements(state);
  const overallPct = Math.round((unlockedCount / ACHIEVEMENTS.length) * 100);

  const visible = ACHIEVEMENTS.filter((def) => {
    const done = getAchievementProgress(def, state.stats) >= def.target;
    const claimed = state.claimedIds.includes(def.id);
    if (filter === 'ready') return done && !claimed;
    if (filter === 'unlocked') return done;
    if (filter === 'locked') return !done;
    return true;
  });

  const filters: { id: TrophyFilter; label: string }[] = [
    { id: 'all', label: `All (${ACHIEVEMENTS.length})` },
    { id: 'ready', label: `Ready (${readyCount})` },
    { id: 'unlocked', label: `Unlocked (${unlockedCount})` },
    { id: 'locked', label: `Locked (${ACHIEVEMENTS.length - unlockedCount})` },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/88 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="trophy-room-title"
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col rounded-2xl border border-amber-400/30 bg-slate-950 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300">
              <Award className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="trophy-room-title"
                className="font-display text-lg sm:text-xl font-extrabold text-white leading-tight"
              >
                Trophy Room
              </h2>
              <p className="text-xs text-slate-400">
                {unlockedCount}/{ACHIEVEMENTS.length} milestones unlocked · {overallPct}% complete
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close trophy room"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-slate-900 text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Career Highlights Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 border-b border-white/10 bg-slate-900/60 px-5 py-3 text-center">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Trotros Dodged
            </div>
            <div className="font-score text-base font-bold text-amber-300 tabular-nums">
              {state.stats.totalTrotros.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Time Survived
            </div>
            <div className="font-score text-base font-bold text-emerald-300 tabular-nums">
              {formatStatValue(state.stats.totalSeconds, 's')}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Gifts Opened
            </div>
            <div className="font-score text-base font-bold text-cyan-300 tabular-nums">
              {state.stats.totalGifts.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Best Run
            </div>
            <div className="font-score text-base font-bold text-white tabular-nums">
              {state.stats.bestScore.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Overall Progress Bar + Filter Tabs */}
        <div className="border-b border-white/10 px-5 py-3 space-y-2.5">
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-[width] duration-300"
              style={{ width: `${overallPct}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {filters.map((f) => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-amber-400 text-slate-950'
                      : 'border border-white/10 bg-slate-900 text-slate-300 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Trophy Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {visible.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">
              No trophies in this category yet. Keep running!
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {visible.map((def) => {
                const progress = getAchievementProgress(def, state.stats);
                const done = progress >= def.target;
                const claimed = state.claimedIds.includes(def.id);
                const canClaim = done && !claimed;
                const pct = Math.max(0, Math.min(100, (progress / def.target) * 100));
                const style = TIER_STYLES[def.tier];

                return (
                  <div
                    key={def.id}
                    className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                      canClaim
                        ? 'border-amber-400 bg-amber-950/25 shadow-lg'
                        : done
                          ? `${style.border} bg-slate-900/90`
                          : 'border-white/10 bg-slate-900/55 opacity-85'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2.5">
                        <span
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                            done ? style.iconBg : 'bg-slate-800 text-slate-500'
                          }`}
                        >
                          {done ? (
                            renderAchievementIcon(def.metric)
                          ) : (
                            <Lock className="h-4 w-4" aria-hidden="true" />
                          )}
                        </span>

                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${style.badge}`}>
                            {style.label}
                          </span>
                          <span className="inline-flex items-center gap-1 font-score text-xs font-bold text-amber-300">
                            <Coins className="h-3 w-3" aria-hidden="true" />+{def.reward}
                          </span>
                        </div>
                      </div>

                      <h3 className="mt-3 font-display text-sm font-extrabold text-white leading-snug">
                        {def.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-400 leading-relaxed">
                        {def.description}
                      </p>
                    </div>

                    <div className="mt-3">
                      <div className="flex items-center justify-between text-[11px] font-score text-slate-300 mb-1">
                        <span>
                          {formatStatValue(progress, def.unit)} / {formatStatValue(def.target, def.unit)}
                        </span>
                        <span className={done ? 'text-emerald-300 font-bold' : 'text-slate-400'}>
                          {Math.round(pct)}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className={`h-full rounded-full transition-[width] duration-300 ${
                            done ? style.bar : 'bg-slate-600'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      {canClaim && (
                        <button
                          type="button"
                          onClick={() => onClaim(def.id)}
                          className="mt-3 w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-400 px-3 py-2 font-display text-xs font-extrabold text-slate-950 hover:bg-amber-300 active:scale-[0.99] transition-all cursor-pointer"
                        >
                          <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                          Claim +{def.reward} Coins
                        </button>
                      )}

                      {claimed && (
                        <div className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Trophy Claimed
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
