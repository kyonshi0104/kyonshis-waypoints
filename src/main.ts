import { system, world } from "@minecraft/server";
import { showWaypointRegisterForm, showWaypointsForm } from "./ui";
import { saveWaypoint, removeWaypoint, makeWaypointId, findWaypointByBlock } from "./storage";
import { Waypoint } from "./types";

system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
  blockComponentRegistry.registerCustomComponent("kyonshi_wp:waypoint_behavior", {
    onPlayerInteract(ev) {
      const { player, block } = ev;
      const currentWaypoint = findWaypointByBlock(block);
      if (!player) return;

      if (!currentWaypoint) {
        const dimensionId = block.dimension.id;
        const { x, y, z } = block.location;

        showWaypointRegisterForm(player, block, (name) => {
          const waypoint: Waypoint = {
            id: makeWaypointId(dimensionId, x, y, z),
            name,
            dimensionId,
            x, y, z,
          };
          saveWaypoint(waypoint);
        });
      } else {
        showWaypointsForm(player,currentWaypoint);
      }
    },
    onPlayerBreak(ev) {
      const { block } = ev;
      removeWaypoint(block.dimension.id, block.x, block.y, block.z);
    },
  });
});

system.afterEvents.scriptEventReceive.subscribe((ev) => {
  if (ev.id === "kyonshi_wp:clear") {
    world.setDynamicProperty("kyonshi_wp:waypoints", undefined);
    world.sendMessage("§e[Debug] Waypoints cleared.");
  }
});