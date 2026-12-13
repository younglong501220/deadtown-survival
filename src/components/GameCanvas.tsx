import { mountVirtualPad } from '../virtualPad';
import React, { useEffect, useRef, useState } from 'react';
import { createItem } from '../data/items';
import { AudioEngine } from '../engine/audioSynthesizer';
import { PZFieldOfView } from '../engine/fov';
import {
  dist,
  get8Direction,
  gridToScreen,
  screenToGrid,
  screenToGridFloat,
  TILE_DEPTH_HEIGHT,
  TILE_HEIGHT,
  TILE_WIDTH,
} from '../engine/isometric';
import { SoundSystem } from '../engine/soundSystem';
import { VitalsSystem } from '../engine/vitalsSystem';
import { MAP_HEIGHT, MAP_WIDTH, WorldMap } from '../engine/world';
import { ZombieManager } from '../engine/zombieAI';
import { Item, LootContainer, PlayerCharacter, SoundSignal, Zombie, ZombieState } from '../types/game';

interface GameCanvasProps {
  player: PlayerCharacter;
  setPlayer: React.Dispatch<React.SetStateAction<PlayerCharacter>>;
  world: WorldMap;
  zombieManager: ZombieManager;
  onSelectContainer: (container: LootContainer | null) => void;
  onPlayerLog: (msg: string) => void;
  showFovDebug: boolean;
  showSoundRings: boolean;
  timeOfDayHours: number; // 0 to 24 (e.g. 14.5 is 2:30 PM, 22 is 10:00 PM)
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  player,
  setPlayer,
  world,
  zombieManager,
  onSelectContainer,
  onPlayerLog,
  showFovDebug,
  showSoundRings,
  timeOfDayHours,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Mouse & Camera state
  const mouseScreenRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const mouseWorldRef = useRef<{ gx: number; gy: number }>({ gx: 12, gy: 14 });
  const cameraRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const keysDownRef = useRef<Record<string, boolean>>({});

  // Explored tiles set for persistent Fog of War memory
  const exploredTilesRef = useRef<Set<number>>(new Set());
  const activeFovSetRef = useRef<Set<number>>(new Set());

  // FOV engine instance
  const fovRef = useRef<PZFieldOfView>(new PZFieldOfView());

  // Handle Resize
  useEffect(() => {
    const handleResize = () => {
      if (!canvasRef.current || !containerRef.current) return;
      canvasRef.current.width = containerRef.current.clientWidth;
      canvasRef.current.height = containerRef.current.clientHeight;
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Keyboard input listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      keysDownRef.current[e.key.toLowerCase()] = true;
      if (e.key === 'Shift') {
        setPlayer((prev) => ({ ...prev, running: true, sneaking: false }));
      }
      if (e.key === 'c' || e.key === 'C') {
        setPlayer((prev) => ({ ...prev, sneaking: !prev.sneaking, running: false }));
      }
      if (e.key === 'q' || e.key === 'Q') {
        // Shout to lure zombies!
        AudioEngine.playZombieGroan(false);
        SoundSystem.emit({
          x: player.x,
          y: player.y,
          loudness: 28.0,
          type: 'SHOUT',
        });
        onPlayerLog('「嗨！過來啊！我在這裡！」（大聲呼喊吸引了周圍所有殭屍！）');
      }
      if (e.key === 'e' || e.key === 'E') {
        // Interact with door or container in front
        handleInteractInFront();
      }
      if (e.key === 'r' || e.key === 'R') {
        // Reload weapon
        handleReloadWeapon();
      }
      if (e.key === ' ') {
        // Spacebar push / stomp
        handleMeleePush();
      }
      if (e.key === 'TouchAttack' && !player.isDead) {
        // 手機攻擊鍵：自動轉向最近的殭屍再攻擊
        const w = player.equippedPrimary;
        const reach = w?.isRanged ? w.range || 7 : (w?.range || 1.1) + 1;
        let best: { x: number; y: number } | null = null;
        let bestD = reach;
        for (const z of zombieManager.zombies) {
          if (z.state === ZombieState.DEAD) continue;
          const d = Math.hypot(z.x - player.x, z.y - player.y);
          if (d <= bestD) { bestD = d; best = z; }
        }
        if (best) player.angle = Math.atan2(best.y - player.y, best.x - player.x);
        AudioEngine.init();
        handlePerformAttack();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysDownRef.current[e.key.toLowerCase()] = false;
      if (e.key === 'Shift') {
        setPlayer((prev) => ({ ...prev, running: false }));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [player, world]);

  // Handle mouse aim and movement
  const onMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    mouseScreenRef.current = { x: mx, y: my };

    // Convert mouse screen pos to world grid pos
    const worldScreenX = mx - canvasRef.current.width / 2 + cameraRef.current.x;
    const worldScreenY = my - canvasRef.current.height / 2 + cameraRef.current.y;
    const gridPos = screenToGridFloat(worldScreenX, worldScreenY);
    mouseWorldRef.current = { gx: gridPos.gx, gy: gridPos.gy };

    // If player is aiming or moving, update facing angle to mouse
    if (player.aiming) {
      const angle = Math.atan2(gridPos.gy - player.y, gridPos.gx - player.x);
      setPlayer((prev) => ({ ...prev, angle }));
    }
  };

  const onMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    AudioEngine.init();
    if (player.isDead) return;

    if (e.button === 2) {
      // Right Click: Enter Combat Aim Stance
      e.preventDefault();
      setPlayer((prev) => ({ ...prev, aiming: true }));
      return;
    }

    if (e.button === 0) {
      // Left click
      if (player.aiming) {
        // Attack with weapon
        handlePerformAttack();
      } else {
        // Click to interact with container or door
        const clickedTileX = Math.floor(mouseWorldRef.current.gx);
        const clickedTileY = Math.floor(mouseWorldRef.current.gy);
        const tileDist = Math.hypot(clickedTileX + 0.5 - player.x, clickedTileY + 0.5 - player.y);

        if (tileDist <= 2.2) {
          const tile = world.getTile(clickedTileX, clickedTileY);
          if (tile?.container) {
            onSelectContainer(tile.container);
            onPlayerLog(`正在搜刮: ${tile.container.name}`);
          } else {
            const res = world.interactWithTile(clickedTileX, clickedTileY, player.inventory);
            onPlayerLog(res.message);
          }
        }
      }
    }
  };

  const onMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (e.button === 2) {
      setPlayer((prev) => ({ ...prev, aiming: false }));
    }
  };

  const onContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
  };

