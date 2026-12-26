import { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Coins,
  Crown,
  Flame,
  Gift,
  Magnet,
  Snowflake,
  X,
  Zap,
} from 'lucide-react';
import type { PowerUpKind } from '../game/CampusRunnerEngine';
import {
  formatTimeUntilNextUtcDay,
  getLoginStreakStatus,
  getPowerUpDisplayName,
  LOGIN_STREAK_REWARDS,
  type LoginStreakRewardDef,
  type LoginStreakState,
} from '../game/loginStreak';

interface LoginStreakModalProps {
  streakState: LoginStreakState;
  lastClaimedReward: LoginStreakRewardDef | null;
  onClaim: () => void;
  onClose: () => void;
}

function PowerUpChip({ kind, count = 1 }: { kind: PowerUpKind; count?: number }) {
  if (kind === 'speed') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-cyan-400/35 bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-bold text-cyan-200 whitespace-nowrap">
        <Zap className="h-3 w-3 text-cyan-300 fill-cyan-300 shrink-0" aria-hidden="true" />
        {count > 1 ? `${count}× ` : ''}Energy
      </span>
    );
  }
  if (kind === 'magnet') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-rose-400/35 bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-bold text-rose-200 whitespace-nowrap">
        <Magnet className="h-3 w-3 text-rose-300 shrink-0" aria-hidden="true" />
        {count > 1 ? `${count}× ` : ''}Magnet
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-sky-400/35 bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold text-sky-200 whitespace-nowrap">
      <Snowflake className="h-3 w-3 text-sky-300 shrink-0" aria-hidden="true" />
      {count > 1 ? `${count}× ` : ''}Freeze
    </span>
  );
}

function groupPowerUps(items: PowerUpKind[]): { kind: PowerUpKind; count: number }[] {
  const counts = new Map<PowerUpKind, number>();
  for (const item of items) {
    counts.set(item, (counts.get(item) ?? 0) + 1);
  }
  return Array.from(counts.entries()).map(([kind, count]) => ({ kind, count }));
}

