import { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Bus,
  ChevronDown,
  ChevronUp,
  Coins,
  Flag,
  Flame,
  Gamepad2,
  Gift,
  Magnet,
  Shield,
  Snowflake,
  Sparkles,
  Swords,
  X,
  Zap,
} from 'lucide-react';

interface GameGuideModalProps {
  onClose: () => void;
}

type GuideTab = 'avoid' | 'grab' | 'controls' | 'modes';

interface GuideItem {
  title: string;
  tag: string;
  desc: string;
  icon: typeof Coins;
  tone: 'rose' | 'emerald' | 'amber' | 'cyan' | 'sky';
}

const AVOID_ITEMS: GuideItem[] = [
  {
    title: 'Parked Trotros',
    tag: 'CHANGE LANE',
    desc: 'Stationary campus buses block the whole lane. Swipe left or right to pass around them.',
    icon: Bus,
    tone: 'rose',
  },
  {
    title: 'Moving Trotros',
    tag: 'SWITCH EARLY',
    desc: 'Oncoming yellow-and-blue Trotros with blinking hazards move fast toward you. Move out early!',
    icon: AlertTriangle,
    tone: 'rose',
  },
  {
    title: 'Okada Riders',
    tag: 'FAST LANE',
    desc: 'Red-and-black motorbike riders speed toward you down a single lane with glowing headlights. Dodge left or right early!',
    icon: Zap,
    tone: 'rose',
  },
  {
    title: 'Overhead Barriers & Gates',
    tag: 'SLIDE DOWN',
    desc: 'High campus bars block standing runners. Swipe down (or press Down / S) to slide cleanly underneath.',
    icon: ChevronDown,
    tone: 'amber',
  },
  {
    title: 'Potholes & Low Hazards',
    tag: 'JUMP UP',
    desc: 'Low road hazards and construction cones trip you up. Swipe up, tap, or press Space to leap over.',
    icon: ChevronUp,
    tone: 'amber',
  },
  {
    title: 'Lecturer Exam Papers',
    tag: 'DODGE LANE',
    desc: 'When the angry lecturer throws exam sheets, watch the red lane warning marker and step aside.',
    icon: Flame,
    tone: 'rose',
  },
  {
    title: 'Paper Storm Barrage (Boss)',
    tag: 'FIND SAFE LANE',
    desc: 'Multiple exam papers fly down at once during Boss Face-Off. Spot the open lane and dash through.',
    icon: AlertTriangle,
    tone: 'rose',
  },
];

const GRAB_ITEMS: GuideItem[] = [
  {
    title: 'Gold Coins',
    tag: 'COMBO ×5',
    desc: 'Collect coins to unlock runners, outfits, boards, trails, and pre-run boosts. Grab streaks build up to a ×5 score combo!',
    icon: Coins,
    tone: 'amber',
  },
  {
    title: 'Energy / Speed Boost',
    tag: 'BURST + SHIELD',
    desc: 'Launches you ahead at high speed for bonus points and absorbs up to 2 hits while active.',
    icon: Zap,
    tone: 'cyan',
  },
  {
    title: 'Coin Magnet',
    tag: 'AUTO PULL',
    desc: 'Pulls nearby gold coins across all 3 lanes straight to your runner automatically.',
    icon: Magnet,
    tone: 'amber',
  },
  {
    title: 'Time Freeze',
    tag: 'SLOW MOTION',
    desc: 'Slows down traffic, moving Trotros, and hazards so you can weave cleanly through intense levels.',
    icon: Snowflake,
    tone: 'sky',
  },
  {
    title: 'Shield',
    tag: '1 FREE HIT',
    desc: 'Surrounds you with a protective bubble that blocks 1 crash or exam paper hit without losing a heart.',
    icon: Shield,
    tone: 'emerald',
  },
  {
    title: 'Hoverboard',
    tag: 'GLIDE + SAVE',
    desc: 'Ride above the asphalt with extra speed and survive 1 obstacle crash automatically.',
    icon: Sparkles,
    tone: 'amber',
  },
  {
    title: 'Mystery Gift',
    tag: 'JACKPOT',
    desc: 'Open floating campus gift boxes for jackpot coin drops or surprise power-ups.',
    icon: Gift,
    tone: 'emerald',
  },
  {
    title: 'Blue Counter Orb (Boss)',
    tag: 'HIT THE BOSS',
    desc: 'Only appears during the Lecturer Face-Off! Grab it to fire a counter shot back at the lecturer and drain his HP.',
    icon: Swords,
    tone: 'cyan',
  },
  {
    title: 'Boost Jump Pads',
    tag: 'LAUNCH +40',
    desc: 'Glowing chevron ramp tiles on the asphalt launch you smoothly into the air over hazards and straight through bonus coin arcs!',
    icon: ChevronUp,
    tone: 'cyan',
  },
  {
    title: 'Coin Fever Alleys',
    tag: 'MEGA COINS',
    desc: 'Golden campus banners mark bonus lanes packed with dense rows of coins across all three lanes. Weave across to cash in!',
    icon: Coins,
    tone: 'amber',
  },
];

