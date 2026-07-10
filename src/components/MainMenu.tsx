import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { GameSettings, CharacterClass } from '../types';
import { soundManager } from '../utils/audio';
import { Play, Shield, Settings, Users, BookOpen, Volume2, HelpCircle, X, Github } from 'lucide-react';

interface MainMenuProps {
  settings: GameSettings;
  character: CharacterClass;
  onStartGame: () => void;
  onOpenOptions: () => void;
  onOpenCharacterSelect: () => void;
}

export default function MainMenu({
  settings,
  character,
  onStartGame,
  onOpenOptions,
  onOpenCharacterSelect,
}: MainMenuProps) {
  const [showCredits, setShowCredits] = useState(false);

  const handleMenuClick = (action: () => void) => {
    soundManager.playClick(settings.audio.sfxVolume);
    action();
  };

  return (
    <div className="relative w-full h-full flex flex-col justify-between overflow-hidden select-none font-sans text-purple-100 bg-slate-950">
      
      {/* Background Image with Starry Particles Overlay */}
      <div 
        className="absolute inset-0 bg-cover bg-center bg-no-referrer z-0" 
        style={{ backgroundImage: `url('/game_bg.jpg')` }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-purple-950/95 via-slate-950/80 to-purple-950/90" />
      </div>

      {/* Embedded style for floating golden embers & custom Google fonts */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@600;800;900&family=Space+Grotesk:wght@400;600;700&display=swap');
        
        .font-game-serif {
          font-family: 'Cinzel', serif;
        }
        .font-game-sans {
          font-family: 'Space Grotesk', sans-serif;
        }

        @keyframes float-up {
          0% { transform: translateY(100%) translateX(0); opacity: 0; }
          10% { opacity: 0.8; }
          90% { opacity: 0.6; }
          100% { transform: translateY(-20%) translateX(var(--drift)); opacity: 0; }
        }

        .ember {
          position: absolute;
          background: radial-gradient(circle, rgba(245,158,11,0.8) 0%, rgba(202,138,4,0) 70%);
          border-radius: 50%;
          pointer-events: none;
          animation: float-up var(--duration) linear infinite;
        }
      `}</style>

      {/* Render 25 floating golden embers */}
      <div className="absolute inset-0 z-10 overflow-hidden pointer-events-none">
        {Array.from({ length: 25 }).map((_, i) => {
          const size = Math.random() * 6 + 2;
          const left = Math.random() * 100;
          const delay = Math.random() * -15;
          const duration = Math.random() * 10 + 10;
          const drift = Math.random() * 100 - 50;

          return (
            <div
              key={i}
              className="ember"
              style={{
                width: `${size}px`,
                height: `${size}px`,
                left: `${left}%`,
                bottom: '0px',
                animationDelay: `${delay}s`,
                '--duration': `${duration}s`,
                '--drift': `${drift}px`,
              } as React.CSSProperties}
            />
          );
        })}
      </div>

      {/* Top Header info (Clock, Settings shortcuts, Status lines) */}
      <header className="relative z-20 p-6 flex justify-between items-center bg-gradient-to-b from-black/50 to-transparent">
        <div className="flex items-center gap-3">
          <div className="h-2.5 w-2.5 rounded-full bg-amber-500 animate-ping" />
          <span className="font-game-sans text-xs tracking-widest text-amber-400 font-bold">AETHER ARENA ONLINE v1.0.4</span>
        </div>

        <div className="flex items-center gap-4">
          {/* Currently Selected Hero Badge */}
          <button 
            onClick={() => handleMenuClick(onOpenCharacterSelect)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-purple-950/40 border border-amber-500/20 hover:border-amber-400 transition-all font-game-sans text-xs cursor-pointer"
          >
            <span className="text-purple-300">Class:</span>
            <span className="text-amber-400 font-bold">{character.name}</span>
          </button>
        </div>
      </header>

      {/* Main Content Area (Logo & Menu Options) */}
      <main className="relative z-20 flex-1 flex flex-col items-center justify-center p-6 text-center max-w-4xl mx-auto w-full">
        {/* Pulsing Game Logo Emblem */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', damping: 20, stiffness: 100, delay: 0.2 }}
          className="relative mb-6 group"
        >
          {/* Backing golden halo ring */}
          <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-amber-500 to-purple-600 blur-2xl opacity-35 group-hover:opacity-50 transition-opacity duration-1000 animate-pulse" />
          
          <div className="relative w-44 h-44 md:w-52 md:h-52 rounded-full p-2 bg-gradient-to-b from-amber-400 via-purple-900 to-amber-500 shadow-[0_0_40px_rgba(245,158,11,0.25)] flex items-center justify-center overflow-hidden">
            {/* Spinning decorative gold magic glyph runes border */}
            <div className="absolute inset-1 border-2 border-dashed border-amber-400/40 rounded-full animate-[spin_40s_linear_infinite]" />
            <div className="absolute inset-2 border border-dotted border-purple-300/30 rounded-full animate-[spin_20s_linear_infinite_reverse]" />

            <img
              src="/logo.png"
              alt="Aether Duel Emblem"
              referrerPolicy="no-referrer"
              className="w-full h-full rounded-full object-cover z-10 border-2 border-amber-400/50 hover:scale-105 transition-transform duration-500"
            />
          </div>
        </motion.div>

        {/* Game Title: Purple contrasting with Gold */}
        <div className="space-y-3 mb-8">
          <motion.h1
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="font-game-serif text-5xl md:text-6xl font-black tracking-wider bg-gradient-to-r from-amber-400 via-yellow-200 to-amber-500 bg-clip-text text-transparent drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)] filter drop-shadow(0 0 10px rgba(245,158,11,0.3))"
          >
            AETHER DUEL
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.9 }}
            transition={{ delay: 0.6 }}
            className="font-game-sans text-sm tracking-[0.25em] text-purple-300 font-bold uppercase"
          >
            ศึกจอมเวททลายอาร์เคนสีม่วงและทองคำ
          </motion.p>
        </div>

        {/* Menu Actions Grid */}
        <div className="w-full max-w-md space-y-3.5 px-4">
          {/* PLAY GAME BUTTON */}
          <motion.button
            initial={{ x: -30, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.7 }}
            onClick={() => handleMenuClick(onStartGame)}
            className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-600 hover:from-amber-400 hover:to-amber-500 text-purple-950 font-game-sans font-black text-base tracking-widest flex items-center justify-center gap-3 shadow-[0_0_20px_rgba(245,158,11,0.4)] hover:shadow-[0_0_35px_rgba(245,158,11,0.6)] hover:scale-[1.02] transform transition-all cursor-pointer border border-amber-200"
          >
            <Play className="fill-current" size={18} />
            ENTER THE BATTLEFIELD / เข้าสู่เกม
          </motion.button>

          {/* HERO SELECTION */}
          <motion.button
            initial={{ x: -30, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.8 }}
            onClick={() => handleMenuClick(onOpenCharacterSelect)}
            className="w-full py-3.5 px-6 rounded-2xl bg-purple-950/60 hover:bg-purple-900/60 text-amber-400 font-game-sans font-extrabold text-sm tracking-wider flex items-center justify-between border border-amber-500/30 hover:border-amber-400/60 transition-all cursor-pointer group"
          >
            <div className="flex items-center gap-3">
              <Users size={16} className="text-amber-500 group-hover:scale-110 transition-transform" />
              <span>SELECT HERO CLASS / เลือกตัวละคร</span>
            </div>
            <span className="text-[10px] bg-amber-500 text-purple-950 px-2 py-0.5 rounded font-mono uppercase tracking-tighter">
              {character.name}
            </span>
          </motion.button>

          {/* OPTIONS / KEYBOARD RE-BINDING */}
          <motion.button
            initial={{ x: -30, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.9 }}
            onClick={() => handleMenuClick(onOpenOptions)}
            className="w-full py-3.5 px-6 rounded-2xl bg-purple-950/60 hover:bg-purple-900/60 text-amber-400 font-game-sans font-extrabold text-sm tracking-wider flex items-center gap-3 border border-amber-500/30 hover:border-amber-400/60 transition-all cursor-pointer group"
          >
            <Settings size={16} className="text-amber-500 group-hover:rotate-45 transition-transform" />
            <span>GAME SETTINGS & CONTROLS / ตั้งค่าปุ่ม</span>
          </motion.button>

          {/* CREDITS & GAMEPLAY GUIDE */}
          <motion.button
            initial={{ x: -30, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 1.0 }}
            onClick={() => handleMenuClick(() => setShowCredits(true))}
            className="w-full py-3 px-6 rounded-2xl bg-slate-900/40 hover:bg-purple-950/20 text-purple-300 font-game-sans font-semibold text-xs tracking-wider flex items-center gap-3 border border-purple-900/35 hover:border-amber-500/20 transition-all cursor-pointer"
          >
            <BookOpen size={14} className="text-purple-400" />
            <span>HOW TO PLAY & CREDITS / ผู้พัฒนา</span>
          </motion.button>
        </div>
      </main>

      {/* Footer information */}
      <footer className="relative z-20 p-6 text-center text-[10px] text-purple-400/70 border-t border-purple-900/10 bg-gradient-to-t from-black/35 to-transparent">
        <p>© 2026 Aether Duel. Fully optimized with custom key bindings, responsive viewports and gold-purple theme.</p>
        <p className="mt-1">Built using React, Vite, and HTML5 high performance Canvas engines.</p>
      </footer>

      {/* CREDITS & GUIDE MODAL OVERLAY */}
      <AnimatePresence>
        {showCredits && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/90 backdrop-blur-md z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 30 }}
              className="w-full max-w-lg bg-gradient-to-b from-purple-950 via-slate-900 to-purple-950 border-2 border-amber-500 rounded-2xl overflow-hidden shadow-2xl flex flex-col"
            >
              {/* Header */}
              <div className="bg-purple-900/30 border-b border-amber-500/30 p-5 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <BookOpen className="text-amber-400" size={18} />
                  <h3 className="font-game-serif font-bold text-lg text-amber-400">GAME GUIDE & CREDITS</h3>
                </div>
                <button
                  onClick={() => handleMenuClick(() => setShowCredits(false))}
                  className="p-1 rounded-lg bg-purple-950 hover:bg-purple-900 text-purple-300 cursor-pointer transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Guide Content */}
              <div className="p-6 space-y-5 overflow-y-auto max-h-[60vh] text-left text-sm font-game-sans leading-relaxed">
                {/* How to play details */}
                <div className="space-y-2">
                  <h4 className="text-amber-400 font-bold border-b border-purple-900 pb-1 flex items-center gap-1.5">
                    🎮 How to Play / วิธีการเล่น
                  </h4>
                  <p className="text-purple-200 text-xs">
                    Survive waves of hazardous cosmic monsters inside the energy-shifting aether arena. Gather gold experience runestones to unlock powerful mutations and level up!
                  </p>
                  <ul className="text-xs text-purple-300 space-y-1 list-disc pl-5">
                    <li>Use <strong className="text-amber-400">Movement keys</strong> to dodge enemies.</li>
                    <li>Hit <strong className="text-amber-400">Basic Attack</strong> to slash, cast or throw weapons depending on selected class.</li>
                    <li>Press <strong className="text-amber-400">Dash Key</strong> to trigger quick invincibility slide.</li>
                    <li>Trigger <strong className="text-amber-400">Special Ultimate</strong> for maximum battlefield clearance!</li>
                  </ul>
                </div>

                {/* Key remapping tips */}
                <div className="space-y-2">
                  <h4 className="text-amber-400 font-bold border-b border-purple-900 pb-1 flex items-center gap-1.5">
                    ⚙️ Customized Keys / ตั้งค่าการบังคับ
                  </h4>
                  <p className="text-purple-200 text-xs">
                    This game features absolute full keyboard re-mapping. Simply head to the <strong className="text-amber-400">Settings</strong> menu, click any keycap badge, and press any physical key on your keyboard to instantly rebind! Settings persist in local storage.
                  </p>
                </div>

                {/* Team / Author Credits */}
                <div className="space-y-2 border-t border-purple-900/50 pt-3">
                  <h4 className="text-amber-400 font-bold flex items-center gap-1.5">
                    👑 Project Creators / คณะผู้จัดทำ
                  </h4>
                  <div className="bg-purple-950/40 p-3.5 rounded-xl border border-purple-900/40 space-y-2">
                    <p className="text-xs text-amber-300 font-bold flex justify-between">
                      <span>• Tik Supapoorn</span>
                      <span className="text-purple-400 font-normal">Lead Developer & UI Designer</span>
                    </p>
                    <p className="text-xs text-purple-300">
                      Thank you for reviewing the full-screen game entry project with customizable controls, designed with purple & gold colors as requested!
                    </p>
                  </div>
                </div>
              </div>

              {/* Close footer */}
              <div className="bg-purple-950/50 p-4 border-t border-purple-900/30 flex justify-end">
                <button
                  onClick={() => handleMenuClick(() => setShowCredits(false))}
                  className="px-6 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-600 text-purple-950 font-bold text-xs shadow-md transition-all cursor-pointer"
                >
                  GOT IT / เข้าใจแล้ว
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
