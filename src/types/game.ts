export type Direction = 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW' | 'N' | 'NE';

export interface Point {
  x: number;
  y: number;
}

export type BodyPartId =
  | 'head'
  | 'neck'
  | 'torso'
  | 'groin'
  | 'left_upper_arm'
  | 'right_upper_arm'
  | 'left_forearm'
  | 'right_forearm'
  | 'left_thigh'
  | 'right_thigh'
  | 'left_shin'
  | 'right_shin'
  | 'left_foot'
  | 'right_foot';

export type WoundType = 'NONE' | 'SCRATCH' | 'BITE' | 'DEEP_WOUND';

export interface BodyPartStatus {
  id: BodyPartId;
  name: string;
  woundType: WoundType;
  bleedingRate: number; // HP lost per second
  isBandaged: boolean;
  bandageDirtiness: number; // 0.0 to 1.0 (at 1.0 causes bacterial infection)
  bacterialInfection: number; // 0.0 to 1.0
  zombieInfectionChance: number; // 0.96 for bite, 0.25 for scratch, 0.4 for deep wound
  pain: number; // 0 to 100
  hasDeepWoundNeedStitch: boolean;
  isStitched: boolean;
}

export interface CharacterVitals {
  health: number; // 0 - 100
  hunger: number; // 0 - 100 (> 80 causes health decay)
  thirst: number; // 0 - 100 (metabolizes at 2x rate of hunger)
  fatigue: number; // 0 - 100 (affects melee swing speed and vision cone)
  stress: number; // 0 - 100
  panic: number; // 0 - 100 (reduces accuracy and vision range)
  pain: number; // 0 - 100
  bodyTemp: number; // normal 36.5 - 37.5 C
  zombieInfection: {
    isInfected: boolean;
    incubationTimer: number; // seconds
    lethalTime: number; // e.g. 72 game hours or 240 real seconds in demo
  };
}

export type ItemCategory = 'WEAPON' | 'MEDICAL' | 'FOOD' | 'TOOL' | 'MATERIAL' | 'CLOTHING' | 'CONTAINER';

export interface Item {
  id: string;
  uniqueId: string;
  name: string;
  category: ItemCategory;
  weight: number; // in kg
  maxCondition: number;
  condition: number;
  description: string;
  icon: string;
  // Weapon stats
  isWeapon?: boolean;
  isRanged?: boolean;
  damage?: number;
  range?: number; // in tiles
  swingSpeed?: number; // attacks per sec
  noiseRadius?: number; // tile propagation radius
  ammoType?: string;
  currentAmmo?: number;
  maxAmmo?: number;
  // Medical stats
  isBandage?: boolean;
  isSterile?: boolean;
  isDisinfectant?: boolean;
  isNeedle?: boolean;
  isPainkiller?: boolean;
  // Food stats
  hungerReduction?: number;
  thirstReduction?: number;
  boredomReduction?: number;
  // Crafting consumable
  isCraftMaterial?: boolean;
}

export interface RecipeIngredient {
  itemId: string;
  amount: number;
  consume: boolean;
}

export interface CraftingRecipe {
  id: string;
  name: string;
  description: string;
  requiredTools: string[];
  ingredients: RecipeIngredient[];
  resultItemId: string;
  resultAmount: number;
  baseCraftTimeSec: number;
  skillRequirement: {
    carpentry?: number;
    firstAid?: number;
  };
  noiseGenerated: number; // Noise radius generated during crafting
}

export type SoundType =
  | 'FOOTSTEP'
  | 'SNEAK'
  | 'RUN_STEP'
  | 'MELEE_SWING'
  | 'MELEE_HIT'
  | 'GUNSHOT'
  | 'SHATTER'
  | 'ALARM'
  | 'SHOUT'
  | 'ZOMBIE_GROAN'
  | 'DOOR_BANG'
  | 'CRAFT';

export interface SoundSignal {
  id: string;
  x: number;
  y: number;
  loudness: number; // propagation radius in tiles
  type: SoundType;
  timestamp: number;
  durationMs: number;
}

export type TileType =
  | 'GRASS'
  | 'CONCRETE'
  | 'ROAD'
  | 'WOOD_FLOOR'
  | 'CARPET'
  | 'WALL_WOOD'
  | 'WALL_CONCRETE'
  | 'DOOR'
  | 'WINDOW'
  | 'FENCE'
  | 'FURNITURE_BED'
  | 'FURNITURE_SOFA'
  | 'FURNITURE_FRIDGE'
  | 'FURNITURE_COUNTER'
  | 'FURNITURE_MED_CABINET'
  | 'FURNITURE_CRATE'
  | 'TREE';

export interface LootContainer {
  id: string;
  name: string;
  type: 'FRIDGE' | 'MED_CABINET' | 'CRATE' | 'COUNTER' | 'WARDROBE' | 'GROUND';
  items: Item[];
  maxWeight: number;
}

export interface WorldTile {
  x: number;
  y: number;
  type: TileType;
  walkable: boolean;
  blocksSight: boolean;
  soundDampening: number; // 1.0 open air, 0.6 wood wall, 0.2 concrete wall
  doorState?: 'OPEN' | 'CLOSED' | 'BARRICADED' | 'BROKEN';
  windowState?: 'INTACT' | 'SMASHED' | 'BARRICADED';
  barricadePlanks?: number; // 0 to 4
  doorHealth?: number; // for zombie breaking
  container?: LootContainer;
  hasBlood?: boolean;
}

export enum ZombieState {
  IDLE = 'IDLE',
  WANDER = 'WANDER',
  INVESTIGATING = 'INVESTIGATING',
  CHASING = 'CHASING',
  ATTACKING = 'ATTACKING',
  DEAD = 'DEAD'
}

export interface Zombie {
  id: string;
  x: number;
  y: number;
  angle: number; // in radians
  state: ZombieState;
  targetPos: Point | null;
  memoryTimer: number; // seconds left remembering player or noise
  health: number;
  maxHealth: number;
  speed: number;
  attackCooldown: number;
  variant: number; // visual outfit index
  shirtColor: string;
  skinTone: string;
  isCrawler?: boolean;
  hitStunTimer: number;
}

export interface PlayerCharacter {
  x: number;
  y: number;
  angle: number; // facing in radians
  aiming: boolean;
  sneaking: boolean;
  running: boolean;
  equippedPrimary: Item | null;
  equippedSecondary: Item | null;
  inventory: Item[];
  maxCarryWeight: number;
  vitals: CharacterVitals;
  bodyParts: Record<BodyPartId, BodyPartStatus>;
  skills: {
    carpentry: number;
    firstAid: number;
    nimble: number;
    aiming: number;
  };
  kills: number;
  survivedSeconds: number;
  isDead: boolean;
  attackAnimationTimer: number;
}

export interface MoodleInfo {
  id: string;
  title: string;
  level: number; // 1 to 4
  levelDescription: string;
  color: string;
  iconName: string;
}