const CONTROL_ITEMS: GuideItem[] = [
  {
    title: 'Swipe Left / Right',
    tag: '← / → or A / D',
    desc: 'Switch lanes quickly to dodge parked or oncoming Trotros and line up coin trails.',
    icon: Gamepad2,
    tone: 'cyan',
  },
  {
    title: 'Swipe Up or Tap',
    tag: '↑ / W / SPACE',
    desc: 'Jump over potholes and low barriers. Jump buffering lets you tap right before landing for instant hops.',
    icon: ChevronUp,
    tone: 'emerald',
  },
  {
    title: 'Swipe Down',
    tag: '↓ / S',
    desc: 'Slide low underneath overhead campus gates and barriers.',
    icon: ChevronDown,
    tone: 'amber',
  },
  {
    title: 'Double-Tap or Bag Slot',
    tag: 'KEY: E',
    desc: 'Activate your saved power-up anytime during the run, or tap any held power-up badge on screen.',
    icon: Zap,
    tone: 'sky',
  },
  {
    title: 'Optional Touch Buttons',
    tag: 'SETTINGS',
    desc: 'Prefer buttons over swipes? Turn on On-Screen Steer Pads inside the Settings menu.',
    icon: Gamepad2,
    tone: 'emerald',
  },
];

const MODE_ITEMS: GuideItem[] = [
  {
    title: 'Ghana Campus Tour',
    tag: '6 CAMPUSES',
    desc: 'Start your run at Accra Technical University, then race into University of Ghana, KNUST, UCC, Ashesi, and UPSA as levels climb.',
    icon: Flag,
    tone: 'emerald',
  },
  {
    title: 'Lecturer Boss Face-Off (2:00)',
    tag: 'HP BAR + KO',
    desc: 'At 2 minutes, the camera flips around so you face the chasing lecturer! Dodge his attacks and grab Blue Counter Orbs to knock him out for +500 bonus points, Boss trophies, and the exclusive Dean Slayer outfit.',
    icon: Swords,
    tone: 'rose',
  },
  {
    title: 'Pre-Run Coin Boosts',
    tag: 'LOCKER → STYLE',
    desc: 'Spend banked coins before a run on Head Start, Bonus Shield, or Double Score to chase huge personal bests.',
    icon: Sparkles,
    tone: 'amber',
  },
  {
    title: 'Multiplayer & AI Quick Run',
    tag: 'SPRINT / ENDLESS',
    desc: 'Challenge friends online or race AI bots on Chill, Pro, or Chaos difficulty. Choose Endless survival or a Finish-Line Sprint arch (1200m or 2200m).',
    icon: Flag,
    tone: 'cyan',
  },
  {
    title: 'Dynamic Weather Bonuses',
    tag: '1.25× REWARDS',
    desc: 'Rain makes steering feel slicker while boosting coin values by 1.25×. Harmattan winds give golden haze and 1.25× score bonuses!',
    icon: Sparkles,
    tone: 'sky',
  },
  {
    title: 'Your Best Ghost & Campus Battle',
    tag: 'PB GHOST',
    desc: 'In solo runs, a translucent cyan ghost replays your Personal Best run! Pick your Ghana university inside Ranks → Schools Battle so every run counts.',
    icon: Flag,
    tone: 'emerald',
  },
];

