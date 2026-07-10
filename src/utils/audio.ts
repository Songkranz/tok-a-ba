// Custom Web Audio API synthesizer for the game.
// Helps avoid loading external assets and ensures instant playback.

let audioCtx: AudioContext | null = null;
let bgmInterval: number | null = null;

function getAudioContext(): AudioContext {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

// Convert volume settings (0-100) to actual gain (0-1)
function getGainValue(volumeSetting: number): number {
  return (volumeSetting / 100) * 0.2; // Keep it soft and pleasant
}

export const soundManager = {
  // Play metallic gold click/chime sound
  playClick(volume: number = 50) {
    try {
      const ctx = getAudioContext();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(587.33, now); // D5
      osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.15); // D6

      gainNode.gain.setValueAtTime(getGainValue(volume), now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.26);
    } catch (e) {
      console.warn('Audio click error:', e);
    }
  },

  // Play metallic slash sound (Warrior attack)
  playSlash(volume: number = 50) {
    try {
      const ctx = getAudioContext();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, now);
      osc.frequency.exponentialRampToValueAtTime(150, now + 0.12);

      // Create high-pass filter for whoosh effect
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(1000, now);

      gainNode.gain.setValueAtTime(getGainValue(volume) * 1.5, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

      osc.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.16);
    } catch (e) {
      console.warn('Audio slash error:', e);
    }
  },

  // Play arcane energy burst sound (Mage attack/special)
  playArcane(volume: number = 50) {
    try {
      const ctx = getAudioContext();
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(220, now);
      osc1.frequency.linearRampToValueAtTime(880, now + 0.25);

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(225, now);
      osc2.frequency.linearRampToValueAtTime(890, now + 0.25);

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(500, now);
      filter.Q.setValueAtTime(10, now);

      gainNode.gain.setValueAtTime(getGainValue(volume), now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.31);
      osc2.stop(now + 0.31);
    } catch (e) {
      console.warn('Audio arcane error:', e);
    }
  },

  // Play dagger dash whoosh sound (Rogue dodge/dash)
  playDash(volume: number = 50) {
    try {
      const ctx = getAudioContext();
      const now = ctx.currentTime;
      
      // Noise buffer for realistic wind swoosh
      const bufferSize = ctx.sampleRate * 0.15; // 0.15s
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noiseNode = ctx.createBufferSource();
      noiseNode.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1200, now);
      filter.frequency.exponentialRampToValueAtTime(300, now + 0.15);

      const gainNode = ctx.createGain();
      gainNode.gain.setValueAtTime(getGainValue(volume) * 1.8, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

      noiseNode.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(ctx.destination);

      noiseNode.start(now);
      noiseNode.stop(now + 0.16);
    } catch (e) {
      console.warn('Audio dash error:', e);
    }
  },

  // Play impact / hit sound
  playHit(volume: number = 50) {
    try {
      const ctx = getAudioContext();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.setValueAtTime(60, now + 0.05);

      gainNode.gain.setValueAtTime(getGainValue(volume) * 1.2, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.09);
    } catch (e) {
      console.warn('Audio hit error:', e);
    }
  },

  // Play player hurt sound
  playHurt(volume: number = 50) {
    try {
      const ctx = getAudioContext();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(120, now);
      osc.frequency.linearRampToValueAtTime(40, now + 0.2);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(300, now);

      gainNode.gain.setValueAtTime(getGainValue(volume) * 1.5, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      osc.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.23);
    } catch (e) {
      console.warn('Audio hurt error:', e);
    }
  },

  // Play monster explosion / death sound
  playExplosion(volume: number = 50) {
    try {
      const ctx = getAudioContext();
      const now = ctx.currentTime;

      // Noise buffer for sandy rumble
      const bufferSize = ctx.sampleRate * 0.35;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noiseNode = ctx.createBufferSource();
      noiseNode.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(400, now);
      filter.frequency.exponentialRampToValueAtTime(20, now + 0.32);

      const gainNode = ctx.createGain();
      gainNode.gain.setValueAtTime(getGainValue(volume) * 2.0, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

      noiseNode.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(ctx.destination);

      noiseNode.start(now);
      noiseNode.stop(now + 0.36);
    } catch (e) {
      console.warn('Audio explosion error:', e);
    }
  },

  // Play dynamic Level Up chime
  playLevelUp(volume: number = 50) {
    try {
      const ctx = getAudioContext();
      const now = ctx.currentTime;
      const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // C Major scale arpeggio
      
      notes.forEach((freq, idx) => {
        const noteTime = now + idx * 0.08;
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, noteTime);

        gainNode.gain.setValueAtTime(getGainValue(volume) * 0.8, noteTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, noteTime + 0.25);

        osc.connect(gainNode);
        gainNode.connect(ctx.destination);

        osc.start(noteTime);
        osc.stop(noteTime + 0.26);
      });
    } catch (e) {
      console.warn('Audio level-up error:', e);
    }
  },

  // Play Victory Game Won theme
  playVictory(volume: number = 50) {
    try {
      const ctx = getAudioContext();
      const now = ctx.currentTime;
      const notes = [523.25, 523.25, 523.25, 523.25, 659.25, 587.33, 659.25, 783.99, 1046.50];
      const durations = [0.15, 0.15, 0.15, 0.3, 0.3, 0.15, 0.15, 0.15, 0.6];
      let accumTime = now;

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, accumTime);

        gainNode.gain.setValueAtTime(getGainValue(volume) * 1.0, accumTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, accumTime + durations[idx] - 0.02);

        osc.connect(gainNode);
        gainNode.connect(ctx.destination);

        osc.start(accumTime);
        osc.stop(accumTime + durations[idx]);

        accumTime += durations[idx];
      });
    } catch (e) {
      console.warn('Audio victory error:', e);
    }
  },

  // Play Game Over theme
  playGameOver(volume: number = 50) {
    try {
      const ctx = getAudioContext();
      const now = ctx.currentTime;
      const notes = [392.00, 349.23, 311.13, 246.94, 196.00]; // G4, F4, Eb4, B3, G3 (melancholic progression)
      const durations = [0.25, 0.25, 0.25, 0.35, 0.8];
      let accumTime = now;

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, accumTime);

        gainNode.gain.setValueAtTime(getGainValue(volume) * 1.2, accumTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, accumTime + durations[idx] - 0.02);

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(600, accumTime);

        osc.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(ctx.destination);

        osc.start(accumTime);
        osc.stop(accumTime + durations[idx]);

        accumTime += durations[idx];
      });
    } catch (e) {
      console.warn('Audio game over error:', e);
    }
  },

  // Start a soothing background retro rhythm loop (8-bit style purple-gold ambient)
  startBgm(volume: number = 50, enabled: boolean = true) {
    this.stopBgm();
    if (!enabled || volume === 0) return;

    try {
      const ctx = getAudioContext();
      let beat = 0;
      // Soft pentatonic loop: C minor / Eb Major fantasy ambient chord progression
      // Am - F - C - G but styled with soft synth bass & arpeggios
      const bassProgression = [110.00, 110.00, 87.31, 87.31, 130.81, 130.81, 98.00, 98.00]; // A1, F1, C2, G1
      const leadProgression = [
        [220.00, 261.63, 329.63, 440.00], // A Minor chord notes
        [174.61, 220.00, 261.63, 349.23], // F Major chord notes
        [261.63, 329.63, 392.00, 523.25], // C Major chord notes
        [196.00, 246.94, 293.66, 392.00]  // G Major chord notes
      ];

      const playBgmBeat = () => {
        const now = ctx.currentTime;
        const currentChordIndex = Math.floor(beat / 4) % 4;
        const noteInChord = beat % 4;

        // 1. Play Soft Triangle Bass Note on beat 0 & 2 of chord
        if (noteInChord === 0 || noteInChord === 2) {
          const bassOsc = ctx.createOscillator();
          const bassGain = ctx.createGain();
          bassOsc.type = 'triangle';
          bassOsc.frequency.setValueAtTime(bassProgression[Math.floor(beat / 2) % 8], now);
          bassGain.gain.setValueAtTime(getGainValue(volume) * 0.4, now);
          bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
          
          bassOsc.connect(bassGain);
          bassGain.connect(ctx.destination);
          bassOsc.start(now);
          bassOsc.stop(now + 0.85);
        }

        // 2. Play Arpeggiated Lead Note
        const leadOsc = ctx.createOscillator();
        const leadGain = ctx.createGain();
        leadOsc.type = 'sine';
        
        // Pick note from current chord
        const noteFreq = leadProgression[currentChordIndex][noteInChord];
        leadOsc.frequency.setValueAtTime(noteFreq, now);

        leadGain.gain.setValueAtTime(getGainValue(volume) * 0.25, now);
        leadGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

        leadOsc.connect(leadGain);
        leadGain.connect(ctx.destination);
        leadOsc.start(now);
        leadOsc.stop(now + 0.4);

        // 3. Ambient noise hi-hat on beat 1 & 3
        if (noteInChord === 1 || noteInChord === 3) {
          const hatOsc = ctx.createOscillator();
          const hatGain = ctx.createGain();
          hatOsc.type = 'triangle';
          hatOsc.frequency.setValueAtTime(8000, now);
          
          const hatFilter = ctx.createBiquadFilter();
          hatFilter.type = 'highpass';
          hatFilter.frequency.setValueAtTime(7000, now);

          hatGain.gain.setValueAtTime(getGainValue(volume) * 0.08, now);
          hatGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

          hatOsc.connect(hatFilter);
          hatFilter.connect(hatGain);
          hatGain.connect(ctx.destination);
          hatOsc.start(now);
          hatOsc.stop(now + 0.06);
        }

        beat++;
      };

      // Play immediately
      playBgmBeat();

      // Rhythm speed: 120BPM -> 0.5s per beat
      bgmInterval = window.setInterval(playBgmBeat, 500);
    } catch (e) {
      console.warn('Audio BGM start error:', e);
    }
  },

  stopBgm() {
    if (bgmInterval !== null) {
      clearInterval(bgmInterval);
      bgmInterval = null;
    }
  }
};
