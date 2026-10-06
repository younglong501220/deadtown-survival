import {
  BodyPartId,
  BodyPartStatus,
  CharacterVitals,
  Item,
  MoodleInfo,
  PlayerCharacter,
  WoundType,
} from '../types/game';
import { AudioEngine } from './audioSynthesizer';

export const INITIAL_BODY_PARTS: Record<BodyPartId, BodyPartStatus> = {
  head: {
    id: 'head',
    name: '頭部',
    woundType: 'NONE',
    bleedingRate: 0,
    isBandaged: false,
    bandageDirtiness: 0,
    bacterialInfection: 0,
    zombieInfectionChance: 0,
    pain: 0,
    hasDeepWoundNeedStitch: false,
    isStitched: false,
  },
  neck: {
    id: 'neck',
    name: '頸部',
    woundType: 'NONE',
    bleedingRate: 0,
    isBandaged: false,
    bandageDirtiness: 0,
    bacterialInfection: 0,
    zombieInfectionChance: 0,
    pain: 0,
    hasDeepWoundNeedStitch: false,
    isStitched: false,
  },
  torso: {
    id: 'torso',
    name: '軀幹 (胸部/腹部)',
    woundType: 'NONE',
    bleedingRate: 0,
    isBandaged: false,
    bandageDirtiness: 0,
    bacterialInfection: 0,
    zombieInfectionChance: 0,
    pain: 0,
    hasDeepWoundNeedStitch: false,
    isStitched: false,
  },
  groin: {
    id: 'groin',
    name: '腹股溝',
    woundType: 'NONE',
    bleedingRate: 0,
    isBandaged: false,
    bandageDirtiness: 0,
    bacterialInfection: 0,
    zombieInfectionChance: 0,
    pain: 0,
    hasDeepWoundNeedStitch: false,
    isStitched: false,
  },
  left_upper_arm: {
    id: 'left_upper_arm',
    name: '左上臂',
    woundType: 'NONE',
    bleedingRate: 0,
    isBandaged: false,
    bandageDirtiness: 0,
    bacterialInfection: 0,
    zombieInfectionChance: 0,
    pain: 0,
    hasDeepWoundNeedStitch: false,
    isStitched: false,
  },
  right_upper_arm: {
    id: 'right_upper_arm',
    name: '右上臂',
    woundType: 'NONE',
    bleedingRate: 0,
    isBandaged: false,
    bandageDirtiness: 0,
    bacterialInfection: 0,
    zombieInfectionChance: 0,
    pain: 0,
    hasDeepWoundNeedStitch: false,
    isStitched: false,
  },
  left_forearm: {
    id: 'left_forearm',
    name: '左前臂',
    woundType: 'NONE',
    bleedingRate: 0,
    isBandaged: false,
    bandageDirtiness: 0,
    bacterialInfection: 0,
    zombieInfectionChance: 0,
    pain: 0,
    hasDeepWoundNeedStitch: false,
    isStitched: false,
  },
  right_forearm: {
    id: 'right_forearm',
    name: '右前臂',
    woundType: 'NONE',
    bleedingRate: 0,
    isBandaged: false,
    bandageDirtiness: 0,
    bacterialInfection: 0,
    zombieInfectionChance: 0,
    pain: 0,
    hasDeepWoundNeedStitch: false,
    isStitched: false,
  },
  left_thigh: {
    id: 'left_thigh',
    name: '左大腿',
    woundType: 'NONE',
    bleedingRate: 0,
    isBandaged: false,
    bandageDirtiness: 0,
    bacterialInfection: 0,
    zombieInfectionChance: 0,
    pain: 0,
    hasDeepWoundNeedStitch: false,
    isStitched: false,
  },
  right_thigh: {
    id: 'right_thigh',
    name: '右大腿',
    woundType: 'NONE',
    bleedingRate: 0,
    isBandaged: false,
    bandageDirtiness: 0,
    bacterialInfection: 0,
    zombieInfectionChance: 0,
    pain: 0,
    hasDeepWoundNeedStitch: false,
    isStitched: false,
  },
  left_shin: {
    id: 'left_shin',
    name: '左小腿',
    woundType: 'NONE',
    bleedingRate: 0,
    isBandaged: false,
    bandageDirtiness: 0,
    bacterialInfection: 0,
    zombieInfectionChance: 0,
    pain: 0,
    hasDeepWoundNeedStitch: false,
    isStitched: false,
  },
  right_shin: {
    id: 'right_shin',
    name: '右小腿',
    woundType: 'NONE',
    bleedingRate: 0,
    isBandaged: false,
    bandageDirtiness: 0,
    bacterialInfection: 0,
    zombieInfectionChance: 0,
    pain: 0,
    hasDeepWoundNeedStitch: false,
    isStitched: false,
  },
  left_foot: {
    id: 'left_foot',
    name: '左腳掌',
    woundType: 'NONE',
    bleedingRate: 0,
    isBandaged: false,
    bandageDirtiness: 0,
    bacterialInfection: 0,
    zombieInfectionChance: 0,
    pain: 0,
    hasDeepWoundNeedStitch: false,
    isStitched: false,
  },
  right_foot: {
    id: 'right_foot',
    name: '右腳掌',
    woundType: 'NONE',
    bleedingRate: 0,
    isBandaged: false,
    bandageDirtiness: 0,
    bacterialInfection: 0,
    zombieInfectionChance: 0,
    pain: 0,
    hasDeepWoundNeedStitch: false,
    isStitched: false,
  },
};

