import { useEffect, useMemo, useState } from 'react';
import { Crown, GraduationCap, LogIn, RefreshCw, Trophy, X } from 'lucide-react';
import {
  fetchGlobalLeaderboard,
  LeaderboardEntry,
  subscribeGlobalLeaderboard,
} from '../game/leaderboard';
import {
  getSortedCampusStandings,
  getWeekResetLabel,
  GHANA_SCHOOLS,
  GhanaSchoolId,
  loadCampusBattle,
  selectHomeSchool,
} from '../game/campusBattle';
import { CHARACTER_SKINS } from '../game/skins';

interface LeaderboardModalProps {
  currentUid: string | null;
  isGuest: boolean;
  onSignInPrompt: () => void;
  onClose: () => void;
}

const SKIN_NAME_BY_ID = new Map(CHARACTER_SKINS.map((s) => [s.id, s.name]));

function extractErrorDetails(err: unknown): { code: string; message: string } {
  if (err && typeof err === 'object') {
    const rec = err as { code?: unknown; message?: unknown };
    const code = typeof rec.code === 'string' ? rec.code : '';
    const msg = typeof rec.message === 'string' ? rec.message : String(err);
    // Parse JSON wrapped by handleFirestoreError if present
    if (msg.trim().startsWith('{')) {
      try {
        const parsed = JSON.parse(msg) as { error?: string };
        if (typeof parsed.error === 'string') {
          return { code, message: parsed.error };
        }
      } catch {
        // leave as-is
      }
    }
    return { code, message: msg };
  }
  return { code: '', message: String(err) };
}

