import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { GameSettings, KeyboardControls, ControlAction, KeyMap } from '../types';
import { soundManager } from '../utils/audio';
import { Volume2, VolumeX, Keyboard, MonitorSmartphone, RotateCcw, HelpCircle, Save, Check, Ban } from 'lucide-react';

interface OptionsMenuProps {
  settings: GameSettings;
  onSave: (settings: GameSettings) => void;
  onClose: () => void;
}

const DEFAULT_KEYBOARD_CONTROLS: KeyboardControls = {
  UP: { action: 'UP', key: 'ArrowUp', code: 'ArrowUp', label: '↑' },
  DOWN: { action: 'DOWN', key: 'ArrowDown', code: 'ArrowDown', label: '↓' },
  LEFT: { action: 'LEFT', key: 'ArrowLeft', code: 'ArrowLeft', label: '←' },
  RIGHT: { action: 'RIGHT', key: 'ArrowRight', code: 'ArrowRight', label: '→' },
  ATTACK: { action: 'ATTACK', key: 'j', code: 'KeyJ', label: 'J' },
  DASH: { action: 'DASH', key: 'k', code: 'KeyK', label: 'K' },
  SPECIAL: { action: 'SPECIAL', key: 'l', code: 'KeyL', label: 'L' },
  PAUSE: { action: 'PAUSE', key: 'Escape', code: 'Escape', label: 'ESC' },
};