export interface MeleeAccuracyResult {
  accuracy: number; // 0 to 100%
  damageMultiplier: number;
  isFumbled: boolean;
  fumbleReason?: string;
}

export interface MetabolicInfo {
  rateMultiplier: number;
  label: string;
  hungerPerMin: number;
  thirstPerMin: number;
}

export class VitalsSystem {
  public static readonly BASE_FOV_ANGLE: number = Math.PI * 0.55; // ~99 degrees
  public static readonly MIN_FOV_ANGLE: number = Math.PI * 0.22;  // ~40 degrees tunnel vision
  public static readonly PANIC_DETECTION_RADIUS: number = 9.0;    // tiles

  /**
   * Calculate total weight of player inventory
   */
  public static calculateTotalWeight(player: PlayerCharacter): number {
    let weight = 0;
    if (player.equippedPrimary) weight += player.equippedPrimary.weight;
    if (player.equippedSecondary) weight += player.equippedSecondary.weight;
    for (const it of player.inventory) {
      weight += it.weight;
    }
    return Math.round(weight * 10) / 10;
  }

  /**
   * GDD Weight encumbrance penalty formula:
   * When CurrentWeight > MaxWeight:
   * MoveSpeedMultiplier = max(0.2, 1.0 - ((CurrentWeight - MaxWeight) / MaxWeight) * 0.8)
   */
  public static calculateSpeedMultiplier(player: PlayerCharacter): number {
    const currentWeight = this.calculateTotalWeight(player);
    const maxWeight = player.maxCarryWeight;
    let weightMult = 1.0;

    if (currentWeight > maxWeight) {
      const over = currentWeight - maxWeight;
      weightMult = Math.max(0.2, 1.0 - (over / maxWeight) * 0.8);
    }

    // Fatigue penalty
    let fatigueMult = 1.0;
    if (player.vitals.fatigue > 60) {
      fatigueMult = Math.max(0.5, 1.0 - ((player.vitals.fatigue - 60) / 40) * 0.5);
    }

    // Pain penalty (leg wounds)
    let painPenalty = 1.0;
    const legWounds =
      (player.bodyParts.left_thigh.woundType !== 'NONE' ? 0.15 : 0) +
      (player.bodyParts.right_thigh.woundType !== 'NONE' ? 0.15 : 0) +
      (player.bodyParts.left_shin.woundType !== 'NONE' ? 0.1 : 0) +
      (player.bodyParts.right_shin.woundType !== 'NONE' ? 0.1 : 0);
    painPenalty = Math.max(0.4, 1.0 - legWounds);

    return weightMult * fatigueMult * painPenalty;
  }