function formatLeaderboardError(err: unknown): string {
  const { code, message } = extractErrorDetails(err);
  const combined = `${code} ${message}`;
  if (/resource-exhausted|Quota exceeded/i.test(combined)) {
    return 'Leaderboard daily quota reached. Please check back tomorrow.';
  }
  if (/offline|unavailable|network|failed to fetch|ERR_/i.test(combined)) {
    return 'Could not reach the rankings server. Check your connection and try again.';
  }
  if (/permission|insufficient/i.test(combined)) {
    return 'Rankings access was denied by database rules. Please try again shortly.';
  }
  if (/referer|api[-_ ]?key|forbidden|unauthorized|blocked/i.test(combined)) {
    return 'Rankings are temporarily unavailable on this domain. Please open from the main app link.';
  }
  if (/failed-precondition|index/i.test(combined)) {
    return 'Leaderboard index is updating. Please try again in a moment.';
  }
  if (code) {
    return `Could not load rankings right now (${code}). Please try again.`;
  }
  return 'Could not load rankings right now. Please try again.';
}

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
  const [tab, setTab] = useState<'global' | 'schools'>('global');
  const [campusState, setCampusState] = useState(() => loadCampusBattle());
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSnapshotFallback, setIsSnapshotFallback] = useState(false);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [failedAvatars, setFailedAvatars] = useState<Record<string, boolean>>({});

  const standings = useMemo(() => getSortedCampusStandings(campusState), [campusState]);
  const mySchool = standings.find((s) => s.isSelected) ?? standings[0];
  const topSchoolScore = standings[0]?.totalPoints || 1;
  const resetLabel = useMemo(() => getWeekResetLabel(), []);

  const handlePickSchool = (id: GhanaSchoolId) => {
    setCampusState(selectHomeSchool(id));
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setIsSnapshotFallback(false);

    const applyRows = (rows: LeaderboardEntry[]) => {
      if (!active) return;
      // Ensure highest score is always strictly first
      const sorted = [...rows].sort((a, b) => b.bestScore - a.bestScore);
      setEntries(sorted);
      setLoading(false);
      setError(null);
    };

    const unsubscribe = subscribeGlobalLeaderboard(
      25,
      (rows) => {
        if (!active) return;
        setIsSnapshotFallback(false);
        applyRows(rows);
      },
      async (streamErr) => {
        console.warn('Leaderboard live stream error, retrying with one-time fetch:', streamErr);
        try {
          const rows = await fetchGlobalLeaderboard(25);
          if (!active) return;
          setIsSnapshotFallback(true);
          applyRows(rows);
        } catch (fetchErr) {
          console.error('Leaderboard fallback fetch error:', fetchErr);
          if (!active) return;
          setError(formatLeaderboardError(fetchErr || streamErr));
          setLoading(false);
        }
      },
    );

    return () => {
      active = false;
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 safe-modal-pad"
      role="dialog"
      aria-modal="true"
      aria-labelledby="leaderboard-title"
    >
      <div className="flex max-h-[86dvh] w-full max-w-lg flex-col rounded-2xl border border-white/15 bg-slate-950 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
              {tab === 'schools' ? (
                <GraduationCap className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Trophy className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            <div>
              <h2 id="leaderboard-title" className="font-display text-lg font-extrabold text-white leading-tight">
                {tab === 'schools' ? 'Weekly Campus Battle' : 'Global Leaderboard'}
              </h2>
              <p className="flex items-center gap-1.5 text-xs text-slate-400">
                <span
                  className={`inline-block h-1.5 w-1.5 rounded-full ${
                    tab === 'schools'
                      ? 'bg-amber-400'
                      : isSnapshotFallback
                        ? 'bg-amber-400'
                        : 'bg-emerald-400 animate-pulse'
                  }`}
                  aria-hidden="true"
                />
                {tab === 'schools'
                  ? `Ghana Universities · ${resetLabel}`
                  : isSnapshotFallback
                    ? 'Highest score leads the world · Snapshot'
                    : 'Highest score leads the world · Live Top 25'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {tab === 'global' && (
              <button
                type="button"
                onClick={() => setRefreshNonce((n) => n + 1)}
                disabled={loading}
                aria-label="Reconnect live leaderboard"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-slate-900 text-slate-300 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              </button>
            )}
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

        {/* Tab Switcher */}
        <div className="grid grid-cols-2 gap-1.5 border-b border-white/10 px-4 py-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setTab('global')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
              tab === 'global'
                ? 'bg-amber-400 text-slate-950'
                : 'bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
            Global Top 25
          </button>
          <button
            type="button"
            onClick={() => setTab('schools')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
              tab === 'schools'
                ? 'bg-emerald-400 text-slate-950'
                : 'bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
            Schools Battle
          </button>
        </div>

        {tab === 'schools' ? (
          <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3.5">
            {/* Home School Selector */}
            <div className="rounded-xl border border-white/10 bg-slate-900/80 p-3">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  Represent Your Campus
                </span>
                <span className="text-[11px] font-score font-bold text-amber-300 tabular-nums">
                  Your pts: {campusState.playerPoints.toLocaleString()}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {GHANA_SCHOOLS.map((school) => {
                  const selected = campusState.selectedSchoolId === school.id;
                  return (
                    <button
                      key={school.id}
                      type="button"
                      onClick={() => handlePickSchool(school.id)}
                      className={`rounded-lg border px-2 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                        selected
                          ? 'border-emerald-400 bg-emerald-500/20 text-white'
                          : 'border-white/10 bg-slate-950/70 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {school.shortName}
                    </button>
                  );
                })}
              </div>
              {mySchool && (
                <p className="mt-2 text-[11px] text-slate-400">
                  Every run adds your score to <span className="font-bold text-white">{mySchool.name}</span> (currently #{mySchool.rank}).
                </p>
              )}
            </div>

            {/* Standings List */}
            <ol className="space-y-2">
              {standings.map((school) => {
                const pct = Math.max(8, Math.round((school.totalPoints / topSchoolScore) * 100));
                const rankBadge =
                  school.rank === 1
                    ? 'bg-amber-400 text-slate-950'
                    : school.rank === 2
                      ? 'bg-slate-200 text-slate-950'
                      : school.rank === 3
                        ? 'bg-orange-400 text-slate-950'
                        : 'bg-slate-800 text-slate-300';
                return (
                  <li
                    key={school.id}
                    className={`rounded-xl border p-3 bg-gradient-to-r ${school.badgeBg} ${
                      school.isSelected ? 'border-emerald-400/70' : 'border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-score text-xs font-extrabold ${rankBadge}`}
                        >
                          {school.rank}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate font-display text-sm font-extrabold text-white">
                              {school.name}
                            </span>
                            {school.isSelected && (
                              <span className="rounded bg-emerald-500/25 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-emerald-200 shrink-0">
                                You
                              </span>
                            )}
                          </div>
                          {school.playerBonus > 0 && (
                            <div className="text-[10px] font-semibold text-amber-200/90">
                              +{school.playerBonus.toLocaleString()} contributed by you
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-score text-base font-bold text-amber-300 tabular-nums leading-none">
                          {school.totalPoints.toLocaleString()}
                        </div>
                        <div className="mt-0.5 text-[9px] font-bold uppercase tracking-wider text-slate-400">
                          PTS
                        </div>
                      </div>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-950/70">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: school.accentHex,
                        }}
                      />
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        ) : (
          <>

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
          </>
        )}
      </div>
    </div>
  );
}
