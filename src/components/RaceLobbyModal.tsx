import { useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  Crown,
  Flag,
  Globe,
  Link2,
  Lock,
  LogIn,
  LogOut,
  Play,
  RefreshCw,
  Users,
  X,
  Zap,
} from 'lucide-react';
import type { AiDifficulty, RaceModeKind } from '../game/aiRivals';
import type { PublicRaceRoomSummary, RaceRoomSnapshot } from '../game/raceTypes';
import { CHARACTER_SKINS } from '../game/skins';

interface RaceLobbyModalProps {
  room: RaceRoomSnapshot | null;
  playerId: string | null;
  publicRooms?: PublicRaceRoomSummary[];
  initialJoinCode: string;
  connecting: boolean;
  error: string | null;
  needsAuth?: boolean;
  transport?: 'ws' | 'cloud' | null;
  onRequestSignIn?: () => void;
  onCreateRoom: (isPublic?: boolean) => void;
  onStartAiRace?: (botCount: number, difficulty: AiDifficulty, raceMode: RaceModeKind) => void;
  onQuickMatch?: () => void;
  onRefreshPublicRooms?: () => void;
  onJoinRoom: (code: string) => void;
  onToggleReady: (ready: boolean) => void;
  onStartRace: () => void;
  onLeaveRoom: () => void;
  onClose: () => void;
}

const SKIN_BY_ID = new Map(CHARACTER_SKINS.map((s) => [s.id, s]));