  /**
   * Metabolism System:
   * Calculates metabolic rate multiplier based on physical exertion:
   * - Standing / idle: 1.0x (resting baseline)
   * - Sneaking: 1.8x (crouched slow deliberate movement)
   * - Normal walking: 2.8x
   * - Running / Sprinting: 6.8x (intense aerobic exertion & massive caloric burn!)
   * - Overburdened backpack adds additional metabolic load.
   */
  public static calculateMetabolicRate(player: PlayerCharacter, isMoving: boolean): number {
    let rate = 1.0; // Resting

    if (player.running && isMoving) {
      rate = 6.8; // Sprinting burns calories at 6.8x resting rate!
    } else if (player.sneaking && isMoving) {
      rate = 1.8; // Crouched isometric sneaking
    } else if (isMoving) {
      rate = 2.8; // Standard walking
    } else if (player.aiming) {
      rate = 1.3; // Tense aiming stance
    }

    // Encumbrance penalty to metabolism (carrying heavy gear burns more calories)
    const currentWeight = this.calculateTotalWeight(player);
    if (currentWeight > player.maxCarryWeight) {
      const overweightRatio = (currentWeight - player.maxCarryWeight) / player.maxCarryWeight;
      rate *= (1.0 + Math.min(1.5, overweightRatio * 1.2));
    }

    return rate;
  }

  /**
   * Get formatted metabolic details for HUD inspection
   */
  public static getMetabolicInfo(player: PlayerCharacter, isMoving: boolean): MetabolicInfo {
    const rate = this.calculateMetabolicRate(player, isMoving);
    let label = '靜止休息 (Resting)';
    if (player.running && isMoving) {
      label = '狂奔劇烈燃脂 (Sprinting - High Caloric Burn)';
    } else if (player.sneaking && isMoving) {
      label = '潛伏潛行 (Sneaking - Moderate)';
    } else if (isMoving) {
      label = '常速行進 (Walking)';
    } else if (player.aiming) {
      label = '戰鬥戒備瞄準 (Combat Stance)';
    }

    return {
      rateMultiplier: Math.round(rate * 10) / 10,
      label,
      hungerPerMin: Math.round(0.02 * rate * 60 * 10) / 10,
      thirstPerMin: Math.round(0.04 * rate * (player.running ? 1.7 : 1.0) * 60 * 10) / 10,
    };
  }

  /**
   * Panic Mechanic: Field-of-View narrowing
   * Progressively narrows the FOV cone angle from ~99 degrees down to ~40 degrees tunnel vision.
   */
  public static calculateFovAngle(panic: number): number {
    const clampedPanic = Math.max(0, Math.min(100, panic));
    const factor = clampedPanic / 100;
    return this.BASE_FOV_ANGLE - factor * (this.BASE_FOV_ANGLE - this.MIN_FOV_ANGLE);
  }

  /**
   * Panic Mechanic: Melee Attack Accuracy & Damage Reduction
   * Trembling hands and racing pulse reduce combat accuracy and trigger fumbles / misses.
   */
  public static calculateMeleeAccuracy(player: PlayerCharacter): MeleeAccuracyResult {
    const panic = player.vitals.panic;

    // Linear accuracy drop from 100% down to 35% at 100 panic
    const accuracy = Math.max(35, Math.round(100 - (panic * 0.65)));

    // Damage multiplier drops from 1.0 down to 0.45
    const damageMultiplier = Math.max(0.45, 1.0 - (panic / 100) * 0.55);

    // Fumble chance increases with severe panic (> 35%)
    let fumbleChance = 0;
    if (panic > 75) {
      fumbleChance = 0.35; // 35% chance to completely miss
    } else if (panic > 45) {
      fumbleChance = 0.18; // 18% chance to fumble
    } else if (panic > 25) {
      fumbleChance = 0.08;
    }

    const isFumbled = Math.random() < fumbleChance;

    return {
      accuracy,
      damageMultiplier,
      isFumbled,
      fumbleReason: isFumbled
        ? panic > 75
          ? '極度恐慌！雙手劇烈顫抖導致揮擊落空！(Extreme Panic Miss)'
          : '心神不寧！恐慌發作攻擊揮空！(Panicked Fumble)'
        : undefined,
    };
  }

