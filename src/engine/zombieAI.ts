import { Point, SoundSignal, Zombie, ZombieState } from '../types/game';
import { AudioEngine } from './audioSynthesizer';
import { PZFieldOfView } from './fov';
import { SoundSystem } from './soundSystem';
import { WorldMap } from './world';

const OUTFIT_COLORS = [
  '#4a5568', // grey work shirt
  '#2b6cb0', // blue denim
  '#c53030', // bloody red flannel
  '#2f855a', // green jacket
  '#744210', // brown leather
  '#4c1d95', // purple hoodie
];

const SKIN_TONES = [
  '#718096', // pale necrotic grey
  '#68d391', // greenish rot
  '#cbd5e0', // pale dead
  '#4a5568', // ashen
];

let nextZombieId = 1;

export function createZombie(x: number, y: number, isCrawler: boolean = false): Zombie {
  const variant = Math.floor(Math.random() * OUTFIT_COLORS.length);
  return {
    id: `zombie_${nextZombieId++}`,
    x,
    y,
    angle: Math.random() * Math.PI * 2,
    state: ZombieState.IDLE,
    targetPos: null,
    memoryTimer: 0,
    health: isCrawler ? 40 : 80 + Math.random() * 40,
    maxHealth: isCrawler ? 40 : 120,
    speed: isCrawler ? 0.015 : 0.035 + Math.random() * 0.018, // PZ shambler speed
    attackCooldown: 0,
    variant,
    shirtColor: OUTFIT_COLORS[variant],
    skinTone: SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)],
    isCrawler,
    hitStunTimer: 0,
  };
}

export class ZombieManager {
  public zombies: Zombie[] = [];
  private fov: PZFieldOfView = new PZFieldOfView();
  private lastGroanTime = 0;

  constructor() {
    this.fov.viewDistance = 11; // Zombie forward vision
    this.fov.fovAngle = Math.PI * 0.65; // ~120 degrees cone
    this.fov.rearPerceptionRadius = 1.2;
  }

  public populateInitialHorde(world: WorldMap, count: number = 35): void {
    this.zombies = [];
    const validSpawns: Point[] = [];

    // Find outdoor walkable tiles not too close to spawn (spawn at x=12, y=14)
    for (let y = 3; y < world.height - 3; y++) {
      for (let x = 3; x < world.width - 3; x++) {
        const tile = world.getTile(x, y);
        if (tile && tile.walkable && (tile.type === 'ROAD' || tile.type === 'GRASS' || tile.type === 'CONCRETE')) {
          const distToPlayerSpawn = Math.hypot(x - 12, y - 14);
          if (distToPlayerSpawn > 7) {
            validSpawns.push({ x: x + 0.5, y: y + 0.5 });
          }
        }
      }
    }

    // Shuffle and pick
    for (let i = validSpawns.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [validSpawns[i], validSpawns[j]] = [validSpawns[j], validSpawns[i]];
    }

    const actualCount = Math.min(count, validSpawns.length);
    for (let i = 0; i < actualCount; i++) {
      const isCrawler = Math.random() < 0.12;
      this.zombies.push(createZombie(validSpawns[i].x, validSpawns[i].y, isCrawler));
    }
  }

  public spawnZombiesAround(x: number, y: number, count: number, world: WorldMap): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 6 + Math.random() * 8;
      const gx = Math.floor(x + Math.cos(angle) * dist);
      const gy = Math.floor(y + Math.sin(angle) * dist);