  // Interact in front
  const handleInteractInFront = () => {
    const fx = Math.floor(player.x + Math.cos(player.angle) * 1.1);
    const fy = Math.floor(player.y + Math.sin(player.angle) * 1.1);
    const tile = world.getTile(fx, fy);
    if (!tile) return;

    if (tile.container) {
      onSelectContainer(tile.container);
      onPlayerLog(`打開了: ${tile.container.name}`);
    } else {
      const res = world.interactWithTile(fx, fy, player.inventory);
      onPlayerLog(res.message);
    }
  };

  // Reload firearm
  const handleReloadWeapon = () => {
    const weapon = player.equippedPrimary;
    if (!weapon || !weapon.isRanged || !weapon.ammoType) {
      onPlayerLog('手中未裝備需要填裝子彈的槍械。');
      return;
    }
    const needed = (weapon.maxAmmo || 6) - (weapon.currentAmmo || 0);
    if (needed <= 0) {
      onPlayerLog('彈匣已滿！');
      return;
    }

    const ammoBoxIdx = player.inventory.findIndex((i) => i.id === weapon.ammoType);
    if (ammoBoxIdx === -1) {
      onPlayerLog(`背包中缺少 ${weapon.ammoType === 'shotgun_shells' ? '12號霰彈' : '9mm子彈'}！`);
      return;
    }

    weapon.currentAmmo = (weapon.currentAmmo || 0) + 1;
    onPlayerLog(`裝填子彈 (${weapon.currentAmmo}/${weapon.maxAmmo})`);
    AudioEngine.playMeleeSwing();
  };

  // Melee push / Stomp (Spacebar)
  const handleMeleePush = () => {
    AudioEngine.playMeleeSwing();
    setPlayer((prev) => ({ ...prev, attackAnimationTimer: 0.25 }));

    SoundSystem.emit({
      x: player.x,
      y: player.y,
      loudness: 3.5,
      type: 'MELEE_HIT',
    });

    for (const z of zombieManager.zombies) {
      if (z.state === ZombieState.DEAD) continue;
      const d = Math.hypot(z.x - player.x, z.y - player.y);
      if (d <= 1.5) {
        const angleToZ = Math.atan2(z.y - player.y, z.x - player.x);
        let angleDiff = Math.abs(player.angle - angleToZ);
        while (angleDiff > Math.PI) angleDiff = Math.PI * 2 - angleDiff;

        if (angleDiff < Math.PI * 0.45) {
          const knockback = {
            x: Math.cos(angleToZ) * 0.8,
            y: Math.sin(angleToZ) * 0.8,
          };
          const res = zombieManager.damageZombie(z.id, 20, knockback);
          if (res.killed) {
            setPlayer((prev) => ({ ...prev, kills: prev.kills + 1 }));
            onPlayerLog('重重踩爆了喪屍頭顱！💀');
          } else {
            onPlayerLog('用力推開了喪屍！');
          }
          break;
        }
      }
    }
  };

