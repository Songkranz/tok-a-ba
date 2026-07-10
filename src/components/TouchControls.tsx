import React, { useState, useRef, useEffect } from 'react';
import { GameSettings, ControlAction } from '../types';
import { Swords, Shield, Zap, CircleDot, Play } from 'lucide-react';

interface TouchControlsProps {
  settings: GameSettings;
  onActionStart: (action: ControlAction) => void;
  onActionEnd: (action: ControlAction) => void;
}

export default function TouchControls({ settings, onActionStart, onActionEnd }: TouchControlsProps) {
  const { enabled, opacity, buttonSize, layout } = settings.touch;

  // Joystick state and refs
  const [joystickActive, setJoystickActive] = useState(false);
  const [joystickPos, setJoystickPos] = useState({ x: 0, y: 0 });
  const joystickContainerRef = useRef<HTMLDivElement>(null);

  // Keep track of which movement keys are active to cancel them correctly
  const activeMoveActionsRef = useRef<Set<ControlAction>>(new Set());

  if (!enabled) return null;

  // Handles joystick move calculations and maps them to UP/DOWN/LEFT/RIGHT actions
  const handleJoystickMove = (clientX: number, clientY: number) => {
    if (!joystickContainerRef.current) return;
    const rect = joystickContainerRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    // Calculate displacement
    let dx = clientX - centerX;
    let dy = clientY - centerY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const maxRadius = rect.width / 2;

    // Constrain knob within limits
    if (distance > maxRadius) {
      dx = (dx / distance) * maxRadius;
      dy = (dy / distance) * maxRadius;
    }

    setJoystickPos({ x: dx, y: dy });

    // Determine normalized direction angles (deadzone of 20%)
    const normalizedDistance = distance / maxRadius;
    const deadzone = 0.2;

    const newMoveActions: Set<ControlAction> = new Set();

    if (normalizedDistance > deadzone) {
      // Calculate angle in radians (-PI to PI)
      const angle = Math.atan2(dy, dx);

      // Divide 360 degrees into 8 movement sectors
      // Right is around 0, Down is PI/2, Left is PI, Up is -PI/2
      const angleDegrees = (angle * 180) / Math.PI;

      // Map to individual actions
      if (angleDegrees > -67.5 && angleDegrees < 67.5) {
        newMoveActions.add('RIGHT');
      }
      if (angleDegrees > 22.5 && angleDegrees < 157.5) {
        newMoveActions.add('DOWN');
      }
      if (angleDegrees > 112.5 || angleDegrees < -112.5) {
        newMoveActions.add('LEFT');
      }
      if (angleDegrees > -157.5 && angleDegrees < -22.5) {
        newMoveActions.add('UP');
      }
    }

    // Trigger onActionStart for newly pressed directions
    newMoveActions.forEach((action) => {
      if (!activeMoveActionsRef.current.has(action)) {
        onActionStart(action);
      }
    });

    // Trigger onActionEnd for directions that were released
    activeMoveActionsRef.current.forEach((action) => {
      if (!newMoveActions.has(action)) {
        onActionEnd(action);
      }
    });

    activeMoveActionsRef.current = newMoveActions;
  };

  const handleJoystickStart = (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    setJoystickActive(true);
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    handleJoystickMove(clientX, clientY);
  };

  const handleJoystickDrag = (e: TouchEvent | MouseEvent) => {
    if (!joystickActive) return;
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    handleJoystickMove(clientX, clientY);
  };

  const handleJoystickStop = () => {
    if (!joystickActive) return;
    setJoystickActive(false);
    setJoystickPos({ x: 0, y: 0 });

    // Cancel all movement keys currently held down
    activeMoveActionsRef.current.forEach((action) => {
      onActionEnd(action);
    });
    activeMoveActionsRef.current.clear();
  };

  // Add global mouseup / touchend events to prevent joystick getting stuck
  useEffect(() => {
    const onMove = (e: MouseEvent | TouchEvent) => {
      if (joystickActive) {
        handleJoystickDrag(e);
      }
    };
    const onEnd = () => {
      handleJoystickStop();
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onEnd);
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onEnd);

    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onEnd);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
    };
  }, [joystickActive]);

  // Handle action buttons
  const renderActionButton = (action: ControlAction, icon: React.ReactNode, colorClass: string) => {
    return (
      <button
        onTouchStart={(e) => { e.preventDefault(); onActionStart(action); }}
        onTouchEnd={(e) => { e.preventDefault(); onActionEnd(action); }}
        onMouseDown={() => onActionStart(action)}
        onMouseUp={() => onActionEnd(action)}
        onMouseLeave={() => onActionEnd(action)}
        style={{
          width: `${buttonSize}px`,
          height: `${buttonSize}px`,
          opacity: opacity,
        }}
        className={`rounded-full flex items-center justify-center border-2 shadow-lg select-none cursor-pointer transform active:scale-90 transition-transform ${colorClass}`}
      >
        {icon}
      </button>
    );
  };

  // Determine standard layouts
  const isStandard = layout === 'STANDARD';

  return (
    <div className="absolute inset-x-0 bottom-0 top-1/2 flex items-end justify-between p-6 z-30 pointer-events-none select-none">
      
      {/* LEFT COMPONENT */}
      <div className={`pointer-events-auto flex items-end ${isStandard ? 'justify-start' : 'justify-end order-last'}`}>
        {/* virtual joystick */}
        <div
          ref={joystickContainerRef}
          onMouseDown={handleJoystickStart}
          onTouchStart={handleJoystickStart}
          style={{
            width: `${buttonSize * 2}px`,
            height: `${buttonSize * 2}px`,
            opacity: opacity,
          }}
          className="rounded-full bg-slate-950/45 border-2 border-amber-500/50 relative flex items-center justify-center cursor-crosshair shadow-2xl overflow-visible touch-none"
        >
          {/* Outer compass grid */}
          <div className="absolute inset-1 rounded-full border border-purple-500/15 flex items-center justify-center">
            <span className="text-[9px] text-amber-500/30 absolute top-1 font-mono font-bold">UP</span>
            <span className="text-[9px] text-amber-500/30 absolute bottom-1 font-mono font-bold">DOWN</span>
            <span className="text-[9px] text-amber-500/30 absolute left-1 font-mono font-bold">LEFT</span>
            <span className="text-[9px] text-amber-500/30 absolute right-1 font-mono font-bold">RIGHT</span>
          </div>

          {/* Active direction highlights */}
          {joystickActive && (
            <div className="absolute inset-0 rounded-full bg-radial-gradient from-amber-500/10 to-transparent pointer-events-none animate-pulse" />
          )}

          {/* Joystick Knob */}
          <div
            style={{
              transform: `translate(${joystickPos.x}px, ${joystickPos.y}px)`,
              width: `${buttonSize * 0.9}px`,
              height: `${buttonSize * 0.9}px`,
            }}
            className={`rounded-full absolute flex items-center justify-center border-2 shadow-2xl transition-shadow ${
              joystickActive
                ? 'bg-gradient-to-br from-amber-400 to-yellow-600 border-amber-200 shadow-[0_0_15px_rgba(245,158,11,0.6)] text-purple-950'
                : 'bg-gradient-to-br from-purple-900 to-purple-950 border-amber-500/40 shadow-md text-amber-400'
            }`}
          >
            <CircleDot size={buttonSize * 0.4} />
          </div>
        </div>
      </div>

      {/* RIGHT COMPONENT */}
      <div className={`pointer-events-auto flex items-end ${isStandard ? 'justify-end' : 'justify-start'}`}>
        <div className="relative flex flex-col items-center gap-4">
          
          {/* Pause Trigger on top */}
          <div className="flex gap-4 items-center">
            {renderActionButton(
              'PAUSE',
              <Play className="rotate-90 fill-current" size={buttonSize * 0.3} />,
              'bg-slate-950/60 border-amber-500/55 text-amber-400 active:bg-amber-500 active:text-purple-950 shadow-md'
            )}
          </div>

          {/* Action buttons diamond/arc cluster */}
          <div className="relative flex items-center justify-center" style={{ width: `${buttonSize * 2.4}px`, height: `${buttonSize * 2.4}px` }}>
            {/* Special/Ultimate (Arc-Left) */}
            <div className="absolute top-0">
              {renderActionButton(
                'SPECIAL',
                <Shield size={buttonSize * 0.35} />,
                'bg-purple-950/60 border-purple-400 text-purple-300 hover:border-purple-300 shadow-[0_0_10px_rgba(192,132,252,0.3)]'
              )}
            </div>

            {/* Dash & Dodge (Arc-Right) */}
            <div className="absolute right-0">
              {renderActionButton(
                'DASH',
                <Zap size={buttonSize * 0.35} />,
                'bg-slate-900/60 border-amber-500/60 text-amber-400 shadow-[0_0_10px_rgba(245,158,11,0.25)]'
              )}
            </div>

            {/* Basic Attack (Big Center/Bottom Button) */}
            <div className="absolute bottom-1 right-2">
              <button
                onTouchStart={(e) => { e.preventDefault(); onActionStart('ATTACK'); }}
                onTouchEnd={(e) => { e.preventDefault(); onActionEnd('ATTACK'); }}
                onMouseDown={() => onActionStart('ATTACK')}
                onMouseUp={() => onActionEnd('ATTACK')}
                onMouseLeave={() => onActionEnd('ATTACK')}
                style={{
                  width: `${buttonSize * 1.2}px`,
                  height: `${buttonSize * 1.2}px`,
                  opacity: opacity,
                }}
                className="rounded-full bg-gradient-to-br from-amber-500 to-yellow-600 hover:from-amber-400 border-2 border-amber-200 flex items-center justify-center text-purple-950 shadow-[0_0_20px_rgba(245,158,11,0.4)] active:scale-95 select-none cursor-pointer transition-transform shrink-0"
              >
                <Swords size={buttonSize * 0.55} />
              </button>
            </div>
          </div>

        </div>
      </div>

    </div>
  );
}
