import { createItem } from '../data/items';
import { Item, LootContainer, Point, TileType, WorldTile } from '../types/game';

export const MAP_WIDTH = 48;
export const MAP_HEIGHT = 48;

export class WorldMap {
  public width: number = MAP_WIDTH;
  public height: number = MAP_HEIGHT;
  public tiles: WorldTile[][] = [];

  constructor() {
    this.initMap();
  }

  private initMap(): void {
    // 1. Initialize outdoor grass everywhere
    this.tiles = [];
    for (let y = 0; y < this.height; y++) {
      const row: WorldTile[] = [];
      for (let x = 0; x < this.width; x++) {
        row.push({
          x,
          y,
          type: 'GRASS',
          walkable: true,
          blocksSight: false,
          soundDampening: 1.0,
        });
      }
      this.tiles.push(row);
    }

    // 2. Build Main Asphalt Road & Sidewalks (across middle: y = 22 to 26)
    for (let y = 22; y <= 26; y++) {
      for (let x = 0; x < this.width; x++) {
        const isSidewalk = y === 22 || y === 26;
        this.tiles[y][x] = {
          x,
          y,
          type: isSidewalk ? 'CONCRETE' : 'ROAD',
          walkable: true,
          blocksSight: false,
          soundDampening: 1.0,
        };
      }
    }

    // 3. Build House 1: Starter Suburban House (North-West: x = 6..18, y = 6..18)
    this.buildBuilding({
      x1: 6,
      y1: 6,
      x2: 18,
      y2: 18,
      wallType: 'WALL_WOOD',
      floorType: 'WOOD_FLOOR',
      door: { x: 12, y: 18, facing: 'S' },
      windows: [
        { x: 9, y: 18 },
        { x: 15, y: 18 },
        { x: 6, y: 12 },
        { x: 18, y: 12 },
      ],
      namePrefix: 'Starter House',
      containers: [
        {
          x: 7,
          y: 7,
          type: 'FRIDGE',
          name: '廚房雙門冰箱',
          items: [
            createItem('water_bottle'),
            createItem('fresh_apple'),
            createItem('soda_can'),
          ],
        },
        {
          x: 8,
          y: 7,
          type: 'COUNTER',
          name: '流理台櫥櫃',
          items: [
            createItem('kitchen_knife'),
            createItem('canned_beans'),
            createItem('dirty_rag'),
          ],
        },
        {
          x: 16,
          y: 8,
          type: 'MED_CABINET',
          name: '浴室鏡箱藥櫃',
          items: [
            createItem('bandage_sterile'),
            createItem('ripped_sheets'),
            createItem('disinfectant_bottle'),
            createItem('painkillers'),
          ],
        },
        {
          x: 16,
          y: 16,
          type: 'WARDROBE',
          name: '主臥室大衣櫃',
          items: [
            createItem('baseball_bat'),
            createItem('ripped_sheets'),
            createItem('suture_needle'),
          ],
        },
      ],
    });

    // 4. Build House 2: Neighbor Hardware & Gun Stash (North-East: x = 28..42, y = 6..18)
    this.buildBuilding({
      x1: 28,
      y1: 6,
      x2: 42,
      y2: 18,
      wallType: 'WALL_CONCRETE',
      floorType: 'CARPET',
      door: { x: 35, y: 18, facing: 'S' },
      windows: [
        { x: 31, y: 18 },
        { x: 39, y: 18 },
        { x: 42, y: 12 },
      ],
      namePrefix: 'Armory House',
      containers: [
        {
          x: 29,
          y: 7,
          type: 'CRATE',
          name: '軍械庫彈藥箱',
          items: [
            createItem('shotgun_js2000'),
            createItem('shotgun_shells'),
            createItem('shotgun_shells'),
            createItem('pistol_m9'),
            createItem('bullets_9mm'),
          ],
        },
        {
          x: 40,
          y: 7,
          type: 'CRATE',
          name: '木工五金箱',
          items: [
            createItem('hammer'),
            createItem('nails_box'),
            createItem('wooden_plank'),
            createItem('wooden_plank'),
            createItem('crowbar'),
          ],
        },
        {
          x: 30,
          y: 16,
          type: 'COUNTER',
          name: '客廳酒櫃',
          items: [
            createItem('whiskey_bottle'),
            createItem('soda_can'),
            createItem('canned_beans'),
          ],
        },
      ],
    });

    // 5. Build House 3: South Workshop & Shed (South-West: x = 8..22, y = 30..42)
    this.buildBuilding({
      x1: 8,
      y1: 30,
      x2: 22,
      y2: 42,
      wallType: 'WALL_WOOD',
      floorType: 'WOOD_FLOOR',
      door: { x: 15, y: 30, facing: 'N' },
      windows: [
        { x: 11, y: 30 },
        { x: 19, y: 30 },
      ],
      namePrefix: 'Backyard Workshop',
      containers: [
        {
          x: 9,
          y: 31,
          type: 'CRATE',
          name: '木工工作台',
          items: [
            createItem('tree_branch'),
            createItem('tree_branch'),
            createItem('hunting_knife'),
            createItem('wooden_plank'),
            createItem('wooden_plank'),
          ],
        },
        {
          x: 20,
          y: 31,
          type: 'CRATE',
          name: '後院急救包',
          items: [
            createItem('bandage_sterile'),
            createItem('disinfectant_bottle'),
            createItem('painkillers'),
          ],
        },
      ],
    });

    // 6. Build House 4: Abandoned Grocery Store (South-East: x = 28..42, y = 30..42)
    this.buildBuilding({
      x1: 28,
      y1: 30,
      x2: 42,
      y2: 42,
      wallType: 'WALL_CONCRETE',
      floorType: 'CONCRETE',
      door: { x: 35, y: 30, facing: 'N' },
      windows: [
        { x: 31, y: 30 },
        { x: 39, y: 30 },
      ],
      namePrefix: 'Convenience Mart',
      containers: [
        {
          x: 29,
          y: 31,
          type: 'FRIDGE',
          name: '生鮮冷藏櫃',
          items: [
            createItem('water_bottle'),
            createItem('water_bottle'),
            createItem('soda_can'),
            createItem('fresh_apple'),
          ],
        },
        {
          x: 40,
          y: 31,
          type: 'COUNTER',
          name: '食品貨架',
          items: [
            createItem('canned_beans'),
            createItem('canned_beans'),
            createItem('whiskey_bottle'),
          ],
        },
      ],
    });

    // 7. Add Fences and decorative foliage/trees
    this.addTreesAndFences();
  }