  // Perform Attack (Primary equipped weapon or bare hands)
  const handlePerformAttack = () => {
    const weapon = player.equippedPrimary;
    const isRanged = weapon?.isRanged;

    if (isRanged) {
      if ((weapon.currentAmmo || 0) <= 0) {
        onPlayerLog('喀噠！彈藥耗盡！（按 R 鍵裝填子彈）');
        AudioEngine.playMeleeSwing();
        return;
      }

      // Fire weapon!
      weapon.currentAmmo = (weapon.currentAmmo || 0) - 1;
      const isShotgun = weapon.id === 'shotgun_js2000';
      AudioEngine.playGunshot(isShotgun);

      // Emit HUGE gunshot sound signal
      SoundSystem.emit({
        x: player.x,
        y: player.y,
        loudness: weapon.noiseRadius || 35.0,
        type: 'GUNSHOT',
        durationMs: 2500,
      });

      onPlayerLog(`開火！${weapon.name} 槍聲震撼全區！吸引了大量屍群！💥`);
      setPlayer((prev) => ({ ...prev, attackAnimationTimer: 0.35 }));

      // Damage zombies in bullet cone
      const range = weapon.range || 7.0;
      let hitCount = 0;
      const maxHits = isShotgun ? 4 : 1;

      for (const z of zombieManager.zombies) {
        if (z.state === ZombieState.DEAD) continue;
        const d = Math.hypot(z.x - player.x, z.y - player.y);
        if (d <= range) {
          const angleToZ = Math.atan2(z.y - player.y, z.x - player.x);
          let diff = Math.abs(player.angle - angleToZ);
          while (diff > Math.PI) diff = Math.PI * 2 - diff;

          const spreadCone = isShotgun ? Math.PI * 0.28 : Math.PI * 0.08;
          if (diff <= spreadCone) {
            const kb = {
              x: Math.cos(angleToZ) * (isShotgun ? 1.4 : 0.6),
              y: Math.sin(angleToZ) * (isShotgun ? 1.4 : 0.6),
            };
            const dmg = (weapon.damage || 60) * (1 - (d / range) * 0.3);
            const res = zombieManager.damageZombie(z.id, dmg, kb, true);

            if (res.killed) {
              setPlayer((prev) => ({ ...prev, kills: prev.kills + 1 }));
              onPlayerLog(`鉛彈貫穿頭部！擊斃了喪屍！💀`);
            }
            hitCount++;
            if (hitCount >= maxHits) break;
          }
        }
      }
    } else {
      // Melee attack
      const meleeDamage = weapon?.damage || 18;
      const meleeRange = weapon?.range || 1.1;
      const noiseRadius = weapon?.noiseRadius || 3.0;

      AudioEngine.playMeleeSwing();
      setPlayer((prev) => ({ ...prev, attackAnimationTimer: 0.25 }));

      SoundSystem.emit({
        x: player.x,
        y: player.y,
        loudness: noiseRadius,
        type: 'MELEE_SWING',
      });

      // Panic mechanic: Trembling hands and accuracy reduction
      const accuracyResult = VitalsSystem.calculateMeleeAccuracy(player);

      if (accuracyResult.isFumbled) {
        onPlayerLog(`⚠️ ${accuracyResult.fumbleReason || '恐慌發作！手抖攻擊揮空！'}`);
        return;
      }

      let hitAny = false;
      for (const z of zombieManager.zombies) {
        if (z.state === ZombieState.DEAD) continue;
        const d = Math.hypot(z.x - player.x, z.y - player.y);
        if (d <= meleeRange) {
          const angleToZ = Math.atan2(z.y - player.y, z.x - player.x);
          let diff = Math.abs(player.angle - angleToZ);
          while (diff > Math.PI) diff = Math.PI * 2 - diff;

          if (diff <= Math.PI * 0.35) {
            hitAny = true;
            // Fatigue & Panic damage penalties
            let dmgMult = accuracyResult.damageMultiplier;
            if (player.vitals.fatigue > 60) dmgMult *= 0.6;

            const finalDamage = meleeDamage * dmgMult;
            const kb = {
              x: Math.cos(angleToZ) * 0.6,
              y: Math.sin(angleToZ) * 0.6,
            };

            const res = zombieManager.damageZombie(z.id, finalDamage, kb);
            if (res.killed) {
              setPlayer((prev) => ({ ...prev, kills: prev.kills + 1 }));
              onPlayerLog(`以 ${weapon?.name || '徒手打擊'} 擊碎了喪屍頭骨！💀`);
            } else {
              if (player.vitals.panic > 25) {
                onPlayerLog(`擊中了喪屍！造成 ${Math.round(finalDamage)} 點傷害 (恐慌手抖命中率: ${accuracyResult.accuracy}%)`);
              } else {
                onPlayerLog(`擊中了喪屍！造成 ${Math.round(finalDamage)} 點傷害。`);
              }
            }

            // Weapon condition wear
            if (weapon) {
              weapon.condition = Math.max(0, weapon.condition - 2);
              if (weapon.condition === 0) {
                onPlayerLog(`⚠️ ${weapon.name} 耐久度歸零，徹底損毀損壞！`);
              }
            }
            break;
          }
        }
      }
    }
  };

