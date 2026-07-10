import React, { useRef, useEffect, useState, Suspense } from 'react';
import { Canvas, useFrame, useThree, useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import { GameSettings, CharacterClass, GameStats, ControlAction } from '../types';
import { soundManager } from '../utils/audio';
import { Swords, Shield, Heart, Zap, Trophy, Play, RotateCcw, Home, Skull, Pause, Star } from 'lucide-react';

interface GameCanvasProps {
  settings: GameSettings;
  character: CharacterClass;
  onGameOver: (stats: GameStats) => void;
  onExit: () => void;
  activeActions: Record<ControlAction, boolean>;
}

// Global configuration constants
const MAX_PARTICLES = 150;
const BOUNDS = 24.0; // 50x50 arena limits (-24 to 24)

// Internal definitions for 3D game entities
interface Enemy3D {
  id: number;
  x: number;
  z: number;
  y: number; // height offset
  type: 'VOID_SHARD' | 'PHANTOM_KNIGHT';
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  radius: number;
  scoreValue: number;
  flashDuration: number;
  knockbackX: number;
  knockbackZ: number;
  spinSpeed: number;
  bobOffset: number;
  yOffset?: number;
  rotationY?: number;
  pulse?: number;
  facingDirection?: 1 | -1;
  hitCount: number;
  texture?: THREE.Texture;
  isDying?: boolean;
  deathTimer?: number;
  vy?: number;
  attackFlashTimer?: number;
}

interface Item3D {
  id: number;
  x: number;
  z: number;
  y: number;
  radius: number;
  bobOffset: number;
  yOffset?: number;
}

interface Rune3D {
  id: number;
  x: number;
  z: number;
  y: number;
  amount: number;
  radius: number;
  bobOffset: number;
  yOffset?: number;
  rotationY?: number;
}

interface Particle3D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

interface FloatingText3D {
  id: number;
  text: string;
  x: number;
  z: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

// LOADING SPINNER COMPONENT FOR SUSPENSE FALLBACK
function LoadingSpinner() {
  return (
    <div className="absolute inset-0 bg-slate-950 flex flex-col items-center justify-center z-50">
      <div className="w-16 h-16 border-4 border-amber-500 border-t-transparent rounded-full animate-spin shadow-[0_0_20px_rgba(245,158,11,0.5)]" />
      <p className="text-amber-400 font-serif text-lg font-bold mt-4 tracking-wider animate-pulse uppercase">
        LOADING ARENA / กำลังโหลดด่าน...
      </p>
    </div>
  );
}

// PROCEDURAL CANVAS TEXTURE FALLBACKS (Guarantees no white screen/crashing if network/CORS fails)
function createGroundFallback() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#060b24';
    ctx.fillRect(0, 0, 256, 256);
    
    ctx.strokeStyle = '#3b0764';
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 0, 256, 256);
    
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(128, 128, 70, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#4c1d95';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(128, 128, 100, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(8, 8, 16, 16);
    ctx.fillRect(232, 8, 16, 16);
    ctx.fillRect(8, 232, 16, 16);
    ctx.fillRect(232, 232, 16, 16);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(16, 16);
  return texture;
}

function createPlayerFallback(colorHex: string = '#8b5cf6') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);
    
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        const x = col * 64;
        const y = row * 64;
        const cx = x + 32;
        const cy = y + 32;
        
        let walkOffset = 0;
        let attackExtend = 0;
        let danceBob = 0;
        
        if (row === 1) {
          walkOffset = Math.sin(col * Math.PI / 2) * 4;
        } else if (row === 2) {
          if (col > 0) attackExtend = col * 6;
        } else if (row === 3) {
          danceBob = Math.sin(col * Math.PI) * 5;
        }
        
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.ellipse(cx, cy + 22, 16, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = colorHex;
        ctx.fillRect(cx - 10, cy - 2 + danceBob, 20, 18);
        
        ctx.fillStyle = '#fbcfe8';
        ctx.beginPath();
        ctx.arc(cx, cy - 12 + danceBob, 10, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(cx, cy - 14 + danceBob, 11, Math.PI, 0);
        ctx.fill();
        
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(cx + 2, cy - 13 + danceBob, 2, 2);
        ctx.fillRect(cx - 4, cy - 13 + danceBob, 2, 2);

        ctx.fillStyle = '#e2e8f0';
        if (row === 2) {
          ctx.fillRect(cx + 8 + attackExtend, cy - 4, 18, 4);
          ctx.fillStyle = '#fbbf24';
          ctx.fillRect(cx + 24 + attackExtend, cy - 6, 4, 8);
        } else {
          ctx.fillRect(cx + 8, cy - 10 + danceBob, 4, 16);
          ctx.fillStyle = '#475569';
          ctx.fillRect(cx - 12, cy, 3, 10);
        }
        
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(cx - 8 - walkOffset, cy + 16 + danceBob, 6, 6);
        ctx.fillRect(cx + 2 + walkOffset, cy + 16 + danceBob, 6, 6);
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.repeat.set(0.25, 0.25);
  return texture;
}

function createEnemyFallback(isKnight: boolean = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 128);
    
    const color = isKnight ? '#fbbf24' : '#a855f7';
    const eyeColor = '#ef4444';
    
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 4; col++) {
        const x = col * 64;
        const y = row * 64;
        const cx = x + 32;
        const cy = y + 32;
        
        let walkBob = 0;
        let legOffset = 0;
        if (row === 1) {
          walkBob = Math.sin(col * Math.PI) * 3;
          legOffset = Math.sin(col * Math.PI / 2) * 5;
        }
        
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.beginPath();
        ctx.ellipse(cx, cy + 22, 14, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        if (isKnight) {
          ctx.fillStyle = color;
          ctx.fillRect(cx - 12, cy - 4 + walkBob, 24, 20);
          
          ctx.fillStyle = '#4a044e';
          ctx.fillRect(cx - 8, cy - 14 + walkBob, 16, 10);
          ctx.fillStyle = color;
          ctx.fillRect(cx - 6, cy - 16 + walkBob, 12, 4);
          
          ctx.beginPath();
          ctx.moveTo(cx - 8, cy - 14 + walkBob);
          ctx.lineTo(cx - 12, cy - 20 + walkBob);
          ctx.lineTo(cx - 4, cy - 14 + walkBob);
          ctx.fill();
          
          ctx.beginPath();
          ctx.moveTo(cx + 8, cy - 14 + walkBob);
          ctx.lineTo(cx + 12, cy - 20 + walkBob);
          ctx.lineTo(cx + 4, cy - 14 + walkBob);
          ctx.fill();

          ctx.fillStyle = eyeColor;
          ctx.fillRect(cx - 4, cy - 10 + walkBob, 2, 2);
          ctx.fillRect(cx + 2, cy - 10 + walkBob, 2, 2);

          ctx.fillStyle = '#ef4444';
          ctx.fillRect(cx + 10, cy - 12 + walkBob, 3, 20);
          ctx.fillRect(cx + 7, cy - 4 + walkBob, 9, 2);
          
          ctx.fillStyle = '#78350f';
          ctx.fillRect(cx - 8 - legOffset, cy + 16, 5, 6);
          ctx.fillRect(cx + 3 + legOffset, cy + 16, 5, 6);
        } else {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.moveTo(cx, cy - 18 + walkBob);
          ctx.lineTo(cx + 12, cy + walkBob);
          ctx.lineTo(cx, cy + 18 + walkBob);
          ctx.lineTo(cx - 12, cy + walkBob);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#f3e8ff';
          ctx.beginPath();
          ctx.moveTo(cx, cy - 8 + walkBob);
          ctx.lineTo(cx + 6, cy + walkBob);
          ctx.lineTo(cx, cy + 8 + walkBob);
          ctx.lineTo(cx - 6, cy + walkBob);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = eyeColor;
          ctx.beginPath();
          ctx.arc(cx, cy + walkBob, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.repeat.set(0.25, 0.5);
  return texture;
}

function createPotionFallback() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 64, 64);
    
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(28, 10, 8, 8);
    
    ctx.fillStyle = '#78350f';
    ctx.fillRect(26, 6, 12, 4);
    
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(32, 36, 18, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(32, 38, 15, 0, Math.PI);
    ctx.fill();
    ctx.fillRect(17, 36, 30, 4);

    ctx.fillStyle = '#34d399';
    ctx.fillRect(24, 30, 4, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(20, 24, 3, 3);
  }
  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}

// SCENIC PILLARS & VISUAL BOUNDARY WALLS
function ScenicEnvironment() {
  const pillarGeometry = new THREE.CylinderGeometry(0.3, 0.8, 6, 6);
  const pillarMaterial = new THREE.MeshStandardMaterial({
    color: '#8b5cf6',
    roughness: 0.1,
    metalness: 0.8,
    transparent: true,
    opacity: 0.8,
    emissive: '#4c1d95',
    emissiveIntensity: 0.5,
  });

  const pillars = [
    [BOUNDS, 3, BOUNDS],
    [-BOUNDS, 3, BOUNDS],
    [BOUNDS, 3, -BOUNDS],
    [-BOUNDS, 3, -BOUNDS],
  ];

  return (
    <group>
      {/* 4 Glowing Corner Pillars */}
      {pillars.map((pos, idx) => (
        <mesh key={idx} position={pos as [number, number, number]} geometry={pillarGeometry} material={pillarMaterial} castShadow receiveShadow>
          {/* Subtle light inside crystals */}
          <pointLight color="#a855f7" intensity={0.5} distance={5} />
        </mesh>
      ))}

      {/* Cyber-grid Boundary wireframe border */}
      <gridHelper args={[BOUNDS * 2, 20, '#d97706', '#581c87']} position={[0, 0.02, 0]} />
      
      {/* Golden perimeter fences */}
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[
              new Float32Array([
                // Bottom border
                -BOUNDS, 0.05, BOUNDS,  BOUNDS, 0.05, BOUNDS,
                // Top border
                -BOUNDS, 0.05, -BOUNDS, BOUNDS, 0.05, -BOUNDS,
                // Left border
                -BOUNDS, 0.05, -BOUNDS, -BOUNDS, 0.05, BOUNDS,
                // Right border
                BOUNDS, 0.05, -BOUNDS, BOUNDS, 0.05, BOUNDS,
              ]),
              3,
            ]}
          />
        </bufferGeometry>
        <lineBasicMaterial color="#f59e0b" linewidth={3} />
      </lineSegments>
    </group>
  );
}

// GROUND SURFACE WITH SAFE TEXTURE TILING
function GroundPlane() {
  const [groundTex, setGroundTex] = useState<THREE.Texture>(() => createGroundFallback());

  useEffect(() => {
    const loader = new THREE.TextureLoader();
    loader.load(
      'https://res.cloudinary.com/dsucg33fv/image/upload/v1782439980/ground_d1kjrx.png',
      (tex) => {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(16, 16);
        setGroundTex(tex);
      },
      undefined,
      (err) => {
        console.warn('Failed to load ground plane texture, using procedural fallback.', err);
      }
    );
  }, []);

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
      <planeGeometry args={[BOUNDS * 2, BOUNDS * 2]} />
      <meshStandardMaterial map={groundTex} roughness={0.8} metalness={0.2} />
    </mesh>
  );
}

