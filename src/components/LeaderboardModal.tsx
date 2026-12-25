import { useEffect, useState } from 'react';
import { Crown, LogIn, RefreshCw, Trophy, X } from 'lucide-react';
import { LeaderboardEntry, subscribeGlobalLeaderboard } from '../game/leaderboard';
import { CHARACTER_SKINS } from '../game/skins';

interface LeaderboardModalProps {
  currentUid: string | null;
  isGuest: boolean;
  onSignInPrompt: () => void;
  onClose: () => void;
}

const SKIN_NAME_BY_ID = new Map(CHARACTER_SKINS.map((s) => [s.id, s.name]));

function getInitials(name: string): string {
  return (
    name
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || 'SR'
  );
}

export function LeaderboardModal({
  currentUid,
  isGuest,
  onSignInPrompt,
  onClose,
}: LeaderboardModalProps) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [failedAvatars, setFailedAvatars] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setLoading(true);
    setError(null);

    const unsubscribe = subscribeGlobalLeaderboard(
      25,
      (rows) => {
        // Ensure highest score is always strictly first (tie-break: stable)
        const sorted = [...rows].sort((a, b) => b.bestScore - a.bestScore);
        setEntries(sorted);
        setLoading(false);
        setError(null);
      },
      (err) => {
        console.error('Leaderboard live error:', err);
        const raw = err instanceof Error ? err.message : String(err);
        if (/Quota exceeded/i.test(raw)) {
          setError('Leaderboard daily quota reached. Please check back tomorrow.');
        } else if (/offline|unavailable|network/i.test(raw)) {
          setError('You appear offline. Check your connection and try again.');
        } else if (/permission|insufficient/i.test(raw)) {
          setError('Rankings are temporarily blocked by database rules. Please try again shortly.');
        } else {
          setError('Could not load rankings right now. Please try again.');
        }
        setLoading(false);
      },
    );

    return () => {
      unsubscribe();
    };
  }, [refreshNonce]);

  const leader = entries.length > 0 ? entries[0] : null;
  const challengers = entries.slice(1);
  const myRankIndex = currentUid ? entries.findIndex((e) => e.uid === currentUid) : -1;
  const myRank = myRankIndex >= 0 ? myRankIndex + 1 : null;
  const pointsBehindLeader =
    leader && myRankIndex > 0 ? Math.max(0, leader.bestScore - entries[myRankIndex].bestScore) : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="leaderboard-title"
    >
      <div className="flex max-h-[86vh] w-full max-w-lg flex-col rounded-2xl border border-white/15 bg-slate-950 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
              <Trophy className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="leaderboard-title" className="font-display text-lg font-extrabold text-white leading-tight">
                Global Leaderboard
              </h2>
              <p className="flex items-center gap-1.5 text-xs text-slate-400">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
                Highest score leads the world · Live Top 25
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRefreshNonce((n) => n + 1)}
              disabled={loading}
              aria-label="Reconnect live leaderboard"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-slate-900 text-slate-300 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close leaderboard"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-slate-900 text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* My rank summary when ranked */}
        {myRank !== null && !loading && !error && (
          <div className="flex items-center justify-between gap-2 border-b border-emerald-400/20 bg-emerald-950/35 px-5 py-2.5 text-xs">
            <span className="font-semibold text-emerald-200">
              {myRank === 1
                ? 'You are the Global Leader (#1)!'
                : `Ranked #${myRank} · ${pointsBehindLeader.toLocaleString()} PTS behind #1`}
            </span>
            <span className="font-score font-bold text-amber-300 tabular-nums shrink-0">
              {entries[myRankIndex].bestScore.toLocaleString()} PTS
            </span>
          </div>
        )}

        {/* Guest banner */}
        {isGuest && (
          <div className="flex items-center justify-between gap-3 border-b border-amber-400/20 bg-amber-500/10 px-5 py-3">
            <span className="text-xs font-medium text-amber-200">
              Playing as Guest. Sign in with Google to compete for Global Leader.
            </span>
            <button
              type="button"
              onClick={onSignInPrompt}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              Sign in
            </button>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 py-3.5">
          {loading ? (
            <div className="py-12 text-center text-sm font-medium text-slate-400">
              Connecting to live rankings...
            </div>
          ) : error ? (
            <div className="py-10 text-center">
              <p className="text-sm text-rose-300">{error}</p>
              <button
                type="button"
                onClick={() => setRefreshNonce((n) => n + 1)}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2 text-xs font-bold text-white hover:bg-slate-700 cursor-pointer"
              >
                Try Again
              </button>
            </div>
          ) : !leader ? (
            <div className="py-12 text-center text-sm text-slate-400">
              No scores posted yet. Finish a run to become the Global Leader!
            </div>
          ) : (
            <div className="space-y-3">
              {/* #1 GLOBAL LEADER CHAMPION CARD */}
              <div className="rounded-2xl border border-amber-400/60 bg-gradient-to-br from-amber-500/20 via-amber-950/35 to-slate-900 p-4 shadow-lg">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-400 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-950">
                    <Crown className="h-3 w-3" aria-hidden="true" />
                    Global Leader · #1
                  </span>
                  {currentUid !== null && leader.uid === currentUid && (
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
                      That&apos;s You!
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3.5">
                  {leader.photoURL && !failedAvatars[leader.uid] ? (
                    <img
                      src={leader.photoURL}
                      alt={leader.displayName}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedAvatars((prev) => ({ ...prev, [leader.uid]: true }))
                      }
                      className="h-12 w-12 shrink-0 rounded-xl border-2 border-amber-400 object-cover"
                    />
                  ) : (
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-amber-400 bg-amber-500/25 font-display text-sm font-extrabold text-amber-200">
                      {getInitials(leader.displayName)}
                    </span>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="truncate font-display text-lg font-extrabold text-white leading-tight">
                      {leader.displayName}
                    </div>
                    <div className="truncate text-xs text-amber-200/80">
                      {SKIN_NAME_BY_ID.get(leader.selectedSkin) ?? 'Aizer'} · Highest Score
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="font-score text-2xl font-bold text-amber-300 tabular-nums leading-none">
                      {leader.bestScore.toLocaleString()}
                    </div>
                    <div className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-200/70">
                      PTS
                    </div>
                  </div>
                </div>
              </div>

              {/* Challengers (#2–#25) */}
              {challengers.length > 0 && (
                <ol className="space-y-2">
                  {challengers.map((entry, idx) => {
                    const rank = idx + 2;
                    const isMe = currentUid !== null && entry.uid === currentUid;
                    const skinName = SKIN_NAME_BY_ID.get(entry.selectedSkin) ?? 'Aizer';
                    const rankClass =
                      rank === 2
                        ? 'bg-slate-200 text-slate-950'
                        : rank === 3
                          ? 'bg-orange-400 text-slate-950'
                          : 'bg-slate-800 text-slate-300';

                    return (
                      <li
                        key={entry.uid}
                        className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${
                          isMe
                            ? 'border-emerald-400/60 bg-emerald-950/40'
                            : 'border-white/10 bg-slate-900/90'
                        }`}
                      >
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-score text-xs font-bold ${rankClass}`}
                        >
                          {rank}
                        </span>

                        {entry.photoURL && !failedAvatars[entry.uid] ? (
                          <img
                            src={entry.photoURL}
                            alt={entry.displayName}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedAvatars((prev) => ({ ...prev, [entry.uid]: true }))
                            }
                            className="h-8 w-8 shrink-0 rounded-lg object-cover"
                          />
                        ) : (
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-700 text-[11px] font-bold text-white">
                            {getInitials(entry.displayName)}
                          </span>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate font-display text-sm font-bold text-white">
                              {entry.displayName}
                            </span>
                            {isMe && (
                              <span className="text-[10px] font-bold uppercase tracking-wide text-emerald-300">
                                You
                              </span>
                            )}
                          </div>
                          <div className="truncate text-[11px] text-slate-400">{skinName}</div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="font-score text-base font-bold text-amber-300 tabular-nums">
                            {entry.bestScore.toLocaleString()}
                          </div>
                          <div className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
                            PTS
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