  // Main Animation & Physics Loop
  useEffect(() => {
    let animId: number;
    let lastTime = performance.now();
    let stepFootstepTimer = 0;

    const gameLoop = (currentTime: number) => {
      const dt = Math.min(0.1, (currentTime - lastTime) / 1000);
      lastTime = currentTime;

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');

      if (canvas && ctx) {
        // --- 1. PLAYER MOVEMENT & PHYSICS ---
        if (!player.isDead) {
          let moveX = 0;
          let moveY = 0;
          let isMoving = false;
          const k = keysDownRef.current;

          if (k['w'] || k['arrowup']) { moveX -= 1; moveY -= 1; }
          if (k['s'] || k['arrowdown']) { moveX += 1; moveY += 1; }
          if (k['a'] || k['arrowleft']) { moveX -= 1; moveY += 1; }
          if (k['d'] || k['arrowright']) { moveX += 1; moveY += 1; }

          if (moveX !== 0 || moveY !== 0) {
            isMoving = true;
            const len = Math.hypot(moveX, moveY);
            moveX /= len;
            moveY /= len;

            // Speed calculation using GDD formulas
            const speedMult = VitalsSystem.calculateSpeedMultiplier(player);
            const baseSpeed = player.running ? 0.095 : player.sneaking ? 0.035 : 0.06;
            const effectiveSpeed = baseSpeed * speedMult * (dt * 60);

            const nextX = player.x + moveX * effectiveSpeed;
            const nextY = player.y + moveY * effectiveSpeed;

            // Wall collision checks
            if (world.isWalkable(Math.floor(nextX), Math.floor(player.y))) {
              player.x = Math.max(1, Math.min(MAP_WIDTH - 2, nextX));
            }
            if (world.isWalkable(Math.floor(player.x), Math.floor(nextY))) {
              player.y = Math.max(1, Math.min(MAP_HEIGHT - 2, nextY));
            }

            if (!player.aiming) {
              player.angle = Math.atan2(moveY, moveX);
            }

            // Footsteps sound emission & audio
            stepFootstepTimer += dt;
            const stepInterval = player.running ? 0.28 : player.sneaking ? 0.6 : 0.42;
            if (stepFootstepTimer >= stepInterval) {
              stepFootstepTimer = 0;
              AudioEngine.playFootstep(player.sneaking, player.running);
              const footstepLoudness = player.running ? 14.0 : player.sneaking ? 2.0 : 6.0;
              SoundSystem.emit({
                x: player.x,
                y: player.y,
                loudness: footstepLoudness,
                type: player.running ? 'RUN_STEP' : player.sneaking ? 'SNEAK' : 'FOOTSTEP',
                durationMs: 700,
              });
            }
          }

          // Count nearby zombies for panic / heartbeat
          let nearbyZombies = 0;
          let closestZDist = 999;
          let hasChasingZombies = false;
          for (const z of zombieManager.zombies) {
            if (z.state === ZombieState.DEAD) continue;
            const d = Math.hypot(z.x - player.x, z.y - player.y);
            if (d < VitalsSystem.PANIC_DETECTION_RADIUS) {
              nearbyZombies++;
              if (z.state === ZombieState.CHASING || z.state === ZombieState.ATTACKING) {
                hasChasingZombies = true;
              }
            }
            if (d < closestZDist) closestZDist = d;
          }

          // Heartbeat sound effects when threatened
          if (closestZDist < 5.0 || player.vitals.panic > 25) {
            AudioEngine.playHeartbeat(player.vitals.panic + (5.0 - Math.min(5.0, closestZDist)) * 12);
          }

          // Update Vitals (Hunger, Thirst with Metabolism rate, Fatigue, Bleeding, Panic)
          VitalsSystem.update(player, dt, nearbyZombies, closestZDist, isMoving, hasChasingZombies);
          player.survivedSeconds += dt;

          if (player.attackAnimationTimer > 0) {
            player.attackAnimationTimer -= dt;
          }
        }

        // --- 2. ZOMBIE MANAGER UPDATE ---
        zombieManager.update(dt, { x: player.x, y: player.y }, player.sneaking, world, (isBite) => {
          const res = VitalsSystem.inflictAttack(player, isBite);
          onPlayerLog(`🚨 受到喪屍襲擊！【${res.partName}】遭受了【${res.wound === 'BITE' ? '致命撕咬 (BITE)' : '深度抓傷 (SCRATCH)'}】！大量失血！`);
        });

        // --- 3. CAMERA FOLLOW ---
        const playerScreen = gridToScreen(player.x, player.y);
        cameraRef.current.x += (playerScreen.screenX - cameraRef.current.x) * 0.12;
        cameraRef.current.y += (playerScreen.screenY - cameraRef.current.y) * 0.12;

        const camX = cameraRef.current.x;
        const camY = cameraRef.current.y;
        const halfW = canvas.width / 2;
        const halfH = canvas.height / 2;

        // --- 4. COMPUTE FOV & VISIBILITY ---
        const fov = fovRef.current;
        // View distance decreases when exhausted
        let effectiveViewDist = 13.5;
        if (player.vitals.fatigue > 70) effectiveViewDist *= 0.75;

        // Panic progressively narrows FOV angle from ~99 degrees down to ~40 degrees tunnel vision!
        const effectiveFovAngle = VitalsSystem.calculateFovAngle(player.vitals.panic);

        const activeFovSet = new Set<number>();
        activeFovSetRef.current = activeFovSet;

        const maxR = Math.ceil(effectiveViewDist) + 1;
        const pTileX = Math.floor(player.x);
        const pTileY = Math.floor(player.y);

        for (let gy = Math.max(0, pTileY - maxR); gy <= Math.min(MAP_HEIGHT - 1, pTileY + maxR); gy++) {
          for (let gx = Math.max(0, pTileX - maxR); gx <= Math.min(MAP_WIDTH - 1, pTileX + maxR); gx++) {
            const tileIdx = gy * MAP_WIDTH + gx;
            const isVisible = fov.isVisible(
              { x: player.x, y: player.y },
              player.angle,
              { x: gx + 0.5, y: gy + 0.5 },
              (p1, p2) => PZFieldOfView.isLineBlocked(p1, p2, (tx, ty) => world.isObstacle(tx, ty)),
              effectiveViewDist,
              effectiveFovAngle
            );
            if (isVisible) {
              activeFovSet.add(tileIdx);
              exploredTilesRef.current.add(tileIdx);
            }
          }
        }

        // --- 5. RENDER CANVAS SCENE ---
        // Clear background
        ctx.fillStyle = '#08090a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Render Ground & Wall Tiles sorted by depth (gy + gx)
        const visibleTiles: { gx: number; gy: number }[] = [];
        for (let gy = 0; gy < MAP_HEIGHT; gy++) {
          for (let gx = 0; gx < MAP_WIDTH; gx++) {
            const pos = gridToScreen(gx, gy);
            const sx = pos.screenX - camX + halfW;
            const sy = pos.screenY - camY + halfH;
            if (sx >= -TILE_WIDTH * 2 && sx <= canvas.width + TILE_WIDTH * 2 && sy >= -TILE_HEIGHT * 4 && sy <= canvas.height + TILE_HEIGHT * 2) {
              visibleTiles.push({ gx, gy });
            }
          }
        }

        // Sort tiles from top-left to bottom-right for proper isometric layering
        visibleTiles.sort((a, b) => a.gx + a.gy - (b.gx + b.gy));

        // Render Tiles
        for (const { gx, gy } of visibleTiles) {
          const tile = world.getTile(gx, gy);
          if (!tile) continue;

          const tileIdx = gy * MAP_WIDTH + gx;
          const isInFov = activeFovSet.has(tileIdx);
          const isExplored = exploredTilesRef.current.has(tileIdx);

          if (!isExplored && !showFovDebug) {
            continue; // Completely dark unexplored area
          }

          const { screenX, screenY } = gridToScreen(gx, gy);
          const rx = screenX - camX + halfW;
          const ry = screenY - camY + halfH;

          // Render Tile
          renderIsometricTile(ctx, rx, ry, tile, isInFov, isExplored);
        }

        // --- 6. RENDER SOUND RINGS (NOISE PROPAGATION) ---
        if (showSoundRings) {
          const activeSounds = SoundSystem.getActiveSounds();
          const now = Date.now();
          for (const s of activeSounds) {
            const progress = (now - s.timestamp) / s.durationMs;
            if (progress < 1.0) {
              const currentRadius = s.loudness * progress;
              const { screenX, screenY } = gridToScreen(s.x, s.y);
              const sx = screenX - camX + halfW;
              const sy = screenY - camY + halfH;

              ctx.save();
              ctx.beginPath();
              // Transform circular sound wave into isometric ellipse
              ctx.ellipse(
                sx,
                sy,
                currentRadius * (TILE_WIDTH / 2),
                currentRadius * (TILE_HEIGHT / 2),
                0,
                0,
                Math.PI * 2
              );
              ctx.lineWidth = 2;
              const alpha = (1 - progress) * 0.7;
              if (s.type === 'GUNSHOT') {
                ctx.strokeStyle = `rgba(239, 68, 68, ${alpha})`;
              } else if (s.type === 'SHOUT') {
                ctx.strokeStyle = `rgba(245, 158, 11, ${alpha})`;
              } else {
                ctx.strokeStyle = `rgba(59, 130, 246, ${alpha})`;
              }
              ctx.stroke();
              ctx.restore();
            }
          }
        }

        // --- 7. RENDER CORPSES (DEAD ZOMBIES ON GROUND) ---
        for (const z of zombieManager.zombies) {
          if (z.state !== ZombieState.DEAD) continue;
          const zTileIdx = Math.floor(z.y) * MAP_WIDTH + Math.floor(z.x);
          const isInFov = activeFovSet.has(zTileIdx);
          const isExplored = exploredTilesRef.current.has(zTileIdx);

          if (isInFov || isExplored || showFovDebug) {
            const { screenX, screenY } = gridToScreen(z.x, z.y);
            const sx = screenX - camX + halfW;
            const sy = screenY - camY + halfH;
            renderZombieCorpse(ctx, sx, sy, z, isInFov);
          }
        }

        // --- 8. RENDER ACTIVE ZOMBIES (ONLY VISIBLE IN FOV / CLOSE REAR!) ---
        for (const z of zombieManager.zombies) {
          if (z.state === ZombieState.DEAD) continue;

          // Check if zombie is in active FOV or close proximity
          const distToP = Math.hypot(z.x - player.x, z.y - player.y);
          const isDirectlyPerceived = distToP <= fov.rearPerceptionRadius && !PZFieldOfView.isLineBlocked(
            { x: player.x, y: player.y },
            { x: z.x, y: z.y },
            (tx, ty) => world.isObstacle(tx, ty)
          );

          const isVisible = isDirectlyPerceived || fov.isVisible(
            { x: player.x, y: player.y },
            player.angle,
            { x: z.x, y: z.y },
            (tx, ty) => PZFieldOfView.isLineBlocked(tx, ty, (gx, gy) => world.isObstacle(gx, gy)),
            effectiveViewDist,
            effectiveFovAngle
          );

          // In PZ: If not visible, zombie is completely invisible (unless debug)
          if (isVisible || showFovDebug) {
            const { screenX, screenY } = gridToScreen(z.x, z.y);
            const sx = screenX - camX + halfW;
            const sy = screenY - camY + halfH;
            renderZombie(ctx, sx, sy, z, isVisible);
          }
        }

        // --- 9. RENDER PLAYER SURVIVOR ---
        const { screenX: psx, screenY: psy } = gridToScreen(player.x, player.y);
        const px = psx - camX + halfW;
        const py = psy - camY + halfH;
        renderPlayer(ctx, px, py, player);

        // --- 10. RENDER FLASHLIGHT & FOV CONE OVERLAY ---
        renderFovLightingOverlay(
          ctx,
          px,
          py,
          player,
          timeOfDayHours,
          showFovDebug
        );

        // --- 11. COMBAT AIM LASER & TARGET RETICLE ---
        if (player.aiming && !player.isDead) {
          renderAimReticle(ctx, px, py, player, mouseScreenRef.current);
        }
      }

      animId = requestAnimationFrame(gameLoop);
    };

    animId = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(animId);
  }, [player, world, zombieManager, showFovDebug, showSoundRings, timeOfDayHours]);

