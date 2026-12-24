import {
  Dimension,
  EntityComponentTypes,
  EntityInventoryComponent,
  GameMode,
  Player,
  system,
  Vector3,
  world,
} from "@minecraft/server";
import { Waypoint } from "./types";

export interface TeleportCostItem {
  itemId: string;
  itemLangKey: string;
  amount: number;
}

const FREE_DISTANCE = 500;
const DISTANCE_STEP = 2000;
const MAX_PEARL_COST = 5;

const DIMENSION_CATALYSTS: Record<string, { itemId: string; itemLangKey: string }> = {
  "minecraft:overworld": { itemId: "minecraft:dirt", itemLangKey: "kyonshi_wp.item.dirt" },
  "minecraft:nether": { itemId: "minecraft:netherrack", itemLangKey: "kyonshi_wp.item.netherrack" },
  "minecraft:the_end": { itemId: "minecraft:end_stone", itemLangKey: "kyonshi_wp.item.end_stone" },
};

export function getTeleportDistance(from: Waypoint, to: Waypoint): number | undefined {
  if (from.dimensionId !== to.dimensionId) return undefined;
  return Math.round(Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z));
}

export function getTeleportCosts(from: Waypoint, to: Waypoint): TeleportCostItem[] {
  if (from.dimensionId !== to.dimensionId) {
    const costs: TeleportCostItem[] = [
      {
        itemId: "minecraft:ender_eye",
        itemLangKey: "kyonshi_wp.item.ender_eye",
        amount: 1,
      },
    ];
    const catalyst = DIMENSION_CATALYSTS[to.dimensionId];
    if (catalyst) {
      costs.push({
        itemId: catalyst.itemId,
        itemLangKey: catalyst.itemLangKey,
        amount: 1,
      });
    }
    return costs;
  }

  const distance = getTeleportDistance(from, to) ?? 0;
  if (distance < FREE_DISTANCE) {
    return [];
  }

  const amount = Math.min(MAX_PEARL_COST, 1 + Math.floor(distance / DISTANCE_STEP));
  return [
    {
      itemId: "minecraft:ender_pearl",
      itemLangKey: "kyonshi_wp.item.ender_pearl",
      amount,
    },
  ];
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

export function canAffordCosts(player: Player, costs: TeleportCostItem[]): boolean {
  if (isCreativeMode(player)) return true;
  return costs.every((c) => countPlayerItem(player, c.itemId) >= c.amount);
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

function consumeAllCosts(player: Player, costs: TeleportCostItem[]): boolean {
  if (!canAffordCosts(player, costs)) return false;
  for (const c of costs) {
    if (!consumePlayerItem(player, c.itemId, c.amount)) return false;
  }
  return true;
}

function spawnTeleportBurst(dimension: Dimension, center: Vector3): void {
  try {
    const portalCount = 16;
    for (let i = 0; i < portalCount; i++) {
      const angle = (Math.PI * 2 * i) / portalCount;
      const radius = 0.45 + Math.random() * 0.35;
      const offsetY = 0.3 + Math.random() * 1.4;
      dimension.spawnParticle("minecraft:mob_portal", {
        x: center.x + Math.cos(angle) * radius,
        y: center.y + offsetY,
        z: center.z + Math.sin(angle) * radius,
      });
    }

    for (let i = 0; i < 6; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 0.25 + Math.random() * 0.4;
      dimension.spawnParticle("minecraft:endrod", {
        x: center.x + Math.cos(angle) * radius,
        y: center.y + 0.4 + Math.random() * 1.2,
        z: center.z + Math.sin(angle) * radius,
      });
    }
  } catch {
    // Ignore particle spawn failures in unloaded chunks
  }
}

export function executeTeleport(player: Player, from: Waypoint, to: Waypoint): boolean {
  const costs = getTeleportCosts(from, to);

  if (!isCreativeMode(player)) {
    if (!consumeAllCosts(player, costs)) {
      player.sendMessage({ translate: "kyonshi_wp.msg.not_enough" });
      return false;
    }
  }

  const fromDimension = world.getDimension(from.dimensionId);
  spawnTeleportBurst(fromDimension, { x: from.x + 0.5, y: from.y + 0.2, z: from.z + 0.5 });

  const targetDimension = world.getDimension(to.dimensionId);
  const destination: Vector3 = { x: to.x + 0.5, y: to.y + 0.2, z: to.z + 0.5 };
  player.teleport(destination, { dimension: targetDimension });
  system.runTimeout(() => {
    try {
      player.playSound("mob.endermen.portal");
    } catch {
      // Ignore if player has disconnected
    }
  }, 2);

  player.addEffect("blindness", 30, {
    amplifier: 0,
    showParticles: false,
  });
  player.isSneaking = true;

  spawnTeleportBurst(targetDimension, destination);
  system.runTimeout(() => spawnTeleportBurst(targetDimension, destination), 8);
  system.runTimeout(() => spawnTeleportBurst(targetDimension, destination), 18);

  return true;
}
