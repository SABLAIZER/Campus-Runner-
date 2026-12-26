export type MusicTrackId =
  | 'mixkit_love'
  | 'retro_arcade'
  | 'neon_rush'
  | 'campus_epic'
  | 'when_the_saints'
  | 'ode_to_joy'
  | 'campus_anthem'
  | 'midnight_drive'
  | 'cloud_thoughts'
  | 'neon_switch';
export type MusicMode = 'menu' | 'play';

export interface MusicTrackMeta {
  id: MusicTrackId;
  title: string;
  subtitle: string;
  bpm: number;
  stepMs: number;
  totalSteps: number;
  style?: 'classic' | 'emotrap' | 'audio';
  audioSrc?: string;
}

interface NoteEvent {
  step: number;
  midi: number;
  len: number; // duration in 8th-note steps
  vel?: number;
}

interface ChordEvent {
  step: number;
  midis: number[];
  len: number;
}

interface LyricCue {
  step: number;
  text: string;
}

interface MusicTrackData extends MusicTrackMeta {
  melody: NoteEvent[];
  bass: NoteEvent[];
  chords: ChordEvent[];
  lyrics: LyricCue[];
}

export interface AudioSettings {
  sfxVolume: number;
  musicVolume: number;
  muted: boolean;
  trackId: MusicTrackId;
  showLyrics: boolean;
}

const AUDIO_STORAGE_KEY = 'campus_runner_audio_v1';
const MIXKIT_DEFAULT_MIGRATION_KEY = 'campus_runner_mixkit_love_default_v1';

const DEFAULT_SETTINGS: AudioSettings = {
  sfxVolume: 0.8,
  musicVolume: 0.55,
  muted: false,
  trackId: 'mixkit_love',
  showLyrics: true,
};

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// ---------- SONG 1: "When the Saints Go Marching In" (Public Domain, Key of G Major, 128 BPM) ----------
// 8th-note grid: 1 bar = 8 steps, 16 bars = 128 steps
const WHEN_THE_SAINTS: MusicTrackData = {
  id: 'when_the_saints',
  title: 'When The Saints',
  subtitle: 'Classic Sing-Along',
  bpm: 128,
  stepMs: 234, // 60000 / 128 / 2
  totalSteps: 128,
  melody: [
    // Phrase 1: "Oh when the saints..." (bars 1-2)
    { step: 2, midi: 67, len: 2 }, // G4
    { step: 4, midi: 71, len: 2 }, // B4
    { step: 6, midi: 72, len: 2 }, // C5
    { step: 8, midi: 74, len: 8, vel: 1.08 }, // D5 (saints)
    // Phrase 2: "Oh when the saints..." (bars 3-4)
    { step: 18, midi: 67, len: 2 },
    { step: 20, midi: 71, len: 2 },
    { step: 22, midi: 72, len: 2 },
    { step: 24, midi: 74, len: 8, vel: 1.08 },
    // Phrase 3: "Oh when the saints go marching in" (bars 5-8)
    { step: 34, midi: 67, len: 2 },
    { step: 36, midi: 71, len: 2 },
    { step: 38, midi: 72, len: 2 },
    { step: 40, midi: 74, len: 4 },
    { step: 44, midi: 71, len: 4 },
    { step: 48, midi: 67, len: 4 },
    { step: 52, midi: 71, len: 4 },
    { step: 56, midi: 69, len: 8, vel: 1.05 }, // A4 (in)
    // Phrase 4: "Oh Lord I want to be in that number" (bars 9-12)
    { step: 66, midi: 71, len: 2 },
    { step: 68, midi: 71, len: 2 },
    { step: 70, midi: 69, len: 2 },
    { step: 72, midi: 67, len: 5 },
    { step: 78, midi: 67, len: 2 },
    { step: 80, midi: 71, len: 4 },
    { step: 84, midi: 74, len: 4 },
    { step: 88, midi: 74, len: 2 },
    { step: 90, midi: 72, len: 6, vel: 1.06 }, // C5 (number)
    // Phrase 5: "When the saints go marching in!" (bars 13-16)
    { step: 98, midi: 71, len: 2 },
    { step: 100, midi: 72, len: 2 },
    { step: 102, midi: 74, len: 4 },
    { step: 106, midi: 71, len: 4 },
    { step: 110, midi: 67, len: 4 },
    { step: 114, midi: 69, len: 4 },
    { step: 118, midi: 67, len: 9, vel: 1.12 }, // G4 (home!)
  ],
  chords: [
    { step: 0, midis: [55, 59, 62], len: 8 }, // G
    { step: 8, midis: [55, 59, 62], len: 8 },
    { step: 16, midis: [55, 59, 62], len: 8 },
    { step: 24, midis: [55, 59, 62], len: 8 },
    { step: 32, midis: [55, 59, 62], len: 8 },
    { step: 40, midis: [55, 59, 62], len: 8 },
    { step: 48, midis: [55, 59, 62], len: 8 },
    { step: 56, midis: [50, 57, 62], len: 8 }, // D
    { step: 64, midis: [55, 59, 62], len: 8 },
    { step: 72, midis: [55, 59, 62], len: 8 },
    { step: 80, midis: [55, 59, 62], len: 8 },
    { step: 88, midis: [48, 55, 60], len: 8 }, // C
    { step: 96, midis: [48, 55, 60], len: 8 },
    { step: 104, midis: [55, 59, 62], len: 8 },
    { step: 112, midis: [50, 57, 62], len: 6 }, // D
    { step: 118, midis: [55, 59, 62], len: 10 }, // G
  ],
  bass: [
    { step: 0, midi: 43, len: 3 }, { step: 4, midi: 50, len: 3 },
    { step: 8, midi: 43, len: 3 }, { step: 12, midi: 47, len: 3 },
    { step: 16, midi: 43, len: 3 }, { step: 20, midi: 50, len: 3 },
    { step: 24, midi: 43, len: 3 }, { step: 28, midi: 50, len: 3 },
    { step: 32, midi: 43, len: 3 }, { step: 36, midi: 47, len: 3 },
    { step: 40, midi: 43, len: 3 }, { step: 44, midi: 50, len: 3 },
    { step: 48, midi: 43, len: 3 }, { step: 52, midi: 47, len: 3 },
    { step: 56, midi: 50, len: 3 }, { step: 60, midi: 45, len: 3 },
    { step: 64, midi: 43, len: 3 }, { step: 68, midi: 50, len: 3 },
    { step: 72, midi: 43, len: 3 }, { step: 76, midi: 47, len: 3 },
    { step: 80, midi: 43, len: 3 }, { step: 84, midi: 47, len: 3 },
    { step: 88, midi: 48, len: 3 }, { step: 92, midi: 43, len: 3 },
    { step: 96, midi: 48, len: 3 }, { step: 100, midi: 48, len: 3 },
    { step: 104, midi: 43, len: 3 }, { step: 108, midi: 47, len: 3 },
    { step: 112, midi: 50, len: 3 }, { step: 116, midi: 45, len: 2 },
    { step: 118, midi: 43, len: 4 }, { step: 124, midi: 50, len: 3 },
  ],
  lyrics: [
    { step: 0, text: 'Oh, when the saints...' },
    { step: 16, text: 'Oh, when the saints...' },
    { step: 32, text: 'Oh, when the saints go marching in!' },
    { step: 64, text: 'Oh Lord, I want to be in that number...' },
    { step: 96, text: 'When the saints go marching in!' },
  ],
};