  private buildBuilding(config: {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    wallType: TileType;
    floorType: TileType;
    door: { x: number; y: number; facing: string };
    windows: { x: number; y: number }[];
    containers: { x: number; y: number; type: LootContainer['type']; name: string; items: Item[] }[];
    namePrefix: string;
  }): void {
    const isConcrete = config.wallType === 'WALL_CONCRETE';
    const wallDampening = isConcrete ? 0.2 : 0.6;

    // Floor
    for (let y = config.y1 + 1; y < config.y2; y++) {
      for (let x = config.x1 + 1; x < config.x2; x++) {
        this.tiles[y][x] = {
          x,
          y,
          type: config.floorType,
          walkable: true,
          blocksSight: false,
          soundDampening: 1.0,
        };
      }
    }

    // Walls
    for (let x = config.x1; x <= config.x2; x++) {
      // Top wall
      this.tiles[config.y1][x] = {
        x,
        y: config.y1,
        type: config.wallType,
        walkable: false,
        blocksSight: true,
        soundDampening: wallDampening,
      };
      // Bottom wall
      this.tiles[config.y2][x] = {
        x,
        y: config.y2,
        type: config.wallType,
        walkable: false,
        blocksSight: true,
        soundDampening: wallDampening,
      };
    }

    for (let y = config.y1; y <= config.y2; y++) {
      // Left wall
      this.tiles[y][config.x1] = {
        x: config.x1,
        y,
        type: config.wallType,
        walkable: false,
        blocksSight: true,
        soundDampening: wallDampening,
      };
      // Right wall
      this.tiles[y][config.x2] = {
        x: config.x2,
        y,
        type: config.wallType,
        walkable: false,
        blocksSight: true,
        soundDampening: wallDampening,
      };
    }

    // Windows
    for (const w of config.windows) {
      this.tiles[w.y][w.x] = {
        x: w.x,
        y: w.y,
        type: 'WINDOW',
        walkable: false,
        blocksSight: false, // Windows allow sight!
        soundDampening: 0.8,
        windowState: 'INTACT',
        barricadePlanks: 0,
      };
    }

    // Door
    this.tiles[config.door.y][config.door.x] = {
      x: config.door.x,
      y: config.door.y,
      type: 'DOOR',
      walkable: false, // Closed door blocks walk until opened
      blocksSight: true, // Closed door blocks sight
      soundDampening: wallDampening,
      doorState: 'CLOSED',
      doorHealth: 100,
      barricadePlanks: 0,
    };

    // Containers & Furniture
    for (const c of config.containers) {
      const tile = this.tiles[c.y][c.x];
      tile.container = {
        id: `cont_${c.x}_${c.y}`,
        name: c.name,
        type: c.type,
        items: c.items,
        maxWeight: 50,
      };
    }
  }

