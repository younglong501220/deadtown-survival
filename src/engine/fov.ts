import { Point } from '../types/game';

export class PZFieldOfView {
  public viewDistance: number = 14; // Forward vision range (tiles)
  public fovAngle: number = Math.PI * 0.55; // ~100 degrees cone
  public rearPerceptionRadius: number = 1.85; // 360 close proximity instinct radius

  /**
   * Determine if target position is visible to player
   */
  public isVisible(
    playerPos: Point,
    facingAngle: number,
    targetPos: Point,
    isBlockedByWall: (p1: Point, p2: Point) => boolean,
    effectiveViewDist?: number,
    effectiveFovAngle?: number
  ): boolean {
    const maxDist = effectiveViewDist ?? this.viewDistance;
    const currentFovAngle = effectiveFovAngle ?? this.fovAngle;
    const dx = targetPos.x - playerPos.x;
    const dy = targetPos.y - playerPos.y;
    const distance = Math.hypot(dx, dy);

    // Case A: Within close rear perception radius (hearing/instinct).
    // As long as no solid wall is directly between them, it's perceived!
    if (distance <= this.rearPerceptionRadius) {
      return !isBlockedByWall(playerPos, targetPos);
    }

    // Exceeds max sight distance
    if (distance > maxDist) return false;

    // Case B: Calculate target angle relative to player facing angle
    const angleToTarget = Math.atan2(dy, dx);
    let angleDiff = Math.abs(facingAngle - angleToTarget);
    while (angleDiff > Math.PI) angleDiff = Math.PI * 2 - angleDiff;

    // Outside frontal vision cone (Dead angle / blind spot)
    if (angleDiff > currentFovAngle / 2) return false;

    // Raycast check for wall/door occlusion
    return !isBlockedByWall(playerPos, targetPos);
  }

  /**
   * Fast Bresenham raycast line test
   */
  public static isLineBlocked(
    p1: Point,
    p2: Point,
    isObstacle: (gx: number, gy: number) => boolean
  ): boolean {
    let x0 = Math.floor(p1.x);
    let y0 = Math.floor(p1.y);
    const x1 = Math.floor(p2.x);
    const y1 = Math.floor(p2.y);

    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;

    // Don't check the starting tile itself
    let first = true;

    while (true) {
      if (!first && !(x0 === x1 && y0 === y1)) {
        if (isObstacle(x0, y0)) {
          return true;
        }
      }
      first = false;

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
    return false;
  }

  /**
   * Pre-compute visibility grid for the viewport
   */
  public computeVisibilityGrid(
    playerPos: Point,
    facingAngle: number,
    mapWidth: number,
    mapHeight: number,
    isObstacle: (gx: number, gy: number) => boolean,
    effectiveDist: number,
    effectiveFovAngle?: number
  ): Uint8Array {
    const grid = new Uint8Array(mapWidth * mapHeight);
    const maxRadius = Math.ceil(effectiveDist) + 1;
    const minX = Math.max(0, Math.floor(playerPos.x - maxRadius));
    const maxX = Math.min(mapWidth - 1, Math.ceil(playerPos.x + maxRadius));
    const minY = Math.max(0, Math.floor(playerPos.y - maxRadius));
    const maxY = Math.min(mapHeight - 1, Math.ceil(playerPos.y + maxRadius));

    for (let gy = minY; gy <= maxY; gy++) {
      for (let gx = minX; gx <= maxX; gx++) {
        const centerPoint = { x: gx + 0.5, y: gy + 0.5 };
        const visible = this.isVisible(
          playerPos,
          facingAngle,
          centerPoint,
          (p1, p2) => PZFieldOfView.isLineBlocked(p1, p2, isObstacle),
          effectiveDist,
          effectiveFovAngle
        );
        if (visible) {
          grid[gy * mapWidth + gx] = 2; // 2 = Active vision
        }
      }
    }
    return grid;
  }
}