// ---------- SONG 2: "Ode to Joy" (Beethoven, Public Domain, Key of C Major, 126 BPM) ----------
// 8th-note grid: 1 bar = 8 steps, 16 bars = 128 steps
const ODE_TO_JOY: MusicTrackData = {
  id: 'ode_to_joy',
  title: 'Ode to Joy',
  subtitle: 'Iconic Stadium Anthem',
  bpm: 126,
  stepMs: 238,
  totalSteps: 128,
  melody: [
    // Bar 1: E E F G
    { step: 0, midi: 64, len: 2 }, { step: 2, midi: 64, len: 2 }, { step: 4, midi: 65, len: 2 }, { step: 6, midi: 67, len: 2 },
    // Bar 2: G F E D
    { step: 8, midi: 67, len: 2 }, { step: 10, midi: 65, len: 2 }, { step: 12, midi: 64, len: 2 }, { step: 14, midi: 62, len: 2 },
    // Bar 3: C C D E
    { step: 16, midi: 60, len: 2 }, { step: 18, midi: 60, len: 2 }, { step: 20, midi: 62, len: 2 }, { step: 22, midi: 64, len: 2 },
    // Bar 4: E. D D-
    { step: 24, midi: 64, len: 3 }, { step: 27, midi: 62, len: 1 }, { step: 28, midi: 62, len: 4 },
    // Bar 5: E E F G
    { step: 32, midi: 64, len: 2 }, { step: 34, midi: 64, len: 2 }, { step: 36, midi: 65, len: 2 }, { step: 38, midi: 67, len: 2 },
    // Bar 6: G F E D
    { step: 40, midi: 67, len: 2 }, { step: 42, midi: 65, len: 2 }, { step: 44, midi: 64, len: 2 }, { step: 46, midi: 62, len: 2 },
    // Bar 7: C C D E
    { step: 48, midi: 60, len: 2 }, { step: 50, midi: 60, len: 2 }, { step: 52, midi: 62, len: 2 }, { step: 54, midi: 64, len: 2 },
    // Bar 8: D. C C-
    { step: 56, midi: 62, len: 3 }, { step: 59, midi: 60, len: 1 }, { step: 60, midi: 60, len: 4, vel: 1.08 },
    // Bar 9: D D E C
    { step: 64, midi: 62, len: 2 }, { step: 66, midi: 62, len: 2 }, { step: 68, midi: 64, len: 2 }, { step: 70, midi: 60, len: 2 },
    // Bar 10: D E-F E C
    { step: 72, midi: 62, len: 2 }, { step: 74, midi: 64, len: 1 }, { step: 75, midi: 65, len: 1 }, { step: 76, midi: 64, len: 2 }, { step: 78, midi: 60, len: 2 },
    // Bar 11: D E-F E D
    { step: 80, midi: 62, len: 2 }, { step: 82, midi: 64, len: 1 }, { step: 83, midi: 65, len: 1 }, { step: 84, midi: 64, len: 2 }, { step: 86, midi: 62, len: 2 },
    // Bar 12: C D G3-
    { step: 88, midi: 60, len: 2 }, { step: 90, midi: 62, len: 2 }, { step: 92, midi: 55, len: 4 },
    // Bar 13: E E F G
    { step: 96, midi: 64, len: 2 }, { step: 98, midi: 64, len: 2 }, { step: 100, midi: 65, len: 2 }, { step: 102, midi: 67, len: 2 },
    // Bar 14: G F E D
    { step: 104, midi: 67, len: 2 }, { step: 106, midi: 65, len: 2 }, { step: 108, midi: 64, len: 2 }, { step: 110, midi: 62, len: 2 },
    // Bar 15: C C D E
    { step: 112, midi: 60, len: 2 }, { step: 114, midi: 60, len: 2 }, { step: 116, midi: 62, len: 2 }, { step: 118, midi: 64, len: 2 },
    // Bar 16: D. C C-
    { step: 120, midi: 62, len: 3 }, { step: 123, midi: 60, len: 1 }, { step: 124, midi: 60, len: 4, vel: 1.12 },
  ],
  chords: [
    { step: 0, midis: [48, 55, 60], len: 8 }, // C
    { step: 8, midis: [55, 59, 62], len: 8 }, // G
    { step: 16, midis: [48, 55, 60], len: 8 }, // C
    { step: 24, midis: [55, 59, 62], len: 8 }, // G
    { step: 32, midis: [48, 55, 60], len: 8 }, // C
    { step: 40, midis: [55, 59, 62], len: 8 }, // G
    { step: 48, midis: [48, 55, 60], len: 8 }, // C
    { step: 56, midis: [55, 59, 62], len: 4 }, { step: 60, midis: [48, 55, 60], len: 4 },
    { step: 64, midis: [55, 59, 62], len: 8 }, // G
    { step: 72, midis: [55, 59, 62], len: 8 },
    { step: 80, midis: [55, 59, 62], len: 8 },
    { step: 88, midis: [53, 57, 60], len: 4 }, { step: 92, midis: [55, 59, 62], len: 4 },
    { step: 96, midis: [48, 55, 60], len: 8 }, // C
    { step: 104, midis: [55, 59, 62], len: 8 }, // G
    { step: 112, midis: [48, 55, 60], len: 8 }, // C
    { step: 120, midis: [55, 59, 62], len: 4 }, { step: 124, midis: [48, 55, 60], len: 4 },
  ],
  bass: [
    { step: 0, midi: 48, len: 3 }, { step: 4, midi: 43, len: 3 },
    { step: 8, midi: 43, len: 3 }, { step: 12, midi: 50, len: 3 },
    { step: 16, midi: 48, len: 3 }, { step: 20, midi: 43, len: 3 },
    { step: 24, midi: 43, len: 3 }, { step: 28, midi: 43, len: 3 },
    { step: 32, midi: 48, len: 3 }, { step: 36, midi: 43, len: 3 },
    { step: 40, midi: 43, len: 3 }, { step: 44, midi: 50, len: 3 },
    { step: 48, midi: 48, len: 3 }, { step: 52, midi: 43, len: 3 },
    { step: 56, midi: 43, len: 3 }, { step: 60, midi: 48, len: 3 },
    { step: 64, midi: 43, len: 3 }, { step: 68, midi: 48, len: 3 },
    { step: 72, midi: 43, len: 3 }, { step: 76, midi: 48, len: 3 },
    { step: 80, midi: 43, len: 3 }, { step: 84, midi: 45, len: 3 },
    { step: 88, midi: 41, len: 3 }, { step: 92, midi: 43, len: 3 },
    { step: 96, midi: 48, len: 3 }, { step: 100, midi: 43, len: 3 },
    { step: 104, midi: 43, len: 3 }, { step: 108, midi: 50, len: 3 },
    { step: 112, midi: 48, len: 3 }, { step: 116, midi: 43, len: 3 },
    { step: 120, midi: 43, len: 3 }, { step: 124, midi: 48, len: 4 },
  ],
  lyrics: [
    { step: 0, text: 'Joyful, joyful, run the avenue...' },
    { step: 32, text: 'Keep on sprinting, dodge the traffic...' },
    { step: 64, text: 'Rise up higher, claim the trophy...' },
    { step: 96, text: 'Race to victory, Ode to Joy!' },
  ],
};