  private addTreesAndFences(): void {
    // Add trees around the outskirts
    const treePositions = [
      { x: 2, y: 3 }, { x: 4, y: 4 }, { x: 3, y: 10 }, { x: 2, y: 15 },
      { x: 23, y: 8 }, { x: 25, y: 14 }, { x: 24, y: 4 },
      { x: 45, y: 3 }, { x: 46, y: 12 }, { x: 44, y: 17 },
      { x: 3, y: 33 }, { x: 5, y: 38 }, { x: 25, y: 32 }, { x: 24, y: 39 },
      { x: 45, y: 35 }, { x: 46, y: 43 }, { x: 3, y: 45 },
    ];

    for (const pos of treePositions) {
      if (pos.x >= 0 && pos.x < this.width && pos.y >= 0 && pos.y < this.height) {
        this.tiles[pos.y][pos.x] = {
          x: pos.x,
          y: pos.y,
          type: 'TREE',
          walkable: false,
          blocksSight: true,
          soundDampening: 0.8,
        };
      }
    }
  }

  public getTile(x: number, y: number): WorldTile | null {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) return null;
    return this.tiles[y][x];
  }

  public isWalkable(x: number, y: number): boolean {
    const tile = this.getTile(x, y);
    if (!tile) return false;
    return tile.walkable;
  }

  public isObstacle(x: number, y: number): boolean {
    const tile = this.getTile(x, y);
    if (!tile) return true;
    return tile.blocksSight;
  }

  /**
   * Calculate cumulative sound dampening along straight line between two points
   */
  public getWallDampeningBetween(p1: Point, p2: Point): number {
    let dampening = 1.0;
    let x0 = Math.floor(p1.x);
    let y0 = Math.floor(p1.y);
    const x1 = Math.floor(p2.x);
    const y1 = Math.floor(p2.y);

    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;

    while (true) {
      const tile = this.getTile(x0, y0);
      if (tile && tile.soundDampening < 1.0) {
        dampening *= tile.soundDampening;
        if (dampening <= 0.05) return 0.05; // sound virtually swallowed
      }

      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        x0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        y0 += sy;
      }
    }

    return dampening;
  }

  /**
   * Interact with a tile: Open/Close door, Barricade window/door, or loot container
   */
  public interactWithTile(gx: number, gy: number, playerItems: Item[]): { success: boolean; message: string } {
    const tile = this.getTile(gx, gy);
    if (!tile) return { success: false, message: '無效目標' };

    // 1. Door interaction
    if (tile.type === 'DOOR') {
      if (tile.barricadePlanks && tile.barricadePlanks > 0) {
        return { success: false, message: `門被木板封死了（${tile.barricadePlanks} 層路障）！需拆除才能通行。` };
      }
      if (tile.doorState === 'CLOSED') {
        tile.doorState = 'OPEN';
        tile.walkable = true;
        tile.blocksSight = false;
        return { success: true, message: '打開了門' };
      } else if (tile.doorState === 'OPEN') {
        tile.doorState = 'CLOSED';
        tile.walkable = false;
        tile.blocksSight = true;
        return { success: true, message: '關閉了門' };
      }
    }

    // 2. Barricade action if player has hammer, nails, and planks
    const hasHammer = playerItems.some((i) => i.id === 'hammer');
    const nailsItem = playerItems.find((i) => i.id === 'nails_box');
    const plankIdx = playerItems.findIndex((i) => i.id === 'wooden_plank');

    if (tile.type === 'DOOR' || tile.type === 'WINDOW') {
      if (hasHammer && nailsItem && plankIdx !== -1) {
        const currentPlanks = tile.barricadePlanks || 0;
        if (currentPlanks < 4) {
          tile.barricadePlanks = currentPlanks + 1;
          // Consume 1 plank
          playerItems.splice(plankIdx, 1);
          return { success: true, message: `使用鐵鎚與木板加固了路障！當前防護層數: ${tile.barricadePlanks}/4` };
        } else {
          return { success: false, message: '該處已達到最大路障上限 (4/4)' };
        }
      }
    }

    return { success: false, message: '此處無法進行交互' };
  }
}
