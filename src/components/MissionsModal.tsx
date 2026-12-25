import { Check, Coins, Flame, Gift, ListChecks, Sparkles, X } from 'lucide-react';
import {
  ALL_CLEAR_BONUS_COINS,
  DailyMissionsState,
  MissionDifficulty,
} from '../game/progression';

interface MissionsModalProps {
  state: DailyMissionsState;
  onClaimMission: (missionId: string) => void;
  onClaimChallenge: () => void;
  onClaimAllClear: () => void;
  onClose: () => void;
}

const DIFFICULTY_META: Record<
  MissionDifficulty,
  { label: string; badge: string; bar: string }
> = {
  easy: {
    label: 'Easy',
    badge: 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40',
    bar: 'bg-emerald-400',
  },
  exciting: {
    label: 'Exciting',
    badge: 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40',
    bar: 'bg-cyan-400',
  },
  hard: {
    label: 'Hard',
    badge: 'bg-rose-500/20 text-rose-200 border border-rose-400/45',
    bar: 'bg-rose-400',
  },
};

export function MissionsModal({
  state,
  onClaimMission,
  onClaimChallenge,
  onClaimAllClear,
  onClose,
}: MissionsModalProps) {
  const challenge = state.dailyChallenge;
  const challengeDone = challenge.progress >= challenge.target;
  const challengeReady = challengeDone && !challenge.claimed;
  const challengePct = Math.max(0, Math.min(100, (challenge.progress / challenge.target) * 100));

  const allMissionsDone = state.missions.every((m) => m.progress >= m.target);
  const allClearReady = allMissionsDone && !state.allClearClaimed;
  const claimedMissionsCount = state.missions.filter((m) => m.claimed).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/88 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="missions-title"
    >
      <div className="flex max-h-[88vh] w-full max-w-lg flex-col rounded-2xl border border-white/15 bg-slate-950 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300">
              <ListChecks className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="missions-title"
                className="font-display text-lg font-extrabold text-white leading-tight"
              >
                Daily Challenge & Missions
              </h2>
              <p className="text-xs text-slate-400">
                Easy · Exciting · Hard · Resets daily (UTC)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close daily missions"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-slate-900 text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto space-y-4 p-5">
          {/* Featured Daily Challenge Card */}
          <div
            className={`rounded-2xl border p-4 shadow-lg ${
              challengeReady
                ? 'border-amber-400 bg-gradient-to-br from-amber-500/25 via-purple-950/35 to-slate-900'
                : 'border-violet-400/45 bg-gradient-to-br from-violet-950/60 via-slate-900 to-slate-950'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-violet-500/25 border border-violet-400/50 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-violet-200">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Daily Challenge
              </span>

              <div className="flex items-center gap-2">
                {state.challengeStreak > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-orange-500/20 px-2 py-0.5 text-[10px] font-bold text-orange-300">
                    <Flame className="h-3 w-3" aria-hidden="true" />
                    {state.challengeStreak}d streak
                  </span>
                )}
                <span className="inline-flex items-center gap-1 rounded-lg bg-amber-400/20 px-2.5 py-0.5 font-score text-xs font-bold text-amber-300">
                  <Coins className="h-3.5 w-3.5" aria-hidden="true" />+{challenge.reward}
                </span>
              </div>
            </div>

            <div className="font-display text-base font-extrabold text-white">
              {challenge.title}
            </div>
            <p className="mt-0.5 text-xs text-slate-300">{challenge.tagline}</p>

            <div className="mt-3 flex items-center justify-between text-[11px] font-score text-slate-300 mb-1">
              <span>
                {challenge.progress.toLocaleString()} / {challenge.target.toLocaleString()}
              </span>
              <span className={challengeDone ? 'text-amber-300 font-bold' : 'text-slate-400'}>
                {Math.round(challengePct)}%
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full transition-[width] duration-300 ${
                  challengeDone
                    ? 'bg-gradient-to-r from-amber-400 to-yellow-300'
                    : 'bg-gradient-to-r from-violet-400 to-cyan-400'
                }`}
                style={{ width: `${challengePct}%` }}
              />
            </div>

            {challengeReady && (
              <button
                type="button"
                onClick={onClaimChallenge}
                className="mt-3 w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2.5 font-display text-xs font-extrabold text-slate-950 hover:bg-amber-300 active:scale-[0.99] transition-all cursor-pointer"
              >
                <Coins className="h-4 w-4" aria-hidden="true" />
                Claim Daily Challenge (+{challenge.reward} Coins)
              </button>
            )}
            {challenge.claimed && (
              <div className="mt-2.5 inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Challenge Completed Today!
              </div>
            )}
          </div>

          {/* 3 Tiered Daily Missions */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400 px-0.5">
              <span>Daily Missions ({claimedMissionsCount}/3 claimed)</span>
              <span>All-3 Bonus: +{ALL_CLEAR_BONUS_COINS}</span>
            </div>

            {state.missions.map((mission) => {
              const pct = Math.max(0, Math.min(100, (mission.progress / mission.target) * 100));
              const done = mission.progress >= mission.target;
              const canClaim = done && !mission.claimed;
              const meta = DIFFICULTY_META[mission.difficulty];

              return (
                <div
                  key={mission.id}
                  className={`rounded-xl border p-4 ${
                    mission.claimed
                      ? 'border-white/5 bg-slate-900/50 opacity-70'
                      : canClaim
                        ? 'border-amber-400/60 bg-amber-950/20'
                        : 'border-white/10 bg-slate-900/90'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${meta.badge}`}
                        >
                          {meta.label}
                        </span>
                      </div>
                      <div className="font-display text-sm font-bold text-white leading-snug">
                        {mission.title}
                      </div>
                      <div className="mt-0.5 font-score text-xs text-slate-400">
                        {mission.progress.toLocaleString()} / {mission.target.toLocaleString()}
                      </div>
                    </div>

                    <div className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-400/15 px-2.5 py-1 font-score text-xs font-bold text-amber-300">
                      <Coins className="h-3.5 w-3.5" aria-hidden="true" />+{mission.reward}
                    </div>
                  </div>

                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-[width] duration-300 ${
                        mission.claimed
                          ? 'bg-emerald-500/60'
                          : canClaim
                            ? 'bg-amber-400'
                            : meta.bar
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  {canClaim && (
                    <button
                      type="button"
                      onClick={() => onClaimMission(mission.id)}
                      className="mt-3 w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 font-display text-xs font-extrabold text-slate-950 hover:bg-amber-300 active:scale-[0.99] transition-all cursor-pointer"
                    >
                      <Coins className="h-4 w-4" aria-hidden="true" />
                      Claim +{mission.reward} Coins
                    </button>
                  )}

                  {mission.claimed && (
                    <div className="mt-2.5 inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Claimed
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* All-Clear Bonus Chest */}
          <div
            className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 ${
              state.allClearClaimed
                ? 'border-emerald-500/30 bg-emerald-950/25'
                : allClearReady
                  ? 'border-amber-400 bg-amber-950/30'
                  : 'border-white/10 bg-slate-900/70'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Gift
                className={`h-5 w-5 shrink-0 ${
                  allClearReady ? 'text-amber-300' : 'text-emerald-400'
                }`}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <div className="font-display text-xs font-extrabold text-white">
                  All-3 Missions Bonus Chest
                </div>
                <div className="text-[11px] text-slate-400">
                  Finish Easy, Exciting &amp; Hard for +{ALL_CLEAR_BONUS_COINS} bonus coins
                </div>
              </div>
            </div>

            {state.allClearClaimed ? (
              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-emerald-400">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Done
              </span>
            ) : allClearReady ? (
              <button
                type="button"
                onClick={onClaimAllClear}
                className="shrink-0 rounded-lg bg-amber-400 px-3 py-1.5 font-display text-xs font-extrabold text-slate-950 hover:bg-amber-300 cursor-pointer"
              >
                Claim +{ALL_CLEAR_BONUS_COINS}
              </button>
            ) : (
              <span className="font-score text-xs font-bold text-slate-500 shrink-0">
                {state.missions.filter((m) => m.progress >= m.target).length}/3
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