// ---------- SONG 3: "Campus Anthem" (Original Highlife/Afropop groove, C Major, 118 BPM) ----------
const CAMPUS_ANTHEM: MusicTrackData = {
  id: 'campus_anthem',
  title: 'Campus Anthem',
  subtitle: 'Original Highlife Groove',
  bpm: 118,
  stepMs: 254,
  totalSteps: 64,
  melody: [
    { step: 0, midi: 72, len: 2 }, { step: 2, midi: 76, len: 2 }, { step: 4, midi: 74, len: 2 }, { step: 6, midi: 72, len: 2 },
    { step: 8, midi: 69, len: 2 }, { step: 10, midi: 72, len: 2 }, { step: 12, midi: 74, len: 4 },
    { step: 16, midi: 76, len: 2 }, { step: 18, midi: 79, len: 2 }, { step: 20, midi: 76, len: 2 }, { step: 22, midi: 74, len: 2 },
    { step: 24, midi: 72, len: 4 }, { step: 28, midi: 69, len: 2 }, { step: 30, midi: 67, len: 2 },
    { step: 32, midi: 69, len: 2 }, { step: 34, midi: 72, len: 2 }, { step: 36, midi: 76, len: 2 }, { step: 38, midi: 79, len: 2 },
    { step: 40, midi: 81, len: 3 }, { step: 43, midi: 79, len: 1 }, { step: 44, midi: 76, len: 4 },
    { step: 48, midi: 74, len: 2 }, { step: 50, midi: 76, len: 2 }, { step: 52, midi: 72, len: 2 }, { step: 54, midi: 74, len: 2 },
    { step: 56, midi: 72, len: 6, vel: 1.08 },
  ],
  chords: [
    { step: 0, midis: [48, 55, 60], len: 8 }, // C
    { step: 8, midis: [45, 52, 57], len: 8 }, // Am
    { step: 16, midis: [41, 48, 53], len: 8 }, // F
    { step: 24, midis: [43, 50, 55], len: 8 }, // G
    { step: 32, midis: [45, 52, 57], len: 8 }, // Am
    { step: 40, midis: [41, 48, 53], len: 8 }, // F
    { step: 48, midis: [43, 50, 55], len: 8 }, // G
    { step: 56, midis: [48, 55, 60], len: 8 }, // C
  ],
  bass: [
    { step: 0, midi: 48, len: 2 }, { step: 3, midi: 48, len: 2 }, { step: 6, midi: 43, len: 2 },
    { step: 8, midi: 45, len: 2 }, { step: 11, midi: 45, len: 2 }, { step: 14, midi: 48, len: 2 },
    { step: 16, midi: 41, len: 2 }, { step: 19, midi: 41, len: 2 }, { step: 22, midi: 45, len: 2 },
    { step: 24, midi: 43, len: 2 }, { step: 27, midi: 43, len: 2 }, { step: 30, midi: 50, len: 2 },
    { step: 32, midi: 45, len: 2 }, { step: 35, midi: 45, len: 2 }, { step: 38, midi: 48, len: 2 },
    { step: 40, midi: 41, len: 2 }, { step: 43, midi: 41, len: 2 }, { step: 46, midi: 45, len: 2 },
    { step: 48, midi: 43, len: 2 }, { step: 51, midi: 43, len: 2 }, { step: 54, midi: 47, len: 2 },
    { step: 56, midi: 48, len: 4 }, { step: 61, midi: 55, len: 2 },
  ],
  lyrics: [
    { step: 0, text: 'Run, run, down the campus road!' },
    { step: 16, text: 'Grab the coins and beat the clock!' },
    { step: 32, text: 'Oh-oh-oh, the lecturer is close!' },
    { step: 48, text: 'Sprint all the way to number one!' },
  ],
};

// ---------- TRACK 4: "Midnight Drive" (Original Melodic Emo-Trap, A Minor, 134 BPM) ----------
// 8th-note grid: 1 bar = 8 steps, 8 bars = 64 steps (Am -> F -> C -> G)
const MIDNIGHT_DRIVE: MusicTrackData = {
  id: 'midnight_drive',
  title: 'Midnight Drive',
  subtitle: 'Original Emo-Trap Beat',
  style: 'emotrap',
  bpm: 134,
  stepMs: 224,
  totalSteps: 64,
  melody: [
    // Bars 1-2 (Am) — airy minor guitar/bell arpeggio
    { step: 0, midi: 76, len: 3, vel: 0.95 }, // E5
    { step: 2, midi: 72, len: 2, vel: 0.78 }, // C5
    { step: 4, midi: 69, len: 3, vel: 0.85 }, // A4
    { step: 6, midi: 72, len: 2, vel: 0.72 }, // C5
    { step: 8, midi: 74, len: 3, vel: 0.92 }, // D5
    { step: 10, midi: 72, len: 2, vel: 0.76 }, // C5
    { step: 12, midi: 71, len: 4, vel: 0.84 }, // B4
    // Bars 3-4 (F) — descending emotional pull
    { step: 16, midi: 72, len: 3, vel: 0.95 }, // C5
    { step: 18, midi: 69, len: 2, vel: 0.78 }, // A4
    { step: 20, midi: 65, len: 3, vel: 0.85 }, // F4
    { step: 22, midi: 69, len: 2, vel: 0.74 }, // A4
    { step: 24, midi: 72, len: 2, vel: 0.9 }, // C5
    { step: 26, midi: 76, len: 2, vel: 0.86 }, // E5
    { step: 28, midi: 74, len: 4, vel: 0.9 }, // D5
    // Bars 5-6 (C) — bittersweet lift
    { step: 32, midi: 79, len: 3, vel: 0.96 }, // G5
    { step: 34, midi: 76, len: 2, vel: 0.8 }, // E5
    { step: 36, midi: 72, len: 3, vel: 0.86 }, // C5
    { step: 38, midi: 76, len: 2, vel: 0.76 }, // E5
    { step: 40, midi: 77, len: 3, vel: 0.9 }, // F5
    { step: 42, midi: 76, len: 2, vel: 0.8 }, // E5
    { step: 44, midi: 74, len: 4, vel: 0.88 }, // D5
    // Bars 7-8 (G) — resolving turnaround
    { step: 48, midi: 74, len: 3, vel: 0.94 }, // D5
    { step: 50, midi: 71, len: 2, vel: 0.78 }, // B4
    { step: 52, midi: 67, len: 3, vel: 0.84 }, // G4
    { step: 54, midi: 71, len: 2, vel: 0.74 }, // B4
    { step: 56, midi: 72, len: 3, vel: 0.92 }, // C5
    { step: 58, midi: 71, len: 2, vel: 0.82 }, // B4
    { step: 60, midi: 69, len: 4, vel: 0.88 }, // A4
  ],
  chords: [
    { step: 0, midis: [45, 52, 57, 60], len: 16 }, // Am7
    { step: 16, midis: [41, 48, 53, 57], len: 16 }, // Fmaj7
    { step: 32, midis: [48, 55, 60, 64], len: 16 }, // C
    { step: 48, midis: [43, 50, 55, 59], len: 16 }, // G
  ],
  bass: [
    { step: 0, midi: 33, len: 6 }, { step: 10, midi: 33, len: 4 }, { step: 14, midi: 36, len: 2 },
    { step: 16, midi: 29, len: 6 }, { step: 26, midi: 29, len: 4 }, { step: 30, midi: 33, len: 2 },
    { step: 32, midi: 36, len: 6 }, { step: 42, midi: 36, len: 4 }, { step: 46, midi: 38, len: 2 },
    { step: 48, midi: 31, len: 6 }, { step: 58, midi: 31, len: 4 }, { step: 62, midi: 35, len: 2 },
  ],
  lyrics: [
    { step: 0, text: 'Midnight drive under campus lights...' },
    { step: 16, text: 'Chasing dreams through the pouring rain...' },
    { step: 32, text: 'Keep your head up, never slow down...' },
    { step: 48, text: 'Heart racing fast, we run the night...' },
  ],
};

// ---------- TRACK 5: "Cloud Thoughts" (Original Late-Night Trap, E Minor, 140 BPM) ----------
// 8th-note grid: 1 bar = 8 steps, 8 bars = 64 steps (Em -> D -> C -> D)
const CLOUD_THOUGHTS: MusicTrackData = {
  id: 'cloud_thoughts',
  title: 'Cloud Thoughts',
  subtitle: 'Original Melodic Trap',
  style: 'emotrap',
  bpm: 140,
  stepMs: 214,
  totalSteps: 64,
  melody: [
    // Bars 1-2 (Em)
    { step: 0, midi: 71, len: 2, vel: 0.92 }, // B4
    { step: 2, midi: 76, len: 3, vel: 0.98 }, // E5
    { step: 5, midi: 74, len: 2, vel: 0.8 }, // D5
    { step: 8, midi: 71, len: 3, vel: 0.88 }, // B4
    { step: 12, midi: 67, len: 4, vel: 0.84 }, // G4
    // Bars 3-4 (D)
    { step: 16, midi: 69, len: 2, vel: 0.92 }, // A4
    { step: 18, midi: 74, len: 3, vel: 0.96 }, // D5
    { step: 21, midi: 72, len: 2, vel: 0.8 }, // C5
    { step: 24, midi: 69, len: 3, vel: 0.86 }, // A4
    { step: 28, midi: 66, len: 4, vel: 0.82 }, // F#4
    // Bars 5-6 (C)
    { step: 32, midi: 67, len: 2, vel: 0.92 }, // G4
    { step: 34, midi: 72, len: 3, vel: 0.98 }, // C5
    { step: 37, midi: 71, len: 2, vel: 0.84 }, // B4
    { step: 40, midi: 76, len: 4, vel: 0.94 }, // E5
    { step: 44, midi: 74, len: 4, vel: 0.88 }, // D5
    // Bars 7-8 (D)
    { step: 48, midi: 74, len: 2, vel: 0.94 }, // D5
    { step: 50, midi: 76, len: 2, vel: 0.9 }, // E5
    { step: 52, midi: 74, len: 2, vel: 0.84 }, // D5
    { step: 54, midi: 71, len: 2, vel: 0.86 }, // B4
    { step: 56, midi: 69, len: 4, vel: 0.92 }, // A4
    { step: 60, midi: 71, len: 4, vel: 0.88 }, // B4
  ],
  chords: [
    { step: 0, midis: [40, 47, 52, 55], len: 16 }, // Em
    { step: 16, midis: [38, 45, 50, 54], len: 16 }, // D
    { step: 32, midis: [36, 43, 48, 52], len: 16 }, // C
    { step: 48, midis: [38, 45, 50, 54], len: 16 }, // D
  ],
  bass: [
    { step: 0, midi: 40, len: 5 }, { step: 7, midi: 40, len: 3 }, { step: 12, midi: 39, len: 4 },
    { step: 16, midi: 38, len: 6 }, { step: 26, midi: 38, len: 4 },
    { step: 32, midi: 36, len: 6 }, { step: 42, midi: 36, len: 4 },
    { step: 48, midi: 38, len: 5 }, { step: 56, midi: 38, len: 3 }, { step: 61, midi: 42, len: 3 },
  ],
  lyrics: [
    { step: 0, text: 'Head in the clouds, feet on the road...' },
    { step: 16, text: 'Golden dust drifting past the gate...' },
    { step: 32, text: 'No looking back, just breathe and run...' },
    { step: 48, text: 'Echoes fade as we hit top speed...' },
  ],
};