export default function OptionsMenu({ settings, onSave, onClose }: OptionsMenuProps) {
  const [activeTab, setActiveTab] = useState<'CONTROLS' | 'AUDIO' | 'SCREEN'>('CONTROLS');
  const [tempSettings, setTempSettings] = useState<GameSettings>({ ...settings });
  const [bindingAction, setBindingAction] = useState<ControlAction | null>(null);
  const [showSavedToast, setShowSavedToast] = useState(false);

  // Helper to test Sound FX volume
  const playSfxTest = (vol: number) => {
    soundManager.playClick(vol);
  };

  // Sound testing debounce or click feedback
  useEffect(() => {
    if (showSavedToast) {
      const t = setTimeout(() => setShowSavedToast(false), 2000);
      return () => clearTimeout(t);
    }
  }, [showSavedToast]);

  // Listen for keyboard input when rebinding a key
  useEffect(() => {
    if (!bindingAction) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      
      // Don't allow rebinding system keys, but allow common keys
      if (e.key === 'F11' || e.key === 'F12' || e.key === 'F5') return;

      const action = bindingAction;
      let label = e.key;

      // Make key labels clean
      if (e.code === 'Space') label = 'SPACE';
      else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') label = 'SHIFT';
      else if (e.code === 'ControlLeft' || e.code === 'ControlRight') label = 'CTRL';
      else if (e.code === 'AltLeft' || e.code === 'AltRight') label = 'ALT';
      else if (e.key === 'ArrowUp') label = '↑';
      else if (e.key === 'ArrowDown') label = '↓';
      else if (e.key === 'ArrowLeft') label = '←';
      else if (e.key === 'ArrowRight') label = '→';
      else if (e.key === ' ') label = 'SPACE';
      else if (label.length === 1) {
        label = label.toUpperCase();
      }

      const updatedKeyMap: KeyMap = {
        action,
        key: e.key,
        code: e.code,
        label,
      };

      setTempSettings((prev) => {
        const nextKeyboard = { ...prev.keyboard };
        
        // Ensure no other action has this same key (swap or clear to prevent double mappings)
        Object.keys(nextKeyboard).forEach((k) => {
          const act = k as ControlAction;
          if (nextKeyboard[act].code === e.code && act !== action) {
            // Swap or assign default
            nextKeyboard[act] = {
              ...nextKeyboard[act],
              key: 'Unbound',
              code: 'Unbound',
              label: 'None',
            };
          }
        });

        nextKeyboard[action] = updatedKeyMap;

        return {
          ...prev,
          keyboard: nextKeyboard,
        };
      });

      // Sound feedback
      soundManager.playClick(tempSettings.audio.sfxVolume);
      setBindingAction(null);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [bindingAction, tempSettings.audio.sfxVolume]);

  const handleSave = () => {
    onSave(tempSettings);
    setShowSavedToast(true);
    soundManager.playLevelUp(tempSettings.audio.sfxVolume);
  };

  const resetToDefaultKeys = () => {
    setTempSettings((prev) => ({
      ...prev,
      keyboard: { ...DEFAULT_KEYBOARD_CONTROLS },
    }));
    soundManager.playClick(tempSettings.audio.sfxVolume);
  };

  const actionDetails: Record<ControlAction, { label: string; desc: string }> = {
    UP: { label: 'Move Up / เดินขึ้น', desc: 'Move character upwards in arena' },
    DOWN: { label: 'Move Down / เดินลง', desc: 'Move character downwards in arena' },
    LEFT: { label: 'Move Left / เดินซ้าย', desc: 'Move character to the left' },
    RIGHT: { label: 'Move Right / เดินขวา', desc: 'Move character to the right' },
    ATTACK: { label: 'Basic Attack / โจมตีธรรมดา', desc: 'Triggers weapon swing or magic bolt' },
    DASH: { label: 'Dash & Dodge / พุ่งแดช', desc: 'Quick movement with temporary invincibility' },
    SPECIAL: { label: 'Special Skill / ทักษะพิเศษ', desc: 'Unleashes devastating class ultimate' },
    PAUSE: { label: 'Pause Game / หยุดเกม', desc: 'Open menu mid-combat' },
  };

  return (
    <div id="options-menu-overlay" className="absolute inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 z-40 font-sans">
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 30 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 30 }}
        transition={{ type: 'spring', damping: 25, stiffness: 150 }}
        className="w-full max-w-3xl bg-gradient-to-b from-purple-950 via-slate-900 to-purple-950 border-2 border-amber-500 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Banner header with logo details */}
        <div className="bg-gradient-to-r from-amber-500/20 via-purple-900/50 to-amber-500/20 border-b border-amber-500/40 p-5 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-extrabold tracking-wider bg-gradient-to-r from-amber-400 via-amber-200 to-yellow-500 bg-clip-text text-transparent font-serif">
              SETTINGS & CONTROLS / ตั้งค่าและการควบคุม
            </h2>
            <p className="text-purple-300 text-xs mt-1">Configure your battlefield controls and soundscape</p>
          </div>
          <div className="w-12 h-12 rounded-full border border-amber-500 bg-purple-900/80 flex items-center justify-center font-mono font-bold text-amber-400 text-lg shadow-[0_0_10px_rgba(245,158,11,0.3)]">
            Ω
          </div>
        </div>

        {/* Tab Selection */}
        <div className="flex border-b border-purple-900/50 bg-purple-950/40 p-2 gap-2">
          <button
            onClick={() => { setActiveTab('CONTROLS'); soundManager.playClick(tempSettings.audio.sfxVolume); }}
            className={`flex-1 py-3 px-4 rounded-xl flex items-center justify-center gap-2 font-bold text-sm tracking-wide transition-all ${
              activeTab === 'CONTROLS'
                ? 'bg-amber-500 text-purple-950 shadow-[0_0_15px_rgba(245,158,11,0.4)]'
                : 'text-purple-300 hover:bg-purple-900/30'
            }`}
          >
            <Keyboard size={18} />
            CONTROLS / ปุ่มบังคับ
          </button>
          <button
            onClick={() => { setActiveTab('AUDIO'); soundManager.playClick(tempSettings.audio.sfxVolume); }}
            className={`flex-1 py-3 px-4 rounded-xl flex items-center justify-center gap-2 font-bold text-sm tracking-wide transition-all ${
              activeTab === 'AUDIO'
                ? 'bg-amber-500 text-purple-950 shadow-[0_0_15px_rgba(245,158,11,0.4)]'
                : 'text-purple-300 hover:bg-purple-900/30'
            }`}
          >
            <Volume2 size={18} />
            AUDIO & GAMEPLAY / ระบบเสียง
          </button>
          <button
            onClick={() => { setActiveTab('SCREEN'); soundManager.playClick(tempSettings.audio.sfxVolume); }}
            className={`flex-1 py-3 px-4 rounded-xl flex items-center justify-center gap-2 font-bold text-sm tracking-wide transition-all ${
              activeTab === 'SCREEN'
                ? 'bg-amber-500 text-purple-950 shadow-[0_0_15px_rgba(245,158,11,0.4)]'
                : 'text-purple-300 hover:bg-purple-900/30'
            }`}
          >
            <MonitorSmartphone size={18} />
            MOBILE TOUCH / เล่นบนมือถือ
          </button>
        </div>

        {/* Tab Content Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <AnimatePresence mode="wait">
            {activeTab === 'CONTROLS' && (
              <motion.div
                key="controls"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className="space-y-4"
              >
                <div className="flex justify-between items-center bg-purple-950/40 p-4 border border-purple-900/55 rounded-xl">
                  <div>
                    <h4 className="text-amber-400 font-bold text-sm">Keyboard Keybinds Mapping</h4>
                    <p className="text-purple-200 text-xs mt-1">
                      Click any keycap button, then press any keyboard key to change.
                    </p>
                  </div>
                  <button
                    onClick={resetToDefaultKeys}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-900 hover:bg-purple-800 text-amber-400 hover:text-amber-300 text-xs font-bold rounded-lg border border-amber-500/30 transition-all shadow-md cursor-pointer"
                  >
                    <RotateCcw size={14} />
                    RESET DEFAULT / รีเซ็ตปุ่ม
                  </button>
                </div>

                {/* Keyboard remapping list */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(Object.keys(tempSettings.keyboard) as ControlAction[]).map((act) => {
                    const map = tempSettings.keyboard[act];
                    const details = actionDetails[act];
                    const isBinding = bindingAction === act;

                    return (
                      <div
                        key={act}
                        className="flex items-center justify-between p-3.5 bg-slate-900/60 hover:bg-purple-950/30 border border-purple-900/40 rounded-xl transition-all"
                      >
                        <div className="space-y-0.5 max-w-[70%]">
                          <span className="text-amber-300 text-xs font-mono font-bold tracking-wider">{act} ACTION</span>
                          <h5 className="text-purple-100 font-bold text-sm leading-tight">{details.label}</h5>
                          <p className="text-purple-300/80 text-[11px] leading-tight mt-0.5">{details.desc}</p>
                        </div>

                        {/* Remap Keycap Button */}
                        <button
                          onClick={() => {
                            soundManager.playClick(tempSettings.audio.sfxVolume);
                            setBindingAction(isBinding ? null : act);
                          }}
                          className={`w-28 py-2.5 px-2 rounded-lg border text-center font-mono font-bold text-sm shadow-md transition-all relative overflow-hidden cursor-pointer ${
                            isBinding
                              ? 'bg-amber-400 text-purple-950 border-amber-200 animate-pulse scale-105 shadow-[0_0_15px_rgba(245,158,11,0.5)]'
                              : 'bg-gradient-to-b from-purple-900 to-purple-950 text-amber-400 border-amber-500/40 hover:border-amber-400'
                          }`}
                        >
                          {isBinding ? (
                            <span className="text-xs uppercase tracking-tighter">PRESS KEY...</span>
                          ) : (
                            <span>{map.label}</span>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {activeTab === 'AUDIO' && (
              <motion.div
                key="audio"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className="space-y-6"
              >
                {/* Audio block */}
                <div className="bg-slate-900/60 p-5 rounded-xl border border-purple-900/40 space-y-5">
                  <h3 className="text-amber-400 font-bold text-base flex items-center gap-2 border-b border-purple-900/50 pb-2">
                    <Volume2 size={18} /> Audio Volumes & SFX
                  </h3>

                  {/* BGM volume */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <label className="text-purple-200 text-sm font-bold flex items-center gap-2">
                        Music Volume / ความดังเพลง
                      </label>
                      <span className="text-amber-400 font-mono font-bold text-sm">{tempSettings.audio.bgmVolume}%</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <button
                        onClick={() => {
                          setTempSettings((prev) => ({
                            ...prev,
                            audio: { ...prev.audio, bgmVolume: prev.audio.bgmVolume === 0 ? 50 : 0 }
                          }));
                          soundManager.playClick(tempSettings.audio.sfxVolume);
                        }}
                        className="p-2 rounded-lg bg-purple-950 text-amber-400 hover:bg-purple-900 transition-colors"
                      >
                        {tempSettings.audio.bgmVolume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
                      </button>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={tempSettings.audio.bgmVolume}
                        onChange={(e) => {
                          const val = parseInt(e.target.value);
                          setTempSettings((prev) => ({
                            ...prev,
                            audio: { ...prev.audio, bgmVolume: val }
                          }));
                        }}
                        className="w-full accent-amber-500 h-2 bg-purple-950 rounded-lg appearance-none cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* SFX volume */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <label className="text-purple-200 text-sm font-bold flex items-center gap-2">
                        SFX Volume / เสียงประกอบ
                      </label>
                      <span className="text-amber-400 font-mono font-bold text-sm">{tempSettings.audio.sfxVolume}%</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <button
                        onClick={() => {
                          setTempSettings((prev) => ({
                            ...prev,
                            audio: { ...prev.audio, sfxVolume: prev.audio.sfxVolume === 0 ? 50 : 0 }
                          }));
                          soundManager.playClick(tempSettings.audio.sfxVolume === 0 ? 50 : 0);
                        }}
                        className="p-2 rounded-lg bg-purple-950 text-amber-400 hover:bg-purple-900 transition-colors"
                      >
                        {tempSettings.audio.sfxVolume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
                      </button>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={tempSettings.audio.sfxVolume}
                        onChange={(e) => {
                          const val = parseInt(e.target.value);
                          setTempSettings((prev) => ({
                            ...prev,
                            audio: { ...prev.audio, sfxVolume: val }
                          }));
                        }}
                        onMouseUp={() => playSfxTest(tempSettings.audio.sfxVolume)}
                        onTouchEnd={() => playSfxTest(tempSettings.audio.sfxVolume)}
                        className="w-full accent-amber-500 h-2 bg-purple-950 rounded-lg appearance-none cursor-pointer"
                      />
                    </div>
                  </div>
                </div>

                {/* Gameplay Settings Block */}
                <div className="bg-slate-900/60 p-5 rounded-xl border border-purple-900/40 grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Screen Shake setting */}
                  <div className="space-y-3">
                    <label className="text-amber-400 text-sm font-bold">Screen Shake / จอสั่นสะเทือน</label>
                    <p className="text-purple-300 text-xs">Intensity of viewport shakes during critical hits</p>
                    <div className="flex gap-2">
                      {(['OFF', 'MEDIUM', 'HIGH'] as const).map((shake) => (
                        <button
                          key={shake}
                          onClick={() => {
                            setTempSettings(prev => ({ ...prev, screenShake: shake }));
                            soundManager.playClick(tempSettings.audio.sfxVolume);
                          }}
                          className={`flex-1 py-2 text-xs font-bold rounded-lg border transition-all ${
                            tempSettings.screenShake === shake
                              ? 'bg-amber-500 border-amber-300 text-purple-950 shadow-[0_0_10px_rgba(245,158,11,0.25)]'
                              : 'bg-purple-950/60 border-purple-900/40 text-purple-300 hover:border-amber-500/30'
                          }`}
                        >
                          {shake}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Difficulty level */}
                  <div className="space-y-3">
                    <label className="text-amber-400 text-sm font-bold">Combat Difficulty / ความยากของเกม</label>
                    <p className="text-purple-300 text-xs">Changes monster spawn rates and overall HP</p>
                    <div className="flex gap-2">
                      {(['EASY', 'NORMAL', 'HARD'] as const).map((diff) => (
                        <button
                          key={diff}
                          onClick={() => {
                            setTempSettings(prev => ({ ...prev, difficulty: diff }));
                            soundManager.playClick(tempSettings.audio.sfxVolume);
                          }}
                          className={`flex-1 py-2 text-xs font-bold rounded-lg border transition-all ${
                            tempSettings.difficulty === diff
                              ? 'bg-amber-500 border-amber-300 text-purple-950 shadow-[0_0_10px_rgba(245,158,11,0.25)]'
                              : 'bg-purple-950/60 border-purple-900/40 text-purple-300 hover:border-amber-500/30'
                          }`}
                        >
                          {diff}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'SCREEN' && (
              <motion.div
                key="screen"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className="space-y-6"
              >
                {/* Touch config block */}
                <div className="bg-slate-900/60 p-5 rounded-xl border border-purple-900/40 space-y-5">
                  <h3 className="text-amber-400 font-bold text-base flex items-center gap-2 border-b border-purple-900/50 pb-2">
                    <MonitorSmartphone size={18} /> Virtual On-Screen Joystick & Buttons
                  </h3>

                  {/* Toggle Touch Controls */}
                  <div className="flex items-center justify-between bg-purple-950/40 p-3 rounded-lg border border-purple-900/35">
                    <div>
                      <h4 className="text-purple-100 font-bold text-sm">Force Show Virtual Controls</h4>
                      <p className="text-purple-300 text-xs">Turn on virtual controllers for tablets, mobile, or testing</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={tempSettings.touch.enabled}
                        onChange={(e) => {
                          const val = e.target.checked;
                          setTempSettings((prev) => ({
                            ...prev,
                            touch: { ...prev.touch, enabled: val }
                          }));
                          soundManager.playClick(tempSettings.audio.sfxVolume);
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-purple-950 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-purple-300 after:border-purple-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500 peer-checked:after:bg-purple-950"></div>
                    </label>
                  </div>

                  {/* Enabled Options */}
                  <AnimatePresence>
                    {tempSettings.touch.enabled && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="space-y-5 overflow-hidden pt-2"
                      >
                        {/* Touch Layout Swap */}
                        <div className="space-y-2">
                          <label className="text-purple-200 text-xs font-bold block">Controller Layout / ตำแหน่งปุ่ม</label>
                          <div className="grid grid-cols-2 gap-3">
                            <button
                              onClick={() => {
                                setTempSettings(prev => ({
                                  ...prev,
                                  touch: { ...prev.touch, layout: 'STANDARD' }
                                }));
                                soundManager.playClick(tempSettings.audio.sfxVolume);
                              }}
                              className={`py-3 px-4 rounded-lg border text-xs font-bold flex flex-col items-center gap-1.5 transition-all ${
                                tempSettings.touch.layout === 'STANDARD'
                                  ? 'bg-amber-500 border-amber-300 text-purple-950'
                                  : 'bg-purple-950/40 border-purple-900/40 text-purple-200 hover:border-amber-500/25'
                              }`}
                            >
                              <span>Standard / มาตรฐาน</span>
                              <span className="opacity-75 text-[10px] font-normal">Joystick left, Skill buttons right</span>
                            </button>
                            <button
                              onClick={() => {
                                setTempSettings(prev => ({
                                  ...prev,
                                  touch: { ...prev.touch, layout: 'SWAPPED' }
                                }));
                                soundManager.playClick(tempSettings.audio.sfxVolume);
                              }}
                              className={`py-3 px-4 rounded-lg border text-xs font-bold flex flex-col items-center gap-1.5 transition-all ${
                                tempSettings.touch.layout === 'SWAPPED'
                                  ? 'bg-amber-500 border-amber-300 text-purple-950'
                                  : 'bg-purple-950/40 border-purple-900/40 text-purple-200 hover:border-amber-500/25'
                              }`}
                            >
                              <span>Swapped / สลับฝั่ง</span>
                              <span className="opacity-75 text-[10px] font-normal">Skill buttons left, Joystick right</span>
                            </button>
                          </div>
                        </div>

                        {/* Button opacity */}
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span className="text-purple-200 text-xs font-bold">Button Opacity / ความโปร่งแสง</span>
                            <span className="text-amber-400 font-mono text-xs">{Math.round(tempSettings.touch.opacity * 100)}%</span>
                          </div>
                          <input
                            type="range"
                            min="0.1"
                            max="1.0"
                            step="0.05"
                            value={tempSettings.touch.opacity}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value);
                              setTempSettings((prev) => ({
                                ...prev,
                                touch: { ...prev.touch, opacity: val }
                              }));
                            }}
                            className="w-full accent-amber-500 h-1.5 bg-purple-950 rounded-lg appearance-none cursor-pointer"
                          />
                        </div>

                        {/* Button size */}
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span className="text-purple-200 text-xs font-bold">Button Diameter / ขนาดปุ่มกด</span>
                            <span className="text-amber-400 font-mono text-xs">{tempSettings.touch.buttonSize}px</span>
                          </div>
                          <input
                            type="range"
                            min="40"
                            max="80"
                            step="5"
                            value={tempSettings.touch.buttonSize}
                            onChange={(e) => {
                              const val = parseInt(e.target.value);
                              setTempSettings((prev) => ({
                                ...prev,
                                touch: { ...prev.touch, buttonSize: val }
                              }));
                            }}
                            className="w-full accent-amber-500 h-1.5 bg-purple-950 rounded-lg appearance-none cursor-pointer"
                          />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer actions */}
        <div className="bg-purple-950/80 border-t border-purple-900/60 p-4 flex justify-between items-center">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl border border-purple-800 text-purple-300 hover:bg-purple-900/45 text-sm font-bold flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Ban size={16} />
            CANCEL / ปิด
          </button>

          <div className="flex items-center gap-3">
            <AnimatePresence>
              {showSavedToast && (
                <motion.span
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="text-emerald-400 font-bold text-xs flex items-center gap-1"
                >
                  <Check size={14} /> Mapped and Saved! / บันทึกแล้ว!
                </motion.span>
              )}
            </AnimatePresence>

            <button
              onClick={handleSave}
              className="px-7 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-600 text-purple-950 font-extrabold text-sm flex items-center gap-1.5 shadow-[0_0_15px_rgba(245,158,11,0.35)] hover:shadow-[0_0_20px_rgba(245,158,11,0.5)] transition-all transform hover:-translate-y-0.5 cursor-pointer"
            >
              <Save size={16} />
              SAVE SETTINGS / บันทึกตั้งค่า
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
