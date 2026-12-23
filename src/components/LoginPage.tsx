import { useEffect, useRef, useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { Coins, ShieldCheck, Shirt, Trophy } from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { soundEngine } from '../game/audio';

interface LoginPageProps {
  loadingProfile: boolean;
  externalError: string | null;
  onGuestPlay: () => void;
}

interface LampTheme {
  id: string;
  label: string;
  accent: string;
  accentHover: string;
  beamTop: string;
  beamMid: string;
  floorGlow: string;
  bulb: string;
  borderTint: string;
  softText: string;
  buttonText: string;
}

const LAMP_THEMES: LampTheme[] = [
  {
    id: 'amber',
    label: 'Warm Gold',
    accent: '#f0b849',
    accentHover: '#f7c866',
    beamTop: 'rgba(240, 184, 73, 0.46)',
    beamMid: 'rgba(240, 184, 73, 0.14)',
    floorGlow: 'rgba(240, 184, 73, 0.30)',
    bulb: '#ffe7a3',
    borderTint: 'rgba(240, 184, 73, 0.34)',
    softText: '#f5d285',
    buttonText: '#0b0e12',
  },
  {
    id: 'cyan',
    label: 'Electric Cyan',
    accent: '#4cc9f0',
    accentHover: '#72d6f5',
    beamTop: 'rgba(76, 201, 240, 0.44)',
    beamMid: 'rgba(76, 201, 240, 0.14)',
    floorGlow: 'rgba(76, 201, 240, 0.28)',
    bulb: '#cff4ff',
    borderTint: 'rgba(76, 201, 240, 0.34)',
    softText: '#8be0f8',
    buttonText: '#071118',
  },
  {
    id: 'rose',
    label: 'Crimson Rose',
    accent: '#f45b7a',
    accentHover: '#f77892',
    beamTop: 'rgba(244, 91, 122, 0.44)',
    beamMid: 'rgba(244, 91, 122, 0.14)',
    floorGlow: 'rgba(244, 91, 122, 0.28)',
    bulb: '#ffd0da',
    borderTint: 'rgba(244, 91, 122, 0.34)',
    softText: '#fa9ab0',
    buttonText: '#16070b',
  },
  {
    id: 'emerald',
    label: 'Campus Emerald',
    accent: '#34d399',
    accentHover: '#5ee0b0',
    beamTop: 'rgba(52, 211, 153, 0.44)',
    beamMid: 'rgba(52, 211, 153, 0.14)',
    floorGlow: 'rgba(52, 211, 153, 0.28)',
    bulb: '#d1fae5',
    borderTint: 'rgba(52, 211, 153, 0.34)',
    softText: '#7ee6be',
    buttonText: '#05140e',
  },
  {
    id: 'white',
    label: 'Daylight White',
    accent: '#e2e8f0',
    accentHover: '#f8fafc',
    beamTop: 'rgba(226, 232, 240, 0.40)',
    beamMid: 'rgba(226, 232, 240, 0.12)',
    floorGlow: 'rgba(226, 232, 240, 0.25)',
    bulb: '#ffffff',
    borderTint: 'rgba(226, 232, 240, 0.30)',
    softText: '#f1f5f9',
    buttonText: '#0b0e12',
  },
];

function GoogleMark() {
  return (
    <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

const MAX_PULL = 52;
const PULL_TRIGGER = 22;

export function LoginPage({ loadingProfile, externalError, onGuestPlay }: LoginPageProps) {
  // -1 = lamp OFF (dark room), 0..4 = active color index
  const [lampIndex, setLampIndex] = useState<number>(-1);
  const [pullOffset, setPullOffset] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [swingKey, setSwingKey] = useState<number>(0);
  const [btnHover, setBtnHover] = useState<boolean>(false);

  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dragStartYRef = useRef<number | null>(null);
  const dragDistanceRef = useRef<number>(0);
  const activePointerIdRef = useRef<number | null>(null);

  // Automatically turn the lamp on if loading a profile or showing an auth error
  useEffect(() => {
    if ((loadingProfile || externalError || error) && lampIndex === -1) {
      setLampIndex(0);
    }
  }, [loadingProfile, externalError, error, lampIndex]);

  const isOn = lampIndex >= 0;
  const theme = isOn ? LAMP_THEMES[lampIndex] : null;
  const activeAccent = theme ? theme.accent : '#b9a67d';

  const cycleLamp = () => {
    const next = lampIndex + 1 >= LAMP_THEMES.length ? -1 : lampIndex + 1;
    setLampIndex(next);
    setSwingKey((k) => k + 1);
    soundEngine.playLampClick(next >= 0, next >= 0 ? next : 0);
  };

  const handleCordPointerDown = (e: React.PointerEvent<SVGElement>) => {
    e.preventDefault();
    e.stopPropagation();
    activePointerIdRef.current = e.pointerId;
    dragStartYRef.current = e.clientY;
    dragDistanceRef.current = 0;
    setIsDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture isn't supported on synthetic events
    }
  };

  const handleCordPointerMove = (e: React.PointerEvent<SVGElement>) => {
    if (dragStartYRef.current === null || activePointerIdRef.current !== e.pointerId) return;
    const rawDelta = e.clientY - dragStartYRef.current;
    const clamped = Math.max(0, Math.min(MAX_PULL, rawDelta));
    dragDistanceRef.current = rawDelta;
    setPullOffset(clamped);
  };

  const finishCordInteraction = (e: React.PointerEvent<SVGElement>) => {
    if (dragStartYRef.current === null || activePointerIdRef.current !== e.pointerId) return;
    const pulled = dragDistanceRef.current;
    dragStartYRef.current = null;
    activePointerIdRef.current = null;
    dragDistanceRef.current = 0;
    setIsDragging(false);
    setPullOffset(0);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }

    // Trigger on either a deliberate pull-down OR a quick tap/click
    if (pulled >= PULL_TRIGGER || Math.abs(pulled) < 8) {
      cycleLamp();
    } else {
      setSwingKey((k) => k + 1);
    }
  };

  const handleCordKeyDown = (e: React.KeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      cycleLamp();
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      console.error('Google sign-in failed:', err);
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError('Sign-in was cancelled. Tap the button below to try again.');
      } else if (code === 'auth/popup-blocked') {
        setError('Pop-up was blocked by your browser. Please allow pop-ups and try again.');
      } else if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        setError(
          `Domain "${host}" is not authorized for Google Sign-In. Add it in Firebase Console → Authentication → Settings → Authorized domains.`,
        );
      } else if (code === 'auth/operation-not-allowed') {
        setError('Google Sign-In is disabled in Firebase Authentication settings.');
      } else if (code === 'auth/invalid-api-key' || code === 'auth/requests-from-referer-blocked') {
        setError('Firebase API key rejected this site. Check HTTP referrer restrictions in Google Cloud Console.');
      } else if (code === 'auth/web-storage-unsupported') {
        setError('Browser storage is blocked or disabled. Enable cookies/site data and try again.');
      } else if (code === 'auth/network-request-failed') {
        setError('Network error. Check your connection and try again.');
      } else {
        setError(
          code
            ? `Could not sign you in (${code}). Please try again.`
            : 'Could not sign you in right now. Please try again.',
        );
      }
    } finally {
      setSigningIn(false);
    }
  };

  const busy = signingIn || loadingProfile;
  const activeError = error || externalError;
  const cordBottomY = 178 + pullOffset;
  const ringCy = 186 + pullOffset;

  return (
    <main
      className="fixed inset-0 z-40 flex flex-col items-center justify-between overflow-y-auto px-5 py-6 sm:px-10 sm:py-9 select-none"
      style={{
        backgroundColor: '#090c10',
        backgroundImage: isOn && theme
          ? `radial-gradient(ellipse 68% 60% at 32% 46%, ${theme.beamMid} 0%, rgba(9, 12, 16, 0) 70%)`
          : 'radial-gradient(ellipse 55% 45% at 50% 45%, rgba(30, 38, 48, 0.25) 0%, rgba(9, 12, 16, 0) 70%)',
        transition: 'background-image 420ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      {/* Top Centered Brand Wordmark */}
      <header className="relative z-10 w-full max-w-5xl text-center shrink-0">
        <h1
          className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight transition-colors duration-300"
          style={{
            color: isOn && theme ? theme.softText : '#d4c39e',
            textShadow: isOn && theme ? `0 0 28px ${theme.beamMid}` : 'none',
          }}
        >
          CAMPUS RUNNER
        </h1>
        <p className="mt-1.5 text-[11px] sm:text-xs font-medium tracking-[0.28em] text-slate-400">
          ENDLESS CAMPUS RUN
        </p>
      </header>

      {/* Center Stage: Interactive Pull-Cord Desk Lamp + Obsidian Login Card */}
      <section className="relative z-10 my-auto flex w-full max-w-5xl flex-col items-center justify-center gap-6 py-4 md:flex-row md:gap-8 lg:gap-12">
        {/* Left: Interactive Articulated Lamp */}
        <div
          className={`flex flex-col items-center shrink-0 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            isOn ? 'md:translate-x-0' : 'md:translate-x-[180px] lg:translate-x-[210px]'
          }`}
        >
          <div className="relative w-[220px] sm:w-[270px] md:w-[320px] lg:w-[350px] touch-none">
            <svg
              viewBox="0 0 360 410"
              className="w-full h-auto overflow-visible"
              aria-label="Interactive desk lamp"
            >
              <defs>
                {/* Volumetric light cone gradient */}
                <linearGradient id="lamp-beam-grad" x1="160" y1="108" x2="215" y2="380" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor={theme?.beamTop ?? 'rgba(240,184,73,0)'} />
                  <stop offset="55%" stopColor={theme?.beamMid ?? 'rgba(240,184,73,0)'} />
                  <stop offset="100%" stopColor="rgba(0,0,0,0)" />
                </linearGradient>

                {/* Floor light pool */}
                <radialGradient id="lamp-floor-grad" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={theme?.floorGlow ?? 'rgba(240,184,73,0)'} />
                  <stop offset="65%" stopColor={theme?.beamMid ?? 'rgba(240,184,73,0)'} stopOpacity="0.35" />
                  <stop offset="100%" stopColor="rgba(0,0,0,0)" />
                </radialGradient>

                {/* Shade matte charcoal body */}
                <linearGradient id="shade-body-grad" x1="105" y1="30" x2="225" y2="112" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#1b212a" />
                  <stop offset="48%" stopColor="#10141a" />
                  <stop offset="100%" stopColor="#090c10" />
                </linearGradient>

                {/* Inner shade warm glow */}
                <radialGradient id="shade-inner-grad" cx="50%" cy="35%" r="65%">
                  <stop offset="0%" stopColor={theme?.bulb ?? '#232830'} />
                  <stop offset="55%" stopColor={theme?.accent ?? '#151920'} stopOpacity={isOn ? 0.85 : 1} />
                  <stop offset="100%" stopColor="#0b0e12" stopOpacity={isOn ? 0.92 : 1} />
                </radialGradient>

                {/* Arm metallic gradient */}
                <linearGradient id="arm-metal-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#262d38" />
                  <stop offset="50%" stopColor="#14181f" />
                  <stop offset="100%" stopColor="#0b0e13" />
                </linearGradient>

                {/* Soft blur filter for beam edges */}
                <filter id="beam-soften" x="-20%" y="-10%" width="140%" height="130%">
                  <feGaussianBlur stdDeviation="8" />
                </filter>
              </defs>

              {/* Ambient floor reflection pool */}
              <ellipse
                cx="198"
                cy="374"
                rx={isOn ? 142 : 78}
                ry={isOn ? 24 : 11}
                fill={isOn ? 'url(#lamp-floor-grad)' : 'rgba(0,0,0,0.55)'}
                style={{ transition: 'opacity 360ms ease, rx 420ms ease' }}
                opacity={isOn ? 1 : 0.7}
              />

              {/* Volumetric downward light beam */}
              <g
                style={{
                  opacity: isOn ? 1 : 0,
                  transition: 'opacity 300ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
                pointerEvents="none"
              >
                <polygon
                  points="109,94 238,108 326,374 66,374"
                  fill="url(#lamp-beam-grad)"
                  filter="url(#beam-soften)"
                />
                {/* Crisp inner cone core */}
                <polygon
                  points="132,98 220,109 278,365 110,365"
                  fill="url(#lamp-beam-grad)"
                  opacity="0.55"
                />
              </g>

              {/* Lamp Base */}
              <g>
                <ellipse cx="148" cy="371" rx="68" ry="12" fill="#070a0d" />
                <ellipse
                  cx="148"
                  cy="367"
                  rx="64"
                  ry="10.5"
                  fill="#151920"
                  stroke={isOn && theme ? theme.accent : '#2a313b'}
                  strokeOpacity={isOn ? 0.45 : 0.55}
                  strokeWidth="1.2"
                />
                <ellipse cx="148" cy="364" rx="14" ry="4" fill="#232933" />
              </g>

              {/* Articulated Lower Arm (Base to Elbow) */}
              <g>
                <line
                  x1="148"
                  y1="362"
                  x2="96"
                  y2="205"
                  stroke="url(#arm-metal-grad)"
                  strokeWidth="9.5"
                  strokeLinecap="round"
                />
                {/* Specular edge facing light */}
                <line
                  x1="152"
                  y1="358"
                  x2="100"
                  y2="207"
                  stroke={activeAccent}
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  opacity={isOn ? 0.65 : 0.25}
                  style={{ transition: 'stroke 300ms ease, opacity 300ms ease' }}
                />
              </g>

              {/* Articulated Upper Arm (Elbow to Shade Neck) */}
              <g>
                <line
                  x1="96"
                  y1="205"
                  x2="152"
                  y2="46"
                  stroke="url(#arm-metal-grad)"
                  strokeWidth="9"
                  strokeLinecap="round"
                />
                <line
                  x1="100"
                  y1="204"
                  x2="156"
                  y2="49"
                  stroke={activeAccent}
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  opacity={isOn ? 0.72 : 0.28}
                  style={{ transition: 'stroke 300ms ease, opacity 300ms ease' }}
                />
              </g>

              {/* Elbow Joint */}
              <g>
                <circle
                  cx="96"
                  cy="205"
                  r="10.5"
                  fill="#141820"
                  stroke={activeAccent}
                  strokeWidth="1.8"
                  strokeOpacity={isOn ? 0.85 : 0.45}
                />
                <circle cx="96" cy="205" r="3.6" fill={isOn ? activeAccent : '#333c48'} />
              </g>

              {/* Base Pivot Cap */}
              <circle
                cx="148"
                cy="361"
                r="6.5"
                fill="#141820"
                stroke={activeAccent}
                strokeWidth="1.4"
                strokeOpacity={isOn ? 0.75 : 0.35}
              />

              {/* Dome Shade (clickable shortcut to toggle/cycle too) */}
              <g
                onClick={cycleLamp}
                role="button"
                tabIndex={-1}
                aria-label="Tap lamp shade to toggle light"
                className="cursor-pointer"
                transform="rotate(6 172 80)"
              >
                {/* Neck mount */}
                <rect
                  x="146"
                  y="32"
                  width="18"
                  height="16"
                  rx="4"
                  fill="#161b22"
                  stroke={activeAccent}
                  strokeOpacity={isOn ? 0.65 : 0.3}
                  strokeWidth="1.2"
                />
                {/* Dome shell */}
                <path
                  d="M 106 94 C 106 38, 240 34, 240 94 Z"
                  fill="url(#shade-body-grad)"
                  stroke={activeAccent}
                  strokeOpacity={isOn ? 0.55 : 0.28}
                  strokeWidth="1.4"
                />
                {/* Rim opening ellipse */}
                <ellipse
                  cx="173"
                  cy="94"
                  rx="67"
                  ry="12.5"
                  fill="url(#shade-inner-grad)"
                  stroke={activeAccent}
                  strokeOpacity={isOn ? 0.9 : 0.45}
                  strokeWidth="1.6"
                />
                {/* Bulb dome */}
                <ellipse
                  cx="173"
                  cy="91"
                  rx={isOn ? 18 : 11}
                  ry={isOn ? 8 : 5.5}
                  fill={isOn && theme ? theme.bulb : '#2b313c'}
                  opacity={isOn ? 0.98 : 0.65}
                  style={{ transition: 'fill 260ms ease, rx 260ms ease' }}
                />
              </g>

              {/* Interactive Pull Cord Assembly */}
              <g
                key={swingKey}
                className={!isDragging && swingKey > 0 ? 'animate-cord-swing' : undefined}
              >
                {/* Cord line */}
                <line
                  x1="214"
                  y1="101"
                  x2="214"
                  y2={cordBottomY}
                  stroke={activeAccent}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  opacity={isOn ? 0.95 : 0.72}
                />
                {/* Subtle beaded accent notches along cord */}
                <circle cx="214" cy={126 + pullOffset * 0.25} r="1.8" fill={activeAccent} opacity="0.7" />
                <circle cx="214" cy={150 + pullOffset * 0.55} r="1.8" fill={activeAccent} opacity="0.7" />

                {/* Pull handle ring */}
                <g
                  role="button"
                  tabIndex={0}
                  aria-label={
                    isOn
                      ? `Pull lamp cord (currently ${theme?.label}). Pull again to change color or turn off.`
                      : 'Pull lamp cord to turn on light and show sign in'
                  }
                  onKeyDown={handleCordKeyDown}
                  onPointerDown={handleCordPointerDown}
                  onPointerMove={handleCordPointerMove}
                  onPointerUp={finishCordInteraction}
                  onPointerCancel={finishCordInteraction}
                  className={isDragging ? 'cursor-grabbing outline-none' : 'cursor-grab outline-none focus-visible:opacity-100'}
                >
                  {/* Generous invisible hit target for easy mobile taps & drags */}
                  <circle cx="214" cy={ringCy} r="32" fill="transparent" />

                  {/* Gentle breathing ring cue when OFF */}
                  {!isOn && (
                    <circle
                      cx="214"
                      cy={ringCy}
                      r="14"
                      fill="none"
                      stroke="#e8c26e"
                      strokeWidth="1.5"
                      className="animate-ring-breathe"
                      pointerEvents="none"
                    />
                  )}

                  {/* Glow halo when dragging or lit */}
                  {(isOn || isDragging) && (
                    <circle
                      cx="214"
                      cy={ringCy}
                      r={isDragging ? 18 : 13}
                      fill={activeAccent}
                      opacity={isDragging ? 0.28 : 0.16}
                      pointerEvents="none"
                    />
                  )}

                  {/* Brass/colored pull ring */}
                  <circle
                    cx="214"
                    cy={ringCy}
                    r="8.5"
                    fill="#0d1117"
                    stroke={activeAccent}
                    strokeWidth="2.8"
                  />
                  <circle
                    cx="214"
                    cy={ringCy}
                    r="2.6"
                    fill={activeAccent}
                  />
                </g>
              </g>
            </svg>
          </div>

          {/* Caption */}
          <div className="mt-1 flex flex-col items-center text-center">
            <button
              type="button"
              onClick={cycleLamp}
              className="text-xs font-medium tracking-wide transition-colors cursor-pointer whitespace-nowrap"
              style={{ color: isOn && theme ? theme.softText : '#94a3b8' }}
            >
              {isOn && theme
                ? `${theme.label} · Pull again to switch`
                : 'Pull the cord'}
            </button>
          </div>
        </div>

        {/* Right: Obsidian Sign-In Card (reveals smoothly when lamp is ON) */}
        <div
          aria-hidden={!isOn}
          className={`w-full max-w-[410px] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            isOn
              ? 'opacity-100 translate-y-0 md:translate-x-0 pointer-events-auto'
              : 'opacity-0 translate-y-4 md:translate-y-0 md:translate-x-8 pointer-events-none max-h-0 md:max-h-none overflow-hidden md:overflow-visible'
          }`}
        >
          <div
            className="relative rounded-2xl bg-[#10141a]/95 p-6 sm:p-8 shadow-[0_28px_70px_rgba(0,0,0,0.72)] transition-colors duration-300"
            style={{
              border: `1px solid ${theme ? theme.borderTint : 'rgba(255,255,255,0.08)'}`,
            }}
          >
            {/* Subtle top hairline accent highlight */}
            <div
              className="pointer-events-none absolute top-0 left-8 right-8 h-[1.5px] rounded-full transition-colors duration-300"
              style={{
                background: theme
                  ? `linear-gradient(90deg, transparent 0%, ${theme.accent} 50%, transparent 100%)`
                  : 'transparent',
              }}
            />

            <p
              className="text-[11px] font-semibold uppercase tracking-[0.22em] transition-colors duration-300"
              style={{ color: theme?.softText ?? '#94a3b8' }}
            >
              Player Access
            </p>
            <h2 className="mt-1.5 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              Welcome
            </h2>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              Sign in with Google to save your high scores, coin bank, and unlocked student outfits across sessions.
            </p>

            {/* Unboxed feature summary */}
            <div className="mt-5 flex items-center justify-between gap-2 border-y border-white/10 py-3.5 text-xs text-slate-300">
              <div className="flex items-center gap-1.5 whitespace-nowrap">
                <Trophy
                  className="h-3.5 w-3.5 shrink-0 transition-colors duration-300"
                  style={{ color: theme?.accent ?? '#f0b849' }}
                  aria-hidden="true"
                />
                <span>Best Scores</span>
              </div>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <div className="flex items-center gap-1.5 whitespace-nowrap">
                <Coins
                  className="h-3.5 w-3.5 shrink-0 transition-colors duration-300"
                  style={{ color: theme?.accent ?? '#f0b849' }}
                  aria-hidden="true"
                />
                <span>Coin Bank</span>
              </div>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <div className="flex items-center gap-1.5 whitespace-nowrap">
                <Shirt
                  className="h-3.5 w-3.5 shrink-0 transition-colors duration-300"
                  style={{ color: theme?.accent ?? '#f0b849' }}
                  aria-hidden="true"
                />
                <span>Saved Skins</span>
              </div>
            </div>

            {activeError && (
              <div
                role="alert"
                className="mt-5 rounded-xl border border-rose-500/40 bg-rose-950/60 px-4 py-3 text-xs font-medium text-rose-200"
              >
                {activeError}
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={busy || !isOn}
              onMouseEnter={() => setBtnHover(true)}
              onMouseLeave={() => setBtnHover(false)}
              className="mt-6 flex w-full items-center justify-center gap-3 rounded-xl px-5 py-3.5 text-sm font-extrabold shadow-lg active:scale-[0.985] disabled:opacity-65 disabled:cursor-wait transition-all duration-200 cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: btnHover && theme ? theme.accentHover : (theme?.accent ?? '#f0b849'),
                color: theme?.buttonText ?? '#0b0e12',
                boxShadow: theme ? `0 10px 28px ${theme.floorGlow}` : 'none',
              }}
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white shadow-sm shrink-0">
                <GoogleMark />
              </span>
              <span>
                {loadingProfile
                  ? 'Loading your profile...'
                  : signingIn
                    ? 'Signing in...'
                    : 'Continue with Google'}
              </span>
            </button>

            <button
              type="button"
              onClick={onGuestPlay}
              disabled={busy || !isOn}
              className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-bold text-slate-200 hover:bg-white/10 hover:text-white active:scale-[0.985] disabled:opacity-50 transition-all duration-200 cursor-pointer whitespace-nowrap"
            >
              Play as Guest
            </button>

            <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
              <ShieldCheck
                className="h-3.5 w-3.5 shrink-0 transition-colors duration-300"
                style={{ color: theme?.accent ?? '#34d399' }}
                aria-hidden="true"
              />
              <span>Google syncs scores globally · Guests play locally</span>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom subtle hint bar */}
      <footer className="relative z-10 w-full max-w-5xl text-center text-[11px] text-slate-500 shrink-0">
        {isOn
          ? 'Drag or tap the cord to change lighting · One more pull after White turns it off'
          : 'Tap or drag the hanging cord down to turn on the lamp'}
      </footer>
    </main>
  );
}