// ---------- TRACK 6: "Neon Switch" (Original Bass-Boosted Dark Trap, F Minor, 146 BPM) ----------
const NEON_SWITCH: MusicTrackData = {
  id: 'neon_switch',
  title: 'Neon Switch',
  subtitle: 'Original Heavy Bass Beat',
  style: 'emotrap',
  bpm: 146,
  stepMs: 205,
  totalSteps: 64,
  melody: [
    { step: 0, midi: 65, len: 2, vel: 1.0 },
    { step: 4, midi: 68, len: 2, vel: 0.92 },
    { step: 6, midi: 72, len: 2, vel: 0.95 },
    { step: 8, midi: 70, len: 3, vel: 0.9 },
    { step: 12, midi: 68, len: 2, vel: 0.85 },
    { step: 14, midi: 67, len: 2, vel: 0.88 },
    { step: 16, midi: 65, len: 2, vel: 1.0 },
    { step: 20, midi: 73, len: 2, vel: 0.96 },
    { step: 22, midi: 72, len: 2, vel: 0.92 },
    { step: 24, midi: 68, len: 3, vel: 0.88 },
    { step: 28, midi: 67, len: 4, vel: 0.86 },
    { step: 32, midi: 72, len: 2, vel: 1.0 },
    { step: 34, midi: 73, len: 2, vel: 0.95 },
    { step: 36, midi: 72, len: 2, vel: 0.92 },
    { step: 40, midi: 68, len: 2, vel: 0.92 },
    { step: 42, midi: 70, len: 2, vel: 0.9 },
    { step: 44, midi: 68, len: 4, vel: 0.86 },
    { step: 48, midi: 67, len: 2, vel: 0.95 },
    { step: 50, midi: 68, len: 2, vel: 0.92 },
    { step: 52, midi: 70, len: 2, vel: 0.95 },
    { step: 56, midi: 72, len: 3, vel: 1.0 },
    { step: 60, midi: 65, len: 4, vel: 0.94 },
  ],
  chords: [
    { step: 0, midis: [41, 44, 48], len: 16 }, // Fm
    { step: 16, midis: [37, 44, 49], len: 16 }, // Db
    { step: 32, midis: [39, 43, 46], len: 16 }, // Eb
    { step: 48, midis: [36, 40, 43], len: 16 }, // C
  ],
  bass: [
    { step: 0, midi: 29, len: 4 }, { step: 6, midi: 29, len: 3 }, { step: 12, midi: 32, len: 3 },
    { step: 16, midi: 37, len: 4 }, { step: 22, midi: 37, len: 3 }, { step: 28, midi: 36, len: 3 },
    { step: 32, midi: 39, len: 4 }, { step: 38, midi: 39, len: 3 }, { step: 44, midi: 37, len: 3 },
    { step: 48, midi: 36, len: 5 }, { step: 56, midi: 36, len: 3 }, { step: 61, midi: 29, len: 3 },
  ],
  lyrics: [
    { step: 0, text: 'Heavy bass drop · Neon switch!' },
    { step: 16, text: 'Weave through traffic, stay locked in!' },
    { step: 32, text: 'Campus lights flashing as we fly!' },
    { step: 48, text: 'Turn the volume up, hit top gear!' },
  ],
};

// ---------- MIXKIT ROYALTY-FREE TRACK: "Love" (Funk / Groovy Instrumental) ----------
const MIXKIT_LOVE: MusicTrackData = {
  id: 'mixkit_love',
  title: 'Love Groove',
  subtitle: 'Mixkit Royalty-Free Funk',
  bpm: 112,
  stepMs: 268,
  totalSteps: 64,
  style: 'audio',
  audioSrc: '/assets/aistudio/mixkit-love-787_ae0bad35.mp3',
  melody: [],
  bass: [],
  chords: [],
  lyrics: [],
};

// ---------- PIXABAY ROYALTY-FREE TRACKS ----------
const RETRO_ARCADE: MusicTrackData = {
  id: 'retro_arcade',
  title: 'Retro Arcade',
  subtitle: 'Pixabay Funky Chiptune',
  bpm: 118,
  stepMs: 254,
  totalSteps: 64,
  style: 'audio',
  audioSrc: '/assets/aistudio/the_mountain-retro-game-593063_4dc6ccaf.mp3',
  melody: [],
  bass: [],
  chords: [],
  lyrics: [],
};

const NEON_RUSH: MusicTrackData = {
  id: 'neon_rush',
  title: 'Neon Rush EDM',
  subtitle: 'Pixabay Video Game Bass',
  bpm: 140,
  stepMs: 214,
  totalSteps: 64,
  style: 'audio',
  audioSrc: '/assets/aistudio/atlasaudio-video-game-617620_d433792d.mp3',
  melody: [],
  bass: [],
  chords: [],
  lyrics: [],
};

const CAMPUS_EPIC: MusicTrackData = {
  id: 'campus_epic',
  title: 'Epic Chase',
  subtitle: 'Pixabay Cinematic Trailer',
  bpm: 120,
  stepMs: 250,
  totalSteps: 64,
  style: 'audio',
  audioSrc: '/assets/aistudio/atlasaudio-game-trailer-645987_e0d0495a.mp3',
  melody: [],
  bass: [],
  chords: [],
  lyrics: [],
};