      if (world.isWalkable(gx, gy)) {
        this.zombies.push(createZombie(gx + 0.5, gy + 0.5, Math.random() < 0.15));
      }
    }
  }

  public update(
    dt: number,
    playerPos: Point,
    playerSneaking: boolean,
    world: WorldMap,
    onPlayerBitten: (isBite: boolean) => void
  ): void {
    const now = Date.now();
    let alertSoundTriggeredThisFrame = false;

    for (let i = 0; i < this.zombies.length; i++) {
      const z = this.zombies[i];
      if (z.state === ZombieState.DEAD) continue;

      if (z.hitStunTimer > 0) {
        z.hitStunTimer -= dt;
        continue;
      }

      if (z.attackCooldown > 0) {
        z.attackCooldown -= dt;
      }

      const distToPlayer = Math.hypot(playerPos.x - z.x, playerPos.y - z.y);

      // Line of sight check to player
      const canSeePlayer = this.fov.isVisible(
        { x: z.x, y: z.y },
        z.angle,
        playerPos,
        (p1, p2) => PZFieldOfView.isLineBlocked(p1, p2, (gx, gy) => world.isObstacle(gx, gy)),
        playerSneaking ? 6.5 : 11.0
      );

      // 1. Sight priority: Spotted player!
      if (canSeePlayer) {
        if (z.state !== ZombieState.CHASING && !alertSoundTriggeredThisFrame && now - this.lastGroanTime > 3000) {
          AudioEngine.playZombieGroan(true);
          this.lastGroanTime = now;
          alertSoundTriggeredThisFrame = true;
        }

        z.state = ZombieState.CHASING;
        z.targetPos = { x: playerPos.x, y: playerPos.y };
        z.memoryTimer = 10.0; // 10s chase memory
        z.angle = Math.atan2(playerPos.y - z.y, playerPos.x - z.x);
      } else {
        // 2. Hearing check: Has sound been heard?
        const heardSound = SoundSystem.getSoundsHeardBy(
          z.x,
          z.y,
          1.0,
          (p1, p2) => world.getWallDampeningBetween(p1, p2)
        );

        if (heardSound && z.state !== ZombieState.CHASING) {
          z.state = ZombieState.INVESTIGATING;
          z.targetPos = { x: heardSound.x, y: heardSound.y };
          z.memoryTimer = 6.0;
          z.angle = Math.atan2(heardSound.y - z.y, heardSound.x - z.x);
        }
      }

      // 3. Attack Player Check
      if (distToPlayer <= 0.85 && z.attackCooldown <= 0) {
        z.state = ZombieState.ATTACKING;
        z.attackCooldown = 1.3;
        const isBite = Math.random() < 0.45; // 45% bite chance
        onPlayerBitten(isBite);
      }

      // 4. Movement Logic according to State
      let moveDir: Point | null = null;

      if (z.state === ZombieState.CHASING || z.state === ZombieState.INVESTIGATING) {
        z.memoryTimer -= dt;
        if (z.memoryTimer <= 0) {
          z.state = ZombieState.WANDER;
          z.targetPos = null;
        } else if (z.targetPos) {
          const dx = z.targetPos.x - z.x;
          const dy = z.targetPos.y - z.y;
          const targetDist = Math.hypot(dx, dy);

          if (targetDist > 0.4) {
            moveDir = { x: dx / targetDist, y: dy / targetDist };
            z.angle = Math.atan2(dy, dx);
          } else if (z.state === ZombieState.INVESTIGATING) {
            // Reached noise location and found nothing
            z.state = ZombieState.WANDER;
            z.targetPos = null;
          }
        }
      } else if (z.state === ZombieState.WANDER) {
        // Random wandering
        if (!z.targetPos || Math.random() < 0.01) {
          const randAngle = Math.random() * Math.PI * 2;
          z.targetPos = {
            x: z.x + Math.cos(randAngle) * 3,
            y: z.y + Math.sin(randAngle) * 3,
          };
          z.angle = randAngle;
        }

        const dx = z.targetPos.x - z.x;
        const dy = z.targetPos.y - z.y;
        const wanderDist = Math.hypot(dx, dy);
        if (wanderDist > 0.3) {
          moveDir = { x: dx / wanderDist, y: dy / wanderDist };
        } else {
          z.state = ZombieState.IDLE;
          z.targetPos = null;
        }
      } else if (z.state === ZombieState.IDLE) {
        if (Math.random() < 0.02) {
          z.angle += (Math.random() - 0.5) * 1.5;
        }
        if (Math.random() < 0.005) {
          z.state = ZombieState.WANDER;
        }
      }

      // 5. Apply Movement with collision detection & separation
      if (moveDir) {
        const stepSpeed = z.speed * (z.state === ZombieState.CHASING ? 1.0 : 0.6);
        const nextX = z.x + moveDir.x * stepSpeed * (dt * 60);
        const nextY = z.y + moveDir.y * stepSpeed * (dt * 60);

        const targetTileX = Math.floor(nextX);
        const targetTileY = Math.floor(nextY);
        const targetTile = world.getTile(targetTileX, targetTileY);

        if (targetTile && targetTile.walkable) {
          z.x = nextX;
          z.y = nextY;
        } else if (targetTile && (targetTile.type === 'DOOR' || targetTile.type === 'WINDOW') && z.state === ZombieState.CHASING) {
          // Zombie bangs on closed door or window!
          if (Math.random() < 0.04) {
            SoundSystem.emit({
              x: targetTileX + 0.5,
              y: targetTileY + 0.5,
              loudness: 8.0,
              type: 'DOOR_BANG',
            });
            AudioEngine.playMeleeHit(false);

            if (targetTile.doorHealth) {
              targetTile.doorHealth -= 15;
              if (targetTile.doorHealth <= 0) {
                targetTile.doorState = 'BROKEN';
                targetTile.walkable = true;
                targetTile.blocksSight = false;
                SoundSystem.emit({
                  x: targetTileX + 0.5,
                  y: targetTileY + 0.5,
                  loudness: 14.0,
                  type: 'SHATTER',
                });
                AudioEngine.playShatter();
              }
            }
          }
        } else {
          // Slide along wall
          if (world.isWalkable(Math.floor(nextX), Math.floor(z.y))) {
            z.x = nextX;
          } else if (world.isWalkable(Math.floor(z.x), Math.floor(nextY))) {
            z.y = nextY;
          }
        }
      }

      // 6. Horde Separation (Boids flocking repulsion against other zombies)
      for (let j = i + 1; j < this.zombies.length; j++) {
        const other = this.zombies[j];
        if (other.state === ZombieState.DEAD) continue;
        const zdx = z.x - other.x;
        const zdy = z.y - other.y;
        const zdist = Math.hypot(zdx, zdy);
        if (zdist < 0.55 && zdist > 0.001) {
          const push = (0.55 - zdist) * 0.15;
          const pushX = (zdx / zdist) * push;
          const pushY = (zdy / zdist) * push;
          z.x += pushX;
          z.y += pushY;
          other.x -= pushX;
          other.y -= pushY;
        }
      }
    }
  }

  /**
   * Hit zombie with melee or firearm
   */
  public damageZombie(
    zombieId: string,
    damage: number,
    knockback: Point,
    isFirearm: boolean = false
  ): { killed: boolean; zombie: Zombie | null } {
    const z = this.zombies.find((z) => z.id === zombieId);
    if (!z || z.state === ZombieState.DEAD) return { killed: false, zombie: null };

    z.health -= damage;
    z.hitStunTimer = 0.35;
    z.x += knockback.x;
    z.y += knockback.y;

    if (z.health <= 0) {
      z.state = ZombieState.DEAD;
      AudioEngine.playMeleeHit(true);
      return { killed: true, zombie: z };
    } else {
      z.state = ZombieState.CHASING; // instantly aggro on attacker
      AudioEngine.playMeleeHit(false);
      return { killed: false, zombie: z };
    }
  }
}