export function RaceLobbyModal({
  room,
  playerId,
  publicRooms = [],
  initialJoinCode,
  connecting,
  error,
  needsAuth,
  transport,
  onRequestSignIn,
  onCreateRoom,
  onStartAiRace,
  onQuickMatch,
  onRefreshPublicRooms,
  onJoinRoom,
  onToggleReady,
  onStartRace,
  onLeaveRoom,
  onClose,
}: RaceLobbyModalProps) {
  const [joinCode, setJoinCode] = useState(initialJoinCode);
  const [isPublicRoom, setIsPublicRoom] = useState(true);
  const [aiBotCount, setAiBotCount] = useState(3);
  const [aiDifficulty, setAiDifficulty] = useState<AiDifficulty>('pro');
  const [aiRaceMode, setAiRaceMode] = useState<RaceModeKind>('sprint_1200');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const me = room?.players.find((p) => p.id === playerId) ?? null;
  const isHost = room !== null && room.hostId === playerId;
  const connectedPlayers = room?.players.filter((p) => p.connected) ?? [];
  const allReady =
    connectedPlayers.length >= 2 &&
    connectedPlayers.every((p) => p.ready || p.id === room?.hostId);

  const handleCopyCode = async () => {
    if (!room) return;
    try {
      await navigator.clipboard.writeText(room.code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCopyLink = async () => {
    if (!room) return;
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('race', room.code);
      await navigator.clipboard.writeText(url.toString());
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/88 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="race-lobby-title"
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-white/15 bg-slate-950 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-400/15 text-cyan-300">
              <Flag className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="race-lobby-title"
                className="font-display text-lg font-extrabold text-white leading-tight"
              >
                Multiplayer Race
              </h2>
              <p className="text-xs text-slate-400">
                2–4 runners · Same track · Spectate live when eliminated
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={room ? onLeaveRoom : onClose}
            aria-label="Close race lobby"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-slate-900 text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5">
          {error && (
            <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-950/40 px-3.5 py-2.5 text-xs font-medium text-rose-200 space-y-2.5">
              <div>{error}</div>
              {needsAuth && onRequestSignIn && (
                <button
                  type="button"
                  onClick={onRequestSignIn}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer"
                >
                  <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign in with Google
                </button>
              )}
            </div>
          )}
          {room && transport === 'cloud' && (
            <div className="mb-3 flex items-center gap-1.5 text-[11px] font-semibold text-cyan-300/90">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-cyan-400 animate-pulse" />
              Cloud room synced live across devices
            </div>
          )}

          {!room ? (
            <div className="space-y-3.5">
              {/* Quick Run vs AI Rivals */}
              {onStartAiRace && (
                <div className="rounded-xl border border-amber-400/45 bg-amber-950/25 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5 font-display text-sm font-extrabold text-amber-300">
                      <Bot className="h-4 w-4" aria-hidden="true" />
                      Quick Run · AI Rivals
                    </div>
                    <div className="inline-flex rounded-lg border border-white/10 bg-slate-950 p-0.5 text-[11px] font-bold">
                      {[1, 2, 3].map((count) => (
                        <button
                          key={count}
                          type="button"
                          onClick={() => setAiBotCount(count)}
                          className={`rounded-md px-2 py-1 transition-colors cursor-pointer ${
                            aiBotCount === count
                              ? 'bg-amber-400 text-slate-950'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {count} AI
                        </button>
                      ))}
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-slate-300">
                    Feel the full multiplayer race against {aiBotCount} smart AI{' '}
                    {aiBotCount === 1 ? 'runner' : 'runners'} — works offline too!
                  </p>
                  <div className="mt-2.5 grid grid-cols-2 gap-2">
                    <div>
                      <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-amber-200/80">
                        AI Difficulty
                      </div>
                      <div className="grid grid-cols-3 rounded-lg border border-white/10 bg-slate-950 p-0.5 text-[10px] font-bold">
                        {([
                          ['chill', 'Chill'],
                          ['pro', 'Pro'],
                          ['chaos', 'Chaos'],
                        ] as [AiDifficulty, string][]).map(([id, label]) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setAiDifficulty(id)}
                            className={`rounded-md px-1.5 py-1 transition-colors cursor-pointer ${
                              aiDifficulty === id
                                ? id === 'chaos'
                                  ? 'bg-rose-500 text-white'
                                  : id === 'pro'
                                    ? 'bg-amber-400 text-slate-950'
                                    : 'bg-emerald-400 text-slate-950'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-amber-200/80">
                        Race Format
                      </div>
                      <div className="grid grid-cols-3 rounded-lg border border-white/10 bg-slate-950 p-0.5 text-[10px] font-bold">
                        {([
                          ['sprint_1200', '1.2k'],
                          ['sprint_2200', '2.2k'],
                          ['endless', 'Endl.'],
                        ] as [RaceModeKind, string][]).map(([id, label]) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setAiRaceMode(id)}
                            className={`rounded-md px-1 py-1 transition-colors cursor-pointer ${
                              aiRaceMode === id
                                ? 'bg-cyan-400 text-slate-950'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onStartAiRace(aiBotCount, aiDifficulty, aiRaceMode)}
                    className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-3 font-display text-sm font-extrabold text-slate-950 hover:bg-amber-300 active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <Play className="h-4 w-4 fill-slate-950" aria-hidden="true" />
                    {aiRaceMode === 'endless'
                      ? `Start Endless (${aiBotCount + 1} Runners)`
                      : `Start ${aiRaceMode === 'sprint_1200' ? '1200m' : '2200m'} Sprint`}
                  </button>
                </div>
              )}

              {/* Instant Public Quick Match */}
              {onQuickMatch && (
                <button
                  type="button"
                  disabled={connecting}
                  onClick={onQuickMatch}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-400/50 bg-cyan-500/15 px-4 py-3 font-display text-sm font-extrabold text-cyan-200 hover:bg-cyan-500/25 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
                >
                  <Zap className="h-4 w-4" aria-hidden="true" />
                  {connecting ? 'Finding Runners...' : 'Online Quick Match · Public Race'}
                </button>
              )}

              {/* Create Room Card */}
              <div className="rounded-xl border border-white/10 bg-slate-900/90 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-display text-sm font-bold text-white">
                    Host a New Race
                  </div>
                  <div className="inline-flex rounded-lg border border-white/10 bg-slate-950 p-0.5 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setIsPublicRoom(true)}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 transition-colors cursor-pointer ${
                        isPublicRoom ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Globe className="h-3 w-3" aria-hidden="true" />
                      Public
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsPublicRoom(false)}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 transition-colors cursor-pointer ${
                        !isPublicRoom ? 'bg-amber-500/20 text-amber-300' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Lock className="h-3 w-3" aria-hidden="true" />
                      Private
                    </button>
                  </div>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  {isPublicRoom
                    ? 'Anyone online can discover your room or jump in via Quick Match.'
                    : 'Only friends with your room code or invite link can join.'}
                </p>
                <button
                  type="button"
                  disabled={connecting}
                  onClick={() => onCreateRoom(isPublicRoom)}
                  className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 font-display text-sm font-extrabold text-slate-950 hover:bg-emerald-400 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
                >
                  <Users className="h-4 w-4" aria-hidden="true" />
                  {connecting ? 'Connecting...' : isPublicRoom ? 'Create Public Room' : 'Create Private Room'}
                </button>
              </div>

              {/* Open Public Rooms List */}
              {onRefreshPublicRooms && (
                <div className="rounded-xl border border-white/10 bg-slate-900/90 p-3.5">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-display text-xs font-bold uppercase tracking-wider text-slate-300">
                      Open Public Lobbies ({publicRooms.length})
                    </span>
                    <button
                      type="button"
                      onClick={onRefreshPublicRooms}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-300 hover:text-cyan-200 cursor-pointer"
                    >
                      <RefreshCw className="h-3 w-3" aria-hidden="true" />
                      Refresh
                    </button>
                  </div>
                  {publicRooms.length === 0 ? (
                    <p className="text-[11px] text-slate-500 py-1">
                      No open public lobbies right now — start one with Quick Match!
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-32 overflow-y-auto">
                      {publicRooms.map((r) => (
                        <div
                          key={r.code}
                          className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-slate-950/90 px-3 py-2"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate">
                              {r.hostName}&apos;s Race
                            </div>
                            <div className="text-[10px] font-score text-slate-400 tabular-nums">
                              {r.code} · {r.playerCount}/{r.maxPlayers} runners
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={connecting}
                            onClick={() => onJoinRoom(r.code)}
                            className="rounded-lg bg-cyan-400 px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-cyan-300 cursor-pointer disabled:opacity-50"
                          >
                            Join
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Join Room Card */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (joinCode.trim().length >= 4) onJoinRoom(joinCode.trim());
                }}
                className="rounded-xl border border-white/10 bg-slate-900/90 p-3.5"
              >
                <label
                  htmlFor="race-code-input"
                  className="block font-display text-sm font-bold text-white"
                >
                  Join by Code
                </label>
                <div className="mt-2 flex items-center gap-2">
                  <input
                    id="race-code-input"
                    type="text"
                    value={joinCode}
                    onChange={(e) =>
                      setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))
                    }
                    placeholder="ENTER CODE"
                    autoCapitalize="characters"
                    autoComplete="off"
                    className="flex-1 rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2 font-score text-base font-bold tracking-[0.22em] text-amber-300 placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={connecting || joinCode.trim().length < 4}
                    className="inline-flex items-center justify-center rounded-xl bg-cyan-400 px-5 py-2 font-display text-sm font-extrabold text-slate-950 hover:bg-cyan-300 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
                  >
                    Join
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Room Code Banner */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-3">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    Room Code
                  </div>
                  <div className="font-score text-2xl font-bold tracking-[0.25em] text-white tabular-nums">
                    {room.code}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-slate-950 px-3 py-2 text-xs font-bold text-slate-200 hover:text-white cursor-pointer"
                  >
                    {copiedCode ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {copiedCode ? 'Copied' : 'Code'}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300 cursor-pointer"
                  >
                    {copiedLink ? (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {copiedLink ? 'Link Copied' : 'Invite Link'}
                  </button>
                </div>
              </div>

              {/* Players List */}
              <div>
                <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-400">
                  <span>
                    Racers ({connectedPlayers.length}/{room.maxPlayers})
                  </span>
                  <span>Last runner standing wins</span>
                </div>
                <ul className="space-y-2">
                  {connectedPlayers.map((p) => {
                    const skin = SKIN_BY_ID.get(p.skin);
                    const isMe = p.id === playerId;
                    const pIsHost = p.id === room.hostId;
                    return (
                      <li
                        key={p.id}
                        className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 ${
                          isMe
                            ? 'border-emerald-400/50 bg-emerald-950/30'
                            : 'border-white/10 bg-slate-900/90'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="flex h-8 w-8 shrink-0 overflow-hidden rounded-lg border border-white/20">
                            <span
                              className="flex-1"
                              style={{ backgroundColor: skin?.swatchPrimary ?? '#8fb86d' }}
                            />
                            <span
                              className="flex-1"
                              style={{ backgroundColor: skin?.swatchSecondary ?? '#4e7436' }}
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate font-display text-sm font-bold text-white">
                                {p.name}
                              </span>
                              {pIsHost && (
                                <Crown
                                  className="h-3.5 w-3.5 text-amber-300 shrink-0"
                                  aria-label="Host"
                                />
                              )}
                              {isMe && (
                                <span className="text-[10px] font-bold uppercase tracking-wide text-emerald-300">
                                  You
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {skin?.name ?? 'Aizer'}
                            </div>
                          </div>
                        </div>

                        <span
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                            p.ready || pIsHost
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {(p.ready || pIsHost) && (
                            <Check className="h-3 w-3" aria-hidden="true" />
                          )}
                          {p.ready || pIsHost ? 'Ready' : 'Waiting'}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onLeaveRoom}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-slate-900 px-4 py-3 text-xs font-bold text-slate-300 hover:text-white cursor-pointer"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Leave
                </button>

                {isHost ? (
                  <button
                    type="button"
                    disabled={!allReady}
                    onClick={onStartRace}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 font-display text-sm font-extrabold text-slate-950 hover:bg-emerald-400 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <Play className="h-4 w-4 fill-slate-950" aria-hidden="true" />
                    {connectedPlayers.length < 2
                      ? 'Waiting for Friend...'
                      : allReady
                        ? 'Start Race!'
                        : 'Waiting for Ready...'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onToggleReady(!(me?.ready ?? false))}
                    className={`flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 font-display text-sm font-extrabold active:scale-[0.98] transition-all cursor-pointer ${
                      me?.ready
                        ? 'border border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                        : 'bg-cyan-400 text-slate-950 hover:bg-cyan-300'
                    }`}
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                    {me?.ready ? 'Ready! (Tap to Unready)' : 'Tap Ready'}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