  // 手機虛擬搖桿：左邊移動，右邊攻擊（自動轉向最近的殭屍）、推開、互動、裝填、奔跑（按住）、潛行
  useEffect(
    () =>
      mountVirtualPad({
        buttons: [
          { label: '互動', key: 'e', code: 'KeyE', color: 'rgba(37,99,235,.6)' },
          { label: '推開', key: ' ', code: 'Space' },
          { label: '攻擊', sub: '自動瞄準', key: 'TouchAttack', code: 'TouchAttack', primary: true, color: 'rgba(185,28,28,.65)' },
          { label: '潛行', key: 'c', code: 'KeyC' },
          { label: '裝填', key: 'r', code: 'KeyR' },
          { label: '奔跑', sub: '按住', key: 'Shift', code: 'ShiftLeft' },
        ],
        // 背包、合成、傷勢等視窗打開時先收起搖桿
        visibleWhen: () => !document.querySelector('.fixed.inset-0.z-50'),
      }),
    [],
  );

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden bg-black select-none cursor-crosshair">
      <canvas
        ref={canvasRef}
        onMouseMove={onMouseMove}
        onMouseDown={onMouseDown}
        onMouseUp={onMouseUp}
        onContextMenu={onContextMenu}
        className="w-full h-full block"
      />
    </div>
  );
};