// MAIN 3D LOGIC AND RENDER CONTROLLER (Inside the R3F Canvas)
interface GameController3DProps {
  settings: GameSettings;
  character: CharacterClass;
  isPaused: boolean;
  activeActions: Record<ControlAction, boolean>;
  playerLevel: number;
  playerHp: number;
  setPlayerHp: React.Dispatch<React.SetStateAction<number>>;
  setPlayerMaxHp: React.Dispatch<React.SetStateAction<number>>;
  setScore: React.Dispatch<React.SetStateAction<number>>;
  setKills: React.Dispatch<React.SetStateAction<number>>;
  setPlayerXp: React.Dispatch<React.SetStateAction<number>>;
  setPlayerXpNeeded: React.Dispatch<React.SetStateAction<number>>;
  setPlayerLevel: React.Dispatch<React.SetStateAction<number>>;
  setTimePlayed: React.Dispatch<React.SetStateAction<number>>;
  setDashCooldown: React.Dispatch<React.SetStateAction<number>>;
  setSpecialCooldown: React.Dispatch<React.SetStateAction<number>>;
  triggerUpgradeChoice: () => void;
  onGameOver: (stats: GameStats) => void;
  gameStateRef: React.MutableRefObject<any>;
}

function GameScene3D({
  settings,
  character,
  isPaused,
  activeActions,
  playerLevel,
  playerHp,
  setPlayerHp,
  setPlayerMaxHp,
  setScore,
  setKills,
  setPlayerXp,
  setPlayerXpNeeded,
  setPlayerLevel,
  setTimePlayed,
  setDashCooldown,
  setSpecialCooldown,
  triggerUpgradeChoice,
  onGameOver,
  gameStateRef,
}: GameController3DProps) {
  const { camera } = useThree();

  // Instantly create local procedural textures so the game boots without network delay/blocking
  const playerFallback = React.useMemo(() => createPlayerFallback(character.color), [character.color]);
  const enemyFallback = React.useMemo(() => createEnemyFallback(false), []);
  const potionFallback = React.useMemo(() => createPotionFallback(), []);

  const [playerTexture, setPlayerTexture] = useState<THREE.Texture>(playerFallback);
  const [enemyTexture, setEnemyTexture] = useState<THREE.Texture>(enemyFallback);
  const [potionTexture, setPotionTexture] = useState<THREE.Texture>(potionFallback);

  // Asynchronously load actual textures safely to prevent blank-screen rendering crashes
  useEffect(() => {
    const loader = new THREE.TextureLoader();

    const safeLoad = (url: string, onSuccess: (tex: THREE.Texture) => void, name: string) => {
      loader.load(
        url,
        (tex) => {
          onSuccess(tex);
        },
        undefined,
        (err) => {
          console.warn(`Failed to load external texture: ${name}. Procedural fallback remains active.`, err);
        }
      );
    };

    safeLoad(
      'https://raw.githubusercontent.com/banyapon/banyapon.github.io/refs/heads/main/studio/images/player.png',
      (tex) => {
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.repeat.set(0.25 * lastFacingDirection.current, 0.25);
        setPlayerTexture(tex);
      },
      'Player Sprite Sheet'
    );

    safeLoad(
      'https://raw.githubusercontent.com/banyapon/banyapon.github.io/refs/heads/main/studio/images/enemy.png',
      (tex) => {
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.repeat.set(0.25, 0.5);
        setEnemyTexture(tex);
      },
      'Enemy Sprite Sheet'
    );

    safeLoad(
      'https://raw.githubusercontent.com/banyapon/banyapon.github.io/refs/heads/main/studio/images/potion.png',
      (tex) => {
        setPotionTexture(tex);
      },
      'Potion Sprite'
    );
  }, [character.color]);

  // ThreeJS mesh references
  const playerRef = useRef<THREE.Group>(null);
  const spriteRef = useRef<THREE.Sprite>(null);
  const pointsRef = useRef<THREE.Points>(null);
  const hitBoxRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  // Keyboard references
  const activeKeys = useRef<Record<string, boolean>>({});

  // Combat status trackers
  const isDead = useRef(false);
  const hitBoxTimer = useRef(0);
  const hitBoxActive = useRef(false);
  const hitBoxFacingRight = useRef(true);

  const specialRingTimer = useRef(0);
  const specialRingActive = useRef(false);

  // Cooldown timers
  const attackCooldownTimer = useRef(0);
  const dashCooldownTimer = useRef(0);
  const specialCooldownTimer = useRef(0);

  // Dash state trackers
  const dashTimer = useRef(0);
  const dashVx = useRef(0);
  const dashVz = useRef(0);
  const isInvulnerable = useRef(false);
  const invulnTimer = useRef(0);
  const isShieldActive = useRef(false);
  const shieldTimer = useRef(0);

  // Time & multiplier stats
  const timeAccumulator = useRef(0);
  const localScore = useRef(0);
  const localKills = useRef(0);
  const localTime = useRef(0);

  // Upgrade multipliers matching character level ups
  const damageMultiplier = useRef(1.0);
  const maxHpMultiplier = useRef(1.0);
  const speedMultiplier = useRef(1.0);

  // Sprite animation states
  const animFrame = useRef(0);
  const animTimer = useRef(0);
  const animAction = useRef<'IDLE' | 'WALK' | 'ATTACK' | 'DANCE'>('IDLE');
  const lastFacingDirection = useRef<1 | -1>(1); // 1 = right, -1 = left

  // Entities list ref to bypass React state delays for 60fps physics
  const enemiesRef = useRef<Enemy3D[]>([]);
  const runesRef = useRef<Rune3D[]>([]);
  const itemsRef = useRef<Item3D[]>([]);
  const particlesRef = useRef<Particle3D[]>([]);
  const floatingTextsRef = useRef<FloatingText3D[]>([]);

  const enemyIdCounter = useRef(0);
  const runeIdCounter = useRef(0);
  const itemIdCounter = useRef(0);
  const floatIdCounter = useRef(0);
  const spawnTimer = useRef(0);
  const itemSpawnTimer = useRef(0);
  const spawnInterval = useRef(120);

  // Synchronize upgrade choices modifiers
  useEffect(() => {
    // Read modifiers if present in the game state
    if (gameStateRef.current) {
      gameStateRef.current.syncModifiers = (modifiers: { dmg: number; hp: number; spd: number }) => {
        damageMultiplier.current = modifiers.dmg;
        maxHpMultiplier.current = modifiers.hp;
        speedMultiplier.current = modifiers.spd;
      };
    }
  }, [gameStateRef]);

  // Set up local key listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      activeKeys.current[e.code] = true;
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      activeKeys.current[e.code] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Configure sprite sheet mapping settings on loading
  useEffect(() => {
    if (playerTexture) {
      playerTexture.wrapS = THREE.ClampToEdgeWrapping;
      playerTexture.wrapT = THREE.ClampToEdgeWrapping;
      playerTexture.repeat.set(0.25, 0.25);
    }
  }, [playerTexture]);

  // Spawn visual particle explosions
  const spawnParticles = (x: number, y: number, z: number, color: string, count: number, isSkillRing = false) => {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = isSkillRing ? 3 + Math.random() * 6 : 1 + Math.random() * 4;
      const lift = isSkillRing ? 0.05 + Math.random() * 0.15 : 0.08 + Math.random() * 0.12;
      particlesRef.current.push({
        x,
        y: y + Math.random() * 0.3,
        z,
        vx: Math.cos(angle) * speed * 0.04,
        vy: lift,
        vz: Math.sin(angle) * speed * 0.04,
        color,
        size: 0.1 + Math.random() * 0.2,
        life: 25 + Math.floor(Math.random() * 25),
        maxLife: 50,
      });
    }
  };

  // Spawn visual floating numbers / words
  const spawnFloatingText = (text: string, x: number, z: number, color: string, size = 14) => {
    floatIdCounter.current++;
    floatingTextsRef.current.push({
      id: floatIdCounter.current,
      text,
      x,
      z,
      color,
      size,
      life: 40,
      maxLife: 40,
    });
  };

  // Trigger and handle enemy death animations/effects
  const triggerEnemyDeath = (enemy: Enemy3D, forceX = 0, forceZ = 0) => {
    if (enemy.isDying) return;
    enemy.isDying = true;
    enemy.deathTimer = 45;
    enemy.hp = 0;
    
    // Extreme flying off-screen velocities
    enemy.knockbackX = forceX !== 0 ? forceX : (Math.random() * 2 - 1) * 0.6;
    enemy.knockbackZ = forceZ !== 0 ? forceZ : (Math.random() * 2 - 1) * 0.6;
    enemy.vy = 0.4; // flies high into the sky!

    // Award score and kill count
    localScore.current += enemy.scoreValue;
    localKills.current += 1;
    setScore(localScore.current);
    setKills(localKills.current);

    soundManager.playExplosion(settings.audio.sfxVolume * 0.85);
    spawnParticles(enemy.x, enemy.y, enemy.z, '#ffffff', 20); // clean white burst
    spawnParticles(enemy.x, enemy.y, enemy.z, enemy.type === 'PHANTOM_KNIGHT' ? '#fbbf24' : '#a855f7', 15);

    // Spawn XP diamond runes
    runeIdCounter.current++;
    runesRef.current.push({
      id: runeIdCounter.current,
      x: enemy.x + (Math.random() * 0.5 - 0.25),
      z: enemy.z + (Math.random() * 0.5 - 0.25),
      y: 0.4,
      amount: enemy.type === 'PHANTOM_KNIGHT' ? 30 : 15,
      radius: 0.3,
      bobOffset: Math.random() * 100,
    });
  };

  // Trigger basic attack / punch (P key)
  const triggerBasicAttack = () => {
    if (attackCooldownTimer.current > 0 || isPaused || isDead.current) return;

    soundManager.playSlash(settings.audio.sfxVolume);
    
    // Cooldown is 16 frames
    attackCooldownTimer.current = 16;
    
    // Play attack animation
    animAction.current = 'ATTACK';
    animFrame.current = 0;
    animTimer.current = 0;

    // Launch attack Hitbox
    hitBoxActive.current = true;
    hitBoxTimer.current = 10; // active for 10 frames
    hitBoxFacingRight.current = lastFacingDirection.current === 1;

    // Check hitboxes collision against enemies
    const pPos = playerRef.current?.position;
    if (pPos) {
      const hitCenterRange = 1.8;
      const hitRadius = 2.2;
      const targetX = pPos.x + (hitBoxFacingRight.current ? hitCenterRange : -hitCenterRange);
      const targetZ = pPos.z;

      // Spark particles in front of player
      spawnParticles(targetX, pPos.y, targetZ, '#f59e0b', 8);

      enemiesRef.current.forEach((enemy) => {
        if (enemy.isDying) return; // skip already dying enemies

        const dx = enemy.x - targetX;
        const dz = enemy.z - targetZ;
        const dist = Math.sqrt(dx * dx + dz * dz);

        if (dist <= enemy.radius + hitRadius) {
          // HIT ENEMY!
          enemy.hitCount = (enemy.hitCount || 0) + 1;
          enemy.flashDuration = 15; // flash white/red

          soundManager.playHit(settings.audio.sfxVolume);
          spawnParticles(enemy.x, enemy.y, enemy.z, '#ef4444', 8);

          // Get direction away from player for knockbacks
          const edx = enemy.x - pPos.x;
          const edz = enemy.z - pPos.z;
          const edist = Math.sqrt(edx * edx + edz * edz) || 1;

          if (enemy.hitCount === 1) {
            // First Hit: knock back opposite to movement (away from player)
            enemy.knockbackX = (edx / edist) * 0.5;
            enemy.knockbackZ = (edz / edist) * 0.5;
            enemy.hp = 1; // has 1 HP remaining (2 hits total)

            spawnFloatingText('STAGGER!', enemy.x, enemy.z, '#fbbf24', 16);
          } else {
            // Second Hit: knock off-screen/away with rapid white flash
            const forceX = (edx / edist) * 0.8;
            const forceZ = (edz / edist) * 0.8;
            triggerEnemyDeath(enemy, forceX, forceZ);

            spawnFloatingText('KNOCKOUT!', enemy.x, enemy.z, '#ffffff', 20);
          }
        }
      });
    }
  };

  // Trigger Special Skill Blast Ring (O key)
  const triggerSpecialSkill = () => {
    if (specialCooldownTimer.current > 0 || isPaused || isDead.current) return;

    soundManager.playArcane(settings.audio.sfxVolume);

    // 6 seconds cooldown
    specialCooldownTimer.current = 360;

    // Shield effect for player
    isShieldActive.current = true;
    shieldTimer.current = 120; // 2 seconds warrior shell protection

    // Deploy special expanding ring
    specialRingActive.current = true;
    specialRingTimer.current = 30; // expands for 30 frames

    const pPos = playerRef.current?.position;
    if (pPos) {
      spawnParticles(pPos.x, pPos.y, pPos.z, '#a855f7', 45, true);
      spawnFloatingText('AETHER ECLIPSE / ระเบิดเวท!', pPos.x, pPos.z, '#c084fc', 20);

      // Instant hit check within 7 units radius
      enemiesRef.current.forEach((enemy) => {
        if (enemy.isDying) return;

        const dx = enemy.x - pPos.x;
        const dz = enemy.z - pPos.z;
        const dist = Math.sqrt(dx * dx + dz * dz);

        if (dist <= 7.0 + enemy.radius) {
          enemy.hitCount = (enemy.hitCount || 0) + 1;
          enemy.flashDuration = 15;

          const edx = enemy.x - pPos.x;
          const edz = enemy.z - pPos.z;
          const edist = Math.sqrt(edx * edx + edz * edz) || 1;

          if (enemy.hitCount === 1) {
            enemy.knockbackX = (edx / edist) * 0.65;
            enemy.knockbackZ = (edz / edist) * 0.65;
            enemy.hp = 1;
            spawnFloatingText('BLAST!', enemy.x, enemy.z, '#c084fc', 16);
          } else {
            const forceX = (edx / edist) * 0.95;
            const forceZ = (edz / edist) * 0.95;
            triggerEnemyDeath(enemy, forceX, forceZ);
            spawnFloatingText('ANNIHILATED!', enemy.x, enemy.z, '#ffffff', 20);
          }
        }
      });
    }
  };

  // Trigger Dodge Dash (K key or Dash)
  const triggerDash = (moveX: number, moveZ: number) => {
    if (dashCooldownTimer.current > 0 || isPaused || isDead.current) return;
    if (moveX === 0 && moveZ === 0) return; // Must be moving to dash

    soundManager.playDash(settings.audio.sfxVolume);

    dashTimer.current = 10; // Dashing duration
    dashCooldownTimer.current = 120; // 2 seconds cooldown

    // Directional velocities
    const len = Math.sqrt(moveX * moveX + moveZ * moveZ);
    dashVx.current = (moveX / len) * 0.35;
    dashVz.current = (moveZ / len) * 0.35;

    isInvulnerable.current = true;
    invulnTimer.current = 15;

    const pPos = playerRef.current?.position;
    if (pPos) {
      spawnFloatingText('DASH!', pPos.x, pPos.z, '#fbbf24', 12);
      // Sparkle footprints trail
      spawnParticles(pPos.x, pPos.y, pPos.z, character.color, 12);
    }
  };

  // MAIN UPDATE PHYSICAL GAME TICK (runs 60 times per second in Three.js renderer)
  useFrame((state, delta) => {
    if (isPaused || isDead.current) return;

    const pPos = playerRef.current?.position;
    if (!pPos) return;

    // 1. INPUT PARSING (WASD / ARROWS & BUTTON ACTIONS)
    const keys = activeKeys.current;

    // Check directions
    const isUp = keys['KeyW'] || keys['ArrowUp'] || activeActions.UP;
    const isDown = keys['KeyS'] || keys['ArrowDown'] || activeActions.DOWN;
    const isLeft = keys['KeyA'] || keys['ArrowLeft'] || activeActions.LEFT;
    const isRight = keys['KeyD'] || keys['ArrowRight'] || activeActions.RIGHT;

    // Check actions
    const isAttack = keys['KeyP'] || keys['KeyJ'] || activeActions.ATTACK;
    const isSpecial = keys['KeyO'] || keys['KeyL'] || activeActions.SPECIAL;
    const isDash = keys['KeyK'] || keys['Space'] || activeActions.DASH;

    let moveX = 0;
    let moveZ = 0;
    if (isUp) moveZ -= 1;
    if (isDown) moveZ += 1;
    if (isLeft) moveX -= 1;
    if (isRight) moveX += 1;

    // Update timers
    timeAccumulator.current += 1;
    if (timeAccumulator.current >= 60) {
      timeAccumulator.current = 0;
      localTime.current += 1;
      setTimePlayed(localTime.current);
    }

    // Cooldown ticks
    if (attackCooldownTimer.current > 0) attackCooldownTimer.current--;
    if (dashCooldownTimer.current > 0) dashCooldownTimer.current--;
    if (specialCooldownTimer.current > 0) specialCooldownTimer.current--;

    setDashCooldown(Math.max(0, Math.min(100, (dashCooldownTimer.current / 120) * 100)));
    setSpecialCooldown(Math.max(0, Math.min(100, (specialCooldownTimer.current / 360) * 100)));

    // Active weapon cooldowns triggers
    if (isAttack && attackCooldownTimer.current <= 0) {
      triggerBasicAttack();
    }
    if (isSpecial && specialCooldownTimer.current <= 0) {
      triggerSpecialSkill();
    }

    // 2. PLAYER PHYSICS AND DOCKING DASHES
    let currentSpeed = character.stats.speed * 0.016 * speedMultiplier.current;

    // Trigger Dash helper
    if (isDash && dashCooldownTimer.current <= 0) {
      triggerDash(moveX, moveZ);
    }

    if (dashTimer.current > 0) {
      pPos.x += dashVx.current;
      pPos.z += dashVz.current;
      dashTimer.current--;

      // Spawn trails
      if (Math.random() < 0.4) {
        particlesRef.current.push({
          x: pPos.x,
          y: pPos.y + 0.2,
          z: pPos.z,
          vx: 0,
          vy: 0.01,
          vz: 0,
          color: character.color,
          size: 0.1,
          life: 15,
          maxLife: 15,
        });
      }
    } else {
      // Normal movement
      if (moveX !== 0 || moveZ !== 0) {
        const len = Math.sqrt(moveX * moveX + moveZ * moveZ);
        pPos.x += (moveX / len) * currentSpeed;
        pPos.z += (moveZ / len) * currentSpeed;

        // Set facing horizontally
        if (moveX < 0) {
          lastFacingDirection.current = -1;
        } else if (moveX > 0) {
          lastFacingDirection.current = 1;
        }

        // Only set Walk animation if we are not actively attacking
        if (animAction.current !== 'ATTACK') {
          animAction.current = 'WALK';
        }
      } else {
        if (animAction.current !== 'ATTACK') {
          // Dance trigger helper: If player holds down KeyH, they can Dance!
          if (keys['KeyY'] || keys['KeyH']) {
            animAction.current = 'DANCE';
          } else {
            animAction.current = 'IDLE';
          }
        }
      }
    }

    // Constrain player to arena boundaries
    pPos.x = Math.max(-BOUNDS + 0.8, Math.min(BOUNDS - 0.8, pPos.x));
    pPos.z = Math.max(-BOUNDS + 0.8, Math.min(BOUNDS - 0.8, pPos.z));

    // Blinking invulnerability ticks
    if (invulnTimer.current > 0) {
      invulnTimer.current--;
      if (invulnTimer.current <= 0) isInvulnerable.current = false;
    }

    // Warrior Aegis shield timer
    if (isShieldActive.current) {
      shieldTimer.current--;
      if (shieldTimer.current <= 0) isShieldActive.current = false;
    }

    // Hit Box visualization position
    if (hitBoxActive.current) {
      hitBoxTimer.current--;
      if (hitBoxTimer.current <= 0) {
        hitBoxActive.current = false;
      } else {
        if (hitBoxRef.current) {
          hitBoxRef.current.position.set(
            pPos.x + (hitBoxFacingRight.current ? 1.5 : -1.5),
            0.5,
            pPos.z
          );
        }
      }
    }

    // Expanding Special energy Ring
    if (specialRingActive.current) {
      specialRingTimer.current--;
      if (specialRingTimer.current <= 0) {
        specialRingActive.current = false;
      } else {
        if (ringRef.current) {
          const progress = (30 - specialRingTimer.current) / 30;
          const r = progress * 7.5; // Expands to size 7.5
          ringRef.current.position.copy(pPos);
          ringRef.current.position.y = 0.1; // flat on floor
          ringRef.current.scale.set(r, r, r);
          
          if (ringRef.current.material) {
            (ringRef.current.material as THREE.Material).opacity = (1 - progress) * 0.8;
          }
        }
      }
    }

    // 3. SPRITE SHEET SPRITE ANIMATOR FRAME CALCULATION
    animTimer.current++;
    let frameThreshold = 9; // default slow Idle anim
    if (animAction.current === 'ATTACK') {
      frameThreshold = 3; // "เล่น Animation ไวขึ้น" - plays faster on attack!
    } else if (animAction.current === 'WALK') {
      frameThreshold = 6;
    }

    if (animTimer.current >= frameThreshold) {
      animTimer.current = 0;
      animFrame.current++;
      
      if (animFrame.current >= 4) {
        animFrame.current = 0;
        // End attack anim loop
        if (animAction.current === 'ATTACK') {
          animAction.current = 'IDLE';
        }
      }
    }

    // Apply offset and mirror to texture repeat mapping coordinates
    if (playerTexture) {
      const rowIdx = animAction.current === 'IDLE' ? 0 : animAction.current === 'WALK' ? 1 : animAction.current === 'ATTACK' ? 2 : 3;
      
      playerTexture.repeat.set(0.25 * lastFacingDirection.current, 0.25);
      
      const xOffset = animFrame.current * 0.25 + (lastFacingDirection.current < 0 ? 0.25 : 0);
      const yOffset = (3 - rowIdx) * 0.25;
      playerTexture.offset.set(xOffset, yOffset);
    }

    // 4. ENEMIES PHYSICS AND AI MOVEMENT
    spawnTimer.current++;
    const difficultyFactor = settings.difficulty === 'EASY' ? 1.6 : settings.difficulty === 'HARD' ? 0.8 : 1.0;
    
    if (spawnTimer.current >= spawnInterval.current * difficultyFactor) {
      spawnTimer.current = 0;
      
      // Spawn enemies on the boundaries edges
      const count = Math.min(6, 1 + Math.floor(playerLevel / 2));
      for (let s = 0; s < count; s++) {
        let sx = 0;
        let sz = 0;

        if (Math.random() < 0.5) {
          sx = Math.random() < 0.5 ? -BOUNDS : BOUNDS;
          sz = (Math.random() * 2 - 1) * BOUNDS;
        } else {
          sx = (Math.random() * 2 - 1) * BOUNDS;
          sz = Math.random() < 0.5 ? -BOUNDS : BOUNDS;
        }

        const isKnight = Math.random() < 0.3 + playerLevel * 0.05;
        const type = isKnight ? 'PHANTOM_KNIGHT' : 'VOID_SHARD';

        // Clone enemyTexture for independent frame offsets
        const clonedTexture = enemyTexture.clone();
        clonedTexture.wrapS = THREE.ClampToEdgeWrapping;
        clonedTexture.wrapT = THREE.ClampToEdgeWrapping;
        clonedTexture.repeat.set(0.25, 0.5); // 4 frames x 2 rows
        clonedTexture.needsUpdate = true;

        enemyIdCounter.current++;
        enemiesRef.current.push({
          id: enemyIdCounter.current,
          x: sx,
          z: sz,
          y: 0.8,
          type,
          hp: 2, // 2-hit sequence death rule
          maxHp: 2,
          speed: isKnight ? 1.3 + Math.random() * 0.4 : 1.9 + Math.random() * 0.5,
          damage: 1, // each hit deals exactly 1 damage
          radius: isKnight ? 0.85 : 0.65,
          scoreValue: isKnight ? 250 : 100,
          flashDuration: 0,
          knockbackX: 0,
          knockbackZ: 0,
          spinSpeed: 0,
          bobOffset: Math.random() * 100,
          facingDirection: 1,
          hitCount: 0,
          texture: clonedTexture,
          vy: 0,
          attackFlashTimer: 0,
        });
      }

      // Shrink spawns interval slowly to make it harder
      spawnInterval.current = Math.max(50, 120 - playerLevel * 6);
    }

    // Potion drop spawning randomly across the map
    itemSpawnTimer.current++;
    if (itemSpawnTimer.current >= 360) {
      itemSpawnTimer.current = 0;
      if (itemsRef.current.length < 5) {
        itemIdCounter.current++;
        itemsRef.current.push({
          id: itemIdCounter.current,
          x: (Math.random() * 2 - 1) * (BOUNDS - 2),
          z: (Math.random() * 2 - 1) * (BOUNDS - 2),
          y: 0.5,
          radius: 0.8,
          bobOffset: Math.random() * 100,
        });
        const spawnedItem = itemsRef.current[itemsRef.current.length - 1];
        spawnParticles(spawnedItem.x, 0.1, spawnedItem.z, '#10b981', 8);
      }
    }

    // Potion collections physics
    itemsRef.current = itemsRef.current.filter((item) => {
      const elapsed = state.clock.getElapsedTime();
      item.yOffset = 0.5 + Math.sin(elapsed * 5 + item.bobOffset) * 0.15;

      const idx = pPos.x - item.x;
      const idz = pPos.z - item.z;
      const idist = Math.sqrt(idx * idx + idz * idz);

      if (idist <= item.radius + 0.8) {
        soundManager.playClick(settings.audio.sfxVolume);
        
        // Restore exactly 1 HP (up to maximum 5)
        setPlayerHp((hp) => Math.min(5, hp + 1));
        
        spawnFloatingText('+1 HP / เพิ่มพลัง!', item.x, item.z, '#10b981', 16);
        spawnParticles(item.x, 0.5, item.z, '#10b981', 15);
        return false; // remove from list
      }
      return true; // keep
    });

    // Update individual enemies
    enemiesRef.current = enemiesRef.current.filter((enemy) => {
      if (enemy.flashDuration > 0) enemy.flashDuration--;
      if (enemy.attackFlashTimer && enemy.attackFlashTimer > 0) enemy.attackFlashTimer--;

      // 1. DYING PHYSICS (flying out of screen & flashing white)
      if (enemy.isDying) {
        enemy.deathTimer = (enemy.deathTimer ?? 45) - 1;
        enemy.x += enemy.knockbackX;
        enemy.z += enemy.knockbackZ;
        enemy.y += enemy.vy ?? 0;
        enemy.vy = (enemy.vy ?? 0) - 0.015; // falling / gravity
        if (enemy.y < 0.1) enemy.y = 0.1;

        // Texture offset for dying blink
        if (enemy.texture) {
          const isVisible = Math.floor(state.clock.getElapsedTime() * 30) % 2 === 0;
          enemy.texture.repeat.set(isVisible ? 0.25 * (enemy.facingDirection ?? 1) : 0, 0.5);
          enemy.texture.offset.set(0, 0.5); // standing row frame 0
        }

        if (enemy.deathTimer <= 0) {
          if (enemy.texture) enemy.texture.dispose();
          return false; // delete from loop
        }
        return true;
      }

      // 2. NORMAL CHASE PHYSICS
      const elapsed = state.clock.getElapsedTime();
      
      // Follow player vector calculation
      const dx = pPos.x - enemy.x;
      const dz = pPos.z - enemy.z;
      const dist = Math.sqrt(dx * dx + dz * dz);

      // Simple AI chasing
      if (dist > 0.1) {
        enemy.x += (dx / dist) * enemy.speed * 0.016 + enemy.knockbackX;
        enemy.z += (dz / dist) * enemy.speed * 0.016 + enemy.knockbackZ;
        
        // Flip on direction of movement horizontally
        if (dx < 0) {
          enemy.facingDirection = -1;
        } else if (dx > 0) {
          enemy.facingDirection = 1;
        }
      }

      // Decay knockbacks
      enemy.knockbackX *= 0.85;
      enemy.knockbackZ *= 0.85;

      // Keep enemies inside boundary limits
      enemy.x = Math.max(-BOUNDS + 0.5, Math.min(BOUNDS - 0.5, enemy.x));
      enemy.z = Math.max(-BOUNDS + 0.5, Math.min(BOUNDS - 0.5, enemy.z));

      // Trigger red flashing during preparation of attack
      if (dist <= enemy.radius + 1.3) {
        if (!enemy.attackFlashTimer || enemy.attackFlashTimer <= 0) {
          enemy.attackFlashTimer = 15; // flashes red
        }
      }

      // Animator frame calculations (standing row 0, walking row 1)
      const isMoving = Math.abs(enemy.knockbackX) > 0.02 || Math.abs(enemy.knockbackZ) > 0.02 || dist > 0.25;
      const walkFrame = Math.floor(elapsed * 10) % 4;
      const frameIdx = isMoving ? walkFrame : 0;
      const rowIdx = isMoving ? 1 : 0;

      if (enemy.texture) {
        enemy.texture.repeat.set(0.25 * (enemy.facingDirection ?? 1), 0.5);
        enemy.texture.offset.set(frameIdx * 0.25 + ((enemy.facingDirection ?? 1) < 0 ? 0.25 : 0), rowIdx === 1 ? 0.0 : 0.5);
      }

      // Player collision damage check
      if (dist <= enemy.radius + 0.8) {
        if (!isInvulnerable.current && !isShieldActive.current) {
          isInvulnerable.current = true;
          invulnTimer.current = 45; // 0.75 seconds flashing

          // Deduct exactly 1 HP out of 5 hits max
          setPlayerHp((hp) => {
            const nextHp = Math.max(0, hp - 1);
            if (nextHp <= 0) {
              // PLAYER IS DEAD! TRIGGER GAME OVER
              isDead.current = true;
              soundManager.stopBgm();
              soundManager.playGameOver(settings.audio.sfxVolume);
              onGameOver({
                score: localScore.current,
                kills: localKills.current,
                timePlayed: localTime.current,
                levelReached: playerLevel,
              });
            }
            return nextHp;
          });

          soundManager.playHurt(settings.audio.sfxVolume);
          spawnParticles(pPos.x, pPos.y, pPos.z, '#ef4444', 15);
          spawnFloatingText('-1 HP / โดนโจมตี!', pPos.x, pPos.z, '#ef4444', 16);
        } else if (isShieldActive.current) {
          // Warrior wall knockback bounce
          const bounceAngle = Math.atan2(enemy.z - pPos.z, enemy.x - pPos.x);
          enemy.knockbackX = Math.cos(bounceAngle) * 0.25;
          enemy.knockbackZ = Math.sin(bounceAngle) * 0.25;
          spawnParticles(enemy.x, enemy.y, enemy.z, '#fbbf24', 2);
        }
      }

      return true; // keep alive
    });

    // 5. XP GOLD RUNES COLLECTION PHYSICS
    runesRef.current = runesRef.current.filter((rune) => {
      // Calculate visual properties for R3F mapping
      const elapsed = state.clock.getElapsedTime();
      rune.yOffset = 0.4 + Math.sin(elapsed * 4 + rune.bobOffset) * 0.1;
      rune.rotationY = elapsed * 2;

      const rdx = pPos.x - rune.x;
      const rdz = pPos.z - rune.z;
      const rdist = Math.sqrt(rdx * rdx + rdz * rdz);

      // Magnetic pull radius gets wider based on level
      const pullRadius = 4.0 + playerLevel * 0.2;
      if (rdist <= pullRadius) {
        rune.x += (rdx / rdist) * 0.15;
        rune.z += (rdz / rdist) * 0.15;
      }

      // Collection overlap
      if (rdist <= rune.radius + 0.8) {
        soundManager.playClick(settings.audio.sfxVolume * 0.5);
        localScore.current += 50;
        setScore(localScore.current);

        setPlayerXp((xp) => {
          const nextXp = xp + rune.amount;
          const needed = Math.round(100 * Math.pow(1.25, playerLevel));
          
          if (nextXp >= needed) {
            // LEVEL UP! Pause game briefly, trigger skills cards choice modal
            soundManager.playLevelUp(settings.audio.sfxVolume);
            spawnFloatingText('LEVEL UP!', pPos.x, pPos.z, '#fbbf24', 22);
            spawnParticles(pPos.x, pPos.y, pPos.z, '#eab308', 30);
            
            // Increment level
            const currentLvl = playerLevel + 1;
            setPlayerLevel(currentLvl);
            setPlayerXpNeeded(Math.round(100 * Math.pow(1.25, currentLvl)));
            triggerUpgradeChoice();
            return 0; // reset XP to zero
          }
          return nextXp;
        });

        // Small collection sparkles
        spawnParticles(rune.x, rune.y, rune.z, '#fbbf24', 4);
        return false; // remove
      }

      return true; // keep
    });

    // 6. VOLUMETRIC GRAVITY PARTICLE SYSTEM CALCULATION
    const points = pointsRef.current;
    if (points) {
      const geo = points.geometry as THREE.BufferGeometry;
      const posAttr = geo.getAttribute('position') as THREE.BufferAttribute;
      const colorAttr = geo.getAttribute('color') as THREE.BufferAttribute;

      // Update velocities and gravity physics
      particlesRef.current = particlesRef.current.filter((part) => {
        part.x += part.vx;
        part.y += part.vy;
        part.z += part.vz;

        part.vy -= 0.005; // gravity fall downwards
        
        // Floor bounce
        if (part.y < 0.1) {
          part.y = 0.1;
          part.vy *= -0.4; // bounce back up
          part.vx *= 0.7;
          part.vz *= 0.7;
        }

        part.life--;
        return part.life > 0;
      });

      const posArr = posAttr.array as Float32Array;
      const colorArr = colorAttr.array as Float32Array;

      // Fill buffers with live active particles coordinates
      for (let i = 0; i < MAX_PARTICLES; i++) {
        const part = particlesRef.current[i];
        const idx = i * 3;
        
        if (part) {
          posArr[idx] = part.x;
          posArr[idx + 1] = part.y;
          posArr[idx + 2] = part.z;

          const tempColor = new THREE.Color(part.color);
          colorArr[idx] = tempColor.r;
          colorArr[idx + 1] = tempColor.g;
          colorArr[idx + 2] = tempColor.b;
        } else {
          // Off-screen hide
          posArr[idx] = 9999;
          posArr[idx + 1] = 9999;
          posArr[idx + 2] = 9999;
        }
      }

      posAttr.needsUpdate = true;
      colorAttr.needsUpdate = true;
    }

    // 7. SMOOTH THIRD-PERSON CAMERA FOLLOW ENGINE
    const targetCamX = pPos.x;
    const targetCamY = pPos.y + 11.5;
    const targetCamZ = pPos.z + 10.5;

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetCamX, 0.08);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetCamY, 0.08);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetCamZ, 0.08);

    camera.lookAt(pPos.x, pPos.y + 0.5, pPos.z);
  });

  // Render R3F visual elements mapping trees
  return (
    <group>
      {/* Dynamic scenic lights */}
      <ambientLight intensity={1.5} color="#4c1d95" />
      <directionalLight position={[10, 20, 10]} intensity={1.8} castShadow color="#fef08a" />
      
      {/* Scenic environment props & perimeter fences */}
      <ScenicEnvironment />

      {/* Ground Plane */}
      <GroundPlane />

      {/* Basic Attack Slash Swipe wireframe visual overlay */}
      <mesh ref={hitBoxRef} visible={hitBoxActive.current}>
        <boxGeometry args={[1.6, 0.4, 1.6]} />
        <meshBasicMaterial color="#ef4444" transparent opacity={0.35} wireframe={false} />
      </mesh>

      {/* Special expanding skills power circle */}
      <mesh ref={ringRef} visible={specialRingActive.current} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.9, 1.0, 32]} />
        <meshBasicMaterial color="#d8b4fe" transparent opacity={0.8} side={THREE.DoubleSide} />
      </mesh>

      {/* Volumetric Sparks point cloud system */}
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[new Float32Array(MAX_PARTICLES * 3), 3]}
          />
          <bufferAttribute
            attach="attributes-color"
            args={[new Float32Array(MAX_PARTICLES * 3), 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.2}
          vertexColors
          transparent
          opacity={0.9}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>

      {/* Active Experience Runes diamonds render mappings */}
      {runesRef.current.map((rune) => (
        <mesh
          key={rune.id}
          position={[rune.x, rune.yOffset ?? 0.4, rune.z]}
          rotation={[0, rune.rotationY ?? 0, 0]}
        >
          <octahedronGeometry args={[0.22]} />
          <meshStandardMaterial
            color="#fbbf24"
            roughness={0.1}
            metalness={0.9}
            emissive="#b45309"
            emissiveIntensity={0.6}
          />
        </mesh>
      ))}

      {/* Potion Items render maps */}
      {itemsRef.current.map((potion) => (
        <group key={potion.id} position={[potion.x, 0.1, potion.z]}>
          {/* Under-potion shadow */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
            <ringGeometry args={[0, 0.4, 16]} />
            <meshBasicMaterial color="#000000" transparent opacity={0.35} />
          </mesh>

          {/* Potion Billboard Sprite */}
          <sprite position={[0, potion.yOffset ?? 0.5, 0]} scale={[1.3, 1.3, 1]}>
            <spriteMaterial
              attach="material"
              map={potionTexture}
              transparent
              alphaTest={0.01}
              depthWrite={true}
            />
          </sprite>
        </group>
      ))}

      {/* Dynamic Spawning Enemies render billboard sprites mappings */}
      {enemiesRef.current.map((enemy) => {
        // Blinking rapid visual if dying, tint red if hit or attacking
        let spriteColor = '#ffffff';
        if (enemy.isDying) {
          spriteColor = '#ffffff'; // managed by blink repeat sizes inside the update filter loop
        } else if (enemy.attackFlashTimer && enemy.attackFlashTimer > 0) {
          spriteColor = '#ef3333'; // flash red during attack
        } else if (enemy.flashDuration > 0) {
          spriteColor = '#ff8888'; // flash red-ish when hit
        }

        // Scale adjustments per class of monster
        const scale: [number, number, number] = enemy.type === 'PHANTOM_KNIGHT' ? [2.3, 2.3, 1] : [1.8, 1.8, 1];

        return (
          <group key={enemy.id} position={[enemy.x, 0.1, enemy.z]}>
            {/* Under-enemy shadow glow */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
              <ringGeometry args={[0, enemy.type === 'PHANTOM_KNIGHT' ? 0.75 : 0.5, 16]} />
              <meshBasicMaterial color="#000000" transparent opacity={0.4} />
            </mesh>

            {/* Billboard Sprite */}
            <sprite position={[0, enemy.y ?? 1.0, 0]} scale={scale}>
              <spriteMaterial
                attach="material"
                map={enemy.texture}
                color={spriteColor}
                transparent
                alphaTest={0.01}
                depthWrite={true}
              />
            </sprite>

            {/* Golden ring visual around Knight */}
            {enemy.type === 'PHANTOM_KNIGHT' && !enemy.isDying && (
              <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.65, 0.8, 16]} />
                <meshBasicMaterial color="#eab308" transparent opacity={0.5} />
              </mesh>
            )}

            {/* Glowing point light from Phantom Knight */}
            {enemy.type === 'PHANTOM_KNIGHT' && !enemy.isDying && (
              <pointLight color="#fbbf24" intensity={0.4} distance={4} position={[0, 0.9, 0]} />
            )}
          </group>
        );
      })}

      {/* PLAYER VOLUMETRIC GROUP (Main character hub) */}
      <group ref={playerRef} position={[0, 0, 0]}>
        {/* Underbody shadow glow disc */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
          <ringGeometry args={[0, 0.8, 16]} />
          <meshBasicMaterial color="#000000" transparent opacity={0.45} />
        </mesh>

        {/* Golden/Purple defensive aura around player if active */}
        {isShieldActive.current && (
          <mesh position={[0, 1.0, 0]}>
            <sphereGeometry args={[1.5, 16, 16]} />
            <meshBasicMaterial color="#fbbf24" transparent opacity={0.12} wireframe />
          </mesh>
        )}

        {/* Interactive Point Light under the hero */}
        <pointLight color={character.color} intensity={1.5} distance={8} position={[0, 1.2, 0]} />

        {/* Main 2D Billboarding Player Sprite sheet */}
        <sprite ref={spriteRef} position={[0, 1.25, 0]} scale={[2.5, 2.5, 1]}>
          <spriteMaterial
            attach="material"
            map={playerTexture}
            transparent
            alphaTest={0.01}
            depthWrite={true}
          />
        </sprite>
      </group>
    </group>
  );
}

