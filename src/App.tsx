import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { GameSettings, KeyboardControls, CharacterClass, GameStats, ControlAction } from './types';
import { soundManager } from './utils/audio';
import MainMenu from './components/MainMenu';
import OptionsMenu from './components/OptionsMenu';
import CharacterSelect, { CLASSES_DATA } from './components/CharacterSelect';
import GameCanvas from './components/GameCanvas';
import TouchControls from './components/TouchControls';
import { Trophy, Shield, Volume2, Gamepad2, Play, Home, Skull } from 'lucide-react';

const STORAGE_KEY = 'aether_duel_settings';

const DEFAULT_SETTINGS: GameSettings = {
  keyboard: {
    UP: { action: 'UP', key: 'ArrowUp', code: 'ArrowUp', label: '↑' },
    DOWN: { action: 'DOWN', key: 'ArrowDown', code: 'ArrowDown', label: '↓' },
    LEFT: { action: 'LEFT', key: 'ArrowLeft', code: 'ArrowLeft', label: '←' },
    RIGHT: { action: 'RIGHT', key: 'ArrowRight', code: 'ArrowRight', label: '→' },
    ATTACK: { action: 'ATTACK', key: 'j', code: 'KeyJ', label: 'J' },
    DASH: { action: 'DASH', key: 'k', code: 'KeyK', label: 'K' },
    SPECIAL: { action: 'SPECIAL', key: 'l', code: 'KeyL', label: 'L' },
    PAUSE: { action: 'PAUSE', key: 'Escape', code: 'Escape', label: 'ESC' },
  },
  touch: {
    enabled: false,
    opacity: 0.75,
    buttonSize: 55,
    layout: 'STANDARD',
  },
  audio: {
    bgmVolume: 40,
    sfxVolume: 60,
    enabled: true,
  },
  screenShake: 'MEDIUM',
  difficulty: 'NORMAL',
};