// ==========================================
// DRAWING HELPER FUNCTIONS
// ==========================================

function renderIsometricTile(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  tile: { type: string; doorState?: string; windowState?: string; barricadePlanks?: number; container?: LootContainer },
  isInFov: boolean,
  isExplored: boolean
) {
  const hw = TILE_WIDTH / 2;
  const hh = TILE_HEIGHT / 2;

  // Dim color multiplier for explored-but-not-in-vision tiles
  const dim = isInFov ? 1.0 : 0.28;

  // Draw Ground Diamond
  ctx.beginPath();
  ctx.moveTo(rx, ry - hh);
  ctx.lineTo(rx + hw, ry);
  ctx.lineTo(rx, ry + hh);
  ctx.lineTo(rx - hw, ry);
  ctx.closePath();

  let groundColor = '#2d3748';
  if (tile.type === 'GRASS') {
    groundColor = isInFov ? '#274428' : '#142015';
  } else if (tile.type === 'CONCRETE') {
    groundColor = isInFov ? '#4a5568' : '#1f242d';
  } else if (tile.type === 'ROAD') {
    groundColor = isInFov ? '#242b35' : '#111419';
  } else if (tile.type === 'WOOD_FLOOR') {
    groundColor = isInFov ? '#5c3a21' : '#27190f';
  } else if (tile.type === 'CARPET') {
    groundColor = isInFov ? '#4a2530' : '#211015';
  }

  ctx.fillStyle = groundColor;
  ctx.fill();

  ctx.strokeStyle = isInFov ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Draw Wall Extrusions (Isometric Height)
  const isWall = tile.type === 'WALL_WOOD' || tile.type === 'WALL_CONCRETE';
  if (isWall) {
    const wallHeight = 44;
    const wallColLeft = tile.type === 'WALL_WOOD' ? (isInFov ? '#6b472e' : '#2b1c12') : (isInFov ? '#64748b' : '#282e37');
    const wallColRight = tile.type === 'WALL_WOOD' ? (isInFov ? '#4e3321' : '#1c120a') : (isInFov ? '#475569' : '#1a2028');
    const wallTop = tile.type === 'WALL_WOOD' ? (isInFov ? '#8c5d3d' : '#372418') : (isInFov ? '#94a3b8' : '#3b434e');

    // Left Facet
    ctx.beginPath();
    ctx.moveTo(rx - hw, ry);
    ctx.lineTo(rx, ry + hh);
    ctx.lineTo(rx, ry + hh - wallHeight);
    ctx.lineTo(rx - hw, ry - wallHeight);
    ctx.closePath();
    ctx.fillStyle = wallColLeft;
    ctx.fill();

    // Right Facet
    ctx.beginPath();
    ctx.moveTo(rx, ry + hh);
    ctx.lineTo(rx + hw, ry);
    ctx.lineTo(rx + hw, ry - wallHeight);
    ctx.lineTo(rx, ry + hh - wallHeight);
    ctx.closePath();
    ctx.fillStyle = wallColRight;
    ctx.fill();

    // Top Facet (Diamond)
    ctx.beginPath();
    ctx.moveTo(rx, ry - hh - wallHeight);
    ctx.lineTo(rx + hw, ry - wallHeight);
    ctx.lineTo(rx, ry + hh - wallHeight);
    ctx.lineTo(rx - hw, ry - wallHeight);
    ctx.closePath();
    ctx.fillStyle = wallTop;
    ctx.fill();
    ctx.stroke();
  }

  // Draw Door
  if (tile.type === 'DOOR') {
    const isOpen = tile.doorState === 'OPEN';
    const doorH = 40;
    ctx.fillStyle = isOpen ? 'rgba(16, 185, 129, 0.4)' : (isInFov ? '#854d0e' : '#361f06');

    ctx.beginPath();
    ctx.moveTo(rx - hw * 0.7, ry);
    ctx.lineTo(rx + hw * 0.7, ry);
    ctx.lineTo(rx + hw * 0.7, ry - doorH);
    ctx.lineTo(rx - hw * 0.7, ry - doorH);
    ctx.closePath();
    ctx.fill();

    // Barricade planks on door
    if (tile.barricadePlanks && tile.barricadePlanks > 0) {
      ctx.fillStyle = '#b45309';
      for (let p = 0; p < tile.barricadePlanks; p++) {
        ctx.fillRect(rx - 14, ry - 32 + p * 8, 28, 4);
      }
    }
  }

  // Draw Window
  if (tile.type === 'WINDOW') {
    ctx.fillStyle = isInFov ? 'rgba(56, 189, 248, 0.4)' : 'rgba(14, 116, 144, 0.2)';
    ctx.fillRect(rx - 12, ry - 32, 24, 28);
    ctx.strokeStyle = '#38bdf8';
    ctx.strokeRect(rx - 12, ry - 32, 24, 28);

    if (tile.barricadePlanks && tile.barricadePlanks > 0) {
      ctx.fillStyle = '#b45309';
      for (let p = 0; p < tile.barricadePlanks; p++) {
        ctx.fillRect(rx - 14, ry - 28 + p * 6, 28, 3);
      }
    }
  }

  // Draw Container Icon / Chest
  if (tile.container) {
    ctx.fillStyle = isInFov ? '#eab308' : '#713f12';
    ctx.fillRect(rx - 8, ry - 14, 16, 12);
    ctx.fillStyle = '#000';
    ctx.fillRect(rx - 3, ry - 10, 6, 4);
  }

  // Draw Tree
  if (tile.type === 'TREE') {
    // Tree Trunk
    ctx.fillStyle = isInFov ? '#78350f' : '#321606';
    ctx.fillRect(rx - 4, ry - 20, 8, 22);

    // Leaves Foliage
    ctx.beginPath();
    ctx.arc(rx, ry - 36, 18, 0, Math.PI * 2);
    ctx.fillStyle = isInFov ? '#166534' : '#0d371d';
    ctx.fill();
  }
}

