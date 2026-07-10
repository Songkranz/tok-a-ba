import React from 'react';
import { motion } from 'motion/react';
import { CharacterClass } from '../types';
import { soundManager } from '../utils/audio';
import { Shield, Zap, Swords, Sparkles, Heart, Swords as DaggerIcon } from 'lucide-react';

interface CharacterSelectProps {
  onSelect: (selectedClass: CharacterClass) => void;
  selectedId: string;
  onClose: () => void;
}

export const CLASSES_DATA: CharacterClass[] = [
  {
    id: 'warrior',
    name: 'Aether Knight',
    thaiName: 'อัศวินทองคำ',
    description: 'A heavily armored vanguard wielding a holy broadsword. Unleashes massive gold crescent-slashes and activates durable defensive barricades.',
    thaiDescription: 'อัศวินเกราะหนักที่ใช้ดาบยักษ์ศิลาทองคำ โดดเด่นด้านพลังป้องกันสูงและสแลชคลื่นพลังดาบทองคำโจมตีเป็นวงกว้าง',
    stats: {
      hp: 9,
      attack: 7,
      speed: 5,
      difficulty: 2,
    },
    color: '#fbbf24', // Yellow gold
    textColor: 'text-amber-400',
    skills: [
      {
        name: 'Golden Blade Slash',
        thaiName: 'คลื่นพลังดาบทองคำ',
        desc: 'Swings the blade to fire a piercing crescent of golden aura, cutting through enemies.',
        thaiDesc: 'เหวี่ยงดาบยักษ์เพื่อปล่อยคลื่นดาบทองคำ ทะลุทะลวงกำจัดศัตรูทั้งหมดในแถวแนวตรง',
      },
      {
        name: 'Aegis Shield',
        thaiName: 'เกราะทองศักดิ์สิทธิ์',
        desc: 'Temporarily shields the knight, blocking all damage and knocking back nearby monsters.',
        thaiDesc: 'เปิดใช้งานบาเรียสีทองศักดิ์สิทธิ์ ป้องกันความเสียหาย 100% เป็นเวลาสั้นๆ',
      }
    ]
  },
  {
    id: 'mage',
    name: 'Abyss Sorcerer',
    thaiName: 'จอมเวทอัญมณีม่วง',
    description: 'An expert in cosmic energy. Conjures high-intensity violet lightning strikes and dense gravity singularity pools that pull enemies close.',
    thaiDescription: 'จอมเวทผู้ควบคุมมิติโวิดและหินอัญมณีสีม่วง มีความสามารถในการปล่อยพายุพลังอาร์เคนและคลื่นสนามแม่เหล็กดึงดูดศัตรู',
    stats: {
      hp: 5,
      attack: 10,
      speed: 6,
      difficulty: 4,
    },
    color: '#c084fc', // Bright purple
    textColor: 'text-purple-400',
    skills: [
      {
        name: 'Void Arcane Orb',
        thaiName: 'ลูกพลังเวทอาร์เคน',
        desc: 'Launches bouncing purple energy bolts that detonate into cosmic particles on contact.',
        thaiDesc: 'ยิงบอลเวทอาร์เคนสีม่วง เด้งชิ่งทำลายศัตรูพร้อมระเบิดกระจายเป็นสะเก็ดพลังเวทมหาศาล',
      },
      {
        name: 'Singularity Storm',
        thaiName: 'พายุโวิดสายฟ้าดึงดูด',
        desc: 'Triggers a purple gravity zone, sucking all enemies into its center and dealing heavy lightning damage.',
        thaiDesc: 'สร้างมิติหลุมดำดึงดูดศัตรูเข้ามายังใจกลางพายุ และช็อตด้วยสายฟ้าสีม่วงอย่างรุนแรง',
      }
    ]
  },
  {
    id: 'rogue',
    name: 'Shadow Stalker',
    thaiName: 'ผู้ตามล่าเงาวายุ',
    description: 'An agile, high-speed shadow assassin. Moves like the wind, throws deadly golden kunai, and blinks across the field to evade damage.',
    thaiDescription: 'นักฆ่าความเร็วสูงปานสายฟ้าฟาดยามค่ำคืน ใช้มีดพกคู่พุ่งโจมตีอย่างรวดเร็ว มีทักษะขว้างมีดบินแปดทิศและพุ่งแดชก้าวพริบตา',
    stats: {
      hp: 6,
      attack: 8,
      speed: 10,
      difficulty: 3,
    },
    color: '#ca8a04', // Dark gold
    textColor: 'text-amber-500',
    skills: [
      {
        name: 'Stardust Kunai Rain',
        thaiName: 'มีดบินละอองดาวทองคำ',
        desc: 'Throws multiple homing stardust blades in all directions to shred nearby monsters.',
        thaiDesc: 'ขว้างมีดสั้นคุไนทองคำกระจายออกไป 8 ทิศทางล้อมรอบตัว แพรวพราวด้วยประกายละอองดาว',
      },
      {
        name: 'Phantom Blink',
        thaiName: 'ก้าวพริบตาไร้ตัวตน',
        desc: 'Teleports a short distance in the movement direction, leaving an exploding shadow clone.',
        thaiDesc: 'วาร์ปหายตัวพุ่งไปข้างหน้าทันที ทิ้งร่างเงาที่จะระเบิดทำความเสียหายเมื่อศัตรูเดินผ่าน',
      }
    ]
  }
];