export default function App() {
  // Navigation & View States
  const [currentView, setCurrentView] = useState<'LOBBY' | 'PLAYING'>('LOBBY');
  const [showOptions, setShowOptions] = useState(false);
  const [showCharacterSelect, setShowCharacterSelect] = useState(false);
  const [showGameOver, setShowGameOver] = useState(false);
  
  // Game Configurations
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS);
  const [selectedHero, setSelectedHero] = useState<CharacterClass>(CLASSES_DATA[0]);
  const [gameOverStats, setGameOverStats] = useState<GameStats | null>(null);

  // Active inputs mapping (touch controls and buttons click)
  const [activeActions, setActiveActions] = useState<Record<ControlAction, boolean>>({
    UP: false,
    DOWN: false,
    LEFT: false,
    RIGHT: false,
    ATTACK: false,
    DASH: false,
    SPECIAL: false,
    PAUSE: false,
  });

  const hasInteracted = useRef(false);

  // Load settings on boot
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        setSettings(parsed);
      }
    } catch (e) {
      console.warn('Failed to parse local storage settings', e);
    }

    // Auto-detect touch screen and enable virtual joystick
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    if (isTouch) {
      setSettings((prev) => ({
        ...prev,
        touch: { ...prev.touch, enabled: true },
      }));
    }
  }, []);

  // Save settings helper
  const handleSaveSettings = (newSettings: GameSettings) => {
    setSettings(newSettings);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newSettings));
    } catch (e) {
      console.error(e);
    }

    // Reset BGM with new volumes if active
    if (currentView === 'LOBBY' && hasInteracted.current) {
      soundManager.startBgm(newSettings.audio.bgmVolume, newSettings.audio.enabled);
    }
  };

  // Start BGM on user's first document gesture/interaction (browser policy compliance)
  useEffect(() => {
    const handleGesture = () => {
      if (!hasInteracted.current) {
        hasInteracted.current = true;
        if (currentView === 'LOBBY') {
          soundManager.startBgm(settings.audio.bgmVolume, settings.audio.enabled);
        }
      }
    };

    window.addEventListener('click', handleGesture);
    window.addEventListener('keydown', handleGesture);
    window.addEventListener('touchstart', handleGesture);

    return () => {
      window.removeEventListener('click', handleGesture);
      window.removeEventListener('keydown', handleGesture);
      window.removeEventListener('touchstart', handleGesture);
    };
  }, [settings.audio.bgmVolume, settings.audio.enabled, currentView]);

  // Handle gameplay start
  const handleStartGame = () => {
    soundManager.playLevelUp(settings.audio.sfxVolume);
    soundManager.startBgm(settings.audio.bgmVolume, settings.audio.enabled);
    setCurrentView('PLAYING');
    setShowGameOver(false);
  };

  // Handle Game Over
  const handleGameOverTrigger = (stats: GameStats) => {
    setGameOverStats(stats);
    setShowGameOver(true);
    setCurrentView('LOBBY');
  };

  // Virtual inputs trigger mappings
  const handleActionStart = (action: ControlAction) => {
    setActiveActions((prev) => ({ ...prev, [action]: true }));
  };

  const handleActionEnd = (action: ControlAction) => {
    setActiveActions((prev) => ({ ...prev, [action]: false }));
  };

  return (
    <div className="relative w-screen h-screen bg-slate-950 overflow-hidden font-sans select-none text-purple-100 flex flex-col">
      {/* Dynamic viewport layout */}
      <div className="flex-1 w-full h-full relative overflow-hidden">
        
        {/* Main Lobby View */}
        {currentView === 'LOBBY' && (
          <MainMenu
            settings={settings}
            character={selectedHero}
            onStartGame={handleStartGame}
            onOpenOptions={() => setShowOptions(true)}
            onOpenCharacterSelect={() => setShowCharacterSelect(true)}
          />
        )}

        {/* Playable Action Arena Canvas View */}
        {currentView === 'PLAYING' && (
          <div className="absolute inset-0 w-full h-full">
            <GameCanvas
              settings={settings}
              character={selectedHero}
              onGameOver={handleGameOverTrigger}
              onExit={() => {
                soundManager.playClick(settings.audio.sfxVolume);
                setCurrentView('LOBBY');
                soundManager.startBgm(settings.audio.bgmVolume, settings.audio.enabled);
              }}
              activeActions={activeActions}
            />

            {/* Overlay Mobile touch virtual joysticks & buttons */}
            <TouchControls
              settings={settings}
              onActionStart={handleActionStart}
              onActionEnd={handleActionEnd}
            />
          </div>
        )}

        {/* OVERLAY DIALOG MODALS WITH ANIMATIONS */}
        <AnimatePresence>
          {/* Options Menu Modal */}
          {showOptions && (
            <OptionsMenu
              settings={settings}
              onSave={handleSaveSettings}
              onClose={() => {
                soundManager.playClick(settings.audio.sfxVolume);
                setShowOptions(false);
              }}
            />
          )}

          {/* Character Selection Screen Modal */}
          {showCharacterSelect && (
            <CharacterSelect
              selectedId={selectedHero.id}
              onSelect={(hero) => setSelectedHero(hero)}
              onClose={() => setShowCharacterSelect(false)}
            />
          )}

          {/* Game Over Screen Modal */}
          {showGameOver && gameOverStats && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 z-50"
            >
              <motion.div
                initial={{ scale: 0.9, y: 30 }}
                animate={{ scale: 1, y: 0 }}
                transition={{ type: 'spring', damping: 20 }}
                className="w-full max-w-md bg-gradient-to-b from-purple-950 via-slate-900 to-purple-950 border-2 border-amber-500 rounded-2xl overflow-hidden shadow-[0_0_50px_rgba(245,158,11,0.25)] flex flex-col p-6 text-center space-y-6"
              >
                {/* Gold trophy icon representing ending */}
                <div className="w-16 h-16 rounded-full bg-amber-500/10 border-2 border-amber-400 mx-auto flex items-center justify-center text-amber-400 shadow-lg animate-bounce">
                  <Trophy size={28} className="fill-current text-amber-400" />
                </div>

                <div>
                  <h2 className="font-serif text-3xl font-black bg-gradient-to-r from-amber-400 via-yellow-200 to-amber-500 bg-clip-text text-transparent">
                    GAME OVER / จบเกม
                  </h2>
                  <p className="text-purple-300 text-xs mt-1">You fought with honor inside the arena</p>
                </div>

                {/* Score panel metrics */}
                <div className="bg-purple-950/40 p-4 rounded-xl border border-purple-900/40 space-y-3 font-mono">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-purple-300">HERO CLASS / ตัวละคร:</span>
                    <span className="text-amber-400 font-bold">{selectedHero.name}</span>
                  </div>
                  <div className="h-[1px] bg-purple-900/35" />
                  
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-purple-300">FINAL SCORE / คะแนน:</span>
                    <span className="text-amber-400 font-extrabold text-sm">{gameOverStats.score.toLocaleString()}</span>
                  </div>
                  <div className="h-[1px] bg-purple-900/35" />

                  <div className="flex justify-between items-center text-xs">
                    <span className="text-purple-300">MONSTERS SLAIN / กำจัดศัตรู:</span>
                    <span className="text-purple-200 font-bold flex items-center gap-1">
                      <Skull size={12} /> {gameOverStats.kills}
                    </span>
                  </div>
                  <div className="h-[1px] bg-purple-900/35" />

                  <div className="flex justify-between items-center text-xs">
                    <span className="text-purple-300">LEVEL REACHED / เลเวล:</span>
                    <span className="text-amber-400 font-bold">Lvl {gameOverStats.levelReached}</span>
                  </div>
                  <div className="h-[1px] bg-purple-900/35" />

                  <div className="flex justify-between items-center text-xs">
                    <span className="text-purple-300">TIME PLAYED / เวลา:</span>
                    <span className="text-purple-100">
                      {Math.floor(gameOverStats.timePlayed / 60)}m {gameOverStats.timePlayed % 60}s
                    </span>
                  </div>
                </div>

                {/* Game over controls actions */}
                <div className="space-y-3 pt-2">
                  <button
                    onClick={() => {
                      soundManager.playClick(settings.audio.sfxVolume);
                      handleStartGame();
                    }}
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-600 text-purple-950 font-bold text-sm flex items-center justify-center gap-2 shadow-lg hover:shadow-xl hover:scale-102 transform transition-all cursor-pointer border border-amber-200"
                  >
                    <Play className="fill-current" size={16} />
                    PLAY AGAIN / เล่นอีกครั้ง
                  </button>

                  <button
                    onClick={() => {
                      soundManager.playClick(settings.audio.sfxVolume);
                      setShowGameOver(false);
                      soundManager.startBgm(settings.audio.bgmVolume, settings.audio.enabled);
                    }}
                    className="w-full py-3 rounded-xl bg-purple-950/60 border border-amber-500/20 text-amber-400 hover:text-amber-300 font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Home size={14} />
                    BACK TO MENU / กลับหน้าหลัก
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </div>
  );
}
