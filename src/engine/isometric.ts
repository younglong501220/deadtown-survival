import { Direction, Point } from '../types/game';

// Standard 2:1 isometric ratio
export const TILE_WIDTH = 64;
export const TILE_HEIGHT = 32;
export const TILE_DEPTH_HEIGHT = 64; // Height offset for Z floors / walls

/**
 * World Grid coordinate -> Screen Pixel coordinate
 */
export function gridToScreen(gx: number, gy: number, gz: number = 0): { screenX: number; screenY: number } {
  const screenX = (gx - gy) * (TILE_WIDTH / 2);
  const screenY = (gx + gy) * (TILE_HEIGHT / 2) - gz * TILE_DEPTH_HEIGHT;
  return { screenX, screenY };
}

/**
 * Screen Pixel coordinate -> World Ground Grid coordinate (for mouse picking / interactions)
 */
export function screenToGrid(screenX: number, screenY: number): { gx: number; gy: number } {
  const gx = (screenX / (TILE_WIDTH / 2) + screenY / (TILE_HEIGHT / 2)) / 2;
  const gy = (screenY / (TILE_HEIGHT / 2) - screenX / (TILE_WIDTH / 2)) / 2;
  return { gx: Math.floor(gx), gy: Math.floor(gy) };
}

/**
 * Screen Pixel coordinate with floating precision
 */
export function screenToGridFloat(screenX: number, screenY: number): { gx: number; gy: number } {
  const gx = (screenX / (TILE_WIDTH / 2) + screenY / (TILE_HEIGHT / 2)) / 2;
  const gy = (screenY / (TILE_HEIGHT / 2) - screenX / (TILE_WIDTH / 2)) / 2;
  return { gx, gy };
}

/**
 * Calculate 8-direction string from 2D delta vector
 */
export function get8Direction(dx: number, dy: number): Direction {
  const angle = Math.atan2(dy, dx) * (180 / Math.PI); // -180 ~ 180
  const octant = Math.round((8 * angle) / 360 + 8) % 8;
  const directions: Direction[] = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
  return directions[octant];
}

/**
 * Angle in radians -> 8-direction
 */
export function angleTo8Direction(rad: number): Direction {
  const angle = rad * (180 / Math.PI);
  const octant = Math.round((8 * angle) / 360 + 8) % 8;
  const directions: Direction[] = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
  return directions[octant];
}

/**
 * Euclidean distance
 */
export function dist(p1: Point, p2: Point): number {
  return Math.hypot(p2.x - p1.x, p2.y - p1.y);
}
