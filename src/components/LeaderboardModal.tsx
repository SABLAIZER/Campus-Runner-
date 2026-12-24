import { useEffect, useState } from 'react';
import { Crown, LogIn, RefreshCw, Trophy, X } from 'lucide-react';
import { fetchGlobalLeaderboard, LeaderboardEntry } from '../game/leaderboard';
import { CHARACTER_SKINS } from '../game/skins';

interface LeaderboardModalProps {
  currentUid: string | null;
  isGuest: boolean;
  onSignInPrompt: () => void;
  onClose: () => void;
}

const SKIN_NAME_BY_ID = new Map(CHARACTER_SKINS.map((s) => [s.id, s.name]));

export function LeaderboardModal({
  currentUid,
  isGuest,
  onSignInPrompt,
  onClose,
}: LeaderboardModalProps) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [failedAvatars, setFailedAvatars] = useState<Record<string, boolean>>({});

  const loadBoard = async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await fetchGlobalLeaderboard(25);
      setEntries(rows);
    } catch (err) {
      console.error('Leaderboard load error:', err);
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
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadBoard();
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="leaderboard-title"
    >
      <div className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-2xl border border-white/15 bg-slate-950 shadow-2xl overflow-hidden">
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
              <p className="text-xs text-slate-400">Top 25 campus runners worldwide</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadBoard()}
              disabled={loading}
              aria-label="Refresh leaderboard"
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

        {/* Guest banner */}
        {isGuest && (
          <div className="flex items-center justify-between gap-3 border-b border-amber-400/20 bg-amber-500/10 px-5 py-3">
            <span className="text-xs font-medium text-amber-200">
              Playing as Guest. Sign in with Google to post your best score globally.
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

        {/* List */}
        <div className="flex-1 overflow-y-auto px-4 py-3">
          {loading ? (
            <div className="py-12 text-center text-sm font-medium text-slate-400">
              Loading rankings...
            </div>
          ) : error ? (
            <div className="py-10 text-center">
              <p className="text-sm text-rose-300">{error}</p>
              <button
                type="button"
                onClick={() => void loadBoard()}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2 text-xs font-bold text-white hover:bg-slate-700 cursor-pointer"
              >
                Try Again
              </button>
            </div>
          ) : entries.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">
              No scores posted yet. Finish a run to claim the #1 spot!
            </div>
          ) : (
            <ol className="space-y-2">
              {entries.map((entry, idx) => {
                const rank = idx + 1;
                const isMe = currentUid !== null && entry.uid === currentUid;
                const skinName = SKIN_NAME_BY_ID.get(entry.selectedSkin) ?? 'Aizer';
                const initials = entry.displayName
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((p) => p[0]?.toUpperCase() ?? '')
                  .join('');

                const rankClass =
                  rank === 1
                    ? 'bg-amber-400 text-slate-950'
                    : rank === 2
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
                      {rank === 1 ? <Crown className="h-3.5 w-3.5" aria-hidden="true" /> : rank}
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
                        {initials || 'SR'}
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
                      <div className="font-score text-base font-bold text-amber-300">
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
      </div>
    </div>
  );
}