  /**
   * One simulation tick (called every second or fraction)
   */
  public static update(
    player: PlayerCharacter,
    dt: number,
    nearbyZombiesCount: number,
    closestZombieDist: number = 999,
    isMoving: boolean = false,
    hasChasingZombies: boolean = false
  ): void {
    if (player.isDead) return;

    const v = player.vitals;

    // 1. METABOLISM SYSTEM:
    // Dynamic caloric and hydration consumption adjusted for running/sneaking
    const metabolicRate = this.calculateMetabolicRate(player, isMoving);

    // Base hunger rate: burns calories according to physical exertion
    const hungerDelta = 0.02 * metabolicRate * dt;
    v.hunger = Math.min(100, v.hunger + hungerDelta);

    // Base thirst rate: metabolizes at 2x rate, and sweating while sprinting accelerates it further!
    const sweatingMultiplier = player.running && isMoving ? 1.7 : 1.0;
    const thirstDelta = 0.04 * metabolicRate * sweatingMultiplier * dt;
    v.thirst = Math.min(100, v.thirst + thirstDelta);

    // Fatigue accumulation increases with sprinting exertion
    const exertion = player.running && isMoving
      ? 0.45
      : player.sneaking && isMoving
      ? 0.08
      : isMoving
      ? 0.15
      : player.aiming
      ? 0.06
      : 0.01;
    v.fatigue = Math.min(100, v.fatigue + exertion * dt);

    // 2. PANIC MECHANIC:
    // When zombies are within panic detection radius (9 tiles), calculate threat-weighted panic escalation
    if (closestZombieDist < this.PANIC_DETECTION_RADIUS) {
      let panicRate = 0;

      // Close proximity (< 2.5 tiles) causes immediate terrifying panic surge
      if (closestZombieDist < 2.5) {
        panicRate += 24.0 * (1.0 - closestZombieDist / 2.5);
      } else if (closestZombieDist < 5.5) {
        panicRate += 11.0 * (1.0 - closestZombieDist / 5.5);
      } else {
        panicRate += 3.5 * (1.0 - closestZombieDist / this.PANIC_DETECTION_RADIUS);
      }

      // Aggressive chasing zombies and swarm numbers amplify panic
      const hordeAmplifier = Math.min(2.8, 1.0 + nearbyZombiesCount * 0.22);
      const aggroAmplifier = hasChasingZombies ? 1.5 : 1.0;

      v.panic = Math.min(100, v.panic + panicRate * hordeAmplifier * aggroAmplifier * dt);
      v.stress = Math.min(100, v.stress + 3.0 * dt);
    } else {
      // Safe from zombies: Panic slowly subsides
      const recoverySpeed = 4.2;
      v.panic = Math.max(0, v.panic - recoverySpeed * dt);
      v.stress = Math.max(0, v.stress - 0.8 * dt);
    }

    // 3. Bleeding & Wounds simulation
    let totalBleeding = 0;
    let totalPain = 0;

    for (const key of Object.keys(player.bodyParts) as BodyPartId[]) {
      const part = player.bodyParts[key];
      if (part.woundType !== 'NONE') {
        if (!part.isBandaged) {
          // Unbandaged wound bleeds heavily
          totalBleeding += part.bleedingRate;
          part.pain = Math.min(100, part.pain + 5 * dt);
        } else {
          // Bandaged wound: bandage gets dirty over time
          part.bandageDirtiness = Math.min(1.0, part.bandageDirtiness + 0.005 * dt);

          // If bandage reaches 1.0 dirty, bacterial infection develops
          if (part.bandageDirtiness >= 0.8) {
            part.bacterialInfection = Math.min(1.0, part.bacterialInfection + 0.01 * dt);
          }

          // Small bleeding leaks through if dirty
          if (part.bandageDirtiness > 0.5) {
            totalBleeding += part.bleedingRate * 0.15;
          }
        }
      } else {
        part.pain = Math.max(0, part.pain - 2 * dt);
      }
      totalPain += part.pain;
    }

    v.pain = Math.min(100, totalPain / 3);

    // 4. Health loss from bleeding & extreme hunger/thirst
    let healthLoss = totalBleeding * dt;

    if (v.hunger > 80) {
      healthLoss += ((v.hunger - 80) / 20) * 1.5 * dt;
    }
    if (v.thirst > 80) {
      healthLoss += ((v.thirst - 80) / 20) * 3.0 * dt;
    }

    // 5. Zombie Knox Virus Infection
    if (v.zombieInfection.isInfected) {
      v.zombieInfection.incubationTimer += dt;
      // High fever & sickness
      v.bodyTemp = Math.min(41.0, 36.5 + (v.zombieInfection.incubationTimer / v.zombieInfection.lethalTime) * 4.5);
      v.stress = Math.min(100, v.stress + 5 * dt);

      // Sickness deals damage as infection progresses
      if (v.zombieInfection.incubationTimer > v.zombieInfection.lethalTime * 0.5) {
        healthLoss += 1.8 * dt;
      }
      if (v.zombieInfection.incubationTimer >= v.zombieInfection.lethalTime) {
        v.health = 0;
      }
    }

    // Health natural recovery if well-fed, hydrated, and no bleeding
    if (totalBleeding === 0 && v.hunger < 25 && v.thirst < 25 && !v.zombieInfection.isInfected) {
      v.health = Math.min(100, v.health + 0.4 * dt);
    } else {
      v.health = Math.max(0, v.health - healthLoss);
    }

    if (v.health <= 0) {
      player.isDead = true;
    }
  }