const TONE_CLASSES: Record<
  GuideItem['tone'],
  { card: string; iconBg: string; tag: string }
> = {
  rose: {
    card: 'border-rose-500/30 bg-rose-950/20',
    iconBg: 'bg-rose-500/20 text-rose-300',
    tag: 'bg-rose-500/20 text-rose-200',
  },
  emerald: {
    card: 'border-emerald-500/30 bg-emerald-950/20',
    iconBg: 'bg-emerald-500/20 text-emerald-300',
    tag: 'bg-emerald-500/20 text-emerald-200',
  },
  amber: {
    card: 'border-amber-500/30 bg-amber-950/20',
    iconBg: 'bg-amber-500/20 text-amber-300',
    tag: 'bg-amber-500/20 text-amber-200',
  },
  cyan: {
    card: 'border-cyan-500/30 bg-cyan-950/20',
    iconBg: 'bg-cyan-500/20 text-cyan-300',
    tag: 'bg-cyan-500/20 text-cyan-200',
  },
  sky: {
    card: 'border-sky-500/30 bg-sky-950/20',
    iconBg: 'bg-sky-500/20 text-sky-300',
    tag: 'bg-sky-500/20 text-sky-200',
  },
};

export function GameGuideModal({ onClose }: GameGuideModalProps) {
  const [tab, setTab] = useState<GuideTab>('avoid');

  const items =
    tab === 'avoid'
      ? AVOID_ITEMS
      : tab === 'grab'
        ? GRAB_ITEMS
        : tab === 'controls'
          ? CONTROL_ITEMS
          : MODE_ITEMS;

  const tabs: { id: GuideTab; label: string; activeClass: string }[] = [
    { id: 'avoid', label: 'Avoid', activeClass: 'bg-rose-500 text-white' },
    { id: 'grab', label: 'Grab', activeClass: 'bg-emerald-500 text-slate-950' },
    { id: 'controls', label: 'Controls', activeClass: 'bg-cyan-400 text-slate-950' },
    { id: 'modes', label: 'Modes', activeClass: 'bg-amber-400 text-slate-950' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 safe-modal-pad"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[86dvh] w-full max-w-lg flex-col rounded-2xl border border-white/15 bg-slate-950 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="guide-modal-title"
                className="font-display text-lg font-extrabold text-white leading-tight"
              >
                Campus Runner Guide
              </h2>
              <p className="text-[11px] font-medium text-slate-400">
                What to dodge, what to grab &amp; how to win
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Category Tabs */}
        <div className="grid grid-cols-4 gap-1.5 border-b border-white/10 px-4 py-3 shrink-0">
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-xl px-2 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                  active
                    ? t.activeClass
                    : 'bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5">
          {tab === 'avoid' && (
            <p className="px-1 text-xs font-medium text-rose-200/90">
              Touching these costs a heart (you start with 3 hearts unless protected by a Shield, Hoverboard, or Speed Boost).
            </p>
          )}
          {tab === 'grab' && (
            <p className="px-1 text-xs font-medium text-emerald-200/90">
              Pick up everything glowing on the road — coins, gifts, power-ups, and blue counter orbs during the Boss fight!
            </p>
          )}

          {items.map((item) => {
            const Icon = item.icon;
            const style = TONE_CLASSES[item.tone];
            return (
              <div
                key={item.title}
                className={`flex items-start gap-3 rounded-xl border p-3 ${style.card}`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${style.iconBg}`}
                >
                  <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <h3 className="font-display text-sm font-extrabold text-white">
                      {item.title}
                    </h3>
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide whitespace-nowrap ${style.tag}`}
                    >
                      {item.tag}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="border-t border-white/10 px-5 py-3.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl bg-emerald-500 py-3 font-display text-sm font-extrabold text-slate-950 hover:bg-emerald-400 active:scale-[0.98] transition-all cursor-pointer"
          >
            Got it — Let&apos;s Run!
          </button>
        </div>
      </div>
    </div>
  );
}