export function LoginStreakModal({
  streakState,
  lastClaimedReward,
  onClaim,
  onClose,
}: LoginStreakModalProps) {
  const status = getLoginStreakStatus(streakState);
  const [countdown, setCountdown] = useState(formatTimeUntilNextUtcDay);

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown(formatTimeUntilNextUtcDay());
    }, 30_000);
    return () => window.clearInterval(id);
  }, []);

  const stashGrouped = groupPowerUps(streakState.powerUpStash);
  const todayReward = status.canClaimToday
    ? LOGIN_STREAK_REWARDS[status.nextClaimDay - 1]
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/86 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="streak-modal-title"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-amber-400/25 bg-[#0f141b] shadow-[0_24px_64px_rgba(0,0,0,0.8)] overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300 border border-amber-400/35">
              <Flame className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-300">
                Daily Visit Bonus
              </div>
              <h2
                id="streak-modal-title"
                className="font-display text-xl sm:text-2xl font-extrabold text-white leading-tight"
              >
                7-Day Login Streak
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close login streak calendar"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-slate-900 text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Status / Celebration Banner */}
          {lastClaimedReward ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-400/45 bg-emerald-950/40 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <Check className="h-5 w-5 text-emerald-400 shrink-0" aria-hidden="true" />
                <div className="text-xs sm:text-sm font-bold text-emerald-200">
                  Claimed Day {lastClaimedReward.day}: +{lastClaimedReward.coins} Coins
                  {lastClaimedReward.powerUps.length > 0 &&
                    ` + ${lastClaimedReward.powerUps.map(getPowerUpDisplayName).join(', ')}`}
                </div>
              </div>
              <span className="text-[11px] font-semibold text-emerald-300">
                Loaded for next run!
              </span>
            </div>
          ) : status.streakResetNotice ? (
            <div className="rounded-xl border border-amber-400/35 bg-amber-950/30 px-4 py-2.5 text-xs text-amber-200">
              You missed a day, so your streak restarted at <strong>Day 1</strong>. Check in daily to reach the Day 7 Jackpot!
            </div>
          ) : null}

          {/* Days 1-6 Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {LOGIN_STREAK_REWARDS.slice(0, 6).map((def) => {
              const isClaimed = def.day <= status.completedDays;
              const isTodayReady = status.canClaimToday && def.day === status.nextClaimDay;
              const grouped = groupPowerUps(def.powerUps);

              return (
                <div
                  key={def.day}
                  className={`relative flex flex-col justify-between rounded-xl border p-3 transition-colors ${
                    isTodayReady
                      ? 'border-amber-400 bg-amber-500/15 shadow-[0_0_24px_rgba(251,191,36,0.18)]'
                      : isClaimed
                        ? 'border-emerald-400/40 bg-emerald-950/25'
                        : 'border-white/10 bg-slate-900/80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[11px] font-extrabold uppercase tracking-wider ${
                        isTodayReady
                          ? 'text-amber-300'
                          : isClaimed
                            ? 'text-emerald-300'
                            : 'text-slate-400'
                      }`}
                    >
                      Day {def.day}
                    </span>
                    {isClaimed ? (
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-slate-950">
                        <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
                      </span>
                    ) : isTodayReady ? (
                      <span className="rounded-md bg-amber-400 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-slate-950">
                        Today
                      </span>
                    ) : (
                      <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500">
                        {def.rarity}
                      </span>
                    )}
                  </div>

                  <div className="mt-2.5 flex items-center gap-1.5">
                    <Coins className="h-4 w-4 text-amber-400 shrink-0" aria-hidden="true" />
                    <span className="font-score text-lg font-extrabold text-amber-300 tabular-nums">
                      +{def.coins}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap gap-1 min-h-[22px]">
                    {grouped.length > 0 ? (
                      grouped.map((g) => (
                        <PowerUpChip key={g.kind} kind={g.kind} count={g.count} />
                      ))
                    ) : (
                      <span className="text-[10px] font-medium text-slate-400">
                        Starter coin boost
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Day 7 Mega Jackpot Feature Card */}
          {(() => {
            const d7 = LOGIN_STREAK_REWARDS[6];
            const isClaimed = d7.day <= status.completedDays;
            const isTodayReady = status.canClaimToday && d7.day === status.nextClaimDay;
            const grouped = groupPowerUps(d7.powerUps);
            return (
              <div
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border p-4 ${
                  isTodayReady
                    ? 'border-amber-400 bg-gradient-to-r from-amber-500/20 via-amber-500/10 to-emerald-500/15 shadow-[0_0_28px_rgba(251,191,36,0.22)]'
                    : isClaimed
                      ? 'border-emerald-400/50 bg-emerald-950/35'
                      : 'border-amber-400/35 bg-gradient-to-r from-slate-900 via-amber-950/25 to-slate-900'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-slate-950">
                    <Crown className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                        Day 7 · Mega Jackpot
                      </span>
                      {isClaimed && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                          <Check className="h-3 w-3" aria-hidden="true" />
                          Claimed
                        </span>
                      )}
                      {isTodayReady && (
                        <span className="rounded-md bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-slate-950">
                          Ready!
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 font-score text-xl font-extrabold text-amber-300 tabular-nums">
                        <Coins className="h-5 w-5 text-amber-400" aria-hidden="true" />
                        +{d7.coins} Coins
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {grouped.map((g) => (
                          <PowerUpChip key={g.kind} kind={g.kind} count={g.count} />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Ready Power-Up Stash */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-900/75 px-3.5 py-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
              <Gift className="h-4 w-4 text-cyan-300 shrink-0" aria-hidden="true" />
              <span>Bonus power-ups ready for your next run:</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {stashGrouped.length > 0 ? (
                stashGrouped.map((g) => (
                  <PowerUpChip key={g.kind} kind={g.kind} count={g.count} />
                ))
              ) : (
                <span className="text-[11px] font-medium text-slate-500">
                  None yet — claim Day 2+!
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Footer Action */}
        <div className="border-t border-white/10 px-5 py-4 bg-slate-950/60">
          {todayReward ? (
            <button
              type="button"
              onClick={onClaim}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3.5 font-display text-sm sm:text-base font-extrabold text-slate-950 hover:bg-amber-300 active:scale-[0.99] transition-all cursor-pointer shadow-[0_8px_24px_rgba(251,191,36,0.3)]"
            >
              <Gift className="h-5 w-5" aria-hidden="true" />
              Claim Day {todayReward.day} Reward · +{todayReward.coins} Coins
              {todayReward.powerUps.length > 0 ? ` + ${todayReward.powerUps.length} Boost${todayReward.powerUps.length > 1 ? 's' : ''}` : ''}
            </button>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300">
                <Clock className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
                Next reward unlocks in <strong className="font-score text-white">{countdown}</strong>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center justify-center rounded-xl bg-emerald-500 px-6 py-2.5 font-display text-sm font-extrabold text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
