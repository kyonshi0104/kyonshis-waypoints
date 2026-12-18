import {
  EntityComponentTypes,
  EntityInventoryComponent,
  GameMode,
  Player,
  world,
} from "@minecraft/server";
import { Waypoint } from "./types";

export interface TeleportCost {
  itemId: string;
  itemName: string;
  amount: number;
}

export function getTeleportCost(from: Waypoint, to: Waypoint): TeleportCost {
  if (from.dimensionId !== to.dimensionId) {
    return {
      itemId: "minecraft:ender_eye",
      itemName: "Eye of Ender",
      amount: 1,
    };
  }
  return {
    itemId: "minecraft:ender_pearl",
    itemName: "Ender Pearl",
    amount: 1,
  };
}

export function getTeleportDistance(from: Waypoint, to: Waypoint): number | undefined {
  if (from.dimensionId !== to.dimensionId) return undefined;
  return Math.round(Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z));
}

export function isCreativeMode(player: Player): boolean {
  return player.getGameMode() === GameMode.Creative;
}

export function countPlayerItem(player: Player, itemId: string): number {
  const inventory = player.getComponent(EntityComponentTypes.Inventory) as
    | EntityInventoryComponent
    | undefined;
  const container = inventory?.container;
  if (!container) return 0;

  let total = 0;
  for (let i = 0; i < container.size; i++) {
    const item = container.getItem(i);
    if (item && item.typeId === itemId) {
      total += item.amount;
    }
  }
  return total;
}

function consumePlayerItem(player: Player, itemId: string, amount: number): boolean {
  if (countPlayerItem(player, itemId) < amount) return false;

  const inventory = player.getComponent(EntityComponentTypes.Inventory) as
    | EntityInventoryComponent
    | undefined;
  const container = inventory?.container;
  if (!container) return false;

  let remaining = amount;
  for (let i = 0; i < container.size && remaining > 0; i++) {
    const item = container.getItem(i);
    if (!item || item.typeId !== itemId) continue;

    if (item.amount <= remaining) {
      remaining -= item.amount;
      container.setItem(i, undefined);
    } else {
      item.amount -= remaining;
      container.setItem(i, item);
      remaining = 0;
    }
  }
  return true;
}

export function executeTeleport(player: Player, from: Waypoint, to: Waypoint): boolean {
  const cost = getTeleportCost(from, to);

  if (!isCreativeMode(player)) {
    const consumed = consumePlayerItem(player, cost.itemId, cost.amount);
    if (!consumed) {
      player.sendMessage(`§cNot enough ${cost.itemName} (need ${cost.amount}).`);
      return false;
    }
  }

  const targetDimension = world.getDimension(to.dimensionId);
  player.teleport(
    { x: to.x + 0.5, y: to.y + 0.6, z: to.z + 0.5 },
    { dimension: targetDimension }
  );

  player.playSound("mob.endermen.portal");
  player.sendMessage(`§aTeleported to §f${to.name}`);
  return true;
}