  /**
   * Inflict a wound from zombie attack on a random or targeted body part
   */
  public static inflictAttack(player: PlayerCharacter, isBite: boolean): { partName: string; wound: WoundType } {
    const parts: BodyPartId[] = [
      'left_forearm',
      'right_forearm',
      'neck',
      'torso',
      'left_upper_arm',
      'right_upper_arm',
      'left_thigh',
      'right_thigh',
    ];
    // Neck and forearms are most vulnerable
    const randomPartId = parts[Math.floor(Math.random() * parts.length)];
    const part = player.bodyParts[randomPartId];

    const woundType: WoundType = isBite ? 'BITE' : Math.random() < 0.35 ? 'DEEP_WOUND' : 'SCRATCH';
    part.woundType = woundType;
    part.isBandaged = false;
    part.bandageDirtiness = 0;

    if (woundType === 'BITE') {
      part.bleedingRate = 2.4;
      part.zombieInfectionChance = 0.96; // 96% in PZ!
      part.pain = 65;
    } else if (woundType === 'DEEP_WOUND') {
      part.bleedingRate = 1.8;
      part.zombieInfectionChance = 0.40;
      part.hasDeepWoundNeedStitch = true;
      part.pain = 50;
    } else {
      part.bleedingRate = 0.7;
      part.zombieInfectionChance = 0.25; // 25% for scratch
      part.pain = 25;
    }

    // Roll for zombie infection
    if (Math.random() < part.zombieInfectionChance) {
      player.vitals.zombieInfection.isInfected = true;
    }

    AudioEngine.playBite();
    return { partName: part.name, wound: woundType };
  }