// MAIN GAME WRAPPER HTML LAYOUT & OVERLAYS
export default function GameCanvas({ settings, character, onGameOver, onExit, activeActions }: GameCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameStateRef = useRef<any>({});

  // HUD and modal overlay React states
  const [isPaused, setIsPaused] = useState(false);
  const [score, setScore] = useState(0);
  const [kills, setKills] = useState(0);
  const [playerHp, setPlayerHp] = useState(5);
  const [playerMaxHp, setPlayerMaxHp] = useState(5);
  const [playerXp, setPlayerXp] = useState(0);
  const [playerXpNeeded, setPlayerXpNeeded] = useState(100);
  const [playerLevel, setPlayerLevel] = useState(1);
  const [timePlayed, setTimePlayed] = useState(0);

  // Skill indicators cooldown levels (0 to 100%)
  const [dashCooldown, setDashCooldown] = useState(0);
  const [specialCooldown, setSpecialCooldown] = useState(0);

  // Upgrade Selection modal states
  const [showUpgradeMenu, setShowUpgradeMenu] = useState(false);
  const [availableUpgrades, setAvailableUpgrades] = useState<string[]>([]);

  // Upgrade counts trackers
  const [damageMult, setDamageMult] = useState(1.0);
  const [maxHpMult, setMaxHpMult] = useState(1.0);
  const [speedMult, setSpeedMult] = useState(1.0);

  const getSfxVolume = () => settings.audio.sfxVolume;

  // Key Pause handler toggles
  useEffect(() => {
    const handleKeyPause = (e: KeyboardEvent) => {
      if (e.code === settings.keyboard.PAUSE.code) {
        e.preventDefault();
        soundManager.playClick(getSfxVolume());
        setIsPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', handleKeyPause);
    return () => window.removeEventListener('keydown', handleKeyPause);
  }, [settings.keyboard]);

  // Launch skills upgrades selector modal
  const triggerUpgradeChoice = () => {
    const list = [
      'ATK_UP - Increase Damage by 25% / เพิ่มพลังโจมตี 25%',
      'HP_UP - Increase Max Health by +1 Life / เพิ่มหัวใจสูงสุด +1 ดวง',
      'SPD_UP - Increase Move Speed by 15% / เพิ่มความเร็วการเดิน 15%',
      'SKILL_CD - Reduce Special CD by 20% / ลดคูลดาวน์สกิล 20%',
    ];
    // Randomly shuffle
    const shuffled = [...list].sort(() => 0.5 - Math.random());
    setAvailableUpgrades(shuffled.slice(0, 3));
    setShowUpgradeMenu(true);
  };

  // Process upgrade selection
  const handleSelectUpgrade = (upgrade: string) => {
    soundManager.playLevelUp(getSfxVolume());

    let nextDmg = damageMult;
    let nextHp = maxHpMult;
    let nextSpd = speedMult;

    if (upgrade.includes('ATK_UP')) {
      nextDmg += 0.25;
      setDamageMult(nextDmg);
    } else if (upgrade.includes('HP_UP')) {
      // Increase max health capacity by 1 heart
      nextHp += 0.2; // keep multiplier synced
      setMaxHpMult(nextHp);
      setPlayerMaxHp((m) => m + 1);
      setPlayerHp((hp) => hp + 1);
    } else if (upgrade.includes('SPD_UP')) {
      nextSpd += 0.15;
      setSpeedMult(nextSpd);
    }

    // Synchronize to physics controller ref loop
    if (gameStateRef.current?.syncModifiers) {
      gameStateRef.current.syncModifiers({
        dmg: nextDmg,
        hp: nextHp,
        spd: nextSpd,
      });
    }

    setShowUpgradeMenu(false);
  };

  // Convert game seconds to MM:SS format
  const formatTime = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div ref={containerRef} className="relative w-full h-full bg-slate-950 overflow-hidden font-sans">
      
      {/* 3D GRAPHICS PANEL VIEWPORT (Full screen ThreeJS Arena) */}
      <div className="absolute inset-0 w-full h-full">
        <Suspense fallback={<LoadingSpinner />}>
          <Canvas
            shadows
            camera={{ fov: 45, position: [0, 11, 11] }}
            gl={{ antialias: true, alpha: false }}
          >
            {/* Color background matching deep void spaces */}
            <color attach="background" args={['#020617']} />
            <fog attach="fog" args={['#020617', 15, 30]} />

            {/* 3D Graphics mechanics ticks controller */}
            <GameScene3D
              settings={settings}
              character={character}
              isPaused={isPaused || showUpgradeMenu}
              activeActions={activeActions}
              playerLevel={playerLevel}
              playerHp={playerHp}
              setPlayerHp={setPlayerHp}
              setPlayerMaxHp={setPlayerMaxHp}
              setScore={setScore}
              setKills={setKills}
              setPlayerXp={setPlayerXp}
              setPlayerXpNeeded={setPlayerXpNeeded}
              setPlayerLevel={setPlayerLevel}
              setTimePlayed={setTimePlayed}
              setDashCooldown={setDashCooldown}
              setSpecialCooldown={setSpecialCooldown}
              triggerUpgradeChoice={triggerUpgradeChoice}
              onGameOver={onGameOver}
              gameStateRef={gameStateRef}
            />
          </Canvas>
        </Suspense>
      </div>

      {/* HTML HUD ACTION GAMEPLAY HEADS-UP DASHBOARD */}
      <div className="absolute top-4 inset-x-4 pointer-events-none flex flex-col md:flex-row justify-between gap-3 select-none z-20">
        
        {/* Left Stats Indicator (Health block & EXP bars) */}
        <div className="flex flex-col gap-2 bg-slate-950/80 backdrop-blur-md px-4 py-3 rounded-xl border border-amber-500/30 w-full max-w-sm pointer-events-auto">
          <div className="flex justify-between items-center">
            <span className="text-amber-400 font-bold text-xs uppercase tracking-wider flex items-center gap-1 font-game-sans">
              <Star size={12} className="fill-current text-amber-500 animate-spin" />
              LVL {playerLevel} {character.name}
            </span>
            <span className="text-purple-300 font-mono text-[10px] font-bold">LIVES: {playerHp}/{playerMaxHp}</span>
          </div>

          {/* Golden/Purple Heart Containers */}
          <div className="flex gap-1.5 py-1">
            {Array.from({ length: playerMaxHp }).map((_, idx) => {
              const active = idx < playerHp;
              return (
                <Heart
                  key={idx}
                  size={20}
                  className={`transition-all duration-300 ${
                    active
                      ? 'text-amber-400 fill-amber-400 drop-shadow-[0_0_5px_rgba(251,191,36,0.6)]'
                      : 'text-purple-900/40 fill-slate-950/80'
                  }`}
                />
              );
            })}
          </div>

          {/* XP Progress lines */}
          <div className="space-y-0.5">
            <div className="flex justify-between items-center text-[9px] text-purple-300 font-mono font-semibold">
              <span>EXP Progress</span>
              <span>{playerXp} / {playerXpNeeded}</span>
            </div>
            <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
              <div
                style={{ width: `${(playerXp / playerXpNeeded) * 100}%` }}
                className="h-full bg-gradient-to-r from-purple-500 to-amber-400 transition-all"
              />
            </div>
          </div>
        </div>

        {/* Center Arena Scores Panel */}
        <div className="flex items-center justify-center gap-6 bg-slate-950/80 backdrop-blur-md px-6 py-2.5 rounded-xl border border-amber-500/30 self-center pointer-events-auto shadow-xl">
          <div className="text-center">
            <div className="text-[10px] uppercase font-mono tracking-widest text-purple-400 font-bold">SCORE / คะแนน</div>
            <div className="text-amber-400 font-extrabold text-xl font-mono tracking-wider">{score.toLocaleString()}</div>
          </div>
          <div className="h-8 w-[1px] bg-amber-500/20" />
          <div className="text-center">
            <div className="text-[10px] uppercase font-mono tracking-widest text-purple-400 font-bold">TIME / เวลา</div>
            <div className="text-purple-100 font-extrabold text-lg font-mono">{formatTime(timePlayed)}</div>
          </div>
          <div className="h-8 w-[1px] bg-amber-500/20" />
          <div className="text-center">
            <div className="text-[10px] uppercase font-mono tracking-widest text-purple-400 font-bold">KILLS / กำจัด</div>
            <div className="text-purple-300 font-bold text-lg font-mono flex items-center gap-1 justify-center">
              <Skull size={14} className="text-purple-400" />
              {kills}
            </div>
          </div>
        </div>

        {/* Right Skills triggers shortcuts and settings */}
        <div className="flex items-center gap-3 self-center pointer-events-auto">
          {/* Skill 1 / Dash */}
          <div className="bg-slate-950/80 backdrop-blur-md p-2 rounded-xl border border-amber-500/30 flex items-center gap-2">
            <div className="relative w-10 h-10 rounded-lg bg-purple-950/60 border border-purple-800 flex items-center justify-center text-amber-400">
              <Zap size={16} />
              {dashCooldown > 0 && (
                <div
                  style={{ height: `${dashCooldown}%` }}
                  className="absolute inset-x-0 bottom-0 bg-black/75 flex items-center justify-center text-[9px] font-bold text-amber-500 border-t border-amber-500/30"
                />
              )}
            </div>
            <div className="text-left hidden lg:block">
              <div className="text-[9px] text-amber-400 font-bold leading-none">DASH</div>
              <span className="text-[9px] text-purple-300 font-mono font-bold">[{settings.keyboard.DASH.label}]</span>
            </div>
          </div>

          {/* Skill 2 / Special blast */}
          <div className="bg-slate-950/80 backdrop-blur-md p-2 rounded-xl border border-amber-500/30 flex items-center gap-2">
            <div className="relative w-10 h-10 rounded-lg bg-purple-950/60 border border-purple-800 flex items-center justify-center text-purple-300">
              <Shield size={16} />
              {specialCooldown > 0 && (
                <div
                  style={{ height: `${specialCooldown}%` }}
                  className="absolute inset-x-0 bottom-0 bg-black/75 flex items-center justify-center text-[9px] font-bold text-purple-400 border-t border-purple-500/30"
                />
              )}
            </div>
            <div className="text-left hidden lg:block">
              <div className="text-[9px] text-purple-400 font-bold leading-none">AETHER</div>
              <span className="text-[9px] text-purple-300 font-mono font-bold">[{settings.keyboard.SPECIAL.label}]</span>
            </div>
          </div>

          {/* Pause Trigger button */}
          <button
            onClick={() => {
              soundManager.playClick(getSfxVolume());
              setIsPaused((p) => !p);
            }}
            className="p-3.5 rounded-xl bg-slate-950/80 border border-amber-500/30 hover:border-amber-400 text-amber-400 hover:text-amber-300 cursor-pointer transition-colors shadow-lg"
          >
            <Pause size={16} />
          </button>
        </div>
      </div>

      {/* ACTIVE PAUSE MENU DIALOG MODAL */}
      {isPaused && (
        <div className="absolute inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-40 p-4">
          <div className="w-full max-w-sm bg-gradient-to-b from-purple-950 via-slate-900 to-purple-950 border border-amber-500/40 rounded-2xl p-6 text-center shadow-2xl">
            <h3 className="font-serif text-2xl font-bold bg-gradient-to-r from-amber-400 to-yellow-500 bg-clip-text text-transparent mb-2 uppercase">
              GAME PAUSED / หยุดเกมชั่วคราว
            </h3>
            <p className="text-purple-300 text-xs mb-6">Take a breath before resuming the battle</p>

            <div className="space-y-3">
              <button
                onClick={() => {
                  soundManager.playClick(getSfxVolume());
                  setIsPaused(false);
                }}
                className="w-full py-3 bg-gradient-to-r from-amber-500 to-yellow-600 text-purple-950 font-bold text-sm rounded-xl cursor-pointer shadow-lg hover:brightness-110 active:scale-98 transform transition-all"
              >
                RESUME BATTLE / เล่นต่อ
              </button>

              <button
                onClick={onExit}
                className="w-full py-3 bg-purple-950/40 border border-purple-800 text-purple-200 font-bold text-xs rounded-xl cursor-pointer hover:bg-purple-900/40 transition-colors"
              >
                EXIT ARENA / กลับหน้าเมนู
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ACTIVE UPGRADE SELECTION CHOICE MODAL */}
      {showUpgradeMenu && (
        <div className="absolute inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center z-40 p-4">
          <div className="w-full max-w-md bg-gradient-to-b from-purple-950 via-slate-900 to-purple-950 border-2 border-amber-500 rounded-2xl p-6 shadow-[0_0_40px_rgba(245,158,11,0.2)]">
            <div className="text-center mb-6">
              <div className="w-12 h-12 bg-amber-500/10 border border-amber-500 rounded-full flex items-center justify-center text-amber-500 mx-auto animate-bounce mb-3">
                <Trophy size={20} />
              </div>
              <h3 className="font-serif text-2xl font-black bg-gradient-to-r from-amber-400 via-yellow-200 to-amber-500 bg-clip-text text-transparent">
                LEVEL UPGRADE / พัฒนาความสามารถ
              </h3>
              <p className="text-purple-300 text-xs mt-1">Select one blessing of the aether realm</p>
            </div>

            <div className="space-y-3">
              {availableUpgrades.map((upgrade, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSelectUpgrade(upgrade)}
                  className="w-full p-4 bg-slate-900/80 border border-purple-800/60 hover:border-amber-500/80 rounded-xl text-left hover:bg-purple-950/40 cursor-pointer transition-all active:scale-[0.98] group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-purple-900/40 border border-purple-700/50 flex items-center justify-center text-amber-400 group-hover:bg-amber-500 group-hover:text-purple-950 transition-colors">
                      {upgrade.includes('ATK_UP') ? <Swords size={16} /> : upgrade.includes('HP_UP') ? <Heart size={16} /> : upgrade.includes('SPD_UP') ? <Zap size={16} /> : <Shield size={16} />}
                    </div>
                    <div>
                      <h4 className="text-purple-100 font-bold text-xs group-hover:text-amber-300">
                        {upgrade.split(' - ')[0]}
                      </h4>
                      <p className="text-purple-300 text-[10px] mt-0.5 font-semibold">
                        {upgrade.split(' - ')[1]}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* CONTROLS GUIDE STRIP overlaying bottom corner */}
      <div className="absolute bottom-4 left-4 pointer-events-none text-purple-400 font-mono text-[9px] bg-slate-950/70 border border-purple-900/40 px-3 py-1.5 rounded-lg select-none hidden md:block">
        [W,A,S,D] Move / [K] Dash / [P] Attack Punch / [O] Skill Ring / [Y/H] Dance
      </div>

    </div>
  );
}
