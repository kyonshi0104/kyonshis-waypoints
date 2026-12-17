import { world } from "@minecraft/server";
import { Waypoint } from "./types";

const STORAGE_KEY = "kyonshi_wp:waypoints";

export function makeWaypointId(dimensionId: string, x: number, y: number, z: number): string {
  return `${dimensionId}:${x},${y},${z}`;
}

export function getWaypoints(): Waypoint[] {
  const raw = world.getDynamicProperty(STORAGE_KEY);
  if (typeof raw !== "string") return [];

  try {
    return JSON.parse(raw) as Waypoint[];
  } catch {
    return [];
  }
}

// 全件保存
function saveWaypoints(waypoints: Waypoint[]): void {
  world.setDynamicProperty(STORAGE_KEY, JSON.stringify(waypoints));
}