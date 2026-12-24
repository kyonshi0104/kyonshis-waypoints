import { system, world } from "@minecraft/server";
import { FLOATING_ENTITY_ID, PART_STATE_KEY, WAYPOINT_BLOCK_ID } from "./constants";
import { findWaypointByBlock } from "./storage";

const AMBIENT_RANGE = 24;

export function startWaypointStandLoop(): void {
  system.runInterval(() => {
    const processedEntities = new Set<string>();

    for (const player of world.getAllPlayers()) {
      try {
        const nearbyFloatings = player.dimension.getEntities({
          type: FLOATING_ENTITY_ID,
          location: player.location,
          maxDistance: AMBIENT_RANGE,
        });

        for (const entity of nearbyFloatings) {
          if (processedEntities.has(entity.id)) continue;
          processedEntities.add(entity.id);

          const eLoc = entity.location;
          const angle = Math.random() * Math.PI * 2;
          const radius = 0.35 + Math.random() * 0.4;
          player.dimension.spawnParticle("minecraft:mob_portal", {
            x: eLoc.x + Math.cos(angle) * radius,
            y: eLoc.y + 0.35 + Math.random() * 1.25,
            z: eLoc.z + Math.sin(angle) * radius,
          });
        }

        const loc = player.location;
        const block = player.dimension.getBlock({
          x: Math.floor(loc.x),
          y: Math.floor(loc.y),
          z: Math.floor(loc.z),
        });

        if (!block || block.typeId !== WAYPOINT_BLOCK_ID) continue;

        const part = block.permutation.getAllStates()[PART_STATE_KEY];
        const baseBlock = part === "upper" ? block.below() : block;
        if (!baseBlock || baseBlock.typeId !== WAYPOINT_BLOCK_ID) continue;

        const wp = findWaypointByBlock(baseBlock);
        if (!wp) {
          player.onScreenDisplay.setActionBar({ translate: "kyonshi_wp.actionbar.unregistered" });
          continue;
        }

        player.onScreenDisplay.setActionBar({
          translate: "kyonshi_wp.actionbar.registered",
          with: [wp.name],
        });

        const center = { x: baseBlock.x + 0.5, y: baseBlock.y + 0.2, z: baseBlock.z + 0.5 };
        for (let i = 0; i < 2; i++) {
          const angle = Math.random() * Math.PI * 2;
          const radius = 0.35 + Math.random() * 0.3;
          player.dimension.spawnParticle("minecraft:mob_portal", {
            x: center.x + Math.cos(angle) * radius,
            y: center.y + 0.2 + Math.random() * 1.2,
            z: center.z + Math.sin(angle) * radius,
          });
        }

        const rodAngle = Math.random() * Math.PI * 2;
        player.dimension.spawnParticle("minecraft:endrod", {
          x: center.x + Math.cos(rodAngle) * 0.45,
          y: center.y + 0.4 + Math.random() * 1.1,
          z: center.z + Math.sin(rodAngle) * 0.45,
        });
      } catch {
      }
    }
  }, 10);
}