export const MUSIC_TRACKS: MusicTrackMeta[] = [
  {
    id: MIXKIT_LOVE.id,
    title: MIXKIT_LOVE.title,
    subtitle: MIXKIT_LOVE.subtitle,
    bpm: MIXKIT_LOVE.bpm,
    stepMs: MIXKIT_LOVE.stepMs,
    totalSteps: MIXKIT_LOVE.totalSteps,
    style: 'audio',
    audioSrc: MIXKIT_LOVE.audioSrc,
  },
  {
    id: RETRO_ARCADE.id,
    title: RETRO_ARCADE.title,
    subtitle: RETRO_ARCADE.subtitle,
    bpm: RETRO_ARCADE.bpm,
    stepMs: RETRO_ARCADE.stepMs,
    totalSteps: RETRO_ARCADE.totalSteps,
    style: 'audio',
    audioSrc: RETRO_ARCADE.audioSrc,
  },
  {
    id: NEON_RUSH.id,
    title: NEON_RUSH.title,
    subtitle: NEON_RUSH.subtitle,
    bpm: NEON_RUSH.bpm,
    stepMs: NEON_RUSH.stepMs,
    totalSteps: NEON_RUSH.totalSteps,
    style: 'audio',
    audioSrc: NEON_RUSH.audioSrc,
  },
  {
    id: CAMPUS_EPIC.id,
    title: CAMPUS_EPIC.title,
    subtitle: CAMPUS_EPIC.subtitle,
    bpm: CAMPUS_EPIC.bpm,
    stepMs: CAMPUS_EPIC.stepMs,
    totalSteps: CAMPUS_EPIC.totalSteps,
    style: 'audio',
    audioSrc: CAMPUS_EPIC.audioSrc,
  },
  {
    id: WHEN_THE_SAINTS.id,
    title: WHEN_THE_SAINTS.title,
    subtitle: WHEN_THE_SAINTS.subtitle,
    bpm: WHEN_THE_SAINTS.bpm,
    stepMs: WHEN_THE_SAINTS.stepMs,
    totalSteps: WHEN_THE_SAINTS.totalSteps,
    style: 'classic',
  },
  {
    id: ODE_TO_JOY.id,
    title: ODE_TO_JOY.title,
    subtitle: ODE_TO_JOY.subtitle,
    bpm: ODE_TO_JOY.bpm,
    stepMs: ODE_TO_JOY.stepMs,
    totalSteps: ODE_TO_JOY.totalSteps,
    style: 'classic',
  },
  {
    id: CAMPUS_ANTHEM.id,
    title: CAMPUS_ANTHEM.title,
    subtitle: CAMPUS_ANTHEM.subtitle,
    bpm: CAMPUS_ANTHEM.bpm,
    stepMs: CAMPUS_ANTHEM.stepMs,
    totalSteps: CAMPUS_ANTHEM.totalSteps,
    style: 'classic',
  },
  {
    id: MIDNIGHT_DRIVE.id,
    title: MIDNIGHT_DRIVE.title,
    subtitle: MIDNIGHT_DRIVE.subtitle,
    bpm: MIDNIGHT_DRIVE.bpm,
    stepMs: MIDNIGHT_DRIVE.stepMs,
    totalSteps: MIDNIGHT_DRIVE.totalSteps,
    style: 'emotrap',
  },
  {
    id: CLOUD_THOUGHTS.id,
    title: CLOUD_THOUGHTS.title,
    subtitle: CLOUD_THOUGHTS.subtitle,
    bpm: CLOUD_THOUGHTS.bpm,
    stepMs: CLOUD_THOUGHTS.stepMs,
    totalSteps: CLOUD_THOUGHTS.totalSteps,
    style: 'emotrap',
  },
  {
    id: NEON_SWITCH.id,
    title: NEON_SWITCH.title,
    subtitle: NEON_SWITCH.subtitle,
    bpm: NEON_SWITCH.bpm,
    stepMs: NEON_SWITCH.stepMs,
    totalSteps: NEON_SWITCH.totalSteps,
    style: 'emotrap',
  },
];

const TRACK_MAP: Record<MusicTrackId, MusicTrackData> = {
  mixkit_love: MIXKIT_LOVE,
  retro_arcade: RETRO_ARCADE,
  neon_rush: NEON_RUSH,
  campus_epic: CAMPUS_EPIC,
  when_the_saints: WHEN_THE_SAINTS,
  ode_to_joy: ODE_TO_JOY,
  campus_anthem: CAMPUS_ANTHEM,
  midnight_drive: MIDNIGHT_DRIVE,
  cloud_thoughts: CLOUD_THOUGHTS,
  neon_switch: NEON_SWITCH,
};

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function isValidTrackId(raw: unknown): raw is MusicTrackId {
  return (
    raw === 'mixkit_love' ||
    raw === 'retro_arcade' ||
    raw === 'neon_rush' ||
    raw === 'campus_epic' ||
    raw === 'when_the_saints' ||
    raw === 'ode_to_joy' ||
    raw === 'campus_anthem' ||
    raw === 'midnight_drive' ||
    raw === 'cloud_thoughts' ||
    raw === 'neon_switch'
  );
}

