import { Check, Coins, ListChecks, X } from 'lucide-react';
import { DailyMissionsState } from '../game/progression';

interface MissionsModalProps {
  state: DailyMissionsState;
  onClaim: (missionId: string) => void;
  onClose: () => void;
}

export function MissionsModal({ state, onClaim, onClose }: MissionsModalProps) {
  const readyCount = state.missions.filter((m) => !m.claimed && m.progress >= m.target).length;
  const completedCount = state.missions.filter((m) => m.claimed).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="missions-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-white/15 bg-slate-950 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300">
              <ListChecks className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="missions-title" className="font-display text-lg font-extrabold text-white leading-tight">
                Daily Missions
              </h2>
              <p className="text-xs text-slate-400">
                {completedCount}/3 claimed · Resets daily (UTC)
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

        {/* Mission Cards */}
        <div className="space-y-3 p-5">
          {readyCount > 0 && (
            <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-200">
              {readyCount} {readyCount === 1 ? 'reward is' : 'rewards are'} ready to claim!
            </div>
          )}

          {state.missions.map((mission) => {
            const pct = Math.max(0, Math.min(100, (mission.progress / mission.target) * 100));
            const done = mission.progress >= mission.target;
            const canClaim = done && !mission.claimed;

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
                    <div className="font-display text-sm font-bold text-white leading-snug">
                      {mission.title}
                    </div>
                    <div className="mt-1 font-score text-xs text-slate-400">
                      {mission.progress.toLocaleString()} / {mission.target.toLocaleString()}
                    </div>
                  </div>

                  <div className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-400/15 px-2.5 py-1 font-score text-xs font-bold text-amber-300">
                    <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                    +{mission.reward}
                  </div>
                </div>

                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-[width] duration-300 ${
                      mission.claimed
                        ? 'bg-emerald-500/60'
                        : canClaim
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                {canClaim && (
                  <button
                    type="button"
                    onClick={() => onClaim(mission.id)}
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
      </div>
    </div>
  );
}