export default function CharacterSelect({ onSelect, selectedId, onClose }: CharacterSelectProps) {
  const currentClass = CLASSES_DATA.find((c) => c.id === selectedId) || CLASSES_DATA[0];

  const statIcons = {
    hp: <Heart className="text-rose-500" size={16} />,
    attack: <Swords className="text-amber-500" size={16} />,
    speed: <Zap className="text-cyan-400" size={16} />,
    difficulty: <Sparkles className="text-purple-400" size={16} />,
  };

  const statLabels: Record<string, string> = {
    hp: 'Survival / พลังชีวิต (HP)',
    attack: 'Offense / พลังโจมตี (ATK)',
    speed: 'Agility / ความว่องไว (SPD)',
    difficulty: 'Complexity / ความยาก (DIFF)',
  };

  return (
    <div className="absolute inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 z-45 font-sans">
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 40 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 40 }}
        transition={{ type: 'spring', damping: 25, stiffness: 140 }}
        className="w-full max-w-4xl bg-gradient-to-br from-purple-950 via-slate-900 to-purple-950 border-2 border-amber-500 rounded-2xl shadow-2xl flex flex-col md:flex-row overflow-hidden max-h-[90vh]"
      >
        {/* Left Side: Class list */}
        <div className="w-full md:w-2/5 border-b md:border-b-0 md:border-r border-amber-500/20 bg-purple-950/20 p-5 space-y-4 flex flex-col">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-amber-500">HERO ROSTER</h3>
            <h2 className="text-xl font-extrabold text-purple-100 font-serif">CHOOSE HERO / เลือกฮีโร่</h2>
          </div>

          <div className="flex-1 space-y-3 mt-3">
            {CLASSES_DATA.map((hero) => {
              const isSelected = hero.id === selectedId;
              return (
                <button
                  key={hero.id}
                  onClick={() => {
                    soundManager.playClick();
                    onSelect(hero);
                  }}
                  className={`w-full text-left p-4 rounded-xl border transition-all flex items-center gap-4 cursor-pointer relative overflow-hidden ${
                    isSelected
                      ? 'bg-gradient-to-r from-purple-900/60 to-purple-950/80 border-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.2)]'
                      : 'bg-slate-900/40 border-purple-900/40 hover:border-amber-500/30'
                  }`}
                >
                  {/* Decorative selection highlight */}
                  {isSelected && (
                    <div className="absolute top-0 left-0 w-1 h-full bg-amber-500" />
                  )}

                  {/* Icon Emblem representing class */}
                  <div
                    className="w-12 h-12 rounded-lg border-2 flex items-center justify-center font-bold text-lg shadow-inner"
                    style={{
                      borderColor: hero.color,
                      background: `rgba(${hero.id === 'warrior' ? '245, 158, 11' : hero.id === 'mage' ? '192, 132, 252' : '202, 138, 4'}, 0.15)`
                    }}
                  >
                    {hero.id === 'warrior' && <Shield style={{ color: hero.color }} size={24} />}
                    {hero.id === 'mage' && <Sparkles style={{ color: hero.color }} size={24} />}
                    {hero.id === 'rogue' && <DaggerIcon style={{ color: hero.color }} size={24} />}
                  </div>

                  <div className="flex-1 min-w-0">
                    <h4 className="text-purple-100 font-bold text-sm tracking-wide leading-tight flex items-center gap-1.5">
                      {hero.name}
                      <span className="text-amber-500/80 text-[10px] font-semibold">({hero.thaiName})</span>
                    </h4>
                    <p className="text-purple-300 text-xs truncate mt-0.5">{hero.thaiDescription}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="text-[10px] text-purple-400 leading-normal border-t border-purple-900/40 pt-3">
            Each hero features unique combat damage models, skill behaviors, and defensive triggers. Custom controls in settings apply directly.
          </div>
        </div>

        {/* Right Side: Detailed Hero Stats and Description */}
        <div className="flex-1 p-6 flex flex-col justify-between overflow-y-auto bg-slate-950/40">
          <div className="space-y-6">
            {/* Header info */}
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="h-[2px] w-8 bg-amber-500" />
                <span className="text-xs uppercase font-mono font-bold tracking-wider text-amber-400">ACTIVE SELECTION / ตัวละครที่เลือก</span>
              </div>
              <h2 className="text-3xl font-extrabold tracking-wide text-amber-400 font-serif flex items-center gap-2">
                {currentClass.name}
                <span className="text-purple-300 font-medium text-lg">| {currentClass.thaiName}</span>
              </h2>
              <p className="text-purple-100 text-sm leading-relaxed mt-3 border-l-2 border-amber-500/40 pl-3">
                {currentClass.description}
              </p>
              <p className="text-purple-300 text-xs italic mt-2 pl-3">
                {currentClass.thaiDescription}
              </p>
            </div>

            {/* Stat Bars Grid */}
            <div className="bg-purple-950/20 p-5 rounded-xl border border-purple-900/40 space-y-3.5">
              <h3 className="text-amber-400 font-bold text-xs uppercase tracking-wider mb-2 font-mono">Combat Efficiency Rating / ค่าสถิติ</h3>
              
              {Object.entries(currentClass.stats).map(([statName, val]) => (
                <div key={statName} className="space-y-1">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-purple-200 font-bold flex items-center gap-1.5">
                      {statIcons[statName as keyof typeof statIcons]}
                      {statLabels[statName]}
                    </span>
                    <span className="text-amber-400 font-mono font-bold">{val} / {statName === 'difficulty' ? 5 : 10}</span>
                  </div>
                  <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden border border-purple-900/30">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(val / (statName === 'difficulty' ? 5 : 10)) * 100}%` }}
                      transition={{ duration: 0.5, ease: 'easeOut' }}
                      className="h-full bg-gradient-to-r from-purple-600 via-amber-500 to-amber-300 shadow-[0_0_8px_rgba(245,158,11,0.5)]"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Skill list block */}
            <div className="space-y-3">
              <h3 className="text-amber-400 font-bold text-xs uppercase tracking-wider font-mono">Unique Abilities / ความสามารถพิเศษ</h3>
              
              <div className="grid grid-cols-1 gap-3">
                {currentClass.skills.map((skill, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 bg-purple-950/25 border border-purple-900/35 rounded-xl flex items-start gap-3"
                  >
                    <div className="w-8 h-8 rounded-full border border-amber-500 bg-purple-900/50 flex items-center justify-center font-mono font-bold text-xs text-amber-400 shrink-0 shadow-[0_0_5px_rgba(245,158,11,0.2)]">
                      {idx + 1}
                    </div>
                    <div>
                      <h4 className="text-purple-100 font-bold text-sm leading-tight flex items-center gap-1.5">
                        {skill.name}
                        <span className="text-amber-500 text-xs">({skill.thaiName})</span>
                      </h4>
                      <p className="text-purple-300 text-xs mt-1 leading-normal">
                        {skill.desc}
                      </p>
                      <p className="text-purple-400 text-[11px] italic mt-0.5 leading-normal">
                        {skill.thaiDesc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom actions */}
          <div className="border-t border-purple-900/40 pt-5 mt-6 flex justify-between items-center">
            <button
              onClick={onClose}
              className="px-5 py-2 rounded-xl border border-purple-800 text-purple-300 hover:bg-purple-900/45 text-xs font-bold transition-all cursor-pointer"
            >
              BACK TO MAIN MENU / ย้อนกลับ
            </button>

            <button
              onClick={() => {
                soundManager.playLevelUp();
                onSelect(currentClass);
                onClose();
              }}
              className="px-8 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-600 text-purple-950 font-extrabold text-sm flex items-center gap-2 shadow-[0_0_15px_rgba(245,158,11,0.3)] hover:shadow-[0_0_25px_rgba(245,158,11,0.6)] hover:scale-105 transition-all cursor-pointer"
            >
              CONFIRM SELECTION / ยืนยันเลือกฮีโร่
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
