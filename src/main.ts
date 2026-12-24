import { BlockPermutation, system } from "@minecraft/server";
import { startWaypointStandLoop } from "./ambient";
import { PART_STATE_KEY, WAYPOINT_BLOCK_ID } from "./constants";
import { ensureFloatingEntity, removeFloatingEntity } from "./floating";
import { findWaypointByBlock, makeWaypointId, removeWaypoint, saveWaypoint } from "./storage";
import { Waypoint } from "./types";
import { showWaypointRegisterForm, showWaypointsForm } from "./ui";

system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
  blockComponentRegistry.registerCustomComponent("kyonshi_wp:waypoint_behavior", {
    beforeOnPlayerPlace(ev) {
      const above = ev.block.above();
      if (!above || !above.isAir) {
        ev.cancel = true;
      }
    },
    onPlace(ev) {
      const { block } = ev;
      if (block.permutation.getAllStates()[PART_STATE_KEY] !== "lower") return;

      const above = block.above();
      if (above && above.isAir) {
        above.setPermutation(
          BlockPermutation.resolve(WAYPOINT_BLOCK_ID, { [PART_STATE_KEY]: "upper" })
        );
      }
    },
    onPlayerInteract(ev) {
      const { player, block } = ev;
      if (!player) return;

      const part = block.permutation.getAllStates()[PART_STATE_KEY];
      const baseBlock = part === "upper" ? block.below() : block;
      if (!baseBlock || baseBlock.typeId !== WAYPOINT_BLOCK_ID) return;

      const currentWaypoint = findWaypointByBlock(baseBlock);

      if (!currentWaypoint) {
        const dimensionId = baseBlock.dimension.id;
        const { x, y, z } = baseBlock.location;

        showWaypointRegisterForm(player, (name) => {
          const waypoint: Waypoint = {
            id: makeWaypointId(dimensionId, x, y, z),
            name,
            dimensionId,
            x,
            y,
            z,
          };
          saveWaypoint(waypoint);
          ensureFloatingEntity(dimensionId, x, y, z);
        }).catch(console.error);
      } else {
        ensureFloatingEntity(
          currentWaypoint.dimensionId,
          currentWaypoint.x,
          currentWaypoint.y,
          currentWaypoint.z
        );
        showWaypointsForm(player, currentWaypoint).catch(console.error);
      }
    },
    onPlayerBreak(ev) {
      const { block, brokenBlockPermutation } = ev;
      const part = brokenBlockPermutation.getAllStates()[PART_STATE_KEY];
      const baseBlock = part === "upper" ? block.below() : block;
      const partnerBlock = part === "upper" ? block.below() : block.above();

      if (partnerBlock && partnerBlock.typeId === WAYPOINT_BLOCK_ID) {
        partnerBlock.setType("minecraft:air");
      }
      if (baseBlock) {
        removeWaypoint(baseBlock.dimension.id, baseBlock.x, baseBlock.y, baseBlock.z);
        removeFloatingEntity(baseBlock.dimension.id, baseBlock.x, baseBlock.y, baseBlock.z);
      }
    },
  });
});

startWaypointStandLoop();