  /**
   * Medical Action: Apply bandage
   */
  public static applyBandage(
    player: PlayerCharacter,
    partId: BodyPartId,
    bandageItem: Item
  ): boolean {
    const part = player.bodyParts[partId];
    if (part.woundType === 'NONE') return false;

    part.isBandaged = true;
    part.bandageDirtiness = bandageItem.isSterile ? 0.0 : 0.25;

    // Remove item from inventory
    const idx = player.inventory.findIndex((i) => i.uniqueId === bandageItem.uniqueId);
    if (idx !== -1) player.inventory.splice(idx, 1);

    AudioEngine.playBandage();
    return true;
  }

  /**
   * Medical Action: Remove dirty bandage
   */
  public static removeBandage(player: PlayerCharacter, partId: BodyPartId): boolean {
    const part = player.bodyParts[partId];
    if (!part.isBandaged) return false;

    part.isBandaged = false;
    part.bandageDirtiness = 0;
    AudioEngine.playBandage();
    return true;
  }

  /**
   * Medical Action: Disinfect wound
   */
  public static disinfectWound(
    player: PlayerCharacter,
    partId: BodyPartId,
    disinfectantItem: Item
  ): boolean {
    const part = player.bodyParts[partId];
    part.bacterialInfection = 0;
    part.pain = Math.min(100, part.pain + 20); // Disinfecting stings!

    // Reduce condition of disinfectant
    disinfectantItem.condition -= 20;
    if (disinfectantItem.condition <= 0) {
      const idx = player.inventory.findIndex((i) => i.uniqueId === disinfectantItem.uniqueId);
      if (idx !== -1) player.inventory.splice(idx, 1);
    }
    return true;
  }

  /**
   * Medical Action: Suture deep wound
   */
  public static sutureWound(player: PlayerCharacter, partId: BodyPartId): boolean {
    const part = player.bodyParts[partId];
    if (!part.hasDeepWoundNeedStitch) return false;

    part.hasDeepWoundNeedStitch = false;
    part.isStitched = true;
    part.bleedingRate = Math.max(0.2, part.bleedingRate * 0.3);
    return true;
  }

  /**
   * Consume food or drink
   */
  public static consumeItem(player: PlayerCharacter, item: Item): void {
    if (item.hungerReduction) {
      player.vitals.hunger = Math.max(0, player.vitals.hunger - item.hungerReduction);
    }
    if (item.thirstReduction) {
      player.vitals.thirst = Math.max(0, player.vitals.thirst - item.thirstReduction);
    }
    if (item.boredomReduction) {
      player.vitals.stress = Math.max(0, player.vitals.stress - item.boredomReduction);
    }
    if (item.isPainkiller) {
      player.vitals.pain = Math.max(0, player.vitals.pain - 60);
    }

    const idx = player.inventory.findIndex((i) => i.uniqueId === item.uniqueId);
    if (idx !== -1) player.inventory.splice(idx, 1);
  }