function loadAudioSettings(): AudioSettings {
  try {
    const raw = localStorage.getItem(AUDIO_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(MIXKIT_DEFAULT_MIGRATION_KEY, '1');
      return { ...DEFAULT_SETTINGS };
    }
    const parsed = JSON.parse(raw) as Partial<AudioSettings>;
    const migrated = localStorage.getItem(MIXKIT_DEFAULT_MIGRATION_KEY) === '1';
    const nextTrackId: MusicTrackId = migrated
      ? isValidTrackId(parsed.trackId)
        ? parsed.trackId
        : DEFAULT_SETTINGS.trackId
      : DEFAULT_SETTINGS.trackId;
    const loaded: AudioSettings = {
      sfxVolume:
        typeof parsed.sfxVolume === 'number' ? clamp01(parsed.sfxVolume) : DEFAULT_SETTINGS.sfxVolume,
      musicVolume:
        typeof parsed.musicVolume === 'number'
          ? clamp01(parsed.musicVolume)
          : DEFAULT_SETTINGS.musicVolume,
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : DEFAULT_SETTINGS.muted,
      trackId: nextTrackId,
      showLyrics:
        typeof parsed.showLyrics === 'boolean' ? parsed.showLyrics : DEFAULT_SETTINGS.showLyrics,
    };
    if (!migrated) {
      localStorage.setItem(MIXKIT_DEFAULT_MIGRATION_KEY, '1');
      saveAudioSettings(loaded);
    }
    return loaded;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function saveAudioSettings(settings: AudioSettings): void {
  try {
    localStorage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota/privacy errors
  }
}

export interface NowPlayingState {
  trackId: MusicTrackId;
  title: string;
  mode: MusicMode;
  lyric: string;
  active: boolean;
  unlocked: boolean;
  isCustom?: boolean;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private settings: AudioSettings = loadAudioSettings();

  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicActive = false;
  private musicPaused = false;
  private musicMode: MusicMode = 'menu';
  private currentLyric = '';
  private nowPlayingListeners = new Set<(state: NowPlayingState) => void>();

  // Built-in royalty-free MP3 soundtrack player
  private trackAudioEl: HTMLAudioElement | null = null;
  private trackAudioSrc: string | null = null;

  // Private device-local audio/video soundtrack (never uploaded or stored)
  private customAudioEl: HTMLAudioElement | null = null;
  private customAudioUrl: string | null = null;
  private customAudioName: string | null = null;
  private customAudioActive = false;

  private isAudioTrackActive(): boolean {
    return !this.customAudioActive && Boolean(TRACK_MAP[this.settings.trackId].audioSrc);
  }

  private ensureContext(allowWhenMuted = false): AudioContext | null {
    if (this.settings.muted && !allowWhenMuted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.sfxGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.sfxGain.connect(this.ctx.destination);
        this.musicGain.connect(this.ctx.destination);
        this.buildNoiseBuffer(this.ctx);
        this.applyGainLevels();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().then(() => this.emitNowPlaying()).catch(() => {});
    }
    return this.ctx;
  }

  private buildNoiseBuffer(ctx: AudioContext): void {
    const len = Math.floor(ctx.sampleRate * 0.25);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  private applyGainLevels(): void {
    const modeMul = this.musicMode === 'menu' ? 0.34 : 0.48;
    const htmlAudioVol =
      this.settings.muted || this.musicPaused || !this.musicActive
        ? 0
        : clamp01(this.settings.musicVolume * (this.musicMode === 'menu' ? 0.65 : 0.92));

    const shouldPlayMusic =
      this.musicActive &&
      !this.musicPaused &&
      !this.settings.muted &&
      this.settings.musicVolume > 0.005;

    if (this.customAudioEl) {
      this.customAudioEl.volume = htmlAudioVol;
      if (this.customAudioActive && shouldPlayMusic) {
        if (this.customAudioEl.paused) {
          this.customAudioEl.play().catch(() => {});
        }
      } else if (!this.customAudioEl.paused) {
        this.customAudioEl.pause();
      }
    }

    const activeTrackSrc = TRACK_MAP[this.settings.trackId].audioSrc;
    if (!this.customAudioActive && activeTrackSrc && typeof window !== 'undefined') {
      if (!this.trackAudioEl) {
        this.trackAudioEl = new Audio();
        this.trackAudioEl.loop = true;
        this.trackAudioEl.preload = 'auto';
        this.trackAudioEl.setAttribute('playsinline', '');
      }
      if (this.trackAudioSrc !== activeTrackSrc) {
        this.trackAudioEl.src = activeTrackSrc;
        this.trackAudioSrc = activeTrackSrc;
        this.trackAudioEl.load();
      }
      this.trackAudioEl.volume = htmlAudioVol;
      if (shouldPlayMusic) {
        if (this.trackAudioEl.paused) {
          this.trackAudioEl.play().then(() => this.emitNowPlaying()).catch(() => {});
        }
      } else if (!this.trackAudioEl.paused) {
        this.trackAudioEl.pause();
      }
    } else if (this.trackAudioEl && !this.trackAudioEl.paused) {
      this.trackAudioEl.pause();
    }

    if (!this.ctx || !this.sfxGain || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const targetSfx = this.settings.muted ? 0 : this.settings.sfxVolume;
    const targetMusic =
      this.customAudioActive ||
      this.isAudioTrackActive() ||
      this.settings.muted ||
      this.musicPaused ||
      !this.musicActive
        ? 0
        : this.settings.musicVolume * modeMul;
    this.sfxGain.gain.setTargetAtTime(targetSfx, now, 0.02);
    this.musicGain.gain.setTargetAtTime(targetMusic, now, 0.06);
  }

  private buildNowPlaying(): NowPlayingState {
    const track = TRACK_MAP[this.settings.trackId];
    if (this.customAudioActive && this.customAudioName) {
      return {
        trackId: track.id,
        title: this.customAudioName,
        mode: this.musicMode,
        lyric: 'Custom audio (local device only)',
        active:
          this.musicActive &&
          !this.musicPaused &&
          !this.settings.muted &&
          this.settings.musicVolume > 0.005,
        unlocked: true,
        isCustom: true,
      };
    }
    const audioTrackUnlocked = Boolean(this.trackAudioEl && !this.trackAudioEl.paused);
    return {
      trackId: track.id,
      title: track.title,
      mode: this.musicMode,
      lyric: this.currentLyric,
      active:
        this.musicActive &&
        !this.musicPaused &&
        !this.settings.muted &&
        this.settings.musicVolume > 0.005,
      unlocked: audioTrackUnlocked || Boolean(this.ctx && this.ctx.state === 'running'),
      isCustom: false,
    };
  }

  private emitNowPlaying(): void {
    const snapshot = this.buildNowPlaying();
    this.nowPlayingListeners.forEach((cb) => cb(snapshot));
  }

  public subscribeNowPlaying(cb: (state: NowPlayingState) => void): () => void {
    this.nowPlayingListeners.add(cb);
    cb(this.buildNowPlaying());
    return () => {
      this.nowPlayingListeners.delete(cb);
    };
  }

  public unlock(): void {
    this.ensureContext(true);
    this.applyGainLevels();
    this.emitNowPlaying();
  }

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  public setMuted(muted: boolean): void {
    this.settings = { ...this.settings, muted };
    saveAudioSettings(this.settings);
    this.applyGainLevels();
    this.emitNowPlaying();
  }

  public isMuted(): boolean {
    return this.settings.muted;
  }

  public setSfxVolume(volume: number): void {
    const next = clamp01(volume);
    this.settings = {
      ...this.settings,
      sfxVolume: next,
      muted: next > 0 && this.settings.muted && this.settings.musicVolume === 0 ? false : this.settings.muted,
    };
    saveAudioSettings(this.settings);
    this.applyGainLevels();
  }

  public setMusicVolume(volume: number): void {
    const next = clamp01(volume);
    this.settings = {
      ...this.settings,
      musicVolume: next,
      muted: next > 0 && this.settings.muted && this.settings.sfxVolume === 0 ? false : this.settings.muted,
    };
    saveAudioSettings(this.settings);
    this.applyGainLevels();
    this.emitNowPlaying();
  }

  public setShowLyrics(show: boolean): void {
    this.settings = { ...this.settings, showLyrics: show };
    saveAudioSettings(this.settings);
    this.emitNowPlaying();
  }

  public getCustomAudioName(): string | null {
    return this.customAudioActive ? this.customAudioName : null;
  }

  public loadCustomAudio(file: File): boolean {
    if (typeof window === 'undefined' || !file) return false;
    try {
      if (this.customAudioUrl) {
        URL.revokeObjectURL(this.customAudioUrl);
      }
      const nextUrl = URL.createObjectURL(file);
      const audioEl = this.customAudioEl ?? new Audio();
      audioEl.loop = true;
      audioEl.preload = 'auto';
      audioEl.src = nextUrl;
      audioEl.setAttribute('playsinline', '');
      this.customAudioEl = audioEl;
      this.customAudioUrl = nextUrl;
      this.customAudioName = file.name.replace(/\.[^/.]+$/, '').slice(0, 48) || 'Custom Audio';
      this.customAudioActive = true;
      this.musicActive = true;
      this.musicPaused = false;
      if (this.musicTimer !== null) {
        window.clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
      this.ensureContext(true);
      this.applyGainLevels();
      this.emitNowPlaying();
      return true;
    } catch {
      return false;
    }
  }

  public clearCustomAudio(): void {
    this.customAudioActive = false;
    if (this.customAudioEl) {
      this.customAudioEl.pause();
      this.customAudioEl.removeAttribute('src');
      this.customAudioEl.load();
    }
    if (this.customAudioUrl) {
      URL.revokeObjectURL(this.customAudioUrl);
      this.customAudioUrl = null;
    }
    this.customAudioName = null;
    if (this.musicActive && !this.isAudioTrackActive() && this.musicTimer === null) {
      this.restartMusicScheduler();
    }
    this.applyGainLevels();
    this.emitNowPlaying();
  }

  public setTrack(trackId: MusicTrackId): void {
    if (!isValidTrackId(trackId)) return;
    const prevTrackId = this.settings.trackId;
    if (this.customAudioActive) {
      this.customAudioActive = false;
      this.customAudioEl?.pause();
    }
    this.settings = { ...this.settings, trackId };
    saveAudioSettings(this.settings);
    this.musicStep = 0;
    this.currentLyric = TRACK_MAP[trackId].lyrics[0]?.text ?? '';
    if (TRACK_MAP[trackId].audioSrc && prevTrackId !== trackId && this.trackAudioEl) {
      try {
        this.trackAudioEl.currentTime = 0;
      } catch {
        // Ignore seek errors before metadata is loaded
      }
    }
    if (this.musicActive) {
      this.restartMusicScheduler();
    }
    this.applyGainLevels();
    this.emitNowPlaying();
  }

  public nextTrack(): MusicTrackId {
    const idx = MUSIC_TRACKS.findIndex((t) => t.id === this.settings.trackId);
    const next = MUSIC_TRACKS[(idx + 1) % MUSIC_TRACKS.length].id;
    this.setTrack(next);
    return next;
  }

  // ---------- SING-ALONG MUSIC ENGINE ----------

  private playLeadNote(ctx: AudioContext, dest: AudioNode, now: number, freq: number, durSec: number, vel: number, isPlay: boolean): void {
    // Layered vocal-like brass/marimba lead with warm vibrato so players can sing along easily!
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = isPlay ? 'triangle' : 'sine';
    osc2.type = isPlay ? 'sawtooth' : 'triangle';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 1.003, now); // slight warm chorus detune

    // Subtle singing vibrato on longer held notes
    if (durSec >= 0.42) {
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(5.2, now);
      lfoGain.gain.setValueAtTime(freq * 0.008, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc1.frequency);
      lfoGain.connect(osc2.frequency);
      lfo.start(now + 0.08);
      lfo.stop(now + durSec + 0.06);
    }

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isPlay ? 2600 : 1850, now);
    filter.frequency.exponentialRampToValueAtTime(isPlay ? 1350 : 950, now + durSec);

    const osc2Mix = ctx.createGain();
    osc2Mix.gain.setValueAtTime(isPlay ? 0.24 : 0.14, now);

    const peak = (isPlay ? 0.28 : 0.22) * vel;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.018);
    gain.gain.setValueAtTime(peak * 0.82, now + Math.max(0.04, durSec * 0.68));
    gain.gain.exponentialRampToValueAtTime(0.001, now + durSec + 0.05);

    osc1.connect(filter);
    osc2.connect(osc2Mix);
    osc2Mix.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + durSec + 0.06);
    osc2.stop(now + durSec + 0.06);
  }

  private playChordStab(ctx: AudioContext, dest: AudioNode, now: number, midis: number[], durSec: number, isPlay: boolean): void {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isPlay ? 1150 : 880, now);

    const gain = ctx.createGain();
    const peak = isPlay ? 0.065 : 0.055;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durSec);

    filter.connect(gain);
    gain.connect(dest);

    for (const midi of midis) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midiToFreq(midi), now);
      osc.connect(filter);
      osc.start(now);
      osc.stop(now + durSec + 0.02);
    }
  }

  private playEmoPluckNote(ctx: AudioContext, dest: AudioNode, now: number, freq: number, durSec: number, vel: number, isPlay: boolean): void {
    // Glassy chorus electric-guitar / bell pluck inspired by late-night melodic trap
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    const tail = Math.max(0.45, durSec * 1.45);

    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 1.004, now);

    // Subtle dreamy shimmer on sustained plucks
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(4.2, now);
    lfoGain.gain.setValueAtTime(freq * 0.005, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);
    lfo.start(now + 0.05);
    lfo.stop(now + tail + 0.04);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isPlay ? 3200 : 2300, now);
    filter.frequency.exponentialRampToValueAtTime(680, now + tail);

    const osc2Mix = ctx.createGain();
    osc2Mix.gain.setValueAtTime(0.42, now);

    const peak = (isPlay ? 0.25 : 0.2) * vel;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + tail);

    osc1.connect(filter);
    osc2.connect(osc2Mix);
    osc2Mix.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + tail + 0.03);
    osc2.stop(now + tail + 0.03);
  }

  private playPadChord(ctx: AudioContext, dest: AudioNode, now: number, midis: number[], durSec: number, isPlay: boolean): void {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isPlay ? 760 : 620, now);

    const gain = ctx.createGain();
    const peak = isPlay ? 0.05 : 0.042;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.22);
    gain.gain.setValueAtTime(peak * 0.85, now + Math.max(0.3, durSec * 0.72));
    gain.gain.exponentialRampToValueAtTime(0.001, now + durSec);

    filter.connect(gain);
    gain.connect(dest);

    for (const midi of midis) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midiToFreq(midi), now);
      osc.connect(filter);
      osc.start(now);
      osc.stop(now + durSec + 0.04);
    }
  }

  private play808Bass(ctx: AudioContext, dest: AudioNode, now: number, freq: number, durSec: number, isPlay: boolean): void {
    const osc = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const harmGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sine';
    harm.type = 'triangle';
    // Subtle punchy 808 pitch-drop attack
    osc.frequency.setValueAtTime(freq * 1.18, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.055);
    harm.frequency.setValueAtTime(freq * 2, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(280, now);
    harmGain.gain.setValueAtTime(0.22, now);

    const peak = isPlay ? 0.42 : 0.26;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + Math.max(0.28, durSec * 1.25));

    osc.connect(filter);
    harm.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc.start(now);
    harm.start(now);
    osc.stop(now + Math.max(0.32, durSec * 1.28));
    harm.stop(now + Math.max(0.32, durSec * 1.28));
  }

  private playBassNote(ctx: AudioContext, dest: AudioNode, now: number, freq: number, durSec: number, isPlay: boolean): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    const peak = isPlay ? 0.34 : 0.22;
    gain.gain.setValueAtTime(peak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durSec);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + durSec + 0.02);
  }

  private playKick(ctx: AudioContext, dest: AudioNode, now: number, level = 0.42): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
    gain.gain.setValueAtTime(level, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  private playSnareClap(ctx: AudioContext, dest: AudioNode, now: number, level = 0.16): void {
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2100, now);
    filter.Q.value = 1.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(level, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(now);
    src.stop(now + 0.1);
  }

  private playShaker(ctx: AudioContext, dest: AudioNode, now: number, level = 0.055): void {
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(5800, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(level, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);

    src.connect(hp);
    hp.connect(gain);
    gain.connect(dest);
    src.start(now);
    src.stop(now + 0.036);
  }

  private restartMusicScheduler(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }

    const track = TRACK_MAP[this.settings.trackId];
    if (track.audioSrc) {
      return;
    }
    const stepSec = track.stepMs / 1000;

    this.musicTimer = window.setInterval(() => {
      if (
        !this.musicActive ||
        this.musicPaused ||
        this.settings.muted ||
        this.settings.musicVolume <= 0.005
      ) {
        return;
      }
      const ctx = this.ctx;
      const dest = this.musicGain;
      if (!ctx || !dest || ctx.state !== 'running') return;

      const idx = this.musicStep % track.totalSteps;
      this.musicStep++;
      const now = ctx.currentTime;
      const isPlay = this.musicMode === 'play';

      // Lyric cue update
      for (const cue of track.lyrics) {
        if (cue.step === idx && cue.text !== this.currentLyric) {
          this.currentLyric = cue.text;
          this.emitNowPlaying();
          break;
        }
      }

      const isEmoTrap = track.style === 'emotrap';

      // Lead melody
      for (const note of track.melody) {
        if (note.step === idx) {
          if (isEmoTrap) {
            this.playEmoPluckNote(
              ctx,
              dest,
              now,
              midiToFreq(note.midi),
              Math.max(0.18, note.len * stepSec),
              note.vel ?? 1,
              isPlay,
            );
          } else {
            this.playLeadNote(
              ctx,
              dest,
              now,
              midiToFreq(note.midi),
              Math.max(0.14, note.len * stepSec * 0.92),
              note.vel ?? 1,
              isPlay,
            );
          }
        }
      }

      // Chords / atmospheric pads
      for (const chord of track.chords) {
        if (chord.step === idx) {
          if (isEmoTrap) {
            this.playPadChord(
              ctx,
              dest,
              now,
              chord.midis,
              Math.max(0.6, chord.len * stepSec * 0.98),
              isPlay,
            );
          } else {
            this.playChordStab(
              ctx,
              dest,
              now,
              chord.midis,
              Math.max(0.24, chord.len * stepSec * (isPlay ? 0.55 : 0.85)),
              isPlay,
            );
          }
        }
      }

      // Bassline / 808 sub
      for (const bassNote of track.bass) {
        if (bassNote.step === idx) {
          if (isEmoTrap) {
            this.play808Bass(
              ctx,
              dest,
              now,
              midiToFreq(bassNote.midi),
              Math.max(0.24, bassNote.len * stepSec),
              isPlay,
            );
          } else {
            this.playBassNote(
              ctx,
              dest,
              now,
              midiToFreq(bassNote.midi),
              Math.max(0.18, bassNote.len * stepSec * 0.92),
              isPlay,
            );
          }
        }
      }

      // Drums
      if (isEmoTrap) {
        if (isPlay) {
          // Punchy half-time trap bounce with double hi-hat rolls
          const barStep = idx % 16;
          if (barStep === 0 || barStep === 6 || barStep === 10) {
            this.playKick(ctx, dest, now, barStep === 0 ? 0.46 : 0.36);
          }
          if (barStep === 4 || barStep === 12) {
            this.playSnareClap(ctx, dest, now, 0.19);
          }
          this.playShaker(ctx, dest, now, barStep % 2 === 0 ? 0.055 : 0.036);
          if (barStep === 7 || barStep === 14 || barStep === 15) {
            // Crisp trap hi-hat roll
            this.playShaker(ctx, dest, now + stepSec * 0.33, 0.045);
            this.playShaker(ctx, dest, now + stepSec * 0.66, 0.038);
          }
        } else {
          // Soft chilled menu pulse
          if (idx % 8 === 4) {
            this.playSnareClap(ctx, dest, now, 0.055);
          }
          if (idx % 2 === 0) {
            this.playShaker(ctx, dest, now, 0.025);
          }
        }
      } else if (isPlay) {
        if (idx % 2 === 0 && idx % 4 === 0) {
          this.playKick(ctx, dest, now, idx % 8 === 0 ? 0.44 : 0.34);
        }
        if (idx % 8 === 2 || idx % 8 === 6) {
          this.playSnareClap(ctx, dest, now, 0.14);
        }
        if (idx % 2 === 1) {
          this.playShaker(ctx, dest, now, 0.065);
        }
      } else if (idx % 4 === 2) {
        this.playShaker(ctx, dest, now, 0.032);
      }
    }, track.stepMs);
  }

  public startMusic(mode: MusicMode = 'play'): void {
    const modeChanged = this.musicMode !== mode;
    this.musicMode = mode;
    this.musicActive = true;
    this.musicPaused = false;
    this.ensureContext(true);
    this.applyGainLevels();
    if (this.customAudioActive || this.isAudioTrackActive()) {
      if (this.musicTimer !== null) {
        window.clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
      this.applyGainLevels();
      this.emitNowPlaying();
      return;
    }
    if (!this.currentLyric) {
      this.currentLyric = TRACK_MAP[this.settings.trackId].lyrics[0]?.text ?? '';
    }
    if (this.musicTimer === null) {
      this.restartMusicScheduler();
    } else if (modeChanged) {
      this.applyGainLevels();
    }
    this.emitNowPlaying();
  }

  public setMusicMode(mode: MusicMode): void {
    if (this.musicMode === mode) return;
    this.musicMode = mode;
    this.applyGainLevels();
    this.emitNowPlaying();
  }

  public setMusicPaused(paused: boolean): void {
    this.musicPaused = paused;
    this.applyGainLevels();
    this.emitNowPlaying();
  }

  public stopMusic(): void {
    this.musicActive = false;
    this.musicPaused = false;
    this.musicStep = 0;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.applyGainLevels();
    this.emitNowPlaying();
  }

  // ---------- UI & HOME PAGE SOUND EFFECTS ----------

  public playUiClick(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.045);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public playUiOpen(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;
    [523.25, 659.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.04;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.075, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.12);
    });
  }

  public playCountdownTick(isGo: boolean): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;
    if (isGo) {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.38);
      });
      return;
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playNewLeaderFanfare(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.09, 0.18, 0.27, 0.42, 0.52];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + times[i];
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(i === notes.length - 1 ? 0.18 : 0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + (i === notes.length - 1 ? 0.6 : 0.22));
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.65);
    });
  }

  // ---------- GAMEPLAY SOUND EFFECTS ----------

  public playSfxPreview(): void {
    this.playCoin();
  }

  public playLaneSwitch(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(380, now + 0.065);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playJump(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(560, now + 0.16);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playSlide(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;

    const bufferSize = Math.floor(ctx.sampleRate * 0.2);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + 0.18);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    noise.start(now);
    noise.stop(now + 0.2);
  }

  public playCoin(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(987.77, now); // B5
    osc1.frequency.setValueAtTime(1318.51, now + 0.055); // E6

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc1.connect(gain);
    gain.connect(dest);
    osc1.start(now);
    osc1.stop(now + 0.23);
  }

  public playPastQuestions(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.045;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.19);
    });
  }

  public playPureWater(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;
    const notes = [587.33, 880, 1174.66];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.05;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.06, t + 0.12);
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.23);
    });
  }

  public playHit(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.26);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.29);

    const yell = ctx.createOscillator();
    const yellGain = ctx.createGain();
    yell.type = 'square';
    yell.frequency.setValueAtTime(340, now + 0.05);
    yell.frequency.linearRampToValueAtTime(220, now + 0.25);
    yellGain.gain.setValueAtTime(0.06, now + 0.05);
    yellGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    yell.connect(yellGain);
    yellGain.connect(dest);
    yell.start(now + 0.05);
    yell.stop(now + 0.27);
  }

  public playSpeedUp(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.065;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.21);
    });
  }

  public playGameOver(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;
    const notes = [392.0, 349.23, 311.13, 220.0];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const t = now + i * 0.13;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.28);
    });
  }

  public playEquip(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.08);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playUnlock(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.05;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.23);
    });
  }

  public playLampClick(isLit: boolean, colorIndex = 0): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;

    const snapLen = Math.floor(ctx.sampleRate * 0.018);
    const snapBuf = ctx.createBuffer(1, snapLen, ctx.sampleRate);
    const snapData = snapBuf.getChannelData(0);
    for (let i = 0; i < snapLen; i++) {
      snapData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / snapLen, 2.5);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = snapBuf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(isLit ? 1600 : 1000, now);

    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(0.18, now);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);

    noise.connect(filter);
    filter.connect(snapGain);
    snapGain.connect(dest);
    noise.start(now);
    noise.stop(now + 0.022);

    const tones = [392, 466.16, 523.25, 587.33, 659.25];
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const baseFreq = isLit ? tones[colorIndex % tones.length] : 185;
    osc.frequency.setValueAtTime(baseFreq, now + 0.008);
    osc.frequency.exponentialRampToValueAtTime(isLit ? baseFreq * 1.12 : 110, now + 0.09);
    gain.gain.setValueAtTime(0.055, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now + 0.008);
    osc.stop(now + 0.14);
  }

  public playPowerUpPickup(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;
    const notes = [659.25, 880, 1174.66];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.045;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  public playPowerUpActivate(kind: 'speed' | 'magnet' | 'freeze'): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;

    if (kind === 'speed') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.34);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400, now);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.4);

      const chord = [523.25, 659.25, 1046.5];
      chord.forEach((f, i) => {
        const c = ctx.createOscillator();
        const cg = ctx.createGain();
        c.type = 'triangle';
        const t = now + 0.05 + i * 0.03;
        c.frequency.setValueAtTime(f, t);
        cg.gain.setValueAtTime(0.1, t);
        cg.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        c.connect(cg);
        cg.connect(dest);
        c.start(t);
        c.stop(t + 0.32);
      });
    } else if (kind === 'magnet') {
      const hum = ctx.createOscillator();
      const hg = ctx.createGain();
      hum.type = 'sine';
      hum.frequency.setValueAtTime(220, now);
      hum.frequency.exponentialRampToValueAtTime(440, now + 0.25);
      hg.gain.setValueAtTime(0.16, now);
      hg.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      hum.connect(hg);
      hg.connect(dest);
      hum.start(now);
      hum.stop(now + 0.38);

      const shimmer = [783.99, 987.77, 1318.51];
      shimmer.forEach((f, i) => {
        const s = ctx.createOscillator();
        const sg = ctx.createGain();
        s.type = 'sine';
        const t = now + i * 0.05;
        s.frequency.setValueAtTime(f, t);
        sg.gain.setValueAtTime(0.1, t);
        sg.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        s.connect(sg);
        sg.connect(dest);
        s.start(t);
        s.stop(t + 0.24);
      });
    } else if (kind === 'freeze') {
      const sweep = ctx.createOscillator();
      const sg = ctx.createGain();
      sweep.type = 'sine';
      sweep.frequency.setValueAtTime(1180, now);
      sweep.frequency.exponentialRampToValueAtTime(220, now + 0.48);
      sg.gain.setValueAtTime(0.14, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
      sweep.connect(sg);
      sg.connect(dest);
      sweep.start(now);
      sweep.stop(now + 0.54);

      const chimes = [1567.98, 1318.51, 1046.5, 783.99];
      chimes.forEach((f, i) => {
        const c = ctx.createOscillator();
        const cg = ctx.createGain();
        c.type = 'triangle';
        const t = now + i * 0.055;
        c.frequency.setValueAtTime(f, t);
        cg.gain.setValueAtTime(0.08, t);
        cg.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        c.connect(cg);
        cg.connect(dest);
        c.start(t);
        c.stop(t + 0.32);
      });
    }
  }

  public playPowerUpEnd(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;
    const notes = [587.33, 440, 329.63];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  public playComboPop(combo: number): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;
    const pitchBoost = Math.min(combo, 5) * 90;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(880 + pitchBoost, now);
    osc.frequency.exponentialRampToValueAtTime(1174 + pitchBoost, now + 0.09);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playTrotroHorn(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;
    for (const offset of [0, 0.15]) {
      for (const freq of [340, 428]) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        const t = now + offset;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.045, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1400, t);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(dest);
        osc.start(t);
        osc.stop(t + 0.11);
      }
    }
  }

  public playMissionClaim(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.25);
    });
  }

  public playGiftOpen(): void {
    const ctx = this.ensureContext();
    const dest = this.sfxGain;
    if (!ctx || !dest || this.settings.sfxVolume <= 0.005) return;
    const now = ctx.currentTime;
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    fanfare.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      const t = now + i * 0.048;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }
}

export const soundEngine = new SoundEngine();
