import { useRef } from 'react';
import { Home, Music, Play, RotateCcw, Trash2, Upload, Volume2, VolumeX, X } from 'lucide-react';
import { AudioSettings, MUSIC_TRACKS, MusicTrackId } from '../game/audio';

interface AudioSettingsModalProps {
  mode: 'pause' | 'settings';
  audio: AudioSettings;
  onSfxChange: (volume: number) => void;
  onSfxRelease: () => void;
  onMusicChange: (volume: number) => void;
  onTrackChange: (trackId: MusicTrackId) => void;
  onToggleLyrics: (show: boolean) => void;
  onToggleMute: () => void;
  onClose: () => void;
  onRestart?: () => void;
  onHome?: () => void;
  customAudioName?: string | null;
  onCustomFileSelect?: (file: File) => void;
  onClearCustomAudio?: () => void;
  onScreenControls?: boolean;
  onToggleOnScreenControls?: (enabled: boolean) => void;
}

export function AudioSettingsModal({
  mode,
  audio,
  onSfxChange,
  onSfxRelease,
  onMusicChange,
  onTrackChange,
  onToggleLyrics,
  onToggleMute,
  onClose,
  onRestart,
  onHome,
  customAudioName,
  onCustomFileSelect,
  onClearCustomAudio,
  onScreenControls = false,
  onToggleOnScreenControls,
}: AudioSettingsModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const sfxPercent = Math.round(audio.sfxVolume * 100);
  const musicPercent = Math.round(audio.musicVolume * 100);
  const effectiveSfx = audio.muted ? 0 : sfxPercent;
  const effectiveMusic = audio.muted ? 0 : musicPercent;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/82 safe-modal-pad"
      role="dialog"
      aria-modal="true"
      aria-labelledby="audio-modal-title"
    >
      <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#0f141b] p-5 sm:p-6 shadow-[0_24px_64px_rgba(0,0,0,0.75)] max-h-[88dvh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
          <div>
            <div className="text-[11px] font-semibold tracking-[0.2em] text-emerald-400">
              {mode === 'pause' ? 'RUN PAUSED' : 'PREFERENCES'}
            </div>
            <h2
              id="audio-modal-title"
              className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white"
            >
              {mode === 'pause' ? 'Paused' : 'Sound & Music'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={mode === 'pause' ? 'Resume game' : 'Close settings'}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-slate-900 text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Quick Pause Actions right at the top for instant mobile access */}
        {mode === 'pause' && (
          <div className="mt-4 flex flex-col gap-2 pb-4 border-b border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 font-display text-sm font-extrabold text-slate-950 hover:bg-emerald-400 active:scale-[0.99] transition-all cursor-pointer whitespace-nowrap"
            >
              <Play className="h-4 w-4 fill-slate-950" aria-hidden="true" />
              Resume Run
            </button>
            <div className="grid grid-cols-2 gap-2">
              {onRestart && (
                <button
                  type="button"
                  onClick={onRestart}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-400/45 bg-amber-500/15 px-3 py-2.5 text-xs font-extrabold text-amber-200 hover:bg-amber-500/25 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Quick Restart
                </button>
              )}
              {onHome && (
                <button
                  type="button"
                  onClick={onHome}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-slate-900 px-3 py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Home className="h-3.5 w-3.5" aria-hidden="true" />
                  Home
                </button>
              )}
            </div>
          </div>
        )}

        {/* Song Picker */}
        <div className="mt-5">
          <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
            <Music className="h-3.5 w-3.5" aria-hidden="true" />
            Choose Music Track
          </div>
          <div className="space-y-1.5">
            {MUSIC_TRACKS.map((track) => {
              const selected = !customAudioName && audio.trackId === track.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => onTrackChange(track.id)}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                    selected
                      ? 'border-amber-400/70 bg-amber-500/15 text-white'
                      : 'border-white/10 bg-slate-900/80 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate font-display text-sm font-bold leading-tight">
                      {track.title}
                    </div>
                    <div className="truncate text-[11px] text-slate-400">
                      {track.subtitle}
                    </div>
                  </div>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                      selected
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {selected ? 'Playing' : 'Play'}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Private Local Audio / Video File Picker */}
          {onCustomFileSelect && (
            <div className="mt-2.5 rounded-xl border border-dashed border-cyan-400/35 bg-cyan-950/20 p-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*,video/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    onCustomFileSelect(file);
                  }
                  e.target.value = '';
                }}
              />
              {customAudioName ? (
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-cyan-200">
                      {customAudioName}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      Playing locally from your device
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-1.5 text-[11px] font-bold text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
                    >
                      Change
                    </button>
                    {onClearCustomAudio && (
                      <button
                        type="button"
                        onClick={onClearCustomAudio}
                        aria-label="Remove custom audio"
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-slate-900 text-slate-300 hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-500/15 px-3 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25 transition-colors cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  Play Your Own Audio / Video Sound
                </button>
              )}
              {!customAudioName && (
                <p className="mt-1.5 text-center text-[10px] text-slate-400">
                  Plays privately on your device only — never uploaded
                </p>
              )}
            </div>
          )}
        </div>

        {/* Audio Volume Sliders */}
        <div className="mt-5 space-y-4">
          {/* Sound Effects Slider */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <label
                htmlFor="sfx-volume-slider"
                className="inline-flex items-center gap-2 text-sm font-semibold text-slate-100"
              >
                <Volume2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>Sound Effects</span>
              </label>
              <span className="font-score text-xs font-bold text-slate-300">
                {effectiveSfx}%
              </span>
            </div>
            <input
              id="sfx-volume-slider"
              type="range"
              min={0}
              max={100}
              step={1}
              value={sfxPercent}
              onChange={(e) => onSfxChange(Number(e.target.value) / 100)}
              onPointerUp={onSfxRelease}
              onKeyUp={onSfxRelease}
              className="audio-slider w-full cursor-pointer"
              style={{
                background: `linear-gradient(90deg, ${
                  audio.muted ? '#475569' : '#34d399'
                } 0%, ${audio.muted ? '#475569' : '#34d399'} ${sfxPercent}%, #1e293b ${sfxPercent}%, #1e293b 100%)`,
              }}
              aria-label="Sound effects volume"
            />
          </div>

          {/* Music Slider */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <label
                htmlFor="music-volume-slider"
                className="inline-flex items-center gap-2 text-sm font-semibold text-slate-100"
              >
                <Music className="h-4 w-4 text-amber-400 shrink-0" aria-hidden="true" />
                <span>Music</span>
              </label>
              <span className="font-score text-xs font-bold text-slate-300">
                {effectiveMusic}%
              </span>
            </div>
            <input
              id="music-volume-slider"
              type="range"
              min={0}
              max={100}
              step={1}
              value={musicPercent}
              onChange={(e) => onMusicChange(Number(e.target.value) / 100)}
              className="audio-slider audio-slider-amber w-full cursor-pointer"
              style={{
                background: `linear-gradient(90deg, ${
                  audio.muted ? '#475569' : '#f59e0b'
                } 0%, ${audio.muted ? '#475569' : '#f59e0b'} ${musicPercent}%, #1e293b ${musicPercent}%, #1e293b 100%)`,
              }}
              aria-label="Music volume"
            />
          </div>

          {/* Sing-along Lyrics Toggle */}
          <div className="flex items-center justify-between border-t border-white/10 pt-3.5">
            <span className="text-xs font-medium text-slate-300">
              Sing-along lyric cues
            </span>
            <button
              type="button"
              onClick={() => onToggleLyrics(!audio.showLyrics)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                audio.showLyrics
                  ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                  : 'border-white/15 bg-slate-900 text-slate-400 hover:text-white'
              }`}
            >
              {audio.showLyrics ? 'On' : 'Off'}
            </button>
          </div>

          {/* Optional On-Screen Steer Buttons Toggle */}
          {onToggleOnScreenControls && (
            <div className="flex items-center justify-between border-t border-white/10 pt-3.5">
              <span className="text-xs font-medium text-slate-300">
                On-screen touch steer pads
              </span>
              <button
                type="button"
                onClick={() => onToggleOnScreenControls(!onScreenControls)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  onScreenControls
                    ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                    : 'border-white/15 bg-slate-900 text-slate-400 hover:text-white'
                }`}
              >
                {onScreenControls ? 'On' : 'Off'}
              </button>
            </div>
          )}

          {/* Mute All Row */}
          <div className="flex items-center justify-between border-t border-white/10 pt-3.5">
            <span className="text-xs font-medium text-slate-400">
              Master audio output
            </span>
            <button
              type="button"
              onClick={onToggleMute}
              className={`inline-flex h-10 items-center gap-2 rounded-xl border px-3.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                audio.muted
                  ? 'border-rose-500/40 bg-rose-950/60 text-rose-200 hover:bg-rose-950'
                  : 'border-white/15 bg-slate-900 text-slate-200 hover:bg-slate-800'
              }`}
            >
              {audio.muted ? (
                <>
                  <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                  Muted
                </>
              ) : (
                <>
                  <Volume2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  Sound On
                </>
              )}
            </button>
          </div>
        </div>

        {/* Actions */}
        {mode === 'settings' && (
          <button
            type="button"
            onClick={onClose}
            className="mt-6 w-full inline-flex items-center justify-center rounded-xl bg-emerald-500 px-5 py-3 font-display text-sm font-extrabold text-slate-950 hover:bg-emerald-400 active:scale-[0.99] transition-all cursor-pointer whitespace-nowrap"
          >
            Done
          </button>
        )}
      </div>
    </div>
  );
}