  /**
   * Compute Project Zomboid signature moodles
   */
  public static getMoodles(player: PlayerCharacter): MoodleInfo[] {
    const moodles: MoodleInfo[] = [];
    const v = player.vitals;

    // Bleeding Moodle
    let hasBleeding = false;
    for (const key of Object.keys(player.bodyParts) as BodyPartId[]) {
      if (player.bodyParts[key].woundType !== 'NONE' && !player.bodyParts[key].isBandaged) {
        hasBleeding = true;
        break;
      }
    }
    if (hasBleeding) {
      moodles.push({
        id: 'bleeding',
        title: '出血 (Bleeding)',
        level: 4,
        levelDescription: '急需包紮！持續大量失血中！',
        color: 'bg-red-600 text-white',
        iconName: '🩸',
      });
    }

    // Infection Moodle (Zombification)
    if (v.zombieInfection.isInfected) {
      const stage = Math.min(4, Math.floor((v.zombieInfection.incubationTimer / v.zombieInfection.lethalTime) * 4) + 1);
      moodles.push({
        id: 'zombified',
        title: '屍變感染 (Zombified)',
        level: stage,
        levelDescription: stage === 4 ? '末期高燒，你的意識正在消逝...' : '受到諾克斯病毒感染，高燒不退',
        color: 'bg-emerald-700 text-white',
        iconName: '☣️',
      });
    }

    // Hunger Moodle
    if (v.hunger >= 80) {
      moodles.push({
        id: 'starving',
        title: '飢腸轆轆 (Starving)',
        level: 4,
        levelDescription: '極度飢餓，生命值開始衰竭！',
        color: 'bg-amber-700 text-white',
        iconName: '🍗',
      });
    } else if (v.hunger >= 50) {
      moodles.push({
        id: 'hungry',
        title: '感到飢餓 (Hungry)',
        level: 2,
        levelDescription: '肚子咕嚕作響，需要進食',
        color: 'bg-amber-600 text-amber-100',
        iconName: '🍞',
      });
    }

    // Thirst Moodle
    if (v.thirst >= 80) {
      moodles.push({
        id: 'dehydrated',
        title: '嚴重脫水 (Dehydrated)',
        level: 4,
        levelDescription: '喉嚨乾枯灼痛，虛脫無力！',
        color: 'bg-blue-700 text-white',
        iconName: '💧',
      });
    } else if (v.thirst >= 45) {
      moodles.push({
        id: 'thirsty',
        title: '口渴 (Thirsty)',
        level: 2,
        levelDescription: '喉嚨發乾，需要飲水',
        color: 'bg-sky-600 text-sky-100',
        iconName: '🥤',
      });
    }

    // Panic Moodle
    if (v.panic >= 75) {
      moodles.push({
        id: 'extreme_panic',
        title: '極度恐慌 (Extreme Panic)',
        level: 4,
        levelDescription: '心跳狂飆！雙手顫抖，攻擊命中與傷害大幅下降！',
        color: 'bg-purple-800 text-white',
        iconName: '😱',
      });
    } else if (v.panic >= 35) {
      moodles.push({
        id: 'panic',
        title: '驚慌失措 (Panicked)',
        level: 2,
        levelDescription: '腎上腺素激增，視野收窄',
        color: 'bg-purple-600 text-purple-100',
        iconName: '😨',
      });
    }

    // Fatigue Moodle
    if (v.fatigue >= 80) {
      moodles.push({
        id: 'exhausted',
        title: '精疲力竭 (Exhausted)',
        level: 4,
        levelDescription: '雙腿如鉛，揮舞武器速度極慢',
        color: 'bg-indigo-700 text-white',
        iconName: '💤',
      });
    }

    // Encumbrance Moodle
    const totalWeight = this.calculateTotalWeight(player);
    if (totalWeight > player.maxCarryWeight * 1.5) {
      moodles.push({
        id: 'very_heavy_load',
        title: '負重過重 (Very Heavy Load)',
        level: 4,
        levelDescription: '嚴重超重！移動速度大幅降低！',
        color: 'bg-orange-700 text-white',
        iconName: '🎒',
      });
    } else if (totalWeight > player.maxCarryWeight) {
      moodles.push({
        id: 'heavy_load',
        title: '超重 (Heavy Load)',
        level: 2,
        levelDescription: '負重超過負荷，動作遲緩',
        color: 'bg-orange-600 text-white',
        iconName: '📦',
      });
    }

    // Pain Moodle
    if (v.pain >= 60) {
      moodles.push({
        id: 'agony',
        title: '劇烈疼痛 (Agony)',
        level: 4,
        levelDescription: '全身傷口灼痛，移動與攻擊受阻',
        color: 'bg-rose-700 text-white',
        iconName: '⚡',
      });
    }

    return moodles;
  }
}
