export type ControlAction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT' | 'ATTACK' | 'DASH' | 'SPECIAL' | 'PAUSE';

export interface KeyMap {
  action: ControlAction;
  key: string;      // Event.key, e.g., 'w', 'ArrowUp', ' '
  code: string;     // Event.code, e.g., 'KeyW', 'ArrowUp', 'Space'
  label: string;    // Human readable, e.g., 'W', '↑', 'Space'
}

export interface KeyboardControls {
  UP: KeyMap;
  DOWN: KeyMap;
  LEFT: KeyMap;
  RIGHT: KeyMap;
  ATTACK: KeyMap;
  DASH: KeyMap;
  SPECIAL: KeyMap;
  PAUSE: KeyMap;
}

export type TouchLayout = 'STANDARD' | 'SWAPPED'; // STANDARD is Move on left, Actions on right. SWAPPED is opposite.

export interface TouchControlsConfig {
  enabled: boolean;
  opacity: number;      // 0.1 to 1.0
  buttonSize: number;   // 40 to 80px
  layout: TouchLayout;
}

export interface AudioConfig {
  bgmVolume: number;    // 0 to 100
  sfxVolume: number;    // 0 to 100
  enabled: boolean;
}

export interface GameSettings {
  keyboard: KeyboardControls;
  touch: TouchControlsConfig;
  audio: AudioConfig;
  screenShake: 'HIGH' | 'MEDIUM' | 'OFF';
  difficulty: 'EASY' | 'NORMAL' | 'HARD';
}

export interface CharacterClass {
  id: string;
  name: string;
  thaiName: string;
  description: string;
  thaiDescription: string;
  stats: {
    hp: number;        // 1-10
    attack: number;    // 1-10
    speed: number;     // 1-10
    difficulty: number;// 1-5
  };
  color: string;       // Purple or Gold shades
  textColor: string;
  skills: {
    name: string;
    thaiName: string;
    desc: string;
    thaiDesc: string;
  }[];
}

export interface GameStats {
  score: number;
  kills: number;
  timePlayed: number; // in seconds
  levelReached: number;
}