function renderZombie(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  z: Zombie,
  isVisible: boolean
) {
  ctx.save();

  // Shadow under feet
  ctx.beginPath();
  ctx.ellipse(sx, sy, 9, 5, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fill();

  const isAggro = z.state === ZombieState.CHASING || z.state === ZombieState.ATTACKING;

  // Shambling torso
  ctx.beginPath();
  ctx.arc(sx, sy - 14, 7, 0, Math.PI * 2);
  ctx.fillStyle = z.shirtColor;
  ctx.fill();

  // Head
  ctx.beginPath();
  ctx.arc(sx, sy - 24, 6, 0, Math.PI * 2);
  ctx.fillStyle = z.skinTone;
  ctx.fill();

  // Bloodied mouth / eyes
  const eyeDx = Math.cos(z.angle) * 3;
  const eyeDy = Math.sin(z.angle) * 2;
  ctx.beginPath();
  ctx.arc(sx + eyeDx, sy - 24 + eyeDy, 1.8, 0, Math.PI * 2);
  ctx.fillStyle = isAggro ? '#ef4444' : '#1e293b';
  ctx.fill();

  // Reaching arms towards target
  ctx.strokeStyle = z.skinTone;
  ctx.lineWidth = 2.5;
  const armLen = isAggro ? 12 : 7;
  const armAngle = z.angle;

  ctx.beginPath();
  ctx.moveTo(sx - 3, sy - 14);
  ctx.lineTo(sx - 3 + Math.cos(armAngle - 0.3) * armLen, sy - 14 + Math.sin(armAngle - 0.3) * armLen);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(sx + 3, sy - 14);
  ctx.lineTo(sx + 3 + Math.cos(armAngle + 0.3) * armLen, sy - 14 + Math.sin(armAngle + 0.3) * armLen);
  ctx.stroke();

  // Health bar above head when injured
  if (z.health < z.maxHealth && z.health > 0) {
    const barW = 20;
    const barH = 3;
    const pct = Math.max(0, z.health / z.maxHealth);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.fillRect(sx - barW / 2, sy - 34, barW, barH);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(sx - barW / 2, sy - 34, barW * pct, barH);
  }

  ctx.restore();
}

function renderZombieCorpse(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  z: Zombie,
  isInFov: boolean
) {
  ctx.save();
  // Blood pool decal
  ctx.beginPath();
  ctx.ellipse(sx, sy, 14, 8, 0, 0, Math.PI * 2);
  ctx.fillStyle = isInFov ? 'rgba(153, 27, 27, 0.75)' : 'rgba(69, 10, 10, 0.35)';
  ctx.fill();

  // Flattened body
  ctx.fillStyle = isInFov ? z.shirtColor : '#1f2937';
  ctx.fillRect(sx - 10, sy - 3, 20, 6);

  // Skull
  ctx.beginPath();
  ctx.arc(sx + 12, sy, 4, 0, Math.PI * 2);
  ctx.fillStyle = isInFov ? z.skinTone : '#374151';
  ctx.fill();

  ctx.restore();
}

function renderPlayer(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  p: PlayerCharacter
) {
  ctx.save();

  // Drop shadow
  ctx.beginPath();
  ctx.ellipse(px, py, 11, 6, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.fill();

  // Body posture based on status
  const isAttacking = p.attackAnimationTimer > 0;

  // Legs / Denim jeans
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(px - 4, py - 9, 3, 9);
  ctx.fillRect(px + 1, py - 9, 3, 9);

  // Jacket / Torso
  ctx.beginPath();
  ctx.arc(px, py - 16, 7.5, 0, Math.PI * 2);
  ctx.fillStyle = '#065f46'; // Forest green survival jacket
  ctx.fill();

  // Head
  ctx.beginPath();
  ctx.arc(px, py - 27, 6.5, 0, Math.PI * 2);
  ctx.fillStyle = '#fed7aa'; // Survivor skin
  ctx.fill();

  // Eyes facing direction
  const eyeX = px + Math.cos(p.angle) * 3.5;
  const eyeY = py - 27 + Math.sin(p.angle) * 2;
  ctx.beginPath();
  ctx.arc(eyeX, eyeY, 1.8, 0, Math.PI * 2);
  ctx.fillStyle = '#0f172a';
  ctx.fill();

  // Weapon in hands
  const handAngle = isAttacking ? p.angle + Math.sin(Date.now() * 0.05) * 0.8 : p.angle;
  const weapon = p.equippedPrimary;

  ctx.strokeStyle = weapon?.isRanged ? '#111827' : '#92400e';
  ctx.lineWidth = 3.5;
  const weaponLen = weapon?.isRanged ? 18 : 14;

  ctx.beginPath();
  ctx.moveTo(px, py - 16);
  ctx.lineTo(px + Math.cos(handAngle) * weaponLen, py - 16 + Math.sin(handAngle) * weaponLen);
  ctx.stroke();

  // Muzzle flash when firing attack
  if (isAttacking && weapon?.isRanged) {
    ctx.beginPath();
    ctx.arc(
      px + Math.cos(handAngle) * (weaponLen + 5),
      py - 16 + Math.sin(handAngle) * (weaponLen + 5),
      7,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = '#fbbf24';
    ctx.fill();
  }

  ctx.restore();
}

function renderFovLightingOverlay(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  p: PlayerCharacter,
  timeOfDayHours: number,
  showDebug: boolean
) {
  if (showDebug) return;

  ctx.save();
  // Flashlight cone in front of player (narrows dynamically with panic)
  const effectiveFovAngle = VitalsSystem.calculateFovAngle(p.vitals.panic);
  const coneRadius = 240;
  const fovSpread = effectiveFovAngle / 2;

  const grad = ctx.createRadialGradient(px, py, 15, px, py, coneRadius);
  grad.addColorStop(0, 'rgba(254, 240, 138, 0.24)');
  grad.addColorStop(0.5, 'rgba(254, 240, 138, 0.12)');
  grad.addColorStop(1, 'rgba(254, 240, 138, 0)');

  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.arc(px, py, coneRadius, p.angle - fovSpread, p.angle + fovSpread);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Panic Vignette: When panicked, screen edge darkens and pulses reddish
  if (p.vitals.panic > 25) {
    const panicRatio = (p.vitals.panic - 25) / 75;
    const vigGrad = ctx.createRadialGradient(
      ctx.canvas.width / 2,
      ctx.canvas.height / 2,
      ctx.canvas.width * 0.25,
      ctx.canvas.width / 2,
      ctx.canvas.height / 2,
      ctx.canvas.width * 0.72
    );
    vigGrad.addColorStop(0, 'rgba(0,0,0,0)');
    vigGrad.addColorStop(1, `rgba(70, 0, 0, ${panicRatio * 0.5})`);
    ctx.fillStyle = vigGrad;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  }

  // Night darkness tint
  const isNight = timeOfDayHours < 6 || timeOfDayHours > 20;
  if (isNight) {
    ctx.fillStyle = 'rgba(3, 7, 18, 0.45)';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  }

  ctx.restore();
}

function renderAimReticle(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  p: PlayerCharacter,
  mouse: { x: number; y: number }
) {
  ctx.save();
  const weapon = p.equippedPrimary;
  const range = weapon?.range ? weapon.range * 40 : 80;

  // Aiming laser line
  ctx.beginPath();
  ctx.moveTo(px, py - 16);
  ctx.lineTo(mouse.x, mouse.y);
  ctx.strokeStyle = weapon?.isRanged ? 'rgba(239, 68, 68, 0.5)' : 'rgba(250, 204, 21, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 4]);
  ctx.stroke();

  // Reticle circle
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(mouse.x, mouse.y, 8, 0, Math.PI * 2);
  ctx.strokeStyle = weapon?.isRanged ? '#ef4444' : '#facc15';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(mouse.x, mouse.y, 2, 0, Math.PI * 2);
  ctx.fillStyle = weapon?.isRanged ? '#ef4444' : '#facc15';
  ctx.fill();

  ctx.restore();
}
