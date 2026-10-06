import { Point, SoundSignal, SoundType } from '../types/game';
import { PZFieldOfView } from './fov';

export class SoundSystem {
  private static activeSounds: SoundSignal[] = [];
  private static listeners: ((signal: SoundSignal) => void)[] = [];

  public static addListener(listener: (signal: SoundSignal) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  public static emit(signal: Omit<SoundSignal, 'id' | 'timestamp' | 'durationMs'> & { durationMs?: number }): SoundSignal {
    const fullSignal: SoundSignal = {
      ...signal,
      id: `snd_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      timestamp: Date.now(),
      durationMs: signal.durationMs ?? 1200,
    };
    this.activeSounds.push(fullSignal);

    for (const listener of this.listeners) {
      try {
        listener(fullSignal);
      } catch (e) {
        console.error('Error in sound listener', e);
      }
    }
    return fullSignal;
  }

  public static getActiveSounds(): SoundSignal[] {
    const now = Date.now();
    this.activeSounds = this.activeSounds.filter(
      (s) => now - s.timestamp < s.durationMs
    );
    return this.activeSounds;
  }

  /**
   * Calculate received volume at a listener position based on distance and wall dampening
   * Formula: ReceivedVolume = SourceNoise * (1 - Distance / MaxRadius) * WallDampening
   */
  public static calculateReceivedVolume(
    sound: SoundSignal,
    listenerPos: Point,
    getWallDampeningBetween: (p1: Point, p2: Point) => number
  ): number {
    const distance = Math.hypot(listenerPos.x - sound.x, listenerPos.y - sound.y);
    if (distance >= sound.loudness) return 0;

    const baseAtten = 1 - distance / sound.loudness;
    const wallDampening = getWallDampeningBetween(
      { x: sound.x, y: sound.y },
      listenerPos
    );

    return sound.loudness * baseAtten * wallDampening;
  }

  /**
   * Query sounds heard by a zombie or listener at (x, y)
   */
  public static getSoundsHeardBy(
    x: number,
    y: number,
    hearingFactor = 1.0,
    getWallDampening?: (p1: Point, p2: Point) => number
  ): SoundSignal | null {
    const active = this.getActiveSounds();
    const listenerPos = { x, y };

    // Find the loudest audible sound
    let loudestSound: SoundSignal | null = null;
    let maxReceived = 0;

    for (const sound of active) {
      const distance = Math.hypot(x - sound.x, y - sound.y);
      const effectiveRadius = sound.loudness * hearingFactor;

      if (distance <= effectiveRadius) {
        let dampening = 1.0;
        if (getWallDampening) {
          dampening = getWallDampening({ x: sound.x, y: sound.y }, listenerPos);
        }
        const received = sound.loudness * (1 - distance / effectiveRadius) * dampening;
        if (received > 0.8 && received > maxReceived) {
          maxReceived = received;
          loudestSound = sound;
        }
      }
    }

    return loudestSound;
  }

  public static clear(): void {
    this.activeSounds = [];
  }
}
